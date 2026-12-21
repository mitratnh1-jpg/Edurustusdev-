class_name EnvironmentBuilder
extends Node3D

const SUDUT_AWAL := 3.5
const SUDUT_AKHIR := 5.9
const RADIUS_DASAR := 215.0
const LEBAR_TERAS := 17.0
const JUMLAH_TERAS := 7
const TINGGI_TERAS := 2.3

var trek: TrackBuilder
var dasar_y := 0.0

static func di_zona_teras(x: float, z: float) -> bool:
	var r := Vector2(x, z).length()
	if r < RADIUS_DASAR - 14.0:
		return false
	var a := fposmod(atan2(z, x), TAU)
	return a > SUDUT_AWAL - 0.25 and a < SUDUT_AKHIR + 0.25

func bangun(t: TrackBuilder) -> void:
	trek = t
	dasar_y = t.batas_bawah - 2.5
	_buat_teras()
	_buat_tebing()
	_buat_air_terjun()
	_buat_desa()
	_buat_tiang_listrik()

func _bahan(warna: Color, kasar := 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = warna
	m.roughness = kasar
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _sektor(st: SurfaceTool, r1: float, r2: float, a1: float, a2: float, y: float, warna: Color, k: int) -> void:
	var langkah := 28
	for i in langkah:
		var u0 := a1 + (a2 - a1) * float(i) / float(langkah)
		var u1 := a1 + (a2 - a1) * float(i + 1) / float(langkah)
		var w0 := sin(u0 * 9.0 + float(k) * 1.7) * 3.0
		var w1 := sin(u1 * 9.0 + float(k) * 1.7) * 3.0
		var p := [
			Vector3(cos(u0) * (r1 + w0), y, sin(u0) * (r1 + w0)),
			Vector3(cos(u0) * (r2 + w0), y, sin(u0) * (r2 + w0)),
			Vector3(cos(u1) * (r1 + w1), y, sin(u1) * (r1 + w1)),
			Vector3(cos(u1) * (r2 + w1), y, sin(u1) * (r2 + w1)),
		]
		for v in [p[0], p[2], p[1], p[1], p[2], p[3]]:
			st.set_color(warna)
			st.add_vertex(v)

func _tebing_teras(st: SurfaceTool, r: float, a1: float, a2: float, y0: float, y1: float, warna: Color, k: int) -> void:
	var langkah := 28
	for i in langkah:
		var u0 := a1 + (a2 - a1) * float(i) / float(langkah)
		var u1 := a1 + (a2 - a1) * float(i + 1) / float(langkah)
		var w0 := sin(u0 * 9.0 + float(k) * 1.7) * 3.0
		var w1 := sin(u1 * 9.0 + float(k) * 1.7) * 3.0
		var a := Vector3(cos(u0) * (r + w0), y0, sin(u0) * (r + w0))
		var b := Vector3(cos(u0) * (r + w0), y1, sin(u0) * (r + w0))
		var c := Vector3(cos(u1) * (r + w1), y0, sin(u1) * (r + w1))
		var d := Vector3(cos(u1) * (r + w1), y1, sin(u1) * (r + w1))
		for v in [a, c, b, b, c, d]:
			st.set_color(warna)
			st.add_vertex(v)

func _buat_teras() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in JUMLAH_TERAS:
		var r1 := RADIUS_DASAR + float(k) * LEBAR_TERAS
		var y := dasar_y + 0.5 + float(k) * TINGGI_TERAS
		var tepi := Color("a16207") if k % 2 == 0 else Color("854d0e")
		_sektor(st, r1, r1 + 3.2, SUDUT_AWAL, SUDUT_AKHIR, y + 0.12, Color("3f7d20"), k)
		var sawah := Color("6aa82a") if k % 2 == 0 else Color("3f8f3a")
		_sektor(st, r1 + 3.2, r1 + LEBAR_TERAS - 4.0, SUDUT_AWAL, SUDUT_AKHIR, y, sawah, k)
		_sektor(st, r1 + LEBAR_TERAS - 4.0, r1 + LEBAR_TERAS - 1.2, SUDUT_AWAL, SUDUT_AKHIR, y - 0.05, Color("7dd3fc"), k)
		_tebing_teras(st, r1, SUDUT_AWAL, SUDUT_AKHIR, y - TINGGI_TERAS, y + 0.12, tepi, k)
	st.generate_normals()
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	var m := _bahan(Color(1, 1, 1))
	m.vertex_color_use_as_albedo = true
	mi.material_override = m
	add_child(mi)

func _buat_tebing() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 77
	var batuan := [Color("6b4f2a"), Color("5c4524"), Color("7a5c33"), Color("4f3b1f")]
	for i in 11:
		var a := lerpf(SUDUT_AWAL - 0.15, SUDUT_AKHIR + 0.15, float(i) / 10.0)
		var r := RADIUS_DASAR + float(JUMLAH_TERAS) * LEBAR_TERAS + rng.randf_range(30.0, 60.0)
		var tinggi := rng.randf_range(70.0, 120.0)
		var mi := MeshInstance3D.new()
		var kerucut := CylinderMesh.new()
		kerucut.top_radius = rng.randf_range(6.0, 16.0)
		kerucut.bottom_radius = rng.randf_range(55.0, 80.0)
		kerucut.height = tinggi
		kerucut.radial_segments = 7
		mi.mesh = kerucut
		mi.position = Vector3(cos(a) * r, dasar_y + tinggi / 2.0 - 4.0, sin(a) * r)
		mi.rotation.y = rng.randf() * TAU
		var m := _bahan(batuan[i % batuan.size()])
		mi.material_override = m
		add_child(mi)
		var puncak := MeshInstance3D.new()
		var tutup := CylinderMesh.new()
		tutup.top_radius = 0.0
		tutup.bottom_radius = kerucut.top_radius * 1.6
		tutup.height = 6.0
		tutup.radial_segments = 7
		puncak.mesh = tutup
		puncak.position = mi.position + Vector3(0, tinggi / 2.0 + 2.0, 0)
		puncak.material_override = _bahan(Color("2f6b17"))
		add_child(puncak)

func _buat_air_terjun() -> void:
	var a := (SUDUT_AWAL + SUDUT_AKHIR) / 2.0
	var r := RADIUS_DASAR + float(JUMLAH_TERAS) * LEBAR_TERAS + 8.0
	var tinggi := 85.0
	var kuad := QuadMesh.new()
	kuad.size = Vector2(9.0, tinggi)
	var mi := MeshInstance3D.new()
	mi.mesh = kuad
	mi.position = Vector3(cos(a) * r, dasar_y + float(JUMLAH_TERAS) * TINGGI_TERAS + tinggi / 2.0 - 8.0, sin(a) * r)
	mi.look_at_from_position(mi.position, Vector3(0, mi.position.y, 0), Vector3.UP)
	var shader := Shader.new()
	shader.code = "shader_type spatial;\nrender_mode unshaded, cull_disabled;\nuniform float kecepatan = 0.9;\nvoid fragment() {\n\tfloat y = UV.y + TIME * kecepatan;\n\tfloat garis = 0.55 + 0.45 * sin(y * 40.0 + UV.x * 12.0);\n\tfloat tepi = smoothstep(0.0, 0.25, UV.x) * smoothstep(1.0, 0.75, UV.x);\n\tALBEDO = mix(vec3(0.62, 0.84, 0.97), vec3(1.0), garis);\n\tALPHA = tepi * 0.85;\n}\n"
	var sm := ShaderMaterial.new()
	sm.shader = shader
	mi.material_override = sm
	add_child(mi)
	var kolam := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 10.0
	cm.bottom_radius = 10.0
	cm.height = 0.3
	kolam.mesh = cm
	kolam.position = Vector3(cos(a) * (r - 14.0), dasar_y + float(JUMLAH_TERAS) * TINGGI_TERAS - 7.5, sin(a) * (r - 14.0))
	kolam.material_override = _bahan(Color("7dd3fc"))
	add_child(kolam)

func _rumah(posisi: Vector3, arah: float, dinding: Color, atap: Color, skala: float) -> void:
	var akar := Node3D.new()
	akar.position = posisi
	akar.rotation.y = arah
	add_child(akar)
	var badan := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(9.0, 5.0, 7.0) * skala
	badan.mesh = bm
	badan.position = Vector3(0, 2.5 * skala, 0)
	badan.material_override = _bahan(dinding, 0.9)
	akar.add_child(badan)
	var genteng := MeshInstance3D.new()
	var pm := PrismMesh.new()
	pm.size = Vector3(10.4, 3.2, 8.0) * skala
	genteng.mesh = pm
	genteng.position = Vector3(0, 6.6 * skala, 0)
	genteng.material_override = _bahan(atap, 0.8)
	akar.add_child(genteng)
	var pintu := MeshInstance3D.new()
	var dm := BoxMesh.new()
	dm.size = Vector3(1.6, 3.0, 0.2) * skala
	pintu.mesh = dm
	pintu.position = Vector3(0, 1.5 * skala, 3.55 * skala)
	pintu.material_override = _bahan(Color("78350f"))
	akar.add_child(pintu)

func _buat_desa() -> void:
	var pusat_idx := int(trek.jumlah * 0.33)
	var sisi := 1.0
	var titik_pusat := trek.titik[pusat_idx] + trek.kanan(pusat_idx) * sisi * 38.0
	var alas := MeshInstance3D.new()
	var am := BoxMesh.new()
	var tinggi_alas := titik_pusat.y - dasar_y
	am.size = Vector3(70, tinggi_alas, 36)
	alas.mesh = am
	alas.position = Vector3(titik_pusat.x, dasar_y + tinggi_alas / 2.0 - 0.6, titik_pusat.z)
	var maju := trek.teruskan(pusat_idx)
	alas.rotation.y = atan2(-maju.x, -maju.z)
	alas.material_override = _bahan(Color("7fb83a"))
	add_child(alas)
	var warna_dinding := [Color("fde68a"), Color("f5f5f4"), Color("fecaca"), Color("bae6fd"), Color("fef3c7")]
	var warna_atap := [Color("b91c1c"), Color("7f1d1d"), Color("9a3412"), Color("1e3a8a"), Color("b45309")]
	var arah_hadap := atan2(-maju.x, -maju.z)
	var geser := trek.kanan(pusat_idx)
	for i in 7:
		var u := float(i) - 3.0
		var tepi := titik_pusat + maju * u * 9.5 - geser * sisi * 3.0 + Vector3.UP * 0.2
		_rumah(Vector3(tepi.x, titik_pusat.y - 0.6, tepi.z), arah_hadap + PI / 2.0 * sisi, warna_dinding[i % 5], warna_atap[(i * 2) % 5], 0.9 + 0.12 * float(i % 3))
	for i in 3:
		var u := float(i) - 1.0
		var p2 := titik_pusat + maju * u * 14.0 + geser * sisi * 9.0
		_rumah(Vector3(p2.x, titik_pusat.y - 0.6, p2.z), arah_hadap - PI / 2.0 * sisi, warna_dinding[(i + 2) % 5], warna_atap[(i + 1) % 5], 1.0)

func _buat_tiang_listrik() -> void:
	var tiang := MultiMesh.new()
	tiang.transform_format = MultiMesh.TRANSFORM_3D
	var cm := CylinderMesh.new()
	cm.top_radius = 0.18
	cm.bottom_radius = 0.22
	cm.height = 9.0
	tiang.mesh = cm
	var posisi: Array[Vector3] = []
	var i := 0
	while i < trek.jumlah:
		var p := trek.titik[i] + trek.kanan(i) * (TrackBuilder.LEBAR / 2.0 + 4.0)
		posisi.append(p)
		i += 28
	tiang.instance_count = posisi.size()
	for n in posisi.size():
		tiang.set_instance_transform(n, Transform3D(Basis(), posisi[n] + Vector3.UP * 4.0))
	var mm := MultiMeshInstance3D.new()
	mm.multimesh = tiang
	mm.material_override = _bahan(Color("57534e"))
	add_child(mm)
