class_name TrackBuilder
extends Node3D

const LEBAR := 15.0
const TINGGI_DINDING := 1.4
const TEBAL_BIBIR := 0.18
const JUMLAH_TITIK := 16
const JEMBATAN_AWAL := 132
const JEMBATAN_RUAS := 34
const KABEL_AWAL := 40
const KABEL_RUAS := 64
const ISI_PETAK := 12
const DESA := 218
const TINGGI_PENGAMAN := 11.0
const AMAN_SEBELUM := 18
const AMAN_SESUDAH := 52
const AMAN_GELOMBANG := 48

var lereng: MeshInstance3D
var kurva := Curve3D.new()
var titik: PackedVector3Array = PackedVector3Array()
var jumlah := 0
var batas_bawah := 0.0
var jarak: PackedFloat32Array = PackedFloat32Array()
var jembatan_awal := 0
var jembatan_akhir := 0
var kabel_awal := 0
var kabel_akhir := 0
var bibir: Array[Dictionary] = []
var gelombang := 0
var _titik_bebas := PackedVector3Array()
var _petak_bebas := PackedVector3Array()

func bangun() -> void:
	_buat_kurva()
	_buat_jalan()
	_buat_dinding()
	_buat_pengaman()
	_buat_garis_start()
	_buat_lereng()
	_buat_tanah()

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
	var sirkuit := JalurSirkuit.susun(kurva.get_baked_points())
	titik = sirkuit["titik"]
	bibir = sirkuit["bibir"]
	gelombang = sirkuit["gelombang"]
	jumlah = titik.size() - 1
	batas_bawah = JalurSirkuit.BATAS_BAWAH
	for p in titik:
		batas_bawah = minf(batas_bawah, p.y)
	jembatan_awal = JEMBATAN_AWAL
	jembatan_akhir = jembatan_awal + JEMBATAN_RUAS
	kabel_awal = KABEL_AWAL
	kabel_akhir = KABEL_AWAL + KABEL_RUAS
	jarak.resize(jumlah + 1)
	jarak[0] = 0.0
	for i in jumlah:
		jarak[i + 1] = jarak[i] + titik[i].distance_to(titik[(i + 1) % jumlah])

func di_jembatan(i: int, sela := 1) -> bool:
	var k := posmod(i, jumlah)
	if k >= kabel_awal - sela and k <= kabel_akhir + sela:
		return true
	return k >= jembatan_awal - sela and k <= jembatan_akhir + sela

func tanah_y() -> float:
	return batas_bawah - 2.5

func lebar_lereng(i: int) -> float:
	return minf(1.1 * (titik[i % jumlah].y - tanah_y()) + 2.0, 15.0)

func jarak_bebas(x: float, z: float) -> float:
	if _petak_bebas.is_empty():
		_siapkan_bebas()
	var p := Vector2(x, z)
	var terbaik := INF
	for b in _petak_bebas.size():
		var petak := _petak_bebas[b]
		if p.distance_to(Vector2(petak.x, petak.y)) - petak.z >= terbaik:
			continue
		for k in range(b * ISI_PETAK, mini((b + 1) * ISI_PETAK, _titik_bebas.size())):
			var t := _titik_bebas[k]
			terbaik = minf(terbaik, Vector2(x - t.x, z - t.y).length() - t.z)
	return terbaik

func _siapkan_bebas() -> void:
	for k in range(0, jumlah, 2):
		_titik_bebas.append(Vector3(titik[k].x, titik[k].z, LEBAR / 2.0 + 0.7 + lebar_lereng(k)))
	for awal in range(0, _titik_bebas.size(), ISI_PETAK):
		var akhir := mini(awal + ISI_PETAK, _titik_bebas.size())
		var tengah := Vector2.ZERO
		for k in range(awal, akhir):
			tengah += Vector2(_titik_bebas[k].x, _titik_bebas[k].y) / float(akhir - awal)
		var jari := 0.0
		for k in range(awal, akhir):
			jari = maxf(jari, tengah.distance_to(Vector2(_titik_bebas[k].x, _titik_bebas[k].y)) + _titik_bebas[k].z)
		_petak_bebas.append(Vector3(tengah.x, tengah.y, jari + 0.001))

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
		var v1 := jarak[i]
		var v2 := jarak[i + 1]
		var warna: Color = warna_fn.call(i)
		var normal := (b1 - a1).cross(a2 - a1)
		var susun := [[a1, Vector2(0, v1)], [b1, Vector2(1, v1)], [a2, Vector2(0, v2)], [b1, Vector2(1, v1)], [b2, Vector2(1, v2)], [a2, Vector2(0, v2)]]
		if absf(offset_a - offset_b) > 0.001 and normal.y > 0.0:
			susun = [susun[0], susun[2], susun[1], susun[3], susun[5], susun[4]]
		for v in susun:
			st.set_color(warna)
			st.set_uv(v[1])
			st.add_vertex(v[0])
	st.index()
	st.generate_normals()
	return Rakit.selesai(st)

func _tambah_mesh(mesh: ArrayMesh, bahan: Material, tabrakan: bool, dua_sisi := false, bayang := true) -> void:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = bahan
	if not bayang:
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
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
	var mesh := _pita(-LEBAR / 2.0 - 0.6, LEBAR / 2.0 + 0.6, 0.0, 0.0, func(_i): return Color(1, 1, 1))
	_tambah_mesh(mesh, BahanAlam.aspal(), true, true, false)

func _buat_dinding() -> void:
	var warna_fn := func(i):
		if di_jembatan(i, 0):
			return Color("c9c6bd")
		return Color("d6453b") if (i / 3) % 2 == 0 else Color("eeeeea")
	for sisi: float in [-1.0, 1.0]:
		var dasar: float = sisi * (LEBAR / 2.0 + 0.5)
		var mesh := _pita(dasar, dasar, 0.0, TINGGI_DINDING, warna_fn)
		_tambah_mesh(mesh, BahanAlam.dinding(), true, true)
		var atas := _pita(dasar - TEBAL_BIBIR, dasar + TEBAL_BIBIR, TINGGI_DINDING, TINGGI_DINDING, func(_i): return Color("9a9a96"))
		var m := _bahan(Color(1, 1, 1), 0.8, true)
		m.vertex_color_use_as_albedo = true
		m.vertex_color_is_srgb = true
		_tambah_mesh(atas, m, false, false, false)
		var bibir := Penghalang.badan(self)
		for tepi: float in [-TEBAL_BIBIR, TEBAL_BIBIR]:
			Penghalang.muka(bibir, _pita(dasar + tepi, dasar + tepi, 0.0, TINGGI_DINDING, func(_i): return Color.WHITE).get_faces())

func zona_lompat(i: int) -> bool:
	for b in bibir:
		var u := i - int(b["idx"])
		if u >= -AMAN_SEBELUM and u <= AMAN_SESUDAH:
			return true
	return i >= gelombang - 4 and i <= gelombang + AMAN_GELOMBANG

func _buat_pengaman() -> void:
	var segi := PackedVector3Array()
	var naik := Vector3.UP * TINGGI_PENGAMAN
	for i in jumlah:
		if not zona_lompat(i):
			continue
		var j := (i + 1) % jumlah
		for sisi: float in [-1.0, 1.0]:
			var a := titik[i] + kanan(i) * sisi * (LEBAR / 2.0 + 0.5)
			var b := titik[j] + kanan(j) * sisi * (LEBAR / 2.0 + 0.5)
			segi.append_array([a, b, b + naik, a, b + naik, a + naik])
	var badan := StaticBody3D.new()
	badan.name = "PengamanLompat"
	add_child(badan)
	Penghalang.muka(badan, segi)

func _buat_lereng() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var dasar := tanah_y() - 0.3
	for sisi: float in [-1.0, 1.0]:
		for i in jumlah:
			if di_jembatan(i, 0) and di_jembatan(i + 1, 0):
				continue
			var j := (i + 1) % jumlah
			var ki := kanan(i) * sisi
			var kj := kanan(j) * sisi
			var tepi := LEBAR / 2.0 + 0.45
			var a1 := titik[i] + ki * tepi + Vector3.DOWN * 0.05
			var a2 := titik[j] + kj * tepi + Vector3.DOWN * 0.05
			var b1 := titik[i] + ki * (tepi + lebar_lereng(i))
			var b2 := titik[j] + kj * (tepi + lebar_lereng(j))
			b1.y = dasar
			b2.y = dasar
			var gelap := Color(0.92, 0.9, 0.85)
			var terang := Color(1, 1, 1)
			for v in [[a1, gelap], [a2, gelap], [b1, terang], [b1, terang], [a2, gelap], [b2, terang]]:
				st.set_color(v[1])
				st.add_vertex(v[0])
	st.generate_normals()
	var mi := MeshInstance3D.new()
	mi.mesh = Rakit.selesai(st)
	mi.material_override = BahanAlam.rumput()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	lereng = mi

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
	var mesh := Rakit.selesai(st)
	var m := _bahan(Color(1, 1, 1), 0.6, true)
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	_tambah_mesh(mesh, m, false, false, false)

func _buat_tanah() -> void:
	var tanah := MeshInstance3D.new()
	var bidang := PlaneMesh.new()
	bidang.size = Vector2(1400, 1400)
	tanah.mesh = bidang
	tanah.position = Vector3(0, tanah_y(), 0)
	tanah.material_override = BahanAlam.rumput()
	tanah.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(tanah)
