class_name Kepulangan
extends Node3D

signal tiba

const BARANG := ["Ransel perbekalan", "Lentera", "Tali panjat"]
const JARAK_AMBIL := 2.2
const LAJU_PULANG := 11.0
const LAYAR_JAUH := 260.0
const JEDA_KATA := 9.0
const MEJA := Vector3(0.0, KapalPinisi.DEK_Y, 3.2)
const JARAK_MEJA := 2.6
const AWAL_KART := 40
const AKHIR_KART := 188
const LEWAT_KART := 260
const WARGA_DERMAGA := ["ibu_ratna", "pak_tulus", "budi", "wulan", "pak_made", "ibu_sinta"]
const KATA_PULAU := "Kita berhasil! Sekarang kita tahu rahasia pulau ini. Saatnya kembali. Teman-teman di kampung pasti menunggu kabar kita."
const KATA_LAUT := "Ingatkah kalian perjalanan kita? Dari lintasan balap, Candi Borobudur, sungai, kapal, hingga dunia di bawah tanah. Setiap tempat memberikan pelajaran yang berbeda."
const KATA_AJARAN := "Petualangan ini mengajarkan kita bahwa keberanian saja tidak cukup. Kita juga membutuhkan pengetahuan, kerja sama, dan ketekunan."
const CATATAN := [
	["Bab 1 dan 2", "Berpacu ke Borobudur, lalu membaca cerita pada reliefnya."],
	["Bab 3 dan 4", "Menyusuri sungai sampai muara, lalu menyeberangi laut bersama awak kapal."],
	["Bab 5", "Mengumpulkan keping pengetahuan untuk membuka pintu batu di Pulau Rahasia."],
	["Bab 6 dan 7", "Lolos dari gua, lalu menemukan dunia yang hidup di perut bumi."],
	["Bab 8", "Menyatukan semua petunjuk dan membaca pesan di Jantung Bumi."],
]

var dunia: Node3D
var pemain: KarakterJalan
var kamera: KameraPerahu
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var pulau: PulauMisteri
var pelayaran: Pelayaran
var aktif := false
var tahap := ""
var sesi := 0
var sibuk := false
var waktu := 0.0
var barang: Array[Node3D] = []
var diambil := 0
var pemandu: Warga
var warga: Array[Warga] = []
var kepala: Warga
var isi_tahap: Node3D
var jarak := 0.0
var laju := 0.0
var catatan_dibaca := false
var ikut_kapal := false
var meja_tabrak: CollisionShape3D
var ui: LayarPulang
var idx_kart := 0
var titik_kart := Vector3.ZERO
var adegan: Adegan

func siapkan(d: Node3D) -> void:
	dunia = d
	process_physics_priority = -20
	set_process(false)
	set_physics_process(false)

static func tahap_tersimpan(p: Petualangan) -> String:
	if p.xp_sumber.has("pulang.dermaga"):
		return "jalan"
	if p.xp_sumber.has("pulang.kapal"):
		return "dermaga"
	if p.xp_sumber.has("pulang.pulau"):
		return "kapal"
	return "pulau"

func mulai(k: KarakterJalan, kam: KameraPerahu, ly: LayarJalan, pt: Petualangan, sr: AudioManager, awal := "") -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	pulau = dunia.lingkungan.pulau
	pelayaran = dunia.pelayaran
	aktif = true
	ui = LayarPulang.new()
	add_child(ui)
	if not layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.connect(_saat_aksi)
	set_process(true)
	set_physics_process(true)
	_masuk(awal if awal != "" else tahap_tersimpan(pt))

func berhenti() -> void:
	if not aktif:
		return
	sesi += 1
	aktif = false
	_keluar_tahap()
	tahap = ""
	set_process(false)
	set_physics_process(false)
	if ui != null:
		ui.queue_free()
		ui = null
	if is_instance_valid(layar) and layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.disconnect(_saat_aksi)

func _masuk(nama: String) -> void:
	sesi += 1
	var s := sesi
	sibuk = true
	layar.atur_aksi("")
	layar.tanpa_penunjuk()
	pemain.terkunci = true
	if layar.layar_hitam.color.a < 0.9:
		var tw := create_tween()
		tw.tween_method(layar.gelap, layar.layar_hitam.color.a, 1.0, 0.45)
		await tw.finished
		if s != sesi:
			return
	_keluar_tahap()
	tahap = nama
	waktu = 0.0
	isi_tahap = Node3D.new()
	add_child(isi_tahap)
	call("_mulai_" + nama)
	Pemanasan.jalankan(isi_tahap, kamera)
	var tw2 := create_tween()
	tw2.tween_interval(0.1)
	tw2.tween_method(func(f: float) -> void:
		if is_instance_valid(layar):
			layar.gelap(f), 1.0, 0.0, 0.7)

func _keluar_tahap() -> void:
	if is_instance_valid(adegan):
		adegan.batal()
	adegan = null
	if isi_tahap != null:
		isi_tahap.queue_free()
		isi_tahap = null
	barang.clear()
	warga.clear()
	pemandu = null
	kepala = null
	if ui != null and ui.terbuka:
		ui._bersihkan()
	if is_instance_valid(layar):
		layar.atur_aksi("")
		layar.tanpa_penunjuk()
		layar.kanvas.visible = true
		layar.set_process_input(true)
	match tahap:
		"kapal":
			pelayaran.ombak.visible = false
			(pelayaran.awak["kapten"]["node"] as Node3D).visible = true
			if meja_tabrak != null:
				meja_tabrak.queue_free()
				meja_tabrak = null
			if is_instance_valid(pemain):
				pemain.batas = Callable()
				pemain.ubah_tampil = Callable()
				dunia.karakter_platform(true)
		"dermaga":
			if is_instance_valid(pemain):
				pemain.tumpangan = null
				pemain.set_physics_process(true)
		"jalan":
			_lepas_kart()

func _catat(kunci: String) -> void:
	petualangan.tambah_xp(0, kunci)
	layar.xp(petualangan.xp)
	if suara != null:
		suara.bunyi("benar", -6.0)

static func pandang(dari: Vector3, ke: Vector3) -> Transform3D:
	return Transform3D(Basis(), dari).looking_at(ke, Vector3.UP)

func _tapak(p: Vector3) -> Vector3:
	var q := PhysicsRayQueryParameters3D.create(p + Vector3.UP * 4.0, p + Vector3.DOWN * 6.0, 1 | (1 << 5))
	var kena := get_world_3d().direct_space_state.intersect_ray(q)
	return kena["position"] if not kena.is_empty() else p

func _bebaskan() -> void:
	sibuk = false
	pemain.terkunci = false
	layar.kanvas.visible = true

func _mulai_pulau() -> void:
	dunia._atur_tampak("laut")
	dunia.rintangan_pulau.visible = false
	dunia.rahasia_pulau.visible = false
	dunia.karakter_platform(true)
	pelayaran.kapal.tempatkan(pelayaran._transform_rute(pelayaran.panjang, 0.0))
	kamera.far = 2400.0
	diambil = 0
	pemain.batas = pulau.batasi
	pemain.lantai_y = pulau.y_laut - 4.0
	var ke: Vector3 = pulau.titik["arah_gua"]
	var depan: Vector3 = pulau.titik["gua_depan"]
	var awal := _di_pulau(depan - ke * 1.6)
	pemain.tempatkan(awal + Vector3.UP * 0.2, atan2(-ke.x, -ke.z))
	pemain.visible = true
	pemandu = Warga.buat("daeng", true)
	isi_tahap.add_child(pemandu)
	var samping := ke.cross(Vector3.UP)
	pemandu.taruh(_di_pulau(depan - ke * 4.6 + samping * 0.5), atan2(ke.x, ke.z))
	pemandu.lihat = pemain
	var letak := titik_barang()
	for i in letak.size():
		var b := Node3D.new()
		isi_tahap.add_child(b)
		b.global_position = letak[i]
		_buat_barang(b, i)
		barang.append(b)
	_adegan_pulau(awal, ke, samping)

func _di_pulau(p: Vector3) -> Vector3:
	return Vector3(p.x, pulau.tinggi(p.x, p.z), p.z)

func titik_barang() -> Array[Vector3]:
	var jalan := pulau.jalan_setapak
	var akhir := jalan.size() - 1
	var pilih := akhir
	var dekat := INF
	for i in range(akhir - 45, akhir):
		var d := Vector2(jalan[i].x - pulau.dermaga_awal.x, jalan[i].z - pulau.dermaga_awal.z).length()
		if d < dekat:
			dekat = d
			pilih = i
	var hasil: Array[Vector3] = []
	hasil.append(_di_pulau(jalan[(akhir + pilih) / 2]))
	hasil.append(_di_pulau(jalan[pilih]))
	hasil.append(_di_pulau(jalan[pilih].lerp(pulau.dermaga_awal, 0.66)))
	return hasil

func _buat_barang(induk: Node3D, i: int) -> void:
	var st := Rakit.baru()
	match i:
		0:
			Rakit.kotak_halus(st, Transform3D(Basis(), Vector3(0, 0.36, 0)), Vector3(0.62, 0.7, 0.38), Color("8a5a2b"), 0.12, 2)
			Rakit.kotak_halus(st, Transform3D(Basis(), Vector3(0, 0.26, 0.23)), Vector3(0.42, 0.32, 0.14), Color("a8743c"), 0.05, 2)
			Rakit.putar(st, Transform3D(Basis(Vector3.BACK, PI / 2.0), Vector3(0.36, 0.78, 0)), [Vector2(0.0, 0.0), Vector2(0.12, 0.0), Vector2(0.12, 0.72), Vector2(0.0, 0.72)], 12, Color("2f8f6b"))
		1:
			Rakit.putar(st, Transform3D(), [Vector2(0.2, 0.0), Vector2(0.2, 0.09), Vector2(0.13, 0.12)], 14, Color("5a4632"))
			Rakit.putar(st, Transform3D(Basis(), Vector3(0, 0.12, 0)), [Vector2(0.13, 0.0), Vector2(0.17, 0.16), Vector2(0.12, 0.36)], 14, Color("ffd766"))
			Rakit.putar(st, Transform3D(Basis(), Vector3(0, 0.48, 0)), [Vector2(0.16, 0.0), Vector2(0.15, 0.06), Vector2(0.05, 0.14), Vector2(0.0, 0.14)], 14, Color("5a4632"))
		_:
			for k in 4:
				Rakit.putar(st, Transform3D(Basis(), Vector3(0, 0.05 + 0.09 * k, 0)), [Vector2(0.24, -0.045), Vector2(0.32, 0.0), Vector2(0.24, 0.045), Vector2(0.16, 0.0), Vector2(0.24, -0.045)], 18, Color("d6b26a").darkened(0.08 * float(k % 2)))
	Rakit.pasang(induk, st, Rakit.bahan_warna(0.8))
	Rakit.suar_tuju(induk, 1.2, 7.0, 0.14, Color("fbbf24"))

func _adegan_pulau(awal: Vector3, ke: Vector3, samping: Vector3) -> void:
	var s := sesi
	layar.kanvas.visible = false
	adegan = Adegan.mulai(self, "pulang.pulau", petualangan, kamera)
	var a := adegan
	var tengah := awal - ke * 1.6 + Vector3.UP * 1.3
	kamera.sorot(pandang(tengah - ke * 1.0 + samping * 5.4 + Vector3.UP * 0.7, tengah + Vector3.UP * 0.5), 0.01)
	pemandu.gaya = "bicara"
	layar.umumkan(Warga.nama("daeng"), KATA_PULAU, JEDA_KATA)
	pemain.lakukan("salam")
	await a.tunggu(JEDA_KATA)
	if s != sesi:
		return
	a.selesai()
	pemandu.gaya = "lambai"
	_bebaskan()
	var tuju := barang[0].global_position - pemain.global_position
	kamera.ikuti(pemain, kamera.global_transform, atan2(-tuju.x, -tuju.z), 1.1)
	layar.umumkan("Saatnya pulang", "%s" % JalurEkspedisi.kata("Ikuti panah kuning dan ambil 3 perlengkapan yang tertinggal di jalan menuju pantai, lalu naik kapal di dermaga.", "Ambil 3 perlengkapan yang tertinggal di jalan menuju pantai, lalu naik kapal di dermaga.", "3 perlengkapan tertinggal di jalan menuju pantai. Temukan, lalu naik kapal."), 5.5)

func _proses_pulau() -> void:
	var p := pemain.global_position
	if diambil < barang.size():
		var tuju := barang[diambil].global_position
		layar.penunjuk(tuju)
		_pandu(tuju, BARANG[diambil])
		layar.tujuan("Ambil %s (%d/%d)  ·  %d m" % [String(BARANG[diambil]).to_lower(), diambil, barang.size(), int(_datar(p, tuju))], "pulang.barang")
		for i in range(diambil, barang.size()):
			if i == diambil and _datar(p, barang[i].global_position) < JARAK_AMBIL:
				barang[i].visible = false
				diambil += 1
				if suara != null:
					suara.bunyi("benar", -5.0)
				layar.umumkan("%s diambil" % BARANG[i], "Semua perlengkapan lengkap. Naik ke kapal di ujung dermaga." if diambil == barang.size() else "Lanjutkan ke perlengkapan berikutnya.", 3.0)
				return
		return
	layar.penunjuk(pulau.turun)
	_pandu(pulau.turun, "Dermaga")
	var jauh := _datar(p, pulau.turun)
	layar.tujuan("Naik kapal di dermaga  ·  %d m" % int(jauh), "pulang.kapal")
	layar.atur_aksi("NAIK KAPAL" if jauh < 4.0 else "")

func _pandu(tuju: Vector3, nama: String) -> void:
	var peta := layar.peta
	if not peta.aktif():
		peta.pasang(PetaNavigasi.data_pulau(pulau), petualangan)
	if Engine.get_physics_frames() % 10 == 0:
		var p := PetaNavigasi.datar(pemain.global_position)
		peta.perbarui(pemain.global_position, Vector3(sin(pemain.hadap), 0, cos(pemain.hadap)), PetaNavigasi.rute_jalan(peta.data["jalan"], p, PetaNavigasi.datar(tuju)), nama)

static func _datar(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()

func _transform_pulang(d: float) -> Transform3D:
	var pos := pelayaran.labuh - pelayaran.maju_rute * d
	pos.y = pulau.y_laut
	return Transform3D(Basis.looking_at(pelayaran.maju_rute, Vector3.UP), pos)

func _mulai_kapal() -> void:
	layar.peta.lepas()
	dunia._atur_tampak("laut")
	dunia.rintangan_pulau.visible = false
	dunia.rahasia_pulau.visible = false
	dunia.karakter_platform(false)
	var kapal := pelayaran.kapal
	jarak = 40.0
	laju = 5.0
	catatan_dibaca = false
	kapal.goyang = 0.3
	kapal.tempatkan(_transform_pulang(jarak))
	pelayaran.ombak.visible = true
	pelayaran.tutup_palka.visible = true
	pelayaran.tutup_tabrak.disabled = false
	for i in kapal.layar_kain.size():
		kapal.atur_layar(i, 1.0)
		kapal.layar_kain[i].scale.y = 1.0
	for t in pelayaran.tanda_node:
		t.visible = false
	for kunci: String in pelayaran.awak:
		(pelayaran.awak[kunci]["tanda"] as Label3D).visible = false
	(pelayaran.awak["kapten"]["node"] as Node3D).visible = false
	kamera.far = 2400.0
	pemain.visible = true
	pemain.batas = kapal.batasi
	pemain.ubah_tampil = func(t: Transform3D) -> Transform3D: return kapal.ikut_goyang(t) if kapal.di_atas_kapal(t.origin) else t
	pemain.lantai_y = -1000.0
	pemain.tempatkan(kapal.titik(Vector3(1.7, KapalPinisi.DEK_Y + 0.15, 8.2)), kapal.yaw() + PI)
	_buat_meja(kapal)
	pemandu = Warga.buat("daeng", true)
	isi_tahap.add_child(pemandu)
	_adegan_kapal()

func _buat_meja(kapal: KapalPinisi) -> void:
	var meja := Node3D.new()
	kapal.visual.add_child(meja)
	isi_tahap.tree_exiting.connect(meja.queue_free)
	meja.position = MEJA
	var st := Rakit.baru()
	for x: float in [-1.0, 1.0]:
		for z: float in [-0.3, 0.3]:
			Rakit.kotak(st, Transform3D(Basis(), Vector3(x, 0.38, z)), Vector3(0.1, 0.76, 0.1), Color("5b3a22"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.8, 0)), Vector3(2.4, 0.08, 0.86), Color("8b5a2b"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.85, 0)), Vector3(2.0, 0.02, 0.7), Color("b72729"))
	var ada := Pencapaian.PENINGGALAN.filter(func(d: Dictionary) -> bool: return Pencapaian.punya(petualangan, d["id"]))
	for i in ada.size():
		var x := (float(i) - float(ada.size() - 1) / 2.0) * 0.3
		Pencapaian.benda(st, ada[i], Transform3D(Basis(), Vector3(x, 0.86, 0.1 if i % 2 == 0 else -0.16)))
	Rakit.pasang(meja, st, Rakit.bahan_warna(0.6))
	meja_tabrak = CollisionShape3D.new()
	var bentuk := BoxShape3D.new()
	bentuk.size = Vector3(2.4, 0.9, 0.86)
	meja_tabrak.shape = bentuk
	meja_tabrak.position = MEJA + Vector3.UP * 0.45
	kapal.badan.add_child(meja_tabrak)

func _kamera_buritan() -> Transform3D:
	var k := pelayaran.kapal
	return pandang(k.titik(Vector3(13.0, 11.0, 24.0)), k.titik(Vector3(-3.0, 5.0, -20.0)))

func _adegan_kapal() -> void:
	var s := sesi
	layar.kanvas.visible = false
	layar.tujuan("")
	adegan = Adegan.mulai(self, "pulang.kapal", petualangan, kamera)
	var a := adegan
	kamera.sorot(_kamera_buritan(), 0.01)
	ikut_kapal = true
	PetaBayangan.ikuti(pelayaran.kapal.visual)
	layar.umumkan("Selamat tinggal, %s" % Istilah.PULAU, "Kapal Ekspedisi Nusantara berlayar pulang.", 4.0)
	await a.tunggu(5.0)
	if s != sesi:
		return
	layar.umumkan(Warga.nama("daeng"), KATA_LAUT, JEDA_KATA)
	await a.tunggu(4.0)
	if s != sesi:
		return
	a.selesai()
	ikut_kapal = false
	PetaBayangan.ikuti(null)
	_bebaskan()
	kamera.ikuti(pemain, kamera.global_transform, pelayaran.kapal.yaw(), 1.6)
	pelayaran.kapal.ramah_kamera(kamera)

func _proses_kapal(dt: float) -> void:
	var k := pelayaran.kapal
	pelayaran.ombak.ikuti(k.titik(Vector3.ZERO), waktu, 0.25)
	if ikut_kapal:
		kamera.paku = _kamera_buritan()
	pemandu.global_transform = k.visual.global_transform * Transform3D(Basis(Vector3.UP, pemandu.hadap), Vector3(-1.9, KapalPinisi.DEK_Y, 3.6))
	var ke := k.visual.global_transform.affine_inverse() * pemain.posisi_tampil() - Vector3(-1.9, 0, 3.6)
	pemandu.hadap = lerp_angle(pemandu.hadap, atan2(ke.x, ke.z), 1.0 - exp(-4.0 * dt))
	pemandu.gaya = "bicara" if layar.waktu_spanduk > 0.0 else "diam"
	if sibuk:
		return
	if catatan_dibaca:
		layar.tujuan("Berlayar pulang")
		layar.atur_aksi("")
		layar.tanpa_penunjuk()
		return
	var meja := k.titik(MEJA)
	var dekat := _datar(pemain.global_position, meja) < JARAK_MEJA
	layar.tujuan("Buka catatan perjalanan di meja peninggalan", "pulang.catatan")
	layar.penunjuk(meja)
	layar.atur_aksi("BACA CATATAN" if dekat else "")

func _buka_catatan() -> void:
	sibuk = true
	pemain.terkunci = true
	layar.atur_aksi("")
	layar.set_process_input(false)
	layar.lepas_sentuhan()
	ui.buka("Catatan Perjalanan", _catatan_tutup)
	for c: Array in CATATAN:
		ui.baris(c[0], c[1])
	ui.teks("Benda peninggalan di meja: %d dari %d. Semua akan dipajang di Galeri Peninggalan." % [Pencapaian.peninggalan(petualangan), Pencapaian.PENINGGALAN.size()], 22, Tema.TINTA_JUDUL)
	ui.tombol("Tutup catatan", ui.tutup_panel, "TombolUtama")
	ui.tampil()

func _catatan_tutup() -> void:
	var s := sesi
	layar.set_process_input(true)
	catatan_dibaca = true
	_bebaskan()
	layar.umumkan(Warga.nama("daeng"), KATA_AJARAN, JEDA_KATA)
	await get_tree().create_timer(JEDA_KATA + 0.5).timeout
	if s != sesi:
		return
	_sampai_muara()

func _sampai_muara() -> void:
	if tahap != "kapal":
		return
	_catat("pulang.kapal")
	_masuk("dermaga")

func _mulai_dermaga() -> void:
	dunia._atur_tampak("candi")
	dunia.rintangan.visible = false
	kamera.far = 600.0
	var d: DermagaHulu = dunia.babak_sungai.dermaga
	var r := d.rancangan
	var perahu: Perahu = dunia.babak_sungai.perahu
	perahu.visible = true
	pemain.lantai_y = float(r["tanah_y"]) - 6.0
	pemain.batas = d.batasi
	pemain.visible = true
	pemain.ekspresi = "gembira"
	pemain.naik_ke(perahu.kursi)
	var jalan: PackedVector3Array = r["jalan"]
	var n := jalan.size() - 1
	for i in WARGA_DERMAGA.size():
		var k := maxi(n - 1 - i / 2, 1)
		var maju := (jalan[k - 1] - jalan[k]).normalized()
		var sisi := maju.cross(Vector3.UP) * (3.3 if i % 2 == 0 else -3.3)
		var w := Warga.buat(WARGA_DERMAGA[i]).padatkan()
		isi_tahap.add_child(w)
		w.taruh(_tapak(jalan[k] + sisi + maju * (0.8 if i % 2 == 0 else -0.6)), 0.0)
		w.lihat = pemain
		w.gaya = "lambai" if i % 3 != 2 else "sorak"
		warga.append(w)
	kepala = Warga.buat("kepala", true).padatkan()
	isi_tahap.add_child(kepala)
	var ujung: Vector3 = r["ujung"]
	var ke_darat := (jalan[n] - ujung).normalized()
	var lintang := ke_darat.cross(Vector3.UP)
	kepala.taruh(_tapak(jalan[n] + ke_darat * 0.6 + lintang * 1.5), 0.0)
	kepala.lihat = pemain
	kepala.gaya = "lambai"
	_buat_umbul(jalan)
	var kk := maxi(n - 5, 1)
	titik_kart = jalan[kk]
	var arah_kart := (jalan[kk - 1] - jalan[kk]).normalized()
	dunia.kart.visible = true
	dunia.kart.terkunci = true
	dunia.kart.tempatkan(Transform3D(Basis(), titik_kart + arah_kart.cross(Vector3.UP) * 0.9 + Vector3.UP * 0.5), atan2(-arah_kart.x, -arah_kart.z))
	_adegan_dermaga(perahu, r, ke_darat, lintang)

func _buat_umbul(jalan: PackedVector3Array) -> void:
	var st := Rakit.baru()
	var kain_t: Array[Transform3D] = []
	var n := jalan.size() - 1
	for k in range(maxi(n - 6, 1), n + 1):
		var maju := (jalan[k] - jalan[k - 1]).normalized()
		for s: float in [-1.0, 1.0]:
			var kaki := _tapak(jalan[k] + maju.cross(Vector3.UP) * s * 4.6)
			Rakit.tabung(st, [kaki, kaki + Vector3.UP * 4.4], [0.05, 0.035], 6, Color("e8e8e4"))
			var b := Basis(maju, Vector3.UP, maju.cross(Vector3.UP))
			kain_t.append(Transform3D(b, kaki + Vector3.UP * 3.9 + maju * 0.65))
	Rakit.pasang(isi_tahap, st, Rakit.bahan_warna(0.5))
	var kain := QuadMesh.new()
	kain.size = Vector2(1.25, 0.84)
	kain.subdivide_width = 8
	kain.material = BahanAlam.bendera()
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = kain
	mm.instance_count = kain_t.size()
	for i in kain_t.size():
		mm.set_instance_transform(i, kain_t[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	isi_tahap.add_child(mmi)

func _adegan_dermaga(perahu: Perahu, r: Dictionary, ke_darat: Vector3, lintang: Vector3) -> void:
	var s := sesi
	layar.kanvas.visible = false
	layar.tujuan("")
	adegan = Adegan.mulai(self, "pulang.dermaga", petualangan, kamera)
	var a := adegan
	var hilir: Vector3 = r["hilir"]
	var tambat: Vector3 = r["tambat"]
	var ujung: Vector3 = r["ujung"]
	var arah := atan2(-hilir.x, -hilir.z)
	var maju := func(f: float) -> void:
		perahu.tempatkan(tambat + hilir * 26.0 * (1.0 - f) * (1.0 - f), arah)
	maju.call(0.0)
	kamera.sorot(pandang(ujung + ke_darat * 7.0 - hilir * 7.0 + Vector3.UP * 6.0, tambat + hilir * 9.0), 0.01)
	layar.umumkan("Dermaga Hulu", "Bendera berkibar dan warga melambaikan tangan menyambut kalian.", 5.0)
	var tw := create_tween()
	tw.tween_method(maju, 0.0, 1.0, 5.0)
	await a.tuntas(tw)
	if s != sesi:
		return
	pemain.turun_dari(dunia.babak_sungai.dermaga.titik_naik() + Vector3.UP * 0.1, atan2(ke_darat.x, ke_darat.z))
	pemain.terkunci = true
	pemain.lakukan("salam")
	kamera.sorot(pandang(kepala.global_position - ke_darat * 4.4 - lintang * 1.9 + Vector3.UP * 1.9, kepala.global_position + Vector3.UP * 1.9), 1.6)
	layar.umumkan(Warga.nama("kepala"), "Akhirnya kapal kalian terlihat! Naiklah kart lewat jembatan merah. Seluruh warga menunggu di kampung.", 6.5)
	await a.tunggu(6.5)
	if s != sesi:
		return
	a.selesai()
	_bebaskan()
	kamera.ikuti(pemain, kamera.global_transform, atan2(-ke_darat.x, -ke_darat.z), 1.2)
	layar.umumkan("Pulanglah ke %s" % Istilah.KAMPUNG, "Ikuti jalan dari dermaga dan naik kart yang sudah disiapkan warga.", 5.0)

func _proses_dermaga() -> void:
	var tuju: Vector3 = dunia.kart.global_position
	var jauh := _datar(pemain.global_position, tuju)
	layar.penunjuk(tuju)
	layar.tujuan("Pulanglah ke %s  ·  %d m" % [Istilah.KAMPUNG, int(jauh)], "pulang.kart")
	layar.atur_aksi("NAIK KART" if jauh < 4.2 else "")

func _mulai_jalan() -> void:
	dunia._atur_tampak("candi")
	dunia.rintangan.visible = false
	KualitasAdaptif.atur_bayangan_dekat(false, get_viewport())
	pemain.visible = false
	pemain.batas = Callable()
	pemain.set_physics_process(false)
	layar.kanvas.visible = false
	layar.lepas_sentuhan()
	layar.set_process_input(false)
	var kart: KartController = dunia.kart
	idx_kart = AWAL_KART
	var t: Array = dunia._titik_lintasan(AWAL_KART, 0.0, 0.8)
	kart.visible = true
	kart.tempatkan(t[0], t[1])
	kart.ai = null
	kart.cari_pulih = func() -> Array: return dunia._titik_lintasan(idx_kart, 0.0, 0.6)
	kart.terkunci = false
	dunia._sembunyikan_pengemudi(false)
	dunia.sentuh.visible = true
	dunia.sentuh.set_process_input(true)
	dunia.sentuh.kemudi(true)
	if suara != null:
		suara.diam = false
	var kk: KartCamera = dunia.kamera
	kk.current = true
	kk.ikuti(kart)
	sibuk = false
	layar.umumkan("Pulanglah ke %s" % Istilah.KAMPUNG, "Tekan GAS dan lewati jembatan merah menuju kampung.", 5.0)

func _proses_jalan() -> void:
	var kart: KartController = dunia.kart
	kart.terkunci = false
	var trek: TrackBuilder = dunia.trek
	var i := trek.indeks_terdekat(kart.global_position, posmod(idx_kart - 14, trek.jumlah), 60)
	idx_kart = i
	if i < AWAL_KART - 12 or i > LEWAT_KART:
		idx_kart = AWAL_KART
		kart.pulihkan()
	layar.tujuan("Lewati jembatan merah  ·  %d m" % maxi(int(float(AKHIR_KART - i) * 1.05), 0), "pulang.jalan")
	if i >= AKHIR_KART and i < LEWAT_KART:
		sibuk = true
		kart.terkunci = true
		var s := sesi
		var tw := create_tween()
		tw.tween_method(layar.gelap, 0.0, 1.0, 0.5)
		await tw.finished
		if s != sesi:
			return
		_lepas_kart()
		tahap = ""
		berhenti()
		tiba.emit()

func _lepas_kart() -> void:
	if is_instance_valid(dunia.kart):
		dunia.kart.terkunci = true
		dunia.kart.kecepatan = 0.0
		dunia.kart.velocity = Vector3.ZERO
		dunia._sembunyikan_pengemudi(true)
	if is_instance_valid(dunia.sentuh):
		dunia.sentuh.kemudi(false)
		dunia.sentuh.visible = false
		dunia.sentuh.set_process_input(false)
	if suara != null and is_instance_valid(suara):
		suara.diam = true
	if is_instance_valid(kamera):
		kamera.current = true
	if is_instance_valid(pemain):
		pemain.visible = true
		pemain.set_physics_process(true)

func _saat_aksi() -> void:
	if not aktif or sibuk:
		return
	match tahap:
		"pulau":
			if diambil == barang.size():
				_catat("pulang.pulau")
				_masuk("kapal")
		"kapal":
			if not catatan_dibaca:
				_buka_catatan()
		"dermaga":
			_catat("pulang.dermaga")
			_masuk("jalan")

func _physics_process(dt: float) -> void:
	if tahap != "kapal":
		return
	laju = move_toward(laju, LAJU_PULANG, 1.2 * dt)
	jarak = minf(jarak + laju * dt, pelayaran.panjang - LAYAR_JAUH)
	var k := pelayaran.kapal
	var lokal := k.kini.affine_inverse() * pemain.global_position
	var ikut := k.di_atas_kapal(pemain.global_position)
	k.gerak_ke(_transform_pulang(jarak))
	if ikut:
		pemain.global_position = k.kini * lokal
	else:
		pemain.tempatkan(k.titik(Vector3(1.7, KapalPinisi.DEK_Y + 0.2, 8.0)), k.yaw())

func _process(dt: float) -> void:
	waktu += dt
	if tahap == "kapal":
		_proses_kapal(dt)
	if sibuk or tahap == "":
		return
	match tahap:
		"pulau":
			_proses_pulau()
		"dermaga":
			_proses_dermaga()
		"jalan":
			_proses_jalan()

func musik() -> String:
	match tahap:
		"kapal":
			return "laut"
		"pulau", "":
			return "pulau"
	return "kampung"
