class_name HiasanCandi
extends Node3D

const TINGGI_PANEL := 2.14
const LEBAR_PANEL := TINGGI_PANEL * 1.508
const SELA := 0.34
const LANGKAH := LEBAR_PANEL + SELA
const AWAL := 2.2 + LEBAR_PANEL / 2.0
const JARAK_RINCI := 62.0
const LANGKAH_STUPA := 2.4
const PROFIL_LANGKAN := [Vector2(0.4, 0), Vector2(0.38, 0.18), Vector2(0.31, 0.2), Vector2(0.34, 0.45), Vector2(0.24, 0.7), Vector2(0.1, 0.78), Vector2(0, 1.1)]
const PROFIL_ALAS := [Vector2(1.34, 0), Vector2(1.38, 0.1), Vector2(1.3, 0.2), Vector2(1.36, 0.3), Vector2(1.24, 0.42)]
const PROFIL_GENTA := [Vector2(1.2, 0.42), Vector2(1.23, 0.7), Vector2(1.2, 1.1), Vector2(1.08, 1.5), Vector2(0.84, 1.84), Vector2(0.5, 2.05)]
const PROFIL_HARMIKA := [Vector2(0.5, 2.05), Vector2(0.44, 2.08), Vector2(0.42, 2.34), Vector2(0.3, 2.36), Vector2(0.17, 2.5), Vector2(0.13, 3.0), Vector2(0, 3.12)]
const BATU_TERANG := Color("a39a89")
const BATU := Color("8a8175")
const BATU_GELAP := Color("6b6358")

static func letak_panel(k: int) -> Array:
	var hasil := []
	var x := AWAL
	while x + LEBAR_PANEL / 2.0 < JelajahCandi.setengah_teras(k) - 0.2:
		hasil.append(x)
		x += LANGKAH
	return hasil

static func panel_terdekat(k: int, geser: float) -> float:
	var terbaik := 0.0
	for x: float in letak_panel(k):
		if absf(x - absf(geser)) < absf(terbaik - absf(geser)):
			terbaik = x
	return terbaik * signf(geser)

static func basis_sisi(sisi: int) -> Basis:
	var ke := JelajahCandi.arah_sisi(sisi)
	return Basis(Vector3.UP.cross(ke), Vector3.UP, ke)

func bangun(dasar: Vector3, sisi_depan: int) -> PackedVector3Array:
	var padat := Rakit.baru()
	var rinci: Mesh = load("res://assets/candi/relief_dekat.res")
	var jauh: Mesh = load("res://assets/candi/relief_jauh.res")
	var bidang := QuadMesh.new()
	bidang.size = Vector2(1.508, 1.0)
	var bahan := BahanAlam.relief()
	var tiang := Rakit.baru()
	var th := JelajahCandi.TINGGI_TERAS
	var pilihan := {}
	for d: Vector2 in [Vector2(0, 8.0), Vector2(3, -8.0)]:
		pilihan[int(d.x)] = panel_terdekat(int(d.x), d.y)
	for sisi in 4:
		var b := basis_sisi(sisi)
		var pusat := dasar + b.z * JelajahCandi.setengah_teras(0)
		var isi := []
		var langkan := []
		for k in JelajahCandi.JUMLAH_TERAS:
			var s := JelajahCandi.setengah_teras(k)
			var y := th * float(k)
			for x: float in letak_panel(k):
				for arah: float in [-1.0, 1.0]:
					var p := dasar + b * Vector3(x * arah, y + 0.1 + TINGGI_PANEL / 2.0, s + 0.012)
					var t := Transform3D(b.scaled(Vector3.ONE * TINGGI_PANEL), p)
					if sisi == sisi_depan and pilihan.has(k) and absf(_kanan(sisi, float(pilihan[k])) - x * arah) < 0.1:
						var mi := MeshInstance3D.new()
						mi.mesh = rinci
						mi.material_override = bahan
						mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
						mi.transform = t
						add_child(mi)
					else:
						isi.append(t)
			var tepi: Array = letak_panel(k)
			for j in tepi.size() + 1:
				var x: float = AWAL + (float(j) - 0.5) * LANGKAH
				for arah: float in [-1.0, 1.0]:
					Rakit.kotak(tiang, Transform3D(b, dasar + b * Vector3(x * arah, y + 1.17, s + 0.08)), Vector3(SELA - 0.04, 2.3, 0.2), Color(BATU, 0.95))
					Rakit.kotak(tiang, Transform3D(b, dasar + b * Vector3(x * arah, y + 2.16, s + 0.12)), Vector3(SELA + 0.08, 0.14, 0.3), Color(BATU_TERANG, 0.95))
			for arah: float in [-1.0, 1.0]:
				var lebar := s - 1.9
				Rakit.kotak(tiang, Transform3D(b, dasar + b * Vector3((1.9 + lebar / 2.0) * arah, y + 0.05, s + 0.1)), Vector3(lebar, 0.12, 0.26), Color(BATU_GELAP, 0.95))
			var n := int((s - 2.6) / LANGKAH_STUPA)
			for j in n + 1:
				for arah: float in [-1.0, 1.0]:
					var kaki := dasar + b * Vector3((s - float(j) * LANGKAH_STUPA) * arah, y + th + 0.01, s - 0.08)
					langkan.append(Transform3D(b, kaki))
					Rakit.kotak(padat, Transform3D(b, kaki + Vector3.UP * 0.5), Vector3(0.6, 1.0, 0.6), Color(BATU, 0.95))
		var nada := RandomNumberGenerator.new()
		nada.seed = 40 + sisi
		_kelompok(jauh, bahan, isi, pusat, 0.0, JARAK_RINCI, nada)
		nada.seed = 40 + sisi
		_kelompok(bidang, bahan, isi, pusat, JARAK_RINCI, 0.0, nada)
		_kelompok(_mesh_langkan(), BahanAlam.batu(0.94), langkan, pusat, 0.0, 105.0, null)
	Rakit.pasang(self, tiang, BahanAlam.batu(0.94)).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_pasang_stupa(dasar + Vector3.UP * th * float(JelajahCandi.JUMLAH_TERAS))
	return Rakit.selesai(padat).get_faces()

func _kanan(sisi: int, geser: float) -> float:
	var depan := JelajahCandi.arah_sisi(sisi)
	return geser * depan.cross(Vector3.UP).normalized().dot(basis_sisi(sisi).x)

func _kelompok(mesh: Mesh, bahan: Material, isi: Array, pusat: Vector3, mulai: float, akhir: float, nada: RandomNumberGenerator) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = nada != null
	mm.mesh = mesh
	mm.instance_count = isi.size()
	for i in isi.size():
		var t: Transform3D = isi[i]
		mm.set_instance_transform(i, Transform3D(t.basis, t.origin - pusat))
		if nada != null:
			var terang := nada.randf_range(0.8, 1.12)
			mm.set_instance_color(i, Color(terang, terang * nada.randf_range(0.97, 1.0), terang * nada.randf_range(0.92, 1.0)))
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = bahan
	mmi.position = pusat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.visibility_range_begin = mulai
	mmi.visibility_range_end = akhir
	add_child(mmi)

func _mesh_langkan() -> ArrayMesh:
	var st := Rakit.baru()
	Rakit.putar(st, Transform3D.IDENTITY, PROFIL_LANGKAN, 7, BATU, BATU_TERANG)
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	return mesh

func _pasang_stupa(atas: Vector3) -> void:
	var isi := []
	var hadap := JelajahCandi.hadap()
	var naik := 0.0
	for c: Array in JelajahCandi.CINCIN:
		naik += 1.0
		for i in int(c[1]):
			var a := TAU * (float(i) + 0.5) / float(c[1])
			var ke := hadap * Vector3(cos(a), 0, sin(a))
			isi.append(Transform3D(Basis(Vector3.UP, atan2(ke.x, ke.z)), atas + ke * float(c[0]) + Vector3.UP * naik))
	for bagian in 2:
		var st := Rakit.baru()
		if bagian == 0:
			Rakit.putar(st, Transform3D.IDENTITY, PROFIL_ALAS, 20, BATU, BATU_TERANG)
			Rakit.putar(st, Transform3D.IDENTITY, PROFIL_HARMIKA, 10, BATU_TERANG, BATU)
		else:
			_genta(st)
		var mesh := ArrayMesh.new()
		Rakit.selesai(st, mesh)
		var mmi := Vegetasi.pasang_kelompok(self, mesh, isi, atas, false)
		mmi.remove_from_group(Vegetasi.GRUP_HEMAT)
		mmi.material_override = BahanAlam.batu(0.94) if bagian == 0 else BahanAlam.stupa()
	var besar := Rakit.baru()
	var t := Transform3D(hadap, atas + Vector3.UP * naik)
	Rakit.putar(besar, t, [Vector2(4.4, 0), Vector2(4.5, 0.3), Vector2(4.25, 0.5), Vector2(4.45, 0.75), Vector2(4.5, 0.95), Vector2(4.05, 1.25), Vector2(3.85, 1.35), Vector2(3.95, 2.2), Vector2(3.86, 3.4), Vector2(3.4, 4.7), Vector2(2.5, 5.8), Vector2(1.55, 6.3)], 32, BATU, BATU_TERANG)
	Rakit.kotak_halus(besar, t * Transform3D(Basis(), Vector3(0, 6.75, 0)), Vector3(2.3, 1.0, 2.3), BATU_TERANG, 0.08, 2)
	Rakit.putar(besar, t, [Vector2(0.95, 7.2), Vector2(0.9, 7.35), Vector2(0.62, 7.6), Vector2(0.5, 8.4), Vector2(0.34, 9.1), Vector2(0, 9.4)], 12, BATU_TERANG, BATU)
	Rakit.pasang(self, besar, BahanAlam.batu(0.94))

func _genta(st: SurfaceTool) -> void:
	var sisi := 24
	for k in PROFIL_GENTA.size() - 1:
		var a: Vector2 = PROFIL_GENTA[k]
		var b: Vector2 = PROFIL_GENTA[k + 1]
		for i in sisi:
			var u0 := float(i) / float(sisi)
			var u1 := float(i + 1) / float(sisi)
			for d: Array in [[a, u0], [b, u0], [b, u1], [a, u0], [b, u1], [a, u1]]:
				var q: Vector2 = d[0]
				var sudut := TAU * float(d[1])
				var lereng := (b - a).normalized()
				st.set_normal(Vector3(sin(sudut) * lereng.y, -lereng.x, cos(sudut) * lereng.y).normalized())
				st.set_uv(Vector2(float(d[1]), (q.y - 0.42) / 1.63))
				st.set_color(BATU)
				st.add_vertex(Vector3(sin(sudut) * q.x, q.y, cos(sudut) * q.x))
