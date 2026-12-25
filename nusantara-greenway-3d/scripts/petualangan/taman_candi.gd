class_name TamanCandi
extends Node3D

const TEPI := 21.0
const SEL := 1.25
const TINGGI_GUNDUK := 1.9
const PARIT_KIRI := -4.6
const PARIT_KANAN := 11.0
const TINGGI_TANGGUL := 0.36
const PETAK_KECIL := 48.0
const PETAK_POHON := 55.0
const TAMPAK_KECIL_BALAP := 0.6

var trek: TrackBuilder
var lingkungan: EnvironmentBuilder
var jalur: JalurCandi
var jalan := PackedVector3Array()
var panjang := PackedFloat32Array()
var cabang := PackedVector3Array()
var panjang_cabang := PackedFloat32Array()
var total := 0.0
var y_tanah := 0.0
var parit := Vector2.ZERO
var hindari: Array = []
var derau := FastNoiseLite.new()
var kasar := FastNoiseLite.new()
var rng := RandomNumberGenerator.new()
var kotak := Rect2()
var jumlah := {}
var tanaman := {}

func bangun(t: TrackBuilder, ling: EnvironmentBuilder, j: JalurCandi) -> void:
	trek = t
	lingkungan = ling
	jalur = j
	var r := j.rancangan
	jalan = r["jalan"]
	panjang = r["panjang"]
	total = r["total"]
	cabang = r["cabang"]
	panjang_cabang = JalurCandi.panjang_garis(cabang)
	y_tanah = r["tanah_y"]
	var s0: float = float(RintanganJalan.rencana()["parit"]) * total
	parit = Vector2(s0, s0 + RintanganJalan.PANJANG_PARIT)
	derau.seed = 771
	derau.frequency = 0.075
	kasar.seed = 91
	kasar.frequency = 0.21
	rng.seed = 20261222
	hindari = DermagaHulu.zona_bebas(trek, lingkungan.jembatan)
	hindari.append_array(JelajahCandi.zona_bebas(trek))
	var b: Vector3 = r["bawah"]
	hindari.append(Vector3(b.x, b.z, 4.5))
	kotak = Rect2(jalan[0].x, jalan[0].z, 0, 0)
	for q in jalan:
		kotak = kotak.expand(Vector2(q.x, q.z))
	kotak = kotak.grow(TEPI + 2.0)
	_bangun_medan()
	_tanam()

func letak(x: float, z: float) -> Vector3:
	return JalurCandi.proyeksi(jalan, panjang, x, z)

func batas_kolam(s: float, lintang: float) -> float:
	var du := (s - (parit.x + parit.y) / 2.0) / ((parit.y - parit.x) / 2.0)
	var dl := (lintang - (PARIT_KIRI + PARIT_KANAN) / 2.0) / ((PARIT_KANAN - PARIT_KIRI) / 2.0)
	return pow(pow(absf(du), 3.0) + pow(absf(dl), 3.0), 1.0 / 3.0)

func tinggi(x: float, z: float) -> float:
	var l := letak(x, z)
	var f := l.x / total
	var d := l.y
	if d > TEPI:
		return -0.2
	var w := JalurCandi.lebar_di(f) / 2.0 + 0.3
	var bukit := JalurCandi.tinggi_bukit(f)
	var kuat := smoothstep(0.1, 0.24, f) * (1.0 - smoothstep(0.42, 0.56, f))
	var h := 0.0
	if l.z < 0.0:
		h = (bukit + kuat * TINGGI_GUNDUK * smoothstep(w, 7.5, d)) * (1.0 - smoothstep(9.0, 20.0, d))
	else:
		h = bukit * (1.0 - smoothstep(w + 0.5, 11.0, d))
	var luar := smoothstep(w + 0.6, w + 5.0, d) * (1.0 - smoothstep(13.0, 20.0, d))
	var ujung := smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(0.93, 1.0, f))
	h += luar * ujung * (0.55 + 0.75 * derau.get_noise_2d(x, z) + 0.22 * kasar.get_noise_2d(x, z))
	var bebas := trek.jarak_bebas(x, z)
	h *= smoothstep(1.0, 9.0, bebas)
	for q: Vector3 in hindari:
		var jauh := Vector2(x - q.x, z - q.y).length() - q.z
		if jauh < 5.0:
			h *= smoothstep(-2.0, 5.0, jauh)
	if l.z > 0.0 and f > JalurCandi.CABANG.x - 0.05 and f < JalurCandi.CABANG.y + 0.05:
		var lc := JalurCandi.proyeksi(cabang, panjang_cabang, x, z)
		var u := lc.x / panjang_cabang[panjang_cabang.size() - 1]
		var lereng := 1.0 - smoothstep(1.35, 3.4, lc.y)
		var tanggul := 1.0 - smoothstep(JalurCandi.JEMBATAN.x - 0.02, JalurCandi.JEMBATAN.x + 0.05, u) * (1.0 - smoothstep(JalurCandi.JEMBATAN.y - 0.05, JalurCandi.JEMBATAN.y + 0.02, u))
		var y_cabang := JalurCandi.titik_garis(cabang, panjang_cabang, lc.x).y - y_tanah
		h = lerpf(h, y_cabang - 0.07, lereng * tanggul)
	var kolam := batas_kolam(l.x, l.z)
	if kolam < 1.5 and d > w - 0.2:
		h = maxf(h * smoothstep(1.0, 1.25, kolam), TINGGI_TANGGUL * smoothstep(0.94, 1.04, kolam) * (1.0 - smoothstep(1.12, 1.45, kolam)))
	if d < w:
		h = minf(h, bukit - 0.1)
	return h if h > 0.02 else h - 0.12

func dunia(s: float, lintang: float) -> Vector3:
	var p := JalurCandi.titik_garis(jalan, panjang, s)
	var maju := JalurCandi.titik_garis(jalan, panjang, minf(s + 0.6, total)) - JalurCandi.titik_garis(jalan, panjang, maxf(s - 0.6, 0.0))
	maju.y = 0.0
	return p + maju.normalized().cross(Vector3.UP) * lintang

func _bangun_medan() -> void:
	var nx := int(kotak.size.x / SEL) + 1
	var nz := int(kotak.size.y / SEL) + 1
	var h := PackedFloat32Array()
	h.resize(nx * nz)
	for iz in nz:
		for ix in nx:
			h[iz * nx + ix] = tinggi(kotak.position.x + ix * SEL, kotak.position.y + iz * SEL)
	var titik := PackedVector3Array()
	var normal := PackedVector3Array()
	var warna := PackedColorArray()
	var nomor := PackedInt32Array()
	nomor.resize(nx * nz)
	nomor.fill(-1)
	var indeks := PackedInt32Array()
	for iz in nz - 1:
		for ix in nx - 1:
			var a := iz * nx + ix
			var sudut := [a, a + 1, a + nx + 1, a + nx]
			var tertinggi := maxf(maxf(h[sudut[0]], h[sudut[1]]), maxf(h[sudut[2]], h[sudut[3]]))
			if tertinggi <= 0.02:
				continue
			for i: int in sudut:
				if nomor[i] >= 0:
					continue
				nomor[i] = titik.size()
				var jx := i % nx
				var jz := i / nx
				var x := kotak.position.x + jx * SEL
				var z := kotak.position.y + jz * SEL
				titik.append(Vector3(x, y_tanah + h[i], z))
				var kiri := h[jz * nx + maxi(jx - 1, 0)]
				var kanan := h[jz * nx + mini(jx + 1, nx - 1)]
				var muka := h[maxi(jz - 1, 0) * nx + jx]
				var belakang := h[mini(jz + 1, nz - 1) * nx + jx]
				var n := Vector3(kiri - kanan, SEL * 2.0, muka - belakang).normalized()
				normal.append(n)
				var l := letak(x, z)
				var lumpur := (1.0 - smoothstep(1.02, 1.3, batas_kolam(l.x, l.z))) * 0.8
				lumpur = maxf(lumpur, smoothstep(0.9, 0.78, n.y) * 0.45)
				for g: float in JalurCandi.GULING:
					lumpur = maxf(lumpur, (1.0 - smoothstep(1.0, 1.9, absf(l.x - g * total))) * (1.0 - smoothstep(8.5, 10.5, l.y)) * 0.75)
				warna.append(Color(1, 1, 1, 1.0 - lumpur))
			for i: int in [0, 1, 2, 0, 2, 3]:
				indeks.append(nomor[sudut[i]])
	var isi := []
	isi.resize(Mesh.ARRAY_MAX)
	isi[Mesh.ARRAY_VERTEX] = titik
	isi[Mesh.ARRAY_NORMAL] = normal
	isi[Mesh.ARRAY_COLOR] = warna
	isi[Mesh.ARRAY_INDEX] = indeks
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, isi)
	var mi := MeshInstance3D.new()
	mi.name = "MedanCandi"
	mi.mesh = mesh
	MeshJauh.siapkan(mi)
	mi.material_override = BahanAlam.rumput()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func boleh(x: float, z: float, sela: float) -> bool:
	var l := letak(x, z)
	if l.y < JalurCandi.lebar_di(l.x / total) / 2.0 + 0.75 + sela or l.y > TEPI + 1.0:
		return false
	var masuk := jalur._jepit(Vector3(x, 0.0, z))
	if Vector2(masuk.x - x, masuk.z - z).length() < 1.05 + sela:
		return false
	if batas_kolam(l.x, l.z) < 1.0 + sela * 0.12:
		return false
	for g: float in JalurCandi.GULING:
		if absf(l.x - g * total) < 1.5 + sela and l.y < 9.6:
			return false
	for q: Vector3 in hindari:
		if Vector2(x - q.x, z - q.y).length() < q.z - 2.5 + sela:
			return false
	return trek.jarak_bebas(x, z) > 3.0 + sela

func _tanam() -> void:
	var tepian := lingkungan.tepian
	var veg := lingkungan.vegetasi
	var jenis := {
		"rumpun": [_mesh_rumpun.bind(0), _mesh_rumpun.bind(1)],
		"pakis": [_mesh_pakis.bind(0), _mesh_pakis.bind(1)],
		"keladi": [_mesh_keladi.bind(0), _mesh_keladi.bind(1)],
		"bunga": [_mesh_bunga.bind(0), _mesh_bunga.bind(1), _mesh_bunga.bind(2)],
		"semak": [tepian._mesh_semak.bind(0), tepian._mesh_semak.bind(1)],
		"batu": [tepian._mesh_batu.bind(0), tepian._mesh_batu.bind(2)],
		"gelagah": [tepian._mesh_gelagah.bind(0), tepian._mesh_gelagah.bind(1)],
		"eceng": [tepian._mesh_eceng.bind(0)],
		"kamboja": [_mesh_kamboja.bind(0), _mesh_kamboja.bind(1)],
		"pisang": [veg._mesh_pisang.bind(2.1)],
		"bambu": [veg._mesh_bambu.bind(8)],
		"rindang": [veg._mesh_rindang.bind(false, 77), veg._mesh_rindang.bind(false, 78)],
	}
	var isi := {}
	for nama: String in jenis:
		isi[nama] = []
	_tabur(isi["kamboja"], 19, 2.0, 2.6, 15.0, 0.85, 1.25, -1.0, 6.5)
	_tabur(isi["rindang"], 11, 3.0, 9.0, 20.0, 0.75, 1.1, -1.0, 9.0)
	_tabur(isi["pisang"], 14, 1.2, 6.0, 17.0, 0.85, 1.2, -1.0, 3.5)
	_tabur(isi["bambu"], 4, 2.0, 12.0, 19.0, 0.6, 0.85, -1.0, 12.0)
	_tabur(isi["semak"], 60, 0.9, 2.2, 19.0, 0.55, 1.15, -0.15, 2.2)
	_tabur(isi["batu"], 38, 0.3, 1.0, 18.0, 0.35, 1.25, -0.3, 1.8)
	_tabur(isi["pakis"], 120, 0.25, 0.4, 13.0, 0.75, 1.5, 0.02, 0.8)
	_tabur(isi["keladi"], 46, 0.3, 0.6, 12.0, 0.8, 1.35, 0.05, 1.1)
	_tabur(isi["bunga"], 70, 0.15, 0.1, 7.0, 0.8, 1.3, -0.05, 0.8)
	_tabur(isi["rumpun"], 420, 0.05, 0.0, 15.0, 0.7, 1.5, -0.35, 0.5)
	_tepi_kolam(isi)
	_petak_bunga(isi["bunga"])
	_semak_guling(isi["semak"])
	for nama: String in jenis:
		var buat: Array = jenis[nama]
		var meshes := Rakit.dua_rinci(func() -> Array:
			var hasil := []
			for c: Callable in buat:
				hasil.append(c.call())
			return hasil)
		var besar := nama in ["kamboja", "pisang", "bambu", "rindang"]
		_pasang(meshes, isi[nama], PETAK_POHON if besar else PETAK_KECIL, 46.0 if besar else 22.0, 260.0 if besar else (62.0 if nama in ["rumpun", "bunga", "pakis"] else 95.0), besar or nama in ["semak", "batu"])
		jumlah[nama] = isi[nama].size()
		tanaman[nama] = isi[nama]

func _tabur(daftar: Array, n: int, sela: float, dekat: float, jauh: float, s_min: float, s_maks: float, ambang: float, jarak_min: float) -> void:
	var ada := 0
	var coba := 0
	var geser := rng.randf_range(-300.0, 300.0)
	while ada < n and coba < n * 40:
		coba += 1
		var s := rng.randf_range(0.02, 0.985) * total
		var lebar := JalurCandi.lebar_di(s / total) / 2.0 + 0.75
		var lintang := (lebar + dekat + (jauh - dekat) * pow(rng.randf(), 1.5)) * (1.0 if rng.randf() < 0.5 else -1.0)
		var p := dunia(s, lintang)
		if ambang > -1.0 and derau.get_noise_2d(p.x * 1.4 + geser, p.z * 1.4) < ambang:
			continue
		if not boleh(p.x, p.z, sela):
			continue
		var rapat := false
		for t: Transform3D in daftar:
			if Vector2(t.origin.x - p.x, t.origin.z - p.z).length() < jarak_min:
				rapat = true
				break
		if rapat:
			continue
		_taruh(daftar, p.x, p.z, rng.randf_range(s_min, s_maks))
		ada += 1

func _taruh(daftar: Array, x: float, z: float, skala: float, turun := 0.05) -> void:
	var y := y_tanah + maxf(tinggi(x, z), 0.0) - turun
	var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(skala, skala * rng.randf_range(0.88, 1.14), skala))
	daftar.append(Transform3D(b, Vector3(x, y, z)))

func _tepi_kolam(isi: Dictionary) -> void:
	var tengah_s := (parit.x + parit.y) / 2.0
	var tengah_l := (PARIT_KIRI + PARIT_KANAN) / 2.0
	for k in 46:
		var a := TAU * (float(k) + rng.randf_range(-0.3, 0.3)) / 46.0
		var du := cos(a)
		var dl := sin(a)
		var n := pow(pow(absf(du), 3.0) + pow(absf(dl), 3.0), 1.0 / 3.0)
		var jauh := rng.randf_range(1.0, 1.12)
		var s := tengah_s + du / n * jauh * (parit.y - parit.x) / 2.0
		var l := tengah_l + dl / n * jauh * (PARIT_KANAN - PARIT_KIRI) / 2.0
		var p := dunia(s, l)
		var q := letak(p.x, p.z)
		var lc := JalurCandi.proyeksi(cabang, panjang_cabang, p.x, p.z)
		if q.y < 2.9 or lc.y < 2.3:
			continue
		var pilih := rng.randf()
		if pilih < 0.45:
			_taruh(isi["batu"], p.x, p.z, rng.randf_range(0.4, 0.85), 0.12)
		elif pilih < 0.75:
			_taruh(isi["gelagah"], p.x, p.z, rng.randf_range(0.6, 0.95))
		else:
			_taruh(isi["keladi"], p.x, p.z, rng.randf_range(0.9, 1.4))
	for k in 9:
		var p := dunia(rng.randf_range(parit.x + 1.2, parit.y - 1.2), rng.randf_range(PARIT_KIRI + 1.0, PARIT_KANAN - 1.4))
		var q := letak(p.x, p.z)
		var lc := JalurCandi.proyeksi(cabang, panjang_cabang, p.x, p.z)
		if q.y < 2.6 or lc.y < 0.4:
			continue
		var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * rng.randf_range(0.6, 0.9))
		isi["eceng"].append(Transform3D(b, Vector3(p.x, y_tanah + 0.2, p.z)))

func _petak_bunga(daftar: Array) -> void:
	for sisi: float in [-1.0, 1.0]:
		var s := (JalurCandi.HALAMAN.x - 0.075) * total
		while s < JalurCandi.HALAMAN.y * total:
			var lebar := JalurCandi.lebar_di(s / total) / 2.0
			for baris in 2:
				var p := dunia(s + rng.randf_range(-0.12, 0.12), sisi * (lebar + 1.3 + 0.55 * float(baris)))
				if boleh(p.x, p.z, -0.1):
					_taruh(daftar, p.x, p.z, rng.randf_range(0.85, 1.05))
			s += 0.62

func _semak_guling(daftar: Array) -> void:
	for g: float in JalurCandi.GULING:
		for ujung: float in [-1.0, 1.0]:
			for k in 6:
				var p := dunia(g * total + rng.randf_range(-1.9, 1.9), ujung * (RintanganJalan.LINTAS_GULING + rng.randf_range(-0.1, 1.3)))
				_taruh(daftar, p.x, p.z, rng.randf_range(0.8, 1.15), 0.15)

func _pasang(meshes: Array, daftar: Array, petak: float, rinci: float, tampak: float, bayangan: bool) -> void:
	var ragam: int = meshes[0].size()
	var per := {}
	for i in daftar.size():
		var t: Transform3D = daftar[i]
		var kunci := Vector3i(floori(t.origin.x / petak), floori(t.origin.z / petak), rng.randi() % ragam)
		if not per.has(kunci):
			per[kunci] = []
		per[kunci].append(t)
	for kunci: Vector3i in per:
		var pusat := Vector3((kunci.x + 0.5) * petak, y_tanah, (kunci.y + 0.5) * petak)
		Vegetasi.pasang_petak(self, [meshes[0][kunci.z], meshes[1][kunci.z]], per[kunci], pusat, rinci, tampak, bayangan, null, Vector2(rinci, tampak * TAMPAK_KECIL_BALAP) if tampak < 100.0 else Vector2.ZERO)

func _jadi(st: SurfaceTool, bahan: Material, mesh: ArrayMesh = null) -> ArrayMesh:
	if mesh == null:
		mesh = ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(mesh.get_surface_count() - 1, bahan)
	return mesh

func _mesh_rumpun(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 1100 + v
	var st := Rakit.baru()
	for k in (7 if Rakit.ringan else 15 + v * 3):
		var a := r.randf() * TAU
		var d := r.randf_range(0.0, 0.28)
		var warna := Color("4f7a2b").lerp(Color("8ea645"), r.randf() * (0.6 + 0.2 * v))
		Rakit.daun(st, Vector3(cos(a) * d, 0, sin(a) * d), Vector3(cos(a), r.randf_range(1.6, 2.8), sin(a)), r.randf_range(0.2, 0.34), 0.022 if not Rakit.ringan else 0.04, r.randf_range(0.5, 1.2), warna, 4, 0.0)
	return _jadi(st, BahanAlam.vegetasi())

func _mesh_pakis(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 1200 + v
	var st := Rakit.baru()
	var n := 9 + v * 3
	for k in n:
		var a := TAU * float(k) / float(n) + r.randf_range(-0.2, 0.2)
		var muda := k % 4 == 0
		var warna := Color("3f7a2c").lerp(Color("74a83e"), r.randf() * 0.7 + (0.3 if muda else 0.0))
		Rakit.daun(st, Vector3(cos(a) * 0.04, 0.02, sin(a) * 0.04), Vector3(cos(a), r.randf_range(1.5, 2.0) if muda else r.randf_range(0.8, 1.25), sin(a)), r.randf_range(0.62, 0.92), r.randf_range(0.13, 0.18), r.randf_range(0.95, 1.35), warna, 7, 0.12)
	return _jadi(st, BahanAlam.daun_tropis(17.0, 0.38, 0.0))

func _mesh_keladi(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 1300 + v
	var batang := Rakit.baru()
	var st := Rakit.baru()
	for k in 6 + v * 2:
		var a := TAU * float(k) / float(6 + v * 2) + r.randf_range(-0.35, 0.35)
		var t := r.randf_range(0.35, 0.85)
		var atas := Vector3(cos(a) * t * 0.55, t, sin(a) * t * 0.55)
		Rakit.tabung(batang, [Vector3.ZERO, atas * Vector3(0.35, 0.6, 0.35), atas], [0.022, 0.018, 0.013], 5, Color("6d8a3c"))
		var ukuran := r.randf_range(0.34, 0.5)
		var ke := Vector3(cos(a), 0, sin(a))
		var warna := (Color("3f7d38") if v == 0 else Color("5b8f45")).lerp(Color("86ac4b"), r.randf() * 0.35)
		Rakit.daun(st, atas - ke * ukuran * 0.28, Vector3(ke.x, 0.35, ke.z), ukuran * 1.25, ukuran * 0.42, 0.75, warna, 6, 0.25)
	var mesh := _jadi(batang, BahanAlam.vegetasi())
	return _jadi(st, BahanAlam.daun_tropis(9.0, 0.0, 0.0), mesh)

func _mesh_bunga(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 1400 + v
	var st := Rakit.baru()
	var kelopak: Array = [[Color("f59e0b"), Color("fbbf24")], [Color("d9365e"), Color("f472a0")], [Color("f4f0e6"), Color("e9c9ef")]][v]
	for k in 3:
		var a := r.randf() * TAU
		Rakit.rimbun(st, Vector3(cos(a) * 0.12, 0.15, sin(a) * 0.12), Vector3(0.2, 0.16, 0.2), Color("4a7c31").lerp(Color("649836"), r.randf()), r, 0.9, 3, 7, 8)
	for k in (5 if Rakit.ringan else 9):
		var a := r.randf() * TAU
		var d := r.randf_range(0.03, 0.27)
		var p := Vector3(cos(a) * d, 0.36 - d * 0.45, sin(a) * d)
		var warna: Color = kelopak[k % 2]
		var n := (Vector3.UP + p * 1.5).normalized()
		var helai := 5
		var x := n.cross(Vector3.RIGHT).normalized()
		var z := x.cross(n)
		st.set_uv(Vector2.ZERO)
		for m in helai:
			var u := TAU * float(m) / float(helai) + a
			var arah := x * cos(u) + z * sin(u)
			var sm := n.cross(arah)
			var pj := 0.075 if not Rakit.ringan else 0.09
			Rakit.segi4(st, p, p + arah * pj * 0.6 + sm * pj * 0.42 + n * 0.012, p + arah * pj + n * 0.02, p + arah * pj * 0.6 - sm * pj * 0.42 + n * 0.012, n, warna)
		if not Rakit.ringan:
			Rakit.gumpal(st, p + n * 0.012, Vector3.ONE * 0.018, Color("b45309"), r, 2, 5)
	return _jadi(st, BahanAlam.vegetasi())

func _mesh_kamboja(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 1500 + v
	var batang := Rakit.baru()
	var daun := Rakit.baru()
	var kulit := Color("9b9184")
	var pangkal := Vector3.ZERO
	var simpul := Vector3(0.15, 1.25, 0.05)
	Rakit.tabung(batang, [pangkal, simpul * Vector3(0.3, 0.5, 0.3), simpul], [0.21, 0.16, 0.14], 8, kulit, kulit.lightened(0.08))
	var cabang_n := 4 + v
	for k in cabang_n:
		var a := TAU * float(k) / float(cabang_n) + r.randf_range(-0.3, 0.3)
		var ke := Vector3(cos(a), 0, sin(a))
		var siku := simpul + ke * r.randf_range(0.5, 0.75) + Vector3.UP * r.randf_range(0.5, 0.8)
		Rakit.tabung(batang, [simpul - Vector3.UP * 0.1, simpul.lerp(siku, 0.55) + ke * 0.1, siku], [0.12, 0.1, 0.085], 7, kulit)
		for m in 2:
			var b := a + (float(m) - 0.5) * 1.3
			var ke2 := Vector3(cos(b), 0, sin(b))
			var ujung := siku + ke2 * r.randf_range(0.4, 0.7) + Vector3.UP * r.randf_range(0.55, 0.85)
			Rakit.tabung(batang, [siku, siku.lerp(ujung, 0.5) + ke2 * 0.08, ujung], [0.08, 0.07, 0.06], 6, kulit.lightened(0.05))
			var helai := 6 if Rakit.ringan else 11
			for h in helai:
				var c := TAU * float(h) / float(helai) + r.randf_range(-0.2, 0.2)
				Rakit.daun(daun, ujung, Vector3(cos(c), r.randf_range(0.35, 1.0), sin(c)), r.randf_range(0.5, 0.72), 0.15 if Rakit.ringan else 0.11, r.randf_range(0.5, 0.95), Color("3f7a33").lerp(Color("6f9f42"), r.randf()), 5, 0.12)
			for h in (3 if Rakit.ringan else 6):
				var c := r.randf() * TAU
				var p := ujung + Vector3(cos(c) * 0.13, r.randf_range(0.1, 0.24), sin(c) * 0.13)
				var n := (Vector3.UP + Vector3(cos(c), 0, sin(c)) * 0.8).normalized()
				var x := n.cross(Vector3.RIGHT).normalized()
				var z := x.cross(n)
				for w in 5:
					var u := TAU * float(w) / 5.0
					var arah := x * cos(u) + z * sin(u)
					var sm := n.cross(arah)
					var pj := 0.1
					Rakit.segi4(batang, p, p + arah * pj * 0.55 + sm * pj * 0.4, p + arah * pj + n * 0.02, p + arah * pj * 0.6 - sm * pj * 0.25, n, Color("fff6dc") if w % 2 == 0 else Color("fdeebb"))
	var mesh := _jadi(batang, BahanAlam.vegetasi())
	return _jadi(daun, BahanAlam.daun_tropis(12.0, 0.0, 0.0), mesh)
