class_name RintanganJalan
extends Node3D

signal kena_rintangan(jenis: String)

const LEBAR := 3.4
const XP_KOTAK := 15
const TINGGI_KAYU := 0.72
const JARI_KAYU := 0.36
const PANJANG_PALANG := 1.95
const TINGGI_PALANG := 0.42
const TINGGI_BATU := 0.5
const UKURAN_BATU := 0.95
const PANJANG_PARIT := 8.2
const BATU_PARIT := [1.45, 3.2, 4.95, 6.7]
const GESER_BATU := [0.55, -0.55, 0.5, -0.45]
const KAYU := Color("7a5230")
const KAYU_GELAP := Color("5b3a1f")
const BATU := Color("8b8478")

var jalan := PackedVector3Array()
var panjang := PackedFloat32Array()
var total := 0.0
var y_tanah := 0.0
var aktif := false
var sibuk := false
var pemain: KarakterJalan
var kamera: KameraJalan
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var panel: PanelKuis
var bank: Dictionary = {}
var antrean: Array = []
var kotak: Array[KotakPertanyaan] = []
var palang: Array[Dictionary] = []
var parit := Vector2.ZERO
var titik_cek: Array[float] = []
var petunjuk: Array[Dictionary] = []
var jeda_kena := 0.0
var waktu := 0.0
var jatuh_air := 0
var kena_palang := 0
var kotak_dibuka := 0
var cipratan: CPUParticles3D
var badan: StaticBody3D

static func rencana() -> Dictionary:
	return {
		"kotak": [0.15, 0.49, 0.8],
		"kayu": [0.25, 0.9],
		"palang": [[0.36, 1.7], [0.95, -2.3]],
		"parit": 0.6,
	}

func bangun(jal: JalurCandi) -> void:
	jalan = jal.rancangan["jalan"]
	y_tanah = jal.rancangan["tanah_y"]
	panjang.resize(jalan.size())
	total = 0.0
	panjang[0] = 0.0
	for k in range(1, jalan.size()):
		total += _datar(jalan[k] - jalan[k - 1]).length()
		panjang[k] = total
	var r := rencana()
	var st := Rakit.baru()
	var kayu := Rakit.baru()
	badan = StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	add_child(badan)
	for f: float in r["kayu"]:
		_bangun_kayu(kayu, badan, f * total)
		_cek(f * total - 3.0, "Batang kayu!", "Tekan LOMPAT untuk melompatinya.")
	for p: Array in r["palang"]:
		_bangun_palang(st, kayu, badan, p[0] * total, p[1])
		_cek(p[0] * total - 4.0, "Palang berputar!", "Lompat saat palang mendekat supaya tidak terpental.")
	var s_parit: float = r["parit"] * total
	parit = Vector2(s_parit, s_parit + PANJANG_PARIT)
	_bangun_parit(st, badan, s_parit)
	_cek(s_parit - 2.0, "Parit air!", "Melompatlah dari batu ke batu. Jatuh ke air berarti mengulang dari tepi parit.")
	Rakit.pasang(self, st, BahanAlam.batu(0.92))
	Rakit.pasang(self, kayu, BahanAlam.kayu(0.92))
	for f: float in r["kotak"]:
		var kp := KotakPertanyaan.new()
		add_child(kp)
		kp.global_position = titik(f * total) + Vector3.UP * 0.1
		kotak.append(kp)
	titik_cek.sort()
	_bangun_cipratan()

func _datar(v: Vector3) -> Vector3:
	return Vector3(v.x, 0, v.z)

func titik(s: float) -> Vector3:
	s = clampf(s, 0.0, total)
	for k in range(1, jalan.size()):
		if panjang[k] >= s:
			var f := (s - panjang[k - 1]) / maxf(panjang[k] - panjang[k - 1], 0.001)
			return jalan[k - 1].lerp(jalan[k], f)
	return jalan[jalan.size() - 1]

func arah(s: float) -> Vector3:
	return _datar(titik(s + 0.6) - titik(s - 0.6)).normalized()

func jarak_jalan(pos: Vector3) -> Vector2:
	var terbaik := INF
	var hasil := Vector2.ZERO
	var d := Vector2(pos.x, pos.z)
	for k in range(1, jalan.size()):
		var a := Vector2(jalan[k - 1].x, jalan[k - 1].z)
		var b := Vector2(jalan[k].x, jalan[k].z)
		var ab := b - a
		var f := clampf((d - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var q := a + ab * f
		var jarak := d.distance_to(q)
		if jarak < terbaik:
			terbaik = jarak
			hasil = Vector2(lerpf(panjang[k - 1], panjang[k], f), jarak)
	return hasil

func _basis(s: float) -> Basis:
	var maju := arah(s)
	return Basis(maju.cross(Vector3.UP), Vector3.UP, -maju)

func _cek(s: float, judul: String, isi: String) -> void:
	titik_cek.append(maxf(s, 1.0))
	petunjuk.append({"s": s - 4.0, "judul": judul, "isi": isi, "sudah": false})

func _bangun_kayu(st: SurfaceTool, badan: StaticBody3D, s: float) -> void:
	var b := _basis(s)
	var p := titik(s)
	p.y = y_tanah
	var ujung := b.x * (LEBAR / 2.0 + 0.45)
	var pusat := p + Vector3.UP * JARI_KAYU
	var acak := RandomNumberGenerator.new()
	acak.seed = int(s * 10.0)
	var jalur := []
	var jari := []
	for i in 8:
		var f := float(i) / 7.0
		jalur.append(pusat + ujung * (f * 2.0 - 1.0) + b.y * sin(f * 7.0) * 0.012)
		jari.append(JARI_KAYU * (1.03 - 0.1 * f + 0.03 * sin(f * 11.0)))
	Rakit.tabung(st, jalur, jari, 16, KAYU, KAYU.darkened(0.12))
	for sisi: float in [-1.0, 1.0]:
		var i := 0 if sisi < 0.0 else 7
		Rakit.tutup_tabung(st, jalur[i], b.x * sisi, jari[i], 16, Color("d2ab74"))
		Rakit.tabung(st, [jalur[i] - b.x * sisi * 0.16, jalur[i] - b.x * sisi * 0.02], [float(jari[i]) + 0.012, float(jari[i]) + 0.004], 16, KAYU_GELAP)
	for k in 3:
		var f := 0.22 + 0.29 * float(k)
		var q := pusat + ujung * (f * 2.0 - 1.0)
		var a := acak.randf_range(-0.7, 0.7) + (PI if k == 1 else 0.0)
		var arah_ranting := (b.y * 0.55 + b.z * cos(a) + b.x * sin(a) * 0.4).normalized()
		var luar := q + arah_ranting * (JARI_KAYU + 0.13)
		Rakit.tabung(st, [q + arah_ranting * JARI_KAYU * 0.7, luar], [0.085, 0.06], 8, KAYU_GELAP)
		Rakit.tutup_tabung(st, luar, arah_ranting, 0.06, 8, Color("c49a62"))
	for k in 4:
		var f := acak.randf_range(0.12, 0.88)
		Rakit.gumpal(st, pusat + ujung * (f * 2.0 - 1.0) + b.y * JARI_KAYU * 0.86 + b.z * acak.randf_range(-0.12, 0.12), Vector3(acak.randf_range(0.14, 0.26), 0.06, acak.randf_range(0.1, 0.16)), Color(Color("5f8a34"), 1.0), acak, 4, 8)
	for sisi: float in [-1.0, 1.0]:
		var q := pusat + b.z * sisi * (JARI_KAYU + 0.02) + b.x * sisi * 0.7 - Vector3.UP * JARI_KAYU
		Rakit.gumpal(st, q + Vector3.UP * 0.06, Vector3(0.2, 0.13, 0.15), Color("8b8478"), acak, 4, 8)
	var bentuk := CollisionShape3D.new()
	var kotak_b := BoxShape3D.new()
	kotak_b.size = Vector3(LEBAR + 1.2, TINGGI_KAYU, JARI_KAYU * 2.0)
	bentuk.shape = kotak_b
	bentuk.transform = Transform3D(b, p + Vector3.UP * TINGGI_KAYU / 2.0)
	badan.add_child(bentuk)

func _bangun_palang(st: SurfaceTool, kayu: SurfaceTool, badan: StaticBody3D, s: float, laju: float) -> void:
	var p := titik(s)
	p.y = y_tanah
	Rakit.putar(st, Transform3D(Basis(), p), [Vector2(0.44, 0.0), Vector2(0.42, 0.14), Vector2(0.36, 0.2), Vector2(0.0, 0.2)], 16, BATU)
	Rakit.putar(kayu, Transform3D(Basis(), p), [Vector2(0.13, 0.1), Vector2(0.12, TINGGI_PALANG + 0.26), Vector2(0.09, TINGGI_PALANG + 0.33), Vector2(0.0, TINGGI_PALANG + 0.35)], 12, Color(Color("a3402e"), 0.2))
	var bentuk := CollisionShape3D.new()
	var tabung := CylinderShape3D.new()
	tabung.radius = 0.2
	tabung.height = 1.2
	bentuk.shape = tabung
	bentuk.position = p + Vector3.UP * 0.6
	badan.add_child(bentuk)
	var poros := Node3D.new()
	add_child(poros)
	poros.global_position = p + Vector3.UP * TINGGI_PALANG
	var lengan := Rakit.baru()
	var kuning := Color(Color("f2c14e"), 0.2)
	var hitam := Color(Color("1f2937"), 0.2)
	var merah := Color(Color("dc2626"), 0.2)
	for sisi: float in [-1.0, 1.0]:
		var batas := [0.0, 0.33, 0.57, 0.88, 1.12, 1.43, 1.67, PANJANG_PALANG - 0.12]
		for k in batas.size() - 1:
			Rakit.tabung(lengan, [Vector3(sisi * float(batas[k]), 0, 0), Vector3(sisi * float(batas[k + 1]), 0, 0)], [0.13, 0.13], 14, hitam if k % 2 == 1 else kuning)
		var pangkal := Vector3(sisi * (PANJANG_PALANG - 0.16), 0, 0)
		var x := Vector3(0, 0, -sisi)
		Rakit.putar(lengan, Transform3D(Basis(x, Vector3(sisi, 0, 0), x.cross(Vector3(sisi, 0, 0))), pangkal), [Vector2(0.0, 0.0), Vector2(0.17, 0.0), Vector2(0.21, 0.05), Vector2(0.21, 0.2), Vector2(0.16, 0.27), Vector2(0.0, 0.29)], 14, merah)
	Rakit.putar(lengan, Transform3D.IDENTITY, [Vector2(0.0, -0.17), Vector2(0.2, -0.17), Vector2(0.23, -0.12), Vector2(0.23, 0.12), Vector2(0.18, 0.18), Vector2(0.0, 0.2)], 16, Color(Color("a3402e"), 0.2))
	Rakit.pasang(poros, lengan, BahanAlam.kayu(0.6))
	palang.append({"poros": poros, "pusat": p, "laju": laju, "sudut": randf() * TAU, "desir": 0.0})

func _bangun_parit(st: SurfaceTool, badan: StaticBody3D, s: float) -> void:
	var lebar_air := LEBAR + 0.5
	var air := Rakit.baru()
	var langkah := 0.5
	var u := 0.0
	while u < PANJANG_PARIT:
		var u1 := minf(u + langkah, PANJANG_PARIT)
		var a := titik(s + u)
		var c := titik(s + u1)
		var sa := arah(s + u).cross(Vector3.UP)
		var sc := arah(s + u1).cross(Vector3.UP)
		a.y = y_tanah + 0.2
		c.y = y_tanah + 0.2
		Rakit.segi4(air, a - sa * lebar_air / 2.0, a + sa * lebar_air / 2.0, c + sc * lebar_air / 2.0, c - sc * lebar_air / 2.0, Vector3.UP, Color(0.3, 0, 0), [Vector2(0, u), Vector2(1, u), Vector2(1, u1), Vector2(0, u1)])
		u = u1
	var mi := Rakit.pasang(self, air, BahanAlam.sungai())
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for sisi: float in [0.0, PANJANG_PARIT]:
		var b := _basis(s + sisi)
		var q := titik(s + sisi)
		q.y = y_tanah
		Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 0.13), Vector3(lebar_air + 0.4, 0.26, 0.3), Color("6f685c"))
	for i in BATU_PARIT.size():
		var u_batu: float = BATU_PARIT[i]
		var b := _basis(s + u_batu)
		var q := titik(s + u_batu) + b.x * float(GESER_BATU[i])
		q.y = y_tanah
		var ukuran := Vector3(UKURAN_BATU, TINGGI_BATU, UKURAN_BATU)
		var putaran := b * Basis(Vector3.UP, 0.25 * float(i % 2) - 0.1)
		Rakit.kotak_halus(st, Transform3D(putaran, q + Vector3.UP * TINGGI_BATU / 2.0), ukuran + Vector3(0.08, 0, 0.08), BATU if i % 2 == 0 else Color("7d766a"), 0.17, 3)
		Rakit.kotak_halus(st, Transform3D(putaran, q + Vector3(0, TINGGI_BATU - 0.045, 0)), Vector3(UKURAN_BATU * 0.78, 0.1, UKURAN_BATU * 0.72), Color("6f8f4e"), 0.05, 2)
		var bentuk := CollisionShape3D.new()
		var kb := BoxShape3D.new()
		kb.size = ukuran
		bentuk.shape = kb
		bentuk.transform = Transform3D(b, q + Vector3.UP * TINGGI_BATU / 2.0)
		badan.add_child(bentuk)

func _bangun_cipratan() -> void:
	cipratan = CPUParticles3D.new()
	cipratan.emitting = false
	cipratan.one_shot = true
	cipratan.amount = 36
	cipratan.lifetime = 0.9
	cipratan.explosiveness = 0.95
	cipratan.direction = Vector3.UP
	cipratan.spread = 35.0
	cipratan.initial_velocity_min = 3.0
	cipratan.initial_velocity_max = 6.5
	cipratan.gravity = Vector3(0, -14, 0)
	cipratan.scale_amount_min = 0.08
	cipratan.scale_amount_max = 0.18
	cipratan.mesh = EfekBenturan.butiran(1.5, Color(0.9, 0.97, 1.0, 0.95))
	add_child(cipratan)

func pakai(ya: bool) -> void:
	visible = ya
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, ya)
	if not ya:
		berhenti()

func mulai(k: KarakterJalan, kam: KameraJalan, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat()
	antrean.clear()
	if panel == null:
		panel = PanelKuis.new()
		panel.teks_lanjut = "Lanjut berjalan"
		add_child(panel)
		panel.dijawab.connect(_saat_dijawab)
	for kp in kotak:
		kp.aktif = true
		kp.visible = true
		kp.sisa_muncul = 0.0
	for p in petunjuk:
		p["sudah"] = false
	jatuh_air = 0
	kena_palang = 0
	kotak_dibuka = 0
	aktif = true
	sibuk = false

func berhenti() -> void:
	aktif = false
	sibuk = false
	pemain = null
	kamera = null
	layar = null
	if panel != null and panel.visible:
		panel.visible = false

func _process(dt: float) -> void:
	waktu += dt
	for p in palang:
		p["sudut"] = fmod(float(p["sudut"]) + float(p["laju"]) * dt, TAU)
		(p["poros"] as Node3D).rotation.y = p["sudut"]

func _physics_process(dt: float) -> void:
	if not aktif or sibuk or pemain == null or pemain.terkunci:
		return
	jeda_kena = maxf(jeda_kena - dt, 0.0)
	var pos := pemain.global_position
	var posisi := jarak_jalan(pos)
	_tampilkan_petunjuk(posisi.x)
	for kp in kotak:
		if kp.kena(pos):
			_buka_kotak(kp)
			return
	for p in palang:
		_cek_palang(p, pos, dt)
	if posisi.x > parit.x + 0.2 and posisi.x < parit.y - 0.2 and pemain.is_on_floor() and pos.y < y_tanah + 0.32:
		_jatuh_ke_air(posisi.x)

func _tampilkan_petunjuk(s: float) -> void:
	for p in petunjuk:
		if not p["sudah"] and s > float(p["s"]) and s < float(p["s"]) + 6.0:
			p["sudah"] = true
			if layar != null:
				layar.umumkan(p["judul"], p["isi"], 3.2)
			if suara != null:
				suara.bunyi("suara_ayo", -8.0, 1.0, "Suara")

func _cek_palang(p: Dictionary, pos: Vector3, dt: float) -> void:
	var pusat: Vector3 = p["pusat"]
	var d := Vector2(pos.x - pusat.x, pos.z - pusat.z)
	var r := d.length()
	if r > PANJANG_PALANG + 0.6:
		return
	var sudut: float = p["sudut"]
	var sumbu := Vector2(cos(sudut), -sin(sudut))
	var lintang := absf(d.x * sumbu.y - d.y * sumbu.x)
	p["desir"] = maxf(float(p["desir"]) - dt, 0.0)
	if lintang < 1.2 and float(p["desir"]) <= 0.0 and suara != null:
		suara.bunyi_3d("desir", pusat + Vector3.UP, -10.0, randf_range(0.9, 1.1))
		p["desir"] = PI / absf(float(p["laju"])) * 0.9
	var kaki := pos.y - y_tanah
	if jeda_kena > 0.0 or r < 0.3 or lintang > 0.42 or kaki > TINGGI_PALANG + 0.16:
		return
	var tangen := Vector3(-d.y, 0, d.x).normalized() * signf(float(p["laju"])) * -1.0
	var keluar := Vector3(d.x, 0, d.y).normalized()
	pemain.velocity = (tangen * 6.5 + keluar * 2.0) + Vector3.UP * 5.5
	pemain.reaksi("terkejut", 1.2)
	pemain.wajah.goyang(0.8)
	jeda_kena = 0.9
	kena_palang += 1
	kena_rintangan.emit("palang")
	if suara != null:
		suara.bunyi("benturan", -8.0, 1.3)
		suara.bunyi("suara_aduh", -4.0, randf_range(0.95, 1.08), "Suara")

func titik_aman(s: float) -> float:
	var hasil := 0.5
	for c in titik_cek:
		if c < s:
			hasil = c
	return hasil

func _jatuh_ke_air(s: float) -> void:
	jatuh_air += 1
	kena_rintangan.emit("air")
	cipratan.global_position = pemain.global_position + Vector3.UP * 0.2
	cipratan.restart()
	cipratan.emitting = true
	if suara != null:
		suara.bunyi("cipratan", -3.0, randf_range(0.95, 1.05))
		suara.bunyi("suara_yah", -5.0, 1.0, "Suara")
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.reaksi("kecewa", 1.6)
	await get_tree().create_timer(0.55).timeout
	if pemain == null:
		return
	var s_aman := minf(titik_aman(s), parit.x - 1.0)
	var p := titik(s_aman)
	p.y = y_tanah + 0.3
	var maju := arah(s_aman)
	pemain.tempatkan(p, atan2(maju.x, maju.z))
	pemain.terkunci = false
	if kamera != null:
		kamera.ikuti(pemain, kamera.global_transform, atan2(-maju.x, -maju.z), 0.5)
	sibuk = false

func _ambil_soal() -> Dictionary:
	if antrean.is_empty():
		antrean = (bank.get("soal", []) as Array).duplicate()
		antrean.shuffle()
	if antrean.is_empty():
		return {}
	return antrean.pop_back()

func _buka_kotak(kp: KotakPertanyaan) -> void:
	kp.ambil()
	kp.sisa_muncul = INF
	kotak_dibuka += 1
	if suara != null:
		suara.bunyi("kotak_pecah", -4.0)
	var s := _ambil_soal()
	if s.is_empty():
		return
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "fokus"
	panel.teks_hadiah = Istilah.pengalaman(petualangan.sisa_xp(XP_KOTAK, "jalan.kotak%d" % kotak_dibuka) if petualangan != null else XP_KOTAK)
	panel.tampil(s, "Kotak Pertanyaan %d dari %d" % [kotak_dibuka, kotak.size()])

func _saat_dijawab(benar: bool) -> void:
	if not sibuk or pemain == null:
		sibuk = false
		return
	if petualangan != null:
		petualangan.catat_jawaban(benar)
		petualangan.tambah_xp(Petualangan.bagian(XP_KOTAK, panel.salah_kali), "jalan.kotak%d" % kotak_dibuka)
	if layar != null and petualangan != null:
		layar.xp(petualangan.xp)
	pemain.ekspresi = "santai"
	pemain.reaksi("gembira", 2.0)
	if suara != null:
		suara.bunyi("suara_yey", -5.0, 1.0, "Suara")
	pemain.terkunci = false
	sibuk = false
