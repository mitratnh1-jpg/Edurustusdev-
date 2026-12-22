class_name BalapSungai
extends Node3D

signal selesai(peringkat: int)

const IDX_START := 87
const IDX_TAHAP := [72, 40]
const IDX_FINIS := 14
const LAJUR_START := [-4.8, -1.6, 1.6, 4.8]
const SELANG_START := 4.2
const WARNA := {"rutu": Color("1d6fa5"), "kira": Color("d9468f"), "arka": Color("c0392b"), "dina": Color("8b5cf6")}
const NAMA := {"rutu": "Rutu", "kira": "Kira", "arka": "Arka", "dina": "Dina"}
const NAMA_TAHAP := ["Hulu ke Jembatan Lengkung", "Jembatan Lengkung ke Jembatan Kabel", "Jembatan Kabel ke Muara"]
const XP_PERINGKAT := [60, 40, 30, 20]
const XP_BENAR := 10
const LAMA_TURBO := 3.0
const PERBAIKAN_ETAPE := 25.0

var alur: AlurSungai
var trek: TrackBuilder
var jembatan: Jembatan
var rintangan: RintanganSungai
var hud: HudSungai
var perahu: Array[Perahu] = []
var bot: Array[BotPerahu] = []
var pengemudi: Array[KarakterJalan] = []
var sheet: Array[String] = []
var pemain: Perahu
var karakter: KarakterJalan
var kamera: KameraPerahu
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var panel: PanelKuis
var bank: Dictionary = {}
var antrean: Array = []
var s_start := 0.0
var s_tahap: Array[float] = []
var s_finis := 0.0
var tahap := "mati"
var etape := 0
var cadangan: Array[Dictionary] = []
var urutan_finis: Array[Perahu] = []
var s_perahu: Dictionary = {}
var idx_perahu: Dictionary = {}
var waktu := 0.0
var waktu_hitung := 0.0
var hitung_terakhir := -1
var benar := 0
var salah := 0
var menunggu_kuis := false
var bahaya_kini: Array[Dictionary] = []
var gerbang: Node3D
var peringkat_pemain := 1

func bangun(t: TrackBuilder, j: Jembatan) -> void:
	trek = t
	jembatan = j
	process_priority = -20
	alur = AlurSungai.new(j, t.tanah_y() + Jembatan.AIR_Y)
	s_start = alur.s_idx(IDX_START)
	s_tahap = [s_start]
	for i in IDX_TAHAP:
		s_tahap.append(alur.s_idx(i))
	s_finis = alur.s_idx(IDX_FINIS)
	var s_kotak: Array[float] = []
	for k in 3:
		var a: float = s_tahap[k]
		var b: float = s_tahap[k + 1] if k + 1 < s_tahap.size() else s_finis
		s_kotak.append(lerpf(a, b, 0.45))
	var s_awal_rintang := maxf(s_start + 30.0, alur.s_idx(78))
	var s_sepi: Array[float] = [alur.s_idx(74), alur.s_idx(43), s_finis]
	s_sepi.append_array(s_tahap)
	rintangan = RintanganSungai.new()
	add_child(rintangan)
	rintangan.bangun(alur, s_awal_rintang, s_finis, s_kotak, s_sepi)
	_bangun_gerbang()
	_tampilkan(false)
	set_physics_process(false)

func _tampilkan(ya: bool) -> void:
	rintangan.visible = ya
	gerbang.visible = ya

func _bangun_gerbang() -> void:
	gerbang = Node3D.new()
	add_child(gerbang)
	var st := Rakit.baru()
	var rng := RandomNumberGenerator.new()
	rng.seed = 99
	var garis: Array = [[s_finis, Color("f8fafc"), Color("111827"), 0.42]]
	for k in range(1, s_tahap.size()):
		garis.append([s_tahap[k], Color("facc15"), Color("f97316"), 0.4])
	for g in garis:
		var s: float = g[0]
		var w := alur.lebar_di(s)
		var kn := alur.kanan(s)
		var lebar_gerbang := w * float(g[3])
		for sisi: float in [-1.0, 1.0]:
			var p := alur.posisi(s, sisi * lebar_gerbang)
			Rakit.tabung(st, [p + Vector3.DOWN * 0.6, p + Vector3.UP * 5.5], [0.16, 0.12], 6, Color("e5e7eb"))
			for b in 6:
				var c: Color = g[1] if b % 2 == 0 else g[2]
				var a := p + Vector3.UP * (5.5 - float(b) * 0.28)
				Rakit.kotak(st, Transform3D(Basis(Vector3.UP, atan2(kn.x, kn.z)), a + kn * sisi * -0.55), Vector3(1.0, 0.28, 0.04), c)
			Rakit.gumpal(st, p + Vector3.DOWN * 0.05, Vector3(0.55, 0.45, 0.55), Color("f97316"), rng, 3, 7)
		var n := int(lebar_gerbang * 2.0 / 4.0)
		for b in range(1, n):
			var f := float(b) / float(n)
			var p := alur.posisi(s, lerpf(-lebar_gerbang, lebar_gerbang, f))
			Rakit.gumpal(st, p + Vector3.UP * 0.05, Vector3(0.28, 0.24, 0.28), g[1] if b % 2 == 0 else g[2], rng, 3, 6)
	Rakit.pasang(gerbang, st, BahanAlam.kayu(0.7))
	var papan := alur.posisi(s_finis, 0.0) + Vector3.UP * 0.6
	Jembatan.papan_nama(gerbang, papan + alur.kanan(s_finis) * (alur.lebar_di(s_finis) * 0.42 + 2.0), alur.kanan(s_finis), "FINIS")

func _buat_perahu(id: String) -> Perahu:
	var p := Perahu.new()
	p.warna_lambung = WARNA.get(id, Color("1d6fa5"))
	add_child(p)
	p.siapkan(jembatan, alur.y_air, Vector3.ZERO, 0.0)
	p.tambat = Vector3.ZERO
	p.atur_alur(IDX_FINIS - 6, IDX_START + 3)
	return p

func mulai(k: KarakterJalan, kam: KameraPerahu, ly: LayarJalan, pt: Petualangan, sr: AudioManager, id_pemain: String, rival: Array) -> void:
	karakter = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat()
	antrean.clear()
	benar = 0
	salah = 0
	urutan_finis.clear()
	for p in perahu:
		p.queue_free()
	for d in pengemudi:
		d.queue_free()
	perahu.clear()
	pengemudi.clear()
	bot.clear()
	sheet.clear()
	var ids: Array[String] = [id_pemain]
	for r in rival:
		ids.append(String(r))
	var lajur := LAJUR_START.duplicate()
	for n in ids.size():
		var p := _buat_perahu(ids[n])
		p.bot = n > 0
		perahu.append(p)
		sheet.append(ids[n])
		p.menabrak.connect(_saat_menabrak.bind(p))
		p.mulai_tenggelam.connect(_saat_mulai_tenggelam.bind(p))
		p.karam.connect(_saat_karam.bind(p))
		p.rusak.connect(_saat_rusak.bind(p))
	pemain = perahu[0]
	var urut := [2, 0, 1, 3]
	var hilir := alur.hilir(s_start)
	var yaw := atan2(hilir.x, hilir.z)
	for n in perahu.size():
		var p := perahu[n]
		p.tempatkan(alur.posisi(s_start - (SELANG_START if urut[n] % 2 == 1 else 0.0), float(lajur[urut[n]])), yaw)
		p.dikemudi = true
		p.kunci = true
		if n > 0:
			var b := BotPerahu.new(p, alur, NAMA.get(ids[n], ids[n]), float(lajur[urut[n]]) / 9.0, [0.93, 0.89, 0.85][(n - 1) % 3], [0.7, 0.45, 0.25][(n - 1) % 3])
			bot.append(b)
			var d := KarakterJalan.new(ids[n])
			add_child(d)
			d.naik_ke(p.kursi)
			d.ekspresi = "fokus"
			pengemudi.append(d)
	karakter.naik_ke(pemain.kursi)
	karakter.ekspresi = "fokus"
	_tampilkan(true)
	rintangan.pakai(perahu, suara)
	rintangan.pulihkan()
	if panel == null:
		panel = PanelKuis.new()
		panel.teks_hadiah = "Dapat TURBO %d detik." % int(LAMA_TURBO)
		panel.teks_lanjut = "Lanjut balapan"
		add_child(panel)
		panel.dijawab.connect(_saat_dijawab)
	if not rintangan.kotak_kena.is_connected(_saat_kotak):
		rintangan.kotak_kena.connect(_saat_kotak)
		rintangan.diserang.connect(_saat_diserang)
	if hud == null:
		hud = HudSungai.new()
		add_child(hud)
	hud.visible = true
	hud.jumlah = perahu.size()
	hud.jumlah_tahap = s_tahap.size()
	layar.tanpa_lompat = true
	layar.atur_aksi("")
	layar.tujuan("")
	kamera.ikuti_perahu(pemain, kamera.global_transform, yaw + PI, 1.2)
	etape = 0
	_simpan_cadangan()
	_mulai_hitung()
	set_physics_process(true)

func berhenti() -> void:
	tahap = "mati"
	set_physics_process(false)
	rintangan.aktif = false
	_tampilkan(false)
	if hud != null:
		hud.visible = false
	if panel != null and panel.visible:
		panel.visible = false
	for p in perahu:
		p.dikemudi = false
		p.kunci = true

func _simpan_cadangan() -> void:
	cadangan.clear()
	for p in perahu:
		cadangan.append({"pos": p.global_position, "yaw": p.yaw, "lambung": p.lambung})

func _mulai_hitung() -> void:
	tahap = "hitung"
	waktu_hitung = 3.6
	hitung_terakhir = 4
	for p in perahu:
		p.kunci = true

func _physics_process(dt: float) -> void:
	if tahap == "mati":
		return
	waktu += dt
	if tahap == "hitung":
		waktu_hitung -= dt
		var detik := ceili(waktu_hitung - 0.6)
		if detik != hitung_terakhir and detik >= 1 and detik <= 3:
			hitung_terakhir = detik
			hud.tampil_hitung(str(detik))
			if suara != null:
				suara.bunyi("hitung", -6.0)
		if waktu_hitung <= 0.6 and hitung_terakhir != 0:
			hitung_terakhir = 0
			hud.tampil_hitung("MULAI!")
			if suara != null:
				suara.bunyi("mulai", -4.0)
			tahap = "balap"
			for p in perahu:
				p.kunci = false
	bahaya_kini = rintangan.bahaya()
	var s_pemain := _s_dari(pemain)
	pemain.masuk = karakter.arah_masuk if tahap == "balap" else Vector2.ZERO
	for b in bot:
		if b.perahu.tenggelam:
			b.perahu.masuk = Vector2.ZERO
			continue
		b.perahu.masuk = b.kendali(dt, bahaya_kini, s_pemain, s_finis) if tahap == "balap" or tahap == "selesai" else Vector2.ZERO
		s_perahu[b.perahu] = b.s
	for i in perahu.size():
		for j in range(i + 1, perahu.size()):
			var rel := Perahu.tabrak_antar(perahu[i], perahu[j])
			if rel > 1.2 and suara != null and (perahu[i] == pemain or perahu[j] == pemain):
				suara.bunyi("tabrak_kart", lerpf(-14.0, -3.0, clampf(rel / 6.0, 0.0, 1.0)), randf_range(0.75, 0.9))
	karakter.dayung_gas = pemain.rpm
	karakter.kemudi_perahu = pemain.kemudi
	for n in pengemudi.size():
		pengemudi[n].dayung_gas = perahu[n + 1].rpm
		pengemudi[n].kemudi_perahu = perahu[n + 1].kemudi
	if tahap == "balap":
		_periksa_etape(s_pemain)
		_periksa_finis()
	_perbarui_hud(s_pemain)

func _s_dari(p: Perahu) -> float:
	var pr := alur.proyeksi(p.global_position, int(idx_perahu.get(p, -1)))
	idx_perahu[p] = int(pr["i"])
	s_perahu[p] = float(pr["s"])
	return float(pr["s"])

func _periksa_etape(s_pemain: float) -> void:
	if etape + 1 < s_tahap.size() and s_pemain >= s_tahap[etape + 1]:
		etape += 1
		_simpan_cadangan()
		pemain.lambung = minf(pemain.lambung + PERBAIKAN_ETAPE, Perahu.LAMBUNG_PENUH)
		cadangan[0]["lambung"] = pemain.lambung
		if suara != null:
			suara.bunyi("gerbang", -5.0)
		if layar != null:
			layar.umumkan("Etape %d: %s" % [etape + 1, NAMA_TAHAP[etape]], "Titik ulang tersimpan. Lambung diperbaiki +%d." % int(PERBAIKAN_ETAPE), 3.5)

func _periksa_finis() -> void:
	for p in perahu:
		if urutan_finis.has(p) or p.tenggelam:
			continue
		if float(s_perahu.get(p, 0.0)) >= s_finis:
			urutan_finis.append(p)
			if p == pemain:
				_pemain_finis()
				return

func peringkat() -> Array[Perahu]:
	var hasil: Array[Perahu] = urutan_finis.duplicate()
	var sisa: Array[Perahu] = []
	for p in perahu:
		if not hasil.has(p):
			sisa.append(p)
	sisa.sort_custom(func(a: Perahu, b: Perahu) -> bool: return float(s_perahu.get(a, 0.0)) > float(s_perahu.get(b, 0.0)))
	hasil.append_array(sisa)
	return hasil

func _perbarui_hud(s_pemain: float) -> void:
	var urut := peringkat()
	peringkat_pemain = urut.find(pemain) + 1
	hud.peringkat = peringkat_pemain
	hud.tahap = etape + 1
	hud.sisa_jarak = maxf(s_finis - s_pemain, 0.0)
	hud.lambung = pemain.lambung
	hud.turbo = pemain.waktu_turbo
	hud.turbo_maks = LAMA_TURBO
	var daftar: Array = []
	for n in urut.size():
		var p := urut[n]
		var i := perahu.find(p)
		daftar.append({"urut": n + 1, "nama": "Kamu" if p == pemain else String(NAMA.get(sheet[i], sheet[i])), "pemain": p == pemain})
	hud.daftar = daftar

func _pemain_finis() -> void:
	tahap = "selesai"
	pemain.kunci = true
	var urut := peringkat()
	peringkat_pemain = urut.find(pemain) + 1
	var xp: int = XP_PERINGKAT[clampi(peringkat_pemain - 1, 0, 3)] + benar * XP_BENAR
	if petualangan != null:
		petualangan.tambah_xp(xp)
		petualangan.capai("sungai")
		if layar != null:
			layar.xp(petualangan.xp)
	karakter.reaksi("gembira" if peringkat_pemain <= 2 else "kecewa", 3.0)
	if suara != null:
		suara.bunyi("selesai", -4.0)
		suara.bunyi("suara_yey" if peringkat_pemain <= 2 else "suara_hehe", -4.0, 1.0, "Suara")
	selesai.emit(peringkat_pemain)

func xp_hasil() -> int:
	return XP_PERINGKAT[clampi(peringkat_pemain - 1, 0, 3)] + benar * XP_BENAR

func _saat_menabrak(kuat: float, p: Perahu) -> void:
	if p != pemain:
		return
	if kamera != null:
		kamera.guncang(kuat)
	if suara != null and kuat > 0.1:
		suara.bunyi("benturan", lerpf(-16.0, -3.0, kuat), randf_range(0.8, 0.95))
	if kuat > 0.4:
		karakter.reaksi("terkejut", 0.8)

func _saat_rusak(jumlah: float, p: Perahu) -> void:
	if p == pemain and hud != null and jumlah >= 5.0:
		hud.kena()
		if suara != null and jumlah >= 15.0:
			suara.bunyi("suara_aduh", -4.0, randf_range(0.95, 1.05), "Suara")

func _saat_diserang(p: Perahu, jenis: String) -> void:
	if p != pemain or layar == null:
		return
	karakter.reaksi("terkejut", 1.2)
	if jenis == "buaya":
		layar.umumkan("Awas buaya!", "Buaya muara mengintai di tepi sungai. Jaga jarak dari tepian.", 2.5)
	else:
		layar.umumkan("Ikan toman melompat!", "Toman adalah ikan predator besar di sungai Indonesia. Perhatikan riak air sebelum ia melompat.", 3.0)

func _saat_mulai_tenggelam(p: Perahu) -> void:
	if suara != null:
		if p == pemain:
			suara.bunyi("tenggelam", -2.0)
			suara.bunyi("suara_yah", -4.0, 1.0, "Suara")
		else:
			suara.bunyi_3d("tenggelam", p.global_position, 0.0)
	if p == pemain:
		tahap = "karam"
		karakter.reaksi("kecewa", 3.0)
		if layar != null:
			layar.umumkan("Perahu tenggelam!", "Kamu harus mengulang Etape %d dari awal." % (etape + 1), 3.0)

func _saat_karam(p: Perahu) -> void:
	if p != pemain:
		var pr := alur.proyeksi(p.global_position, int(idx_perahu.get(p, -1)))
		var s := maxf(float(pr["s"]) - 6.0, s_start)
		var h := alur.hilir(s)
		p.pulihkan(alur.posisi(s, clampf(float(pr["lintang"]) * 0.3, -3.0, 3.0)), atan2(h.x, h.z))
		return
	_ulang_etape()

func _ulang_etape() -> void:
	tahap = "jeda"
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.45)
	await tw.finished
	if tahap == "mati":
		return
	for n in perahu.size():
		var c: Dictionary = cadangan[n]
		perahu[n].pulihkan(c["pos"], c["yaw"])
		perahu[n].lambung = maxf(float(c["lambung"]), 60.0) if n == 0 else Perahu.LAMBUNG_PENUH
		if n > 0:
			bot[n - 1].selesai = false
	urutan_finis.clear()
	rintangan.pulihkan()
	kamera.ikuti_perahu(pemain, kamera.global_transform, pemain.yaw + PI, 0.01)
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.45)
	_mulai_hitung()

func _ambil_soal() -> Dictionary:
	if antrean.is_empty():
		antrean = (bank.get("soal", []) as Array).duplicate()
		antrean.shuffle()
	if antrean.is_empty():
		return {}
	return antrean.pop_back()

func _saat_kotak(p: Perahu, _kp: KotakPertanyaan) -> void:
	if p != pemain:
		var i := perahu.find(p)
		if i > 0 and bot[i - 1].mau_turbo():
			p.beri_turbo(LAMA_TURBO * 0.85)
			if suara != null:
				suara.bunyi_3d("boost", p.global_position, -4.0)
		return
	if tahap != "balap":
		return
	var s := _ambil_soal()
	if s.is_empty():
		pemain.beri_turbo(LAMA_TURBO)
		return
	menunggu_kuis = true
	panel.tampil(s, "Kotak Pertanyaan Sungai")

func _saat_dijawab(hasil: bool) -> void:
	if not menunggu_kuis:
		return
	menunggu_kuis = false
	if hasil:
		benar += 1
		pemain.beri_turbo(LAMA_TURBO)
		karakter.reaksi("gembira", 1.5)
		if suara != null:
			suara.bunyi("boost", -3.0)
			suara.bunyi("suara_yey", -6.0, 1.0, "Suara")
	else:
		salah += 1
		pemain.kecepatan *= 0.4
		karakter.reaksi("kecewa", 1.5)
		if suara != null:
			suara.bunyi("lambat", -4.0)
