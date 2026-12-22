class_name EnvironmentBuilder
extends Node3D

const SUDUT_AWAL := 3.5
const SUDUT_AKHIR := 5.9
const RADIUS_DASAR := 215.0
const LEBAR_TERAS := 17.0
const JUMLAH_TERAS := 7
const TINGGI_TERAS := 2.3
const SUDUT_CANDI := 1.75
const RADIUS_CANDI := 300.0

const BATA := Color("9c4a30")
const BATU := Color("8a8478")
const KAYU := Color("7a4a26")
const GENTENG := Color("a8492b")
const PUTIH := Color("f1ede2")

var trek: TrackBuilder
var dasar_y := 0.0
var candi_mesh: MeshInstance3D
var bukit_candi := PackedVector3Array()
var pusat_desa := Vector3.ZERO
var vegetasi: Vegetasi
var tepian: TepianSungai
var pulau: PulauMisteri
var jembatan: Jembatan
var jembatan_kabel: JembatanKabel
var asap_gunung: CPUParticles3D
var penanda := {}

static func di_zona_teras(x: float, z: float) -> bool:
	var r := Vector2(x, z).length()
	if r < RADIUS_DASAR - 14.0:
		return false
	var a := fposmod(atan2(z, x), TAU)
	return a > SUDUT_AWAL - 0.25 and a < SUDUT_AKHIR + 0.25

func bangun(t: TrackBuilder) -> void:
	trek = t
	dasar_y = t.tanah_y()
	_buat_teras()
	_buat_desa()
	jembatan = Jembatan.new()
	add_child(jembatan)
	jembatan.bangun(trek, [Vector3(pusat_desa.x, pusat_desa.z, 48.0)], self)
	jembatan_kabel = JembatanKabel.new()
	add_child(jembatan_kabel)
	jembatan_kabel.bangun(trek)
	_buat_pegunungan()
	_buat_air_terjun()
	_buat_candi()
	_buat_gerbang_start()
	_buat_penjor()
	_buat_bendera()
	_buat_tiang_listrik()
	var pusat_candi := Vector3(cos(SUDUT_CANDI), 0, sin(SUDUT_CANDI)) * RADIUS_CANDI
	vegetasi = Vegetasi.new()
	add_child(vegetasi)
	var zona: Array = [Vector3(pusat_desa.x, pusat_desa.z, 48.0), Vector3(pusat_candi.x, pusat_candi.z, 58.0), Vector3(trek.titik[0].x, trek.titik[0].z, 16.0)]
	zona.append_array(jembatan.hindari)
	zona.append_array(JalurCandi.zona_bebas(trek))
	zona.append_array(JelajahCandi.zona_bebas(trek))
	zona.append_array(DermagaHulu.zona_bebas(trek, jembatan))
	vegetasi.bangun(trek, zona)
	var zona_tepi: Array = [Vector3(pusat_desa.x, pusat_desa.z, 48.0), Vector3(pusat_candi.x, pusat_candi.z, 58.0)]
	zona_tepi.append_array(JalurCandi.zona_bebas(trek))
	zona_tepi.append_array(JelajahCandi.zona_bebas(trek))
	zona_tepi.append_array(DermagaHulu.zona_bebas(trek, jembatan))
	var dermaga := DermagaHulu.rancang(trek, jembatan)
	for kunci in ["tepi", "ujung", "tambat"]:
		var q: Vector3 = dermaga[kunci]
		zona_tepi.append(Vector3(q.x, q.z, 10.0))
	tepian = TepianSungai.new()
	add_child(tepian)
	tepian.bangun(trek, jembatan, vegetasi, zona_tepi)
	pulau = PulauMisteri.new()
	add_child(pulau)
	pulau.bangun(trek, jembatan, vegetasi, tepian)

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
		Rakit.segi4(st, p[0], p[1], p[3], p[2], Vector3.UP, warna)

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
		Rakit.segi4(st, a, c, d, b, -Vector3(cos(u0), 0, sin(u0)), warna)

func _buat_teras() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in JUMLAH_TERAS:
		var r1 := RADIUS_DASAR + float(k) * LEBAR_TERAS
		var y := dasar_y + 0.5 + float(k) * TINGGI_TERAS
		var tepi := Color("8a6a3a") if k % 2 == 0 else Color("7a5a30")
		_sektor(st, r1, r1 + 3.2, SUDUT_AWAL, SUDUT_AKHIR, y + 0.12, Color("4d7a26"), k)
		var sawah := Color("7fb238") if k % 3 == 0 else Color("4f9a34")
		var genang := 0.35 if k % 3 == 1 else 1.0
		if genang < 1.0:
			sawah = Color(0.42, 0.62, 0.36, genang)
		_sektor(st, r1 + 3.2, r1 + LEBAR_TERAS - 4.0, SUDUT_AWAL, SUDUT_AKHIR, y, sawah, k)
		_sektor(st, r1 + LEBAR_TERAS - 4.0, r1 + LEBAR_TERAS - 1.2, SUDUT_AWAL, SUDUT_AKHIR, y - 0.05, Color(0.5, 0.62, 0.66, 0.0), k)
		_tebing_teras(st, r1, SUDUT_AWAL, SUDUT_AKHIR, y - TINGGI_TERAS, y + 0.12, tepi, k)
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = BahanAlam.tanah_warna()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	var bangunan := Rakit.baru()
	var rng := RandomNumberGenerator.new()
	rng.seed = 909
	for k in [1, 3, 5]:
		var a := lerpf(SUDUT_AWAL + 0.3, SUDUT_AKHIR - 0.3, rng.randf())
		var r := RADIUS_DASAR + float(k) * LEBAR_TERAS + 8.0 + sin(a * 9.0 + float(k) * 1.7) * 3.0
		var y := dasar_y + 0.5 + float(k) * TINGGI_TERAS
		var hadap := Basis(Vector3.UP, -a + PI / 2.0)
		_gubuk(bangunan, Transform3D(hadap, Vector3(cos(a) * r, y, sin(a) * r)))
		var a2 := a + 0.12
		_orang_sawah(bangunan, Transform3D(hadap, Vector3(cos(a2) * r, y, sin(a2) * r)))
	Rakit.pasang(self, bangunan, Rakit.bahan_warna(0.9, true))

func _gubuk(st: SurfaceTool, t: Transform3D) -> void:
	for x in [-1.3, 1.3]:
		for z in [-1.1, 1.1]:
			Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, 1.2, z)), Vector3(0.16, 2.4, 0.16), Color("8b6a3a"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0.8, 0)), Vector3(2.9, 0.12, 2.5), Color("b89a5a"))
	Rakit.limas(st, t * Transform3D(Basis(), Vector3(0, 2.3, 0)), Vector2(2.0, 1.7), Vector2(0.9, 0.0), 1.5, Color("9a8048"))

func _orang_sawah(st: SurfaceTool, t: Transform3D) -> void:
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.0, 0)), Vector3(0.08, 2.0, 0.08), Color("6b4a2a"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.55, 0)), Vector3(1.6, 0.07, 0.07), Color("6b4a2a"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.35, 0)), Vector3(0.6, 0.7, 0.25), Color("2f5f9a"))
	Rakit.putar(st, t * Transform3D(Basis(), Vector3(0, 1.95, 0)), [Vector2(0.55, 0), Vector2(0.0, 0.32)], 10, Color("d8c07a"))

const LEBAR_LEMBAH := 0.21

static func tinggi_dasar_lembah(tinggi: float, t: float) -> float:
	var h := tinggi * (0.45 * (1.0 - pow(t, 1.2)) + 0.55 * pow(cos(t * PI / 2.0), 2.0))
	return h * (1.0 - 0.65 * smoothstep(0.2, 0.5, t))

func _gunung(st: SurfaceTool, pusat: Vector3, jari: float, tinggi: float, kawah: bool, benih: float, gundul: float, lembah := -100.0) -> void:
	var cincin := 12
	var sisi := 30
	var grid := []
	for j in cincin + 1:
		var t := float(j) / float(cincin)
		var baris := []
		for s in sisi:
			var a := TAU * float(s) / float(sisi) + (lembah if lembah > -50.0 else 0.0)
			var n := sin(a * 3.0 + benih) * 0.14 + sin(a * 7.0 + benih * 2.3) * 0.08 + sin(a * 13.0 + benih * 0.7 + t * 2.0) * 0.04 + absf(sin(a * 5.0 + t * 3.0 + benih)) * 0.1 - 0.05
			var f := 0.0
			if lembah > -50.0:
				f = exp(-pow(angle_difference(a, lembah) / LEBAR_LEMBAH, 2.0))
				n *= 1.0 - f
			var r: float
			var h: float
			if kawah:
				r = lerpf(jari * 0.07, jari, t)
				h = tinggi * pow(1.0 - t, 1.45)
			else:
				r = jari * t
				h = tinggi * (0.45 * (1.0 - pow(t, 1.2)) + 0.55 * pow(cos(t * PI / 2.0), 2.0))
				h *= 1.0 - 0.65 * f * smoothstep(0.2, 0.5, t)
			r *= 1.0 + n * t
			h *= 1.0 + n * 0.6 * (1.0 - t)
			var fraksi := h / tinggi
			var w := Color("23461b").lerp(Color("3a6627"), clampf(fraksi * 1.4 + n, 0.0, 1.0))
			if fraksi > gundul:
				w = w.lerp(Color("5e544b"), clampf((fraksi - gundul) / 0.12, 0.0, 1.0))
			baris.append([pusat + Vector3(cos(a) * r, h, sin(a) * r), w])
		grid.append(baris)
	var normal := []
	for j in cincin + 1:
		var baris := []
		for s in sisi:
			var kiri: Vector3 = grid[j][(s - 1 + sisi) % sisi][0]
			var kanan: Vector3 = grid[j][(s + 1) % sisi][0]
			var dalam: Vector3 = grid[maxi(j - 1, 0)][s][0]
			var luar: Vector3 = grid[mini(j + 1, cincin)][s][0]
			var n := (kanan - kiri).cross(luar - dalam).normalized()
			if n.y < 0.0:
				n = -n
			baris.append(n)
		normal.append(baris)
	for j in cincin:
		for s in sisi:
			var s2 := (s + 1) % sisi
			var idx := [[j, s], [j, s2], [j + 1, s2], [j + 1, s]]
			for tri in [[0, 1, 2], [0, 2, 3]]:
				var p0: Array = idx[tri[0]]
				var p1: Array = idx[tri[1]]
				var p2: Array = idx[tri[2]]
				Rakit.segi3_halus(st, [grid[p0[0]][p0[1]], grid[p1[0]][p1[1]], grid[p2[0]][p2[1]]], [normal[p0[0]][p0[1]], normal[p1[0]][p1[1]], normal[p2[0]][p2[1]]])
	if kawah:
		var dalam := pusat + Vector3(0, tinggi - 9.0, 0)
		for s in sisi:
			var s2 := (s + 1) % sisi
			var a: Array = grid[0][s]
			var b: Array = grid[0][s2]
			Rakit.segi3(st, a[0], b[0], dalam, Vector3.UP, Color("3d3530"))

func _buat_pegunungan() -> void:
	var st := Rakit.baru()
	var rng := RandomNumberGenerator.new()
	rng.seed = 77
	var tengah := (SUDUT_AWAL + SUDUT_AKHIR) / 2.0
	var tepi_teras := RADIUS_DASAR + float(JUMLAH_TERAS) * LEBAR_TERAS
	for i in 8:
		var a := lerpf(SUDUT_AWAL - 0.1, SUDUT_AKHIR + 0.1, float(i) / 7.0)
		if absf(a - (tengah + 0.32)) < 0.25:
			continue
		var r := tepi_teras + rng.randf_range(45.0, 80.0)
		var jari := rng.randf_range(70.0, 95.0)
		var tinggi := rng.randf_range(55.0, 95.0)
		var benih := rng.randf() * 10.0
		var p := Vector3(cos(a) * r, dasar_y - 2.0, sin(a) * r)
		if _menimpa_sungai(p, jari):
			continue
		_gunung(st, p, jari, tinggi, false, benih, 2.0)
	var a_api := tengah + 0.32
	var puncak := Vector3(cos(a_api) * 470.0, dasar_y - 3.0, sin(a_api) * 470.0)
	_gunung(st, puncak, 175.0, 175.0, true, 3.3, 0.62)
	penanda["gunung_api"] = puncak + Vector3(0, 175.0, 0)
	for i in 9:
		var a := SUDUT_AKHIR + 0.5 + float(i) * (TAU - (SUDUT_AKHIR - SUDUT_AWAL) - 1.0) / 8.0
		if absf(fposmod(a, TAU) - SUDUT_CANDI) < 0.3:
			continue
		var r := rng.randf_range(390.0, 440.0)
		var jari := rng.randf_range(60.0, 90.0)
		var tinggi := rng.randf_range(28.0, 55.0)
		var benih := rng.randf() * 10.0
		var p := Vector3(cos(a) * r, dasar_y - 2.0, sin(a) * r)
		if _menimpa_sungai(p, jari):
			continue
		_gunung(st, p, jari, tinggi, false, benih, 2.0)
	_cincin_bukit(st, rng)
	var gunung := Rakit.pasang(self, st, BahanAlam.tanah_warna())
	gunung.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_buat_asap(penanda["gunung_api"])

func _menimpa_sungai(p: Vector3, jari: float) -> bool:
	if Jembatan.jarak_laut(p.x, p.z) + jari * 0.75 > -20.0:
		return true
	if jembatan == null:
		return false
	var sumber: Vector3 = jembatan.penanda.get("gunung_sumber", Vector3(1e6, 0, 1e6))
	if Vector2(p.x - sumber.x, p.z - sumber.z).length() < jari + Jembatan.JARI_SUMBER * 0.7:
		return true
	for q in jembatan.jalur_sungai:
		if Vector2(p.x - q.x, p.z - q.z).length() < jari * 0.95 + 12.0:
			return true
	return false

func _cincin_bukit(st: SurfaceTool, rng: RandomNumberGenerator) -> void:
	var sisi := 72
	var dalam := []
	var luar := []
	for s in sisi:
		var a := TAU * float(s) / float(sisi)
		var h := 22.0 + 18.0 * sin(a * 5.0 + 1.0) + 12.0 * sin(a * 11.0) + rng.randf_range(-4.0, 4.0)
		var redam := clampf(-Jembatan.jarak_laut(cos(a) * 600.0, sin(a) * 600.0) / 160.0, 0.0, 1.0)
		dalam.append(Vector3(cos(a) * 560.0, dasar_y - 1.0, sin(a) * 560.0))
		luar.append(Vector3(cos(a) * 640.0, dasar_y - 1.0 + (h + 1.0) * redam, sin(a) * 640.0))
	for s in sisi:
		var s2 := (s + 1) % sisi
		if Jembatan.jarak_laut((dalam[s] as Vector3).x, (dalam[s] as Vector3).z) > 0.0 and Jembatan.jarak_laut((dalam[s2] as Vector3).x, (dalam[s2] as Vector3).z) > 0.0:
			continue
		var arah := -(dalam[s] as Vector3)
		Rakit.segi3(st, dalam[s], dalam[s2], luar[s2], arah + Vector3.UP * 300.0, Color("3f6a34"))
		Rakit.segi3(st, dalam[s], luar[s2], luar[s], arah + Vector3.UP * 300.0, Color("4a7440"))

func _buat_asap(titik: Vector3) -> void:
	var p := CPUParticles3D.new()
	p.amount = 26
	p.lifetime = 18.0
	p.preprocess = 18.0
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	p.emission_sphere_radius = 7.0
	p.direction = Vector3.UP
	p.spread = 12.0
	p.initial_velocity_min = 3.5
	p.initial_velocity_max = 5.5
	p.gravity = Vector3(1.6, 0.4, 0.6)
	p.damping_min = 0.05
	p.damping_max = 0.1
	p.scale_amount_min = 24.0
	p.scale_amount_max = 32.0
	var kurva := Curve.new()
	kurva.add_point(Vector2(0, 0.45))
	kurva.add_point(Vector2(1, 2.6))
	p.scale_amount_curve = kurva
	var g := Gradient.new()
	g.set_color(0, Color(0.55, 0.53, 0.52, 0.0))
	g.set_color(1, Color(0.85, 0.85, 0.86, 0.0))
	g.add_point(0.12, Color(0.5, 0.48, 0.47, 0.7))
	g.add_point(0.6, Color(0.78, 0.78, 0.8, 0.45))
	p.color_ramp = g
	var q := QuadMesh.new()
	q.size = Vector2(1, 1)
	p.mesh = q
	p.material_override = EfekBenturan.bahan_asap()
	p.position = titik + Vector3(0, 4.0, 0)
	p.visibility_aabb = AABB(Vector3(-150, -20, -150), Vector3(300, 200, 300))
	asap_gunung = p
	add_child(p)

func _buat_air_terjun() -> void:
	var a := (SUDUT_AWAL + SUDUT_AKHIR) / 2.0 - 0.18
	var r := RADIUS_DASAR + float(JUMLAH_TERAS) * LEBAR_TERAS + 8.0
	var tinggi := 70.0
	var kuad := QuadMesh.new()
	kuad.size = Vector2(9.0, tinggi)
	var mi := MeshInstance3D.new()
	mi.mesh = kuad
	mi.position = Vector3(cos(a) * r, dasar_y + float(JUMLAH_TERAS) * TINGGI_TERAS + tinggi / 2.0 - 8.0, sin(a) * r)
	mi.look_at_from_position(mi.position, Vector3(0, mi.position.y, 0), Vector3.UP)
	var sm := BahanAlam.air_terjun()
	mi.material_override = sm
	add_child(mi)
	var kolam := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 10.0
	cm.bottom_radius = 10.0
	cm.height = 0.3
	kolam.mesh = cm
	kolam.position = Vector3(cos(a) * (r - 14.0), dasar_y + float(JUMLAH_TERAS) * TINGGI_TERAS - 7.5, sin(a) * (r - 14.0))
	var mk := _bahan(Color("6aa6c0"), 0.08)
	mk.metallic_specular = 0.9
	kolam.material_override = mk
	add_child(kolam)

func _jendela(st: SurfaceTool, t: Transform3D, x: float, y: float, z: float, bingkai: Color) -> void:
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, y, z)), Vector3(1.3, 1.2, 0.12), bingkai)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, y, z + 0.04)), Vector3(1.05, 0.95, 0.12), Color("26323a"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, y, z + 0.08)), Vector3(0.06, 0.95, 0.06), bingkai)

func _joglo(st: SurfaceTool, t: Transform3D) -> void:
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0.25, 0)), Vector3(13.0, 0.5, 12.0), BATU)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 2.0, -1.0)), Vector3(10.0, 3.0, 6.0), KAYU)
	for x in [-4.5, -1.5, 1.5, 4.5]:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, 2.0, 4.6)), Vector3(0.3, 3.0, 0.3), Color("6a3e1e"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.7, 2.05)), Vector3(1.6, 2.4, 0.12), Color("4a2c17"))
	_jendela(st, t, -3.0, 2.1, 2.02, Color("c9a46a"))
	_jendela(st, t, 3.0, 2.1, 2.02, Color("c9a46a"))
	Rakit.limas(st, t * Transform3D(Basis(), Vector3(0, 3.5, 0)), Vector2(6.8, 6.2), Vector2(3.4, 2.9), 1.5, GENTENG.darkened(0.1), true)
	Rakit.limas(st, t * Transform3D(Basis(), Vector3(0, 5.0, 0)), Vector2(3.4, 2.9), Vector2(1.5, 0.0), 3.2, GENTENG)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 8.25, 0)), Vector3(3.4, 0.18, 0.2), Color("7a3420"))

func _limasan(st: SurfaceTool, t: Transform3D, dinding: Color, atap: Color) -> void:
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0.2, 0)), Vector3(10.5, 0.4, 8.6), BATU)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.9, 0)), Vector3(9.0, 3.0, 7.0), dinding)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0.75, 0)), Vector3(9.06, 0.7, 7.06), Color("8a5a3a"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.6, 3.53)), Vector3(1.5, 2.3, 0.12), Color("5a3418"))
	_jendela(st, t, -2.7, 2.1, 3.5, Color("f5f5f0"))
	_jendela(st, t, 2.7, 2.1, 3.5, Color("f5f5f0"))
	for x in [-4.3, 4.3]:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, 1.9, 4.4)), Vector3(0.22, 3.0, 0.22), Color("6a3e1e"))
	Rakit.limas(st, t * Transform3D(Basis(), Vector3(0, 3.4, 0.3)), Vector2(5.7, 4.9), Vector2(2.6, 0.0), 2.6, atap, true)

func _masjid(st: SurfaceTool, t: Transform3D) -> void:
	var atap := Color("4a3b32")
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0.3, 0)), Vector3(12.0, 0.6, 12.0), Color("c8c2b4"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 2.4, 0)), Vector3(9.0, 3.6, 9.0), PUTIH)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 4.0, 0)), Vector3(9.1, 0.4, 9.1), Color("2e7d4f"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.9, 4.52)), Vector3(1.9, 2.6, 0.1), Color("2e5a40"))
	_jendela(st, t, -2.8, 2.4, 4.5, Color("2e7d4f"))
	_jendela(st, t, 2.8, 2.4, 4.5, Color("2e7d4f"))
	Rakit.limas(st, t * Transform3D(Basis(), Vector3(0, 4.2, 0)), Vector2(6.3, 6.3), Vector2(3.0, 3.0), 1.8, atap, true)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 6.5, 0)), Vector3(3.6, 1.0, 3.6), PUTIH)
	Rakit.limas(st, t * Transform3D(Basis(), Vector3(0, 7.0, 0)), Vector2(3.9, 3.9), Vector2(1.7, 1.7), 1.6, atap, true)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 9.0, 0)), Vector3(1.9, 0.8, 1.9), PUTIH)
	Rakit.limas(st, t * Transform3D(Basis(), Vector3(0, 9.4, 0)), Vector2(2.3, 2.3), Vector2(0.0, 0.0), 2.4, atap, true)
	Rakit.putar(st, t * Transform3D(Basis(), Vector3(0, 11.7, 0)), [Vector2(0.0, 0.0), Vector2(0.35, 0.15), Vector2(0.4, 0.45), Vector2(0.18, 0.8), Vector2(0.05, 1.3), Vector2(0.0, 1.4)], 8, Color("c9a227"))

func _atap_gonjong(st: SurfaceTool, t: Transform3D, panjang: float, lebar: float, tinggi: float, angkat: float, warna: Color) -> void:
	var n := 18
	var tulang := []
	var tepi_a := []
	var tepi_b := []
	for i in n + 1:
		var s := lerpf(-1.0, 1.0, float(i) / float(n))
		var naik := angkat * pow(absf(s), 2.6)
		var w := lebar / 2.0 * (1.0 - 0.88 * pow(absf(s), 3.0))
		var x := s * panjang / 2.0
		tulang.append(t * Vector3(x, tinggi + naik, 0))
		tepi_a.append(t * Vector3(x, naik * 0.92, w))
		tepi_b.append(t * Vector3(x, naik * 0.92, -w))
	var atas := t.basis.y
	for i in n:
		var w2 := warna.darkened(0.06 * float(i % 2))
		Rakit.segi4(st, tulang[i], tulang[i + 1], tepi_a[i + 1], tepi_a[i], atas + t.basis.z, w2)
		Rakit.segi4(st, tulang[i], tulang[i + 1], tepi_b[i + 1], tepi_b[i], atas - t.basis.z, w2)
	for ujung in [0, n]:
		var luar := t.basis.x * (1.0 if ujung == n else -1.0)
		Rakit.segi3(st, tulang[ujung], tepi_a[ujung], tepi_b[ujung], luar, Color("6a2a1a"))
		var puncak: Vector3 = tulang[ujung]
		Rakit.tabung(st, [puncak, puncak + luar.normalized() * 0.7 + atas * 0.9], [0.14, 0.02], 5, Color("b9bcc0"))

func _rumah_gadang(st: SurfaceTool, t: Transform3D) -> void:
	var gelap := Color("5a321c")
	for x in [-6.0, -3.0, 0.0, 3.0, 6.0]:
		for z in [-3.0, 3.0]:
			Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, 1.0, z)), Vector3(0.35, 2.0, 0.35), Color("4a3020"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 3.6, 0)), Vector3(14.0, 3.2, 7.0), gelap)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 2.3, 0)), Vector3(14.1, 0.55, 7.1), Color("9b2d20"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 2.75, 0)), Vector3(14.12, 0.2, 7.12), Color("d1a033"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 5.0, 0)), Vector3(14.12, 0.25, 7.12), Color("d1a033"))
	for x in [-5.2, -2.6, 0.0, 2.6, 5.2]:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, 3.7, 3.52)), Vector3(1.2, 1.4, 0.1), Color("d1a033"))
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, 3.7, 3.56)), Vector3(0.95, 1.15, 0.1), Color("2b1a10"))
	for k in 4:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0.25 + float(k) * 0.5, 5.2 - float(k) * 0.45)), Vector3(2.0, 0.18, 0.5), Color("6a4028"))
	var ijuk := Color("2f2925")
	_atap_gonjong(st, t * Transform3D(Basis(), Vector3(0, 5.1, 0)), 17.0, 9.6, 4.0, 3.6, ijuk)
	for x in [-4.6, 4.6]:
		_atap_gonjong(st, t * Transform3D(Basis(Vector3.UP, PI / 2.0), Vector3(x, 5.0, 0.3)), 9.6, 5.4, 3.4, 2.8, ijuk)

func _warung(st: SurfaceTool, t: Transform3D, terpal: Color) -> void:
	var bambu := Color("b8a060")
	for p in [Vector3(-2.3, 1.4, 1.7), Vector3(2.3, 1.4, 1.7)]:
		Rakit.kotak(st, t * Transform3D(Basis(), p), Vector3(0.14, 2.8, 0.14), bambu)
	for p in [Vector3(-2.3, 1.15, -1.7), Vector3(2.3, 1.15, -1.7)]:
		Rakit.kotak(st, t * Transform3D(Basis(), p), Vector3(0.14, 2.3, 0.14), bambu)
	Rakit.kotak(st, t * Transform3D(Basis(Vector3.RIGHT, -0.14), Vector3(0, 2.55, 0.1)), Vector3(5.4, 0.07, 4.4), terpal)
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0.55, 0.9)), Vector3(4.2, 1.1, 0.7), Color("8b5a2b"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.13, 0.9)), Vector3(4.4, 0.06, 0.85), Color("c89a5a"))
	var jajan := [Color("e8c23a"), Color("d6453b"), Color("3aa0d6"), Color("f08a2c"), Color("7ac043")]
	for i in 6:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(-1.8 + float(i) * 0.72, 1.35, 0.85)), Vector3(0.36, 0.4, 0.36), jajan[i % 5])
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(-1.9 + float(i) * 0.75, 1.95, 1.62)), Vector3(0.22, 0.85, 0.02), jajan[(i + 2) % 5])
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 0.24, 2.4)), Vector3(3.0, 0.08, 0.45), Color("8b5a2b"))
	for x in [-1.3, 1.3]:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, 0.12, 2.4)), Vector3(0.08, 0.24, 0.4), Color("6a3e1e"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 3.2, 2.0)), Vector3(3.2, 0.75, 0.08), Color("f2c230"))

func _papan_nama(teks: String, t: Transform3D, ukuran := 64, warna := Color("b91c1c")) -> void:
	for balik in [false, true]:
		var l := Label3D.new()
		l.text = teks
		l.font_size = ukuran
		l.pixel_size = 0.01
		l.modulate = warna
		l.outline_size = 0
		l.double_sided = false
		l.shaded = false
		var b := t.basis
		if balik:
			b = b * Basis(Vector3.UP, PI)
		l.transform = Transform3D(b, t.origin + b.z * 0.06)
		add_child(l)

func _buat_desa() -> void:
	var pusat_idx := int(trek.jumlah * 0.33)
	var maju := trek.teruskan(pusat_idx)
	maju = Vector3(maju.x, 0, maju.z).normalized()
	var geser := trek.kanan(pusat_idx)
	var titik_pusat := trek.titik[pusat_idx] + geser * 38.0
	pusat_desa = titik_pusat
	var alas := MeshInstance3D.new()
	var am := BoxMesh.new()
	var tinggi_alas := titik_pusat.y - dasar_y
	am.size = Vector3(76, tinggi_alas, 40)
	alas.mesh = am
	alas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	alas.position = Vector3(titik_pusat.x, dasar_y + tinggi_alas / 2.0 - 0.6, titik_pusat.z)
	alas.rotation.y = atan2(-maju.x, -maju.z)
	alas.material_override = BahanAlam.rumput()
	add_child(alas)
	var dasar := Vector3(titik_pusat.x, titik_pusat.y - 0.6, titik_pusat.z)
	var hadap := Basis(-maju, Vector3.UP, -geser)
	var st := Rakit.baru()
	var letak := func(u: float, v: float) -> Transform3D: return Transform3D(hadap, dasar + maju * u + geser * v)
	_warung(st, letak.call(-31.0, -13.0), Color("2f6db5"))
	_limasan(st, letak.call(-21.5, -6.0), Color("fde9b0"), GENTENG)
	_joglo(st, letak.call(-8.5, -5.0))
	_masjid(st, letak.call(5.0, -5.0))
	_rumah_gadang(st, letak.call(19.5, -6.0))
	_warung(st, letak.call(31.0, -13.0), Color("b9502a"))
	_limasan(st, letak.call(-25.0, 11.0), Color("d9eef7"), Color("7f2d1d"))
	_joglo(st, letak.call(-7.0, 11.0))
	_limasan(st, letak.call(10.0, 11.0), Color("fbd5d0"), Color("9a3a22"))
	_limasan(st, letak.call(26.0, 11.0), PUTIH, Color("5a5a5e"))
	Rakit.pasang(self, st, Rakit.bahan_warna(0.85, true))
	var t1: Transform3D = letak.call(-31.0, -13.0)
	_papan_nama("WARUNG KOPI", Transform3D(t1.basis, t1 * Vector3(0, 3.2, 2.05)), 44)
	var t2: Transform3D = letak.call(31.0, -13.0)
	_papan_nama("WARUNG MAKAN", Transform3D(t2.basis, t2 * Vector3(0, 3.2, 2.05)), 40)
	penanda["desa"] = dasar

func _buat_candi() -> void:
	var pusat := JelajahCandi.pusat()
	var depan := JelajahCandi.sisi_depan(trek)
	var st := Rakit.baru()
	var dasar_bukit := Vector3(pusat.x, dasar_y - 1.0, pusat.z)
	_gunung(st, dasar_bukit, 90.0, 9.0, false, 1.2, 2.0)
	var st_bukit := Rakit.baru()
	_gunung(st_bukit, dasar_bukit, 90.0, 9.0, false, 1.2, 2.0)
	bukit_candi = st_bukit.commit().get_faces()
	var y := dasar_y + JelajahCandi.TINGGI_BATUR
	var hadap := JelajahCandi.hadap()
	var t_batur := Transform3D(hadap, Vector3(pusat.x, dasar_y - 1.0, pusat.z))
	var tinggi_batur := y - (dasar_y - 1.0)
	var jb := JelajahCandi.JARI_BATUR
	Rakit.kotak(st, t_batur * Transform3D(Basis(), Vector3(0, tinggi_batur / 2.0, 0)), Vector3(jb * 2.0, tinggi_batur, jb * 2.0), Color("6f675d"))
	Rakit.kotak(st, t_batur * Transform3D(Basis(), Vector3(0, tinggi_batur - 0.2, 0)), Vector3(jb * 2.0 + 1.0, 0.4, jb * 2.0 + 1.0), Color("8a8276"))
	for sisi in 4:
		if sisi == depan:
			continue
		var arah := Basis(Vector3.UP, PI / 2.0 * float(sisi))
		for k in 6:
			var h := tinggi_batur * float(6 - k) / 6.0
			Rakit.kotak(st, t_batur * Transform3D(arah, arah * Vector3(0, h / 2.0, jb + 0.9 * float(k) + 0.45)), Vector3(7.0, h, 0.9), Color("7b7368"))
	var batu := [Color("7b7368"), Color("6f675d")]
	for k in JelajahCandi.JUMLAH_TERAS:
		var s := JelajahCandi.setengah_teras(k)
		var th := JelajahCandi.TINGGI_TERAS
		var t := Transform3D(hadap, Vector3(pusat.x, y, pusat.z))
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, th / 2.0, 0)), Vector3(s * 2.0, th, s * 2.0), batu[k % 2])
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, th - 0.15, 0)), Vector3(s * 2.0 + 0.6, 0.35, s * 2.0 + 0.6), Color("8a8276"))
		for sisi in 4:
			if sisi == depan:
				continue
			var arah := Basis(Vector3.UP, PI / 2.0 * float(sisi))
			Rakit.kotak(st, t * Transform3D(arah, arah * Vector3(0, th / 2.0, s + 0.2)), Vector3(3.0, th, 0.6), Color("5f574d"))
		y += th
	var t_atas := Transform3D(hadap, Vector3(pusat.x, y, pusat.z))
	var bel := JelajahCandi.PROFIL_STUPA
	var naik := 0.0
	for c in JelajahCandi.CINCIN:
		var r: float = c[0]
		Rakit.putar(st, t_atas * Transform3D(Basis(), Vector3(0, naik, 0)), [Vector2(r + 1.4, 0), Vector2(r + 1.4, 1.0), Vector2(0, 1.0)], 24, Color("7b7368"))
		naik += 1.0
		for i in int(c[1]):
			var a := TAU * (float(i) + 0.5) / float(c[1])
			Rakit.putar(st, t_atas * Transform3D(Basis(), Vector3(cos(a) * r, naik, sin(a) * r)), bel, 8, Color("6f675d"), Color("8a8276"))
	var besar := []
	for v in bel:
		besar.append(v * 3.0)
	Rakit.putar(st, t_atas * Transform3D(Basis(), Vector3(0, naik, 0)), besar, 14, Color("6f675d"), Color("8a8276"))
	candi_mesh = Rakit.pasang(self, st, BahanAlam.tanah_warna())
	penanda["candi"] = t_atas.origin

func _candi_bentar(st: SurfaceTool, t: Transform3D) -> void:
	var tingkat := [
		[4.6, 4.0, 1.0, BATU], [4.2, 3.4, 4.5, BATA], [4.6, 3.8, 0.35, BATU], [3.6, 2.9, 1.4, BATA],
		[4.0, 3.2, 0.3, BATU], [3.0, 2.4, 1.2, BATA], [3.3, 2.7, 0.25, BATU], [2.3, 1.8, 1.0, BATA],
		[1.6, 1.3, 0.9, BATA], [1.0, 0.8, 0.8, BATA], [0.45, 0.4, 1.0, BATU],
	]
	var y := 0.0
	for k in tingkat:
		var w: float = k[0]
		var d: float = k[1]
		var h: float = k[2]
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(w / 2.0, y + h / 2.0, 0)), Vector3(w, h, d), k[3])
		y += h
	for z in [-1.0, 1.0]:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(2.2, 3.0, z * 1.72)), Vector3(1.2, 2.2, 0.1), Color("7a3520"))

func _buat_gerbang_start() -> void:
	var k := trek.kanan(0)
	var maju := trek.teruskan(0)
	maju = Vector3(maju.x, 0, maju.z).normalized()
	var pusat := trek.titik[0] + maju * 1.0
	var st := Rakit.baru()
	var tepi := TrackBuilder.LEBAR / 2.0 + 1.3
	for sisi: float in [-1.0, 1.0]:
		var x := k * sisi
		var b := Basis(x, Vector3.UP, x.cross(Vector3.UP))
		_candi_bentar(st, Transform3D(b, pusat + x * tepi + Vector3.DOWN * 0.6))
	var b0 := Basis(k, Vector3.UP, k.cross(Vector3.UP))
	Rakit.kotak(st, Transform3D(b0, pusat + Vector3.UP * 9.6), Vector3(tepi * 2.0, 1.5, 0.08), Color("f5f5f0"))
	Rakit.kotak(st, Transform3D(b0, pusat + Vector3.UP * 10.4), Vector3(tepi * 2.0, 0.12, 0.1), Color("c81e1e"))
	Rakit.kotak(st, Transform3D(b0, pusat + Vector3.UP * 8.8), Vector3(tepi * 2.0, 0.12, 0.1), Color("c81e1e"))
	Rakit.pasang(self, st, Rakit.bahan_warna(0.9, true))
	_papan_nama("NUSANTARA GREENWAY", Transform3D(b0, pusat + Vector3.UP * 9.6), 96)
	penanda["gerbang"] = pusat

func _mesh_penjor() -> ArrayMesh:
	var st := Rakit.baru()
	var jalur := [Vector3(0, 0, 0), Vector3(0, 4.0, 0), Vector3(0, 7.0, 0), Vector3(-0.5, 8.8, 0), Vector3(-1.4, 10.0, 0), Vector3(-2.6, 10.5, 0), Vector3(-3.6, 10.3, 0), Vector3(-4.3, 9.6, 0)]
	var jari := [0.13, 0.12, 0.1, 0.085, 0.07, 0.055, 0.04, 0.03]
	Rakit.tabung(st, jalur, jari, 6, Color("c9a65a"), Color("d8c070"))
	var janur := Color("dccf6a")
	for i in range(2, jalur.size()):
		var p: Vector3 = jalur[i]
		for m in 3:
			var off := Vector3(float(m - 1) * 0.14, 0, 0)
			Rakit.kotak(st, Transform3D(Basis(Vector3.FORWARD, float(m - 1) * 0.2), p + off + Vector3.DOWN * 0.45), Vector3(0.07, 0.8, 0.02), janur)
	for i in 6:
		var y := 2.0 + float(i) * 0.8
		Rakit.putar(st, Transform3D(Basis(), Vector3(0, y, 0)), [Vector2(0.13, 0.25), Vector2(0.32, 0.0), Vector2(0.13, -0.05)], 6, janur)
	var ujung: Vector3 = jalur[jalur.size() - 1]
	Rakit.putar(st, Transform3D(Basis(), ujung + Vector3.DOWN * 0.9), [Vector2(0, 0), Vector2(0.35, 0.3), Vector2(0.28, 0.8), Vector2(0, 1.0)], 8, Color("e6d27a"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0.4, 0.7, 0)), Vector3(0.1, 1.4, 0.1), Color("8b6a3a"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0.4, 1.6, 0)), Vector3(0.55, 0.5, 0.5), Color("9a6a3a"))
	Rakit.limas(st, Transform3D(Basis(), Vector3(0.4, 1.85, 0)), Vector2(0.4, 0.4), Vector2(0.0, 0.0), 0.45, Color("4a3b32"))
	var mesh := st.commit()
	mesh.surface_set_material(0, Rakit.bahan_warna(0.85, true))
	return mesh

func _buat_penjor() -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = _mesh_penjor()
	var daftar: Array[Transform3D] = []
	for n: int in [-24, -18, -12, -6, 6, 12, 18, 24]:
		var i := (n + trek.jumlah) % trek.jumlah
		for sisi: float in [-1.0, 1.0]:
			var x := trek.kanan(i) * sisi
			var b := Basis(x, Vector3.UP, x.cross(Vector3.UP))
			daftar.append(Transform3D(b, trek.titik[i] + x * (TrackBuilder.LEBAR / 2.0 + 1.6) + Vector3.DOWN * 0.3))
	mm.instance_count = daftar.size()
	for i in daftar.size():
		mm.set_instance_transform(i, daftar[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	add_child(mmi)
	penanda["penjor"] = daftar.size()

func _buat_bendera() -> void:
	var tiang := Rakit.baru()
	Rakit.tabung(tiang, [Vector3.ZERO, Vector3(0, 6.2, 0)], [0.07, 0.05], 6, Color("e8e8e4"))
	Rakit.putar(tiang, Transform3D(Basis(), Vector3(0, 6.2, 0)), [Vector2(0, 0), Vector2(0.12, 0.1), Vector2(0, 0.24)], 8, Color("d4a72c"))
	var mm_tiang := MultiMesh.new()
	mm_tiang.transform_format = MultiMesh.TRANSFORM_3D
	mm_tiang.mesh = tiang.commit()
	mm_tiang.mesh.surface_set_material(0, Rakit.bahan_warna(0.5))
	var kain := QuadMesh.new()
	kain.size = Vector2(1.8, 1.2)
	kain.subdivide_width = 10
	kain.subdivide_depth = 3
	kain.material = BahanAlam.bendera()
	var mm_kain := MultiMesh.new()
	mm_kain.transform_format = MultiMesh.TRANSFORM_3D
	mm_kain.mesh = kain
	var logo := QuadMesh.new()
	logo.size = Vector2(1.8, 1.2)
	logo.subdivide_width = 10
	logo.subdivide_depth = 3
	logo.material = BahanAlam.bendera_logo(load("res://assets/bendera/bendera_rutusdev.png"))
	var mm_logo := MultiMesh.new()
	mm_logo.transform_format = MultiMesh.TRANSFORM_3D
	mm_logo.mesh = logo
	var tiang_t: Array[Transform3D] = []
	var kain_t: Array[Transform3D] = []
	var logo_t: Array[Transform3D] = []
	var i := 20
	var n := 0
	while i < trek.jumlah - 20:
		if trek.di_jembatan(i, 3):
			i += 36
			n += 1
			continue
		var sisi := 1.0 if n % 2 == 0 else -1.0
		var x := trek.kanan(i) * sisi
		var maju := trek.teruskan(i)
		maju = Vector3(maju.x, 0, maju.z).normalized()
		var dasar := trek.titik[i] + x * (TrackBuilder.LEBAR / 2.0 + 1.3) + Vector3.DOWN * 0.4
		tiang_t.append(Transform3D(Basis(), dasar))
		var b := Basis(-maju, Vector3.UP, -maju.cross(Vector3.UP))
		kain_t.append(Transform3D(b, dasar + Vector3.UP * 5.5 + b.x * 0.93))
		var dasar2 := dasar + maju * 2.8
		tiang_t.append(Transform3D(Basis().scaled(Vector3(1.0, 0.9, 1.0)), dasar2))
		logo_t.append(Transform3D(b, dasar2 + Vector3.UP * 4.9 + b.x * 0.93))
		i += 36
		n += 1
	mm_tiang.instance_count = tiang_t.size()
	mm_kain.instance_count = kain_t.size()
	mm_logo.instance_count = logo_t.size()
	for k in tiang_t.size():
		mm_tiang.set_instance_transform(k, tiang_t[k])
	for k in kain_t.size():
		mm_kain.set_instance_transform(k, kain_t[k])
		mm_logo.set_instance_transform(k, logo_t[k])
	for mm in [mm_tiang, mm_kain, mm_logo]:
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		add_child(mmi)
	penanda["bendera"] = kain_t.size()
	penanda["bendera_rutusdev"] = logo_t.size()

func _buat_tiang_listrik() -> void:
	var st := Rakit.baru()
	Rakit.tabung(st, [Vector3.ZERO, Vector3(0, 9.0, 0)], [0.2, 0.15], 7, Color("8a8580"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 8.4, 0)), Vector3(2.2, 0.14, 0.14), Color("57534e"))
	for x in [-0.9, 0.0, 0.9]:
		Rakit.putar(st, Transform3D(Basis(), Vector3(x, 8.47, 0)), [Vector2(0.06, 0), Vector2(0.1, 0.1), Vector2(0.06, 0.2), Vector2(0.0, 0.25)], 6, Color("5a8a6a"))
	var tiang := MultiMesh.new()
	tiang.transform_format = MultiMesh.TRANSFORM_3D
	tiang.mesh = st.commit()
	tiang.mesh.surface_set_material(0, Rakit.bahan_warna(0.8))
	var posisi: Array[Transform3D] = []
	var i := 14
	while i < trek.jumlah:
		if trek.di_jembatan(i, 3):
			i += 28
			continue
		var x := trek.kanan(i)
		var p := trek.titik[i] + x * (TrackBuilder.LEBAR / 2.0 + 3.0) + Vector3.DOWN * 1.5
		var maju := trek.teruskan(i)
		posisi.append(Transform3D(Basis(Vector3.UP, atan2(maju.x, maju.z)), p))
		i += 28
	tiang.instance_count = posisi.size()
	for n in posisi.size():
		tiang.set_instance_transform(n, posisi[n])
	var mm := MultiMeshInstance3D.new()
	mm.multimesh = tiang
	add_child(mm)
