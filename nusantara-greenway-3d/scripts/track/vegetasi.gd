class_name Vegetasi
extends Node3D

const GRUP_HEMAT := "kurangi_hemat"
const PETAK := 110.0
const JARAK_TAMPAK := 360.0

var trek: TrackBuilder
var hindari: Array = []
var rng := RandomNumberGenerator.new()
var jumlah_tanam := {}

func bangun(t: TrackBuilder, zona_hindari: Array) -> void:
	trek = t
	hindari = zona_hindari
	rng.seed = 20261221
	var kelapa := [_mesh_kelapa(9.5, 0.9), _mesh_kelapa(11.5, 1.6), _mesh_kelapa(8.0, 0.4)]
	var pisang := [_mesh_pisang(2.4), _mesh_pisang(1.9)]
	var rindang := [_mesh_rindang(false), _mesh_rindang(false), _mesh_rindang(true)]
	var bambu := [_mesh_bambu(10), _mesh_bambu(8)]
	_tanam("kelapa", kelapa, 84, 0.5, 22.0, 0.85, 1.15)
	_tanam("pisang", pisang, 54, 0.5, 18.0, 0.9, 1.25)
	_tanam("rindang", rindang, 120, 8.0, 300.0, 0.8, 1.3)
	_tanam("bambu", bambu, 22, 4.0, 60.0, 0.85, 1.2)
	_tanam_pantai(kelapa, 46)

func _boleh(x: float, z: float, dekat: float, jauh: float) -> bool:
	if Vector2(x, z).length() > 470.0:
		return false
	if Jembatan.jarak_laut(x, z) > -14.0:
		return false
	if EnvironmentBuilder.di_zona_teras(x, z):
		return false
	for h in hindari:
		var z3: Vector3 = h
		if Vector2(x - z3.x, z - z3.y).length() < z3.z:
			return false
	var d := trek.jarak_bebas(x, z)
	return d > dekat and d < jauh

func _tanam(nama: String, meshes: Array, total: int, dekat: float, jauh: float, s_min: float, s_maks: float) -> void:
	var per: Array = []
	for m in meshes:
		per.append([])
	var coba := 0
	var n := 0
	while n < total and coba < total * 60:
		coba += 1
		var x := rng.randf_range(-430, 430)
		var z := rng.randf_range(-430, 430)
		if jauh < 100.0:
			var idx := rng.randi() % trek.jumlah
			var sisi := -1.0 if rng.randf() < 0.5 else 1.0
			var lepas := TrackBuilder.LEBAR / 2.0 + 0.7 + trek.lebar_lereng(idx) + rng.randf_range(dekat, jauh)
			var p := trek.titik[idx] + trek.kanan(idx) * sisi * lepas
			x = p.x
			z = p.z
		if not _boleh(x, z, dekat, jauh):
			continue
		var s := rng.randf_range(s_min, s_maks)
		var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.92, 1.08), s))
		per[n % meshes.size()].append(Transform3D(b, Vector3(x, trek.tanah_y() - 0.15, z)))
		n += 1
	jumlah_tanam[nama] = n
	_pasang(meshes, per)

func _tanam_pantai(meshes: Array, total: int) -> void:
	var per: Array = []
	for m in meshes:
		per.append([])
	var n := 0
	var coba := 0
	while n < total and coba < total * 30:
		coba += 1
		var t := rng.randf_range(-420.0, 420.0)
		var p := Jembatan.titik_pantai(t, trek.tanah_y() - 0.15, rng.randf_range(-30.0, -9.0))
		if EnvironmentBuilder.di_zona_teras(p.x, p.z):
			continue
		var kena := false
		for h in hindari:
			var z3: Vector3 = h
			if Vector2(p.x - z3.x, p.z - z3.y).length() < z3.z:
				kena = true
				break
		if kena:
			continue
		var s := rng.randf_range(0.9, 1.2)
		var a := Jembatan.arah_laut()
		var condong := Basis(Vector3(-a.z, 0, a.x), rng.randf_range(0.05, 0.2))
		var b := (condong * Basis(Vector3.UP, rng.randf() * TAU)).scaled(Vector3(s, s, s))
		per[n % meshes.size()].append(Transform3D(b, p))
		n += 1
	jumlah_tanam["kelapa_pantai"] = n
	_pasang(meshes, per)

func _pasang(meshes: Array, per: Array) -> void:
	for k in meshes.size():
		var petak := {}
		for t: Transform3D in per[k]:
			var kunci := Vector2i(floori(t.origin.x / PETAK), floori(t.origin.z / PETAK))
			if not petak.has(kunci):
				petak[kunci] = []
			petak[kunci].append(t)
		for kunci in petak:
			var daftar: Array = petak[kunci]
			var pusat := Vector3((kunci.x + 0.5) * PETAK, trek.tanah_y(), (kunci.y + 0.5) * PETAK)
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = meshes[k]
			mm.instance_count = daftar.size()
			for i in daftar.size():
				var t: Transform3D = daftar[i]
				mm.set_instance_transform(i, Transform3D(t.basis, t.origin - pusat))
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = mm
			mmi.position = pusat
			mmi.visibility_range_end = JARAK_TAMPAK
			mmi.visibility_range_end_margin = 20.0
			mmi.add_to_group(GRUP_HEMAT)
			add_child(mmi)

static func terapkan_hemat(pohon: SceneTree, hemat: bool) -> void:
	for n in pohon.get_nodes_in_group(GRUP_HEMAT):
		var mmi := n as MultiMeshInstance3D
		if mmi == null or mmi.multimesh == null:
			continue
		var penuh := mmi.multimesh.instance_count
		mmi.multimesh.visible_instance_count = int(penuh * 0.55) if hemat else -1

func _gabung(permukaan: Array) -> ArrayMesh:
	var mesh := ArrayMesh.new()
	for p in permukaan:
		var st: SurfaceTool = p[0]
		st.commit(mesh)
		mesh.surface_set_material(mesh.get_surface_count() - 1, p[1])
	return mesh

func _mesh_kelapa(tinggi: float, condong: float) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = int(tinggi * 100.0 + condong * 10.0)
	var batang := Rakit.baru()
	var jalur := []
	var jari := []
	for i in 11:
		var t := float(i) / 10.0
		jalur.append(Vector3(condong * t * t * 1.6, tinggi * t, condong * sin(t * 2.0) * 0.3))
		jari.append(lerpf(0.3, 0.19, t) + (0.14 if i == 0 else 0.0))
	for i in 10:
		var w := Color("7d6c57") if i % 2 == 0 else Color("6c5c49")
		Rakit.tabung(batang, [jalur[i], jalur[i + 1]], [jari[i], jari[i + 1]], 7, w.lightened(0.04 * float(i)))
	var puncak: Vector3 = jalur[10]
	Rakit.gumpal(batang, puncak + Vector3(0, 0.1, 0), Vector3(0.38, 0.32, 0.38), Color("5c6b24"), r, 3, 6)
	for k in 5:
		var a := TAU * float(k) / 5.0 + 0.4
		Rakit.gumpal(batang, puncak + Vector3(cos(a) * 0.3, -0.35, sin(a) * 0.3), Vector3(0.2, 0.22, 0.2), Color("6b6a22") if k % 2 == 0 else Color("7a5a22"), r, 3, 5)
	var daun := Rakit.baru()
	var jumlah := 13
	for k in jumlah:
		var a := TAU * float(k) / float(jumlah) + r.randf_range(-0.15, 0.15)
		var atas := k % 3 == 0
		var naik := r.randf_range(0.55, 0.85) if atas else r.randf_range(0.15, 0.45)
		var lengkung := r.randf_range(0.55, 0.75) if atas else r.randf_range(0.75, 1.0)
		var warna := Color("4f7f22") if k % 4 != 3 else Color("7d8a2c")
		Rakit.daun(daun, puncak + Vector3(cos(a) * 0.2, 0.05, sin(a) * 0.2), Vector3(cos(a), naik, sin(a)), r.randf_range(4.0, 4.8), r.randf_range(0.8, 0.95), lengkung, warna, 9, 0.22)
	return _gabung([[batang, BahanAlam.vegetasi()], [daun, BahanAlam.daun_tropis(26.0, 0.42, 0.1)]])

func _mesh_pisang(tinggi: float) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = int(tinggi * 77.0)
	var batang := Rakit.baru()
	Rakit.tabung(batang, [Vector3.ZERO, Vector3(0, tinggi * 0.5, 0), Vector3(0.04, tinggi, 0)], [0.22, 0.17, 0.13], 7, Color("6d6a3a"), Color("7f9a45"))
	var tandan := Vector3(0.35, tinggi * 0.85, 0.1)
	Rakit.tabung(batang, [Vector3(0.04, tinggi, 0), tandan + Vector3(0.1, 0.3, 0), tandan], [0.05, 0.05, 0.05], 5, Color("6f8a3a"))
	Rakit.gumpal(batang, tandan + Vector3(0, -0.25, 0), Vector3(0.28, 0.4, 0.28), Color("9fb03a"), r, 3, 6)
	Rakit.gumpal(batang, tandan + Vector3(0, -0.8, 0), Vector3(0.12, 0.2, 0.12), Color("6b2a3a"), r, 3, 5)
	var daun := Rakit.baru()
	for k in 7:
		var a := TAU * float(k) / 7.0 + r.randf_range(-0.2, 0.2)
		var warna := Color("5a9a2c").lerp(Color("74ad38"), r.randf())
		Rakit.daun(daun, Vector3(0.04, tinggi - 0.1, 0), Vector3(cos(a), r.randf_range(0.9, 1.4), sin(a)), r.randf_range(2.3, 2.9), r.randf_range(0.45, 0.55), r.randf_range(1.0, 1.4), warna, 8, 0.1)
	for k in 2:
		var a := TAU * float(k) / 2.0 + 1.0
		Rakit.daun(daun, Vector3(0, tinggi * 0.7, 0), Vector3(cos(a), -0.6, sin(a)), 1.5, 0.35, 0.4, Color("8a7a3a"), 6, 0.05)
	return _gabung([[batang, BahanAlam.vegetasi()], [daun, BahanAlam.daun_tropis(9.0, 0.0, 0.35)]])

func _mesh_rindang(lebar: bool) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 4242 if lebar else rng.randi()
	var st := Rakit.baru()
	var tinggi := 6.5 if lebar else r.randf_range(5.0, 7.0)
	Rakit.tabung(st, [Vector3.ZERO, Vector3(0.1, tinggi * 0.5, 0), Vector3(0, tinggi, 0.1)], [0.55, 0.42, 0.32], 7, Color("5b4632"), Color("6b5440"))
	for k in 3:
		var a := TAU * float(k) / 3.0 + r.randf()
		var ujung := Vector3(cos(a) * (3.5 if lebar else 1.8), tinggi + r.randf_range(0.5, 1.5), sin(a) * (3.5 if lebar else 1.8))
		Rakit.tabung(st, [Vector3(0, tinggi * 0.75, 0), ujung], [0.25, 0.12], 5, Color("5b4632"))
	var hijau := [Color("2f6522"), Color("3b7628"), Color("4a8530"), Color("356d24")]
	var gumpalan := 11 if lebar else 7
	for k in gumpalan:
		var a := r.randf() * TAU
		var jarak := r.randf_range(0.0, 5.0 if lebar else 2.2)
		var tengah := Vector3(cos(a) * jarak, tinggi + r.randf_range(0.8, 2.6) - (jarak * 0.15 if lebar else 0.0), sin(a) * jarak)
		var j := r.randf_range(2.0, 3.0) if lebar else r.randf_range(1.8, 2.8)
		Rakit.gumpal(st, tengah, Vector3(j, j * (0.55 if lebar else 0.8), j), hijau[k % hijau.size()], r, 5, 9)
	return _gabung([[st, BahanAlam.vegetasi()]])

func _mesh_bambu(batang_n: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = batang_n * 31
	var st := Rakit.baru()
	var daun := Rakit.baru()
	for k in batang_n:
		var a := r.randf() * TAU
		var dasar := Vector3(cos(a), 0, sin(a)) * r.randf_range(0.1, 0.9)
		var arah := Vector3(cos(a) * r.randf_range(0.08, 0.3), 1.0, sin(a) * r.randf_range(0.08, 0.3)).normalized()
		var tinggi := r.randf_range(8.0, 12.0)
		var jalur := []
		var jari := []
		for i in 7:
			var t := float(i) / 6.0
			jalur.append(dasar + arah * tinggi * t + Vector3(cos(a), 0, sin(a)) * t * t * 2.2)
			jari.append(lerpf(0.09, 0.05, t))
		Rakit.tabung(st, jalur, jari, 5, Color("8f9a35"), Color("b0b04a"))
		for i in range(3, 7):
			var p: Vector3 = jalur[i]
			for m in 2:
				var b := a + r.randf_range(-1.2, 1.2)
				Rakit.daun(daun, p, Vector3(cos(b), -0.05, sin(b)), r.randf_range(1.0, 1.5), 0.16, 0.25, Color("6f9a2a").lerp(Color("8fae3a"), r.randf()), 4, 0.0)
	return _gabung([[st, BahanAlam.vegetasi()], [daun, BahanAlam.daun_tropis(1.0, 0.0, 0.0)]])
