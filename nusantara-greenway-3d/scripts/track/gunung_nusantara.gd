class_name GunungNusantara
extends Node3D

const LEBAR_LEMBAH := 0.21
const TITIK_PANDANG := [Vector3(300, 20, 0), Vector3(-300, 20, 0), Vector3(0, 20, 300), Vector3(0, 20, -260), Vector3(0, 60, 0)]
const ABU := 1.0
const SABANA := 0.5
const HUTAN := 0.0

var pos := PackedVector3Array()
var nor := PackedVector3Array()
var war := PackedColorArray()
var uv := PackedVector2Array()
var idx := PackedInt32Array()
var pandang: Array[Vector3] = []

func _init() -> void:
	for p: Vector3 in TITIK_PANDANG:
		pandang.append(p)
	for r: float in [500.0, 1100.0, 1900.0]:
		pandang.append(Jembatan.arah_laut() * r + Vector3.UP * 20.0)

static func profil_bukit(t: float) -> float:
	return 0.35 * pow(1.0 - t, 1.6) + 0.65 * pow(cos(t * PI / 2.0), 2.0)

static func _ambang_lembah(t: float) -> float:
	return 1.0 - 0.65 * smoothstep(0.2, 0.5, t)

static func tinggi_lembah(tinggi: float, t: float) -> float:
	return tinggi * profil_bukit(t) * _ambang_lembah(t)

static func _tinggi_api(a: float, t: float, o: Dictionary) -> float:
	var bibir: float = o.get("bibir", 0.06)
	var lengkung: float = o.get("lengkung", 1.75)
	var h := pow((1.0 - maxf(t, bibir)) / (1.0 - bibir), lengkung)
	if t < bibir:
		h -= 0.09 * (1.0 - pow(t / bibir, 2.0))
	var dekat := exp(-pow(t / (bibir * 2.2), 2.0)) * smoothstep(0.0, bibir, t)
	var b: float = o["benih"]
	var gerigi: float = o.get("gerigi", 0.02)
	h += dekat * gerigi * (sin(a * 2.0 + b) + 0.6 * sin(a * 5.0 + b * 1.7) + 0.35 * sin(a * 11.0 + b))
	if o.has("celah"):
		var beda := angle_difference(a, float(o["celah"]) + 0.25 * t)
		var lebar := lerpf(0.42, 0.13, smoothstep(0.0, 0.45, t))
		h -= exp(-pow(beda / lebar, 2.0)) * 0.115 * smoothstep(0.0, bibir, t) * (1.0 - smoothstep(0.12, 0.5, t))
		h += dekat * 0.035 * exp(-pow((beda - 0.75) / 0.4, 2.0))
	return h

static func _alur(a: float, t: float, b: float) -> Vector2:
	var a1 := a + 0.11 * sin(a * 3.0 + b) + 0.05 * sin(t * 8.0 + b + a * 5.0) + 0.028 * sin(t * 21.0 + a * 11.0 + b * 3.0)
	var besar := pow(absf(sin(a1 * 7.0 + b)), 0.8) * (0.72 + 0.28 * sin(a * 4.0 + b * 3.0))
	return Vector2(besar + 0.28 * smoothstep(0.3, -0.6, sin(a * 4.0 + b * 3.0)), absf(sin(a1 * 15.0 + b * 2.0 + t * 5.0 * sin(a * 2.0 + b))))

func tambah(o: Dictionary) -> void:
	var pusat: Vector3 = o["pusat"]
	var jari: float = o["jari"]
	var tinggi: float = o["tinggi"]
	var sisi: int = o.get("sisi", 48)
	var cincin: int = o.get("cincin", 14)
	var b: float = o["benih"]
	var api: bool = o.get("api", false)
	var puncak: float = o.get("puncak", HUTAN)
	var dalam_alur: float = o.get("alur", 0.15)
	var lembah: float = o.get("lembah", -100.0)
	var belakang := atan2(pusat.z, pusat.x)
	if lembah > -50.0:
		belakang = lembah + PI
	var ke_mata := -Vector3(pusat.x, 0, pusat.z).normalized()
	var cahaya := (ke_mata.cross(Vector3.UP) * 0.8 + Vector3.UP * 0.6).normalized()
	var awal := pos.size()
	for j in cincin + 1:
		var t := pow(float(j) / float(cincin), 1.25 if api else 1.0)
		for s in sisi + 1:
			var a := belakang + TAU * float(s) / float(sisi)
			var g := _alur(a, t, b)
			var f := exp(-pow(angle_difference(a, lembah) / LEBAR_LEMBAH, 2.0)) if lembah > -50.0 else 0.0
			var tepi := 1.0 + (0.07 * sin(a * 3.0 + b) + 0.05 * sin(a * 7.0 + b * 2.3)) * t * (1.0 - f)
			var h := _tinggi_api(a, t, o) if api else profil_bukit(t) * lerpf(1.0, _ambang_lembah(t), f)
			var kuat := smoothstep(0.02, 0.24, t) * (1.0 - smoothstep(0.5, 1.0, t))
			h -= dalam_alur * kuat * (1.0 - f) * (0.62 * (1.0 - g.x) + 0.38 * (1.0 - g.y) * smoothstep(0.1, 0.4, t))
			if not api:
				h += 0.05 * sin(a * 2.0 + b) * smoothstep(0.0, 0.3, t) * (1.0 - t) * (1.0 - f)
			var p := pusat + Vector3(cos(a) * jari * t * tepi, 0, sin(a) * jari * t * tepi)
			if api:
				h *= clampf(-Jembatan.jarak_laut(p.x, p.z) / 90.0, 0.0, 1.0)
				h += 0.012 * kuat * sin(a * 37.0 + t * 61.0 + b) * sin(t * 43.0 - a * 23.0)
			p.y += h * tinggi
			pos.append(p)
			nor.append(Vector3.UP)
			war.append(Color(clampf(h, 0.0, 1.0), lerpf(0.7, g.x * 0.62 + g.y * 0.38, kuat), puncak, 0.5))
			uv.append(Vector2(float(s) / float(sisi) * 26.0 + b, t * 5.0))
	var baris := sisi + 1
	for j in cincin + 1:
		for s in baris:
			var kiri := pos[awal + j * baris + (s - 1 if s > 0 else sisi - 1)]
			var kanan := pos[awal + j * baris + (s + 1 if s < sisi else 1)]
			var dalam := pos[awal + maxi(j - 1, 0) * baris + s]
			var luar := pos[awal + mini(j + 1, cincin) * baris + s]
			var n := (kanan - kiri).cross(luar - dalam).normalized() if j > 0 else Vector3.UP
			if n.y < 0.0:
				n = -n
			var i := awal + j * baris + s
			nor[i] = n
			war[i].a = clampf(0.5 + 0.5 * n.dot(cahaya), 0.0, 1.0)
	for j in cincin:
		for s in sisi:
			var i0 := awal + j * baris + s
			var i1 := i0 + 1
			var i2 := i0 + baris + 1
			var i3 := i0 + baris
			if not _terlihat(i0, i2):
				continue
			idx.append_array([i0, i2, i1, i0, i3, i2])

func _terlihat(i0: int, i2: int) -> bool:
	var tengah := (pos[i0] + pos[i2]) / 2.0
	var n := (nor[i0] + nor[i2]).normalized()
	for m in pandang:
		if n.dot((m - tengah).normalized()) > -0.12:
			return true
	return false

func selesai() -> MeshInstance3D:
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = pos
	arr[Mesh.ARRAY_NORMAL] = nor
	arr[Mesh.ARRAY_COLOR] = war
	arr[Mesh.ARRAY_TEX_UV] = uv
	arr[Mesh.ARRAY_INDEX] = idx
	var am := ArrayMesh.new()
	am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	var mi := MeshInstance3D.new()
	mi.mesh = am
	mi.material_override = BahanAlam.lereng_gunung()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "Pegunungan"
	add_child(mi)
	return mi

func awan_lereng(pusat: Vector3, jari: float, y: float, tebal: float) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var hadap := atan2(-pusat.z, -pusat.x)
	var ruas := 28
	for s in ruas + 1:
		var u := float(s) / float(ruas)
		var a := hadap + lerpf(-1.12, 1.22, u)
		var p := pusat + Vector3(cos(a) * jari, y + tebal * 0.25 * sin(u * 9.0), sin(a) * jari)
		for k in 2:
			st.set_uv(Vector2(u, float(k)))
			st.add_vertex(p + Vector3.UP * tebal * (float(k) - 0.5))
	for s in ruas:
		var i := s * 2
		for k in [i, i + 1, i + 3, i, i + 3, i + 2]:
			st.add_index(k)
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = BahanAlam.awan_lereng()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "AwanLereng"
	add_child(mi)

func asap(titik: Vector3) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.amount = 34
	p.lifetime = 15.0
	p.preprocess = 15.0
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	p.emission_sphere_radius = 6.0
	p.direction = Vector3.UP
	p.spread = 7.0
	p.initial_velocity_min = 5.5
	p.initial_velocity_max = 7.0
	p.gravity = Vector3(0.28, 0.0, 0.1)
	p.angle_min = -180.0
	p.angle_max = 180.0
	p.scale_amount_min = 26.0
	p.scale_amount_max = 38.0
	var kurva := Curve.new()
	kurva.add_point(Vector2(0, 0.5))
	kurva.add_point(Vector2(0.55, 1.2))
	kurva.add_point(Vector2(1, 1.7))
	p.scale_amount_curve = kurva
	var g := Gradient.new()
	g.set_color(0, Color(0.72, 0.68, 0.64, 0.0))
	g.set_color(1, Color(1.0, 0.99, 0.97, 0.0))
	g.add_point(0.06, Color(0.76, 0.72, 0.68, 1.0))
	g.add_point(0.35, Color(0.95, 0.92, 0.88, 1.0))
	g.add_point(0.8, Color(1.0, 0.98, 0.95, 0.8))
	p.color_ramp = g
	var q := QuadMesh.new()
	q.size = Vector2.ONE
	p.mesh = q
	p.material_override = BahanAlam.asap_kawah()
	p.position = titik
	p.visibility_aabb = AABB(Vector3(-120, -20, -120), Vector3(240, 200, 240))
	p.name = "AsapKawah"
	add_child(p)
	return p
