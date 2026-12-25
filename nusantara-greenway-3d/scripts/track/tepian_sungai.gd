class_name TepianSungai
extends Node3D

const LANGKAH := 2.4
const JARAK_TAMPAK := 230.0
const PETAK := 90.0
const JARAK_KECIL := 150.0
const JARAK_RINCI := 100.0
const JARAK_RINCI_BALAP := 45.0
const JARAK_KECIL_BALAP := 95.0
const KECIL := ["batu", "semak", "gelagah", "eceng", "kayu"]
const SEPI_TREK := 5.0
const TINGGI_TANGGUL := 0.12
const LINTANG_LUAR := [0.9, 1.9, 3.2, 4.8, 6.6]
const TINGGI_BAKI := 0.19

var trek: TrackBuilder
var jembatan: Jembatan
var alur: AlurSungai
var hindari: Array = []
var rng := RandomNumberGenerator.new()
var jumlah := {}
var posisi_tanam := PackedVector3Array()
var tanah_y := 0.0

static func tinggi_tepi(luar: float, masuk := 0.6) -> float:
	var puncak := Jembatan.AIR_Y + TINGGI_TANGGUL
	if luar >= 0.9:
		return puncak - (puncak + 0.04) * smoothstep(1.1, 6.6, luar)
	if luar >= -masuk:
		var u := (0.9 - luar) / (0.9 + masuk)
		return puncak - TINGGI_TANGGUL * u * u
	return Jembatan.AIR_Y - 0.3 * clampf((-masuk - luar) / 0.7, 0.0, 1.0)

func bangun(t: TrackBuilder, j: Jembatan, veg: Vegetasi, zona: Array) -> void:
	trek = t
	jembatan = j
	hindari = zona
	tanah_y = t.tanah_y()
	alur = AlurSungai.new(j, tanah_y + Jembatan.AIR_Y)
	rng.seed = 1_7_08_45
	_bangun_tepi()
	var mesh := {}
	for nama in ["batu", "semak", "gelagah", "nipah", "bakau", "eceng", "kayu", "bambu", "pisang"]:
		if veg != null or not nama in ["bambu", "pisang"]:
			mesh[nama] = Rakit.dua_rinci(_ragam.bind(nama, veg))
	var per := {}
	for nama in ["batu", "semak", "gelagah", "nipah", "bakau", "eceng", "kayu", "bambu", "pisang"]:
		per[nama] = []
	var panjang := alur.s[0]
	for sisi: float in [-1.0, 1.0]:
		var s := 4.0
		while s < panjang - 4.0:
			s += LANGKAH * rng.randf_range(0.7, 1.3)
			var w := alur.lebar_di(s) / 2.0
			var pusat := alur.pusat(s)
			var muara := smoothstep(-130.0, -40.0, Jembatan.jarak_laut(pusat.x, pusat.z))
			var dekat_laut := Jembatan.jarak_laut(pusat.x, pusat.z) > -12.0
			if dekat_laut:
				continue
			var tepi := alur.posisi(s, sisi * w)
			if not _boleh(tepi):
				continue
			var keluar := alur.kanan(s) * sisi
			if muara > 0.3 and rng.randf() < muara * 0.45:
				var d := rng.randf_range(-0.4, 1.2)
				if rng.randf() < 0.6:
					_taruh(per["nipah"], tepi + keluar * d, rng.randf_range(0.85, 1.2), tinggi_tepi(d) - 0.55, 1)
				else:
					_taruh(per["bakau"], tepi + keluar * d, rng.randf_range(0.8, 1.15), tinggi_tepi(d) - 0.6, _banyak(mesh, "bakau"))
				continue
			var pilih := rng.randf()
			if pilih < 0.22:
				var d := rng.randf_range(-0.9, 0.8)
				_taruh(per["batu"], tepi + keluar * d, rng.randf_range(0.6, 1.3), tinggi_tepi(d) - 0.4, _banyak(mesh, "batu"))
			elif pilih < 0.42:
				var d := rng.randf_range(-0.6, 0.6)
				if muara > 0.4 and rng.randf() < muara:
					_taruh(per["nipah"], tepi + keluar * (d + 0.4), rng.randf_range(0.8, 1.15), tinggi_tepi(d + 0.4) - 0.55, 1)
				else:
					_taruh(per["gelagah"], tepi + keluar * d, rng.randf_range(0.8, 1.2), tinggi_tepi(d) - 0.3, _banyak(mesh, "gelagah"))
			elif pilih < 0.62:
				var d := rng.randf_range(1.5, 5.0)
				_taruh(per["semak"], tepi + keluar * d, rng.randf_range(0.7, 1.4), tinggi_tepi(d) - 0.1, _banyak(mesh, "semak"))
			elif pilih < 0.7 and muara > 0.3:
				var d := rng.randf_range(-0.6, 0.8)
				_taruh(per["bakau"], tepi + keluar * d, rng.randf_range(0.8, 1.2), tinggi_tepi(d) - 0.6, _banyak(mesh, "bakau"))
			elif pilih < 0.76 and mesh.has("bambu") and muara < 0.5:
				var p := tepi + keluar * rng.randf_range(5.0, 9.0)
				if _boleh(p):
					_taruh(per["bambu"], p, rng.randf_range(0.7, 1.0), -0.1, _banyak(mesh, "bambu"))
			elif pilih < 0.8 and mesh.has("pisang"):
				var p := tepi + keluar * rng.randf_range(4.5, 8.0)
				if _boleh(p):
					_taruh(per["pisang"], p, rng.randf_range(0.85, 1.1), -0.1, 1)
			elif pilih < 0.86:
				_taruh(per["eceng"], tepi - keluar * rng.randf_range(0.6, 1.6), rng.randf_range(0.8, 1.3), Jembatan.AIR_Y + 0.02, _banyak(mesh, "eceng"), true)
			elif pilih < 0.88:
				var p := tepi + keluar * 0.6
				if not _boleh(p):
					continue
				var tk := Transform3D(Basis(Vector3.UP, atan2(keluar.x, keluar.z) + rng.randf_range(-0.5, 0.5)) * Basis(Vector3.RIGHT, 0.04), Vector3(p.x, tanah_y + tinggi_tepi(0.6) - 0.03, p.z))
				(per["kayu"] as Array).append([tk, 0])
	for nama: String in mesh:
		_pasang(nama, mesh[nama], per[nama])

func _banyak(mesh: Dictionary, nama: String) -> int:
	return mesh[nama][0].size()

func _ragam(nama: String, veg: Vegetasi) -> Array:
	match nama:
		"batu": return [_mesh_batu(0), _mesh_batu(1), _mesh_batu(2)]
		"semak": return [_mesh_semak(0), _mesh_semak(1), _mesh_semak(2)]
		"gelagah": return [_mesh_gelagah(0), _mesh_gelagah(1)]
		"nipah": return [_mesh_nipah()]
		"bakau": return [_mesh_bakau(0), _mesh_bakau(1)]
		"eceng": return [_mesh_eceng(0), _mesh_eceng(1)]
		"kayu": return [_mesh_kayu()]
		"bambu": return [veg._mesh_bambu(7), veg._mesh_bambu(5)]
	return [veg._mesh_pisang(2.2)]

func _boleh(p: Vector3) -> bool:
	if trek.jarak_bebas(p.x, p.z) < SEPI_TREK:
		return false
	if EnvironmentBuilder.di_zona_teras(p.x, p.z):
		return false
	for h in hindari:
		var z3: Vector3 = h
		if Vector2(p.x - z3.x, p.z - z3.y).length() < z3.z:
			return false
	return true

func _taruh(daftar: Array, p: Vector3, skala: float, y: float, varian: int, apung := false) -> void:
	if not _boleh(p):
		return
	var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(skala, skala * rng.randf_range(0.9, 1.1), skala))
	var dasar := tanah_y + y if not apung else alur.y_air - Jembatan.AIR_Y + y
	daftar.append([Transform3D(b, Vector3(p.x, dasar, p.z)), rng.randi() % maxi(varian, 1)])

func _pasang(nama: String, meshes: Array, daftar: Array) -> void:
	var per: Array = []
	for m in meshes[0].size():
		per.append({})
	for d in daftar:
		var t: Transform3D = d[0]
		var k: int = d[1]
		var kunci := Vector2i(floori(t.origin.x / PETAK), floori(t.origin.z / PETAK))
		if not per[k].has(kunci):
			per[k][kunci] = []
		per[k][kunci].append(t)
		posisi_tanam.append(t.origin)
	for k in per.size():
		for kunci: Vector2i in per[k]:
			var pusat := Vector3((kunci.x + 0.5) * PETAK, tanah_y, (kunci.y + 0.5) * PETAK)
			Vegetasi.pasang_petak(self, [meshes[0][k], meshes[1][k]], per[k][kunci], pusat, JARAK_RINCI, JARAK_KECIL if nama in KECIL else JARAK_TAMPAK, false, null, Vector2(JARAK_RINCI_BALAP, JARAK_KECIL_BALAP if nama in KECIL else JARAK_TAMPAK))
	jumlah[nama] = daftar.size()

func _bangun_tepi() -> void:
	var titik := PackedVector3Array()
	var normal := PackedVector3Array()
	var warna := PackedColorArray()
	var indeks := PackedInt32Array()
	var kolom := LINTANG_LUAR.size() + 3
	for sisi: float in [-1.0, 1.0]:
		var fase_a := rng.randf() * 100.0
		var fase_b := rng.randf() * 100.0
		var kuat_lalu := 0.0
		for i in range(alur.titik.size() - 1, 0, -1):
			for k in 3:
				var s := lerpf(alur.s[i], alur.s[i - 1], float(k) / 3.0)
				var tepi := alur.tepi_air(s, sisi)
				var kn := (alur.tepi_air(s, sisi, 1.0) - tepi).normalized()
				var kuat := smoothstep(2.0, 6.0, trek.jarak_bebas(tepi.x, tepi.z)) * smoothstep(-10.0, -16.0, Jembatan.jarak_laut(tepi.x, tepi.z))
				var gelombang := sin(s * 0.11 + fase_a) * 0.5 + sin(s * 0.37 + fase_b) * 0.3 + sin(s * 0.9 + fase_a * 0.3) * 0.2
				var masuk := clampf(0.55 + 0.65 * gelombang, 0.15, 1.2)
				var batas_rumput := 2.6 + 1.7 * (sin(s * 0.08 + fase_b) * 0.6 + sin(s * 0.29 + fase_a) * 0.4)
				for luar: float in [-masuk - 0.7, -masuk, (0.9 - masuk) * 0.5] + LINTANG_LUAR:
					var p := alur.tepi_air(s, sisi, luar)
					var datar := TINGGI_BAKI if luar < 3.4 else -0.04
					var miring := (tinggi_tepi(luar + 0.1, masuk) - tinggi_tepi(luar - 0.1, masuk)) / 0.2 * kuat
					var basah := lerpf(0.7, 1.0, smoothstep(-masuk, 1.3, luar))
					titik.append(Vector3(p.x, tanah_y + lerpf(datar, tinggi_tepi(luar, masuk), kuat), p.z))
					normal.append((Vector3.UP - kn * miring).normalized())
					warna.append(Color(basah, basah, basah, 1.0 - clampf(0.5 - (luar - batas_rumput) * 0.35, 0.0, 1.0)))
				if maxf(kuat, kuat_lalu) > 0.001 and (i < alur.titik.size() - 1 or k > 0):
					var b0 := titik.size() - kolom
					var a0 := b0 - kolom
					for m in kolom - 1:
						if sisi > 0.0:
							indeks.append_array([a0 + m, b0 + m + 1, a0 + m + 1, a0 + m, b0 + m, b0 + m + 1])
						else:
							indeks.append_array([a0 + m, a0 + m + 1, b0 + m + 1, a0 + m, b0 + m + 1, b0 + m])
				kuat_lalu = kuat
	var isi := []
	isi.resize(Mesh.ARRAY_MAX)
	isi[Mesh.ARRAY_VERTEX] = titik
	isi[Mesh.ARRAY_NORMAL] = normal
	isi[Mesh.ARRAY_COLOR] = warna
	isi[Mesh.ARRAY_INDEX] = indeks
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, isi)
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = BahanAlam.rumput()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "TanggulSungai"
	add_child(mi)
	MeshJauh.siapkan(mi)

func _mesh_batu(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 400 + v
	var st := Rakit.baru()
	var abu := [Color("7b766d"), Color("8a8174"), Color("6b665e")]
	var jumlah_batu := 2 + v
	for k in jumlah_batu:
		var a := r.randf() * TAU
		var d := r.randf_range(0.0, 0.9) if k > 0 else 0.0
		var j := r.randf_range(0.35, 0.75) * (1.0 if k == 0 else 0.7)
		var p := Vector3(cos(a) * d, j * 0.3, sin(a) * d)
		Rakit.gumpal(st, p, Vector3(j * 1.2, j * 0.75, j), abu[(k + v) % 3], r, 3, 7)
		if r.randf() < 0.5:
			Rakit.gumpal(st, p + Vector3(0, j * 0.55, 0), Vector3(j * 0.7, j * 0.22, j * 0.6), Color("587a35"), r, 2, 6)
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi(false))
	return mesh

func _mesh_semak(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 500 + v
	var st := Rakit.baru()
	var hijau := [Color("4a7c31"), Color("578c37"), Color("649836"), Color("437434")]
	for k in 5 + v:
		var a := r.randf() * TAU
		var d := r.randf_range(0.0, 1.1)
		var j := r.randf_range(0.55, 0.95)
		Rakit.rimbun(st, Vector3(cos(a) * d, j * 0.55, sin(a) * d), Vector3(j, j * 0.86, j), hijau[(k + v) % hijau.size()], r, 1.7, 4, 9)
	if v == 1:
		for k in 5:
			var a := r.randf() * TAU
			Rakit.gumpal(st, Vector3(cos(a) * 0.9, 1.1 + r.randf() * 0.4, sin(a) * 0.9), Vector3(0.09, 0.09, 0.09), Color("f2c94c") if k % 2 == 0 else Color("e2553f"), r, 2, 5)
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi(false))
	return mesh

func _mesh_gelagah(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 600 + v
	var st := Rakit.baru()
	for k in 16 + v * 6:
		var a := r.randf() * TAU
		var d := r.randf_range(0.0, 0.7)
		var p := Vector3(cos(a) * d, 0, sin(a) * d)
		var arah := Vector3(cos(a) * 0.25, 1.0, sin(a) * 0.25).normalized()
		var warna := Color("7d9a3a").lerp(Color("a5a24a"), r.randf())
		Rakit.daun(st, p, Vector3(arah.x, 1.15, arah.z), r.randf_range(1.0, 1.7), 0.05, 0.2, warna, 4, 0.0)
	for k in 3 + v * 2:
		var a := r.randf() * TAU
		var p := Vector3(cos(a) * 0.4, 0, sin(a) * 0.4)
		var atas := p + Vector3(cos(a) * 0.15, r.randf_range(1.7, 2.3), sin(a) * 0.15)
		Rakit.tabung(st, [p, atas], [0.02, 0.015], 4, Color("8a8f3a"))
		if v == 0:
			Rakit.tabung(st, [atas, atas + Vector3(0, 0.3, 0)], [0.06, 0.05], 5, Color("6b4428"))
		else:
			Rakit.gumpal(st, atas + Vector3(0, 0.2, 0), Vector3(0.12, 0.28, 0.12), Color("e8e2cf"), r, 3, 5)
			if Rakit.ringan:
				Rakit.tabung(st, [atas, atas + Vector3(0, 0.2, 0), atas + Vector3(0, 0.46, 0)], [0.04, 0.12, 0.02], 5, Color("e8e2cf"))
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh

func _mesh_nipah() -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 700
	var st := Rakit.baru()
	for k in 9:
		var a := TAU * float(k) / 9.0 + r.randf_range(-0.2, 0.2)
		var arah := Vector3(cos(a) * 0.55, 1.0, sin(a) * 0.55)
		Rakit.tabung(st, [Vector3.ZERO, arah * 1.2 + Vector3(0, 0.6, 0), arah * 2.2 + Vector3(cos(a), 0.9, sin(a)) * 1.2], [0.05, 0.04, 0.02], 4, Color("6f7f2c"))
		var pangkal := arah * 1.2 + Vector3(0, 0.6, 0)
		for m in 5:
			var f := float(m) / 4.0
			var titik := pangkal.lerp(arah * 2.2 + Vector3(cos(a), 0.9, sin(a)) * 1.2, f)
			for sisi: float in [-1.0, 1.0]:
				var b := a + sisi * 1.2
				var panjang := r.randf_range(0.7, 1.0) * (1.0 - f * 0.4)
				var hijau := Color("4f7a2a").lerp(Color("7a9a3a"), r.randf())
				if Rakit.ringan and m % 2 == 1:
					continue
				Rakit.daun(st, titik, Vector3(cos(b), -0.2, sin(b)), panjang, 0.13 if Rakit.ringan else 0.08, 0.35, hijau, 3, 0.0)
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh

func _mesh_bakau(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 800 + v
	var st := Rakit.baru()
	var kulit := Color("7d684f")
	var tinggi := 3.2 + v * 0.8
	var batang_atas := Vector3(r.randf_range(-0.3, 0.3), tinggi, r.randf_range(-0.3, 0.3))
	Rakit.tabung(st, [Vector3(0, 0.9, 0), batang_atas * 0.6 + Vector3(0, 0.4, 0), batang_atas], [0.16, 0.13, 0.08], 6, kulit)
	for k in 7:
		var a := TAU * float(k) / 7.0 + r.randf_range(-0.25, 0.25)
		var jauh := r.randf_range(0.9, 1.5)
		Rakit.tabung(st, [Vector3(0, 1.1, 0), Vector3(cos(a) * jauh * 0.5, 1.15, sin(a) * jauh * 0.5), Vector3(cos(a) * jauh, 0.4, sin(a) * jauh), Vector3(cos(a) * jauh * 1.1, -0.3, sin(a) * jauh * 1.1)], [0.07, 0.06, 0.05, 0.05], 4, kulit.lightened(0.08))
	for k in 6:
		var a := r.randf() * TAU
		var d := r.randf_range(0.4, 1.6)
		var j := r.randf_range(0.9, 1.4)
		Rakit.rimbun(st, batang_atas + Vector3(cos(a) * d, r.randf_range(-0.3, 0.5), sin(a) * d), Vector3(j, j * 0.66, j), Color("3f7032").lerp(Color("4f8038"), r.randf()), r, 2.2, 4, 9)
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi(false))
	return mesh

func _mesh_eceng(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 900 + v
	var st := Rakit.baru()
	for k in 7 + v * 4:
		var a := r.randf() * TAU
		var d := r.randf_range(0.0, 1.2)
		var p := Vector3(cos(a) * d, 0, sin(a) * d)
		if Rakit.ringan:
			Rakit.tutup_tabung(st, p + Vector3(0, 0.15, 0), Vector3.UP, 0.33, 6, Color("5e9937"))
		for m in 4:
			var b := r.randf() * TAU
			var q := p + Vector3(cos(b) * 0.16, 0.12, sin(b) * 0.16)
			Rakit.gumpal(st, q, Vector3(0.17, 0.05, 0.14), Color("4d8a32").lerp(Color("6fa83c"), r.randf()), r, 2, 6)
		if r.randf() < 0.3:
			Rakit.tabung(st, [p, p + Vector3(0, 0.35, 0)], [0.02, 0.015], 4, Color("5c8a2e"))
			Rakit.gumpal(st, p + Vector3(0, 0.45, 0), Vector3(0.07, 0.13, 0.07), Color("a78bfa"), r, 3, 5)
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh

func _mesh_kayu() -> ArrayMesh:
	var st := Rakit.baru()
	Rakit.tabung(st, [Vector3(0, 0.2, -0.5), Vector3(0, 0.15, 1.5), Vector3(0, 0.0, 3.6), Vector3(0, -0.2, 5.2)], [0.32, 0.3, 0.26, 0.2], 7, Color("8a6b4a"), Color("6f563c"))
	Rakit.tabung(st, [Vector3(0, 0.3, 1.8), Vector3(0.6, 0.9, 2.2), Vector3(0.9, 1.3, 2.3)], [0.08, 0.06, 0.03], 5, Color("8a6b4a"))
	Rakit.tabung(st, [Vector3(0, 0.2, -0.5), Vector3(-0.5, 0.05, -0.9)], [0.12, 0.05], 5, Color("94754f"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.2, -0.52)), Vector3(0.55, 0.55, 0.03), Color("b88a55"))
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh
