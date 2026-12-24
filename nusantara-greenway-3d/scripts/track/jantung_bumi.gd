class_name JantungBumi
extends RuangGua

const PUSAT := Vector3(1400, 600, 0)
const KENDALI := [
	[Vector3(0, 0, 8), 7.0, 8.0],
	[Vector3(0, 0, -6), 9.0, 10.0],
	[Vector3(0, 0, -20), 15.0, 15.0],
	[Vector3(0, 0, -38), 17.0, 18.0],
	[Vector3(0, 0, -54), 14.0, 15.0],
	[Vector3(0, 0, -64), 8.0, 10.0],
	[Vector3(-2, 0, -76), 14.0, 18.0],
	[Vector3(-4, 0, -94), 20.0, 25.0],
	[Vector3(-4, 0, -114), 20.0, 25.0],
	[Vector3(-2, 0, -132), 14.0, 18.0],
	[Vector3(0, 0, -143), 8.0, 11.0],
	[Vector3(0, 0, -156), 17.0, 19.0],
	[Vector3(0, 0, -174), 21.0, 23.0],
	[Vector3(0, 0, -192), 17.0, 19.0],
	[Vector3(0, 0, -203), 8.0, 11.0],
	[Vector3(0, 0, -217), 22.0, 26.0],
	[Vector3(0, 0, -241), 28.0, 36.0],
	[Vector3(0, 0, -265), 21.0, 26.0],
	[Vector3(0, 0, -278), 9.0, 15.0],
	[Vector3(1, 0.4, -290), 6.0, 7.5],
	[Vector3(6, 1.0, -305), 11.0, 13.0],
	[Vector3(13, 1.6, -321), 10.0, 12.0],
	[Vector3(16, 3.6, -336), 5.6, 7.4],
	[Vector3(13, 6.8, -353), 6.2, 7.8],
	[Vector3(6, 9.8, -370), 6.2, 7.8],
	[Vector3(0, 11.2, -385), 11.0, 13.0],
	[Vector3(-4, 11.8, -401), 11.0, 13.0],
	[Vector3(-4, 13.6, -417), 6.0, 8.0],
	[Vector3(-2, 16.4, -434), 7.0, 9.0],
	[Vector3(0, 17.4, -448), 8.0, 10.0],
]
const EMAS := Color("ffcf5c")
const JINGGA := Color("ff9a5c")
const BARA := Color("ff4a1c")
const MERAH := Color("ff6f61")
const LELEH := Color("ffb35a")
const DALAM_INTI := 13.0
const DALAM_RUNTUH := 12.0
const PANJANG_JEMBATAN := 14.0
const LETAK_LAMBANG := [Vector2(12.0, 8.5), Vector2(25.0, -11.0), Vector2(33.0, 10.5), Vector2(17.0, -8.0)]
const LETAK_ALTAR := [Vector2(42.0, -7.2), Vector2(44.0, -2.6), Vector2(44.0, 2.6), Vector2(42.0, 7.2)]
const WARNA_LAMBANG := [Color("ff8a6b"), Color("ffd66b"), Color("8fd8ff"), Color("8ff0b8")]
const PULAU_INTI := [Vector3(10.7, -4.5, 2.9), Vector3(24.3, 4.5, 2.9), Vector3(44.4, 0.0, 2.6)]
const LUAS_INTI := 49.2
const LETAK_KRISTAL := [Vector2(8.0, -13.0), Vector2(8.0, 13.0), Vector2(20.0, -18.0), Vector2(20.0, 18.0), Vector2(32.0, -19.0), Vector2(32.0, 19.0), Vector2(44.0, -14.0), Vector2(44.0, 14.0)]
const JARI_ALAS := 7.4
const TINGGI_ALAS := 0.75
const BESAR_ARCA := 1.3

var lambang: Array[Dictionary] = []
var altar: Array[Dictionary] = []
var segel: Array[Dictionary] = []
var penjaga: Dictionary = {}
var gelombang: Array[Dictionary] = []
var inti: Node3D
var cincin: Array[Node3D] = []
var kristal_inti: Array[Dictionary] = []
var relief: Array[Dictionary] = []
var lampu_inti: OmniLight3D
var ambruk: Node3D
var gumpalan: Array[MeshInstance3D] = []
var kepul: CPUParticles3D
var bahan_redup: ShaderMaterial
var bahan_inti: ShaderMaterial
var halo_inti: MeshInstance3D

func bangun() -> void:
	rng.seed = 808
	lorong = LorongGua.new()
	add_child(lorong)
	lorong.rancang(KENDALI.map(func(d: Array) -> Array: return [(d[0] as Vector3) + PUSAT, d[1], d[2]]), 808)
	lorong.remang = Color(0.13, 0.1, 0.11)
	var k := lorong.s_kendali
	s = {"masuk": 8.0, "balai": k[1] + 2.0, "gerbang1": k[5], "inti_a": k[6] - 1.0, "inti_b": k[6] - 1.0 + LUAS_INTI, "gerbang2": k[10], "arena_a": k[11] - 4.0, "penjaga": k[12] + 6.0, "gerbang3": k[14], "ruang_inti": k[14] + 6.0, "alas": k[16], "gerbang4": k[18], "lari_a": k[18] + 3.0, "runtuh1": (k[20] + k[21]) * 0.5 - PANJANG_JEMBATAN * 0.5, "tanjak_a": k[21] + 6.0, "tanjak_b": k[24] + 4.0, "runtuh2": (k[25] + k[26]) * 0.5 - PANJANG_JEMBATAN * 0.5, "akhir": k[28] + 1.0}
	lorong.gali(float(s["inti_a"]), float(s["inti_b"]), DALAM_INTI)
	for n in ["runtuh1", "runtuh2"]:
		lorong.gali(float(s[n]), float(s[n]) + PANJANG_JEMBATAN - 0.9, DALAM_RUNTUH)
	_cahaya_kristal()
	await _napas()
	lorong.bangun_dinding(false)
	await _napas()
	for r: Array in [[4.0, float(s["gerbang1"]) - 5.0, 3.2], [float(s["arena_a"]), float(s["gerbang3"]) - 5.0, 3.4], [float(s["ruang_inti"]), float(s["gerbang4"]) - 6.0, 4.0], [float(s["lari_a"]) + 2.0, float(s["runtuh1"]) - 2.0, 2.4], [float(s["tanjak_a"]), float(s["tanjak_b"]), 2.4]]:
		lorong.tumbuhkan(r[0], r[1], r[2])
		await _napas()
	lorong.tumbuhkan(float(s["inti_a"]), float(s["inti_b"]), 4.0, true, false)
	await _napas()
	_balai()
	await _napas()
	_lautan_inti()
	await _napas()
	for n in 4:
		_pintu(float(s["gerbang%d" % (n + 1)]))
		await _napas()
	_arca()
	await _napas()
	_ruang_inti()
	await _napas()
	for n in ["runtuh1", "runtuh2"]:
		s[n + "_b"] = _papan_rapuh(float(s[n]), PANJANG_JEMBATAN, DALAM_RUNTUH - 2.0)
		await _napas()
	_bongkah()
	await _napas()
	_ambruk()
	await _napas()
	_mulut()
	await _napas()
	lorong.pasang_pendar()
	await _napas()
	_cahaya_dasar()

func di(kunci: String, d: Vector2, naik := 0.0) -> Vector3:
	return lorong.titik(float(s[kunci]) + d.x, d.y, naik)

func _cahaya_kristal() -> void:
	var k := lorong.s_kendali
	var warna := [JINGGA, BahanGua.SIAN, EMAS, BahanGua.UNGU]
	_gugus(k[1], 1.0, 1.8, JINGGA, 16.0, 1.0)
	_gugus(k[1] - 5.0, -1.0, 1.4, EMAS, 14.0, 0.9)
	for i in 8:
		var sj := lerpf(float(s["balai"]) + 4.0, float(s["gerbang1"]) - 6.0, float(i) / 7.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 2.3 + 0.5 * float(i % 3), warna[i % 4], 22.0, 1.0, float(i % 3) * 1.3)
	for d: Vector2 in LETAK_ALTAR:
		lorong.tambah_lampu(di("balai", d + Vector2(-2.0, 0.0), 4.0), Color("ffe2b0"), 11.0, 0.8)
	for i in 7:
		var sj := lerpf(float(s["inti_a"]) + 1.0, float(s["inti_b"]) - 1.0, float(i) / 6.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 3.0, warna[(i + 1) % 4], 26.0, 1.0, 1.5 + float(i % 3))
		lorong.tambah_lampu(lorong.titik(sj, 0.0, -DALAM_INTI + 3.0), LELEH, 25.0, 1.15)
	for i in 8:
		var sj := lerpf(float(s["arena_a"]) + 1.0, float(s["gerbang3"]) - 5.0, float(i) / 7.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 2.8 + 0.5 * float(i % 3), [BahanGua.SIAN, EMAS, MERAH][i % 3], 25.0, 1.0, float(i % 2) * 2.0)
	lorong.tambah_lampu(di("penjaga", Vector2(-9.0, 0.0), 8.0), Color("ffe2b0"), 20.0, 0.9)
	for i in 6:
		var sj := lerpf(float(s["ruang_inti"]) + 2.0, float(s["gerbang4"]) - 8.0, float(i) / 5.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 3.6, warna[i % 4], 32.0, 0.85, 3.5 + float(i % 3))
	lorong.tambah_lampu(di("alas", Vector2.ZERO, 9.0), EMAS, 34.0, 0.9)
	for i in 13:
		var sj := lerpf(float(s["lari_a"]) + 3.0, float(s["akhir"]) - 8.0, float(i) / 12.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 1.7 + 0.3 * float(i % 3), [JINGGA, MERAH, EMAS][i % 3], 16.0, 1.0, 0.6 * float(i % 3))
	for n in ["runtuh1", "runtuh2"]:
		for f: float in [0.2, 0.8]:
			lorong.tambah_lampu(lorong.titik(float(s[n]) + PANJANG_JEMBATAN * f, 0.0, -DALAM_RUNTUH + 3.0), LELEH, 18.0, 1.1)
	for i in 3:
		lorong.tambah_lampu(lorong.titik(lorong.total - 2.0 - 5.0 * float(i), 0.0, 4.5), Color("e8f7ff"), 15.0, 1.3)

func _balai() -> void:
	var st := Rakit.baru()
	for d: Array in [[8.0, -10.0, 4.8], [8.0, 10.0, 4.2], [22.0, 13.0, 5.6], [30.0, -13.5, 5.2], [38.0, 13.0, 4.4], [38.0, -12.5, 5.0]]:
		_tiang(st, di("balai", Vector2(d[0], d[1])), d[2])
	lorong.pasang_batu(st, true)
	for i in 4:
		var p := di("balai", LETAK_LAMBANG[i])
		var dasar := Rakit.baru()
		Rakit.putar(dasar, Transform3D(Basis(), p), [Vector2(0.95, -0.2), Vector2(0.8, 0.12), Vector2(0.62, 0.2), Vector2(0.0, 0.21)], 10, Color(1.3, 1.22, 1.05))
		lorong.pasang_batu(dasar, true)
		var n := Node3D.new()
		n.position = p + Vector3.UP * 1.2
		add_child(n)
		_satu_lambang(n, i)
		_halo(n, WARNA_LAMBANG[i], 3.2)
		lambang.append({"rupa": n, "pos": p, "asal": p + Vector3.UP * 1.2, "altar": -1})
	for i in 4:
		var d: Vector2 = LETAK_ALTAR[i]
		var p := di("balai", d)
		var b := _alas(float(s["balai"]) + d.x)
		var al := Rakit.baru()
		Rakit.kotak_halus(al, Transform3D(b, p + Vector3.UP * 0.15), Vector3(2.0, 0.5, 1.7), Color(1.25, 1.15, 1.0), 0.08, 1)
		Rakit.kotak_halus(al, Transform3D(b, p + Vector3.UP * 0.75), Vector3(1.4, 0.9, 1.1), Color(1.1, 1.02, 0.88), 0.07, 1)
		Rakit.kotak_halus(al, Transform3D(b, p + Vector3.UP * 1.24), Vector3(1.75, 0.18, 1.45), Color(1.35, 1.25, 1.08), 0.05, 1)
		lorong.pasang_batu(al, true)
		_kotak_padat(Transform3D(b, p + Vector3.UP * 0.7), Vector3(1.9, 1.4, 1.6))
		var angka := Label3D.new()
		angka.text = str(i + 1)
		angka.font_size = 120
		angka.pixel_size = 0.006
		angka.outline_size = 26
		angka.modulate = Color("fff0c4")
		angka.outline_modulate = Color("2a1a10")
		angka.transform = Transform3D(b, p + b.z * 0.6 + Vector3.UP * 0.74)
		add_child(angka)
		var piring := Rakit.baru()
		Rakit.putar(piring, Transform3D(Basis(), p + Vector3.UP * 1.335), [Vector2(0.62, 0.0), Vector2(0.5, 0.025), Vector2(0.0, 0.03)], 20, Color.WHITE)
		altar.append({"pos": p, "atas": p + Vector3.UP * 1.95, "isi": -1, "piring": _pasang(self, piring, _bahan_nyala(Color("4a3c30")))})

func _tiang(st: SurfaceTool, p: Vector3, h: float) -> void:
	Rakit.kotak_halus(st, Transform3D(Basis(), p + Vector3.UP * 0.2), Vector3(1.8, 0.6, 1.8), Color(1.2, 1.1, 0.95), 0.1, 1)
	Rakit.putar(st, Transform3D(Basis(), p), [Vector2(0.66, 0.4), Vector2(0.56, 0.8), Vector2(0.5, h * 0.55), Vector2(0.55, h - 0.4), Vector2(0.8, h - 0.1), Vector2(0.8, h), Vector2(0.0, h + 0.02)], 12, Color(1.2, 1.12, 0.98))
	_tabung_padat(p, 0.75, h)

func _satu_lambang(n: Node3D, i: int) -> void:
	var st := Rakit.baru()
	var w: Color = WARNA_LAMBANG[i]
	if i == 0:
		var b := Basis(Vector3.RIGHT, PI * 0.5)
		Rakit.putar(st, Transform3D(b, Vector3.ZERO), [Vector2(0.3, -0.13), Vector2(0.5, -0.17), Vector2(0.58, -0.09), Vector2(0.58, 0.09), Vector2(0.5, 0.17), Vector2(0.3, 0.13)], 22, Color("3a3236"))
		Rakit.putar(st, Transform3D(b, Vector3.ZERO), [Vector2(0.0, -0.14), Vector2(0.12, -0.14), Vector2(0.31, -0.08), Vector2(0.31, 0.08), Vector2(0.12, 0.14), Vector2(0.0, 0.14)], 18, w)
	elif i == 1:
		Rakit.putar(st, Transform3D(Basis(), Vector3(0, -0.5, 0)), [Vector2(0.56, 0.0), Vector2(0.56, 0.12), Vector2(0.46, 0.16), Vector2(0.47, 0.34), Vector2(0.4, 0.58), Vector2(0.24, 0.74), Vector2(0.12, 0.78), Vector2(0.12, 0.88), Vector2(0.06, 0.92), Vector2(0.0, 1.25)], 20, w)
	elif i == 2:
		Rakit.putar(st, Transform3D(Basis.from_scale(Vector3(0.42, 1.0, 1.0)), Vector3(0, -0.3, 0)), [Vector2(0.0, -0.2), Vector2(0.38, -0.14), Vector2(0.62, 0.06), Vector2(0.56, 0.08), Vector2(0.0, 0.0)], 16, Color("b5793c"))
		Rakit.tabung(st, [Vector3(0, -0.3, 0), Vector3(0, 0.72, 0)], [0.035, 0.02], 7, Color("7a4f28"))
		for sisi: float in [-1.0, 1.0]:
			Rakit.segi3(st, Vector3(0.02 * sisi, 0.68, -0.03), Vector3(0.02 * sisi, -0.14, -0.03), Vector3(0.02 * sisi, -0.14, -0.55), Vector3(sisi, 0, 0), w)
			Rakit.segi3(st, Vector3(0.02 * sisi, 0.6, 0.03), Vector3(0.02 * sisi, -0.14, 0.03), Vector3(0.02 * sisi, -0.14, 0.5), Vector3(sisi, 0, 0), w.lightened(0.35))
	else:
		for x in 5:
			var sudut := TAU * float(x) / 4.0
			lorong._prisma(st, Transform3D(Basis(Vector3(cos(sudut), 0, sin(sudut)), 0.0 if x == 4 else 0.5), Vector3(0, -0.5, 0)), 0.17 if x == 4 else 0.1, 1.1 if x == 4 else 0.7)
		_pasang(n, st, BahanGua.kristal(w))
		return
	var m := Rakit.bahan_warna(0.45, i == 2).duplicate() as StandardMaterial3D
	m.emission_enabled = true
	m.emission = w
	m.emission_energy_multiplier = 0.3
	_pasang(n, st, m)

func nyalakan_altar(i: int, ya: bool) -> void:
	((altar[i]["piring"] as MeshInstance3D).material_override as StandardMaterial3D).albedo_color = WARNA_LAMBANG[i] if ya else Color("4a3c30")

func _lautan_inti() -> void:
	var a := float(s["inti_a"])
	var pa := lorong.titik(a)
	var pb := lorong.titik(float(s["inti_b"]))
	var laut := _bidang(Vector2(70, absf(pb.z - pa.z) + 14.0), BahanGua.air(Color("ffe08a"), Color("8a1f08")))
	laut.position = Vector3(PUSAT.x - 3.0, PUSAT.y - DALAM_INTI + 1.2, (pa.z + pb.z) * 0.5)
	for n in ["runtuh1", "runtuh2"]:
		var p := lorong.titik(float(s[n]) + PANJANG_JEMBATAN * 0.5)
		var kolam := _bidang(Vector2(46, 34), BahanGua.air(Color("ffe08a"), Color("8a1f08")))
		kolam.position = p + Vector3.DOWN * (DALAM_RUNTUH - 1.0)
	_landasan_di(a + 3.9, -3.2, 3.6, 0.0, -1.5)
	_landasan_di(a + 17.5, 5.0, 4.2, 0.0)
	_landasan_di(a + 34.5, -2.0, 4.6, 0.0, 2.0, 3.6)
	for i in 3:
		var d: Vector3 = PULAU_INTI[i]
		_tiang_batu(a + d.x, d.y, d.z, DALAM_INTI)
		s["pulau%d" % (i + 1)] = a + d.x
	for i in 2:
		var d: Vector3 = PULAU_INTI[i]
		var p := lorong.titik(a + d.x, d.y, 0.03)
		var g := Rakit.baru()
		Rakit.putar(g, Transform3D(Basis(), p), [Vector2(1.35, 0.0), Vector2(1.2, 0.05), Vector2(0.0, 0.06)], 26, Color.WHITE)
		var piring := _pasang(self, g, _bahan_nyala(Color("6b5540")))
		var tegak := Rakit.baru()
		lorong._prisma(tegak, Transform3D(Basis(), p + Vector3.UP * 1.9), 0.26, 0.95)
		var kris := _pasang(self, tegak, BahanGua.kristal(Color("8d7a6a")))
		segel.append({"pos": p, "piring": piring, "kristal": kris, "nyala": false})

func nyalakan_segel(i: int, ya: bool) -> void:
	var d := segel[i]
	d["nyala"] = ya
	((d["piring"] as MeshInstance3D).material_override as StandardMaterial3D).albedo_color = EMAS if ya else Color("6b5540")
	(d["kristal"] as MeshInstance3D).material_override = BahanGua.kristal(EMAS if ya else Color("8d7a6a"))

func _arca() -> void:
	var sj := float(s["penjaga"])
	var p := lorong.titik(sj)
	var b := _alas(sj)
	var t := Transform3D(b.scaled(Vector3.ONE * BESAR_ARCA), p)
	var st := Rakit.baru()
	var w := Color(1.15, 1.08, 0.95)
	Rakit.kotak_halus(st, t * Transform3D(Basis(), Vector3(0, 0.3, 0)), Vector3(7.4, 0.9, 4.6), w, 0.14, 2)
	Rakit.kotak_halus(st, t * Transform3D(Basis(), Vector3(0, 0.95, 0)), Vector3(6.6, 0.5, 4.0), w * 1.1, 0.1, 1)
	for sisi: float in [-1.0, 1.0]:
		Rakit.kotak_halus(st, t * Transform3D(Basis(Vector3.UP, sisi * 0.34), Vector3(sisi * 1.65, 1.75, 0.75)), Vector3(1.75, 1.25, 3.0), w, 0.4, 3)
		Rakit.kotak_halus(st, t * Transform3D(Basis(), Vector3(sisi * 1.15, 1.6, 2.0)), Vector3(1.5, 0.85, 0.9), w * 1.05, 0.28, 2)
	Rakit.putar(st, t * Transform3D(Basis.from_scale(Vector3(1.0, 1.0, 0.72)), Vector3(0, 1.2, -0.35)), [Vector2(1.7, 0.0), Vector2(1.55, 0.9), Vector2(1.75, 2.0), Vector2(2.0, 2.9), Vector2(1.7, 3.5), Vector2(0.75, 3.8), Vector2(0.0, 3.82)], 16, w)
	Rakit.putar(st, t * Transform3D(Basis.from_scale(Vector3(1.0, 1.0, 0.76)), Vector3(0, 2.7, -0.35)), [Vector2(1.72, 0.0), Vector2(1.86, 0.06), Vector2(1.86, 0.26), Vector2(1.76, 0.32)], 16, Color(1.6, 1.35, 0.8))
	Rakit.gumpal(st, t * Vector3(0, 5.55, -0.1), Vector3(1.2, 1.25, 1.08) * BESAR_ARCA, w * 1.08, rng, 10, 16)
	Rakit.kotak_halus(st, t * Transform3D(Basis(), Vector3(0, 5.4, 1.0)), Vector3(0.42, 0.7, 0.42), w * 1.25, 0.16, 3)
	Rakit.kotak_halus(st, t * Transform3D(Basis(), Vector3(0, 4.88, 0.92)), Vector3(1.0, 0.24, 0.3), w * 0.55, 0.1, 2)
	for sisi: float in [-1.0, 1.0]:
		Rakit.kotak_halus(st, t * Transform3D(Basis(Vector3.BACK, sisi * 0.22), Vector3(sisi * 0.5, 6.08, 0.88)), Vector3(0.88, 0.22, 0.4), w * 1.3, 0.1, 2)
		Rakit.kotak_halus(st, t * Transform3D(Basis(), Vector3(sisi * 1.22, 5.4, -0.1)), Vector3(0.36, 1.25, 0.62), w * 1.15, 0.15, 2)
		Rakit.putar(st, t * Transform3D(Basis(Vector3.BACK, PI * 0.5), Vector3(sisi * 1.3 + 0.12, 4.75, -0.1)), [Vector2(0.0, 0.0), Vector2(0.24, 0.0), Vector2(0.24, 0.24), Vector2(0.0, 0.24)], 12, Color(1.6, 1.35, 0.8))
	for i in 4:
		var r := 1.0 - 0.2 * float(i)
		Rakit.putar(st, t * Transform3D(Basis(), Vector3(0, 6.42 + 0.42 * float(i), -0.1)), [Vector2(r * 1.05, 0.0), Vector2(r * 1.12, 0.12), Vector2(r * 1.0, 0.34), Vector2(r * 0.75, 0.42), Vector2(0.0, 0.43)], 14, Color(1.55, 1.32, 0.85))
	lorong.pasang_batu(st, true)
	_kotak_padat(Transform3D(b, p + Vector3.UP * 3.4), Vector3(7.4, 5.4, 4.8) * BESAR_ARCA)
	var mata := Rakit.baru()
	for sisi: float in [-1.0, 1.0]:
		Rakit.gumpal(mata, t * Vector3(sisi * 0.48, 5.74, 0.88), Vector3(0.3, 0.2, 0.2) * BESAR_ARCA, Color.WHITE, rng, 6, 10)
	var nyala := _pasang(self, mata, _bahan_nyala(BARA))
	var dada: Array[MeshInstance3D] = []
	for i in 3:
		var g := Rakit.baru()
		lorong._prisma(g, t * Transform3D(Basis(Vector3.RIGHT, PI * 0.5), Vector3(-0.75 + 0.75 * float(i), 3.55 - (0.22 if i == 1 else 0.0), 0.95)), 0.25, 0.35)
		dada.append(_pasang(self, g, BahanGua.kristal(Color("75665a"))))
	var lengan: Array[Node3D] = []
	for sisi: float in [-1.0, 1.0]:
		var n := Node3D.new()
		n.transform = t * Transform3D(Basis(), Vector3(sisi * 2.25, 4.45, -0.2))
		add_child(n)
		var ls := Rakit.baru()
		var wl := Color("c08a5c")
		Rakit.gumpal(ls, Vector3.ZERO, Vector3(0.85, 0.8, 0.8), wl, rng, 7, 12)
		Rakit.tabung(ls, [Vector3.ZERO, Vector3(sisi * 0.35, -1.0, 0.35), Vector3(sisi * 0.3, -1.9, 1.05), Vector3(sisi * 0.1, -2.35, 2.0)], [0.6, 0.56, 0.5, 0.42], 12, wl)
		Rakit.kotak_halus(ls, Transform3D(Basis(), Vector3(sisi * 0.05, -2.45, 2.45)), Vector3(1.05, 0.85, 1.15), wl.lightened(0.08), 0.3, 3)
		Rakit.tabung(ls, [Vector3(sisi * 0.34, -0.8, 0.28), Vector3(sisi * 0.35, -1.15, 0.45)], [0.68, 0.66], 12, Color("d9b25e"))
		var ml := Rakit.bahan_warna(0.95).duplicate() as StandardMaterial3D
		ml.emission_enabled = true
		ml.emission = Color("d2884a")
		ml.emission_energy_multiplier = 0.5
		_pasang(n, ls, ml)
		lengan.append(n)
	penjaga = {"lengan": lengan, "mata": nyala, "dada": dada, "pusat": p, "wajah": t * Vector3(0, 5.6, 0.6), "alas": t.basis}
	for i in 4:
		var mi := MeshInstance3D.new()
		var c := CylinderMesh.new()
		c.top_radius = 1.0
		c.bottom_radius = 1.0
		c.height = 0.75
		c.radial_segments = 56
		c.rings = 1
		c.cap_top = false
		c.cap_bottom = false
		mi.mesh = c
		mi.material_override = _bahan_gelombang()
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		add_child(mi)
		gelombang.append({"rupa": mi, "r": -1.0, "laju": 7.0, "lewat": false})

func _bahan_gelombang() -> ShaderMaterial:
	return BahanAlam._buat("jantung_gelombang", "shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, shadows_disabled, depth_draw_never;
void fragment() {
	float naik = clamp(1.0 - UV.y * 2.0, 0.0, 1.0);
	ALBEDO = mix(vec3(1.0, 0.86, 0.5), vec3(1.0, 0.35, 0.12), naik);
	ALPHA = pow(1.0 - naik, 1.6) * 0.95;
}
")

func dada_menyala(n: int) -> void:
	for i in 3:
		(penjaga["dada"][i] as MeshInstance3D).material_override = BahanGua.kristal(BahanGua.HIJAU if i < n else Color("75665a"))

func _ruang_inti() -> void:
	var p := di("alas", Vector2.ZERO)
	var b := _alas(float(s["alas"]))
	var st := Rakit.baru()
	Rakit.putar(st, Transform3D(Basis(), p), [Vector2(JARI_ALAS, -0.35), Vector2(JARI_ALAS - 2.6, TINGGI_ALAS - 0.12), Vector2(JARI_ALAS - 2.8, TINGGI_ALAS), Vector2(0.0, TINGGI_ALAS + 0.01)], 28, Color(1.15, 1.08, 0.95))
	Rakit.putar(st, Transform3D(Basis(), p + Vector3.UP * TINGGI_ALAS), [Vector2(1.7, -0.1), Vector2(1.6, 0.3), Vector2(1.2, 0.42), Vector2(1.05, 0.95), Vector2(1.35, 1.1), Vector2(1.35, 1.25), Vector2(0.0, 1.26)], 16, Color(1.45, 1.3, 1.0))
	lorong.pasang_batu(st, true)
	var cs := CollisionShape3D.new()
	var cembung := ConvexPolygonShape3D.new()
	var titik := PackedVector3Array()
	for i in 24:
		var a := TAU * float(i) / 24.0
		var arah := Vector3(cos(a), 0, sin(a))
		titik.append(arah * JARI_ALAS + Vector3.DOWN * 0.35)
		titik.append(arah * (JARI_ALAS - 2.7) + Vector3.UP * TINGGI_ALAS)
	cembung.points = titik
	cs.shape = cembung
	cs.position = p
	lorong.badan.add_child(cs)
	_tabung_padat(p + Vector3.UP * TINGGI_ALAS, 1.4, 5.0)
	inti = Node3D.new()
	inti.position = p + Vector3.UP * (TINGGI_ALAS + 4.0)
	add_child(inti)
	bahan_redup = BahanGua.kristal(Color("8a5a4a"))
	bahan_inti = BahanGua.kristal(Color("ffb347"))
	var g := Rakit.baru()
	for i in 14:
		var y := 1.0 - 2.0 * (float(i) + 0.5) / 14.0
		var r := sqrt(1.0 - y * y)
		var a := 2.39996 * float(i)
		var arah := Vector3(cos(a) * r, y, sin(a) * r)
		lorong._prisma(g, Transform3D(Basis(Quaternion(Vector3.UP, arah)), arah * -0.1), 0.52, 1.75 if i % 2 == 0 else 1.35)
	var badan_inti := _pasang(inti, g, bahan_redup)
	badan_inti.name = "Batu"
	halo_inti = _halo(inti, EMAS, 11.0)
	for i in 2:
		var n := Node3D.new()
		inti.add_child(n)
		var cr := Rakit.baru()
		for x in 24:
			var a := TAU * float(x) / 24.0
			var jari := 2.75 + 0.7 * float(i)
			Rakit.kotak_halus(cr, Transform3D(Basis(Vector3.UP, -a), Vector3(cos(a) * jari, 0, sin(a) * jari)), Vector3(0.16, 0.26, jari * 0.235), Color("d9a94e") if x % 4 != 0 else Color("fff0b8"), 0.04, 1)
		var m := Rakit.bahan_warna(0.35).duplicate() as StandardMaterial3D
		m.emission_enabled = true
		m.emission = Color("d9a94e")
		m.emission_energy_multiplier = 0.35
		_pasang(n, cr, m)
		cincin.append(n)
	lampu_inti = OmniLight3D.new()
	lampu_inti.light_color = Color("ffc873")
	lampu_inti.light_energy = 0.0
	lampu_inti.omni_range = 34.0
	lampu_inti.omni_attenuation = 1.1
	lampu_inti.shadow_enabled = false
	inti.add_child(lampu_inti)
	for d: Vector2 in LETAK_KRISTAL:
		var q := di("ruang_inti", d, -0.2)
		var kg := Rakit.baru()
		var tinggi := rng.randf_range(4.2, 6.4)
		for i in 5:
			var a := TAU * float(i) / 4.0 + rng.randf()
			lorong._prisma(kg, Transform3D(Basis(Vector3(cos(a), 0, sin(a)), 0.0 if i == 4 else rng.randf_range(0.3, 0.6)), q), tinggi * (0.13 if i == 4 else 0.09), tinggi * (1.0 if i == 4 else rng.randf_range(0.45, 0.7)))
		_tabung_padat(q, tinggi * 0.24, 3.0)
		var warna: Color = [BahanGua.SIAN, EMAS, BahanGua.UNGU, BahanGua.HIJAU][kristal_inti.size() / 2 % 4]
		var mi := _pasang(self, kg, bahan_redup)
		var halo := _halo(self, warna, tinggi * 2.6, q + Vector3.UP * tinggi * 0.5)
		kristal_inti.append({"rupa": mi, "halo": halo, "nyala": BahanGua.kristal(warna)})
	_relief(b)

func _relief(_b: Basis) -> void:
	var sj := float(s["gerbang4"]) - 1.35
	var b := _alas(sj)
	var p := lorong.titik(sj, 0.0, 8.4)
	var bingkai := Rakit.baru()
	for y: float in [-2.5, 2.5]:
		Rakit.kotak_halus(bingkai, Transform3D(b, p + Vector3.UP * y), Vector3(13.4, 0.5, 0.8), Color(1.5, 1.35, 1.0), 0.09, 1)
	for x: float in [-6.6, 6.6]:
		Rakit.kotak_halus(bingkai, Transform3D(b, p + b.x * x), Vector3(0.6, 5.4, 0.8), Color(1.5, 1.35, 1.0), 0.09, 1)
	Rakit.kotak_halus(bingkai, Transform3D(b, p - b.z * 0.1), Vector3(13.0, 5.0, 0.3), Color(0.75, 0.7, 0.62), 0.04, 1)
	lorong.pasang_batu(bingkai, true)
	var gambar := Rakit.baru()
	for i in 5:
		_gambar_bab(gambar, Transform3D(b, p + b.x * (-4.2 + 2.1 * float(i)) + b.z * 0.09), i)
	s["mural"] = _pasang(self, gambar, _bahan_nyala(EMAS))
	(s["mural"] as MeshInstance3D).visible = false
	for sisi: float in [-1.0, 1.0]:
		var n := Node3D.new()
		n.transform = Transform3D(b, p + b.x * sisi * 3.15 + b.z * 0.3)
		add_child(n)
		var st := Rakit.baru()
		Rakit.kotak_halus(st, Transform3D.IDENTITY, Vector3(6.25, 4.5, 0.28), Color("a08f78"), 0.06, 1)
		for i in 3:
			Rakit.kotak_halus(st, Transform3D(Basis(), Vector3(0, -1.3 + 1.3 * float(i), 0.16)), Vector3(5.2, 0.8, 0.1), Color("b8a58a"), 0.05, 1)
		_pasang(n, st, BahanAlam.batu(0.92, false, 0.0))
		relief.append({"rupa": n, "tutup": n.position, "arah": b.x * sisi})

func _gambar_bab(st: SurfaceTool, t: Transform3D, i: int) -> void:
	var w := Color.WHITE
	if i == 0:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0, 0)), Vector3(1.6, 0.35, 0.05), w)
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(-0.15, 0.35, 0)), Vector3(0.6, 0.45, 0.05), w)
		for x: float in [-0.55, 0.55]:
			Rakit.putar(st, t * Transform3D(Basis(Vector3.RIGHT, PI * 0.5), Vector3(x, -0.25, 0)), [Vector2(0.32, 0.0), Vector2(0.3, 0.05), Vector2(0.0, 0.05)], 14, w)
	elif i == 1:
		for y in 4:
			Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, -0.6 + 0.34 * float(y), 0)), Vector3(1.8 - 0.4 * float(y), 0.26, 0.05), w)
		Rakit.segi3(st, t * Vector3(-0.22, 0.65, 0.03), t * Vector3(0.22, 0.65, 0.03), t * Vector3(0, 1.3, 0.03), t.basis.z, w)
	elif i == 2:
		Rakit.segi4(st, t * Vector3(-0.9, -0.25, 0.03), t * Vector3(0.9, -0.25, 0.03), t * Vector3(0.6, -0.7, 0.03), t * Vector3(-0.6, -0.7, 0.03), t.basis.z, w)
		Rakit.segi3(st, t * Vector3(-0.05, 1.15, 0.03), t * Vector3(-0.05, -0.1, 0.03), t * Vector3(-0.85, -0.1, 0.03), t.basis.z, w)
		Rakit.segi3(st, t * Vector3(0.08, 1.0, 0.03), t * Vector3(0.08, -0.1, 0.03), t * Vector3(0.75, -0.1, 0.03), t.basis.z, w)
	elif i == 3:
		Rakit.segi4(st, t * Vector3(-0.95, -0.7, 0.03), t * Vector3(0.95, -0.7, 0.03), t * Vector3(0.5, -0.42, 0.03), t * Vector3(-0.5, -0.42, 0.03), t.basis.z, w)
		Rakit.balok(st, t * Vector3(-0.05, -0.45, 0.02), t * Vector3(0.12, 0.6, 0.02), 0.12, 0.05, w, t.basis.x)
		for x in 5:
			var a := PI * (0.02 + 0.24 * float(x))
			Rakit.segi3(st, t * Vector3(0.12, 0.72, 0.03), t * Vector3(0.12, 0.5, 0.03), t * Vector3(0.12 + cos(a) * 0.8, 0.6 + sin(a) * 0.45 - 0.12, 0.03), t.basis.z, w)
	else:
		for d: Array in [[0.0, 0.0, 1.0], [-0.42, 0.35, 0.68], [0.42, -0.35, 0.68]]:
			var b := Basis(Vector3.BACK, d[1])
			var h: float = 1.7 * float(d[2])
			var q := Vector3(d[0], -0.7, 0.03)
			Rakit.segi4(st, t * (q + b * Vector3(-0.2, 0, 0)), t * (q + b * Vector3(0.2, 0, 0)), t * (q + b * Vector3(0.24, h * 0.72, 0)), t * (q + b * Vector3(-0.24, h * 0.72, 0)), t.basis.z, w)
			Rakit.segi3(st, t * (q + b * Vector3(-0.24, h * 0.72, 0)), t * (q + b * Vector3(0.24, h * 0.72, 0)), t * (q + b * Vector3(0, h, 0)), t.basis.z, w)

func nyalakan_inti(f: float) -> void:
	(inti.get_node("Batu") as MeshInstance3D).material_override = bahan_inti if f > 0.05 else bahan_redup
	(halo_inti.material_override as StandardMaterial3D).albedo_color = Color(EMAS, 0.12 + 0.5 * f)
	lampu_inti.light_energy = 2.2 * f

func nyalakan_kristal(n: int) -> void:
	for i in kristal_inti.size():
		var d := kristal_inti[i]
		(d["rupa"] as MeshInstance3D).material_override = d["nyala"] if i < n else bahan_redup
		(d["halo"] as Node3D).visible = i < n

func buka_relief(f: float) -> void:
	(s["mural"] as MeshInstance3D).visible = f > 0.01
	for d in relief:
		(d["rupa"] as Node3D).position = (d["tutup"] as Vector3) + (d["arah"] as Vector3) * 5.6 * f

func _ambruk() -> void:
	ambruk = Node3D.new()
	ambruk.visible = false
	add_child(ambruk)
	for i in 9:
		var st := Rakit.baru()
		var r := rng.randf_range(0.7, 1.5)
		Rakit.gumpal(st, Vector3.ZERO, Vector3(r, r * 0.85, r), Color("b8937a"), rng, 5, 9)
		var mi := _pasang(ambruk, st, BahanAlam.batu(0.94, false, 0.0))
		mi.position = Vector3(rng.randf_range(-4.5, 4.5), 0, rng.randf_range(-1.0, 4.0))
		gumpalan.append(mi)
	kepul = CPUParticles3D.new()
	kepul.amount = 26
	kepul.lifetime = 1.6
	kepul.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	kepul.emission_box_extents = Vector3(5.0, 1.0, 1.5)
	kepul.direction = Vector3.UP
	kepul.spread = 60.0
	kepul.initial_velocity_min = 1.0
	kepul.initial_velocity_max = 3.0
	kepul.gravity = Vector3(0, -0.4, 0)
	kepul.scale_amount_min = 2.4
	kepul.scale_amount_max = 5.0
	kepul.mesh = EfekBenturan.butiran(1.0, Color(0.62, 0.52, 0.46, 0.3))
	kepul.emitting = false
	ambruk.add_child(kepul)

func letakkan_ambruk(sj: float, t: float) -> void:
	var ss := clampf(sj, 1.0, lorong.total - 1.0)
	ambruk.transform = Transform3D(_alas(ss), lorong.titik(ss))
	for i in gumpalan.size():
		var f := fposmod(t * (0.75 + 0.05 * float(i % 4)) + float(i) * 0.37, 1.0)
		var mi := gumpalan[i]
		mi.position.y = maxf(6.5 * (1.0 - f * f * 1.6), 0.3)
		mi.rotation = Vector3(t * 2.0 + float(i), float(i), t * 1.4)

func _mulut() -> void:
	var u := lorong.total
	var langit := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(40, 30)
	langit.mesh = q
	langit.material_override = _bahan_nyala(Color("dff4ff"))
	langit.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	langit.transform = Transform3D(_alas(u), lorong.titik(u, 0.0, 5.0) + lorong.maju(u) * 1.2)
	(langit.material_override as StandardMaterial3D).disable_fog = true
	add_child(langit)
	_halo(self, Color("e8f7ff"), 26.0, lorong.titik(u - 1.0, 0.0, 4.0))
