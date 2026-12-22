class_name KapalPinisi
extends Node3D

const DEK_Y := 3.4
const PALKA_Y := 1.0
const BURITAN := -13.0
const HALUAN := 14.0
const LEBAR := 3.6
const KABIN_DEPAN := -7.5
const KABIN_ATAP := 6.1
const LUBANG_X := 1.15
const LUBANG_Z0 := -4.0
const LUBANG_Z1 := 1.0
const PALKA_Z0 := -7.0
const PALKA_Z1 := 4.0
const PALKA_X := 2.8
const TIANG := [6.0, -5.8]
const KEMUDI := Vector3(2.3, DEK_Y, -5.7)
const MEJA_PETA := Vector3(0.0, DEK_Y, -11.0)
const KAYU := Color("5b3a22")
const KAYU_TUA := Color("3a2616")
const KAYU_MUDA := Color("b88a57")
const KAYU_DEK := Color("c49a66")
const KRIM := Color("efe4c8")
const MERAH := Color("c81e1e")
const KAIN := Color("f3ead2")

var badan: AnimatableBody3D
var visual: Node3D
var lalu := Transform3D.IDENTITY
var kini := Transform3D.IDENTITY
var layar_kain: Array[MeshInstance3D] = []
var naik_layar: Array[float] = []
var goyang := 0.0
var waktu := 0.0
var bendera: MeshInstance3D

func _ready() -> void:
	process_priority = 10
	badan = AnimatableBody3D.new()
	badan.name = "BadanKapal"
	badan.sync_to_physics = false
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	add_child(badan)
	badan.top_level = true
	visual = Node3D.new()
	visual.name = "VisualKapal"
	visual.top_level = true
	add_child(visual)
	_bangun_tabrakan()
	_bangun_lambung()
	_bangun_dek()
	_bangun_kabin()
	_bangun_tiang()

static func lebar_di(z: float) -> float:
	if z <= 5.0:
		return lerpf(3.2, LEBAR, clampf((z - BURITAN) / 4.0, 0.0, 1.0))
	var u := clampf((z - 5.0) / (HALUAN - 5.0), 0.0, 1.0)
	return LEBAR * sqrt(maxf(1.0 - u * u, 0.0))

static func tinggi_sisi(z: float) -> float:
	var u := maxf((z - 6.0) / 8.0, 0.0)
	return DEK_Y + 0.1 + 0.9 * u * u

func tempatkan(t: Transform3D) -> void:
	lalu = t
	kini = t
	badan.global_transform = t
	visual.global_transform = t

func gerak_ke(t: Transform3D) -> void:
	lalu = kini
	kini = t
	badan.global_transform = t

func titik(lokal: Vector3) -> Vector3:
	return kini * lokal

func lokal(dunia: Vector3) -> Vector3:
	return kini.affine_inverse() * dunia

func maju() -> Vector3:
	return kini.basis.z.normalized()

func yaw() -> float:
	var z := kini.basis.z
	return atan2(z.x, z.z)

func di_atas_kapal(dunia: Vector3) -> bool:
	var p := lokal(dunia)
	return p.z > BURITAN - 0.5 and p.z < HALUAN + 0.5 and absf(p.x) < lebar_di(p.z) + 0.6 and p.y > PALKA_Y - 1.5 and p.y < KABIN_ATAP + 3.0

func batasi(dunia: Vector3) -> Vector3:
	var p := lokal(dunia)
	p.z = clampf(p.z, BURITAN + 0.6, HALUAN - 1.2)
	var w := maxf(lebar_di(p.z) - 0.55, 0.3)
	if p.y < DEK_Y - 0.8:
		w = minf(w, PALKA_X - 0.4)
		p.z = clampf(p.z, PALKA_Z0 + 0.45, PALKA_Z1 - 0.45)
	p.x = clampf(p.x, -w, w)
	return titik(p)

func atur_layar(i: int, f: float) -> void:
	if i < 0 or i >= layar_kain.size():
		return
	naik_layar[i] = clampf(f, 0.0, 1.0)

func _process(dt: float) -> void:
	waktu += dt
	var f := Engine.get_physics_interpolation_fraction()
	var t := lalu.interpolate_with(kini, f) if lalu.origin.distance_squared_to(kini.origin) < 100.0 else kini
	var g := Basis(Vector3(0, 0, 1), sin(waktu * 0.9) * 0.02 * goyang) * Basis(Vector3(1, 0, 0), sin(waktu * 0.7 + 1.0) * 0.012 * goyang)
	visual.global_transform = Transform3D(t.basis * g, t.origin)
	for i in layar_kain.size():
		var s := layar_kain[i]
		var sy := lerpf(0.06, 1.0, naik_layar[i])
		s.scale.y = lerpf(s.scale.y, sy, 1.0 - exp(-3.0 * dt))
		s.visible = s.scale.y > 0.08 or naik_layar[i] > 0.0
	if bendera != null:
		bendera.rotation.y = sin(waktu * 5.0) * 0.18

func _kotak(pos: Vector3, ukuran: Vector3, basis := Basis()) -> void:
	var cs := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = ukuran
	cs.shape = b
	cs.transform = Transform3D(basis, pos)
	badan.add_child(cs)

func _bangun_tabrakan() -> void:
	var tebal := 0.3
	var y := DEK_Y - tebal / 2.0
	_kotak(Vector3(0, y, (LUBANG_Z1 + HALUAN) / 2.0), Vector3(LEBAR * 2.0, tebal, HALUAN - LUBANG_Z1))
	_kotak(Vector3(0, y, (BURITAN + LUBANG_Z0) / 2.0), Vector3(LEBAR * 2.0, tebal, LUBANG_Z0 - BURITAN))
	for s: float in [-1.0, 1.0]:
		_kotak(Vector3(s * (LUBANG_X + LEBAR) / 2.0, y, (LUBANG_Z0 + LUBANG_Z1) / 2.0), Vector3(LEBAR - LUBANG_X, tebal, LUBANG_Z1 - LUBANG_Z0))
		_kotak(Vector3(s * (LUBANG_X + 0.1), DEK_Y + 0.45, (LUBANG_Z0 + LUBANG_Z1) / 2.0), Vector3(0.2, 0.9, LUBANG_Z1 - LUBANG_Z0))
	_kotak(Vector3(0, DEK_Y + 0.45, LUBANG_Z0 - 0.1), Vector3(LUBANG_X * 2.0 + 0.4, 0.9, 0.2))
	var turun := Vector2(LUBANG_Z1 - LUBANG_Z0, DEK_Y - PALKA_Y)
	var miring := atan2(turun.y, turun.x)
	var tengah := Vector3(0, (DEK_Y + PALKA_Y) / 2.0 - 0.15, (LUBANG_Z0 + LUBANG_Z1) / 2.0)
	_kotak(tengah, Vector3(LUBANG_X * 2.0, 0.3, turun.length() + 0.3), Basis(Vector3(1, 0, 0), -miring))
	_kotak(Vector3(0, PALKA_Y - 0.15, (PALKA_Z0 + PALKA_Z1) / 2.0), Vector3(PALKA_X * 2.0, 0.3, PALKA_Z1 - PALKA_Z0))
	for s: float in [-1.0, 1.0]:
		_kotak(Vector3(s * (PALKA_X + 0.1), (PALKA_Y + DEK_Y) / 2.0, (PALKA_Z0 + PALKA_Z1) / 2.0), Vector3(0.2, DEK_Y - PALKA_Y, PALKA_Z1 - PALKA_Z0))
	_kotak(Vector3(0, (PALKA_Y + DEK_Y) / 2.0, PALKA_Z0 - 0.1), Vector3(PALKA_X * 2.0, DEK_Y - PALKA_Y, 0.2))
	_kotak(Vector3(0, (PALKA_Y + DEK_Y) / 2.0, PALKA_Z1 + 0.1), Vector3(PALKA_X * 2.0, DEK_Y - PALKA_Y, 0.2))
	var tepi := _garis_tepi()
	for i in tepi.size() - 1:
		var a: Vector3 = tepi[i]
		var b: Vector3 = tepi[i + 1]
		for s: float in [-1.0, 1.0]:
			var pa := Vector3(a.x * s, DEK_Y + 0.6, a.z)
			var pb := Vector3(b.x * s, DEK_Y + 0.6, b.z)
			var d := pb - pa
			_kotak((pa + pb) / 2.0, Vector3(0.25, 1.2, d.length() + 0.2), Basis(Vector3.UP, atan2(d.x, d.z)))
	_kotak(Vector3(0, (DEK_Y + KABIN_ATAP) / 2.0, BURITAN + 0.1), Vector3(LEBAR * 2.0, KABIN_ATAP - DEK_Y, 0.2))
	var lebar_kabin := lebar_di(KABIN_DEPAN) - 0.2
	for s: float in [-1.0, 1.0]:
		_kotak(Vector3(s * lebar_kabin, (DEK_Y + KABIN_ATAP) / 2.0, (BURITAN + KABIN_DEPAN) / 2.0), Vector3(0.2, KABIN_ATAP - DEK_Y, KABIN_DEPAN - BURITAN))
		var lebar_sisi := lebar_kabin - 0.85
		_kotak(Vector3(s * (0.85 + lebar_sisi / 2.0), (DEK_Y + KABIN_ATAP) / 2.0, KABIN_DEPAN), Vector3(lebar_sisi, KABIN_ATAP - DEK_Y, 0.2))
	_kotak(Vector3(0, DEK_Y + 2.3 + (KABIN_ATAP - DEK_Y - 2.3) / 2.0, KABIN_DEPAN), Vector3(1.8, KABIN_ATAP - DEK_Y - 2.3, 0.2))
	_kotak(Vector3(0, KABIN_ATAP + 0.1, (BURITAN + KABIN_DEPAN) / 2.0), Vector3(LEBAR * 2.0, 0.2, KABIN_DEPAN - BURITAN))
	_kotak(MEJA_PETA + Vector3(0, 0.5, 0), Vector3(1.7, 1.0, 1.0))
	_kotak(KEMUDI + Vector3(0, 0.55, 0), Vector3(0.5, 1.1, 0.5))
	for z: float in TIANG:
		var cs := CollisionShape3D.new()
		var c := CylinderShape3D.new()
		c.radius = 0.24
		c.height = 12.0
		cs.shape = c
		cs.position = Vector3(0, DEK_Y + 6.0, z)
		badan.add_child(cs)

func _garis_tepi() -> Array:
	var hasil: Array = []
	var z := KABIN_DEPAN
	while z < 4.9:
		hasil.append(Vector3(lebar_di(z) - 0.12, 0, z))
		z += 12.5 / 3.0
	for i in 7:
		var zz := lerpf(5.0, HALUAN - 0.3, float(i) / 6.0)
		hasil.append(Vector3(maxf(lebar_di(zz) - 0.12, 0.05), 0, zz))
	return hasil

func _bangun_lambung() -> void:
	var st := Rakit.baru()
	var tingkat := [1.0, 0.82, 0.76, 0.62, 0.42, 0.24, 0.1, 0.0]
	var lebar_f := [1.0, 0.99, 0.98, 0.95, 0.85, 0.62, 0.32, 0.0]
	var z := BURITAN
	var stasiun: Array = []
	while z <= HALUAN + 0.01:
		var w := maxf(lebar_di(z), 0.04)
		var atas := tinggi_sisi(z)
		var lunas := lerpf(-1.6, -0.4, clampf((z - 8.0) / 6.0, 0.0, 1.0))
		var cincin: Array = []
		for k in tingkat.size():
			var yy := lerpf(lunas, atas, tingkat[k])
			cincin.append(Vector3(w * lebar_f[k], yy, z))
		stasiun.append(cincin)
		z += 1.0 if z < HALUAN - 1.5 else 0.5
	for i in stasiun.size() - 1:
		var c0: Array = stasiun[i]
		var c1: Array = stasiun[i + 1]
		for k in c0.size() - 1:
			var p0: Vector3 = c0[k]
			var p1: Vector3 = c1[k]
			var p2: Vector3 = c1[k + 1]
			var p3: Vector3 = c0[k + 1]
			var my := (p0.y + p3.y) / 2.0
			var warna := KAYU
			if k == 0:
				warna = KRIM
			elif k == 1:
				warna = MERAH
			elif my < 0.15:
				warna = KAYU_TUA
			elif k % 2 == 1:
				warna = KAYU.lightened(0.06)
			for s: float in [-1.0, 1.0]:
				var a := Vector3(p0.x * s, p0.y, p0.z)
				var b := Vector3(p1.x * s, p1.y, p1.z)
				var c := Vector3(p2.x * s, p2.y, p2.z)
				var d := Vector3(p3.x * s, p3.y, p3.z)
				Rakit.segi4(st, a, b, c, d, Vector3(s, 0, 0), warna)
	var buritan: Array = stasiun[0]
	for k in buritan.size() - 1:
		var a: Vector3 = buritan[k]
		var b: Vector3 = buritan[k + 1]
		Rakit.segi4(st, a, Vector3(-a.x, a.y, a.z), Vector3(-b.x, b.y, b.z), b, Vector3(0, 0, -1), KRIM if k == 0 else (MERAH if k == 1 else KAYU))
	Rakit.balok(st, Vector3(0, tinggi_sisi(HALUAN) - 0.3, HALUAN - 0.5), Vector3(0, tinggi_sisi(HALUAN) + 1.0, HALUAN + 6.5), 0.22, 0.22, KAYU_TUA, Vector3.RIGHT)
	Rakit.pasang(visual, st, Rakit.bahan_warna(0.75))

func _bangun_dek() -> void:
	var st := Rakit.baru()
	var y := DEK_Y - 0.05
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, y, (LUBANG_Z1 + 5.0) / 2.0)), Vector3(LEBAR * 2.0 - 0.1, 0.1, 5.0 - LUBANG_Z1), KAYU_DEK)
	var zb := 5.0
	while zb < HALUAN - 0.01:
		var zc := minf(zb + 0.5, HALUAN)
		var w0 := lebar_di(zb) - 0.03
		var w1 := maxf(lebar_di(zc) - 0.03, 0.0)
		Rakit.segi4(st, Vector3(-w0, DEK_Y, zb), Vector3(w0, DEK_Y, zb), Vector3(w1, DEK_Y, zc), Vector3(-w1, DEK_Y, zc), Vector3.UP, KAYU_DEK)
		zb += 0.5
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, y, (BURITAN + LUBANG_Z0) / 2.0)), Vector3(LEBAR * 2.0 - 0.6, 0.1, LUBANG_Z0 - BURITAN), KAYU_DEK)
	for s: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (LUBANG_X + LEBAR) / 2.0, y, (LUBANG_Z0 + LUBANG_Z1) / 2.0)), Vector3(LEBAR - LUBANG_X - 0.05, 0.1, LUBANG_Z1 - LUBANG_Z0), KAYU_DEK)
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (LUBANG_X + 0.1), DEK_Y + 0.4, (LUBANG_Z0 + LUBANG_Z1) / 2.0)), Vector3(0.2, 0.8, LUBANG_Z1 - LUBANG_Z0), KAYU)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y + 0.4, LUBANG_Z0 - 0.1)), Vector3(LUBANG_X * 2.0 + 0.4, 0.8, 0.2), KAYU)
	var turun := Vector2(LUBANG_Z1 - LUBANG_Z0, DEK_Y - PALKA_Y)
	var miring := atan2(turun.y, turun.x)
	var anak := int(turun.length() / 0.32)
	for i in anak:
		var u := (float(i) + 0.5) / float(anak)
		var p := Vector3(0, lerpf(DEK_Y, PALKA_Y, u) - 0.06, lerpf(LUBANG_Z1, LUBANG_Z0, u))
		Rakit.kotak(st, Transform3D(Basis(), p), Vector3(LUBANG_X * 2.0 - 0.1, 0.1, 0.34), KAYU_MUDA if i % 2 == 0 else KAYU_DEK)
	Rakit.kotak(st, Transform3D(Basis(Vector3(1, 0, 0), -miring), Vector3(0, (DEK_Y + PALKA_Y) / 2.0 - 0.3, (LUBANG_Z0 + LUBANG_Z1) / 2.0)), Vector3(LUBANG_X * 2.0, 0.2, turun.length()), KAYU_TUA)
	var dinding := Color("a07850")
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, PALKA_Y - 0.05, (PALKA_Z0 + PALKA_Z1) / 2.0)), Vector3(PALKA_X * 2.0, 0.1, PALKA_Z1 - PALKA_Z0), KAYU_MUDA)
	for s: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (PALKA_X + 0.05), (PALKA_Y + DEK_Y) / 2.0, (PALKA_Z0 + PALKA_Z1) / 2.0)), Vector3(0.1, DEK_Y - PALKA_Y, PALKA_Z1 - PALKA_Z0), dinding)
	for zz: float in [PALKA_Z0 - 0.05, PALKA_Z1 + 0.05]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, (PALKA_Y + DEK_Y) / 2.0, zz)), Vector3(PALKA_X * 2.0, DEK_Y - PALKA_Y, 0.1), dinding)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y - 0.32, (PALKA_Z0 + PALKA_Z1) / 2.0)), Vector3(PALKA_X * 2.0, 0.04, PALKA_Z1 - PALKA_Z0), Color("8a6440"))
	var z := PALKA_Z0 + 0.6
	while z < PALKA_Z1:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y - 0.4, z)), Vector3(PALKA_X * 2.0, 0.16, 0.18), KAYU_TUA)
		z += 1.6
	var tepi := _garis_tepi()
	for i in tepi.size() - 1:
		var a: Vector3 = tepi[i]
		var b: Vector3 = tepi[i + 1]
		for s: float in [-1.0, 1.0]:
			var ya := tinggi_sisi(a.z)
			var yb := tinggi_sisi(b.z)
			var pa := Vector3(a.x * s, ya + 0.95, a.z)
			var pb := Vector3(b.x * s, yb + 0.95, b.z)
			Rakit.balok(st, pa, pb, 0.14, 0.12, KAYU_TUA, Vector3.UP)
			var langkah := maxi(int(pa.distance_to(pb) / 1.1), 1)
			for j in langkah:
				var u := float(j) / float(langkah)
				var q := pa.lerp(pb, u)
				Rakit.balok(st, Vector3(q.x, lerpf(ya, yb, u) - 0.1, q.z), q, 0.08, 0.08, KAYU, Vector3.RIGHT)
	for lampu: Vector3 in [Vector3(-2.3, DEK_Y - 0.55, -1.0), Vector3(2.3, DEK_Y - 0.55, 2.5), Vector3(-2.3, DEK_Y - 0.55, -5.5)]:
		Rakit.kotak(st, Transform3D(Basis(), lampu), Vector3(0.22, 0.3, 0.22), Color("ffd27a"))
	Rakit.pasang(visual, st, Rakit.bahan_warna(0.85))
	var nyala := StandardMaterial3D.new()
	nyala.albedo_color = Color("ffd88a")
	nyala.emission_enabled = true
	nyala.emission = Color("ffb64a")
	nyala.emission_energy_multiplier = 2.2
	var sl := Rakit.baru()
	for lampu: Vector3 in [Vector3(-2.3, DEK_Y - 0.55, -1.0), Vector3(2.3, DEK_Y - 0.55, 2.5), Vector3(-2.3, DEK_Y - 0.55, -5.5), Vector3(2.2, DEK_Y + 1.9, -10.5), Vector3(-2.2, DEK_Y + 1.9, -10.5)]:
		Rakit.kotak(sl, Transform3D(Basis(), lampu), Vector3(0.16, 0.22, 0.16), Color.WHITE)
	Rakit.pasang(visual, sl, nyala)

func _bangun_kabin() -> void:
	var st := Rakit.baru()
	var lk := lebar_di(KABIN_DEPAN) - 0.2
	var tinggi := KABIN_ATAP - DEK_Y
	var dinding := Color("e9dcc0")
	var bingkai := Color("7a4e2a")
	for s: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * lk, DEK_Y + tinggi / 2.0, (BURITAN + KABIN_DEPAN) / 2.0)), Vector3(0.2, tinggi, KABIN_DEPAN - BURITAN), dinding)
		var ls := lk - 0.85
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (0.85 + ls / 2.0), DEK_Y + tinggi / 2.0, KABIN_DEPAN)), Vector3(ls, tinggi, 0.2), dinding)
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (lk + 0.12), DEK_Y + 1.7, -10.2)), Vector3(0.06, 0.8, 1.6), Color("6fb7d8"))
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (lk + 0.14), DEK_Y + 1.7, -10.2)), Vector3(0.05, 0.95, 0.08), bingkai)
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * 0.9, DEK_Y + tinggi / 2.0, KABIN_DEPAN + 0.12)), Vector3(0.14, tinggi, 0.08), bingkai)
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * 2.0, DEK_Y + 1.7, KABIN_DEPAN + 0.12)), Vector3(0.9, 0.7, 0.06), Color("6fb7d8"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y + tinggi / 2.0, BURITAN + 0.1)), Vector3(lk * 2.0, tinggi, 0.2), dinding)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y + 2.3 + (tinggi - 2.3) / 2.0, KABIN_DEPAN)), Vector3(1.8, tinggi - 2.3, 0.2), dinding)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y + 2.35, KABIN_DEPAN + 0.12)), Vector3(1.9, 0.12, 0.1), bingkai)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, KABIN_ATAP + 0.1, (BURITAN + KABIN_DEPAN) / 2.0 - 0.1)), Vector3(lk * 2.0 + 0.6, 0.2, KABIN_DEPAN - BURITAN + 0.8), KAYU)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, KABIN_ATAP + 0.32, (BURITAN + KABIN_DEPAN) / 2.0)), Vector3(lk * 2.0 - 0.6, 0.25, KABIN_DEPAN - BURITAN - 1.0), KAYU_TUA)
	Rakit.kotak(st, Transform3D(Basis(), MEJA_PETA + Vector3(0, 0.9, 0)), Vector3(1.7, 0.12, 1.0), KAYU_MUDA)
	for sx: float in [-0.7, 0.7]:
		for sz: float in [-0.4, 0.4]:
			Rakit.kotak(st, Transform3D(Basis(), MEJA_PETA + Vector3(sx, 0.42, sz)), Vector3(0.1, 0.84, 0.1), KAYU_TUA)
	Rakit.kotak(st, Transform3D(Basis(Vector3.UP, 0.08), MEJA_PETA + Vector3(0, 0.97, 0)), Vector3(1.3, 0.02, 0.8), Color("e8d6a4"))
	Rakit.kotak(st, Transform3D(Basis(), MEJA_PETA + Vector3(0.1, 0.985, 0.05)), Vector3(0.5, 0.012, 0.32), Color("6ba86a"))
	Rakit.kotak(st, Transform3D(Basis(), MEJA_PETA + Vector3(-0.3, 0.985, -0.2)), Vector3(0.6, 0.012, 0.25), Color("5aa0c8"))
	Rakit.tabung(st, [MEJA_PETA + Vector3(0.45, 0.96, 0.25), MEJA_PETA + Vector3(0.45, 1.02, 0.25)], [0.14, 0.14], 12, Color("c9a227"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y + 1.6, BURITAN + 0.25)), Vector3(2.2, 1.3, 0.06), Color("d8c08a"))
	Rakit.tabung(st, [KEMUDI + Vector3(0, 0, 0), KEMUDI + Vector3(0, 1.1, 0)], [0.16, 0.12], 8, KAYU_TUA)
	var roda := KEMUDI + Vector3(0, 1.35, 0.25)
	for i in 8:
		var a := float(i) * TAU / 8.0
		var arah := Vector3(cos(a), sin(a), 0)
		Rakit.balok(st, roda, roda + arah * 0.72, 0.06, 0.06, KAYU_MUDA, Vector3(0, 0, 1))
	Rakit.tabung(st, [roda + Vector3(0, 0, -0.05), roda + Vector3(0, 0, 0.05)], [0.55, 0.55], 16, KAYU)
	Rakit.pasang(visual, st, Rakit.bahan_warna(0.8))

func _bangun_tiang() -> void:
	var st := Rakit.baru()
	var tinggi_tiang := [22.0, 19.0]
	for i in TIANG.size():
		var z: float = TIANG[i]
		var dasar := DEK_Y if z > KABIN_DEPAN else KABIN_ATAP
		Rakit.tabung(st, [Vector3(0, dasar - 0.2, z), Vector3(0, tinggi_tiang[i], z)], [0.24, 0.14], 10, KAYU_MUDA)
		Rakit.balok(st, Vector3(0, 8.2 + float(i) * 0.4, z), Vector3(0, 8.2 + float(i) * 0.4, z - 6.2), 0.14, 0.14, KAYU, Vector3.UP)
		Rakit.balok(st, Vector3(0, 16.5 - float(i) * 1.5, z), Vector3(0, 17.8 - float(i) * 1.5, z - 6.0), 0.12, 0.12, KAYU, Vector3.UP)
		for s: float in [-1.0, 1.0]:
			var kaki := Vector3(s * (lebar_di(z - 1.0) - 0.15), DEK_Y + 0.9, z - 1.0)
			Rakit.balok(st, kaki, Vector3(0, tinggi_tiang[i] - 1.0, z), 0.04, 0.04, Color("3b3024"), Vector3(0, 0, 1))
	Rakit.balok(st, Vector3(0, 21.0, TIANG[0]), Vector3(0, tinggi_sisi(HALUAN) + 1.0, HALUAN + 6.4), 0.04, 0.04, Color("3b3024"), Vector3.RIGHT)
	Rakit.balok(st, Vector3(0, 18.0, TIANG[1]), Vector3(0, 20.5, TIANG[0]), 0.04, 0.04, Color("3b3024"), Vector3.RIGHT)
	Rakit.pasang(visual, st, Rakit.bahan_warna(0.85))
	var kain := Rakit.bahan_warna(0.95, true)
	var rancangan := [
		[[Vector3(0, 16.3, TIANG[0] - 0.3), Vector3(0, 17.6, TIANG[0] - 6.0), Vector3(0, 8.4, TIANG[0] - 6.0), Vector3(0, 8.4, TIANG[0] - 0.3)]],
		[[Vector3(0, 14.8, TIANG[1] - 0.3), Vector3(0, 16.1, TIANG[1] - 5.8), Vector3(0, 8.8, TIANG[1] - 5.8), Vector3(0, 8.8, TIANG[1] - 0.3)]],
		[[Vector3(0, 20.6, TIANG[0] + 0.4), Vector3(0, 8.6, TIANG[0] + 1.0), Vector3(0, 8.2, HALUAN - 0.5)]],
		[[Vector3(0, 21.0, TIANG[0] + 0.6), Vector3(0, 8.8, HALUAN), Vector3(0, tinggi_sisi(HALUAN) + 1.3, HALUAN + 6.0)]],
	]
	for r in rancangan:
		var titik_layar: Array = r[0]
		var puncak := -INF
		for p: Vector3 in titik_layar:
			puncak = maxf(puncak, p.y)
		var mi := MeshInstance3D.new()
		var sl := Rakit.baru()
		var lokal_titik: Array = []
		for p: Vector3 in titik_layar:
			lokal_titik.append(p - Vector3(0, puncak, 0))
		var tengah := Vector3.ZERO
		for p: Vector3 in lokal_titik:
			tengah += p
		tengah /= float(lokal_titik.size())
		for k in range(1, lokal_titik.size() - 1):
			var a: Vector3 = lokal_titik[0]
			var b: Vector3 = lokal_titik[k]
			var c: Vector3 = lokal_titik[k + 1]
			var ab := (a + b) / 2.0 + Vector3(0.35, 0, 0)
			var bc := (b + c) / 2.0 + Vector3(0.35, 0, 0)
			var ca := (c + a) / 2.0 + Vector3(0.35, 0, 0)
			for tri in [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]:
				Rakit.segi3(sl, tri[0], tri[1], tri[2], Vector3(1, 0, 0), KAIN)
		mi.mesh = sl.commit()
		mi.material_override = kain
		mi.position = Vector3(0, puncak, 0)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		visual.add_child(mi)
		layar_kain.append(mi)
		naik_layar.append(1.0)
	bendera = MeshInstance3D.new()
	var bf := Rakit.baru()
	Rakit.kotak(bf, Transform3D(Basis(), Vector3(0, 0.25, -0.6)), Vector3(0.03, 0.5, 1.2), MERAH)
	Rakit.kotak(bf, Transform3D(Basis(), Vector3(0, -0.25, -0.6)), Vector3(0.03, 0.5, 1.2), Color.WHITE)
	bendera.mesh = bf.commit()
	bendera.material_override = Rakit.bahan_warna(0.9)
	bendera.position = Vector3(0, 21.6, TIANG[0])
	visual.add_child(bendera)
