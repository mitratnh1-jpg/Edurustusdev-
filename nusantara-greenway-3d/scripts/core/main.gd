extends Node3D

const LAMA_AJAR := 7.0
const JEDA_AJAR := 5.0
const AJAR_LANJUTAN := [
	"Panah hijau di jalan adalah lajur tenaga. Lewati lajur itu supaya kart melaju lebih cepat sebentar.",
	"Tikungan tajam: lepas GAS, lalu tahan SELIP sambil berbelok. Tahan GAS lagi saat jalan lurus.",
	"Pecahkan kotak pertanyaan. Jawaban yang langsung tepat memberi Tenaga Tambahan.",
]
const PESAN_KAMPUNG := "Balapan selesai! Ada kabar: di Borobudur tersimpan petunjuk tentang peninggalan kuno. Turun dari kart dan ikuti jalan setapak untuk menyelidikinya."
const FAKTOR_RIVAL := [0.97, 0.907, 0.86]
const JALUR_RIVAL := [3.5, 0.0, -3.5]
const GRID_RIVAL := [12, 9, 5]

static var bertahap := OS.has_feature("web") or OS.has_feature("mobile")

var trek: TrackBuilder
var kart: KartController
var kamera: KartCamera
var hud: RaceHud
var sentuh: TouchControls
var race: RaceManager
var suara: AudioManager
var menu: MenuKarakter
var kamera_menu: Camera3D
var karts: Array[KartController] = []
var tabrakan: KartTabrakan
var kuis: KuisBalap
var kuis_aktif := true
var intro_aktif := true
var adegan_intro: Adegan
var lajur: LajurTurbo
var efek: EfekBenturan
var dunia_siap := false
var langkah_dunia: Array[Callable] = []
var lingkungan: EnvironmentBuilder
var jalur: JalurCandi
var jelajah: JelajahCandi
var karakter: KarakterJalan
var kamera_jalan: KameraJalan
var layar: LayarJalan
var petualangan: Petualangan
var sheet_pemain := "rutu"
var mode_jalan := false
var taman: TamanCandi
var rintangan: RintanganJalan
var rintangan_aktif := true
var babak_sungai: BabakSungai
var balap_sungai: BalapSungai
var babak_laut: BabakLaut
var pelayaran: Pelayaran
var jelajah_pulau: JelajahPulau
var rintangan_pulau: RintanganPulau
var rahasia_pulau: RahasiaPulau
var bab_gua: BabGua
var bab_perut: BabPerut
var bab_jantung: BabJantung
var bab_bawah: BabBawah
var pulang: Kepulangan
var pusat: PusatKampung
var udara: WorldEnvironment
var udara_luar: Environment
var matahari: DirectionalLight3D
var tersembunyi: Array[Node3D] = []
var sambungan := false
var menuju_bawah := false
var ulang_bab := false
var catatan_balap: Dictionary = {}
var teks_balap := ""
var petunjuk_balap := 0
var layar_misi: LayarMisi

func _ready() -> void:
	Huruf.pasang()
	Tema.pasang()
	Tema.sesuaikan_layar(get_window())
	get_window().size_changed.connect(func() -> void: Tema.sesuaikan_layar(get_window()))
	JedaWeb.pasang(self)
	Perangkat.pasang(self)
	KualitasAdaptif.pasang(self)
	PengawasInput.pasang(self)
	PemutarMusik.pasang(self, _musik_babak)
	PemutarMusik.pasang(self, _latar_babak, "SuaraLatar", "SFX", -13.0)
	_siapkan_lingkungan()
	trek = TrackBuilder.new()
	add_child(trek)
	trek.bangun()
	lingkungan = EnvironmentBuilder.new()
	add_child(lingkungan)
	lingkungan.bangun(trek)
	tabrakan = KartTabrakan.new()
	add_child(tabrakan)
	tabrakan.gesekan_kart.connect(func(_a: KartController, _b: KartController, titik: Vector3) -> void: efek.gesek(titik))
	efek = EfekBenturan.new()
	add_child(efek)
	langkah_dunia = [_bangun_jalan_candi, _bangun_taman, _bangun_candi, _bangun_sungai, _bangun_pelayaran, _bangun_isi_pulau, _bangun_bab_akhir, AudioManager.siapkan_sampel, PemutarMusik.siapkan.bind(["balap"]), PemutarMusik.siapkan.bind(["kampung", "latar_hutan"])]
	if not bertahap:
		_tuntaskan_dunia()
	_tampil_menu()
	PetaBayangan.pasang(self, matahari)
	KualitasAdaptif.terapkan(get_viewport())
	_panaskan().selesai.connect(_dasar_hangat)
	KualitasAdaptif.aktif.bayangan_diganti.connect(_panaskan)

func _dasar_hangat() -> void:
	JedaWeb.kabari_siap()
	if langkah_dunia.is_empty():
		_dunia_hangat()
		return
	while not langkah_dunia.is_empty():
		await get_tree().process_frame
		if not is_inside_tree():
			return
		_langkah_dunia()
	if menu != null:
		_panaskan().selesai.connect(_dunia_hangat)

func _langkah_dunia() -> void:
	if langkah_dunia.is_empty():
		return
	(langkah_dunia.pop_front() as Callable).call()
	if langkah_dunia.is_empty():
		dunia_siap = true
		KualitasAdaptif.dunia_siap = true
		for akar: Node in [jalur, jelajah, babak_sungai.dermaga, lingkungan.get_node("HiasanCandi")]:
			Vegetasi.tandai_hiasan(akar)
		_atur_tampak("balap")

func _tuntaskan_dunia() -> void:
	while not langkah_dunia.is_empty():
		_langkah_dunia()

func _bangun_jalan_candi() -> void:
	jalur = JalurCandi.new()
	add_child(jalur)
	jalur.bangun(trek, lingkungan)

func _bangun_taman() -> void:
	taman = TamanCandi.new()
	add_child(taman)
	taman.bangun(trek, lingkungan, jalur)

func _bangun_candi() -> void:
	rintangan = RintanganJalan.new()
	add_child(rintangan)
	rintangan.bangun(jalur, taman)
	jelajah = JelajahCandi.new()
	add_child(jelajah)
	jelajah.bangun(trek, lingkungan, jalur)

func _bangun_sungai() -> void:
	babak_sungai = BabakSungai.new()
	add_child(babak_sungai)
	babak_sungai.bangun(trek, lingkungan.jembatan)
	balap_sungai = BalapSungai.new()
	add_child(balap_sungai)
	balap_sungai.bangun(trek, lingkungan.jembatan)
	babak_laut = BabakLaut.new()
	add_child(babak_laut)
	babak_laut.bangun(trek, lingkungan.jembatan, lingkungan.pulau)

func _bangun_pelayaran() -> void:
	pelayaran = Pelayaran.new()
	add_child(pelayaran)
	pelayaran.bangun(lingkungan.jembatan, lingkungan.pulau)

func _bangun_isi_pulau() -> void:
	jelajah_pulau = JelajahPulau.new()
	add_child(jelajah_pulau)
	jelajah_pulau.bangun(lingkungan.pulau)
	rintangan_pulau = RintanganPulau.new()
	add_child(rintangan_pulau)
	rintangan_pulau.bangun(lingkungan.pulau, lingkungan.vegetasi)
	rahasia_pulau = RahasiaPulau.new()
	add_child(rahasia_pulau)
	rahasia_pulau.bangun(lingkungan.pulau)

func _bangun_bab_akhir() -> void:
	bab_gua = BabGua.new()
	bab_perut = BabPerut.new()
	bab_jantung = BabJantung.new()
	for b: BabBawah in [bab_gua, bab_perut, bab_jantung]:
		add_child(b)
		b.selesai.connect(_saat_bab_bawah_selesai)
	pulang = Kepulangan.new()
	add_child(pulang)
	pulang.siapkan(self)
	pulang.tiba.connect(_mulai_kampung.bind(true))
	pusat = PusatKampung.new()
	add_child(pusat)
	pusat.siapkan(self)
	pusat.buka_bab.connect(_pilih_ulang)
	pusat.ganti_karakter.connect(_ganti_karakter)

func _panaskan() -> Pemanasan:
	return Pemanasan.jalankan(self, get_viewport().get_camera_3d(), [KartRig.bahan_jet(), LajurTurbo.bahan(), EfekBenturan.contoh_kilau_jalan(), Gabung.bahan(), Gabung.bahan(true)])

func _dunia_hangat() -> void:
	if menu != null:
		KualitasAdaptif.uji(get_viewport())

func _atur_tampak(babak: String) -> void:
	var jalan := babak != "balap"
	var pulau := babak == "laut"
	KualitasAdaptif.atur_bayangan_dekat(jalan, get_viewport())
	Vegetasi.atur_balap(get_tree(), not jalan)
	rintangan.visible = jalan and not pulau
	for n: Node3D in [pelayaran.kapal, pelayaran.kapal.visual]:
		n.visible = jalan
	for n: Node3D in [jelajah_pulau, rintangan_pulau, rahasia_pulau]:
		n.visible = pulau
	for k in karts:
		if k != kart:
			k.visible = not jalan
			k.process_mode = Node.PROCESS_MODE_DISABLED if jalan else Node.PROCESS_MODE_INHERIT

func nama_babak() -> String:
	if not mode_jalan:
		return ""
	if bab_bawah != null:
		return bab_bawah.kunci()
	if pulang.aktif:
		return "pulang"
	if pusat.aktif:
		return "kampung"
	if pelayaran.tahap != "mati" or babak_laut.tahap != "mati":
		return "laut"
	if balap_sungai.tahap != "mati":
		return "sungai"
	if babak_sungai.tahap != "mati":
		return "dermaga"
	return "pulau" if jelajah_pulau.aktif or jelajah_pulau.tamat else "candi"

func keadaan_babak() -> Array:
	if not mode_jalan or karakter == null or layar == null:
		return []
	return [nama_babak(), karakter.global_position, layar.layar_hitam.color.a > 0.98]

func _musik_babak() -> String:
	if menu != null:
		return "jelajah"
	if not mode_jalan:
		return "kampung" if hud != null and hud.panel_hasil.visible else "balap"
	if menuju_bawah:
		return "gua"
	if bab_bawah != null:
		return bab_bawah.musik()
	if pulang.aktif:
		return pulang.musik()
	if pusat.aktif:
		return "kampung"
	if pelayaran.tahap != "mati":
		return "badai" if pelayaran.tahap in ["badai", "kemudi"] else "laut"
	if babak_laut.tahap != "mati":
		return "laut"
	if balap_sungai.tahap != "mati":
		return "balap"
	return "pulau" if jelajah_pulau.aktif or jelajah_pulau.tamat else "jelajah"

func _latar_babak() -> String:
	if menu != null or not mode_jalan:
		return ""
	if bab_bawah != null or menuju_bawah:
		return "latar_gua"
	if pelayaran.tahap != "mati" or babak_laut.tahap != "mati" or balap_sungai.tahap != "mati" or babak_sungai.tahap != "mati":
		return ""
	if pulang.aktif:
		return "" if pulang.musik() == "laut" else "latar_hutan"
	return "latar_hutan"

func _saat_posisi_berubah(p: RaceManager.Pembalap, lama: int, baru: int) -> void:
	if baru < lama:
		p.kart.reaksi("tertawa")
	elif p.kart == kart:
		p.kart.reaksi("tegang")

func _saat_benturan(kekuatan: float, titik: Vector3, normal: Vector3, lawan: Node, k: KartController) -> void:
	if lawan == null or k.get_instance_id() < lawan.get_instance_id():
		efek.ledak(titik, normal, kekuatan)
	if k == kart and kamera != null:
		kamera.guncang(clampf(kekuatan / 16.0, 0.12, 0.75))

func _tampil_menu() -> void:
	menu = MenuKarakter.new()
	add_child(menu)
	menu.dipilih.connect(func(id: String) -> void: _tanya_jalur(func() -> void: _mulai_dari_menu(id)))
	menu.lanjutkan.connect(lanjutkan_petualangan)
	menu.baru.connect(func() -> void:
		menu.queue_free()
		_tampil_menu())
	_kamera_menu(true)

func _tanya_jalur(lanjut: Callable, batal := Callable(), bab := "") -> PilihJalur:
	var simpanan := petualangan if mode_jalan and petualangan != null else Petualangan.muat()
	var catatan: Array[String] = []
	if bab != "":
		for j in JalurEkspedisi.PROFIL.size():
			catatan.append(HasilBab.singkat(simpanan.hasil_bab(bab, j)))
	var layar_pilih := PilihJalur.new()
	layar_pilih.kini = simpanan.jalur
	layar_pilih.catatan = catatan
	if bab != "":
		layar_pilih.anak_judul = "%s. Pilih jalur, lalu bandingkan hasilmu." % Istilah.bab(bab)
	layar_pilih.dipilih.connect(func(j: int) -> void:
		(petualangan if mode_jalan and petualangan != null else Petualangan.muat()).pilih_jalur(j)
		if sentuh != null:
			sentuh.segarkan_jalur()
		lanjut.call())
	if batal.is_valid():
		layar_pilih.batal.connect(batal)
	add_child(layar_pilih)
	return layar_pilih

func _pilih_ulang(id: String) -> void:
	_tanya_jalur(buka_bab.bind(id), pusat.batal_pergi, "sungai" if id == "ulang_sungai" else id)

func _ganti_di_panel(panel: Node, segarkan: Callable) -> void:
	panel.set("tahan_lanjut", true)
	var selesai := func() -> void:
		if is_instance_valid(panel):
			panel.set("tahan_lanjut", false)
			segarkan.call()
	_tanya_jalur(selesai, selesai)

func _mulai_catatan(bab: String) -> void:
	petualangan.mulai_bab(bab, sambungan)
	sambungan = false
	if sentuh != null:
		sentuh.segarkan_jalur()

func _tutup_catatan(bab: String, posisi := 0) -> String:
	var isi := HasilBab.teks(petualangan.selesaikan_bab(bab, posisi))
	return "" if isi == "" else "\n" + isi

func _boleh_petunjuk() -> bool:
	if mode_jalan:
		return layar != null and layar.pemandu.boleh_minta()
	return race != null and race.tahap == RaceManager.Tahap.BERJALAN and not race.pemain().selesai

func _minta_petunjuk() -> void:
	if mode_jalan:
		if layar != null:
			layar.pemandu.minta()
		return
	if hud == null:
		return
	petunjuk_balap = PetunjukMisi.TINGKAT if JalurEkspedisi.nilai("loncat_petunjuk") else mini(petunjuk_balap + 1, PetunjukMisi.TINGKAT)
	catatan_balap["petunjuk"] = int(catatan_balap.get("petunjuk", 0)) + 1
	hud.tampil_kendali(PetunjukMisi.isi("balap", petunjuk_balap), 8.0)

func _catat_balapan() -> void:
	if mode_jalan or catatan_balap.is_empty():
		return
	catatan_balap["waktu"] = int(race.pemain().waktu_selesai)
	catatan_balap["posisi"] = race.urutan_selesai.size()
	if kuis != null:
		catatan_balap["tepat"] = kuis.benar
		catatan_balap["soal"] = kuis.benar + kuis.salah
	var simpanan := Petualangan.muat()
	teks_balap = HasilBab.teks(simpanan.rekam(catatan_balap))
	catatan_balap = {}
	if MisiGuru.aktif():
		simpanan.tamatkan_misi("balap")
		var berikut := MisiGuru.berikut(simpanan.misi_tamat)
		teks_balap += "\n" + _teks_misi_berikut(berikut)
		hud.teks_lanjut = "Misi berikutnya" if berikut != "" else "Selesai"

func _kamera_menu(ya: bool) -> void:
	if not ya:
		if kamera_menu != null:
			kamera_menu.queue_free()
			kamera_menu = null
		return
	if kamera_menu == null:
		kamera_menu = Camera3D.new()
		kamera_menu.far = 1100.0
		kamera_menu.fov = 58.0
		add_child(kamera_menu)
	var maju := trek.teruskan(14)
	var titik := trek.titik[14]
	kamera_menu.look_at_from_position(titik - maju * 13.0 + trek.kanan(14) * 5.0 + Vector3.UP * 5.5, titik + maju * 40.0 + Vector3.UP * 4.0)
	kamera_menu.current = true

func _mulai_dari_menu(id: String) -> void:
	if MisiGuru.aktif():
		mulai_misi(id)
	else:
		mulai_balapan(id)

func lanjutkan_petualangan() -> void:
	var simpanan := Petualangan.muat()
	if MisiGuru.aktif():
		mulai_misi(DaftarKarakter.sah(simpanan.karakter))
		return
	if not simpanan.bisa_dilanjutkan():
		return
	intro_aktif = false
	var id := DaftarKarakter.sah(simpanan.karakter)
	mulai_balapan(id)
	mulai_petualangan(simpanan.babak)

func mulai_misi(id: String) -> void:
	var simpanan := Petualangan.muat()
	var misi := MisiGuru.berikut(simpanan.misi_tamat)
	if misi == "":
		if not TugasGuru.belum().is_empty():
			_tutup_misi()
			return
		Petualangan.mulai_baru()
		misi = MisiGuru.berikut([])
	_buka_misi(id, misi)

func _buka_misi(id: String, misi: String) -> void:
	var simpanan := Petualangan.muat()
	simpanan.karakter = id
	simpanan.simpan()
	JalurEkspedisi.atur(simpanan.jalur)
	var lanjutan: bool = simpanan.berjalan.get("bab") == misi
	intro_aktif = misi == "balap"
	mulai_balapan(id)
	ulang_bab = not lanjutan
	if misi != "balap":
		mulai_petualangan(MisiGuru.PINTU[misi])

func _akhir_misi(bab: String) -> bool:
	if not MisiGuru.aktif():
		return false
	petualangan.tamatkan_misi(bab)
	var berikut := MisiGuru.berikut(petualangan.misi_tamat)
	layar.tampil_akhir(layar.teks_akhir.text.split("\n\nBerikutnya:")[0] + "\n\n" + _teks_misi_berikut(berikut), "Misi berikutnya" if berikut != "" else "Selesai")
	_pilihan_akhir(_misi_lanjut)
	return true

func _teks_misi_berikut(berikut: String) -> String:
	if berikut != "":
		return "Berikutnya: %s." % MisiGuru.NAMA[berikut]
	var sisa := TugasGuru.belum().size()
	return "Semua misi selesai!" + (" Tinggal %d soal penutup." % sisa if sisa > 0 else "")

func _misi_lanjut() -> void:
	if not MisiGuru.aktif():
		return
	var berikut := MisiGuru.berikut(Petualangan.muat().misi_tamat)
	if berikut == "":
		_tutup_misi()
		return
	if layar != null:
		await _gelapkan(0.3)
	_buka_misi(sheet_pemain, berikut)

func _tutup_misi() -> void:
	if layar_misi != null:
		return
	layar_misi = LayarMisi.new()
	layar_misi.selesai.connect(func() -> void:
		layar_misi.queue_free()
		layar_misi = null
		if menu == null:
			_bersihkan_balapan()
		else:
			menu.queue_free()
		_tampil_menu())
	add_child(layar_misi)

func _bersihkan_balapan() -> void:
	_tutup_adegan_intro()
	get_tree().paused = false
	_bersihkan_jalan()
	TugasGuru.balap(false)
	for n in [kamera, hud, sentuh, race, suara, kuis]:
		if n != null:
			n.queue_free()
	for k in karts:
		k.queue_free()
	karts.clear()
	if tabrakan != null:
		tabrakan.kosongkan()
	kamera = null
	hud = null
	sentuh = null
	race = null
	suara = null
	kuis = null
	lajur = null

func _buat_kart(sheet: String, nama: String, indeks: int, sisi: float) -> KartController:
	var k := KartController.new()
	k.sheet = sheet
	k.nama = nama
	k.stats = KartStats.dari_berkas("res://data/kart_stats/%s.json" % DaftarKarakter.dasar(sheet))
	add_child(k)
	var awal := _titik_lintasan(indeks, sisi, 1.2)
	k.tempatkan(awal[0], awal[1])
	karts.append(k)
	tabrakan.daftarkan(k)
	k.benturan.connect(_saat_benturan.bind(k))
	return k

func _titik_lintasan(indeks: int, sisi: float, naik: float) -> Array:
	var maju := trek.teruskan(indeks)
	var posisi := trek.titik[indeks] + trek.kanan(indeks) * sisi + Vector3.UP * naik
	return [Transform3D(Basis(), posisi), atan2(-maju.x, -maju.z)]

func mulai_balapan(id: String) -> void:
	_tuntaskan_dunia()
	if menu != null:
		kuis_aktif = menu.kuis_aktif
		menu.queue_free()
		menu = null
	_bersihkan_balapan()
	_kamera_menu(false)
	sheet_pemain = id
	JalurEkspedisi.atur(Petualangan.muat().jalur)
	catatan_balap = {}
	teks_balap = ""
	petunjuk_balap = 0
	sambungan = false
	ulang_bab = false
	KualitasAdaptif.ke_balapan(get_viewport())
	race = RaceManager.new()
	add_child(race)
	race.siapkan(trek, 3)
	race.balapan_mulai.connect(func() -> void:
		KualitasAdaptif.mulai_jaga()
		PerekamPerforma.mulai(race, trek, keadaan_babak)
		if not mode_jalan:
			catatan_balap = Petualangan.catatan_kosong("balap", JalurEkspedisi.kini, true))
	kart = _buat_kart(id, "Kamu", 14, -3.5)
	race.tambah(kart, "Kamu (%s)" % DaftarKarakter.nama(id), id, 14)
	kart.cari_pulih = func() -> Array: return _titik_lintasan(race.pemain().idx, 0.0, 0.6)
	var rival: Array = DaftarKarakter.rival(id)
	for i in rival.size():
		var indeks: int = GRID_RIVAL[i]
		var rk := _buat_kart(rival[i], DaftarKarakter.nama(rival[i]), indeks, JALUR_RIVAL[i])
		rk.ai = RivalController.new(trek, FAKTOR_RIVAL[i] * JalurEkspedisi.angka("laju_lawan"), JALUR_RIVAL[i] * 0.6)
		rk.ai.idx = indeks
		rk.ai.lawan = karts
		race.tambah(rk, DaftarKarakter.nama(rival[i]), rival[i], indeks)
		var rig_rival := rk.visual as KartRig
		if rig_rival != null and rig_rival.model != null:
			rig_rival.model.tanpa_bayangan()
		for g in rk.visual.find_children("*", "GeometryInstance3D", true, false):
			(g as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	kamera = KartCamera.new()
	add_child(kamera)
	kamera.current = true
	kamera.far = 1100.0
	kamera.trek = trek
	kamera.ikuti(kart)
	hud = RaceHud.new()
	add_child(hud)
	hud.ikat(kart, race, trek)
	hud.rekap = func() -> String: return teks_balap
	hud.ulangi.connect(func() -> void: mulai_balapan(id))
	hud.ganti_jalur.connect(func() -> void: _ganti_di_panel(hud, hud.segarkan_jalur))
	hud.ke_menu.connect(func() -> void:
		_bersihkan_balapan()
		_tampil_menu())
	var pulang_kampung := Petualangan.muat().babak == "kampung"
	if pulang_kampung:
		hud.teks_lanjut = Istilah.PENUTUP
	if MisiGuru.aktif():
		hud.petualangan.connect(_misi_lanjut, CONNECT_ONE_SHOT)
	else:
		hud.petualangan.connect(mulai_petualangan.bind("kampung" if pulang_kampung else ""))
	sentuh = TouchControls.new()
	add_child(sentuh)
	sentuh.pasang(kart.kontrol)
	sentuh.pulih.connect(func() -> void: kart.pulihkan())
	sentuh.petunjuk.connect(_minta_petunjuk)
	sentuh.boleh_petunjuk = _boleh_petunjuk
	sentuh.boleh_pulih = func() -> bool: return is_instance_valid(kart) and kart.is_physics_processing() and not kart.terkunci and kart.ai == null
	sentuh.laju_kart = func() -> float: return kart.kecepatan
	race.pemain_selesai.connect(func() -> void:
		kart.ai = RivalController.new(trek, 0.8, 0.0)
		sentuh.kemudi(false))
	if kuis_aktif:
		kuis = KuisBalap.new()
		add_child(kuis)
		kuis.siapkan(trek, race, kart, BankSoal.muat("balap"))
		hud.kuis = kuis
		TugasGuru.balap(true)
		race.pemain_selesai.connect(func() -> void: TugasGuru.balap(false, race.pemain().posisi))
	suara = AudioManager.new()
	add_child(suara)
	suara.ikat(kart, race, karts, tabrakan)
	race.pemain_selesai.connect(_catat_balapan)
	kamera.doppler_tracking = Camera3D.DOPPLER_TRACKING_PHYSICS_STEP
	race.posisi_berubah.connect(_saat_posisi_berubah)
	race.pemain_selesai.connect(_rayakan_finis)
	race.pemain_selesai.connect(KualitasAdaptif.mulai_finis)
	lajur = LajurTurbo.new()
	race.add_child(lajur)
	lajur.bangun(trek, race)
	lajur.dilewati.connect(func(k: KartController) -> void:
		if k == kart:
			if hud != null:
				hud.tampil_turbo(Istilah.TENAGA_SERU, Color("4ade80"))
			if suara != null:
				suara.bunyi("lajur_turbo", -3.0)
		elif suara != null:
			suara.bunyi_3d("lajur_turbo", k.global_position, -7.0))
	if kuis != null:
		kuis.hud = hud
		kuis.suara = suara
	_panaskan()
	if intro_aktif:
		sentuh.kemudi(false)
		for k in karts:
			k.terkunci = true
		var pusat := trek.titik[8]
		var maju := trek.teruskan(8)
		kamera.mulai_intro(4.2, pusat, atan2(maju.z, maju.x))
		hud.mode_intro(true, Istilah.bab("balap"), "Sirkuit Sawah & Samudra  ·  %d %s" % [race.jumlah_putaran, Istilah.PUTARAN])
		kamera.intro_selesai.connect(_saat_intro_selesai, CONNECT_ONE_SHOT)
		adegan_intro = Adegan.mulai(self, "balap.pembuka", null)
		adegan_intro.tampilkan_tombol()
		adegan_intro.lewat.connect(kamera.lewati_intro)
	else:
		race.mulai_hitung_mundur(3.0)

func _rayakan_finis() -> void:
	var urutan := race.urutan_selesai.size()
	kart.reaksi("menang" if urutan == 1 else ("podium" if urutan == 2 else "sedih"))
	if urutan <= 2:
		kamera.sorot_juara(5.6 if urutan == 1 else 3.6)

func _saat_intro_selesai() -> void:
	_tutup_adegan_intro()
	if hud != null:
		hud.mode_intro(false)
	if sentuh != null:
		sentuh.kemudi(true)
	_ajari_kart()

func _ajari_kart() -> void:
	if race == null:
		return
	var catatan := Petualangan.muat()
	if hud == null or catatan.pernah("kendali.kart"):
		race.mulai_hitung_mundur(3.0)
		return
	catatan.catat_adegan("kendali.kart")
	var tenaga := " Soal yang langsung tepat memberi %s." % Istilah.TENAGA if kuis != null else ""
	hud.tampil_kendali("Tujuan: selesaikan %d putaran.%s\n%s" % [race.jumlah_putaran, tenaga if JalurEkspedisi.kini != JalurEkspedisi.PENAKLUK else "", PengawasInput.cara_kart()], LAMA_AJAR + 4.0)
	var balapan := race
	var sisa := LAMA_AJAR
	while sisa > 0.0 and is_instance_valid(balapan) and balapan == race and not (Input.is_action_pressed("gas") or sentuh.jari_gas != -1):
		await get_tree().process_frame
		sisa -= get_process_delta_time()
	if is_instance_valid(balapan) and balapan == race:
		race.mulai_hitung_mundur(3.0)
		if JalurEkspedisi.kini == JalurEkspedisi.PEMANDU:
			_ajari_lanjutan(balapan)

func _ajari_lanjutan(balapan: RaceManager) -> void:
	var kartu := AJAR_LANJUTAN.duplicate()
	var jeda := 0.0
	while not kartu.is_empty():
		await get_tree().process_frame
		if not is_instance_valid(balapan) or balapan != race or hud == null or mode_jalan:
			return
		if race.tahap != RaceManager.Tahap.BERJALAN or hud.waktu_kendali > 0.0 or PengawasInput.sibuk():
			continue
		jeda += get_process_delta_time()
		if jeda >= JEDA_AJAR:
			jeda = 0.0
			hud.tampil_kendali(kartu.pop_front(), 6.0)

func _ajari_jalan(jeda: float) -> void:
	if petualangan == null or petualangan.pernah("kendali.jalan"):
		return
	var layar_ini := layar
	await get_tree().create_timer(jeda).timeout
	if not is_instance_valid(layar_ini) or layar_ini != layar or layar.tanpa_lompat:
		return
	petualangan.catat_adegan("kendali.jalan")
	layar.kabar(PengawasInput.cara_jalan(), 8.0)

func _tutup_adegan_intro() -> void:
	if is_instance_valid(adegan_intro):
		adegan_intro.batal()
	adegan_intro = null

func _input(event: InputEvent) -> void:
	if kamera == null or not kamera.intro_berjalan():
		return
	var tekan: bool = (event is InputEventJoypadButton and event.pressed) or (event is InputEventKey and event.pressed and not event.echo) or (event is InputEventScreenTouch and event.pressed) or (event is InputEventMouseButton and event.pressed)
	if tekan:
		kamera.lewati_intro()
		get_viewport().set_input_as_handled()

func _siapkan_lingkungan() -> void:
	var sky := Sky.new()
	sky.sky_material = BahanAlam.langit()
	sky.radiance_size = Sky.RADIANCE_SIZE_64
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.7, 0.77, 0.88)
	env.ambient_light_energy = 0.8
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.08
	env.tonemap_white = 6.0
	env.fog_enabled = true
	env.fog_light_color = Color(0.62, 0.74, 0.86)
	env.fog_density = 0.00042
	env.fog_sky_affect = 0.0
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.12
	env.adjustment_contrast = 1.05
	udara_luar = env
	udara = WorldEnvironment.new()
	udara.environment = env
	add_child(udara)
	matahari = DirectionalLight3D.new()
	matahari.rotation_degrees = Vector3(-42, -38, 0)
	matahari.light_color = Color(1.0, 0.95, 0.86)
	matahari.light_energy = 1.3
	matahari.shadow_enabled = true
	matahari.shadow_blur = 1.5
	matahari.shadow_bias = 0.06
	matahari.shadow_normal_bias = 2.0
	matahari.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	matahari.directional_shadow_max_distance = 80.0
	matahari.directional_shadow_split_1 = 0.25
	matahari.add_to_group(TouchControls.GRUP_MATAHARI)
	add_child(matahari)

func _bersihkan_jalan() -> void:
	for n in [karakter, kamera_jalan, layar]:
		if n != null:
			n.queue_free()
	karakter = null
	kamera_jalan = null
	layar = null
	mode_jalan = false
	menuju_bawah = false
	if pulang != null:
		pulang.berhenti()
	if pusat != null:
		pusat.berhenti()
	if bab_bawah != null:
		bab_bawah.berhenti()
		bab_bawah = null
		_bawah_tanah(false)
	if dunia_siap:
		_atur_tampak("balap")
	if jalur != null:
		jalur.pemain = null
		jalur.sudah_sampai = false
	if jelajah != null:
		jelajah.berhenti()
	if rintangan != null:
		rintangan.berhenti()
	if babak_sungai != null:
		babak_sungai.berhenti()
		babak_sungai.perahu.visible = true
	if balap_sungai != null:
		balap_sungai.berhenti()
		balap_sungai.kosongkan()
	if babak_laut != null:
		babak_laut.berhenti()
	if pelayaran != null:
		pelayaran.berhenti()
		karakter_platform(true)
	if jelajah_pulau != null:
		jelajah_pulau.berhenti()
	if rintangan_pulau != null:
		rintangan_pulau.berhenti()
	if rahasia_pulau != null:
		rahasia_pulau.berhenti()

func mulai_petualangan(loncat := "") -> void:
	if mode_jalan or kart == null:
		return
	mode_jalan = true
	KualitasAdaptif.mulai_jaga(4.0)
	petualangan = Petualangan.muat()
	petualangan.karakter = sheet_pemain
	petualangan.capai("candi")
	sambungan = loncat != "" and not ulang_bab
	layar = LayarJalan.new()
	layar.suara = suara
	add_child(layar)
	layar.pemandu.petualangan = petualangan
	layar.ganti_jalur.connect(func() -> void: _ganti_di_panel(layar, layar.tawarkan_jalur))
	layar.gelap(0.0)
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.35)
	await tw.finished
	if not mode_jalan:
		return
	if hud != null:
		hud.visible = false
		hud.panel_hasil.visible = false
	if sentuh != null:
		sentuh.visible = false
		sentuh.set_process_input(false)
	if suara != null:
		suara.diam = true
	if kuis != null:
		kuis.set_physics_process(false)
	for k in karts:
		k.terkunci = true
		k.ai = null if k == kart else k.ai
		k.kecepatan = 0.0
		k.velocity = Vector3.ZERO
	var r := jalur.rancangan
	var maju: Vector3 = r["maju"]
	var parkir: Vector3 = r["parkir"]
	kart.tempatkan(Transform3D(Basis(), parkir + Vector3.UP * 0.6), atan2(-maju.x, -maju.z))
	for k in karts:
		if k != kart and k.global_position.distance_to(parkir) < 14.0:
			k.global_position += maju * -18.0
	var keluar: Vector3 = r["keluar"]
	var lihat := parkir + keluar * 6.0 + Vector3.UP * 1.0
	var pandang := parkir - keluar * 7.5 - maju * 4.0 + Vector3.UP * 4.2
	kamera.current = false
	_atur_tampak("candi")
	for n: Node in [rintangan, jelajah, balap_sungai, pelayaran, jelajah_pulau, rintangan_pulau]:
		n.call("siapkan_panel")
	karakter = KarakterJalan.new(sheet_pemain)
	add_child(karakter)
	karakter.lantai_y = trek.tanah_y() - 8.0
	karakter.batas = jalur.batasi
	var kursi := parkir + Vector3.UP * 1.0
	karakter.tempatkan(kursi, atan2(keluar.x, keluar.z))
	karakter.terkunci = true
	karakter.set_physics_process(false)
	karakter.ekspresi = "gembira"
	kamera_jalan = KameraPerahu.new()
	add_child(kamera_jalan)
	kamera_jalan.far = 1100.0
	kamera_jalan.current = true
	kamera_jalan.global_transform = Transform3D(Basis(), pandang).looking_at(lihat, Vector3.UP)
	var awal_kamera := kamera_jalan.global_transform
	Pemanasan.jalankan(self, kamera_jalan)
	_sembunyikan_pengemudi(true)
	layar.pasang(karakter, kamera_jalan)
	layar.xp(petualangan.xp)
	layar.tujuan("")
	layar.lanjut_ditekan.connect(func() -> void: layar.panel_akhir.visible = false)
	layar.ke_menu.connect(func() -> void:
		_bersihkan_balapan()
		_tampil_menu())
	if loncat != "":
		_loncat_ke(loncat)
		if loncat != "ulang_sungai":
			_ajari_jalan(1.5)
		if menuju_bawah:
			return
		var tw3 := create_tween()
		tw3.tween_method(layar.gelap, 1.0, 0.0, 0.6)
		return
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.45)
	await get_tree().create_timer(0.55).timeout
	if not mode_jalan:
		return
	if suara != null:
		suara.bunyi("lompat", -6.0, 1.05)
	var turun := jalur.titik_turun()
	var lompat := create_tween()
	lompat.tween_method(func(f: float) -> void:
		if karakter == null:
			return
		var p := kursi.lerp(turun, f)
		p.y += sin(f * PI) * 2.4
		karakter.global_position = p
		karakter.animasi_manual(1.0 / 60.0, true), 0.0, 1.0, 0.95)
	await lompat.finished
	if not mode_jalan or karakter == null:
		return
	if suara != null:
		suara.bunyi("mendarat", -6.0)
	karakter.set_physics_process(true)
	karakter.terkunci = false
	karakter.tempatkan(turun, atan2(keluar.x, keluar.z))
	karakter.ekspresi = "santai"
	_sambung_suara_karakter()
	kamera_jalan.ikuti(karakter, awal_kamera, atan2(-keluar.x, -keluar.z), 1.4)
	kamera_jalan.intip_pagar()
	_mulai_catatan("candi")
	jalur.pemain = karakter
	rintangan.pakai(rintangan_aktif)
	if rintangan_aktif:
		rintangan.mulai(karakter, kamera_jalan, layar, petualangan, suara)
	if not jalur.sampai_gerbang.is_connected(_saat_sampai_gerbang):
		jalur.sampai_gerbang.connect(_saat_sampai_gerbang)
	layar.umumkan("Pesan dari Kepala Kampung", PESAN_KAMPUNG, 8.0)
	_ajari_jalan(1.0)

func _sambung_suara_karakter() -> void:
	karakter.melangkah.connect(func() -> void:
		if suara != null:
			suara.bunyi("langkah", -14.0, randf_range(0.9, 1.12)))
	karakter.mendarat.connect(func(kuat: float) -> void:
		if suara != null and kuat > 0.15:
			suara.bunyi("mendarat", lerpf(-16.0, -6.0, kuat)))

func _loncat_ke(babak: String) -> void:
	jalur.pemain = null
	jalur.sudah_sampai = true
	rintangan.pakai(false)
	karakter.set_physics_process(true)
	karakter.terkunci = false
	karakter.ekspresi = "santai"
	_sambung_suara_karakter()
	var pulau: PulauMisteri = lingkungan.pulau
	match babak:
		"candi":
			var r := jalur.rancangan
			_mulai_catatan("candi")
			if petualangan.babak == "candi" and petualangan.xp_sumber.has("candi.gerbang"):
				_lanjut_di_candi(r)
				return
			var keluar: Vector3 = r["keluar"]
			karakter.batas = jalur.batasi
			karakter.tempatkan(jalur.titik_turun(), atan2(keluar.x, keluar.z))
			kamera_jalan.ikuti(karakter, kamera_jalan.global_transform, atan2(-keluar.x, -keluar.z), 0.1)
			kamera_jalan.intip_pagar()
			jalur.sudah_sampai = false
			jalur.pemain = karakter
			rintangan.pakai(rintangan_aktif)
			if rintangan_aktif:
				rintangan.mulai(karakter, kamera_jalan, layar, petualangan, suara)
			if not jalur.sampai_gerbang.is_connected(_saat_sampai_gerbang):
				jalur.sampai_gerbang.connect(_saat_sampai_gerbang)
			layar.umumkan("Perjalanan dilanjutkan", "Ikuti jalan setapak menuju Gerbang Candi Borobudur.", 5.0)
		"dermaga":
			var r: Dictionary = babak_sungai.dermaga.rancangan
			var masuk: Vector3 = r["masuk"]
			var p: Vector3 = (r["gerbang"] as Vector3) + masuk * 14.0
			p.y = float(r["tanah_y"]) + 0.3
			karakter.batas = jelajah.batasi
			karakter.tempatkan(p, atan2(-masuk.x, -masuk.z))
			kamera_jalan.ikuti(karakter, kamera_jalan.global_transform, atan2(masuk.x, masuk.z), 0.1)
			_mulai_babak_sungai()
			layar.umumkan("Perjalanan dilanjutkan", "Candi sudah dijelajahi. Pergi ke Dermaga Hulu, lalu tekan NAIK PERAHU.", 5.5)
		"sungai":
			_mulai_pelayaran_dari_simpanan()
		"kampung":
			_mulai_kampung(false)
		"jantung":
			_mulai_pulang()
		"ulang_sungai":
			_mulai_balap_sungai()
		"pulau", "gua", "perut", "ulang_gua":
			var lanjutan: BabBawah = {"pulau": bab_gua, "ulang_gua": bab_gua, "gua": bab_perut, "perut": bab_jantung}.get(babak)
			if lanjutan != null and (babak != "pulau" or BabBawah.misi_tersimpan(petualangan, lanjutan.kunci()) in range(1, 5)):
				_mulai_bawah(lanjutan)
				return
			PemutarMusik.siapkan(["pulau"])
			karakter.batas = pulau.batasi
			karakter.lantai_y = pulau.y_laut - 4.0
			kamera_jalan.far = 2400.0
			_saat_laut_selesai(true)
			jelajah_pulau.kembali_dari_gua()
			jelajah_pulau.pulihkan()
			_sambut_di_pulau()
		_:
			PemutarMusik.siapkan(["pulau"])
			var hadap := atan2(-pulau.arah_dermaga.x, -pulau.arah_dermaga.z)
			karakter.batas = pulau.batasi
			karakter.lantai_y = pulau.y_laut - 4.0
			karakter.tempatkan(pulau.turun + Vector3.UP * 0.3, hadap)
			kamera_jalan.far = 2400.0
			kamera_jalan.ikuti(karakter, kamera_jalan.global_transform, atan2(pulau.arah_dermaga.x, pulau.arah_dermaga.z), 0.1)
			_saat_laut_selesai()
			if ulang_bab:
				return
			jelajah_pulau.pulihkan()
			layar.umumkan(Istilah.bab("pulau"), "Keping pengetahuan yang sudah dikumpulkan tetap tersimpan (%d/3)." % jelajah_pulau.jumlah_keping(), 5.5)

func _lanjut_di_candi(r: Dictionary) -> void:
	var jalan: PackedVector3Array = r["jalan"]
	var masuk := jalan[jalan.size() - 1] - jalan[jalan.size() - 3]
	masuk.y = 0.0
	masuk = masuk.normalized()
	karakter.batas = jelajah.batasi
	karakter.tempatkan((r["gerbang"] as Vector3) + masuk * 1.5 + Vector3.UP * 0.3, atan2(masuk.x, masuk.z))
	kamera_jalan.ikuti(karakter, kamera_jalan.global_transform, atan2(-masuk.x, -masuk.z), 0.1)
	_mulai_jelajah()
	if not jelajah.tamat:
		layar.umumkan("Perjalanan dilanjutkan", "Titik candi yang sudah diperiksa tetap tersimpan (%d/%d)." % [jelajah.jumlah_selesai(), jelajah.titik.size()], 5.5)

func _mulai_jelajah() -> void:
	jelajah.mulai(karakter, kamera_jalan, layar, petualangan, suara)
	if not jelajah.selesai.is_connected(_saat_candi_selesai):
		jelajah.selesai.connect(_saat_candi_selesai)
	jelajah.pulihkan()

func _sembunyikan_pengemudi(sembunyi: bool) -> void:
	if kart == null:
		return
	var rig := kart.visual as KartRig
	if rig != null and rig.model != null and rig.model.pengemudi != null:
		rig.model.tampilkan_pengemudi(not sembunyi)

func _saat_sampai_gerbang() -> void:
	if karakter == null:
		return
	karakter.reaksi("gembira", 2.5)
	rintangan.berhenti()
	var dapat := petualangan.tambah_xp(Petualangan.XP_MISI, "candi.gerbang")
	layar.xp(petualangan.xp)
	if suara != null:
		suara.bunyi("gerbang", -4.0)
		suara.bunyi("suara_yey", -4.0, 1.0, "Suara")
	layar.umumkan("Gerbang Kawasan Candi", "%s Candi Borobudur dibangun pada abad ke-8 sampai ke-9 pada masa Wangsa Syailendra. %s" % [Istilah.pengalaman(dapat), JalurEkspedisi.kata("Ikuti panah dan sinar emas bernomor untuk mengumpulkan empat potongan petunjuk.", "Kumpulkan empat potongan petunjuk. Titiknya bersinar emas saat kamu dekat.", "Empat potongan petunjuk tersembunyi di badan candi. Mulai dari relief cerita.")], 6.5)
	karakter.batas = jelajah.batasi
	_mulai_jelajah()

func _saat_candi_selesai() -> void:
	await get_tree().create_timer(4.0).timeout
	if layar == null or petualangan == null:
		return
	layar.tampil_akhir("[center][b]%s selesai[/b][/center]\n%s\n%s\n\nBerikutnya: %s. Pergi ke Dermaga Hulu dan belajar mengemudikan ketinting untuk menyusuri sungai." % [Istilah.bab("candi"), JelajahCandi.KESIMPULAN, petualangan.ringkasan() + _tutup_catatan("candi"), Istilah.bab("dermaga")])
	if _akhir_misi("candi"):
		return
	layar.tawarkan_jalur()
	if not layar.lanjut_ditekan.is_connected(_mulai_babak_sungai):
		layar.lanjut_ditekan.connect(_mulai_babak_sungai, CONNECT_ONE_SHOT)

func _mulai_babak_sungai() -> void:
	if karakter == null or layar == null or babak_sungai.tahap != "mati":
		return
	jelajah.berhenti()
	_mulai_catatan("sungai")
	Pemanasan.jalankan(self, kamera_jalan)
	babak_sungai.mulai(karakter, kamera_jalan as KameraPerahu, layar, petualangan, suara, jelajah.batasi)
	layar.umumkan(Istilah.bab("dermaga"), "Petunjuk candi mengarah ke laut lewat sungai. Pergi ke dermaga, lalu naik ketinting: perahu bermesin yang lincah di sungai.", 7.0)
	if not babak_sungai.selesai.is_connected(_saat_sungai_selesai):
		babak_sungai.selesai.connect(_saat_sungai_selesai)

func _saat_sungai_selesai() -> void:
	await get_tree().create_timer(5.0).timeout
	if layar == null or petualangan == null:
		return
	layar.tampil_akhir("[center][b]Latihan di Dermaga Hulu selesai[/b][/center]\nKamu sudah mengemudikan perahu ketinting dan melewati semua pelampung.\n%s\n\nBerikutnya: balap perahu melawan 3 pesaing. Ketinting ditarik dulu ke kaki air terjun di hulu, lalu semua berlomba mengitari bukit candi, melewati dua jembatan, sampai ke muara. Jawab kotak pertanyaan untuk %s, hindari batu, kayu hanyut, buaya, dan ikan toman." % [petualangan.ringkasan(), Istilah.TENAGA])
	if not layar.lanjut_ditekan.is_connected(_mulai_balap_sungai):
		layar.lanjut_ditekan.connect(_mulai_balap_sungai, CONNECT_ONE_SHOT)

func _mulai_balap_sungai() -> void:
	if karakter == null or layar == null or balap_sungai.tahap != "mati":
		return
	layar.panel_akhir.visible = false
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.4)
	await tw.finished
	if karakter == null or layar == null:
		return
	babak_sungai.berhenti()
	babak_sungai.perahu.visible = false
	KualitasAdaptif.atur_bayangan_dekat(false, get_viewport())
	if petualangan.berjalan.get("bab") != "sungai":
		_mulai_catatan("sungai")
		petualangan.berjalan["utuh"] = 0
	Pemanasan.jalankan(self, kamera_jalan)
	var rival: Array = DaftarKarakter.rival(sheet_pemain)
	balap_sungai.mulai(karakter, kamera_jalan as KameraPerahu, layar, petualangan, suara, sheet_pemain, rival)
	if not balap_sungai.selesai.is_connected(_saat_balap_sungai_selesai):
		balap_sungai.selesai.connect(_saat_balap_sungai_selesai)
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.5)
	layar.umumkan(Istilah.bab("sungai"), "%s Ikuti papan panah kuning di tikungan. Kotak pertanyaan memberi %s." % [PengawasInput.cara_perahu(), Istilah.TENAGA], 6.0)

func _saat_balap_sungai_selesai(peringkat: int) -> void:
	var layar_balapan := layar
	await get_tree().create_timer(4.0).timeout
	if layar == null or layar != layar_balapan or petualangan == null:
		return
	var urut := balap_sungai.peringkat()
	var baris := ""
	for n in urut.size():
		var i := balap_sungai.perahu.find(urut[n])
		var nama := "Kamu" if urut[n] == balap_sungai.pemain else DaftarKarakter.nama(balap_sungai.sheet[i]).capitalize()
		baris += "%d. %s\n" % [n + 1, nama]
	layar.tampil_akhir("[center][b]%s selesai[/b][/center]\nKamu finis di posisi %d dari %d.\n%sJawaban tepat langsung: %d  ·  setelah petunjuk: %d\n%s\n\nBerikutnya: %s. Sungai sudah sampai di laut, seperti petunjuk di candi. Bantu awak Kapal Ekspedisi Nusantara menyeberang ke Pulau Rahasia." % [Istilah.bab("sungai"), peringkat, urut.size(), baris, balap_sungai.benar, balap_sungai.salah, petualangan.ringkasan() + _tutup_catatan("sungai", peringkat), Istilah.bab("laut")])
	if _akhir_misi("sungai"):
		return
	layar.tawarkan_jalur()
	if not layar.lanjut_ditekan.is_connected(_mulai_babak_laut):
		layar.lanjut_ditekan.connect(_mulai_babak_laut, CONNECT_ONE_SHOT)

func _mulai_babak_laut() -> void:
	if karakter == null or layar == null or pelayaran.tahap != "mati":
		return
	layar.panel_akhir.visible = false
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.45)
	await tw.finished
	if karakter == null or layar == null or pelayaran.tahap != "mati":
		return
	balap_sungai.berhenti()
	_naik_kapal()
	layar.umumkan(Istilah.bab("laut"), "Kamu naik Kapal Ekspedisi Nusantara! Temui Kapten Daeng di ruang kapten untuk menentukan arah ke Pulau Rahasia.", 6.5)
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.6)

func _mulai_pelayaran_dari_simpanan() -> void:
	_naik_kapal()
	layar.umumkan(Istilah.bab("laut"), pelayaran.pesan_lanjut(), 5.5)

func _naik_kapal() -> void:
	PemutarMusik.siapkan(["laut", "badai", "pulau"])
	karakter.set_physics_process(true)
	karakter.visible = true
	_atur_tampak("laut")
	karakter_platform(false)
	Pemanasan.jalankan(self, kamera_jalan)
	var lanjutan := sambungan
	_mulai_catatan("laut")
	pelayaran.mulai(karakter, kamera_jalan, layar, petualangan, suara, not lanjutan)
	if not pelayaran.tamat.is_connected(_saat_laut_tamat):
		pelayaran.tamat.connect(_saat_laut_tamat)
	if not pelayaran.selesai.is_connected(_saat_pelayaran_selesai):
		pelayaran.selesai.connect(_saat_pelayaran_selesai)

func karakter_platform(nyala: bool) -> void:
	if karakter != null:
		karakter.platform_floor_layers = 0xFFFFFFFF if nyala else 0

func _saat_pelayaran_selesai() -> void:
	karakter_platform(true)
	karakter.batas = lingkungan.pulau.batasi
	kamera_jalan.ikuti(karakter, kamera_jalan.global_transform, atan2(lingkungan.pulau.arah_dermaga.x, lingkungan.pulau.arah_dermaga.z), 0.6)
	_saat_laut_selesai()

func _saat_laut_tamat(isi: String) -> void:
	layar.tampil_akhir(isi % _tutup_catatan("laut"))
	if _akhir_misi("laut"):
		return
	layar.tawarkan_jalur()

func _saat_laut_selesai(kembali := false) -> void:
	if karakter == null or layar == null:
		return
	if not kembali:
		_mulai_catatan("pulau")
	babak_laut.berhenti()
	_atur_tampak("laut")
	jelajah_pulau.mulai(karakter, kamera_jalan, layar, petualangan, suara)
	rintangan_pulau.mulai(karakter, kamera_jalan, layar, petualangan, suara)
	rahasia_pulau.mulai(karakter, kamera_jalan, layar, petualangan, suara)
	if not jelajah_pulau.selesai.is_connected(_saat_pulau_selesai):
		jelajah_pulau.selesai.connect(_saat_pulau_selesai)
	layar.umumkan(Istilah.bab("pulau"), "Selamat datang di Pulau Rahasia! Gua Terlarang hanya terbuka jika tiga keping pengetahuan bersatu. Cari di prasasti, air terjun, dan reruntuhan.", 7.0)

func _saat_pulau_selesai() -> void:
	if layar == null or petualangan == null:
		return
	var peti := "ditemukan" if petualangan.artefak.has("kompas_kuno") else "belum ditemukan"
	layar.tampil_akhir("[center][b]%s selesai[/b][/center]\nTiga keping pengetahuan membuka Gua Terlarang.\nKeping pengetahuan: %d/3  ·  Kotak pertanyaan tepat langsung: %d/%d\nKerang emas: %d/%d  ·  Peti kuno: %s\n%s\n\nBerikutnya: %s. \nMasuki gua: lanjutkan cerita. Jelajahi pulau: cari kerang dan peti yang tersisa (tambahan)." % [Istilah.bab("pulau"), jelajah_pulau.jumlah_keping(), rintangan_pulau.kotak_benar, rintangan_pulau.kotak.size(), rahasia_pulau.kerang_terkumpul(), RahasiaPulau.JUMLAH_KERANG, peti, petualangan.ringkasan() + _tutup_catatan("pulau"), Istilah.bab("gua")], "Masuki gua", "Jelajahi pulau")
	if _akhir_misi("pulau"):
		return
	layar.tawarkan_jalur()
	_pilihan_akhir(_mulai_bawah.bind(bab_gua), _kembali_ke_pulau)

func _pilihan_akhir(lanjut: Callable, kedua := Callable()) -> void:
	for s: Signal in [layar.lanjut_ditekan, layar.kedua_ditekan]:
		for c: Dictionary in s.get_connections():
			if (c["callable"] as Callable).get_object() == self and int(c["flags"]) & CONNECT_ONE_SHOT:
				s.disconnect(c["callable"])
	layar.lanjut_ditekan.connect(func() -> void: _pilih_akhir(lanjut), CONNECT_ONE_SHOT)
	if kedua.is_valid():
		layar.kedua_ditekan.connect(func() -> void: _pilih_akhir(kedua), CONNECT_ONE_SHOT)

func _pilih_akhir(pilihan: Callable) -> void:
	if layar == null:
		return
	layar.panel_akhir.visible = false
	pilihan.call()

func _kembali_ke_pulau() -> void:
	if bab_bawah != null:
		await _gelapkan()
		if karakter == null:
			return
		PemutarMusik.siapkan(["pulau"])
		bab_bawah.berhenti()
		bab_bawah = null
		_bawah_tanah(false)
		karakter.batas = lingkungan.pulau.batasi
		karakter.lantai_y = lingkungan.pulau.y_laut - 4.0
		_saat_laut_selesai(true)
		jelajah_pulau.kembali_dari_gua()
		jelajah_pulau.pulihkan()
		_sambut_di_pulau()
		return
	if jelajah_pulau.tamat:
		jelajah_pulau.kembali_dari_gua()

func _sambut_di_pulau() -> void:
	var n := jelajah_pulau.jumlah_keping()
	layar.umumkan(Istilah.bab("pulau"), "Gua Terlarang sudah terbuka. Masuk ke gua, atau cari rahasia pulau yang tersisa." if n == 3 else "Keping pengetahuan yang sudah dikumpulkan tetap tersimpan (%d/3)." % n, 5.5)

func _gelapkan(detik := 0.35) -> void:
	var tw := create_tween()
	tw.tween_method(layar.gelap, layar.layar_hitam.color.a, 1.0, detik)
	await tw.finished

func _bawah_tanah(ya: bool, env: Environment = null) -> void:
	for n in tersembunyi:
		if is_instance_valid(n):
			n.visible = true
	tersembunyi.clear()
	matahari.visible = not ya
	udara.environment = env if ya else udara_luar
	if kamera_jalan != null:
		kamera_jalan.far = 260.0 if ya else 2400.0
	if not ya:
		return
	var luar: Array[Node3D] = [trek, lingkungan, jalur, taman, rintangan, jelajah, babak_sungai, balap_sungai, babak_laut, pelayaran, pelayaran.kapal, pelayaran.kapal.visual, jelajah_pulau, rintangan_pulau, rahasia_pulau]
	for k in karts:
		luar.append(k)
	if lajur != null:
		luar.append(lajur)
	for n in luar:
		if n.visible:
			n.visible = false
			tersembunyi.append(n)

func _mulai_bawah(bab: BabBawah) -> void:
	if karakter == null or layar == null or menuju_bawah:
		return
	menuju_bawah = true
	var pejalan := karakter
	await _gelapkan(0.05 if layar.layar_hitam.color.a > 0.9 else 0.35)
	if karakter == null or layar == null or karakter != pejalan:
		return
	jelajah_pulau.berhenti()
	rintangan_pulau.berhenti()
	rahasia_pulau.berhenti()
	if bab_bawah != null:
		bab_bawah.berhenti()
		_bawah_tanah(false)
	bab_bawah = null
	karakter.set_physics_process(false)
	for lain: BabBawah in [bab_gua, bab_perut, bab_jantung]:
		if lain != bab:
			lain.buang()
	layar.tujuan("")
	layar.memuat("Memasuki %s..." % Istilah.bab(bab.kunci()))
	PemutarMusik.siapkan(["gua", "tegang", "latar_gua"])
	bab.cicil = bertahap
	await bab.bangun()
	if karakter == null or layar == null or karakter != pejalan:
		return
	menuju_bawah = false
	bab_bawah = bab
	_bawah_tanah(true, bab.udara())
	karakter.arah_paksa = Vector3.ZERO
	karakter.set_physics_process(true)
	bab.ruang.visible = true
	_mulai_catatan(bab.kunci())
	var hangat := Pemanasan.jalankan(bab, kamera_jalan, [], [karakter], true)
	bab.mulai(karakter, kamera_jalan as KameraPerahu, layar, petualangan, suara)
	if hangat != null and bertahap:
		await hangat.selesai
		if layar == null or karakter != pejalan:
			return
	layar.memuat("")
	var tw := create_tween()
	tw.tween_interval(0.1)
	tw.tween_method(layar.gelap, 1.0, 0.0, 0.7)

func _saat_bab_bawah_selesai() -> void:
	if layar == null or petualangan == null or bab_bawah == null:
		return
	layar.tujuan("")
	var lanjut: BabBawah = {"gua": bab_perut, "perut": bab_jantung}.get(bab_bawah.kunci())
	var berikut: String = Istilah.bab(Petualangan.LANJUTAN.get(bab_bawah.kunci(), "jantung"))
	layar.tampil_akhir("[center][b]%s selesai[/b][/center]\n%s\nPertanyaan tepat langsung: %d/%d  ·  Mengulang: %d kali\n%s\n\nBerikutnya: %s." % [Istilah.bab(bab_bawah.kunci()), bab_bawah.rekap(), bab_bawah.jawab_benar, bab_bawah.jawab_soal, bab_bawah.jumlah_ulang(), petualangan.ringkasan() + _tutup_catatan(bab_bawah.kunci()), berikut], "Lanjutkan" if lanjut != null else "Pulang ke kampung", "Kembali ke pulau")
	if _akhir_misi(bab_bawah.kunci()):
		return
	if lanjut != null:
		layar.tawarkan_jalur()
	_pilihan_akhir(_mulai_bawah.bind(lanjut) if lanjut != null else _dari_jantung, _kembali_ke_pulau)

func _dari_jantung() -> void:
	await _gelapkan()
	if karakter == null or bab_bawah == null:
		return
	bab_bawah.berhenti()
	bab_bawah = null
	_bawah_tanah(false)
	if petualangan.babak == "kampung":
		_mulai_kampung(false)
	else:
		_mulai_pulang()

func _mulai_pulang() -> void:
	PemutarMusik.siapkan(["pulau", "laut", "kampung"])
	pulang.mulai(karakter, kamera_jalan as KameraPerahu, layar, petualangan, suara)

func _mulai_kampung(sambutan: bool) -> void:
	PemutarMusik.siapkan(["kampung"])
	pusat.mulai(karakter, kamera_jalan as KameraPerahu, layar, petualangan, suara, sambutan)

func buka_bab(id: String) -> void:
	var pemain := sheet_pemain
	intro_aktif = id == "balap"
	mulai_balapan(pemain)
	ulang_bab = true
	if id != "balap":
		mulai_petualangan({"sungai": "dermaga", "laut": "sungai", "pulau": "laut", "gua": "ulang_gua", "perut": "gua", "jantung": "perut"}.get(id, id))

func _ganti_karakter(id: String) -> void:
	var simpanan := Petualangan.muat()
	simpanan.karakter = DaftarKarakter.sah(id)
	simpanan.simpan()
	intro_aktif = false
	mulai_balapan(id)
	mulai_petualangan("kampung")

func _arahkan(cari: Callable) -> void:
	if Engine.get_process_frames() % 10 != 0:
		return
	var ke: Vector3 = cari.call(karakter.global_position)
	if ke == Vector3.INF or jelajah.sibuk:
		layar.tanpa_penunjuk()
	else:
		layar.penunjuk(ke)

func _process(dt: float) -> void:
	if not mode_jalan or menuju_bawah or karakter == null or layar == null or jalur == null:
		return
	if petualangan != null and not PengawasInput.sibuk() and not layar.panel_akhir.visible:
		petualangan.tambah_waktu(dt)
	var g: Vector3 = jalur.rancangan["gerbang"]
	var d := Vector2(karakter.global_position.x - g.x, karakter.global_position.z - g.z).length()
	if babak_sungai != null and babak_sungai.tahap != "mati":
		return
	if balap_sungai != null and balap_sungai.tahap != "mati":
		return
	if babak_laut != null and babak_laut.tahap != "mati":
		return
	if pelayaran != null and pelayaran.tahap != "mati":
		return
	if pulang.aktif or pusat.aktif:
		return
	if bab_bawah != null:
		if not bab_bawah.sibuk:
			layar.tujuan(bab_bawah.teks_tujuan(), bab_bawah.teks_bantuan())
		return
	if jelajah_pulau != null and (jelajah_pulau.aktif or jelajah_pulau.tamat):
		if not jelajah_pulau.sibuk:
			layar.tujuan(jelajah_pulau.teks_tujuan(karakter.global_position) + "  ·  " + rahasia_pulau.teks(), jelajah_pulau.teks_bantuan())
		return
	if jalur.sudah_sampai and jelajah != null:
		layar.tujuan(jelajah.teks_tujuan(karakter.global_position), "" if jelajah.tamat else "candi.titik")
		_arahkan(jelajah.arah_tuju)
	elif rintangan.teka.aktif and rintangan.teka.di_halaman(karakter.global_position):
		layar.tujuan(rintangan.teka.teks_tujuan(), "candi.teka")
		layar.tanpa_penunjuk()
	else:
		layar.tujuan("Tujuan: Gerbang Candi  ·  %d m" % int(d), "candi.jalan")
		_arahkan(func(p: Vector3) -> Vector3: return rintangan.titik(rintangan.jarak_jalan(p).x + 10.0))
