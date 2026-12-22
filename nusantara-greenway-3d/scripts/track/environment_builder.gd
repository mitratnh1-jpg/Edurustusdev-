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

var trek: TrackBuilder
var dasar_y := 0.0
var bukit_candi := PackedVector3Array()
var candi_muka := PackedVector3Array()
var pusat_desa := Vector3.ZERO
var vegetasi: Vegetasi
var kampung: KampungNusantara
var gunung_terjun := {}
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
	vegetasi.bangun(trek, zona, kampung)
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
		var n0 := -Vector3(cos(u0), -0.25, sin(u0)).normalized()
		var n1 := -Vector3(cos(u1), -0.25, sin(u1)).normalized()
		var naik := Vector2(0.62, 0.78) * (y1 - y0)
		Rakit.segi3_halus(st, [[a, warna], [c, warna], [d, BIBIR_TERAS]], [n0, n1, n1], [Vector2.ZERO, Vector2.ZERO, naik])
		Rakit.segi3_halus(st, [[a, warna], [d, BIBIR_TERAS], [b, BIBIR_TERAS]], [n0, n1, n0], [Vector2.ZERO, naik, naik])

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
	mi.mesh = Rakit.selesai(st)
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
	Rakit.pasang(self, bangunan, BahanAlam.kayu(0.9, true))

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
const GUNUNG_TERJUN := 3
const BIBIR_TERAS := Color("5c8a2c")

static func tinggi_dasar_lembah(tinggi: float, t: float) -> float:
	var h := tinggi * (0.45 * (1.0 - pow(t, 1.2)) + 0.55 * pow(cos(t * PI / 2.0), 2.0))
	return h * (1.0 - 0.65 * smoothstep(0.2, 0.5, t))

func _gunung(st: SurfaceTool, pusat: Vector3, jari: float, tinggi: float, kawah: bool, benih: float, gundul: float, lembah := -100.0, polos := false) -> void:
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
			var w := Color("35591f").lerp(Color("4a7a30"), clampf(fraksi * 1.4 + n, 0.0, 1.0))
			if polos:
				w = Color.WHITE.darkened(0.12 * clampf(0.5 - n * 2.0, 0.0, 1.0))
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
		if i == GUNUNG_TERJUN:
			gunung_terjun = {"pusat": p, "jari": jari, "tinggi": tinggi, "arah": -Vector3(cos(a), 0, sin(a))}
		_gunung(st, p, jari, tinggi, false, benih, 2.0, a + PI if i == GUNUNG_TERJUN else -100.0)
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
	if gunung_terjun.is_empty():
		return
	var arah: Vector3 = gunung_terjun["arah"]
	var jalur := []
	var lebar := []
	for j in range(2, 11):
		var t := float(j) / 12.0
		var dalam := smoothstep(0.18, 0.5, t)
		jalur.append(gunung_terjun["pusat"] + arah * float(gunung_terjun["jari"]) * t + Vector3.UP * (tinggi_dasar_lembah(gunung_terjun["tinggi"], t) + lerpf(0.7, 6.0, dalam)))
		lebar.append(lerpf(1.4, 6.0, dalam))
	var mi := MeshInstance3D.new()
	mi.mesh = Rakit.pita_air(jalur, lebar, arah.cross(Vector3.UP).normalized())
	mi.material_override = BahanAlam.air_terjun()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "AirTerjunTeras"
	add_child(mi)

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
	pusat_desa = trek.titik[pusat_idx] + trek.kanan(pusat_idx) * 38.0
	kampung = KampungNusantara.new()
	add_child(kampung)
	kampung.bangun(trek, pusat_idx, _candi_bentar)
	penanda["desa"] = kampung.pusat["joglo"]

func _buat_candi() -> void:
	var pusat := JelajahCandi.pusat()
	var depan := JelajahCandi.sisi_depan(trek)
	var st := Rakit.baru()
	var st_bukit := Rakit.baru()
	var st_badan := Rakit.baru()
	_gunung(st_bukit, Vector3(pusat.x, dasar_y - 1.0, pusat.z), 90.0, 9.0, false, 1.2, 2.0, -100.0, true)
	var bukit := Rakit.pasang(self, st_bukit, BahanAlam.rumput())
	bukit.name = "BukitCandi"
	bukit_candi = bukit.mesh.get_faces()
	var y := dasar_y + JelajahCandi.TINGGI_BATUR
	var hadap := JelajahCandi.hadap()
	var t_batur := Transform3D(hadap, Vector3(pusat.x, dasar_y - 1.0, pusat.z))
	var tinggi_batur := y - (dasar_y - 1.0)
	var jb := JelajahCandi.JARI_BATUR
	Rakit.kotak(st, t_batur * Transform3D(Basis(), Vector3(0, tinggi_batur / 2.0 - 0.05, 0)), Vector3(jb * 2.0, tinggi_batur - 0.1, jb * 2.0), Color(Color("7d7468"), 0.5))
	Rakit.kotak(st, t_batur * Transform3D(Basis(), Vector3(0, tinggi_batur - 0.2, 0)), Vector3(jb * 2.0 + 1.0, 0.4, jb * 2.0 + 1.0), Color("9c9385"))
	for sisi in 4:
		if sisi == depan:
			continue
		var arah := Basis(Vector3.UP, PI / 2.0 * float(sisi))
		for k in 6:
			var h := tinggi_batur * float(6 - k) / 6.0 - 0.03
			Rakit.kotak(st, t_batur * Transform3D(arah, arah * Vector3(0, h / 2.0, jb + 0.9 * float(k) + 0.45)), Vector3(7.0, h, 0.9), Color("8a8175"))
	var batu := [Color(Color("8a8175"), 0.5), Color(Color("7d7468"), 0.5)]
	for k in JelajahCandi.JUMLAH_TERAS:
		var s := JelajahCandi.setengah_teras(k)
		var th := JelajahCandi.TINGGI_TERAS
		var t := Transform3D(hadap, Vector3(pusat.x, y, pusat.z))
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, th / 2.0, 0)), Vector3(s * 2.0, th, s * 2.0), batu[k % 2])
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, th - 0.15, 0)), Vector3(s * 2.0 + 0.6, 0.35, s * 2.0 + 0.6), Color("9c9385"))
		for sisi in 4:
			if sisi == depan:
				continue
			var arah := Basis(Vector3.UP, PI / 2.0 * float(sisi))
			Rakit.kotak(st, t * Transform3D(arah, arah * Vector3(0, th / 2.0, s + 0.2)), Vector3(3.0, th, 0.6), Color("6b6358"))
		y += th
	var t_atas := Transform3D(hadap, Vector3(pusat.x, y, pusat.z))
	var bel := JelajahCandi.PROFIL_STUPA
	var naik := 0.0
	for c in JelajahCandi.CINCIN:
		var r: float = c[0]
		Rakit.putar(st, t_atas * Transform3D(Basis(), Vector3(0, naik, 0)), [Vector2(r + 1.4, 0), Vector2(r + 1.4, 1.0), Vector2(0, 1.0)], 24, Color("8a8175"))
		naik += 1.0
		for i in int(c[1]):
			var a := TAU * (float(i) + 0.5) / float(c[1])
			Rakit.putar(st_badan, t_atas * Transform3D(Basis(), Vector3(cos(a) * r, naik, sin(a) * r)), bel, 8, Color("7d7468"))
	var besar := []
	for v in bel:
		besar.append(v * 3.0)
	Rakit.putar(st_badan, t_atas * Transform3D(Basis(), Vector3(0, naik, 0)), besar, 14, Color("7d7468"))
	var badan := Rakit.pasang(self, st, BahanAlam.batu(0.94))
	badan.name = "BadanCandi"
	candi_muka = badan.mesh.get_faces()
	candi_muka.append_array(Rakit.selesai(st_badan).get_faces())
	var hiasan := HiasanCandi.new()
	hiasan.name = "HiasanCandi"
	add_child(hiasan)
	candi_muka.append_array(hiasan.bangun(Vector3(pusat.x, dasar_y + JelajahCandi.TINGGI_BATUR, pusat.z), depan))
	candi_muka.append_array(bukit_candi)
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
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(w / 2.0, y + h / 2.0, 0)), Vector3(w, h, d), Color(k[3], 0.3) if k[3] == BATA else k[3])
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
	Rakit.pasang(self, st, BahanAlam.batu(0.9, true))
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
	var mesh := Rakit.selesai(st)
	mesh.surface_set_material(0, BahanAlam.kayu(0.85, true))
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
	mm_tiang.mesh = Rakit.selesai(tiang)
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
		var sisi := 1.0 if n % 2 == 0 and not kampung.di_tepi(i) else -1.0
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
	tiang.mesh = Rakit.selesai(st)
	tiang.mesh.surface_set_material(0, BahanAlam.kayu(0.8))
	var posisi: Array[Transform3D] = []
	var i := 14
	while i < trek.jumlah:
		if trek.di_jembatan(i, 3):
			i += 28
			continue
		var x := trek.kanan(i) * (-1.0 if kampung.di_tepi(i) else 1.0)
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
