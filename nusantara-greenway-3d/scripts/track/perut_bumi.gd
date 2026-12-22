class_name PerutBumi
extends RuangGua

const PUSAT := Vector3(700, 600, 0)
const KENDALI := [
	[Vector3(0, 0, 8), 8.0, 9.0],
	[Vector3(0, 0, -6), 11.0, 13.0],
	[Vector3(2, 0, -20), 11.0, 14.0],
	[Vector3(8, 0, -36), 13.0, 17.0],
	[Vector3(10, 0, -54), 13.0, 18.0],
	[Vector3(6, 0, -72), 11.0, 15.0],
	[Vector3(2, 0, -86), 15.0, 17.0],
	[Vector3(0, 0, -98), 24.0, 24.0],
	[Vector3(-4, 0, -118), 30.0, 30.0],
	[Vector3(-6, 0, -140), 30.0, 30.0],
	[Vector3(-6, 0, -160), 22.0, 24.0],
	[Vector3(-6, 0, -173), 9.0, 11.0],
	[Vector3(-10, 0, -187), 14.0, 17.0],
	[Vector3(-16, 0, -205), 15.0, 19.0],
	[Vector3(-18, 0, -221), 12.0, 14.0],
	[Vector3(-16, 0, -233), 8.0, 10.0],
	[Vector3(-12, 0, -247), 20.0, 22.0],
	[Vector3(-10, 0, -267), 23.0, 26.0],
	[Vector3(-10, 0, -287), 20.0, 22.0],
	[Vector3(-10, 0, -302), 8.0, 11.0],
	[Vector3(-10, 0, -314), 16.0, 20.0],
	[Vector3(-10, 0, -336), 19.0, 25.0],
	[Vector3(-10, 0, -352), 15.0, 21.0],
	[Vector3(-10, 0, -366), 10.0, 13.0],
	[Vector3(-10, 0, -380), 12.0, 14.0],
]
const DALAM_AIR := 7.0
const DALAM_JURANG := 16.0
const MUKA_AIR := 1.1
const MERAH_JAMBU := Color("ff8fc4")
const EMAS := Color("ffcf5c")
const BATU_SUNGAI := [
	[3.0, 0.0, 1.9, false],
	[7.8, 1.6, 1.6, true],
	[11.8, -0.6, 1.6, true],
	[16.2, 0.8, 1.9, false],
	[23.4, 0.0, 3.6, false],
	[30.0, 1.4, 1.6, true],
	[33.8, -0.8, 1.6, true],
	[37.6, 1.2, 1.6, true],
	[42.2, 0.0, 1.9, false],
]
const PANJANG_SUNGAI := 45.7
const KARANG := [Vector3(0.2, -5.0, 1.7), Vector3(0.3, 8.0, 2.1), Vector3(0.45, 0.5, 2.3), Vector3(0.55, -12.0, 2.0), Vector3(0.66, 9.5, 1.8), Vector3(0.78, -3.0, 2.1), Vector3(0.86, 6.5, 1.6)]
const TERATAI := [Vector2(0.26, 13.0), Vector2(0.5, -11.0), Vector2(0.76, 11.5)]
const CERMIN := [Vector2(5.0, 5.0), Vector2(15.0, -5.5), Vector2(25.0, 5.0)]
const PUTAR_AWAL := [1, 2, 3]
const TINGGI_SINAR := 1.75
const TEMBOK := [
	[8.0, -8.5, 11.0, true, 3.2], [8.0, 8.5, 9.0, true, 2.7], [17.0, -10.5, 7.0, true, 3.4], [16.0, 4.0, 6.0, false, 2.6],
	[27.0, 10.5, 9.0, true, 3.3], [35.0, 11.0, 8.0, true, 2.8], [26.0, -8.0, 8.0, true, 2.7], [34.0, 0.0, 6.0, false, 3.0],
	[43.0, -10.0, 8.0, true, 3.3], [46.0, 5.5, 7.0, false, 2.7],
]
const TIANG_KOTA := [Vector2(3.0, -4.6), Vector2(3.0, 4.6), Vector2(12.0, 11.0), Vector2(21.0, -13.0), Vector2(30.5, -12.0), Vector2(38.0, 12.5), Vector2(49.0, -4.6), Vector2(49.0, 4.6)]
const PENINGGALAN := [Vector2(12.6, -10.5), Vector2(31.0, 11.5), Vector2(47.0, -10.5)]
const JALUR_PENJAGA := [[Vector2(21.8, -9.0), Vector2(21.8, 9.5)], [Vector2(39.0, 9.5), Vector2(39.0, -10.0)]]
const RUAS_JEMBATAN := [Vector2(0.0, 6.4), Vector2(8.4, 16.4), Vector2(18.4, 26.4), Vector2(28.4, 34.0)]
const LEBAR_JEMBATAN := 3.6
const BANDUL := [Vector2(12.4, 0.0), Vector2(22.4, 1.5)]
const TINGGI_BANDUL := 9.0

var batu_sungai: Array[Dictionary] = []
var rakit: Node3D
var teratai: Array[Dictionary] = []
var karang: Array[Vector3] = []
var cermin: Array[Dictionary] = []
var sinar: Array[MeshInstance3D] = []
var penerima: MeshInstance3D
var titik_sinar: Array[Vector3] = []
var peninggalan: Array[Dictionary] = []
var penjaga: Array[Dictionary] = []
var bandul: Array[Dictionary] = []
var soket: Array[MeshInstance3D] = []
var cincin_gerbang: MeshInstance3D

func bangun() -> void:
	rng.seed = 707
	lorong = LorongGua.new()
	add_child(lorong)
	lorong.rancang(KENDALI.map(func(d: Array) -> Array: return [(d[0] as Vector3) + PUSAT, d[1], d[2]]), 707)
	lorong.remang = Color(0.1, 0.105, 0.14)
	var k := lorong.s_kendali
	s = {"masuk": 9.0, "sungai_a": k[2], "sungai_b": k[2] + PANJANG_SUNGAI, "danau_a": k[6] + 5.0, "danau_b": k[10] + 2.0, "hutan": k[11] + 6.0, "gerbang1": k[15], "kota": k[15] + 7.0, "gerbang2": k[19], "jembatan_a": k[20] - 2.0, "jembatan_b": k[20] + 32.0, "gerbang3": k[23], "akhir": lorong.total - 6.0}
	lorong.gali(float(s["sungai_a"]), float(s["sungai_b"]), DALAM_AIR)
	lorong.gali(float(s["danau_a"]), float(s["danau_b"]), DALAM_AIR)
	lorong.gali(float(s["jembatan_a"]), float(s["jembatan_b"]), DALAM_JURANG)
	_kristal()
	var jamur := _hutan_jamur()
	lorong.bangun_dinding()
	for j: Array in jamur:
		lorong.pasang_batu(j[1])
		_pasang(self, j[0], BahanGua.kristal(MERAH_JAMBU))
	for r: Array in [[4.0, float(s["sungai_a"]) - 2.0, 2.4], [float(s["sungai_b"]) + 1.0, float(s["danau_a"]) - 2.0, 2.6], [float(s["danau_b"]) + 2.0, float(s["gerbang1"]) - 4.0, 2.6], [float(s["kota"]), float(s["gerbang2"]) - 4.0, 4.5]]:
		lorong.tumbuhkan(r[0], r[1], r[2])
	lorong.tumbuhkan(float(s["sungai_a"]), float(s["sungai_b"]), 4.0, true, false)
	lorong.tumbuhkan(float(s["danau_a"]), float(s["danau_b"]), 5.0, true, false)
	_air()
	_sungai()
	_danau()
	_hutan_cahaya()
	for n in 3:
		_pintu(float(s["gerbang%d" % (n + 1)]))
	_kota()
	_jembatan()
	_gerbang_jantung()
	lorong.pasang_pendar()
	_cahaya_dasar()

func _kristal() -> void:
	var k := lorong.s_kendali
	var warna := [BahanGua.SIAN, BahanGua.UNGU, BahanGua.HIJAU]
	_gugus(k[1], 1.0, 2.0, BahanGua.SIAN, 18.0, 1.0)
	_gugus(k[1] - 6.0, -1.0, 1.4, BahanGua.HIJAU, 14.0, 0.9)
	for i in 6:
		var sj := lerpf(float(s["sungai_a"]) + 3.0, float(s["sungai_b"]), float(i) / 5.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 2.0 + 0.4 * float(i % 3), warna[i % 3], 20.0, 1.0, float(i % 2) * 2.2)
	for i in 9:
		var sj := lerpf(float(s["danau_a"]) + 3.0, float(s["danau_b"]) - 3.0, float(i) / 8.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 3.4 + 0.8 * float(i % 3), warna[(i + 1) % 3], 34.0, 1.0, 0.6 + float(i % 3))
	for i in 16:
		var sj := lerpf(float(s["hutan"]) - 3.0, float(s["gerbang1"]) - 5.0, float(i) / 15.0)
		var sisi := -1.0 if i % 2 == 0 else 1.0
		var x := sisi * lorong.lebar_di(sj) * rng.randf_range(0.74, 0.84)
		lorong.kristal(lorong.titik(sj, x, -0.2), Vector3(-sisi * 0.12, 1, 0).normalized(), rng.randf_range(3.4, 6.8), warna[i % 3], 17.0, 0.85, 5)
	for i in 6:
		var sj := lerpf(float(s["kota"]) + 4.0, float(s["gerbang2"]) - 8.0, float(i) / 5.0)
		_gugus(sj, 1.0 if i % 2 == 0 else -1.0, 2.6, EMAS if i % 2 == 0 else BahanGua.SIAN, 26.0, 0.95, 1.0)
	for i in 6:
		var sj := lerpf(float(s["jembatan_a"]) + 2.0, float(s["jembatan_b"]) - 2.0, float(i) / 5.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 2.8, BahanGua.UNGU if i % 2 == 0 else EMAS, 24.0, 1.0, 1.5)
		lorong.kristal(lorong.titik(sj, 6.0 if i % 2 == 0 else -6.0, -DALAM_JURANG), Vector3.UP, 4.5, EMAS, 22.0, 1.0)
	for d: Vector2 in [Vector2(6.0, -6.0), Vector2(12.0, 8.0), Vector2(19.0, -4.0), Vector2(27.0, 5.0), Vector2(35.0, -7.0), Vector2(41.0, 6.0), Vector2(47.0, -4.0)]:
		lorong.tambah_lampu(letak_kota(d, 6.5), Color("ffe2b0"), 16.0, 0.75)
	for sisi: float in [-1.0, 1.0]:
		_gugus(float(s["gerbang3"]) - 6.0, sisi, 1.8, EMAS, 15.0, 1.0)
		_gugus(float(s["gerbang3"]) + 8.0, sisi, 2.4, EMAS, 20.0, 1.3)
	lorong.tambah_lampu(lorong.titik(float(s["gerbang3"]) + 7.0, 0.0, 4.0), Color("fff0b8"), 17.0, 1.6)
	lorong.tambah_pendar(lorong.titik(float(s["gerbang3"]) + 11.0, 0.0, 3.0), EMAS, 13.0)

func _hutan_jamur() -> Array:
	var hasil := []
	for r: Array in [[float(s["masuk"]) - 5.0, float(s["sungai_a"]) - 3.0, 7, 0.0], [float(s["sungai_b"]) + 2.0, float(s["danau_a"]) - 2.0, 7, 0.0], [float(s["danau_b"]) + 1.0, float(s["hutan"]) + 1.0, 4, 0.0], [float(s["jembatan_a"]), float(s["jembatan_b"]), 7, DALAM_JURANG]]:
		var topi := Rakit.baru()
		var tangkai := Rakit.baru()
		for i in int(r[2]):
			var sj := lerpf(r[0], r[1], (float(i) + 0.5) / float(r[2]))
			var x := lorong.lebar_di(sj) * rng.randf_range(0.76, 0.86) * (1.0 if i % 2 == 0 else -1.0)
			_jamur(lorong, topi, tangkai, lorong.titik(sj, x, -float(r[3])), rng.randf_range(3.4, 6.4) + float(r[3]) * 0.3)
		hasil.append([topi, tangkai])
	return hasil

func _air() -> void:
	var a := float(s["sungai_a"])
	var b := float(s["danau_b"])
	var pa := lorong.titik(a)
	var pb := lorong.titik(b)
	var air := _bidang(Vector2(76, absf(pb.z - pa.z) + 6.0), BahanGua.air(Color("46e6da"), Color("04354a")))
	air.position = Vector3(PUSAT.x - 1.0, PUSAT.y - MUKA_AIR, (pa.z + pb.z) * 0.5)
	var t1 := a + 21.0
	_terjun(lorong.titik(t1, 11.6, 9.0), lorong.kanan(t1), lorong.maju(t1), 9.0 + MUKA_AIR, 1.4)
	var t2 := lerpf(float(s["danau_a"]), b, 0.56)
	_terjun(lorong.titik(t2, -27.5, 17.0), -lorong.kanan(t2), lorong.maju(t2), 17.0 + MUKA_AIR, 3.0)

func _sungai() -> void:
	var a := float(s["sungai_a"])
	for d: Array in BATU_SUNGAI:
		var p := lorong.titik(a + float(d[0]), d[1])
		var r: float = d[2]
		if not d[3]:
			var st := Rakit.baru()
			Rakit.putar(st, Transform3D(Basis(Vector3.UP, rng.randf() * TAU), p), [Vector2(r * 1.5, -DALAM_AIR), Vector2(r * 1.12, -1.6), Vector2(r * 1.04, -0.3), Vector2(r * 0.95, 0.0), Vector2(0.0, 0.04)], 15, Color(1.35, 1.3, 1.2))
			lorong.pasang_batu(st)
			_tabung_padat(p + Vector3.DOWN * DALAM_AIR, r, DALAM_AIR)
			batu_sungai.append({"badan": null, "pos": p, "r": r, "turun": 0.0, "laju": 0.0})
			continue
		var c := CylinderShape3D.new()
		c.radius = r
		c.height = 1.0
		var badan := _badan_gerak(Transform3D(Basis(), p), c, -0.5)
		var st := Rakit.baru()
		Rakit.putar(st, Transform3D.IDENTITY, [Vector2(0.0, -1.5), Vector2(r * 0.7, -1.1), Vector2(r * 1.05, -0.35), Vector2(r * 1.02, -0.06), Vector2(r * 0.94, 0.0), Vector2(0.0, 0.02)], 15, Color("8f8a94"))
		_pasang(badan, st, BahanAlam.batu(0.92, false, 0.0))
		var g := Rakit.baru()
		Rakit.putar(g, Transform3D.IDENTITY, [Vector2(r * 0.8, 0.025), Vector2(r * 0.68, 0.03)], 24, Color.WHITE)
		_pasang(badan, g, BahanGua.kristal(BahanGua.SIAN))
		batu_sungai.append({"badan": badan, "pos": p, "r": r, "turun": 0.0, "laju": 0.0})
	s["pulau"] = a + float(BATU_SUNGAI[4][0])

func _danau() -> void:
	var a := float(s["danau_a"])
	var b := float(s["danau_b"])
	s["dermaga_a"] = a - 0.6
	s["dermaga_b"] = b + 0.6
	for ujung: Array in [[a, 1.0], [b, -1.0]]:
		var st := Rakit.baru()
		for i in 6:
			var sj := float(ujung[0]) + float(ujung[1]) * (0.3 + 0.62 * float(i))
			Rakit.kotak_halus(st, Transform3D(_alas(sj), lorong.titik(sj, 0.0, -0.03)), Vector3(3.4, 0.14, 0.54), Color("8a6238").lerp(Color("a87c4c"), rng.randf()), 0.03, 1)
		for sisi: float in [-1.6, 1.6]:
			for i in 3:
				Rakit.tabung(st, [lorong.titik(float(ujung[0]) + float(ujung[1]) * (0.4 + 1.5 * float(i)), sisi, -5.0), lorong.titik(float(ujung[0]) + float(ujung[1]) * (0.4 + 1.5 * float(i)), sisi, 0.75)], [0.11, 0.1], 8, Color("6d4c2c"))
		_pasang(self, st, BahanAlam.kayu())
		var tengah := float(ujung[0]) + float(ujung[1]) * 1.9
		_kotak_padat(Transform3D(_alas(tengah), lorong.titik(tengah, 0.0, -0.36)), Vector3(3.4, 0.8, 3.9))
	for c: Vector3 in KARANG:
		var sj := lerpf(a, b, c.x)
		var p := lorong.titik(sj, c.y)
		karang.append(Vector3(p.x, c.z, p.z))
		var st := Rakit.baru()
		for i in 4:
			var sudut := TAU * float(i) / 4.0 + rng.randf()
			var geser := Vector3(cos(sudut), 0, sin(sudut)) * c.z * (0.0 if i == 0 else 0.55)
			lorong.runcing(st, p + geser + Vector3.DOWN * 2.6, c.z * (0.72 if i == 0 else 0.42), c.z * rng.randf_range(1.4, 1.8) + (2.4 if i == 0 else 1.6), false)
		lorong.pasang_batu(st)
	for i in TERATAI.size():
		var d: Vector2 = TERATAI[i]
		var p := lorong.titik(lerpf(a, b, d.x), d.y, -MUKA_AIR)
		teratai.append(_satu_teratai(p))
	rakit = Node3D.new()
	add_child(rakit)
	var st := Rakit.baru()
	for i in 7:
		var x := -1.2 + 0.4 * float(i)
		var beda := rng.randf_range(-0.12, 0.12)
		Rakit.tabung(st, [Vector3(x, 0, -1.9 + beda), Vector3(x, 0.0, 1.9 + beda)], [0.2, 0.2], 10, Color("a58a4a").lerp(Color("c9b06a"), rng.randf()))
		for sisi: float in [-1.0, 1.0]:
			Rakit.tutup_tabung(st, Vector3(x, 0, 1.9 * sisi + beda), Vector3(0, 0, sisi), 0.2, 10, Color("6f5a2c"))
	for z: float in [-1.3, 0.0, 1.3]:
		Rakit.tabung(st, [Vector3(-1.45, 0.2, z), Vector3(1.45, 0.2, z)], [0.07, 0.07], 7, Color("5c4320"))
	Rakit.tabung(st, [Vector3(0, 0.1, 1.55), Vector3(0, 1.0, 1.55)], [0.07, 0.06], 8, Color("5c4320"))
	_pasang(rakit, st, BahanAlam.kayu())
	var g := Rakit.baru()
	lorong._prisma(g, Transform3D(Basis(), Vector3(0, 0.95, 1.55)), 0.17, 0.62)
	_pasang(rakit, g, BahanGua.kristal(BahanGua.SIAN))
	tambat_rakit(false)

func tambat_rakit(seberang: bool) -> void:
	var sj := float(s["danau_b"]) - 5.8 if seberang else float(s["danau_a"]) + 5.8
	var m := lorong.maju(sj)
	rakit.position = lorong.titik(sj, 0.0, -MUKA_AIR + 0.12)
	rakit.rotation = Vector3(0, atan2(-m.x, -m.z), 0)

func _satu_teratai(p: Vector3) -> Dictionary:
	var n := Node3D.new()
	n.position = p
	add_child(n)
	var kuncup := Node3D.new()
	n.add_child(kuncup)
	var bunga := Node3D.new()
	n.add_child(bunga)
	var st := Rakit.baru()
	Rakit.putar(st, Transform3D.IDENTITY, [Vector2(2.1, 0.02), Vector2(1.95, 0.08), Vector2(0.0, 0.12)], 22, Color("58c987"))
	_pasang(n, st, Rakit.bahan_warna(0.8))
	for buka in 2:
		var g := Rakit.baru()
		for lapis in 2:
			var banyak := 9 - lapis * 2
			for i in banyak:
				var arah := TAU * (float(i) + 0.5 * float(lapis)) / float(banyak)
				var condong := (1.05 - 0.45 * float(lapis)) if buka == 1 else 0.22 - 0.1 * float(lapis)
				var b := Basis(Vector3.UP, arah) * Basis(Vector3.RIGHT, condong)
				Rakit.putar(g, Transform3D(b * Basis.from_scale(Vector3(1.0, 1.0, 0.4)), b * Vector3(0, 0, 0.12) + Vector3.UP * 0.08), [Vector2(0.05, 0.0), Vector2(0.27, 0.42), Vector2(0.24, 0.8), Vector2(0.0, 1.25)], 7, Color.WHITE)
		_pasang(bunga if buka == 1 else kuncup, g, BahanGua.kristal(MERAH_JAMBU if buka == 1 else Color("c07fb0")))
	var cahaya := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2.ONE * 4.6
	cahaya.mesh = q
	cahaya.material_override = _bahan_halo(MERAH_JAMBU)
	cahaya.position.y = 1.2
	cahaya.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	bunga.add_child(cahaya)
	bunga.visible = false
	return {"pos": p, "kuncup": kuncup, "bunga": bunga, "nyala": false}

func _bahan_halo(warna: Color) -> StandardMaterial3D:
	var m := _bahan_nyala(Color(warna, 0.5))
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.disable_fog = true
	var g := Gradient.new()
	g.set_color(0, Color.WHITE)
	g.set_color(1, Color(1, 1, 1, 0))
	var t := GradientTexture2D.new()
	t.gradient = g
	t.width = 64
	t.height = 64
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	m.albedo_texture = t
	return m

func nyalakan_teratai(i: int, ya := true) -> void:
	var d := teratai[i]
	d["nyala"] = ya
	(d["kuncup"] as Node3D).visible = not ya
	(d["bunga"] as Node3D).visible = ya

func _hutan_cahaya() -> void:
	var a := float(s["hutan"])
	var sumber := lorong.titik(a - 3.0, -6.5, TINGGI_SINAR)
	titik_sinar = [sumber]
	for c: Vector2 in CERMIN:
		titik_sinar.append(lorong.titik(a + c.x, c.y, TINGGI_SINAR))
	var sg := float(s["gerbang1"]) - 0.9
	titik_sinar.append(lorong.titik(sg, 0.0, 4.75))
	var dasar := Rakit.baru()
	Rakit.putar(dasar, Transform3D(Basis(), sumber + Vector3.DOWN * TINGGI_SINAR), [Vector2(0.85, -0.2), Vector2(0.72, 0.35), Vector2(0.5, 0.5), Vector2(0.42, 1.3), Vector2(0.0, 1.32)], 10, Color(1.4, 1.35, 1.25))
	for i in CERMIN.size():
		Rakit.putar(dasar, Transform3D(Basis(), titik_sinar[i + 1] + Vector3.DOWN * TINGGI_SINAR), [Vector2(1.0, -0.2), Vector2(0.95, 0.12), Vector2(0.6, 0.2), Vector2(0.5, 0.95), Vector2(0.62, 1.05), Vector2(0.0, 1.06)], 10, Color(1.4, 1.35, 1.25))
		_tabung_padat(titik_sinar[i + 1] + Vector3.DOWN * TINGGI_SINAR, 0.68, 2.6)
	lorong.pasang_batu(dasar)
	_tabung_padat(sumber + Vector3.DOWN * TINGGI_SINAR, 0.75, 2.4)
	var gs := Rakit.baru()
	lorong._prisma(gs, Transform3D(Basis(), sumber + Vector3.DOWN * 0.45), 0.34, 1.3)
	_pasang(self, gs, BahanGua.kristal(EMAS))
	for i in CERMIN.size():
		var n := Node3D.new()
		var p := titik_sinar[i + 1]
		n.position = p
		add_child(n)
		var ke := titik_sinar[i + 2] - p
		var g := Rakit.baru()
		for x in 6:
			lorong._prisma(g, Transform3D(Basis(Vector3.BACK, TAU * float(x) / 6.0), Vector3.ZERO), 0.2 if x % 2 == 0 else 0.15, 0.92 if x % 2 == 0 else 0.66)
		_pasang(n, g, BahanGua.kristal(BahanGua.SIAN))
		var panah := Rakit.baru()
		var y := 0.24 - TINGGI_SINAR
		Rakit.kotak(panah, Transform3D(Basis(), Vector3(0, y, -1.35)), Vector3(0.2, 0.05, 0.8), Color.WHITE)
		Rakit.segi3(panah, Vector3(-0.38, y + 0.025, -1.7), Vector3(0.38, y + 0.025, -1.7), Vector3(0, y + 0.025, -2.35), Vector3.UP, Color.WHITE)
		_pasang(n, panah, _bahan_nyala(EMAS))
		cermin.append({"rupa": n, "pos": p, "arah": atan2(-ke.x, -ke.z), "putar": PUTAR_AWAL[i], "sudut": 0.0})
	for i in 4:
		var mi := MeshInstance3D.new()
		var c := CylinderMesh.new()
		c.top_radius = 0.075
		c.bottom_radius = 0.075
		c.height = 1.0
		c.radial_segments = 8
		c.rings = 1
		mi.mesh = c
		var m := _bahan_nyala(Color(1.0, 0.9, 0.55, 0.85))
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		mi.material_override = m
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
		sinar.append(mi)
	penerima = MeshInstance3D.new()
	var ps := Rakit.baru()
	var bt := _alas(sg)
	Rakit.putar(ps, Transform3D(bt * Basis(Vector3.RIGHT, PI * 0.5), titik_sinar[4]), [Vector2(0.0, 0.16), Vector2(0.5, 0.1), Vector2(0.62, 0.0)], 6, Color.WHITE)
	penerima.mesh = Rakit.selesai(ps)
	penerima.material_override = _bahan_nyala(Color("5c5648"))
	penerima.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(penerima)

func arahkan_sinar() -> bool:
	var sampai := 0
	for i in 4:
		var mi := sinar[i]
		mi.visible = i <= sampai
		if i > sampai:
			continue
		var dari := titik_sinar[i]
		var ke := titik_sinar[i + 1]
		var tepat := i == 0 or int(cermin[i - 1]["putar"]) == 0
		if not tepat:
			var d := ke - dari
			d.y = 0.0
			ke = dari + d.normalized().rotated(Vector3.UP, PI * 0.5 * float(cermin[i - 1]["putar"])) * 7.0
		else:
			sampai = i + 1
		var v := ke - dari
		mi.transform = Transform3D(Basis(Quaternion(Vector3.UP, v.normalized())) * Basis.from_scale(Vector3(1, v.length(), 1)), (dari + ke) * 0.5)
	var tuntas := sampai >= 4
	(penerima.material_override as StandardMaterial3D).albedo_color = EMAS if tuntas else Color("5c5648")
	return tuntas

func letak_kota(d: Vector2, naik := 0.0) -> Vector3:
	return lorong.titik(float(s["kota"]) + d.x, d.y, naik)

func _kota() -> void:
	var a := float(s["kota"])
	for potong in 2:
		var st := Rakit.baru()
		for i in range(potong * 5, potong * 5 + 5):
			var d: Array = TEMBOK[i]
			var b := _alas(a + float(d[0]))
			if not d[3]:
				b = b * Basis(Vector3.UP, PI * 0.5)
			_tembok(st, Transform3D(b, letak_kota(Vector2(d[0], d[1]))), d[2], d[4])
		for i in range(potong * 4, potong * 4 + 4):
			var p := letak_kota(TIANG_KOTA[i])
			var h := 5.4 if i < 2 or i > 5 else rng.randf_range(2.2, 4.4)
			_tiang_kota(st, p, h)
		lorong.pasang_batu(st, true)
	var lengkung := Rakit.baru()
	for u: float in [3.0, 49.0]:
		var b := _alas(a + u)
		var tengah := letak_kota(Vector2(u, 0), 5.2)
		for i in 9:
			var sudut := PI * float(i) / 8.0
			var arah := b.x * cos(sudut) * 4.6 + Vector3.UP * sin(sudut) * 2.3
			Rakit.kotak_halus(lengkung, Transform3D(b * Basis(Vector3.BACK, sudut + PI * 0.5), tengah + arah), Vector3(1.75, 0.75, 1.0), Color(1.45, 1.35, 1.15), 0.08, 1)
	lorong.pasang_batu(lengkung, true)
	var warna := [Color("ffd66b"), Color("ff9d6b"), Color("8fe9ff")]
	for i in PENINGGALAN.size():
		var p := letak_kota(PENINGGALAN[i])
		var st := Rakit.baru()
		Rakit.putar(st, Transform3D(Basis(), p), [Vector2(0.75, -0.2), Vector2(0.62, 0.3), Vector2(0.5, 0.36), Vector2(0.0, 0.37)], 8, Color(1.6, 1.5, 1.3))
		lorong.pasang_batu(st, true)
		var n := Node3D.new()
		n.position = p + Vector3.UP * 1.1
		add_child(n)
		_satu_peninggalan(n, i, warna[i])
		var halo := MeshInstance3D.new()
		var q := QuadMesh.new()
		q.size = Vector2.ONE * 3.4
		halo.mesh = q
		halo.material_override = _bahan_halo(warna[i])
		halo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		n.add_child(halo)
		peninggalan.append({"rupa": n, "pos": p, "ambil": false})
	for i in JALUR_PENJAGA.size():
		var d: Array = JALUR_PENJAGA[i]
		penjaga.append(_satu_penjaga(letak_kota(d[0]), letak_kota(d[1])))

func _satu_peninggalan(n: Node3D, i: int, warna: Color) -> void:
	var st := Rakit.baru()
	if i == 0:
		Rakit.putar(st, Transform3D(Basis(Vector3.RIGHT, PI * 0.5), Vector3.ZERO), [Vector2(0.0, -0.07), Vector2(0.42, -0.07), Vector2(0.46, 0.0), Vector2(0.42, 0.07), Vector2(0.2, 0.07), Vector2(0.18, 0.12), Vector2(0.0, 0.12)], 20, warna)
	elif i == 1:
		Rakit.putar(st, Transform3D.IDENTITY, [Vector2(0.0, -0.45), Vector2(0.2, -0.44), Vector2(0.38, -0.12), Vector2(0.33, 0.14), Vector2(0.13, 0.28), Vector2(0.13, 0.4), Vector2(0.21, 0.48), Vector2(0.0, 0.46)], 18, warna)
	else:
		Rakit.kotak_halus(st, Transform3D.IDENTITY, Vector3(0.66, 0.86, 0.12), warna, 0.05, 2)
		for b in 4:
			for x in 3:
				Rakit.kotak(st, Transform3D(Basis(), Vector3(-0.19 + 0.19 * float(x), 0.27 - 0.18 * float(b), 0.062)), Vector3(0.05 + 0.06 * float((b + x) % 3), 0.07, 0.03), warna.darkened(0.55))
	var m := Rakit.bahan_warna(0.4).duplicate() as StandardMaterial3D
	m.emission_enabled = true
	m.emission = warna
	m.emission_energy_multiplier = 0.4
	_pasang(n, st, m)

func _tembok(st: SurfaceTool, t: Transform3D, panjang: float, tinggi: float) -> void:
	var kolom := int(panjang / 1.25)
	var lebar := panjang / float(kolom)
	for x in kolom:
		var h := tinggi * (rng.randf_range(0.72, 1.0) if x > 0 and x < kolom - 1 else rng.randf_range(0.68, 0.85))
		var baris := maxi(int(h / 0.78), 2)
		for y in baris:
			var geser := rng.randf_range(-0.04, 0.04)
			var terang := rng.randf_range(0.95, 1.35)
			Rakit.kotak_halus(st, t * Transform3D(Basis(Vector3.UP, rng.randf_range(-0.03, 0.03)), Vector3(-panjang * 0.5 + lebar * (float(x) + 0.5), h / float(baris) * (float(y) + 0.5), geser)), Vector3(lebar * 0.97, h / float(baris) * 0.97, 0.85), Color(terang, terang * 0.94, terang * 0.84), 0.07, 1)
	_kotak_padat(t * Transform3D(Basis(), Vector3(0, tinggi * 0.5, 0)), Vector3(panjang, tinggi, 0.9))

func _tiang_kota(st: SurfaceTool, p: Vector3, h: float) -> void:
	Rakit.kotak_halus(st, Transform3D(Basis(), p + Vector3.UP * 0.2), Vector3(1.7, 0.6, 1.7), Color(1.4, 1.3, 1.1), 0.1, 1)
	Rakit.putar(st, Transform3D(Basis(), p), [Vector2(0.62, 0.4), Vector2(0.54, 0.7), Vector2(0.48, h * 0.55), Vector2(0.52, h - 0.3), Vector2(0.72, h - 0.1), Vector2(0.72, h), Vector2(0.0, h + 0.02)], 12, Color(1.4, 1.32, 1.15))
	_tabung_padat(p, 0.7, h)

func _satu_penjaga(a: Vector3, b: Vector3) -> Dictionary:
	var n := Node3D.new()
	add_child(n)
	var st := Rakit.baru()
	Rakit.putar(st, Transform3D(Basis.from_scale(Vector3(1.0, 1.0, 1.25)), Vector3(0, 0.62, 0)), [Vector2(0.0, -0.14), Vector2(0.82, -0.08), Vector2(1.02, 0.06), Vector2(0.94, 0.3), Vector2(0.68, 0.62), Vector2(0.34, 0.82), Vector2(0.0, 0.88)], 14, Color("6f7f86"))
	Rakit.gumpal(st, Vector3(0, 0.82, -1.5), Vector3(0.36, 0.32, 0.48), Color("8fa3a3"), rng, 6, 10)
	Rakit.tabung(st, [Vector3(0, 0.68, -0.95), Vector3(0, 0.78, -1.35)], [0.3, 0.24], 9, Color("8fa3a3"))
	Rakit.tabung(st, [Vector3(0, 0.6, 1.15), Vector3(0, 0.45, 1.75)], [0.17, 0.03], 7, Color("8fa3a3"))
	_pasang(n, st, BahanAlam.batu(0.9, false, 0.0))
	var g := Rakit.baru()
	for i in 7:
		var sudut := TAU * float(i) / 6.0
		var geser := Vector3(cos(sudut) * 0.5, 1.16, sin(sudut) * 0.66) if i < 6 else Vector3(0, 1.36, 0)
		lorong._prisma(g, Transform3D(Basis(Vector3(sin(sudut), 0, -cos(sudut)), -0.4 if i < 6 else 0.0), geser), 0.13 if i < 6 else 0.18, 0.55 if i < 6 else 0.85)
	for sisi: float in [-1.0, 1.0]:
		Rakit.gumpal(g, Vector3(sisi * 0.25, 0.92, -1.8), Vector3(0.08, 0.09, 0.07), Color.WHITE, rng, 4, 6)
	_pasang(n, g, BahanGua.kristal(BahanGua.HIJAU))
	var kaki: Array[Node3D] = []
	for i in 4:
		var k := Node3D.new()
		k.position = Vector3(0.72 if i % 2 == 0 else -0.72, 0.62, -0.72 if i < 2 else 0.78)
		n.add_child(k)
		var ks := Rakit.baru()
		Rakit.tabung(ks, [Vector3.ZERO, Vector3(0, -0.34, 0), Vector3(0, -0.6, -0.06)], [0.25, 0.21, 0.26], 9, Color("8fa3a3"))
		_pasang(k, ks, BahanAlam.batu(0.9, false, 0.0))
		kaki.append(k)
	var pandang := MeshInstance3D.new()
	var ps := SurfaceTool.new()
	ps.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 12:
		var s0 := lerpf(-BabPerut.SUDUT_PANDANG, BabPerut.SUDUT_PANDANG, float(i) / 12.0)
		var s1 := lerpf(-BabPerut.SUDUT_PANDANG, BabPerut.SUDUT_PANDANG, float(i + 1) / 12.0)
		for v: Array in [[Vector3(0, 0, -1.2), 0.75], [Vector3(sin(s0), 0, -cos(s0)) * BabPerut.JAUH_PANDANG, 0.12], [Vector3(sin(s1), 0, -cos(s1)) * BabPerut.JAUH_PANDANG, 0.12]]:
			ps.set_color(Color(1, 1, 1, v[1]))
			ps.add_vertex(v[0])
	pandang.mesh = ps.commit()
	var m := _bahan_nyala(Color(0.55, 1.0, 0.7, 0.55))
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.vertex_color_use_as_albedo = true
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.no_depth_test = false
	pandang.material_override = m
	pandang.position.y = 0.3
	pandang.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	n.add_child(pandang)
	var seru := Label3D.new()
	seru.text = "!"
	seru.font_size = 160
	seru.pixel_size = 0.007
	seru.outline_size = 30
	seru.modulate = Color("ffd23f")
	seru.outline_modulate = Color("23170d")
	seru.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	seru.position.y = 2.7
	seru.visible = false
	n.add_child(seru)
	n.position = a
	return {"rupa": n, "a": a, "b": b, "kaki": kaki, "pandang": m, "seru": seru, "lalu": a, "kini": a, "hadap": 0.0, "hadap_lalu": 0.0, "ke_b": true, "jeda": 0.0, "langkah": 0.0, "curiga": 0.0}

func _jembatan() -> void:
	var a := float(s["jembatan_a"])
	for i in RUAS_JEMBATAN.size():
		var r: Vector2 = RUAS_JEMBATAN[i]
		var tengah := a + (r.x + r.y) * 0.5
		var pj := r.y - r.x
		var b := _alas(tengah)
		var p := lorong.titik(tengah)
		var st := Rakit.baru()
		var keping := int(pj / 1.0)
		for z in keping:
			var terang := rng.randf_range(1.15, 1.5)
			Rakit.kotak_halus(st, Transform3D(b, p + b.z * (-pj * 0.5 + pj / float(keping) * (float(z) + 0.5)) + Vector3.DOWN * 0.3), Vector3(LEBAR_JEMBATAN, 0.6, pj / float(keping) * 0.98), Color(terang, terang * 0.94, terang * 0.84), 0.06, 1)
		for z: float in [-0.5, 0.5]:
			for sisi: float in [-1.0, 1.0]:
				Rakit.kotak_halus(st, Transform3D(b, p + b.z * z * (pj - 0.7) + b.x * sisi * (LEBAR_JEMBATAN * 0.5 - 0.1) + Vector3.UP * 0.2), Vector3(0.34, 0.75, 0.34), Color(1.6, 1.5, 1.3), 0.05, 1)
		Rakit.putar(st, Transform3D(b, p + Vector3.DOWN * DALAM_JURANG), [Vector2(2.1, 0.0), Vector2(1.2, 2.5), Vector2(1.0, DALAM_JURANG - 3.5), Vector2(1.75, DALAM_JURANG - 0.6)], 9, Color(1.2, 1.15, 1.05))
		lorong.pasang_batu(st, true)
		_kotak_padat(Transform3D(b, p + Vector3.DOWN * 0.3), Vector3(LEBAR_JEMBATAN, 0.6, pj))
	s["jembatan_cek"] = a + 19.6
	for d: Vector2 in BANDUL:
		var sj := a + d.x
		var n := Node3D.new()
		n.transform = Transform3D(_alas(sj), lorong.titik(sj, 0.0, TINGGI_BANDUL + 0.95))
		add_child(n)
		var st := Rakit.baru()
		Rakit.tabung(st, [Vector3(0, 9.0, 0), Vector3(0, -TINGGI_BANDUL + 0.8, 0)], [0.06, 0.06], 6, Color("6d5a42"))
		_pasang(n, st, Rakit.bahan_warna(0.9))
		var g := Rakit.baru()
		Rakit.putar(g, Transform3D(Basis(), Vector3(0, -TINGGI_BANDUL, 0)), [Vector2(0.0, -1.0), Vector2(0.68, 0.1), Vector2(0.5, 0.55), Vector2(0.0, 1.0)], 6, Color.WHITE)
		_pasang(n, g, BahanGua.kristal(Color("ff7f6b")))
		var halo := MeshInstance3D.new()
		var q := QuadMesh.new()
		q.size = Vector2.ONE * 4.2
		halo.mesh = q
		halo.material_override = _bahan_halo(Color("ff7f6b"))
		halo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		halo.position.y = -TINGGI_BANDUL
		n.add_child(halo)
		bandul.append({"rupa": n, "s": sj, "fase": d.y, "x": 0.0})

func ayun_bandul(t: float) -> void:
	for d in bandul:
		var sudut := sin(t * 1.55 + float(d["fase"])) * 0.5
		(d["rupa"] as Node3D).basis = _alas(float(d["s"])) * Basis(Vector3.BACK, sudut)
		d["x"] = sin(sudut) * TINGGI_BANDUL

func _gerbang_jantung() -> void:
	var sg := float(s["gerbang3"]) - 0.95
	var b := _alas(sg)
	var tengah := lorong.titik(sg, 0.0, 2.2)
	var st := Rakit.baru()
	for i in 22:
		var sudut := TAU * float(i) / 22.0
		var arah := b.x * cos(sudut) + Vector3.UP * sin(sudut)
		if tengah.y + arah.y * 3.5 < lorong.titik(sg).y + 0.1:
			continue
		Rakit.kotak_halus(st, Transform3D(b * Basis(Vector3.BACK, sudut), tengah + arah * 3.5), Vector3(0.8, 0.88, 0.5), Color(1.7, 1.55, 1.25), 0.08, 1)
	lorong.pasang_batu(st, true)
	var g := Rakit.baru()
	for i in 44:
		var s0 := TAU * float(i) / 44.0
		var s1 := TAU * float(i + 1) / 44.0
		var a0 := b.x * cos(s0) + Vector3.UP * sin(s0)
		var a1 := b.x * cos(s1) + Vector3.UP * sin(s1)
		if (tengah + a0 * 3.0).y < lorong.titik(sg).y + 0.1 or (tengah + a1 * 3.0).y < lorong.titik(sg).y + 0.1:
			continue
		var d := b.z * 0.3
		Rakit.segi4(g, tengah + a0 * 2.92 + d, tengah + a1 * 2.92 + d, tengah + a1 * 3.08 + d, tengah + a0 * 3.08 + d, b.z, Color.WHITE)
	cincin_gerbang = _pasang(self, g, _bahan_nyala(Color("7a6a48")))
	for i in 3:
		var sudut := PI * (0.25 + 0.25 * float(i))
		var p := tengah + (b.x * -cos(sudut) + Vector3.UP * sin(sudut)) * 3.5 + b.z * 0.34
		var ps := Rakit.baru()
		Rakit.putar(ps, Transform3D(b * Basis(Vector3.RIGHT, PI * 0.5), p), [Vector2(0.0, 0.1), Vector2(0.24, 0.08), Vector2(0.32, 0.0)], 14, Color.WHITE)
		soket.append(_pasang(self, ps, _bahan_nyala(Color("3a342a"))))
	s["soket"] = tengah

func nyalakan_gerbang(ya: bool) -> void:
	var warna := [Color("ffd66b"), Color("ff9d6b"), Color("8fe9ff")]
	for i in 3:
		(soket[i].material_override as StandardMaterial3D).albedo_color = warna[i] if ya else Color("3a342a")
	(cincin_gerbang.material_override as StandardMaterial3D).albedo_color = Color("fff0b8") if ya else Color("7a6a48")
