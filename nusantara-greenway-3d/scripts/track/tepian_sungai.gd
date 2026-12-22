class_name TepianSungai
extends Node3D

const LANGKAH := 2.4
const JARAK_TAMPAK := 230.0
const PETAK := 60.0
const SEPI_TREK := 5.0

var trek: TrackBuilder
var jembatan: Jembatan
var alur: AlurSungai
var hindari: Array = []
var rng := RandomNumberGenerator.new()
var jumlah := {}
var posisi_tanam := PackedVector3Array()
var tanah_y := 0.0

func bangun(t: TrackBuilder, j: Jembatan, veg: Vegetasi, zona: Array) -> void:
	trek = t
	jembatan = j
	hindari = zona
	tanah_y = t.tanah_y()
	alur = AlurSungai.new(j, tanah_y + Jembatan.AIR_Y)
	rng.seed = 1_7_08_45
	_bangun_tepi()
	var batu := [_mesh_batu(0), _mesh_batu(1), _mesh_batu(2)]
	var semak := [_mesh_semak(0), _mesh_semak(1), _mesh_semak(2)]
	var gelagah := [_mesh_gelagah(0), _mesh_gelagah(1)]
	var nipah := [_mesh_nipah()]
	var bakau := [_mesh_bakau(0), _mesh_bakau(1)]
	var eceng := [_mesh_eceng(0), _mesh_eceng(1)]
	var kayu := [_mesh_kayu()]
	var bambu: Array = []
	var pisang: Array = []
	if veg != null:
		bambu = [veg._mesh_bambu(7), veg._mesh_bambu(5)]
		pisang = [veg._mesh_pisang(2.2)]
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
				var pm := tepi + keluar * rng.randf_range(-0.4, 1.2)
				if rng.randf() < 0.6:
					_taruh(per["nipah"], pm, rng.randf_range(0.85, 1.2), -0.25, 1)
				else:
					_taruh(per["bakau"], pm, rng.randf_range(0.8, 1.15), -0.35, bakau.size())
				continue
			var pilih := rng.randf()
			if pilih < 0.22:
				_taruh(per["batu"], tepi + keluar * rng.randf_range(-0.9, 0.8), rng.randf_range(0.6, 1.3), -0.2, batu.size())
			elif pilih < 0.42:
				var p := tepi + keluar * rng.randf_range(-0.6, 0.6)
				if muara > 0.4 and rng.randf() < muara:
					_taruh(per["nipah"], p + keluar * 0.4, rng.randf_range(0.8, 1.15), -0.25, 1)
				else:
					_taruh(per["gelagah"], p, rng.randf_range(0.8, 1.2), -0.15, gelagah.size())
			elif pilih < 0.62:
				_taruh(per["semak"], tepi + keluar * rng.randf_range(1.5, 5.0), rng.randf_range(0.7, 1.4), -0.05, semak.size())
			elif pilih < 0.7 and muara > 0.3:
				_taruh(per["bakau"], tepi + keluar * rng.randf_range(-0.6, 0.8), rng.randf_range(0.8, 1.2), -0.35, bakau.size())
			elif pilih < 0.76 and not bambu.is_empty() and muara < 0.5:
				var p := tepi + keluar * rng.randf_range(5.0, 9.0)
				if _boleh(p):
					_taruh(per["bambu"], p, rng.randf_range(0.7, 1.0), -0.1, bambu.size())
			elif pilih < 0.8 and not pisang.is_empty():
				var p := tepi + keluar * rng.randf_range(4.5, 8.0)
				if _boleh(p):
					_taruh(per["pisang"], p, rng.randf_range(0.85, 1.1), -0.1, 1)
			elif pilih < 0.86:
				_taruh(per["eceng"], tepi - keluar * rng.randf_range(0.6, 1.6), rng.randf_range(0.8, 1.3), Jembatan.AIR_Y + 0.02, eceng.size(), true)
			elif pilih < 0.88:
				var p := tepi + keluar * 0.6
				if not _boleh(p):
					continue
				var tk := Transform3D(Basis(Vector3.UP, atan2(keluar.x, keluar.z) + rng.randf_range(-0.5, 0.5)) * Basis(Vector3.RIGHT, -0.12), Vector3(p.x, tanah_y + 0.05, p.z))
				(per["kayu"] as Array).append([tk, 0])
	_pasang("batu", batu, per["batu"])
	_pasang("semak", semak, per["semak"])
	_pasang("gelagah", gelagah, per["gelagah"])
	_pasang("nipah", nipah, per["nipah"])
	_pasang("bakau", bakau, per["bakau"])
	_pasang("eceng", eceng, per["eceng"])
	_pasang("kayu", kayu, per["kayu"])
	if not bambu.is_empty():
		_pasang("bambu", bambu, per["bambu"])
		_pasang("pisang", pisang, per["pisang"])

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
	for m in meshes:
		per.append({})
	for d in daftar:
		var t: Transform3D = d[0]
		var k: int = d[1]
		var kunci := Vector2i(floori(t.origin.x / PETAK), floori(t.origin.z / PETAK))
		if not per[k].has(kunci):
			per[k][kunci] = []
		per[k][kunci].append(t)
	var n := 0
	for k in meshes.size():
		for kunci in per[k]:
			var isi: Array = per[k][kunci]
			var pusat := Vector3((kunci.x + 0.5) * PETAK, tanah_y, (kunci.y + 0.5) * PETAK)
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = meshes[k]
			mm.instance_count = isi.size()
			for i in isi.size():
				var t: Transform3D = isi[i]
				mm.set_instance_transform(i, Transform3D(t.basis, t.origin - pusat))
				posisi_tanam.append(t.origin)
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = mm
			mmi.position = pusat
			mmi.visibility_range_end = JARAK_TAMPAK
			mmi.visibility_range_end_margin = 15.0
			mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mmi.add_to_group(Vegetasi.GRUP_HEMAT)
			add_child(mmi)
			n += isi.size()
	jumlah[nama] = n

func _bangun_tepi() -> void:
	var lumpur := Rakit.baru()
	var rumput := Rakit.baru()
	var n := alur.titik.size()
	var y_lumpur := alur.y_air + 0.025
	var y_rumput := tanah_y + 0.21
	for sisi: float in [-1.0, 1.0]:
		var fase_a := rng.randf() * 100.0
		var fase_b := rng.randf() * 100.0
		var lalu_dalam := Vector3.ZERO
		var lalu_luar := Vector3.ZERO
		var lalu_r_dalam := Vector3.ZERO
		var lalu_r_luar := Vector3.ZERO
		var ada := false
		var s := 2.0
		while s < alur.s[0] - 2.0:
			var pusat := alur.pusat(s)
			var jl := Jembatan.jarak_laut(pusat.x, pusat.z)
			var w := alur.lebar_di(s) / 2.0
			var kn := alur.kanan(s) * sisi
			var gelombang := sin(s * 0.11 + fase_a) * 0.5 + sin(s * 0.37 + fase_b) * 0.3 + sin(s * 0.9 + fase_a * 0.3) * 0.2
			var masuk := clampf(0.55 + 0.65 * gelombang, 0.0, 1.2)
			var rumput_masuk := 2.6 + 1.7 * (sin(s * 0.08 + fase_b) * 0.6 + sin(s * 0.29 + fase_a) * 0.4)
			var dalam := pusat + kn * (w - masuk)
			var luar := pusat + kn * (w + 0.9)
			var r_dalam := pusat + kn * (w + rumput_masuk)
			var r_luar := pusat + kn * (w + 5.2)
			var boleh := jl < -10.0 and trek.jarak_bebas(pusat.x + kn.x * w, pusat.z + kn.z * w) > 2.0
			if ada and boleh:
				var basah := Color(0.36, 0.27, 0.17, 0.55)
				var kering := Color(0.46, 0.36, 0.23, 1.0)
				Rakit.segi3_halus(lumpur, [[Vector3(lalu_dalam.x, y_lumpur, lalu_dalam.z), basah], [Vector3(dalam.x, y_lumpur, dalam.z), basah], [Vector3(luar.x, y_lumpur + 0.02, luar.z), kering]], [Vector3.UP, Vector3.UP, Vector3.UP])
				Rakit.segi3_halus(lumpur, [[Vector3(lalu_dalam.x, y_lumpur, lalu_dalam.z), basah], [Vector3(luar.x, y_lumpur + 0.02, luar.z), kering], [Vector3(lalu_luar.x, y_lumpur + 0.02, lalu_luar.z), kering]], [Vector3.UP, Vector3.UP, Vector3.UP])
				var hijau := Color(1, 1, 1)
				Rakit.segi3_halus(rumput, [[Vector3(lalu_r_dalam.x, y_rumput, lalu_r_dalam.z), hijau], [Vector3(r_dalam.x, y_rumput, r_dalam.z), hijau], [Vector3(r_luar.x, y_rumput, r_luar.z), hijau]], [Vector3.UP, Vector3.UP, Vector3.UP])
				Rakit.segi3_halus(rumput, [[Vector3(lalu_r_dalam.x, y_rumput, lalu_r_dalam.z), hijau], [Vector3(r_luar.x, y_rumput, r_luar.z), hijau], [Vector3(lalu_r_luar.x, y_rumput, lalu_r_luar.z), hijau]], [Vector3.UP, Vector3.UP, Vector3.UP])
			lalu_dalam = dalam
			lalu_luar = luar
			lalu_r_dalam = r_dalam
			lalu_r_luar = r_luar
			ada = true
			s += 1.6
	var m1 := Rakit.pasang(self, lumpur, BahanAlam.tanah_warna())
	m1.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m1.name = "LumpurTepi"
	var m2 := Rakit.pasang(self, rumput, BahanAlam.rumput())
	m2.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m2.name = "RumputTepi"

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
	st.commit(mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh

func _mesh_semak(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 500 + v
	var st := Rakit.baru()
	var hijau := [Color("3f6b2a"), Color("4f7f30"), Color("5c8a2e"), Color("35602a")]
	for k in 5 + v:
		var a := r.randf() * TAU
		var d := r.randf_range(0.0, 1.1)
		var j := r.randf_range(0.55, 0.95)
		Rakit.gumpal(st, Vector3(cos(a) * d, j * 0.7, sin(a) * d), Vector3(j, j * 0.8, j), hijau[(k + v) % hijau.size()], r, 4, 7)
	if v == 1:
		for k in 5:
			var a := r.randf() * TAU
			Rakit.gumpal(st, Vector3(cos(a) * 0.9, 1.1 + r.randf() * 0.4, sin(a) * 0.9), Vector3(0.09, 0.09, 0.09), Color("f2c94c") if k % 2 == 0 else Color("e2553f"), r, 2, 5)
	var mesh := ArrayMesh.new()
	st.commit(mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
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
	var mesh := ArrayMesh.new()
	st.commit(mesh)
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
				Rakit.daun(st, titik, Vector3(cos(b), -0.2, sin(b)), r.randf_range(0.7, 1.0) * (1.0 - f * 0.4), 0.08, 0.35, Color("4f7a2a").lerp(Color("7a9a3a"), r.randf()), 3, 0.0)
	var mesh := ArrayMesh.new()
	st.commit(mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh

func _mesh_bakau(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 800 + v
	var st := Rakit.baru()
	var kulit := Color("5a4632")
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
		Rakit.gumpal(st, batang_atas + Vector3(cos(a) * d, r.randf_range(-0.3, 0.5), sin(a) * d), Vector3(j, j * 0.6, j), Color("2f5a2a").lerp(Color("3f6e2f"), r.randf()), r, 4, 7)
	var mesh := ArrayMesh.new()
	st.commit(mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh

func _mesh_eceng(v: int) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = 900 + v
	var st := Rakit.baru()
	for k in 7 + v * 4:
		var a := r.randf() * TAU
		var d := r.randf_range(0.0, 1.2)
		var p := Vector3(cos(a) * d, 0, sin(a) * d)
		for m in 4:
			var b := r.randf() * TAU
			var q := p + Vector3(cos(b) * 0.16, 0.12, sin(b) * 0.16)
			Rakit.gumpal(st, q, Vector3(0.17, 0.05, 0.14), Color("4d8a32").lerp(Color("6fa83c"), r.randf()), r, 2, 6)
		if r.randf() < 0.3:
			Rakit.tabung(st, [p, p + Vector3(0, 0.35, 0)], [0.02, 0.015], 4, Color("5c8a2e"))
			Rakit.gumpal(st, p + Vector3(0, 0.45, 0), Vector3(0.07, 0.13, 0.07), Color("a78bfa"), r, 3, 5)
	var mesh := ArrayMesh.new()
	st.commit(mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh

func _mesh_kayu() -> ArrayMesh:
	var st := Rakit.baru()
	Rakit.tabung(st, [Vector3(0, 0.2, -0.5), Vector3(0, 0.15, 1.5), Vector3(0, 0.0, 3.6), Vector3(0, -0.2, 5.2)], [0.32, 0.3, 0.26, 0.2], 7, Color("5d4128"), Color("4a3420"))
	Rakit.tabung(st, [Vector3(0, 0.3, 1.8), Vector3(0.6, 0.9, 2.2), Vector3(0.9, 1.3, 2.3)], [0.08, 0.06, 0.03], 5, Color("5d4128"))
	Rakit.tabung(st, [Vector3(0, 0.2, -0.5), Vector3(-0.5, 0.05, -0.9)], [0.12, 0.05], 5, Color("6a4b2e"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.2, -0.52)), Vector3(0.55, 0.55, 0.03), Color("b88a55"))
	var mesh := ArrayMesh.new()
	st.commit(mesh)
	mesh.surface_set_material(0, BahanAlam.vegetasi())
	return mesh
