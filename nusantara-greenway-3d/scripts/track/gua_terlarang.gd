class_name GuaTerlarang
extends Node3D

const PUSAT := Vector3(0, 600, 0)
const KENDALI := [
	[Vector3(0, 0, 8), 5.0, 5.5],
	[Vector3(0, 0, -5), 7.0, 7.5],
	[Vector3(1, -0.2, -17), 5.0, 6.0],
	[Vector3(5, -0.6, -28), 3.4, 4.6],
	[Vector3(13, -1.2, -38), 3.2, 4.4],
	[Vector3(16, -1.6, -50), 7.2, 6.4],
	[Vector3(11, -2.0, -63), 3.6, 4.8],
	[Vector3(2, -2.4, -72), 3.2, 4.6],
	[Vector3(-5, -2.6, -83), 5.0, 6.5],
	[Vector3(-7, -2.8, -98), 11.0, 14.0],
	[Vector3(-4, -3.0, -114), 11.5, 15.0],
	[Vector3(2, -3.0, -129), 6.5, 9.0],
	[Vector3(6, -3.0, -141), 8.0, 11.0],
	[Vector3(6, -3.0, -156), 15.0, 17.0],
	[Vector3(6, -3.0, -174), 16.0, 18.0],
	[Vector3(6, -3.0, -190), 10.0, 13.0],
	[Vector3(4, -3.0, -203), 8.5, 9.5],
	[Vector3(0, -2.8, -215), 6.5, 7.5],
	[Vector3(-7, -1.8, -226), 3.8, 5.4],
	[Vector3(-17, 0.6, -236), 3.6, 5.2],
	[Vector3(-29, 3.2, -242), 3.8, 5.4],
	[Vector3(-43, 5.8, -245), 3.6, 5.2],
	[Vector3(-57, 8.4, -251), 3.8, 5.6],
	[Vector3(-67, 10.8, -263), 4.4, 6.4],
	[Vector3(-71, 12.0, -277), 9.0, 11.0],
	[Vector3(-71, 12.0, -292), 17.0, 22.0],
]
const KEDALAMAN := 15.0
const AIR_DANAU := 12.4
const SIMBOL := ["Gunung", "Air", "Daun", "Rumah"]
const CERITA := "Hujan turun di puncaknya, mengalir ke bawah, menghijaukan ladang, menghidupi penghuninya."
const LETAK_SIMBOL := [Vector2(-3.0, 1.2), Vector2(3.1, 3.4), Vector2(1.6, -0.6), Vector2(-1.5, 4.0)]
const JARI_BATU := 0.95
const KAYU := Color("8a6238")
const LANDASAN := [[4.1, 2.4, 3.6, 0.0], [9.5, -2.4, 4.2, 1.9], [14.9, 2.2, 3.8, 3.6]]
const UKURAN_LANDASAN := Vector3(3.6, 0.7, 3.4)
const REMANG_OBOR := Color("ffae5c")

var lorong: LorongGua
var obor: Array[Dictionary] = []
var pintu: Array[Dictionary] = []
var papan: Array[Dictionary] = []
var landasan: Array[Dictionary] = []
var batu_simbol: Array[Dictionary] = []
var bongkah: Array[Dictionary] = []
var danau: MeshInstance3D
var bah: MeshInstance3D
var mulut: Node3D
var badan_runtuh: StaticBody3D
var rongga: MeshInstance3D
var lentera: OmniLight3D
var dunia_bawah: LorongGua
var s := {}
var debu: CPUParticles3D
var rng := RandomNumberGenerator.new()

func bangun() -> void:
	rng.seed = 606
	lorong = LorongGua.new()
	add_child(lorong)
	lorong.rancang(KENDALI.map(func(d: Array) -> Array: return [(d[0] as Vector3) + PUSAT, d[1], d[2]]), 606)
	var k := lorong.s_kendali
	s = {"masuk": k[0] + 9.0, "gelap": k[2], "obor1": k[3] + 3.0, "obor2": k[5] + 0.5, "obor3": k[7] + 4.0, "gerbang1": k[8], "runtuh_a": k[8] + 7.0, "runtuh_b": k[11] - 2.0, "tepi_a": k[12] + 1.0, "tepi_b": k[15] - 3.0, "sandi": k[16], "gerbang2": k[17] + 1.5, "bah_a": k[18], "bah_b": k[24] - 4.0, "akhir": k[25] - 8.0}
	lorong.gali(float(s["tepi_a"]), float(s["tepi_b"]), KEDALAMAN)
	_kristal()
	_berkas()
	_lampu_obor()
	lorong.bangun_dinding(false)
	_tumbuhan_batu()
	_obor()
	for n in 2:
		_pintu(float(s["gerbang%d" % (n + 1)]))
	_jembatan()
	_landasan()
	_danau()
	_sandi()
	_runtuhan_mulut()
	_bongkah()
	_rintangan_bah()
	_rongga_akhir()
	lorong.pasang_pendar()
	lentera = OmniLight3D.new()
	lentera.light_color = Color("ffd9a0")
	lentera.light_energy = 1.5
	lentera.omni_range = 9.0
	lentera.omni_attenuation = 1.3
	lentera.shadow_enabled = false
	add_child(lentera)
	var redup := DirectionalLight3D.new()
	redup.rotation_degrees = Vector3(-58, -30, 0)
	redup.light_color = Color(0.72, 0.84, 1.0)
	redup.light_energy = 0.5
	redup.shadow_enabled = false
	add_child(redup)

func _tempel(sj: float, sisi: float, naik := 0.0, dekat := 0.93) -> Vector3:
	return lorong.titik(sj, sisi * lorong.lebar_di(sj) * dekat, naik)

func _gugus(sj: float, sisi: float, besar: float, warna: Color, jari: float, kuat := 1.0, naik := 0.0) -> void:
	var tegak := (Vector3.UP * (1.0 if naik < 1.0 else 0.35) - lorong.kanan(sj) * sisi * 0.55).normalized()
	lorong.kristal(_tempel(sj, sisi, naik - 0.15), tegak, besar, warna, jari, kuat)

func _kristal() -> void:
	var k := lorong.s_kendali
	_gugus(k[1] + 2.0, 1.0, 1.5, BahanGua.SIAN, 13.0, 1.1)
	_gugus(k[1] - 5.0, -1.0, 1.0, BahanGua.UNGU, 10.0, 0.9)
	_gugus(k[2] + 3.0, -1.0, 0.8, BahanGua.SIAN, 7.0, 0.6)
	_gugus(k[4] + 2.0, 1.0, 0.7, BahanGua.UNGU, 6.0, 0.6)
	_gugus(k[6] - 2.0, -1.0, 0.7, BahanGua.HIJAU, 6.0, 0.6)
	_gugus(k[8] + 5.0, 1.0, 1.4, BahanGua.HIJAU, 13.0, 0.9)
	_gugus(k[9] + 1.0, -1.0, 2.6, BahanGua.SIAN, 20.0, 1.2)
	_gugus(k[9] + 9.0, 1.0, 2.2, BahanGua.UNGU, 18.0, 1.1)
	_gugus(k[10] + 5.0, -1.0, 1.9, BahanGua.HIJAU, 17.0, 1.0)
	_gugus(k[11] + 3.0, 1.0, 1.1, BahanGua.SIAN, 11.0, 0.9)
	_gugus(k[12] - 1.0, -1.0, 1.6, BahanGua.SIAN, 15.0, 1.0)
	for i in 6:
		var sj := lerpf(float(s["tepi_a"]) + 4.0, float(s["tepi_b"]) - 3.0, float(i) / 5.0)
		var sisi := -1.0 if i % 2 == 0 else 1.0
		_gugus(sj, sisi, 2.4 + 0.5 * float(i % 3), [BahanGua.SIAN, BahanGua.UNGU, BahanGua.HIJAU][i % 3], 22.0, 1.2, 2.0 + float(i % 3) * 1.6)
		lorong.kristal(lorong.titik(sj + 2.0, sisi * lorong.lebar_di(sj) * 0.72, -AIR_DANAU - 0.5), Vector3.UP, 2.2, BahanGua.SIAN, 15.0, 1.0)
	_gugus(k[15] + 1.0, 1.0, 1.8, BahanGua.UNGU, 16.0, 1.0)
	_gugus(k[16] - 2.0, -1.0, 1.5, BahanGua.JINGGA, 14.0, 1.0)
	_gugus(k[16] + 5.0, 1.0, 1.3, BahanGua.JINGGA, 13.0, 1.0)
	for i in 6:
		var sj := lerpf(float(s["bah_a"]) + 3.0, float(s["bah_b"]), float(i) / 5.0)
		_gugus(sj, -1.0 if i % 2 == 0 else 1.0, 0.8, [BahanGua.SIAN, BahanGua.HIJAU, BahanGua.UNGU][i % 3], 9.5, 1.0, 0.4)
	_gugus(k[24], 1.0, 2.2, BahanGua.HIJAU, 18.0, 1.2)
	_gugus(k[24] + 3.0, -1.0, 2.4, BahanGua.SIAN, 20.0, 1.2)

func _berkas() -> void:
	var k := lorong.s_kendali
	for d: Array in [[k[9] + 3.0, -2.5, 3.2], [k[10] + 1.0, 4.0, 2.6], [k[13] + 4.0, -5.0, 3.0], [k[14] + 3.0, 6.0, 2.6], [k[16] + 1.0, 0.0, 2.6]]:
		var sj: float = d[0]
		var turun := AIR_DANAU if sj > float(s["tepi_a"]) and sj < float(s["tepi_b"]) else 0.0
		lorong.berkas_cahaya(lorong.titik(sj, d[1], -turun), lorong.tinggi_di(sj) * 0.98 + turun, d[2], BahanGua.SIANG, 0.42 if turun > 0.0 else 0.75)

func _lampu_obor() -> void:
	for n in ["gerbang1", "gerbang2"]:
		for sisi: float in [-1.0, 1.0]:
			lorong.tambah_lampu(lorong.titik(float(s[n]) - 1.6, sisi * 2.9, 2.6), REMANG_OBOR, 8.0, 0.8)

func _tumbuhan_batu() -> void:
	var k := lorong.s_kendali
	lorong.tumbuhkan(k[0] + 3.0, k[8], 2.4)
	lorong.tumbuhkan(k[8], k[12], 2.6)
	lorong.tumbuhkan(k[12], k[15], 2.8, true, false)
	lorong.tumbuhkan(k[15], k[18], 2.6)
	lorong.tumbuhkan(k[18], k[25] - 3.0, 2.8)
	var st := Rakit.baru()
	var tengah := lorong.titik(k[5] + 0.5)
	lorong.gundukan(st, tengah + Vector3.UP * 1.1, Vector3(1.9, 2.6, 2.4), true)
	lorong.runcing(st, tengah + Vector3.UP * 2.6, 1.5, 4.4, false)
	lorong.runcing(st, tengah + Vector3.UP * 6.8, 1.6, 4.0, true)
	for d: Array in [[k[9] - 2.0, 5.0, 1.5], [k[10] - 4.0, -6.2, 1.7], [k[10] + 7.0, 5.6, 1.3]]:
		lorong.gundukan(st, lorong.titik(d[0], d[1], 0.35), Vector3(d[2], float(d[2]) * 0.8, float(d[2]) * 1.1), true)
	lorong.pasang_batu(st)

func _obor() -> void:
	for d: Array in [["obor1", -1.0], ["obor2", 1.0], ["obor3", -1.0]]:
		var sj: float = s[d[0]]
		var sisi: float = d[1]
		var p := lorong.titik(sj, sisi * (lorong.lebar_di(sj) * 0.72 - 0.1))
		obor.append(_satu_obor(p, false))
	for n in ["gerbang1", "gerbang2"]:
		for sisi: float in [-1.0, 1.0]:
			_satu_obor(lorong.titik(float(s[n]) - 1.0, sisi * 3.1), true, false)

func _satu_obor(p: Vector3, menyala: bool, lampu := true) -> Dictionary:
	var akar := Node3D.new()
	akar.position = p
	add_child(akar)
	var st := Rakit.baru()
	Rakit.tabung(st, [Vector3(0, -0.1, 0), Vector3(0, 1.55, 0)], [0.09, 0.075], 8, KAYU, KAYU.lightened(0.1))
	for y: float in [0.5, 1.2]:
		Rakit.tabung(st, [Vector3(0, y, 0), Vector3(0, y + 0.1, 0)], [0.1, 0.1], 8, Color("c2a66b"))
	Rakit.putar(st, Transform3D(Basis(), Vector3(0, 1.5, 0)), [Vector2(0.07, 0.0), Vector2(0.2, 0.16), Vector2(0.23, 0.3), Vector2(0.19, 0.32), Vector2(0.0, 0.26)], 12, Color("6b5138"))
	Rakit.pasang(akar, st, BahanAlam.kayu(0.9)).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var api := MeshInstance3D.new()
	var fs := Rakit.baru()
	Rakit.putar(fs, Transform3D.IDENTITY, [Vector2(0.0, 0.0), Vector2(0.15, 0.08), Vector2(0.18, 0.2), Vector2(0.13, 0.38), Vector2(0.06, 0.56), Vector2(0.0, 0.72)], 10, Color.WHITE)
	api.mesh = Rakit.selesai(fs)
	api.material_override = BahanGua.api()
	api.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	api.position.y = 1.74
	api.visible = menyala
	akar.add_child(api)
	var hasil := {"akar": akar, "api": api, "pos": p, "nyala": menyala}
	if lampu:
		var cahaya := OmniLight3D.new()
		cahaya.light_color = REMANG_OBOR
		cahaya.light_energy = 0.0
		cahaya.omni_range = 11.0
		cahaya.shadow_enabled = false
		cahaya.position.y = 2.2
		cahaya.visible = false
		akar.add_child(cahaya)
		hasil["cahaya"] = cahaya
	else:
		lorong.tambah_pendar(p + Vector3.UP * 2.05, REMANG_OBOR, 2.2)
	return hasil

func nyalakan(i: int, ya := true, langsung := false) -> void:
	var o := obor[i]
	o["nyala"] = ya
	(o["api"] as Node3D).visible = ya
	var l := o["cahaya"] as OmniLight3D
	l.visible = ya
	if not ya or langsung:
		l.light_energy = 2.4 if ya else 0.0
		return
	(o["api"] as Node3D).scale = Vector3.ONE * 0.2
	var tw := create_tween().set_parallel()
	tw.tween_property(l, "light_energy", 2.4, 0.7)
	tw.tween_property(o["api"], "scale", Vector3.ONE, 0.5).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _pintu(sj: float) -> void:
	var p := lorong.titik(sj)
	var maju := lorong.maju(sj)
	var kn := lorong.kanan(sj)
	var b := Basis(kn, Vector3.UP, -maju)
	var w := lorong.lebar_di(sj)
	var h := lorong.tinggi_di(sj)
	var st := Rakit.baru()
	for sisi: float in [-1.0, 1.0]:
		var luar := (w + 1.6 - 1.9) * 0.5
		Rakit.kotak_halus(st, Transform3D(b, p + kn * sisi * (1.9 + luar) + Vector3.UP * (h * 0.5)), Vector3(luar * 2.0, h + 2.2, 1.3), Color.WHITE, 0.12, 1)
		for y in 4:
			Rakit.kotak_halus(st, Transform3D(b, p + kn * sisi * 2.25 + Vector3.UP * (0.42 + float(y) * 0.92) + maju * -0.72), Vector3(0.78, 0.8, 0.34), Color(1.25, 1.2, 1.1), 0.07, 1)
		var cs := CollisionShape3D.new()
		var kotak := BoxShape3D.new()
		kotak.size = Vector3(luar * 2.0, h + 2.0, 1.5)
		cs.shape = kotak
		cs.transform = Transform3D(b, p + kn * sisi * (1.9 + luar) + Vector3.UP * h * 0.5)
		lorong.badan.add_child(cs)
	Rakit.kotak_halus(st, Transform3D(b, p + Vector3.UP * (3.7 + (h - 3.7 + 1.4) * 0.5)), Vector3(3.9, h - 3.7 + 1.4, 1.3), Color.WHITE, 0.1, 1)
	Rakit.kotak_halus(st, Transform3D(b, p + Vector3.UP * 3.95 - maju * 0.62), Vector3(5.6, 0.62, 0.6), Color(1.3, 1.25, 1.1), 0.09, 1)
	lorong.pasang_batu(st)
	var daun := AnimatableBody3D.new()
	daun.collision_layer = 0
	daun.set_collision_layer_value(6, true)
	daun.collision_mask = 0
	daun.sync_to_physics = false
	daun.transform = Transform3D(b, p)
	add_child(daun)
	var ps := Rakit.baru()
	Rakit.kotak_halus(ps, Transform3D(Basis(), Vector3(0, 1.8, 0)), Vector3(3.86, 3.8, 0.55), Color("5d5149"), 0.08, 1)
	for x: float in [-1.25, 0.0, 1.25]:
		Rakit.kotak_halus(ps, Transform3D(Basis(), Vector3(x, 1.8, 0.3)), Vector3(0.95, 3.1, 0.12), Color("77685b"), 0.04, 1)
	var arr := Rakit.selesai(ps)
	var mi := MeshInstance3D.new()
	mi.mesh = arr
	mi.material_override = BahanAlam.batu(0.92, false, 0.0)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	daun.add_child(mi)
	var bentuk := CollisionShape3D.new()
	var k2 := BoxShape3D.new()
	k2.size = Vector3(3.9, 3.9, 0.7)
	bentuk.shape = k2
	bentuk.position.y = 1.9
	daun.add_child(bentuk)
	pintu.append({"badan": daun, "y": p.y, "s": sj, "buka": 0.0})

func buka_pintu(i: int, f: float) -> void:
	var d := pintu[i]
	d["buka"] = f
	(d["badan"] as Node3D).position.y = float(d["y"]) - 4.1 * f

func _jembatan() -> void:
	var a := float(s["tepi_a"])
	var bahan := BahanAlam.kayu(0.92)
	var st := Rakit.baru()
	Rakit.kotak_halus(st, Transform3D.IDENTITY, Vector3(2.5, 0.09, 0.5), KAYU, 0.025, 1)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(-0.95, -0.06, 0)), Vector3(0.09, 0.05, 0.58), KAYU.darkened(0.25))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0.95, -0.06, 0)), Vector3(0.09, 0.05, 0.58), KAYU.darkened(0.25))
	var mesh := Rakit.selesai(st)
	var panjang := 15.0
	var n := int(panjang / 0.58)
	for i in n:
		var sj := a - 0.4 + (float(i) + 0.5) * 0.58
		var badan := AnimatableBody3D.new()
		badan.sync_to_physics = false
		badan.collision_layer = 0
		badan.set_collision_layer_value(6, true)
		badan.collision_mask = 0
		var lentur := -0.35 * sin(PI * float(i) / float(n - 1))
		var t := Transform3D(Basis(lorong.kanan(sj), Vector3.UP, -lorong.maju(sj)), lorong.titik(sj, 0.0, lentur - 0.04))
		badan.transform = t
		add_child(badan)
		var cs := CollisionShape3D.new()
		var kotak := BoxShape3D.new()
		kotak.size = Vector3(2.5, 0.12, 0.62)
		cs.shape = kotak
		badan.add_child(cs)
		var mi := MeshInstance3D.new()
		mi.mesh = mesh
		mi.material_override = bahan
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.rotation.z = rng.randf_range(-0.03, 0.03)
		badan.add_child(mi)
		papan.append({"badan": badan, "rupa": mi, "bentuk": cs, "t": t, "s": sj, "injak": -1.0, "vy": 0.0})
	s["jembatan_b"] = a - 0.4 + float(n) * 0.58
	var tali := Rakit.baru()
	for sisi: float in [-1.0, 1.0]:
		var jalur := []
		var jari := []
		for i in 13:
			var f := float(i) / 12.0
			jalur.append(lorong.titik(lerpf(a - 0.5, float(s["jembatan_b"]) + 0.3, f), sisi * 1.3, 1.05 - 0.55 * sin(PI * f)))
			jari.append(0.04)
		Rakit.tabung(tali, jalur, jari, 6, Color("c2a66b"))
		for ujung: float in [a - 0.6, float(s["jembatan_b"]) + 0.4]:
			var p := lorong.titik(ujung, sisi * 1.35)
			Rakit.tabung(tali, [p + Vector3.DOWN * 0.4, p + Vector3.UP * 1.3], [0.14, 0.11], 8, KAYU, KAYU.lightened(0.1))
	Rakit.pasang(self, tali, bahan).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _tiang_batu(sj: float, x: float, jari: float) -> void:
	var p := lorong.titik(sj, x)
	var st := Rakit.baru()
	Rakit.putar(st, Transform3D(Basis(Vector3.UP, rng.randf() * TAU), p), [Vector2(jari * 1.5, -KEDALAMAN - 1.0), Vector2(jari * 1.05, -KEDALAMAN * 0.6), Vector2(jari * 0.8, -4.0), Vector2(jari * 0.92, -1.2), Vector2(jari * 1.04, -0.35), Vector2(jari, 0.0), Vector2(0.0, 0.02)], 14, Color.WHITE)
	lorong.pasang_batu(st)
	var cs := CollisionShape3D.new()
	var c := CylinderShape3D.new()
	c.radius = jari
	c.height = 3.0
	cs.shape = c
	cs.position = p + Vector3.DOWN * 1.49
	lorong.badan.add_child(cs)

func _landasan() -> void:
	var tengah := float(s["jembatan_b"]) + 2.7
	s["tiang"] = tengah
	_tiang_batu(tengah, 0.0, 3.0)
	var a := tengah + 2.6
	for d: Array in LANDASAN:
		var sj := a + float(d[0])
		var badan := AnimatableBody3D.new()
		badan.sync_to_physics = false
		badan.collision_layer = 0
		badan.set_collision_layer_value(6, true)
		badan.collision_mask = 0
		var b := Basis(lorong.kanan(sj), Vector3.UP, -lorong.maju(sj))
		badan.transform = Transform3D(b, lorong.titik(sj, 0.0, -0.35))
		add_child(badan)
		var cs := CollisionShape3D.new()
		var kotak := BoxShape3D.new()
		kotak.size = UKURAN_LANDASAN
		cs.shape = kotak
		badan.add_child(cs)
		var rupa := Node3D.new()
		rupa.top_level = true
		badan.add_child(rupa)
		var st := Rakit.baru()
		Rakit.kotak_halus(st, Transform3D.IDENTITY, UKURAN_LANDASAN, Color("9a8f86"), 0.14, 2)
		Rakit.kotak_halus(st, Transform3D(Basis(), Vector3(0, UKURAN_LANDASAN.y * 0.5, 0)), Vector3(2.7, 0.06, 2.5), Color("b9ab98"), 0.02, 1)
		Rakit.putar(st, Transform3D(Basis(), Vector3(0, -0.3, 0)), [Vector2(0.0, -1.5), Vector2(0.6, -0.9), Vector2(1.35, 0.0)], 9, Color("6d655f"))
		Rakit.pasang(rupa, st, BahanAlam.batu(0.92, false, 0.0)).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var garis := MeshInstance3D.new()
		var gs := Rakit.baru()
		for sisi in 4:
			var bs := Basis(Vector3.UP, PI * 0.5 * float(sisi))
			Rakit.kotak(gs, Transform3D(bs, bs * Vector3(0, -0.05, 1.71 if sisi % 2 == 0 else 1.81)), Vector3(3.0, 0.07, 0.03), Color.WHITE)
		garis.mesh = Rakit.selesai(gs)
		garis.material_override = BahanGua.kristal(BahanGua.SIAN)
		garis.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		rupa.add_child(garis)
		landasan.append({"badan": badan, "rupa": rupa, "s": sj, "ayun": d[1], "waktu": d[2], "fase": d[3], "lalu": badan.position, "kini": badan.position})
	var tengah2 := a + 21.2
	s["tiang2"] = tengah2
	_tiang_batu(tengah2, 0.0, 2.6)

func gerakkan_landasan(t: float) -> void:
	for d in landasan:
		var x := sin(TAU * t / float(d["waktu"]) * 0.5 + float(d["fase"])) * float(d["ayun"])
		var p := lorong.titik(float(d["s"]), x, -0.35)
		d["lalu"] = d["kini"]
		d["kini"] = p
		(d["badan"] as Node3D).position = p

func tampilkan_landasan() -> void:
	var f := Engine.get_physics_interpolation_fraction()
	for d in landasan:
		var badan := d["badan"] as Node3D
		(d["rupa"] as Node3D).global_transform = Transform3D(badan.global_basis, global_transform * (d["lalu"] as Vector3).lerp(d["kini"], f))

func _danau() -> void:
	var a := float(s["tepi_a"]) - 1.0
	var b := float(s["tepi_b"]) + 1.0
	var p := lorong.titik((a + b) * 0.5, 0.0, -AIR_DANAU)
	danau = _bidang(Vector2(44, b - a + 12.0), BahanGua.air())
	danau.position = p
	var atas := lorong.titik(float(s["tepi_a"]) + 24.0, 15.4, 9.5)
	var luar := lorong.kanan(float(s["tepi_a"]) + 24.0)
	var jatuh := []
	var lebar := []
	for i in 9:
		var f := float(i) / 8.0
		jatuh.append(atas - luar * (1.5 + 2.2 * sqrt(f)) + Vector3.DOWN * f * (9.5 + AIR_DANAU))
		lebar.append(1.5 + 0.9 * f)
	var mi := MeshInstance3D.new()
	mi.mesh = Rakit.pita_air(jatuh, lebar, lorong.maju(float(s["tepi_a"]) + 24.0))
	mi.material_override = BahanGua.terjun()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	s["terjun"] = jatuh[8]
	var buih := CPUParticles3D.new()
	buih.amount = 22
	buih.lifetime = 1.5
	buih.position = jatuh[8]
	buih.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	buih.emission_sphere_radius = 2.0
	buih.direction = Vector3.UP
	buih.spread = 50.0
	buih.initial_velocity_min = 0.6
	buih.initial_velocity_max = 1.8
	buih.gravity = Vector3(0, -0.5, 0)
	buih.scale_amount_min = 1.2
	buih.scale_amount_max = 3.0
	buih.mesh = EfekBenturan.butiran(1.0, Color(0.6, 0.85, 0.95, 0.16))
	add_child(buih)

func _bidang(ukuran: Vector2, bahan: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var m := PlaneMesh.new()
	m.size = ukuran
	mi.mesh = m
	mi.material_override = bahan
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return mi

func _gambar_simbol(st: SurfaceTool, jenis: int, t: Transform3D, warna: Color) -> void:
	var isi: Array = []
	match jenis:
		0:
			isi = [[Vector2(-0.62, 0.42), Vector2(-0.14, -0.4), Vector2(0.28, 0.42)], [Vector2(-0.02, 0.42), Vector2(0.32, -0.12), Vector2(0.66, 0.42)]]
		1:
			for baris in 3:
				for i in 8:
					var x0 := -0.6 + 0.15 * float(i)
					var x1 := x0 + 0.15
					var y0 := -0.32 + 0.32 * float(baris) + sin(x0 * 10.5) * 0.08
					var y1 := -0.32 + 0.32 * float(baris) + sin(x1 * 10.5) * 0.08
					isi.append([Vector2(x0, y0 - 0.055), Vector2(x1, y1 - 0.055), Vector2(x1, y1 + 0.055), Vector2(x0, y0 + 0.055)])
		2:
			var kiri: Array = []
			var kn: Array = []
			for i in 9:
				var f := float(i) / 8.0
				var w := 0.34 * pow(sin(PI * pow(f, 0.8)), 0.8)
				kiri.append(Vector2(-w - 0.035, lerpf(0.36, -0.6, f)))
				kn.append(Vector2(w + 0.035, lerpf(0.36, -0.6, f)))
			for i in 8:
				isi.append([kiri[i], kiri[i + 1], Vector2(-0.03, (kiri[i + 1] as Vector2).y), Vector2(-0.03, (kiri[i] as Vector2).y)])
				isi.append([Vector2(0.03, (kn[i] as Vector2).y), Vector2(0.03, (kn[i + 1] as Vector2).y), kn[i + 1], kn[i]])
			isi.append([Vector2(-0.04, 0.36), Vector2(0.04, 0.36), Vector2(0.04, 0.62), Vector2(-0.04, 0.62)])
		3:
			isi = [[Vector2(-0.66, 0.02), Vector2(0.0, -0.52), Vector2(0.66, 0.02)], [Vector2(-0.46, 0.08), Vector2(-0.14, 0.08), Vector2(-0.14, 0.5), Vector2(-0.46, 0.5)], [Vector2(0.14, 0.08), Vector2(0.46, 0.08), Vector2(0.46, 0.5), Vector2(0.14, 0.5)], [Vector2(-0.14, 0.08), Vector2(0.14, 0.08), Vector2(0.14, 0.2), Vector2(-0.14, 0.2)]]
	for segi: Array in isi:
		var q: Array = segi.map(func(v: Vector2) -> Vector3: return t * Vector3(v.x, 0, v.y))
		if q.size() == 3:
			Rakit.segi3(st, q[0], q[1], q[2], t.basis.y, warna)
		else:
			Rakit.segi4(st, q[0], q[1], q[2], q[3], t.basis.y, warna)

func _bahan_nyala(warna: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = warna
	return m

func _sandi() -> void:
	var sj := float(s["sandi"])
	for i in 4:
		var l: Vector2 = LETAK_SIMBOL[i]
		var p := lorong.titik(sj + l.y, l.x)
		var b := Basis(lorong.kanan(sj), Vector3.UP, -lorong.maju(sj))
		var badan := AnimatableBody3D.new()
		badan.sync_to_physics = false
		badan.collision_layer = 0
		badan.set_collision_layer_value(6, true)
		badan.collision_mask = 0
		badan.transform = Transform3D(b, p)
		add_child(badan)
		var cs := CollisionShape3D.new()
		var c := ConvexPolygonShape3D.new()
		var sudut := PackedVector3Array()
		for k in 20:
			var arah_k := Vector3(cos(TAU * float(k) / 20.0), 0, sin(TAU * float(k) / 20.0))
			sudut.append(arah_k * (JARI_BATU + 0.5) + Vector3.DOWN * 0.05)
			sudut.append(arah_k * JARI_BATU + Vector3.UP * 0.18)
		c.points = sudut
		cs.shape = c
		badan.add_child(cs)
		var st := Rakit.baru()
		Rakit.putar(st, Transform3D.IDENTITY, [Vector2(JARI_BATU + 0.55, -0.08), Vector2(JARI_BATU + 0.04, 0.15), Vector2(JARI_BATU - 0.02, 0.18), Vector2(0.0, 0.18)], 26, Color("a89b8b"))
		Rakit.pasang(badan, st, BahanAlam.batu(0.9, false, 0.0)).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var gs := Rakit.baru()
		_gambar_simbol(gs, i, Transform3D(Basis(), Vector3(0, 0.195, 0)), Color.WHITE)
		var bahan := _bahan_nyala(Color("d8c9a8"))
		var mi := Rakit.pasang(badan, gs, bahan)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var nama := Label3D.new()
		nama.text = SIMBOL[i]
		nama.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		nama.font_size = 72
		nama.pixel_size = 0.0052
		nama.outline_size = 16
		nama.modulate = Color("fff3d0")
		nama.outline_modulate = Color("23170d")
		nama.position.y = 0.72
		badan.add_child(nama)
		batu_simbol.append({"badan": badan, "bahan": bahan, "pos": p, "nyala": false})
	var sg := float(s["gerbang2"]) - 0.95
	var bt := Basis(lorong.kanan(sg), Vector3.UP, -lorong.maju(sg))
	var papan_batu := Rakit.baru()
	Rakit.kotak_halus(papan_batu, Transform3D(bt, lorong.titik(sg, 0.0, 5.05)), Vector3(6.2, 1.5, 0.3), Color("8f8375"), 0.08, 1)
	Rakit.pasang(self, papan_batu, BahanAlam.batu(0.9, false, 0.0)).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var l := Label3D.new()
	l.text = CERITA.replace(", menghijaukan", ",\nmenghijaukan")
	l.font_size = 64
	l.pixel_size = 0.0046
	l.outline_size = 12
	l.modulate = Color("fff3d0")
	l.outline_modulate = Color("23170d")
	l.transform = Transform3D(bt, lorong.titik(sg, 0.0, 5.05) + bt.z * 0.18)
	add_child(l)

func simbol_nyala(i: int, ya: bool) -> void:
	batu_simbol[i]["nyala"] = ya
	(batu_simbol[i]["bahan"] as StandardMaterial3D).albedo_color = Color("ffc83d") if ya else Color("d8c9a8")

func _runtuhan_mulut() -> void:
	mulut = Node3D.new()
	add_child(mulut)
	var sj := float(s["masuk"]) - 4.6
	var st := Rakit.baru()
	for i in 24:
		var x := rng.randf_range(-1.0, 1.0)
		var y := rng.randf()
		var r := lerpf(1.25, 0.6, y) * rng.randf_range(0.8, 1.25)
		lorong.gundukan(st, lorong.titik(sj - 1.6 * (1.0 - y) * rng.randf(), x * lorong.lebar_di(sj) * (0.95 - 0.3 * y), y * lorong.tinggi_di(sj) * 0.86), Vector3(r, r * 0.85, r))
	lorong.pasang_batu(st, mulut)
	badan_runtuh = StaticBody3D.new()
	badan_runtuh.collision_layer = 0
	badan_runtuh.collision_mask = 0
	add_child(badan_runtuh)

func _bongkah() -> void:
	var bahan_bg := Rakit.bahan_bayangan(0.85)
	var bahan_awas := BahanAlam.lingkaran(Color("ff6a3d"))
	for i in 6:
		var st := Rakit.baru()
		Rakit.gumpal(st, Vector3.ZERO, Vector3(0.75, 0.68, 0.75), Color("8d8078"), rng, 6, 10)
		var mi := Rakit.pasang(self, st, BahanAlam.batu(0.94, false, 0.0))
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var tanda := _bidang(Vector2(2.6, 2.6), bahan_awas)
		tanda.visible = false
		var bayang := _bidang(Vector2(2.0, 2.0), bahan_bg)
		bayang.visible = false
		bongkah.append({"batu": mi, "tanda": tanda, "bayang": bayang, "tahap": "diam", "t": 0.0, "vy": 0.0, "bawah": Vector3.ZERO})
	debu = CPUParticles3D.new()
	debu.emitting = false
	debu.one_shot = true
	debu.amount = 16
	debu.lifetime = 0.8
	debu.explosiveness = 0.95
	debu.direction = Vector3.UP
	debu.spread = 80.0
	debu.initial_velocity_min = 1.5
	debu.initial_velocity_max = 3.5
	debu.gravity = Vector3(0, -3.0, 0)
	debu.scale_amount_min = 0.6
	debu.scale_amount_max = 1.5
	debu.mesh = EfekBenturan.butiran(0.8, Color(0.66, 0.6, 0.54, 0.4))
	add_child(debu)

func _rintangan_bah() -> void:
	var st := Rakit.baru()
	var a := float(s["bah_a"])
	var b := float(s["bah_b"])
	for d: Array in [[0.2, -1.0, 0.9], [0.36, 1.1, 0.95], [0.52, -0.9, 0.9], [0.68, 1.0, 1.0], [0.84, -0.6, 0.85]]:
		var sj := lerpf(a, b, d[0])
		lorong.gundukan(st, lorong.titik(sj, d[1], 0.05), Vector3(d[2], 0.62, 0.8), true)
	lorong.pasang_batu(st)
	bah = _bidang(Vector2(84, 66), BahanGua.air(Color("8fe9ea"), Color("0a4a5c")))
	bah.position = lorong.titik((a + b) * 0.5) + Vector3(0, -8, 0)
	bah.visible = false

func _rongga_akhir() -> void:
	var sj := float(s["akhir"]) + 4.0
	var st := Rakit.baru()
	var p := lorong.titik(sj)
	for i in 9:
		var x := lerpf(-9.0, 9.0, float(i) / 8.0)
		lorong.gundukan(st, lorong.titik(sj + absf(x) * 0.1, x, 0.05), Vector3(1.1, 0.55 + 0.35 * absf(x) / 9.0, 0.9))
	lorong.pasang_batu(st)
	s["pandang"] = p
	var maju := lorong.maju(sj)
	dunia_bawah = LorongGua.new()
	add_child(dunia_bawah)
	var ujung := lorong.pos[lorong.pos.size() - 1]
	dunia_bawah.rancang([[ujung - maju * 1.0, 19.0, 24.0], [ujung + maju * 14.0, 34.0, 34.0], [ujung + maju * 45.0, 52.0, 46.0], [ujung + maju * 85.0, 56.0, 50.0], [ujung + maju * 120.0, 34.0, 36.0]], 71)
	dunia_bawah.gali(1.0, dunia_bawah.total + 1.0, 17.0)
	var warna := [BahanGua.SIAN, BahanGua.UNGU, BahanGua.HIJAU]
	for i in 13:
		var sd := lerpf(8.0, dunia_bawah.total - 14.0, float(i) / 12.0)
		var sisi := -1.0 if i % 2 == 0 else 1.0
		var x := sisi * dunia_bawah.lebar_di(sd) * rng.randf_range(0.55, 0.86)
		dunia_bawah.kristal(dunia_bawah.titik(sd, x, -16.0), Vector3(-sisi * 0.3, 1, 0), rng.randf_range(5.0, 9.0), warna[i % 3], 42.0, 1.1)
	var topi := Rakit.baru()
	var tangkai := Rakit.baru()
	for i in 16:
		var sd := lerpf(10.0, dunia_bawah.total - 20.0, rng.randf())
		var x := dunia_bawah.lebar_di(sd) * rng.randf_range(-0.7, 0.7)
		_jamur(topi, tangkai, dunia_bawah.titik(sd, x, -17.0), rng.randf_range(6.0, 13.0))
	dunia_bawah.bangun_dinding(true, false)
	dunia_bawah.pasang_batu(tangkai)
	Rakit.pasang(self, topi, BahanGua.kristal(Color("ff8fc4"))).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	dunia_bawah.pasang_pendar()
	var air := _bidang(Vector2(130, 130), BahanGua.air())
	air.position = ujung + maju * 64.0 + Vector3.DOWN * 15.6

func _jamur(topi: SurfaceTool, tangkai: SurfaceTool, p: Vector3, h: float) -> void:
	var r := h * 0.42
	Rakit.putar(tangkai, Transform3D(Basis(Vector3.RIGHT, rng.randf_range(-0.08, 0.08)), p), [Vector2(h * 0.12, 0.0), Vector2(h * 0.07, h * 0.3), Vector2(h * 0.055, h * 0.7), Vector2(h * 0.08, h * 0.92)], 10, Color(1.7, 1.6, 1.5))
	var t := Transform3D(Basis(), p + Vector3.UP * h * 0.86)
	var profil := []
	for i in 8:
		var a := PI * 0.5 * float(i) / 7.0
		profil.append(Vector2(cos(a) * r, sin(a) * r * 0.62))
	Rakit.putar(topi, t, [Vector2(0.0, h * 0.03), Vector2(r * 0.7, -h * 0.01), Vector2(r, 0.0)] + profil.slice(1), 18, Color.WHITE)
	dunia_bawah.tambah_pendar(t.origin, Color("ff8fc4"), r * 3.0)
	dunia_bawah.tambah_lampu(t.origin + Vector3.DOWN * 1.0, Color("ff8fc4"), h * 1.8, 0.8)
