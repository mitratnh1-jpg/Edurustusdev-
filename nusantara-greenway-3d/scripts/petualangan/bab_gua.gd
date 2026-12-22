class_name BabGua
extends Node3D

signal selesai

const MISI := [
	["Masuki Lorong Gelap", "Nyalakan 3 obor untuk membuka pintu batu."],
	["Hindari Bebatuan Runtuh", "Menyingkir dari lingkaran merah di lantai sebelum batu jatuh."],
	["Seberangi Jurang", "Papan jembatan rapuh, jangan berhenti. Lalu lompati batu yang bergerak."],
	["Pecahkan Sandi Kuno", "Injak empat batu sesuai urutan cerita: \"" + GuaTerlarang.CERITA + "\""],
	["Selamatkan Diri dari Banjir", "Lari ke atas menuju cahaya sebelum air menyusul!"],
]
const FAKTA := [
	"Stalaktit menggantung dari langit-langit gua, stalagmit tumbuh dari lantai. Keduanya terbentuk dari mineral yang dibawa tetesan air.",
	"Kelelawar mengenali jalan dalam gelap dengan mendengar pantulan suaranya sendiri. Kemampuan ini disebut ekolokasi.",
	"Banyak gua terbentuk karena air hujan yang sedikit asam melarutkan batu kapur sangat pelan, selama ribuan tahun.",
]
const XP_MISI := 20
const XP_SOAL := 15
const XP_SELESAI := 60
const JARAK_OBOR := 2.7
const TAHAN_PAPAN := 1.1
const PAPAN_KEMBALI := 6.0
const LAMA_AWAS := 1.25
const JARI_AWAS := 1.15
const JATUH_DALAM := 4.5
const LAJU_AIR := 0.55
const LAJU_AIR_MIN := 0.34
const JARAK_AIR := 3.8
const LONGGAR_AIR := 1.4
const DALAM_TERSUSUL := 0.8
const NAIK_PANGGUL := 0.25

var gua: GuaTerlarang
var lorong: LorongGua
var pemain: KarakterJalan
var kamera: KameraPerahu
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var panel: PanelKuis
var bank: Dictionary = {}
var antrean: Array = []
var kotak: Array[KotakPertanyaan] = []
var aktif := false
var sibuk := false
var tamat := false
var misi := 0
var letak := Vector2.ZERO
var titik_cek := 0.0
var waktu := 0.0
var jeda_kena := 0.0
var jeda_batu := 1.0
var langkah_sandi := 0
var salah_sandi := 0
var injak_sandi := -1
var sandi_pecah := false
var air := 0.0
var air_naik := false
var laju_air := LAJU_AIR
var jawab_benar := 0
var jawab_soal := 0
var ulang := {"jatuh": 0, "batu": 0, "banjir": 0}
var setelah_soal: Callable
var kunci_soal := ""
var rng := RandomNumberGenerator.new()

func _ready() -> void:
	set_physics_process(false)
	set_process(false)

func bangun() -> void:
	if gua != null:
		return
	rng.seed = 88
	gua = GuaTerlarang.new()
	add_child(gua)
	gua.bangun()
	lorong = gua.lorong
	var s := gua.s
	for sj: float in [float(s["obor2"]) + 11.0, float(s["tepi_a"]) - 3.0, float(s["tiang"])]:
		var kp := KotakPertanyaan.new()
		gua.add_child(kp)
		kp.position = lorong.titik(sj, 0.0, 0.1)
		kotak.append(kp)
	gua.visible = false

static func kunci_misi(i: int) -> String:
	return "gua.misi%d" % (i + 1)

static func misi_tersimpan(p: Petualangan) -> int:
	for i in MISI.size():
		if not p.xp_sumber.has(kunci_misi(i)):
			return i
	return MISI.size()

func _awal_misi(i: int) -> float:
	var s := gua.s
	return [float(s["masuk"]) + 1.0, float(s["gerbang1"]) + 3.0, float(s["tepi_a"]) - 7.0, float(s["tepi_b"]) + 3.0, float(s["bah_a"]) - 5.0][i]

func mulai(k: KarakterJalan, kam: KameraPerahu, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	bangun()
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat()
	antrean.clear()
	if panel == null:
		panel = PanelKuis.new()
		panel.teks_lanjut = "Lanjut jelajah"
		add_child(panel)
		panel.dijawab.connect(_saat_dijawab)
	misi = misi_tersimpan(pt)
	if misi >= MISI.size():
		misi = 0
	gua.visible = true
	aktif = true
	sibuk = false
	tamat = false
	air_naik = false
	laju_air = LAJU_AIR
	jawab_benar = 0
	jawab_soal = 0
	ulang = {"jatuh": 0, "batu": 0, "banjir": 0}
	salah_sandi = 0
	gua.bah.visible = false
	gua.mulut.position.y = 0.0
	gua.mulut.visible = true
	for i in gua.obor.size():
		gua.nyalakan(i, misi > 0, true)
	gua.buka_pintu(0, 1.0 if misi > 0 else 0.0)
	gua.buka_pintu(1, 1.0 if misi > 3 else 0.0)
	_reset_sandi(misi > 3)
	sandi_pecah = misi > 3
	for i in gua.papan.size():
		_pulihkan_papan(i)
	for b in gua.bongkah:
		_simpan_bongkah(b)
	for kp in kotak:
		kp.aktif = true
		kp.inti.visible = true
	lorong.s_min = float(gua.s["masuk"]) - 1.5
	_atur_batas()
	pemain.lantai_y = GuaTerlarang.PUSAT.y - 60.0
	pemain.batas = lorong.batasi
	pemain.pengali_laju = 1.0
	kamera.masker |= BahanGua.LAPIS_DINDING
	if not layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.connect(_saat_aksi)
	titik_cek = _awal_misi(misi)
	_letakkan(titik_cek, 0.05)
	set_physics_process(true)
	set_process(true)
	if misi == 0:
		_adegan_gempa()
	else:
		_umumkan_misi()

func berhenti() -> void:
	aktif = false
	tamat = false
	sibuk = false
	air_naik = false
	if pemain != null:
		pemain.pengali_laju = 1.0
	if kamera != null:
		kamera.masker = 1 | (1 << 5)
	if layar != null:
		layar.atur_aksi("")
		layar.tanpa_penunjuk()
		if layar.aksi_ditekan.is_connected(_saat_aksi):
			layar.aksi_ditekan.disconnect(_saat_aksi)
	pemain = null
	kamera = null
	layar = null
	if gua != null:
		gua.visible = false
	set_physics_process(false)
	set_process(false)
	if panel != null and panel.visible:
		panel.visible = false

func _atur_batas() -> void:
	var s := gua.s
	lorong.s_maks = lorong.total - 6.0
	if float(gua.pintu[0]["buka"]) < 0.9:
		lorong.s_maks = float(s["gerbang1"]) - 1.1
	elif float(gua.pintu[1]["buka"]) < 0.9:
		lorong.s_maks = float(s["gerbang2"]) - 1.1

func _letakkan(s: float, durasi := 0.4) -> void:
	var m := lorong.maju(s)
	lorong.terakhir = lorong._indeks(s)
	pemain.tempatkan(lorong.titik(s) + Vector3.UP * 0.25, atan2(m.x, m.z))
	pemain.terkunci = false
	var yaw := atan2(-m.x, -m.z)
	var arah := Vector3(sin(yaw) * cos(KameraJalan.SUDUT_TURUN), sin(KameraJalan.SUDUT_TURUN), cos(yaw) * cos(KameraJalan.SUDUT_TURUN))
	var fokus := pemain.global_position + Vector3.UP * KameraJalan.TINGGI_SASARAN
	kamera.ikuti(pemain, Transform3D(Basis(), fokus + arah * 4.0).looking_at(fokus, Vector3.UP), yaw, durasi)

func _umumkan_misi() -> void:
	if layar != null:
		layar.umumkan("Misi %d dari %d: %s" % [misi + 1, MISI.size(), MISI[misi][0]], MISI[misi][1], 5.0)

func teks_tujuan() -> String:
	if tamat or not aktif:
		return ""
	var s := gua.s
	var awal := "%d/%d %s" % [misi + 1, MISI.size(), MISI[misi][0]]
	match misi:
		0:
			var n := _obor_menyala()
			if n < gua.obor.size():
				return "%s  ·  obor %d/3" % [awal, n]
			return "%s  ·  pintu %d m" % [awal, _jauh(float(s["gerbang1"]) + 2.0)]
		1:
			return "%s  ·  %d m" % [awal, _jauh(float(s["runtuh_b"]) + 2.0)]
		2:
			return "%s  ·  %d m" % [awal, _jauh(float(s["tepi_b"]) + 1.5)]
		3:
			if sandi_pecah:
				return "%s  ·  pintu %d m" % [awal, _jauh(float(s["gerbang2"]) + 2.5)]
			return "%s  ·  %d/4 batu" % [awal, langkah_sandi]
	if air_naik and pemain != null:
		return "Lari! %d m  ·  Air: %s m" % [_jauh(float(s["bah_b"])), ("%.1f" % maxf(pemain.global_position.y - air, 0.0)).replace(".", ",")]
	return "%s  ·  %d m" % [awal, _jauh(float(s["bah_b"]))]

func _jauh(s: float) -> int:
	return maxi(int(s - letak.x), 0)

func _obor_menyala() -> int:
	return gua.obor.filter(func(o: Dictionary) -> bool: return o["nyala"]).size()

func _process(dt: float) -> void:
	gua.tampilkan_landasan()
	if pemain != null:
		gua.lentera.position = gua.lentera.position.lerp(pemain.posisi_tampil() + Vector3.UP * 2.3 + pemain.arah_maju() * 0.8, 1.0 - exp(-12.0 * dt))
	for b in gua.bongkah:
		if String(b["tahap"]) == "awas":
			var f := 1.0 - float(b["t"]) / LAMA_AWAS
			(b["tanda"] as Node3D).scale = Vector3.ONE * lerpf(0.55, 1.0, f)
			(b["bayang"] as Node3D).scale = Vector3.ONE * lerpf(0.25, 1.0, f * f)

func _physics_process(dt: float) -> void:
	waktu += dt
	gua.gerakkan_landasan(waktu)
	_gerakkan_papan(dt)
	_gerakkan_bongkah(dt)
	_gerakkan_sandi(dt)
	if not aktif or pemain == null:
		return
	jeda_kena = maxf(jeda_kena - dt, 0.0)
	var pos := pemain.global_position
	letak = lorong.proyeksi(pos)
	if air_naik:
		if not sibuk:
			air += laju_air * dt
			air = maxf(air, minf(pos.y - JARAK_AIR - LONGGAR_AIR * float(ulang["banjir"]), air + 2.0 * dt))
		gua.bah.position.y = air
	if sibuk:
		return
	if pos.y < lorong.titik(letak.x).y - JATUH_DALAM:
		_ulang("jatuh")
		return
	for i in kotak.size():
		if kotak[i].kena(pos):
			_buka_kotak(i)
			return
	var s := gua.s
	match misi:
		0:
			_misi_obor(pos)
			if letak.x > float(s["gerbang1"]) + 2.0:
				_selesaikan_misi()
		1:
			_jatuhkan_batu(dt, float(s["runtuh_a"]), float(s["runtuh_b"]), 0.95)
			if letak.x > float(s["runtuh_b"]) + 2.0:
				_selesaikan_misi()
		2:
			if absf(letak.x - float(s["tiang"])) < 2.0 and pemain.is_on_floor() and titik_cek < float(s["tiang"]) - 1.0:
				titik_cek = float(s["tiang"])
			if letak.x > float(s["tepi_b"]) + 1.5 and pemain.is_on_floor():
				_selesaikan_misi()
		3:
			_misi_sandi(pos)
			if sandi_pecah and letak.x > float(s["gerbang2"]) + 2.5:
				_selesaikan_misi()
		4:
			_misi_banjir(dt, pos)

func _selesaikan_misi() -> void:
	var dapat := petualangan.tambah_xp(XP_MISI, kunci_misi(misi))
	petualangan.simpan()
	layar.xp(petualangan.xp)
	layar.tanpa_penunjuk()
	pemain.reaksi("gembira", 1.6)
	if suara != null:
		suara.bunyi("benar", -5.0)
	misi += 1
	titik_cek = _awal_misi(misi)
	if misi == 4:
		gua.buka_pintu(1, 0.0)
		lorong.s_min = float(gua.s["gerbang2"]) + 1.6
		_atur_batas_bah()
		if suara != null:
			suara.bunyi("gerbang", -4.0, 0.8)
	layar.umumkan("Misi %d dari %d: %s" % [misi + 1, MISI.size(), MISI[misi][0]], "%s %s" % [Istilah.pengalaman(dapat), MISI[misi][1]], 9.0 if misi == 3 else 5.0)

func _atur_batas_bah() -> void:
	lorong.s_maks = lorong.total - 6.0

func _adegan_gempa() -> void:
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	gua.mulut.visible = false
	var s := titik_cek
	var m := lorong.maju(s)
	kamera.sorot(Transform3D(Basis(), lorong.titik(s + 8.0, 1.6, 2.5)).looking_at(lorong.titik(s - 3.5, 0.0, 1.9), Vector3.UP), 0.05)
	var adegan := Adegan.mulai(self, "gua.gempa", petualangan, kamera)
	layar.umumkan("Tanah bergetar...", "Gempa kecil mengguncang mulut gua!", 3.0)
	pemain.ekspresi = "terkejut"
	if suara != null:
		suara.bunyi("gerbang", 0.0, 0.5)
	for i in 4:
		kamera.guncang(0.85)
		await adegan.tunggu(0.35)
	if not aktif:
		adegan.batal()
		return
	gua.mulut.visible = true
	gua.mulut.position.y = 7.0
	if suara != null:
		suara.bunyi("benturan", 0.0, 0.5)
	var tw := create_tween()
	tw.tween_property(gua.mulut, "position:y", 0.0, 0.9).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
	kamera.guncang(1.0)
	pemain.lakukan("tersandung")
	await adegan.tuntas(tw)
	await adegan.tunggu(1.3)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	pemain.ekspresi = "santai"
	pemain.terkunci = false
	kamera.ikuti(pemain, kamera.global_transform, atan2(-m.x, -m.z), 1.1)
	sibuk = false
	layar.umumkan("Pintu masuk tertutup!", "Cari jalan keluar lain. Misi 1 dari %d: %s. %s" % [MISI.size(), MISI[0][0], MISI[0][1]], 6.0)

func _misi_obor(pos: Vector3) -> void:
	var dekat := -1
	var jauh := INF
	var berikut := -1
	for i in gua.obor.size():
		var o := gua.obor[i]
		if o["nyala"]:
			continue
		var d := pos.distance_to(o["pos"])
		if berikut < 0:
			berikut = i
		if d < JARAK_OBOR and d < jauh:
			jauh = d
			dekat = i
	layar.atur_aksi("NYALAKAN OBOR" if dekat >= 0 else "")
	if berikut >= 0:
		layar.penunjuk((gua.obor[berikut]["pos"] as Vector3) + Vector3.UP * 1.8)
	else:
		layar.tanpa_penunjuk()

func _saat_aksi() -> void:
	if not aktif or sibuk or misi != 0 or pemain == null:
		return
	for i in gua.obor.size():
		var o := gua.obor[i]
		if not o["nyala"] and pemain.global_position.distance_to(o["pos"]) < JARAK_OBOR:
			_nyalakan_obor(i)
			return

func _nyalakan_obor(i: int) -> void:
	gua.nyalakan(i)
	layar.atur_aksi("")
	pemain.lakukan("tunjuk", gua.obor[i]["pos"])
	if suara != null:
		suara.bunyi("api_turbo", -8.0, 1.2)
	var n := _obor_menyala()
	layar.umumkan("Obor %d dari 3 menyala" % n, FAKTA[i], 6.0)
	if n == gua.obor.size():
		_buka_gerbang(0)

func _buka_gerbang(i: int) -> void:
	if suara != null:
		suara.bunyi("gerbang", -2.0, 0.8)
	kamera.guncang(0.45)
	var tw := create_tween()
	tw.tween_method(func(f: float) -> void: gua.buka_pintu(i, f), 0.0, 1.0, 1.8).set_trans(Tween.TRANS_SINE)
	await tw.finished
	if aktif:
		_atur_batas()

func _jatuhkan_batu(dt: float, a: float, b: float, jeda: float) -> void:
	if letak.x < a or letak.x > b:
		return
	jeda_batu -= dt
	if jeda_batu > 0.0:
		return
	jeda_batu = jeda * rng.randf_range(0.8, 1.25)
	for d in gua.bongkah:
		if String(d["tahap"]) != "diam":
			continue
		var v := Vector3(pemain.velocity.x, 0, pemain.velocity.z)
		var ke := pemain.global_position + v * rng.randf_range(0.25, 1.15)
		var p := lorong.proyeksi(ke)
		var maks := lorong.lebar_di(p.x) * 0.66
		var x := clampf(p.y + rng.randf_range(-1.4, 1.4), -maks, maks)
		_awasi(d, clampf(p.x, a, b), x)
		return

func _awasi(d: Dictionary, s: float, x: float) -> void:
	var bawah := lorong.titik(s, x)
	var q := PhysicsRayQueryParameters3D.create(bawah + Vector3.UP * 2.0, bawah + Vector3.DOWN * 3.0, 1 << 5)
	var kena := get_world_3d().direct_space_state.intersect_ray(q)
	if not kena.is_empty():
		bawah = kena["position"]
	d["bawah"] = bawah
	d["tahap"] = "awas"
	d["t"] = LAMA_AWAS
	d["vy"] = 0.0
	var miring := lorong.titik(minf(s + 0.6, lorong.total), x) - lorong.titik(maxf(s - 0.6, 0.0), x)
	var n := miring.cross(lorong.kanan(s)).normalized()
	if n.y < 0.0:
		n = -n
	var b := Basis(lorong.kanan(s), n, lorong.kanan(s).cross(n))
	for k: String in ["tanda", "bayang"]:
		var t := d[k] as Node3D
		t.transform = Transform3D(b, bawah + n * (0.12 if k == "tanda" else 0.09))
		t.visible = true
	var batu := d["batu"] as Node3D
	batu.position = bawah + Vector3.UP * minf(lorong.tinggi_di(s) * 0.9, 11.0)
	batu.visible = false

func _simpan_bongkah(d: Dictionary) -> void:
	d["tahap"] = "diam"
	for k: String in ["batu", "tanda", "bayang"]:
		(d[k] as Node3D).visible = false

func _gerakkan_bongkah(dt: float) -> void:
	for d in gua.bongkah:
		var batu := d["batu"] as Node3D
		match String(d["tahap"]):
			"awas":
				d["t"] = float(d["t"]) - dt
				if float(d["t"]) < 0.5:
					batu.visible = true
					d["vy"] = float(d["vy"]) - 88.0 * dt
					batu.position.y = maxf(batu.position.y + float(d["vy"]) * dt, (d["bawah"] as Vector3).y + 0.5)
					batu.rotate_x(dt * 5.0)
				if float(d["t"]) <= 0.0:
					_batu_mendarat(d)
			"diam_di_lantai":
				d["t"] = float(d["t"]) - dt
				batu.position.y -= dt * 0.55 if float(d["t"]) < 1.4 else 0.0
				if float(d["t"]) <= 0.0:
					_simpan_bongkah(d)

func _batu_mendarat(d: Dictionary) -> void:
	var bawah: Vector3 = d["bawah"]
	(d["batu"] as Node3D).position = bawah + Vector3.UP * 0.5
	(d["tanda"] as Node3D).visible = false
	d["tahap"] = "diam_di_lantai"
	d["t"] = 2.0
	gua.debu.position = bawah + Vector3.UP * 0.3
	gua.debu.restart()
	gua.debu.emitting = true
	if suara != null:
		suara.bunyi_3d("benturan", bawah, -3.0, rng.randf_range(0.55, 0.75))
	if not aktif or pemain == null or sibuk or pemain.terkunci:
		return
	var beda := pemain.global_position - bawah
	var jauh := Vector2(beda.x, beda.z).length()
	if jauh < 9.0 and kamera != null:
		kamera.guncang(0.4 * (1.0 - jauh / 9.0) + 0.15)
	if jauh < JARI_AWAS and beda.y < 2.0 and jeda_kena <= 0.0:
		var ke := Vector3(beda.x, 0, beda.z).normalized() if jauh > 0.05 else lorong.maju(letak.x)
		_terpental(ke)

func _terpental(ke: Vector3) -> void:
	ulang["batu"] = int(ulang["batu"]) + 1
	pemain.velocity = ke * 4.0 + Vector3.UP * 3.4
	pemain.reaksi("terkejut", 1.2)
	pemain.lakukan("tersandung")
	jeda_kena = 1.2
	if suara != null:
		suara.bunyi("suara_aduh", -4.0, rng.randf_range(0.95, 1.08), "Suara")
	if int(ulang["batu"]) == 2:
		layar.umumkan("Perhatikan lantai", "Lingkaran merah menandai tempat batu jatuh. Belok ke samping, jangan lurus.", 3.5)

func _gerakkan_papan(dt: float) -> void:
	var di := -1.0
	if aktif and pemain != null and pemain.is_on_floor() and letak.x > float(gua.s["tepi_a"]) - 1.0 and letak.x < float(gua.s["jembatan_b"]) + 1.0:
		di = letak.x
	for i in gua.papan.size():
		var p := gua.papan[i]
		var t := float(p["injak"])
		if t < 0.0:
			if di > 0.0 and absf(float(p["s"]) - di) < 0.4 and i > 0 and i < gua.papan.size() - 1:
				p["injak"] = 0.0
				if suara != null and i % 3 == 0:
					suara.bunyi("benturan", -18.0, 2.2)
			continue
		t += dt
		p["injak"] = t
		var badan := p["badan"] as Node3D
		var asal: Transform3D = p["t"]
		if t < TAHAN_PAPAN:
			badan.transform = asal.translated(Vector3(0, -0.03 * minf(t * 6.0, 1.0), 0))
			(p["rupa"] as Node3D).rotation.z = sin(t * 55.0) * 0.05 * t
		elif t < PAPAN_KEMBALI:
			(p["bentuk"] as CollisionShape3D).disabled = true
			p["vy"] = float(p["vy"]) - 18.0 * dt
			badan.position.y += float(p["vy"]) * dt
			(p["rupa"] as Node3D).rotation.x += dt * 2.6
			if badan.position.y < asal.origin.y - GuaTerlarang.AIR_DANAU:
				(p["rupa"] as Node3D).visible = false
		else:
			_pulihkan_papan(i)

func _pulihkan_papan(i: int) -> void:
	var p := gua.papan[i]
	p["injak"] = -1.0
	p["vy"] = 0.0
	(p["badan"] as Node3D).transform = p["t"]
	(p["bentuk"] as CollisionShape3D).disabled = false
	var rupa := p["rupa"] as Node3D
	rupa.visible = true
	rupa.rotation = Vector3.ZERO

func _reset_sandi(nyala: bool) -> void:
	langkah_sandi = 4 if nyala else 0
	for i in gua.batu_simbol.size():
		gua.simbol_nyala(i, nyala)

func _gerakkan_sandi(dt: float) -> void:
	for i in gua.batu_simbol.size():
		var b := gua.batu_simbol[i]
		var badan := b["badan"] as Node3D
		var turun := 0.09 if b["nyala"] or i == injak_sandi else 0.0
		badan.position.y = move_toward(badan.position.y, (b["pos"] as Vector3).y - turun, dt * 0.5)

func _misi_sandi(pos: Vector3) -> void:
	if sandi_pecah:
		return
	var kini := -1
	if pemain.is_on_floor():
		for i in gua.batu_simbol.size():
			var p: Vector3 = gua.batu_simbol[i]["pos"]
			if Vector2(pos.x - p.x, pos.z - p.z).length() < GuaTerlarang.JARI_BATU - 0.12:
				kini = i
	if kini == injak_sandi:
		return
	injak_sandi = kini
	if kini < 0 or gua.batu_simbol[kini]["nyala"]:
		return
	if kini == langkah_sandi:
		gua.simbol_nyala(kini, true)
		langkah_sandi += 1
		if suara != null:
			suara.bunyi("benar", -6.0, 0.8 + 0.12 * float(langkah_sandi))
		if langkah_sandi < 4:
			layar.umumkan("%s: tepat!" % GuaTerlarang.SIMBOL[kini], "Berikutnya? \"" + GuaTerlarang.CERITA + "\"", 5.0)
			return
		_tanya("Pertanyaan Penjaga Sandi", "gua.sandi", _sandi_terjawab)
		return
	salah_sandi += 1
	_reset_sandi(false)
	if suara != null:
		suara.bunyi("salah", -8.0)
	if salah_sandi == 1:
		layar.umumkan("Belum tepat, coba lagi", "Di mana hujan turun lebih dulu? \"" + GuaTerlarang.CERITA + "\"", 6.0)
	else:
		layar.umumkan("Petunjuk urutan", "Hujan turun di gunung, mengalir sebagai air, menghijaukan daun, lalu menghidupi rumah.", 5.5)

func _sandi_terjawab() -> void:
	sandi_pecah = true
	layar.umumkan("Sandi terpecahkan!", "Inilah daur air: gunung, air, daun, lalu rumah. Pintu batu terbuka.", 5.0)
	_buka_gerbang(1)

func _misi_banjir(dt: float, pos: Vector3) -> void:
	var s := gua.s
	if not air_naik:
		if letak.x > float(s["bah_a"]):
			_mulai_banjir()
		return
	_jatuhkan_batu(dt, float(s["bah_a"]) + 8.0, float(s["bah_b"]) - 6.0, 2.3)
	pemain.pengali_laju = 0.72 if air > pos.y + NAIK_PANGGUL else 1.0
	if letak.x > float(s["bah_b"]):
		_tamatkan()
	elif air > pos.y + DALAM_TERSUSUL:
		_ulang("banjir")

func _mulai_banjir() -> void:
	air_naik = true
	air = lorong.titik(float(gua.s["bah_a"])).y - 1.5
	gua.bah.visible = true
	gua.bah.position.y = air
	kamera.guncang(1.0)
	pemain.reaksi("terkejut", 1.5)
	if suara != null:
		suara.bunyi("cipratan", 0.0, 0.5)
		suara.bunyi("gerbang", -2.0, 0.6)
		suara.bunyi("suara_kaget", -4.0, 1.0, "Suara")
	layar.umumkan("Dinding jebol, air masuk!", "Lari ke atas menuju cahaya. Lompati batu di jalan.", 3.5)
	if int(ulang["banjir"]) == 0:
		_adegan_banjir()

func _adegan_banjir() -> void:
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	var s := letak.x
	kamera.sorot(Transform3D(Basis(), lorong.titik(s + 5.5, 1.1, 2.9)).looking_at(lorong.titik(s - 5.0, 0.0, -0.4), Vector3.UP), 0.35)
	var adegan := Adegan.mulai(self, "gua.banjir", petualangan, kamera)
	var tw := create_tween()
	tw.tween_property(self, "air", lorong.titik(s - 3.0).y - 0.1, 1.5).set_trans(Tween.TRANS_SINE)
	await adegan.tunggu(0.8)
	if aktif:
		kamera.guncang(0.8)
	await adegan.tuntas(tw)
	await adegan.tunggu(0.4)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	var m := lorong.maju(s)
	air = lorong.titik(s).y - 1.7
	pemain.terkunci = false
	kamera.ikuti(pemain, kamera.global_transform, atan2(-m.x, -m.z), 0.5)
	sibuk = false

func _ulang(sebab: String) -> void:
	sibuk = true
	ulang[sebab] = int(ulang[sebab]) + 1
	pemain.terkunci = true
	pemain.pengali_laju = 1.0
	if suara != null:
		suara.bunyi("cipratan", -3.0, 0.8)
		suara.bunyi("suara_yah", -5.0, 1.0, "Suara")
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.4)
	await tw.finished
	if not aktif:
		return
	for i in gua.papan.size():
		_pulihkan_papan(i)
	for b in gua.bongkah:
		_simpan_bongkah(b)
	if sebab == "banjir":
		air_naik = false
		gua.bah.visible = false
		laju_air = maxf(laju_air * 0.85, LAJU_AIR_MIN)
	_letakkan(titik_cek, 0.05)
	pemain.reaksi("kecewa", 1.2)
	sibuk = false
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.5)
	if sebab == "banjir":
		layar.umumkan("Ayo coba lagi", "Air kini naik lebih pelan. Terus maju dan lompati batu yang menghalangi.", 4.0)
	elif titik_cek > float(gua.s["tepi_a"]):
		layar.umumkan("Ayo coba lagi", "Tunggu batu mendekat ke tengah, lalu lompat sambil berlari.", 4.0)
	else:
		layar.umumkan("Ayo coba lagi", "Papan runtuh sesaat setelah diinjak. Lari lurus tanpa berhenti sampai tiang batu.", 4.0)

func _ambil_soal() -> Dictionary:
	if antrean.is_empty():
		antrean = (bank.get("soal", []) as Array).duplicate()
		antrean.shuffle()
	return {} if antrean.is_empty() else antrean.pop_back()

func _buka_kotak(i: int) -> void:
	kotak[i].ambil()
	kotak[i].sisa_muncul = INF
	if suara != null:
		suara.bunyi("kotak_pecah", -4.0)
	_tanya("Kotak Pertanyaan %d dari %d" % [i + 1, kotak.size()], "gua.kotak%d" % (i + 1), Callable())

func _tanya(judul: String, kunci: String, lanjut: Callable) -> void:
	setelah_soal = lanjut
	kunci_soal = kunci
	var s := _ambil_soal()
	if s.is_empty():
		if lanjut.is_valid():
			lanjut.call()
		return
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "fokus"
	panel.teks_hadiah = Istilah.pengalaman(petualangan.sisa_xp(XP_SOAL, kunci))
	panel.tampil(s, judul)

func _saat_dijawab(benar: bool) -> void:
	if not aktif or not sibuk or pemain == null:
		return
	jawab_soal += 1
	if benar:
		jawab_benar += 1
	petualangan.catat_jawaban(benar)
	petualangan.tambah_xp(Petualangan.bagian(XP_SOAL, panel.salah_kali), kunci_soal)
	layar.xp(petualangan.xp)
	pemain.ekspresi = "santai"
	pemain.reaksi("gembira", 1.8)
	pemain.terkunci = false
	sibuk = false
	if suara != null:
		suara.bunyi("suara_yey", -5.0, 1.0, "Suara")
	if setelah_soal.is_valid():
		setelah_soal.call()

func _tamatkan() -> void:
	sibuk = true
	air_naik = false
	petualangan.tambah_xp(XP_MISI, kunci_misi(4))
	pemain.pengali_laju = 1.0
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "terkejut"
	for b in gua.bongkah:
		_simpan_bongkah(b)
	var adegan := Adegan.mulai(self, "gua.akhir", petualangan, kamera)
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.35)
	await adegan.tuntas(tw)
	if not aktif:
		adegan.batal()
		return
	gua.bah.visible = false
	var sa := float(gua.s["akhir"]) + 1.5
	var m := lorong.maju(sa)
	pemain.tempatkan(lorong.titik(sa, 0.0, 0.2), atan2(m.x, m.z))
	var mata := lorong.titik(sa - 6.5, 2.2, 3.2)
	var jauh := lorong.titik(sa, 0.0, 0.0) + m * 40.0
	kamera.sorot(Transform3D(Basis(), mata).looking_at(jauh + Vector3.DOWN * 4.0, Vector3.UP), 0.05)
	_kabut(0.0035)
	if suara != null:
		suara.bunyi("selesai", -4.0)
	layar.umumkan("Kamu lolos dari Gua Terlarang!", "Di balik cahaya itu terbentang dunia lain di perut bumi.", 6.0)
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.7)
	await adegan.tuntas(tw2)
	pemain.lakukan("tunjuk", jauh)
	kamera.sorot(Transform3D(Basis(), lorong.titik(sa + 3.0, 0.0, 5.5)).looking_at(jauh + m * 20.0 + Vector3.DOWN * 7.0, Vector3.UP), 4.0)
	await adegan.tunggu(4.6)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	petualangan.tambah_xp(XP_SELESAI, "gua.selesai")
	petualangan.capai("gua")
	layar.xp(petualangan.xp)
	pemain.reaksi("gembira", 3.0)
	tamat = true
	sibuk = false
	selesai.emit()

func _kabut(pekat: float) -> void:
	var w := get_viewport().get_camera_3d()
	if w == null:
		return
	for n in get_tree().root.find_children("*", "WorldEnvironment", true, false):
		var env := (n as WorldEnvironment).environment
		if env != null and env.background_mode == Environment.BG_COLOR:
			env.fog_density = pekat
