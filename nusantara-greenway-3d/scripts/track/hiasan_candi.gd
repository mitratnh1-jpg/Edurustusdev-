class_name HiasanCandi
extends Node3D

const TINGGI_PANEL := 2.14
const LEBAR_PANEL := TINGGI_PANEL * 1.508
const SELA := 0.34
const LANGKAH := LEBAR_PANEL + SELA
const AWAL := 2.2 + LEBAR_PANEL / 2.0
const JARAK_RINCI := 62.0
const JARAK_STUPA := 150.0
const JARAK_TIANG := 240.0
const SELA_STUPA := 6.0
const RUAS_JAUH := 0.11
const LANGKAH_STUPA := 2.4
const PROFIL_LANGKAN := [Vector2(0.4, 0), Vector2(0.38, 0.18), Vector2(0.31, 0.2), Vector2(0.34, 0.45), Vector2(0.24, 0.7), Vector2(0.1, 0.78), Vector2(0, 1.1)]
const PROFIL_GENTA := [Vector2(1.2, 0.42), Vector2(1.23, 0.7), Vector2(1.2, 1.1), Vector2(1.08, 1.5), Vector2(0.84, 1.84), Vector2(0.5, 2.05)]
enum Ukir { PADMA, MANIK, SULUR, UNTAIAN, TUMPAL, CEPLOK, SIMBAR, BATA, LICIN, GELAP }
const RINCI_LANGKAN := [
	[0.42, 0.0, 0.42, 0.1, Ukir.LICIN, 1], [0.42, 0.1, 0.33, 0.24, Ukir.PADMA, 12], [0.33, 0.24, 0.35, 0.3, Ukir.MANIK, 20],
	[0.3, 0.3, 0.345, 0.5, Ukir.UNTAIAN, 8], [0.345, 0.5, 0.25, 0.7, Ukir.TUMPAL, 10], [0.25, 0.7, 0.13, 0.78, Ukir.PADMA, 8],
	[0.17, 0.78, 0.17, 0.87, Ukir.CEPLOK, 8], [0.12, 0.87, 0.08, 1.0, Ukir.MANIK, 8], [0.08, 1.0, 0.0, 1.22, Ukir.LICIN, 1]]
const RINCI_ALAS := [
	[1.36, 0.0, 1.38, 0.07, Ukir.LICIN, 1], [1.38, 0.07, 1.25, 0.2, Ukir.PADMA, 36], [1.25, 0.2, 1.25, 0.24, Ukir.LICIN, 1],
	[1.25, 0.24, 1.35, 0.37, Ukir.PADMA, 36], [1.35, 0.37, 1.22, 0.42, Ukir.LICIN, 1]]
const RINCI_PUNCAK := [
	[0.99, 1.68, 0.95, 1.77, Ukir.MANIK, 44], [0.93, 1.78, 0.53, 2.07, Ukir.PADMA, 18], [0.56, 2.05, 0.56, 2.1, Ukir.LICIN, 1],
	[0.44, 2.1, 0.44, 2.3, Ukir.CEPLOK, 12], [0.54, 2.3, 0.54, 2.36, Ukir.LICIN, 1], [0.54, 2.36, 0.3, 2.38, Ukir.LICIN, 1],
	[0.3, 2.38, 0.17, 2.5, Ukir.PADMA, 10], [0.2, 2.5, 0.2, 2.56, Ukir.LICIN, 1], [0.15, 2.56, 0.12, 2.78, Ukir.LICIN, 1],
	[0.17, 2.78, 0.17, 2.83, Ukir.LICIN, 1], [0.12, 2.83, 0.0, 3.16, Ukir.LICIN, 1]]
const RINCI_INDUK := [
	[4.4, 0.0, 4.48, 0.08, Ukir.LICIN, 1], [4.42, 0.08, 4.42, 0.5, Ukir.CEPLOK, 60], [4.5, 0.5, 4.5, 0.58, Ukir.LICIN, 1],
	[4.5, 0.58, 4.15, 0.66, Ukir.LICIN, 1], [4.1, 0.66, 3.95, 1.05, Ukir.GELAP, 1], [4.08, 1.05, 4.08, 1.19, Ukir.MANIK, 90],
	[3.95, 1.19, 4.05, 1.62, Ukir.GELAP, 1], [4.1, 1.62, 4.0, 1.7, Ukir.LICIN, 1], [3.86, 1.7, 3.94, 2.25, Ukir.SULUR, 40],
	[4.02, 2.25, 4.02, 2.34, Ukir.LICIN, 1], [3.95, 2.34, 3.98, 2.86, Ukir.SIMBAR, 44], [3.98, 2.86, 3.9, 3.54, Ukir.BATA, 20],
	[4.02, 3.54, 4.0, 3.68, Ukir.MANIK, 88], [3.88, 3.68, 3.56, 4.58, Ukir.UNTAIAN, 24], [3.68, 4.58, 3.62, 4.7, Ukir.MANIK, 80],
	[3.46, 4.7, 3.08, 5.24, Ukir.TUMPAL, 32], [3.08, 5.24, 2.62, 5.68, Ukir.BATA, 18], [2.72, 5.68, 2.6, 5.78, Ukir.LICIN, 1],
	[2.56, 5.74, 1.62, 6.3, Ukir.PADMA, 20], [1.75, 6.28, 1.75, 6.36, Ukir.LICIN, 1]]
const RINCI_PAYUNG := [
	[0.98, 7.42, 0.92, 7.5, Ukir.MANIK, 28], [0.88, 7.5, 0.5, 7.72, Ukir.PADMA, 14], [0.36, 7.72, 0.32, 7.95, Ukir.LICIN, 1],
	[0.32, 7.93, 0.86, 7.97, Ukir.LICIN, 1], [0.86, 7.97, 0.84, 8.07, Ukir.MANIK, 26], [0.84, 8.07, 0.3, 8.22, Ukir.PADMA, 14],
	[0.26, 8.22, 0.24, 8.42, Ukir.LICIN, 1], [0.24, 8.4, 0.64, 8.44, Ukir.LICIN, 1], [0.64, 8.44, 0.62, 8.53, Ukir.MANIK, 20],
	[0.62, 8.53, 0.22, 8.66, Ukir.PADMA, 12], [0.19, 8.66, 0.18, 8.84, Ukir.LICIN, 1], [0.18, 8.82, 0.44, 8.85, Ukir.LICIN, 1],
	[0.44, 8.85, 0.42, 8.93, Ukir.MANIK, 14], [0.42, 8.93, 0.14, 9.04, Ukir.PADMA, 10], [0.12, 9.04, 0.2, 9.2, Ukir.LICIN, 1],
	[0.2, 9.2, 0.0, 9.62, Ukir.LICIN, 1]]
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
	var langkan_rinci := _mesh_rinci(RINCI_LANGKAN, 10)
	var langkan_jauh := _mesh_langkan()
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
				Rakit.kotak(padat, Transform3D(b, dasar + b * Vector3((1.9 + lebar / 2.0) * arah, y + 1.15, s + 0.07)), Vector3(lebar, 2.3, 0.16), Color(BATU, 0.95))
				Rakit.kotak(tiang, Transform3D(b, dasar + b * Vector3((1.9 + lebar / 2.0) * arah, y + 0.05, s + 0.1)), Vector3(lebar, 0.12, 0.26), Color(BATU_GELAP, 0.95))
			var n := int((s - 2.6) / LANGKAH_STUPA)
			for j in n + 1:
				for arah: float in [-1.0, 1.0]:
					var kaki := dasar + b * Vector3((s - float(j) * LANGKAH_STUPA) * arah, y + th + 0.01, s - 0.08)
					langkan.append(Transform3D(b, kaki))
					Rakit.kotak(padat, Transform3D(b, kaki + Vector3.UP * 0.5), Vector3(0.84, 1.0, 0.84), Color(BATU, 0.95))
		var nada := RandomNumberGenerator.new()
		nada.seed = 40 + sisi
		_kelompok(jauh, bahan, isi, pusat, 0.0, JARAK_RINCI, nada)
		nada.seed = 40 + sisi
		_kelompok(bidang, bahan, isi, pusat, JARAK_RINCI, 0.0, nada)
		_kelompok(langkan_rinci, BahanAlam.stupa_ukir(), langkan, pusat, 0.0, JARAK_RINCI, null)
		_kelompok(langkan_jauh, BahanAlam.batu(0.94), langkan, pusat, JARAK_RINCI, 105.0, null)
	var pilar := Rakit.pasang(self, tiang, BahanAlam.batu(0.94))
	pilar.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pilar.visibility_range_end = JARAK_TIANG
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

func _mesh_rinci(cincin: Array, sisi: int) -> ArrayMesh:
	var st := Rakit.baru()
	_ukir(st, Transform3D.IDENTITY, cincin, sisi)
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	return mesh

func _ukir(st: SurfaceTool, t: Transform3D, cincin: Array, sisi: int) -> void:
	for k in cincin.size():
		var c: Array = cincin[k]
		var a := Vector2(c[0], c[1])
		var b := Vector2(c[2], c[3])
		if k > 0:
			var lalu: Array = cincin[k - 1]
			var dari := Vector2(lalu[2], lalu[3])
			if dari.distance_to(a) > 0.012:
				_ruas_ukir(st, t, dari, a, Ukir.LICIN, 1, sisi)
		_ruas_ukir(st, t, a, b, c[4], c[5], sisi)

func _ruas_ukir(st: SurfaceTool, t: Transform3D, a: Vector2, b: Vector2, motif: int, ulang: int, sisi: int) -> void:
	var lereng := (b - a).normalized()
	var nada := BATU_TERANG if motif == Ukir.LICIN else (BATU_GELAP.darkened(0.22) if motif == Ukir.GELAP else BATU_TERANG.lerp(BATU, 0.35))
	st.set_color(Color(nada, float(motif) / 16.0))
	for i in sisi:
		var titik := []
		for d: Array in [[a, i, 0.0], [b, i, 1.0], [b, i + 1, 1.0], [a, i + 1, 0.0]]:
			var q: Vector2 = d[0]
			var u := float(d[1]) / float(sisi)
			var ke := Vector3(cos(TAU * u), 0.0, sin(TAU * u))
			titik.append([t * (ke * q.x + Vector3.UP * q.y), (t.basis * (ke * lereng.y + Vector3.UP * -lereng.x)).normalized(), Vector2(-u * float(ulang), d[2])])
		_segi_ukir(st, titik, a.x > 0.001, b.x > 0.001)

func _segi_ukir(st: SurfaceTool, titik: Array, bawah := true, atas := true) -> void:
	var tiga := []
	if atas:
		tiga.append([0, 1, 2])
	if bawah:
		tiga.append([0, 2, 3] if atas else [0, 1, 3])
	for m: Array in tiga:
		var p: Vector3 = titik[m[0]][0]
		if ((titik[m[1]][0] as Vector3) - p).cross((titik[m[2]][0] as Vector3) - p).dot(titik[m[0]][1]) > 0.0:
			m.reverse()
		for j: int in m:
			if (titik[j] as Array).size() > 3:
				st.set_color(Color(BATU_TERANG * float(titik[j][3]), float(Ukir.LICIN) / 16.0))
			st.set_normal(titik[j][1])
			st.set_uv(titik[j][2])
			st.add_vertex(titik[j][0])

func _kelopak(st: SurfaceTool, t: Transform3D, jumlah: int, pangkal: Vector2, ujung: Vector2, mekar: float, tebal: float, geser := 0.0) -> void:
	var naik := ujung - pangkal
	var keluar := Vector2(absf(naik.y), -naik.x * signf(naik.y)).normalized()
	var lebar := TAU * maxf(pangkal.x, ujung.x) / float(jumlah) * 0.5
	for i in jumlah:
		var sudut := TAU * (float(i) + geser) / float(jumlah)
		var ke := Vector3(cos(sudut), 0.0, sin(sudut))
		var samping := Vector3(-sin(sudut), 0.0, cos(sudut))
		var kisi := []
		for v in 5:
			var f := float(v) / 4.0
			var w: float = [0.86, 1.0, 0.94, 0.66, 0.0][v] * lebar
			var baris := []
			for u in 5:
				var g := float(u) / 2.0 - 1.0
				var inti := pangkal + naik * f + keluar * (mekar * f * f + tebal * (1.0 - g * g) * (1.0 - 0.45 * f) + (tebal * 0.35 if u == 2 else 0.0))
				baris.append(ke * inti.x + Vector3.UP * inti.y + samping * g * w)
			kisi.append(baris)
		for v in 4:
			for u in 4:
				var p := [kisi[v][u], kisi[v + 1][u], kisi[v + 1][u + 1], kisi[v][u + 1]]
				var titik := []
				for j in 4:
					var g := float(u + (1 if j > 1 else 0)) / 2.0 - 1.0
					var f := float(v + (1 if j == 1 or j == 2 else 0)) / 4.0
					var n := (ke * keluar.x + Vector3.UP * keluar.y + samping * g * 0.9).normalized()
					titik.append([t * (p[j] as Vector3), (t.basis * n).normalized(), Vector2.ZERO, lerpf(1.08, 0.74, g * g) * lerpf(0.76, 1.08, f)])
				_segi_ukir(st, titik)

func _harmika(st: SurfaceTool, t: Transform3D) -> void:
	for d: Array in [[2.5, 6.42, 0.12], [2.32, 6.52, 0.08], [2.32, 7.2, 0.08], [2.52, 7.3, 0.14], [2.2, 7.4, 0.08]]:
		Rakit.kotak_halus(st, t * Transform3D(Basis(), Vector3(0, d[1], 0)), Vector3(d[0], d[2], d[0]), Color(BATU_TERANG, 0.5), 0.03)
	st.set_color(Color(BATU_TERANG.lerp(BATU, 0.35), float(Ukir.CEPLOK) / 16.0))
	for k in 4:
		var b := t.basis * Basis(Vector3.UP, PI / 2.0 * float(k))
		var titik := []
		for d: Array in [[-1.08, 6.55, 0.0, 0.0], [-1.08, 7.17, 0.0, 1.0], [1.08, 7.17, 3.0, 1.0], [1.08, 6.55, 3.0, 0.0]]:
			titik.append([t.origin + b * Vector3(d[0], d[1], 1.08), b.z.normalized(), Vector2(d[2], d[3])])
		_segi_ukir(st, titik)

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
	for jauh: bool in [false, true]:
		for bagian in 2:
			var st := Rakit.baru()
			if bagian == 0:
				_ukir(st, Transform3D.IDENTITY, _ringkas(RINCI_ALAS) if jauh else RINCI_ALAS, 8 if jauh else 20)
				_ukir(st, Transform3D.IDENTITY, _ringkas(RINCI_PUNCAK) if jauh else RINCI_PUNCAK, 6 if jauh else 14)
			else:
				_genta(st, 8 if jauh else 24)
			var mesh := ArrayMesh.new()
			Rakit.selesai(st, mesh)
			var mmi := Vegetasi.pasang_kelompok(self, mesh, isi, atas, false)
			mmi.remove_from_group(Vegetasi.GRUP_HEMAT)
			mmi.material_override = BahanAlam.stupa_ukir() if bagian == 0 else BahanAlam.stupa()
			_batasi(mmi, jauh)
	var t := Transform3D(hadap, atas + Vector3.UP * naik)
	for jauh: bool in [false, true]:
		var besar := Rakit.baru()
		_ukir(besar, t, _ringkas(RINCI_INDUK) if jauh else RINCI_INDUK, 16 if jauh else 48)
		if not jauh:
			_kelopak(besar, t, 28, Vector2(4.02, 1.05), Vector2(4.24, 0.64), 0.1, 0.07)
			_kelopak(besar, t, 28, Vector2(3.98, 1.2), Vector2(4.1, 1.66), 0.22, 0.08, 0.5)
		_harmika(besar, t)
		_ukir(besar, t, _ringkas(RINCI_PAYUNG) if jauh else RINCI_PAYUNG, 8 if jauh else 20)
		_batasi(Rakit.pasang(self, besar, BahanAlam.stupa_ukir()), jauh)

func _batasi(g: GeometryInstance3D, jauh: bool) -> void:
	if jauh:
		g.visibility_range_begin = JARAK_STUPA
		g.visibility_range_begin_margin = SELA_STUPA
		g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	else:
		g.visibility_range_end = JARAK_STUPA
		g.visibility_range_end_margin = SELA_STUPA

func _ringkas(cincin: Array) -> Array:
	var hasil := []
	for i in cincin.size():
		var c: Array = cincin[i]
		if i == 0 or i == cincin.size() - 1 or Vector2(c[0], c[1]).distance_to(Vector2(c[2], c[3])) > RUAS_JAUH:
			hasil.append(c)
	return hasil

func _genta(st: SurfaceTool, sisi: int) -> void:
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
