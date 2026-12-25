class_name Vegetasi
extends Node3D

const GRUP_HEMAT := "kurangi_hemat"
const PETAK := 110.0
const JARAK_TAMPAK := 360.0
const JARAK_RINCI := 135.0
const JARAK_SILUET := 175.0
const KALI_JARAK := [1.0, 0.8, 0.65, 0.52, 0.4]
const SISA_TANAM := [1.0, 1.0, 0.7, 0.55, 0.4]
const SELA_RINCI := 6.0
const GRUP_BALAP := "hemat_balap"
const META_BALAP := "jarak_balap"
const HIASAN_KECIL := 7.0
const JARAK_HIASAN_BALAP := 60.0

static var balap := false
static var tingkat_hemat := 0

var trek: TrackBuilder
var hindari: Array = []
var rng := RandomNumberGenerator.new()
var jumlah_tanam := {}
var kampung: KampungNusantara
var tanaman_kampung := {}
var siluet := {}

func bangun(t: TrackBuilder, zona_hindari: Array, desa: KampungNusantara) -> void:
	trek = t
	hindari = zona_hindari
	kampung = desa
	tanaman_kampung = desa.tanaman()
	rng.seed = 20261221
	var benih := [rng.randi(), rng.randi()]
	var kelapa := Rakit.dua_rinci(func() -> Array: return [_mesh_kelapa(9.5, 0.9), _mesh_kelapa(11.5, 1.6), _mesh_kelapa(8.0, 0.4)])
	var pisang := Rakit.dua_rinci(func() -> Array: return [_mesh_pisang(2.4), _mesh_pisang(1.9)])
	var rindang := Rakit.dua_rinci(func() -> Array: return [_mesh_rindang(false, benih[0]), _mesh_rindang(false, benih[1]), _mesh_rindang(true)])
	var bambu := Rakit.dua_rinci(func() -> Array: return [_mesh_bambu(10), _mesh_bambu(8)])
	siluet = {
		"kelapa": Rakit.siluet_dari(func() -> Mesh: return _mesh_kelapa(9.5, 0.9)),
		"pisang": Rakit.siluet_dari(func() -> Mesh: return _mesh_pisang(2.4)),
		"rindang": Rakit.siluet_dari(func() -> Mesh: return _mesh_rindang(false, benih[0])),
		"lebar": Rakit.siluet_dari(func() -> Mesh: return _mesh_rindang(true)),
		"bambu": Rakit.siluet_dari(func() -> Mesh: return _mesh_bambu(10)),
	}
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
	var ragam: int = meshes[0].size()
	var per: Array = []
	for m in ragam:
		per.append([])
	var titipan: Array = tanaman_kampung.get(nama, [])
	for i in titipan.size():
		per[i % ragam].append(titipan[i])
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
		if not kampung.memuat(x, z):
			per[n % ragam].append(Transform3D(b, Vector3(x, trek.tanah_y() - 0.15, z)))
		n += 1
	jumlah_tanam[nama] = n
	_pasang(nama, meshes, per)

func _tanam_pantai(meshes: Array, total: int) -> void:
	var ragam: int = meshes[0].size()
	var per: Array = []
	for m in ragam:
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
		per[n % ragam].append(Transform3D(b, p))
		n += 1
	jumlah_tanam["kelapa_pantai"] = n
	_pasang("kelapa", meshes, per)

func _pasang(nama: String, meshes: Array, per: Array) -> void:
	var jauh := {}
	for k in per.size():
		var petak := {}
		for t: Transform3D in per[k]:
			var kunci := Vector2i(floori(t.origin.x / PETAK), floori(t.origin.z / PETAK))
			if not petak.has(kunci):
				petak[kunci] = []
			petak[kunci].append(t)
		for kunci: Vector2i in petak:
			pasang_petak(self, [meshes[0][k], meshes[1][k]], petak[kunci], _pusat_petak(kunci), JARAK_RINCI, JARAK_SILUET, true)
			var bentuk := [kunci, "lebar" if nama == "rindang" and k == per.size() - 1 else nama]
			if not jauh.has(bentuk):
				jauh[bentuk] = []
			var isi: Array = petak[kunci]
			for i in isi.size():
				jauh[bentuk].append([float(i) / float(isi.size()), isi[i]])
	for bentuk: Array in jauh:
		jauh[bentuk].sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
		var mmi := pasang_kelompok(self, siluet[bentuk[1]], jauh[bentuk].map(func(a: Array) -> Transform3D: return a[1]), _pusat_petak(bentuk[0]), false)
		mmi.visibility_range_begin = JARAK_SILUET
		mmi.visibility_range_begin_margin = SELA_RINCI
		mmi.visibility_range_end = JARAK_TAMPAK
		mmi.visibility_range_end_margin = 15.0
		mmi.set_meta(PetaBayangan.META, false)

func _pusat_petak(kunci: Vector2i) -> Vector3:
	return Vector3((kunci.x + 0.5) * PETAK, trek.tanah_y(), (kunci.y + 0.5) * PETAK)

static func pasang_kelompok(induk: Node3D, mesh: Mesh, isi: Array, pusat: Vector3, bayangan: bool) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = isi.size()
	for i in isi.size():
		var t: Transform3D = isi[i]
		mm.set_instance_transform(i, Transform3D(t.basis, t.origin - pusat))
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.position = pusat
	if not bayangan:
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.add_to_group(GRUP_HEMAT)
	induk.add_child(mmi)
	return mmi

static func pasang_petak(induk: Node3D, meshes: Array, isi: Array, pusat: Vector3, batas: float, tampak: float, bayangan: bool, utuh: GeometryInstance3D = null, jarak_balap := Vector2.ZERO) -> void:
	var rinci := pasang_kelompok(induk, meshes[0], isi, pusat, bayangan)
	rinci.visibility_range_end = batas
	rinci.visibility_range_end_margin = SELA_RINCI
	var jauh := pasang_kelompok(induk, meshes[1], isi, pusat, bayangan)
	jauh.visibility_range_begin = batas
	jauh.visibility_range_begin_margin = SELA_RINCI
	jauh.visibility_range_end = tampak
	jauh.visibility_range_end_margin = 15.0
	rinci.set_meta(PetaBayangan.META, false)
	jauh.set_meta(PetaBayangan.META, bayangan)
	var kotak := rinci.multimesh.get_aabb()
	for mmi: MultiMeshInstance3D in [rinci, jauh]:
		mmi.custom_aabb = kotak
		if jarak_balap != Vector2.ZERO:
			tandai_balap(mmi, 0.0 if mmi == rinci else jarak_balap.x, jarak_balap.x if mmi == rinci else jarak_balap.y)
		if utuh != null:
			mmi.visibility_parent = mmi.get_path_to(utuh)

static func tandai_balap(n: GeometryInstance3D, awal: float, akhir: float) -> void:
	n.set_meta(META_BALAP, Vector2(awal, akhir))
	n.add_to_group(GRUP_BALAP)

static func tandai_hiasan(akar: Node) -> void:
	for n: GeometryInstance3D in akar.find_children("*", "GeometryInstance3D", true, false):
		if n is MultiMeshInstance3D or n.has_meta(META_BALAP) or n.visibility_range_begin > 0.0:
			continue
		if n is Label3D or n.get_aabb().get_longest_axis_size() <= HIASAN_KECIL:
			tandai_balap(n, 0.0, JARAK_HIASAN_BALAP)

static func atur_balap(pohon: SceneTree, ya: bool) -> void:
	balap = ya
	for n in pohon.get_nodes_in_group(GRUP_BALAP):
		_atur_jarak(n as GeometryInstance3D)

static func _atur_jarak(n: GeometryInstance3D) -> void:
	if not n.has_meta("jarak_asli"):
		n.set_meta("jarak_asli", Vector2(n.visibility_range_begin, n.visibility_range_end))
	var jarak: Vector2 = n.get_meta(META_BALAP if balap and n.has_meta(META_BALAP) else "jarak_asli")
	if n.is_in_group(GRUP_HEMAT):
		jarak *= KALI_JARAK[tingkat_hemat]
	n.visibility_range_begin = jarak.x
	n.visibility_range_end = jarak.y

static func terapkan_hemat(pohon: SceneTree, tingkat: int) -> void:
	tingkat_hemat = clampi(tingkat, 0, KALI_JARAK.size() - 1)
	for n in pohon.get_nodes_in_group(GRUP_HEMAT):
		var mmi := n as MultiMeshInstance3D
		if mmi == null or mmi.multimesh == null:
			continue
		var penuh := mmi.multimesh.instance_count
		mmi.multimesh.visible_instance_count = int(ceilf(penuh * SISA_TANAM[tingkat_hemat])) if tingkat_hemat > 1 else -1
		_atur_jarak(mmi)

func _gabung(permukaan: Array) -> ArrayMesh:
	var mesh := ArrayMesh.new()
	for p in permukaan:
		var st: SurfaceTool = p[0]
		Rakit.selesai(st, mesh)
		mesh.surface_set_material(mesh.get_surface_count() - 1, p[1])
	return mesh

func _mesh_kelapa(tinggi: float, condong: float) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = int(tinggi * 100.0 + condong * 10.0)
	var batang := Rakit.baru()
	var jalur := []
	var jari := []
	var ruas := 4 if Rakit.ringan else 10
	for i in ruas + 1:
		var t := float(i) / float(ruas)
		jalur.append(Vector3(condong * t * t * 1.6, tinggi * t, condong * sin(t * 2.0) * 0.3))
		jari.append(lerpf(0.3, 0.19, t) + (0.14 if i == 0 else 0.0))
	for i in ruas:
		var w := Color("7d6c57") if i % 2 == 0 else Color("6c5c49")
		Rakit.tabung(batang, [jalur[i], jalur[i + 1]], [jari[i], jari[i + 1]], 7, w.lightened(0.4 * float(i) / float(ruas)))
	var puncak: Vector3 = jalur[ruas]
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

func _mesh_rindang(lebar: bool, benih := 4242) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = benih
	var st := Rakit.baru()
	var tinggi := 6.5 if lebar else r.randf_range(5.0, 7.0)
	Rakit.tabung(st, [Vector3.ZERO, Vector3(0.1, tinggi * 0.5, 0), Vector3(0, tinggi, 0.1)], [0.55, 0.42, 0.32], 9, Color("8a745a"), Color("97826a"))
	for k in 3:
		var a := TAU * float(k) / 3.0 + r.randf()
		var ujung := Vector3(cos(a) * (3.5 if lebar else 1.8), tinggi + r.randf_range(0.5, 1.5), sin(a) * (3.5 if lebar else 1.8))
		Rakit.tabung(st, [Vector3(0, tinggi * 0.75, 0), ujung], [0.25, 0.12], 6, Color("8a745a"))
	var hijau := [Color("4a8433"), Color("569439"), Color("649f42"), Color("4f8b36")]
	var gumpalan := 11 if lebar else 8
	for k in gumpalan:
		var a := TAU * float(k) / float(gumpalan) * 1.9 + r.randf_range(-0.3, 0.3)
		var jarak := (r.randf_range(2.4, 5.0) if lebar else r.randf_range(1.2, 2.3)) if k > 1 else r.randf_range(0.0, 0.7)
		var naik := r.randf_range(2.0, 2.9) if k < 2 else r.randf_range(0.7, 1.9)
		var tengah := Vector3(cos(a) * jarak, tinggi + naik - (jarak * 0.15 if lebar else 0.0), sin(a) * jarak)
		var j := r.randf_range(2.0, 2.9) if lebar else r.randf_range(1.8, 2.6)
		Rakit.rimbun(st, tengah, Vector3(j, j * (0.62 if lebar else 0.86), j), hijau[k % hijau.size()], r, 3.0)
	return _gabung([[st, BahanAlam.vegetasi(false)]])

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
				var panjang := r.randf_range(1.0, 1.5)
				var hijau := Color("6f9a2a").lerp(Color("8fae3a"), r.randf())
				if Rakit.ringan and (i + m) % 2 == 1:
					continue
				Rakit.daun(daun, p, Vector3(cos(b), -0.05, sin(b)), panjang, 0.27 if Rakit.ringan else 0.16, 0.25, hijau, 4, 0.0)
	return _gabung([[st, BahanAlam.vegetasi()], [daun, BahanAlam.daun_tropis(1.0, 0.0, 0.0)]])
