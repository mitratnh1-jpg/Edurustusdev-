class_name KapalPinisi
extends Node3D

const DEK_Y := 4.2
const PALKA_Y := 0.5
const BURITAN := -13.0
const HALUAN := 14.0
const LEBAR := 4.4
const LEBAR_BURITAN := 4.0
const KABIN_DEPAN := -7.5
const KABIN_ATAP := 6.95
const LUBANG_X := 1.4
const LUBANG_Z0 := -4.5
const LUBANG_Z1 := 1.0
const PALKA_Z0 := -11.0
const PALKA_Z1 := 4.5
const PALKA_X := 3.5
const BALOK_PALKA := DEK_Y - 0.48
const NAIK_TIANG := DEK_Y - 3.4
const TIANG := [6.0, -5.8]
const KEMUDI := Vector3(2.3, DEK_Y, -5.7)
const LENTERA := [Vector3(-2.7, DEK_Y - 0.62, -1.0), Vector3(2.7, DEK_Y - 0.62, 2.7), Vector3(-2.7, DEK_Y - 0.62, -6.2), Vector3(2.7, DEK_Y - 0.62, -8.8), Vector3(2.2, DEK_Y + 2.1, -10.5), Vector3(-2.2, DEK_Y + 2.1, -10.5)]
const MEJA_PETA := Vector3(0.0, DEK_Y, -11.0)
const PAPAN := 0.5
const TETES := 0.35
const SERAMBI := 0.3
const TEBAL_SISI := 0.2
const KACA := Color(0.435, 0.718, 0.847, 0.2)
const KAYU := Color("5b3a22")
const KAYU_TUA := Color("3a2616")
const KAYU_MUDA := Color("b88a57")
const KAYU_DEK := Color("c49a66")
const KRIM := Color("efe4c8")
const MERAH := Color("c81e1e")
const KAIN := Color("f3ead2")

var badan: AnimatableBody3D
var badan_tiang: AnimatableBody3D
var badan_tipis: AnimatableBody3D
var visual: Node3D
var lalu := Transform3D.IDENTITY
var kini := Transform3D.IDENTITY
var layar_kain: Array[MeshInstance3D] = []
var naik_layar: Array[float] = []
var goyang := 0.0
var miring := 0.0
var dasar_tampil := Transform3D.IDENTITY
var waktu := 0.0
var bendera: MeshInstance3D

func _ready() -> void:
	process_priority = 10
	badan = _buat_badan("BadanKapal")
	badan_tiang = _buat_badan("BadanTiang")
	badan_tipis = _buat_badan("BadanTipis", Penghalang.LAPIS)
	visual = Node3D.new()
	visual.name = "VisualKapal"
	visual.top_level = true
	add_child(visual)
	_bangun_tabrakan()
	var st := Rakit.baru()
	_bangun_lambung(st)
	_bangun_dek(st)
	_bangun_kabin(st)
	_bangun_tiang(st)
	_bangun_isi_palka(st)
	Rakit.pasang(visual, st, BahanAlam.kayu(0.8))

func _buat_badan(nama: String, lapis := 6) -> AnimatableBody3D:
	var b := AnimatableBody3D.new()
	b.name = nama
	b.sync_to_physics = false
	b.collision_layer = 0
	b.set_collision_layer_value(lapis, true)
	b.collision_mask = 0
	add_child(b)
	b.top_level = true
	return b

func ramah_kamera(k: KameraJalan) -> void:
	k.sempit = true
	k.ruang = ruang_kamera
	k.goyang = ikut_goyang
	k.abaikan = [badan_tiang.get_rid()]
	k.tiang = func() -> Array: return TIANG.map(func(z: float) -> Vector3: return titik(Vector3(0, DEK_Y, z)))

func di_palka(p: Vector3) -> bool:
	return absf(p.x) < PALKA_X + 0.1 and p.z > PALKA_Z0 - 0.1 and p.z < PALKA_Z1 + 0.1 and p.y < DEK_Y - 0.2

func di_kabin(p: Vector3) -> bool:
	return p.z > BURITAN and p.z < KABIN_DEPAN and p.y > DEK_Y - 0.3 and p.y < KABIN_ATAP and absf(p.x) < lebar_di(KABIN_DEPAN)

func keteduhan(titik_dunia: Vector3) -> float:
	var p := visual.global_transform.affine_inverse() * titik_dunia
	if p.y < DEK_Y - 0.2 and p.z > BURITAN and p.z < HALUAN and absf(p.x) < LEBAR:
		return 1.0
	return 0.75 if di_kabin(p) else 0.0

static func bahan_hujan() -> ShaderMaterial:
	var m := BahanAlam._buat("hujan_kapal", "shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never;
uniform mat4 ke_kapal;
uniform vec4 kabin;
uniform vec4 lambung;
uniform vec2 atap;
uniform vec4 warna : source_color;
void vertex() {
	vec3 pusat = (ke_kapal * vec4(MODEL_MATRIX[3].xyz, 1.0)).xyz;
	float sisi = abs(pusat.x);
	float di_kabin = step(kabin.x, pusat.z) * step(pusat.z, kabin.y) * step(sisi, kabin.z) * step(pusat.y, atap.x);
	float di_lambung = step(lambung.x, pusat.z) * step(pusat.z, lambung.y) * step(sisi, lambung.z) * step(pusat.y, atap.y);
	float jatuh = 1.0 - max(di_kabin, di_lambung);
	vec3 kanan = normalize(cross(vec3(0.0, 1.0, 0.0), INV_VIEW_MATRIX[2].xyz));
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(vec4(kanan, 0.0), vec4(0.0, 1.0, 0.0, 0.0), vec4(cross(kanan, vec3(0.0, 1.0, 0.0)), 0.0), MODEL_MATRIX[3]);
	VERTEX *= jatuh;
}
void fragment() {
	ALBEDO = warna.rgb;
	ALPHA = warna.a;
}
")
	m.set_shader_parameter("kabin", Vector4(BURITAN, KABIN_DEPAN + SERAMBI, lebar_di(KABIN_DEPAN) + 0.2, 0.0))
	m.set_shader_parameter("lambung", Vector4(BURITAN, HALUAN - 3.0, LEBAR, 0.0))
	m.set_shader_parameter("atap", Vector2(KABIN_ATAP + TETES, DEK_Y + TETES))
	m.set_shader_parameter("warna", Color(0.8, 0.85, 0.95, 0.45))
	return m

func ruang_kamera(fokus: Vector3) -> Dictionary:
	var p := lokal(fokus)
	var y := p.y - KameraJalan.TINGGI_SASARAN
	if p.z > BURITAN and p.z < KABIN_DEPAN and y > DEK_Y - 0.3 and absf(p.x) < lebar_di(KABIN_DEPAN):
		return {"dalam": 0.0, "atap": INF, "tutup": true}
	if not di_palka(Vector3(p.x, y, p.z)):
		return {}
	var dalam := smoothstep(DEK_Y - 0.2, DEK_Y - 1.5, y)
	var atap := p.y + lerpf(1.9, 0.5, dalam)
	if y < DEK_Y - 1.5:
		atap = lerpf(DEK_Y + 0.55, DEK_Y - 0.4, clampf((DEK_Y - 1.5 - y) / 0.9, 0.0, 1.0))
	return {"dalam": dalam, "atap": fokus.y + atap - p.y, "tutup": y < DEK_Y - 1.2}

func ikut_goyang(t: Transform3D) -> Transform3D:
	return visual.global_transform * dasar_tampil.affine_inverse() * t

static func lebar_di(z: float) -> float:
	if z <= 5.0:
		return lerpf(LEBAR_BURITAN, LEBAR, clampf((z - BURITAN) / 4.0, 0.0, 1.0))
	var u := clampf((z - 5.0) / (HALUAN - 5.0), 0.0, 1.0)
	return LEBAR * sqrt(maxf(1.0 - u * u, 0.0))

static func tinggi_sisi(z: float) -> float:
	var u := maxf((z - 6.0) / 8.0, 0.0)
	return DEK_Y + 0.1 + 0.9 * u * u

func tempatkan(t: Transform3D) -> void:
	lalu = t
	kini = t
	dasar_tampil = t
	badan.global_transform = t
	badan_tiang.global_transform = t
	badan_tipis.global_transform = t
	visual.global_transform = t

func gerak_ke(t: Transform3D) -> void:
	lalu = kini
	kini = t
	badan.global_transform = t
	badan_tiang.global_transform = t
	badan_tipis.global_transform = t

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
	dasar_tampil = t
	var g := Basis(Vector3(0, 0, 1), sin(waktu * 0.9) * 0.02 * goyang + miring) * Basis(Vector3(1, 0, 0), sin(waktu * 0.7 + 1.0) * 0.012 * goyang)
	visual.global_transform = Transform3D(t.basis * g, t.origin)
	for i in layar_kain.size():
		var s := layar_kain[i]
		var sy := lerpf(0.06, 1.0, naik_layar[i])
		s.scale.y = lerpf(s.scale.y, sy, 1.0 - exp(-3.0 * dt))
		s.visible = s.scale.y > 0.08 or naik_layar[i] > 0.0
	if bendera != null:
		bendera.rotation.y = sin(waktu * 5.0) * 0.18

func _kotak(pos: Vector3, ukuran: Vector3, basis := Basis()) -> CollisionShape3D:
	var cs := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = ukuran
	cs.shape = b
	cs.transform = Transform3D(basis, pos)
	badan.add_child(cs)
	return cs

func padat(pos: Vector3, ukuran: Vector3) -> CollisionShape3D:
	return Penghalang.kotak(badan_tipis, Transform3D(Basis(), pos + Vector3.UP * ukuran.y / 2.0), ukuran)

func padat_orang(pos: Vector3) -> CollisionShape3D:
	return Penghalang.tabung(badan_tipis, pos, 0.34, 1.9)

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
	var anak := int(turun.length() / 0.32)
	var naik := turun.y / float(anak)
	KarakterJalan.tandai_tangga(badan, Transform3D(Basis(Vector3(-1, 0, 0), Vector3.UP, Vector3(0, 0, -1)), Vector3(0, DEK_Y, LUBANG_Z1)), LUBANG_X * 2.0, turun.x / float(anak), naik, anak, naik * 0.5 - 0.01)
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
		badan_tiang.add_child(cs)

func _garis_tepi() -> Array:
	var hasil: Array = []
	var z := KABIN_DEPAN
	while z < 4.9:
		hasil.append(Vector3(lebar_di(z) - 0.12, 0, z))
		z += 12.5 / 3.0
	for i in 10:
		var zz := 5.0 + (HALUAN - 5.0) * sin(deg_to_rad(84.0) * float(i) / 9.0)
		hasil.append(Vector3(maxf(lebar_di(zz) - 0.12, 0.05), 0, zz))
	return hasil

func _bangun_lambung(st: SurfaceTool) -> void:
	var tingkat := [1.0, 0.82, 0.76, 0.62, 0.42, 0.24, 0.1, 0.0]
	var lebar_f := [1.0, 0.99, 0.985, 0.97, 0.92, 0.72, 0.38, 0.0]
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
		z += 1.0 if z < 5.0 else 0.5
	for i in stasiun.size() - 1:
		var c0: Array = stasiun[i]
		var c1: Array = stasiun[i + 1]
		for k in c0.size() - 1:
			var p0: Vector3 = c0[k]
			var p1: Vector3 = c1[k]
			var p2: Vector3 = c1[k + 1]
			var p3: Vector3 = c0[k + 1]
			var my := (p0.y + p3.y) / 2.0
			var warna := Color(KAYU, PAPAN)
			if k == 0:
				warna = KRIM
			elif k == 1:
				warna = MERAH
			elif my < 0.15:
				warna = Color(KAYU_TUA, PAPAN)
			for s: float in [-1.0, 1.0]:
				var a := Vector3(p0.x * s, p0.y, p0.z)
				var b := Vector3(p1.x * s, p1.y, p1.z)
				var c := Vector3(p2.x * s, p2.y, p2.z)
				var d := Vector3(p3.x * s, p3.y, p3.z)
				Rakit.segi4(st, a, b, c, d, Vector3(s, 0, 0), warna, [Vector2(a.z, a.y), Vector2(b.z, b.y), Vector2(c.z, c.y), Vector2(d.z, d.y)])
	for i in stasiun.size() - 1:
		var p: Vector3 = stasiun[i][0]
		var q: Vector3 = stasiun[i + 1][0]
		var dp := maxf(p.x - TEBAL_SISI, 0.0)
		var dq := maxf(q.x - TEBAL_SISI, 0.0)
		for s: float in [-1.0, 1.0]:
			var a := Vector3(dp * s, p.y, p.z)
			var b := Vector3(dq * s, q.y, q.z)
			Rakit.segi4(st, Vector3(a.x, DEK_Y - 0.02, a.z), Vector3(b.x, DEK_Y - 0.02, b.z), b, a, Vector3(-s, 0, 0), Color(KAYU, PAPAN), [Vector2(p.z, DEK_Y), Vector2(q.z, DEK_Y), Vector2(q.z, q.y), Vector2(p.z, p.y)])
			Rakit.segi4(st, a, b, Vector3(q.x * s, q.y, q.z), Vector3(p.x * s, p.y, p.z), Vector3.UP, KAYU_TUA)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y + 0.38, HALUAN - 0.6)), Vector3(0.42, 0.8, 0.34), KAYU_TUA)
	var buritan: Array = stasiun[0]
	for k in buritan.size() - 1:
		var a: Vector3 = buritan[k]
		var b: Vector3 = buritan[k + 1]
		Rakit.segi4(st, a, Vector3(-a.x, a.y, a.z), Vector3(-b.x, b.y, b.z), b, Vector3(0, 0, -1), KRIM if k == 0 else (MERAH if k == 1 else Color(KAYU, PAPAN)), [Vector2(a.x, a.y), Vector2(-a.x, a.y), Vector2(-b.x, b.y), Vector2(b.x, b.y)])
	Rakit.balok(st, Vector3(0, tinggi_sisi(HALUAN) - 0.3, HALUAN - 0.5), Vector3(0, tinggi_sisi(HALUAN) + 1.0, HALUAN + 6.5), 0.22, 0.22, KAYU_TUA, Vector3.RIGHT)

func _lantai(st: SurfaceTool, x0: float, x1: float, z0: float, z1: float, y: float, warna: Color, arah := Vector3.UP) -> void:
	Rakit.segi4(st, Vector3(x0, y, z0), Vector3(x1, y, z0), Vector3(x1, y, z1), Vector3(x0, y, z1), arah, Color(warna, PAPAN), [Vector2(z0, x0), Vector2(z0, x1), Vector2(z1, x1), Vector2(z1, x0)])

func _bangun_dek(st: SurfaceTool) -> void:
	_lantai(st, -LEBAR + 0.05, LEBAR - 0.05, LUBANG_Z1, 5.0, DEK_Y, KAYU_DEK)
	var zb := 5.0
	while zb < HALUAN - 0.01:
		var zc := minf(zb + 0.5, HALUAN)
		var w0 := lebar_di(zb) - 0.03
		var w1 := maxf(lebar_di(zc) - 0.03, 0.0)
		Rakit.segi4(st, Vector3(-w0, DEK_Y, zb), Vector3(w0, DEK_Y, zb), Vector3(w1, DEK_Y, zc), Vector3(-w1, DEK_Y, zc), Vector3.UP, Color(KAYU_DEK, PAPAN), [Vector2(zb, -w0), Vector2(zb, w0), Vector2(zc, w1), Vector2(zc, -w1)])
		zb += 0.5
	_lantai(st, -LEBAR_BURITAN + 0.02, LEBAR_BURITAN - 0.02, BURITAN, KABIN_DEPAN, DEK_Y, KAYU_DEK)
	_lantai(st, -LEBAR + 0.05, LEBAR - 0.05, KABIN_DEPAN, LUBANG_Z0, DEK_Y, KAYU_DEK)
	for s: float in [-1.0, 1.0]:
		_lantai(st, minf(s * LUBANG_X, s * (LEBAR - 0.05)), maxf(s * LUBANG_X, s * (LEBAR - 0.05)), LUBANG_Z0, LUBANG_Z1, DEK_Y, KAYU_DEK)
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
	var dinding := Color("a07850", PAPAN)
	_lantai(st, -PALKA_X - 0.1, PALKA_X + 0.1, PALKA_Z0 - 0.1, PALKA_Z1 + 0.1, PALKA_Y, KAYU_MUDA)
	for s: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (PALKA_X + 0.05), (PALKA_Y + DEK_Y) / 2.0 - 0.05, (PALKA_Z0 + PALKA_Z1) / 2.0)), Vector3(0.1, DEK_Y - PALKA_Y + 0.02, PALKA_Z1 - PALKA_Z0 + 0.2), dinding)
	for zz: float in [PALKA_Z0 - 0.05, PALKA_Z1 + 0.05]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, (PALKA_Y + DEK_Y) / 2.0 - 0.05, zz)), Vector3(PALKA_X * 2.0 + 0.2, DEK_Y - PALKA_Y + 0.02, 0.1), dinding)
	var langit_palka := Color("8a6440")
	var y_langit := DEK_Y - 0.3
	_lantai(st, -PALKA_X, PALKA_X, PALKA_Z0, LUBANG_Z0, y_langit, langit_palka, Vector3.DOWN)
	_lantai(st, -PALKA_X, PALKA_X, LUBANG_Z1, PALKA_Z1, y_langit, langit_palka, Vector3.DOWN)
	for s: float in [-1.0, 1.0]:
		_lantai(st, minf(s * LUBANG_X, s * PALKA_X), maxf(s * LUBANG_X, s * PALKA_X), LUBANG_Z0, LUBANG_Z1, y_langit, langit_palka, Vector3.DOWN)
	var z := PALKA_Z0 + 0.6
	while z < PALKA_Z1:
		if z > LUBANG_Z0 - 0.1 and z < LUBANG_Z1 + 0.1:
			for s: float in [-1.0, 1.0]:
				Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (LUBANG_X + PALKA_X) / 2.0, DEK_Y - 0.4, z)), Vector3(PALKA_X - LUBANG_X, 0.16, 0.18), KAYU_TUA)
		else:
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
	var pucuk: Vector3 = tepi[tepi.size() - 1]
	var y_pucuk := tinggi_sisi(pucuk.z) + 0.95
	Rakit.balok(st, Vector3(-pucuk.x - 0.07, y_pucuk, pucuk.z), Vector3(pucuk.x + 0.07, y_pucuk, pucuk.z), 0.14, 0.12, KAYU_TUA, Vector3.UP)
	Rakit.balok(st, Vector3(0, y_pucuk - 1.05, pucuk.z), Vector3(0, y_pucuk + 0.12, pucuk.z), 0.16, 0.16, KAYU_TUA)
	var besi := Color("3a2f28")
	for lampu: Vector3 in LENTERA:
		var langit := Vector3(lampu.x, DEK_Y - 0.3 if lampu.y < DEK_Y else KABIN_ATAP, lampu.z)
		Rakit.balok(st, lampu + Vector3.UP * 0.2, langit, 0.02, 0.02, besi)
		Rakit.tabung(st, [lampu + Vector3.UP * 0.12, lampu + Vector3.UP * 0.22], [0.15, 0.03], 8, besi)
		Rakit.tabung(st, [lampu - Vector3.UP * 0.17, lampu - Vector3.UP * 0.12], [0.11, 0.12], 8, besi)
		for k in 4:
			var arah := Vector3(cos(PI / 2.0 * float(k) + PI / 4.0), 0, sin(PI / 2.0 * float(k) + PI / 4.0)) * 0.115
			Rakit.balok(st, lampu + arah - Vector3.UP * 0.13, lampu + arah + Vector3.UP * 0.13, 0.018, 0.018, besi)
		Rakit.tabung(st, [lampu - Vector3.UP * 0.12, lampu - Vector3.UP * 0.05, lampu + Vector3.UP * 0.06, lampu + Vector3.UP * 0.12], [0.07, 0.1, 0.1, 0.06], 10, Color("ffc266", 0.0))

func _bangun_isi_palka(st: SurfaceTool) -> void:
	var besi := Color("3a2f28")
	var tong := [Vector3(-2.95, PALKA_Y, 1.6), Vector3(-2.95, PALKA_Y, 0.6), Vector3(2.95, PALKA_Y, -10.4), Vector3(2.0, PALKA_Y, -10.45)]
	for t: Vector3 in tong:
		Rakit.putar(st, Transform3D(Basis(), t), [Vector2(0.33, 0.0), Vector2(0.42, 0.32), Vector2(0.42, 0.62), Vector2(0.33, 0.95), Vector2(0.0, 0.95)], 12, KAYU_MUDA)
		for y: float in [0.2, 0.72]:
			Rakit.tabung(st, [t + Vector3.UP * y, t + Vector3.UP * (y + 0.06)], [0.405, 0.41], 12, besi)
		_kotak(t + Vector3.UP * 0.5, Vector3(0.72, 1.0, 0.72))
	for s: float in [-1.0, 1.0]:
		for z: float in ([-8.6, -6.4] if s < 0.0 else [-6.4]):
			var tengah := Vector3(s * (PALKA_X - 0.45), PALKA_Y, z)
			for y: float in [0.42, 1.5]:
				Rakit.kotak(st, Transform3D(Basis(), tengah + Vector3(0, y, 0)), Vector3(0.86, 0.1, 1.9), KAYU)
				Rakit.kotak_halus(st, Transform3D(Basis(), tengah + Vector3(0, y + 0.13, 0)), Vector3(0.78, 0.16, 1.8), KRIM, 0.06)
				Rakit.kotak_halus(st, Transform3D(Basis(), tengah + Vector3(0, y + 0.19, 0.35)), Vector3(0.8, 0.08, 1.1), Color("2f6f8f"), 0.03)
			for sz: float in [-0.95, 0.95]:
				Rakit.kotak(st, Transform3D(Basis(), tengah + Vector3(-s * 0.4, 0.95, sz)), Vector3(0.09, 1.9, 0.09), KAYU_TUA)
			_kotak(tengah + Vector3(0, 0.95, 0), Vector3(0.9, 1.9, 2.0))

func _jendela(st: SurfaceTool, t: Transform3D, ukuran: Vector2, bingkai: Color) -> void:
	var w := ukuran.x / 2.0
	var h := ukuran.y / 2.0
	Rakit.segi4(st, t * Vector3(-w, -h, 0.02), t * Vector3(w, -h, 0.02), t * Vector3(w, h, 0.02), t * Vector3(-w, h, 0.02), t.basis.z, KACA)
	for k: float in [-1.0, 1.0]:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, k * h, 0.03)), Vector3(ukuran.x + 0.2, 0.11, 0.1), bingkai)
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(k * w, 0, 0.03)), Vector3(0.1, ukuran.y, 0.09), bingkai)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0, 0.03)), Vector3(0.05, ukuran.y, 0.05), bingkai)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0, 0.03)), Vector3(ukuran.x, 0.05, 0.05), bingkai)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, -h - 0.09, 0.07)), Vector3(ukuran.x + 0.32, 0.06, 0.2), bingkai)

func _bangun_kabin(st: SurfaceTool) -> void:
	var lk := lebar_di(KABIN_DEPAN) - 0.2
	var tinggi := KABIN_ATAP - DEK_Y
	var dinding := Color("e9dcc0", PAPAN)
	var bingkai := Color("7a4e2a")
	for s: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * lk, DEK_Y + tinggi / 2.0, (BURITAN + KABIN_DEPAN) / 2.0)), Vector3(0.2, tinggi, KABIN_DEPAN - BURITAN), dinding)
		var ls := lk - 0.85
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * (0.85 + ls / 2.0), DEK_Y + tinggi / 2.0, KABIN_DEPAN)), Vector3(ls, tinggi, 0.2), dinding)
		_jendela(st, Transform3D(Basis(Vector3.UP, s * PI / 2.0), Vector3(s * (lk + 0.1), DEK_Y + 1.7, -10.2)), Vector2(1.6, 0.8), bingkai)
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * 0.9, DEK_Y + tinggi / 2.0, KABIN_DEPAN + 0.12)), Vector3(0.14, tinggi, 0.08), bingkai)
		_jendela(st, Transform3D(Basis(), Vector3(s * 2.0, DEK_Y + 1.7, KABIN_DEPAN + 0.1)), Vector2(0.9, 0.7), bingkai)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, DEK_Y + tinggi / 2.0, BURITAN + 0.13)), Vector3(lk * 2.0, tinggi, 0.2), dinding)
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
	_bangun_kemudi(st)

func _bangun_kemudi(st: SurfaceTool) -> void:
	Rakit.putar(st, Transform3D(Basis(), KEMUDI), [Vector2(0.0, 0.0), Vector2(0.26, 0.0), Vector2(0.26, 0.1), Vector2(0.15, 0.2), Vector2(0.12, 0.9), Vector2(0.16, 1.2), Vector2(0.16, 1.48), Vector2(0.0, 1.52)], 12, KAYU_TUA)
	var roda := KEMUDI + Vector3(0, 1.35, 0.25)
	var hadap := Transform3D(Basis(Vector3.RIGHT, PI / 2.0), roda)
	Rakit.tabung(st, [roda - Vector3(0, 0, 0.2), roda], [0.05, 0.05], 8, Color("c9a227"))
	Rakit.putar(st, hadap, [Vector2(0.0, -0.07), Vector2(0.13, -0.07), Vector2(0.15, 0.0), Vector2(0.13, 0.07), Vector2(0.05, 0.1), Vector2(0.0, 0.1)], 12, Color("c9a227"))
	Rakit.putar(st, hadap, [Vector2(0.49, -0.04), Vector2(0.55, -0.05), Vector2(0.61, -0.04), Vector2(0.61, 0.04), Vector2(0.55, 0.05), Vector2(0.49, 0.04), Vector2(0.49, -0.04)], 24, KAYU)
	for i in 8:
		var a := float(i) * TAU / 8.0
		var arah := Vector3(cos(a), sin(a), 0)
		Rakit.tabung(st, [roda + arah * 0.1, roda + arah * 0.3, roda + arah * 0.5], [0.024, 0.036, 0.026], 6, KAYU_MUDA)
		Rakit.tabung(st, [roda + arah * 0.6, roda + arah * 0.66, roda + arah * 0.76, roda + arah * 0.79], [0.024, 0.036, 0.03, 0.0], 6, KAYU_MUDA)

func _bangun_tiang(st: SurfaceTool) -> void:
	var tinggi_tiang := [22.0 + NAIK_TIANG, 19.0 + NAIK_TIANG]
	for i in TIANG.size():
		var z: float = TIANG[i]
		var dasar := DEK_Y if z > KABIN_DEPAN else KABIN_ATAP
		Rakit.tabung(st, [Vector3(0, dasar - 0.2, z), Vector3(0, tinggi_tiang[i], z)], [0.24, 0.14], 10, KAYU_MUDA)
		Rakit.balok(st, Vector3(0, 8.2 + NAIK_TIANG + float(i) * 0.4, z), Vector3(0, 8.2 + NAIK_TIANG + float(i) * 0.4, z - 6.2), 0.14, 0.14, KAYU, Vector3.UP)
		Rakit.balok(st, Vector3(0, 16.5 + NAIK_TIANG - float(i) * 1.5, z), Vector3(0, 17.8 + NAIK_TIANG - float(i) * 1.5, z - 6.0), 0.12, 0.12, KAYU, Vector3.UP)
		for s: float in [-1.0, 1.0]:
			var kaki := Vector3(s * (lebar_di(z - 1.0) - 0.15), tinggi_sisi(z - 1.0) + 0.95, z - 1.0)
			Rakit.balok(st, kaki, Vector3(0, tinggi_tiang[i] - 1.0, z), 0.04, 0.04, Color("3b3024"), Vector3(0, 0, 1))
	Rakit.balok(st, Vector3(0, 21.0 + NAIK_TIANG, TIANG[0]), Vector3(0, tinggi_sisi(HALUAN) + 1.0, HALUAN + 6.4), 0.04, 0.04, Color("3b3024"), Vector3.RIGHT)
	Rakit.balok(st, Vector3(0, 18.0 + NAIK_TIANG, TIANG[1]), Vector3(0, 20.5 + NAIK_TIANG, TIANG[0]), 0.04, 0.04, Color("3b3024"), Vector3.RIGHT)
	var kain := Rakit.bahan_warna(0.95, true)
	var rancangan := [
		[[Vector3(0, 16.3 + NAIK_TIANG, TIANG[0] - 0.3), Vector3(0, 17.6 + NAIK_TIANG, TIANG[0] - 6.0), Vector3(0, 8.4 + NAIK_TIANG, TIANG[0] - 6.0), Vector3(0, 8.4 + NAIK_TIANG, TIANG[0] - 0.3)]],
		[[Vector3(0, 14.8 + NAIK_TIANG, TIANG[1] - 0.3), Vector3(0, 16.1 + NAIK_TIANG, TIANG[1] - 5.8), Vector3(0, 8.8 + NAIK_TIANG, TIANG[1] - 5.8), Vector3(0, 8.8 + NAIK_TIANG, TIANG[1] - 0.3)]],
		[[Vector3(0, 20.6 + NAIK_TIANG, TIANG[0] + 0.4), Vector3(0, 8.6 + NAIK_TIANG, TIANG[0] + 1.0), Vector3(0, 8.2 + NAIK_TIANG, HALUAN - 0.5)]],
		[[Vector3(0, 21.0 + NAIK_TIANG, TIANG[0] + 0.6), Vector3(0, 8.8 + NAIK_TIANG, HALUAN), Vector3(0, tinggi_sisi(HALUAN) + 1.3, HALUAN + 6.0)]],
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
		mi.mesh = Rakit.selesai(sl)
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
	bendera.mesh = Rakit.selesai(bf)
	bendera.material_override = Rakit.bahan_warna(0.9)
	bendera.position = Vector3(0, 21.6 + NAIK_TIANG, TIANG[0])
	visual.add_child(bendera)
