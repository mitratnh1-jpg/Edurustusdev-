class_name TrackBuilder
extends Node3D

const LEBAR := 15.0
const TINGGI_DINDING := 1.4
const JUMLAH_TITIK := 16

var kurva := Curve3D.new()
var titik: PackedVector3Array = PackedVector3Array()
var jumlah := 0
var batas_bawah := 0.0

func bangun() -> void:
	_buat_kurva()
	_buat_jalan()
	_buat_dinding()
	_buat_garis_start()
	_buat_tanah()
	_buat_pepohonan()

func _buat_kurva() -> void:
	var kontrol: Array[Vector3] = []
	for i in JUMLAH_TITIK:
		var a := TAU * float(i) / float(JUMLAH_TITIK)
		var r := 120.0 + 38.0 * sin(2.0 * a + 0.7) + 22.0 * cos(3.0 * a)
		var y := 4.5 * sin(2.0 * a) + 2.0 * sin(5.0 * a + 1.0)
		kontrol.append(Vector3(cos(a) * r, y, sin(a) * r))
	for i in JUMLAH_TITIK:
		var sebelum := kontrol[(i - 1 + JUMLAH_TITIK) % JUMLAH_TITIK]
		var sesudah := kontrol[(i + 1) % JUMLAH_TITIK]
		var arah := (sesudah - sebelum) / 6.0
		kurva.add_point(kontrol[i], -arah, arah)
	var awal := kontrol[0]
	var arah0 := (kontrol[1] - kontrol[JUMLAH_TITIK - 1]) / 6.0
	kurva.add_point(awal, -arah0, arah0)
	kurva.bake_interval = 2.0
	titik = kurva.get_baked_points()
	jumlah = titik.size() - 1
	batas_bawah = 1000.0
	for p in titik:
		batas_bawah = minf(batas_bawah, p.y)

func teruskan(i: int) -> Vector3:
	var maju := titik[(i + 1) % jumlah]
	var mundur := titik[(i - 1 + jumlah) % jumlah]
	return (maju - mundur).normalized()

func kanan(i: int) -> Vector3:
	var t := teruskan(i)
	var datar := Vector3(t.x, 0, t.z).normalized()
	return datar.cross(Vector3.UP).normalized()

func indeks_terdekat(posisi: Vector3, dari := 0, rentang := -1) -> int:
	var terbaik := dari
	var jarak := INF
	var cakup := jumlah if rentang < 0 else rentang
	for k in cakup:
		var i := (dari + k) % jumlah if rentang >= 0 else k
		var d := posisi.distance_squared_to(titik[i])
		if d < jarak:
			jarak = d
			terbaik = i
	return terbaik

func _bahan(warna: Color, kasar := 0.9, dua_sisi := false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = warna
	m.roughness = kasar
	if dua_sisi:
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _pita(offset_a: float, offset_b: float, naik_a: float, naik_b: float, warna_fn: Callable, lewati := 0) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in jumlah:
		if lewati > 0 and (i / lewati) % 2 == 1:
			continue
		var j := (i + 1) % jumlah
		var ki := kanan(i)
		var kj := kanan(j)
		var a1 := titik[i] + ki * offset_a + Vector3.UP * naik_a
		var b1 := titik[i] + ki * offset_b + Vector3.UP * naik_b
		var a2 := titik[j] + kj * offset_a + Vector3.UP * naik_a
		var b2 := titik[j] + kj * offset_b + Vector3.UP * naik_b
		var warna: Color = warna_fn.call(i)
		var normal := (b1 - a1).cross(a2 - a1)
		var susun := [a1, b1, a2, b1, b2, a2]
		if absf(offset_a - offset_b) > 0.001 and normal.y > 0.0:
			susun = [a1, a2, b1, b1, a2, b2]
		for v in susun:
			st.set_color(warna)
			st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _tambah_mesh(mesh: ArrayMesh, bahan: Material, tabrakan: bool, dua_sisi := false) -> void:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = bahan
	add_child(mi)
	if tabrakan:
		var body := StaticBody3D.new()
		var shape := CollisionShape3D.new()
		var cs := mesh.create_trimesh_shape()
		if dua_sisi:
			cs.backface_collision = true
		shape.shape = cs
		body.add_child(shape)
		add_child(body)

func _buat_jalan() -> void:
	var mesh := _pita(-LEBAR / 2.0, LEBAR / 2.0, 0.0, 0.0, func(_i): return Color(1, 1, 1))
	var m := _bahan(Color("3f4654"))
	m.vertex_color_use_as_albedo = true
	_tambah_mesh(mesh, m, true, true)
	var garis := _pita(-0.18, 0.18, 0.03, 0.03, func(_i): return Color("f8fafc"), 4)
	var mg := _bahan(Color("f8fafc"), 0.6)
	mg.vertex_color_use_as_albedo = true
	_tambah_mesh(garis, mg, false)

func _buat_dinding() -> void:
	var warna_fn := func(i): return Color("ef4444") if (i / 3) % 2 == 0 else Color("f8fafc")
	for sisi in [-1.0, 1.0]:
		var dasar: float = sisi * (LEBAR / 2.0 + 0.5)
		var mesh := _pita(dasar, dasar, 0.0, TINGGI_DINDING, warna_fn)
		var m := _bahan(Color(1, 1, 1), 0.7, true)
		m.vertex_color_use_as_albedo = true
		_tambah_mesh(mesh, m, true, true)

func _buat_garis_start() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var k := kanan(0)
	var t := teruskan(0)
	var papan := 10
	for i in papan:
		for baris in 2:
			var warna := Color("111827") if (i + baris) % 2 == 0 else Color("f8fafc")
			var x0 := -LEBAR / 2.0 + LEBAR * float(i) / float(papan)
			var x1 := -LEBAR / 2.0 + LEBAR * float(i + 1) / float(papan)
			var z0 := float(baris) * 1.0
			var z1 := z0 + 1.0
			var a := titik[0] + k * x0 + t * z0 + Vector3.UP * 0.04
			var b := titik[0] + k * x1 + t * z0 + Vector3.UP * 0.04
			var c := titik[0] + k * x0 + t * z1 + Vector3.UP * 0.04
			var d := titik[0] + k * x1 + t * z1 + Vector3.UP * 0.04
			for v in [a, c, b, b, c, d]:
				st.set_color(warna)
				st.add_vertex(v)
	st.generate_normals()
	var mesh := st.commit()
	var m := _bahan(Color(1, 1, 1), 0.6, true)
	m.vertex_color_use_as_albedo = true
	_tambah_mesh(mesh, m, false)
	for sisi in [-1.0, 1.0]:
		var tiang := MeshInstance3D.new()
		var tm := BoxMesh.new()
		tm.size = Vector3(0.6, 7.0, 0.6)
		tiang.mesh = tm
		tiang.position = titik[0] + k * sisi * (LEBAR / 2.0 + 1.2) + Vector3.UP * 3.5
		tiang.material_override = _bahan(Color("b45309"))
		add_child(tiang)
	var palang := MeshInstance3D.new()
	var pm := BoxMesh.new()
	pm.size = Vector3(LEBAR + 3.0, 1.2, 0.6)
	palang.mesh = pm
	palang.position = titik[0] + Vector3.UP * 7.0
	palang.look_at_from_position(palang.position, palang.position + t, Vector3.UP)
	palang.material_override = _bahan(Color("16a34a"))
	add_child(palang)

func _buat_tanah() -> void:
	var tanah := MeshInstance3D.new()
	var bidang := PlaneMesh.new()
	bidang.size = Vector2(1000, 1000)
	tanah.mesh = bidang
	tanah.position = Vector3(0, batas_bawah - 2.5, 0)
	tanah.material_override = _bahan(Color("4d9a3a"), 1.0)
	add_child(tanah)

func _buat_pepohonan() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 20261221
	var posisi: Array[Vector3] = []
	var coba := 0
	while posisi.size() < 160 and coba < 2000:
		coba += 1
		var p := Vector3(rng.randf_range(-260, 260), 0, rng.randf_range(-260, 260))
		var terdekat := INF
		for k in range(0, jumlah, 3):
			var d := Vector2(p.x - titik[k].x, p.z - titik[k].z).length()
			if d < terdekat:
				terdekat = d
				p.y = titik[k].y
		if terdekat > LEBAR / 2.0 + 6.0 and not EnvironmentBuilder.di_zona_teras(p.x, p.z):
			p.y = batas_bawah - 2.5
			posisi.append(p)
	var batang := MultiMesh.new()
	batang.transform_format = MultiMesh.TRANSFORM_3D
	var bm := CylinderMesh.new()
	bm.top_radius = 0.35
	bm.bottom_radius = 0.5
	bm.height = 4.0
	batang.mesh = bm
	batang.instance_count = posisi.size()
	var daun := MultiMesh.new()
	daun.transform_format = MultiMesh.TRANSFORM_3D
	var dm := SphereMesh.new()
	dm.radius = 2.6
	dm.height = 4.6
	daun.mesh = dm
	daun.instance_count = posisi.size()
	for i in posisi.size():
		var s := rng.randf_range(0.8, 1.5)
		var basis_pohon := Basis().scaled(Vector3(s, s, s))
		batang.set_instance_transform(i, Transform3D(basis_pohon, posisi[i] + Vector3.UP * 2.0 * s))
		daun.set_instance_transform(i, Transform3D(basis_pohon, posisi[i] + Vector3.UP * 5.2 * s))
	var mb := MultiMeshInstance3D.new()
	mb.multimesh = batang
	mb.material_override = _bahan(Color("78350f"))
	add_child(mb)
	var md := MultiMeshInstance3D.new()
	md.multimesh = daun
	md.material_override = _bahan(Color("15803d"))
	add_child(md)
