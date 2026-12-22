class_name Perahu
extends Node3D

signal menabrak(kuat: float)
signal rusak(jumlah: float)
signal mulai_tenggelam
signal karam
signal tersangkut

const PANJANG := 5.2
const LEBAR := 1.3
const DORONG := 9.0
const DORONG_MUNDUR := 0.45
const KALI_TURBO := 1.9
const HAMBAT := 0.25
const HAMBAT_KUADRAT := 0.05
const CENGKRAM_PELAN := 3.2
const CENGKRAM_CEPAT := 1.35
const PUTAR := 1.45
const ARUS := 0.9
const JARI_TABRAK := 2.2
const JARI_ANTAR := 1.55
const LEBAR_MIN_ALUR := 9.0
const PEGAS := 45.0
const REDAM := 8.0
const LAMBUNG_PENUH := 100.0
const OLENG_TERBALIK := 0.62
const LAMA_TENGGELAM := 2.4

const BATAS_MACET := 3.5
var sungai: Jembatan
var air_y := 0.0
var idx_min := 0
var idx_maks := 0
var idx_kini := 0
var dikemudi := false
var kunci := false
var mesin_aktif := true
var bot := false
var warna_lambung := Color("1d6fa5")
var warna_garis := Color("e0a526")
var masuk := Vector2.ZERO
var yaw_kamera := 0.0
var yaw := 0.0
var laju_yaw := 0.0
var kecepatan := Vector3.ZERO
var gas := 0.0
var kemudi := 0.0
var rpm := 0.0
var waktu_turbo := 0.0
var lambung := LAMBUNG_PENUH
var kebal := 0.0
var tenggelam := false
var waktu_macet := 0.0
var waktu_tenggelam := 0.0
var waktu_miring := 0.0
var tambat := Vector3.ZERO
var tambat_yaw := 0.0
var rintang: Array[Dictionary] = []
var naik := 0.0
var naik_v := 0.0
var angguk := 0.0
var angguk_v := 0.0
var oleng := 0.0
var oleng_v := 0.0
var waktu := 0.0
var t_lalu := Transform3D.IDENTITY
var t_kini := Transform3D.IDENTITY
var badan: Node3D
var kursi: Node3D
var mesin: Node3D
var baling: Node3D
var bendera: Node3D
var jejak: CPUParticles3D
var semprot: Array[CPUParticles3D] = []
var ekor: CPUParticles3D
var asap: CPUParticles3D
var gelembung: CPUParticles3D
var cipratan: CPUParticles3D
var riak: AudioStreamPlayer3D
var suara_mesin: AudioStreamPlayer3D
var jeda_tabrak := 0.0
var laut := false
var ombak := 0.0
var batas_laut: Callable

static func gelombang(x: float, z: float, t: float) -> float:
	return 0.05 * sin(0.55 * x + 1.2 * t) + 0.04 * sin(0.8 * z - 0.9 * t + 1.3) + 0.025 * sin(1.7 * (x + z) + 2.1 * t)

static func tekstur_buih() -> GradientTexture2D:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.add_point(0.45, Color(1, 1, 1, 0.55))
	g.set_color(g.get_point_count() - 1, Color(1, 1, 1, 0))
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	t.width = 64
	t.height = 64
	return t

static func laju_maks(turbo := false) -> float:
	var d := DORONG * (KALI_TURBO if turbo else 1.0)
	return (-HAMBAT + sqrt(HAMBAT * HAMBAT + 4.0 * HAMBAT_KUADRAT * d)) / (2.0 * HAMBAT_KUADRAT)

func siapkan(j: Jembatan, y_air: float, posisi_tambat: Vector3, arah_tambat: float) -> void:
	sungai = j
	air_y = y_air
	tambat = posisi_tambat
	tambat_yaw = arah_tambat
	var pusat: Vector3 = j.penanda.get("pusat", Vector3.ZERO)
	var n := j.jalur_sungai.size()
	var idx_lengkung := 0
	var jarak := INF
	for i in n:
		var q := j.jalur_sungai[i]
		var d := Vector2(q.x - pusat.x, q.z - pusat.z).length()
		if d < jarak:
			jarak = d
			idx_lengkung = i
	idx_min = idx_lengkung + 4
	idx_maks = idx_min
	for i in range(idx_min, n - 1):
		if j.lebar_sungai[i] >= LEBAR_MIN_ALUR:
			idx_maks = i
	tempatkan(posisi_tambat, arah_tambat)

func atur_alur(dari: int, sampai: int) -> void:
	idx_min = dari
	idx_maks = sampai

func tambah_rintangan(a: Vector3, b: Vector3, setengah_lebar: float, keras := 1.0) -> void:
	rintang.append({"a": a, "b": b, "w": setengah_lebar, "keras": keras})

func tempatkan(pos: Vector3, arah: float) -> void:
	yaw = arah
	kecepatan = Vector3.ZERO
	laju_yaw = 0.0
	gas = 0.0
	naik = 0.0
	naik_v = 0.0
	angguk = 0.0
	angguk_v = 0.0
	oleng = 0.0
	oleng_v = 0.0
	waktu_miring = 0.0
	global_position = Vector3(pos.x, air_y, pos.z)
	if sungai != null:
		idx_kini = _cari_idx(global_position, 0, sungai.jalur_sungai.size() - 1)
	_terapkan_transform()
	t_lalu = t_kini
	if badan != null:
		badan.global_transform = t_kini

func lepas_macet() -> void:
	if laut or sungai == null:
		return
	var bs := bingkai_sungai(global_position)
	var c: Vector2 = bs["pusat"]
	tempatkan(Vector3(c.x, air_y, c.y), yaw)
	kecepatan = Vector3.ZERO
	kebal = 1.5

func pulihkan(pos: Vector3, arah: float) -> void:
	tenggelam = false
	waktu_tenggelam = 0.0
	lambung = LAMBUNG_PENUH
	kebal = 2.0
	waktu_turbo = 0.0
	if gelembung != null:
		gelembung.emitting = false
	tempatkan(pos, arah)

func _ready() -> void:
	process_priority = -10
	badan = Node3D.new()
	badan.top_level = true
	add_child(badan)
	_bangun_model()
	kursi = Node3D.new()
	kursi.position = Vector3(0, -0.05, -PANJANG / 2.0 + 1.25)
	badan.add_child(kursi)
	_bangun_mesin()
	_bangun_efek()

func _bangun_model() -> void:
	var st := Rakit.baru()
	var stasiun := 16
	var kiri: Array[Vector3] = []
	var kanan: Array[Vector3] = []
	var lunas: Array[Vector3] = []
	for i in stasiun + 1:
		var f := float(i) / float(stasiun)
		var z := lerpf(-PANJANG / 2.0, PANJANG / 2.0, f)
		var u := absf(f * 2.0 - 1.0)
		var buritan := 1.0 if f < 0.5 else 0.0
		var w := LEBAR / 2.0 * (1.0 - pow(u, 2.2 + buritan * 0.8))
		var tinggi := 0.32 + pow(u, 3.2) * (0.62 if f > 0.5 else 0.42)
		var dasar := -0.3 + pow(u, 1.8) * 0.22
		kiri.append(Vector3(-w, tinggi, z))
		kanan.append(Vector3(w, tinggi, z))
		lunas.append(Vector3(0, dasar, z))
	var putih := Color("f4f1e6")
	var merah := Color("c0392b")
	for i in stasiun:
		var j := i + 1
		for s: Array[Vector3] in [kiri, kanan]:
			var a: Vector3 = s[i]
			var b: Vector3 = s[j]
			var sx := signf(a.x + b.x)
			if sx == 0.0:
				sx = 1.0 if s == kanan else -1.0
			var ga := a.lerp(lunas[i], 0.16)
			var gb := b.lerp(lunas[j], 0.16)
			var pa := a.lerp(lunas[i], 0.36)
			var pb := b.lerp(lunas[j], 0.36)
			var arah := Vector3(sx, 0.25, 0).normalized()
			Rakit.segi4(st, a, b, gb, ga, arah, warna_garis)
			Rakit.segi4(st, ga, gb, pb, pa, arah, putih)
			Rakit.segi4(st, pa, pb, lunas[j], lunas[i], Vector3(sx, -0.6, 0).normalized(), warna_lambung)
			var dalam := Vector3(-sx, 0.4, 0).normalized()
			Rakit.segi4(st, a + Vector3(-sx * 0.04, 0, 0), b + Vector3(-sx * 0.04, 0, 0), Vector3(b.x * 0.8, -0.06, b.z), Vector3(a.x * 0.8, -0.06, a.z), dalam, Color("7a5634"))
	for i in stasiun:
		var a := Vector3(0, -0.06, lerpf(-PANJANG / 2.0, PANJANG / 2.0, float(i) / float(stasiun)))
		var b := Vector3(0, -0.06, lerpf(-PANJANG / 2.0, PANJANG / 2.0, float(i + 1) / float(stasiun)))
		var w := absf(kanan[i].x) * 0.8
		var w2 := absf(kanan[i + 1].x) * 0.8
		Rakit.segi4(st, a + Vector3(-w, 0, 0), a + Vector3(w, 0, 0), b + Vector3(w2, 0, 0), b + Vector3(-w2, 0, 0), Vector3.UP, Color("9b7046") if i % 2 == 0 else Color("8a623c"))
	for z: float in [-PANJANG / 2.0 + 1.25, 0.2, 1.35]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.14, z)), Vector3(LEBAR * 0.8, 0.07, 0.32), Color("6b4a2b"))
	var haluan := Vector3(0, kanan[stasiun].y, PANJANG / 2.0)
	Rakit.tabung(st, [haluan + Vector3(0, -0.05, -0.15), haluan + Vector3(0, 0.25, 0.12), haluan + Vector3(0, 0.62, 0.18)], [0.08, 0.07, 0.04], 5, merah, Color("e0a526"))
	var belakang := Vector3(0, kanan[0].y, -PANJANG / 2.0)
	Rakit.tabung(st, [belakang + Vector3(0, -0.05, 0.12), belakang + Vector3(0, 0.22, -0.08), belakang + Vector3(0, 0.45, -0.1)], [0.08, 0.07, 0.04], 5, merah, Color("e0a526"))
	for s: float in [-1.0, 1.0]:
		var p := Vector3(s * 0.33, 0.42, PANJANG / 2.0 - 0.75)
		var luar := Vector3(s, 0.1, 0.15).normalized()
		var b := Basis(luar.cross(Vector3.UP).normalized(), Vector3.UP, luar)
		if b.determinant() < 0.0:
			b.x = -b.x
		Rakit.kotak(st, Transform3D(b, p + luar * 0.02), Vector3(0.3, 0.17, 0.02), Color.WHITE)
		Rakit.kotak(st, Transform3D(b, p + luar * 0.035), Vector3(0.12, 0.13, 0.02), Color("111111"))
	var bambu := Color("c9b26a")
	for s: float in [-1.0, 1.0]:
		var x := s * 1.95
		Rakit.tabung(st, [Vector3(x, 0.16, -1.85), Vector3(x, 0.03, -1.4), Vector3(x, 0.03, 1.4), Vector3(x, 0.18, 1.9)], [0.07, 0.08, 0.08, 0.06], 6, bambu)
		for z: float in [-0.95, 0.95]:
			Rakit.tabung(st, [Vector3(0, 0.42, z), Vector3(x * 0.55, 0.36, z), Vector3(x, 0.12, z)], [0.045, 0.045, 0.04], 5, Color("a38a4c"))
	var mi := Rakit.pasang(badan, st, Rakit.bahan_warna(0.72, true))
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	bendera = Node3D.new()
	bendera.position = haluan + Vector3(0, 0.6, 0.18)
	badan.add_child(bendera)
	var sb := Rakit.baru()
	Rakit.balok(sb, Vector3.ZERO, Vector3(0, 0.55, 0), 0.025, 0.025, Color("dddddd"))
	Rakit.kotak(sb, Transform3D(Basis(), Vector3(0, 0.5, -0.16)), Vector3(0.012, 0.1, 0.3), Color("d21f1f"))
	Rakit.kotak(sb, Transform3D(Basis(), Vector3(0, 0.4, -0.16)), Vector3(0.012, 0.1, 0.3), Color.WHITE)
	Rakit.pasang(bendera, sb, Rakit.bahan_warna(0.8, true))

func _bangun_mesin() -> void:
	mesin = Node3D.new()
	mesin.position = Vector3(0, 0.5, -PANJANG / 2.0 + 0.25)
	badan.add_child(mesin)
	var st := Rakit.baru()
	var abu := Color("3b3f45")
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.12, 0)), Vector3(0.36, 0.3, 0.42), abu)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.34, 0.04)), Vector3(0.3, 0.16, 0.3), Color("b91c1c"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0.21, 0.1, 0.05)), Vector3(0.08, 0.2, 0.2), Color("71717a"))
	Rakit.balok(st, Vector3(-0.12, 0.25, -0.15), Vector3(-0.12, 0.42, -0.28), 0.05, 0.05, Color("27272a"))
	Rakit.balok(st, Vector3(0, 0.0, -0.1), Vector3(0, -0.75, -1.9), 0.055, 0.055, Color("9ca3af"))
	Rakit.balok(st, Vector3(0, 0.12, 0.2), Vector3(-0.22, 0.14, 1.0), 0.045, 0.045, Color("6b7280"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(-0.22, 0.14, 1.04)), Vector3(0.07, 0.07, 0.16), Color("111827"))
	Rakit.pasang(mesin, st, Rakit.bahan_warna(0.5))
	baling = Node3D.new()
	baling.position = Vector3(0, -0.77, -1.94)
	mesin.add_child(baling)
	var sp := Rakit.baru()
	for k in 3:
		var b := Basis(Vector3(0, 0, 1), TAU * float(k) / 3.0)
		Rakit.kotak(sp, Transform3D(b, b * Vector3(0, 0.1, 0)), Vector3(0.06, 0.2, 0.02), Color("d4d4d8"))
	Rakit.pasang(baling, sp, Rakit.bahan_warna(0.3, true))

func _partikel_air(jumlah: int, umur: float) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.amount = jumlah
	p.lifetime = umur
	p.local_coords = false
	p.emitting = false
	var bola := SphereMesh.new()
	bola.radius = 0.5
	bola.height = 1.0
	bola.radial_segments = 6
	bola.rings = 3
	var bahan := StandardMaterial3D.new()
	bahan.albedo_color = Color(0.86, 0.95, 1.0, 0.8)
	bahan.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bahan.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bahan.vertex_color_use_as_albedo = true
	bola.material = bahan
	p.mesh = bola
	var pudar := Gradient.new()
	pudar.set_color(0, Color(1, 1, 1, 0.9))
	pudar.set_color(1, Color(1, 1, 1, 0.0))
	p.color_ramp = pudar
	return p

func _bangun_efek() -> void:
	jejak = CPUParticles3D.new()
	jejak.amount = 110
	jejak.lifetime = 2.4
	jejak.local_coords = false
	jejak.emitting = false
	var datar := PlaneMesh.new()
	datar.size = Vector2(1.0, 1.0)
	var bahan := StandardMaterial3D.new()
	bahan.albedo_color = Color(1, 1, 1, 0.42)
	bahan.albedo_texture = tekstur_buih()
	bahan.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bahan.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bahan.vertex_color_use_as_albedo = true
	bahan.cull_mode = BaseMaterial3D.CULL_DISABLED
	datar.material = bahan
	jejak.mesh = datar
	jejak.direction = Vector3(0, 0, -1)
	jejak.spread = 25.0
	jejak.gravity = Vector3.ZERO
	jejak.initial_velocity_min = 0.4
	jejak.initial_velocity_max = 1.2
	jejak.damping_min = 0.5
	jejak.damping_max = 0.8
	jejak.angle_min = -180.0
	jejak.angle_max = 180.0
	var tumbuh := Curve.new()
	tumbuh.add_point(Vector2(0.0, 0.35))
	tumbuh.add_point(Vector2(1.0, 1.0))
	jejak.scale_amount_min = 0.7
	jejak.scale_amount_max = 1.1
	jejak.scale_amount_curve = tumbuh
	var pudar := Gradient.new()
	pudar.set_color(0, Color(1, 1, 1, 0.0))
	pudar.add_point(0.12, Color(1, 1, 1, 0.8))
	pudar.set_color(pudar.get_point_count() - 1, Color(1, 1, 1, 0.0))
	jejak.color_ramp = pudar
	add_child(jejak)
	for s: float in [-1.0, 1.0]:
		var p := _partikel_air(24, 0.7)
		p.direction = Vector3(s, 1.6, 0.4)
		p.spread = 18.0
		p.gravity = Vector3(0, -9.0, 0)
		p.initial_velocity_min = 2.0
		p.initial_velocity_max = 3.6
		p.scale_amount_min = 0.06
		p.scale_amount_max = 0.14
		add_child(p)
		semprot.append(p)
	ekor = _partikel_air(46, 0.8)
	ekor.direction = Vector3(0, 1.2, -1.0)
	ekor.spread = 14.0
	ekor.gravity = Vector3(0, -10.0, 0)
	ekor.initial_velocity_min = 3.0
	ekor.initial_velocity_max = 5.0
	ekor.scale_amount_min = 0.08
	ekor.scale_amount_max = 0.2
	add_child(ekor)
	asap = _partikel_air(18, 1.4)
	var bahan_asap := ((asap.mesh as SphereMesh).material as StandardMaterial3D).duplicate() as StandardMaterial3D
	bahan_asap.albedo_color = Color(0.55, 0.55, 0.58, 0.5)
	var bola_asap := (asap.mesh as SphereMesh).duplicate() as SphereMesh
	bola_asap.material = bahan_asap
	asap.mesh = bola_asap
	asap.direction = Vector3(0, 1, -0.3)
	asap.spread = 12.0
	asap.gravity = Vector3(0, 0.6, 0)
	asap.initial_velocity_min = 0.6
	asap.initial_velocity_max = 1.1
	asap.scale_amount_min = 0.12
	asap.scale_amount_max = 0.22
	var besar := Curve.new()
	besar.add_point(Vector2(0.0, 0.5))
	besar.add_point(Vector2(1.0, 1.0))
	asap.scale_amount_curve = besar
	add_child(asap)
	gelembung = _partikel_air(40, 1.2)
	gelembung.direction = Vector3.UP
	gelembung.spread = 60.0
	gelembung.gravity = Vector3(0, 1.5, 0)
	gelembung.initial_velocity_min = 0.6
	gelembung.initial_velocity_max = 1.6
	gelembung.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	gelembung.emission_sphere_radius = 1.4
	gelembung.scale_amount_min = 0.06
	gelembung.scale_amount_max = 0.16
	add_child(gelembung)
	cipratan = _partikel_air(40, 0.9)
	cipratan.one_shot = true
	cipratan.explosiveness = 0.95
	cipratan.direction = Vector3.UP
	cipratan.spread = 40.0
	cipratan.gravity = Vector3(0, -12, 0)
	cipratan.initial_velocity_min = 3.0
	cipratan.initial_velocity_max = 6.0
	cipratan.scale_amount_min = 0.08
	cipratan.scale_amount_max = 0.2
	add_child(cipratan)
	riak = _pemutar_ulang("res://assets/audio/riak.wav")
	riak.volume_db = -30.0
	riak.unit_size = 6.0
	badan.add_child(riak)
	suara_mesin = _pemutar_ulang("res://assets/audio/mesin_perahu.wav")
	suara_mesin.volume_db = -40.0
	suara_mesin.unit_size = 7.0
	suara_mesin.max_distance = 90.0
	badan.add_child(suara_mesin)

func _pemutar_ulang(berkas: String) -> AudioStreamPlayer3D:
	var p := AudioStreamPlayer3D.new()
	var s: AudioStream = load(berkas)
	if s is AudioStreamWAV:
		var w := (s as AudioStreamWAV).duplicate() as AudioStreamWAV
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_begin = 0
		w.loop_end = w.data.size() / 2
		s = w
	p.stream = s
	p.bus = "SFX"
	return p

func percik(kuat := 1.0, titik := Vector3.INF) -> void:
	cipratan.global_position = (global_position if titik == Vector3.INF else titik) + Vector3.UP * 0.2
	cipratan.amount = int(lerpf(18.0, 40.0, clampf(kuat, 0.0, 1.0)))
	cipratan.restart()
	cipratan.emitting = true

func dorong_masuk(berat: float) -> void:
	naik_v -= 0.9 * berat
	oleng_v += 0.8 * berat
	percik(0.6)

func beri_turbo(detik: float) -> void:
	if tenggelam:
		return
	waktu_turbo = maxf(waktu_turbo, detik)
	var fwd := maju()
	var v_f := kecepatan.dot(fwd)
	var dasar := laju_maks() * 0.8
	if v_f < dasar:
		kecepatan += fwd * (dasar - v_f) * 0.6
	angguk_v -= 0.6

func hantam(dorongan: Vector3, kerusakan: float, guling := 0.0) -> void:
	if tenggelam:
		return
	kecepatan += Vector3(dorongan.x, 0, dorongan.z)
	oleng_v += guling
	naik_v += 0.6
	_rusak(kerusakan)

func _rusak(n: float) -> void:
	if n <= 0.0 or tenggelam or kebal > 0.0:
		return
	lambung = maxf(lambung - n, 0.0)
	kebal = 0.35
	rusak.emit(n)
	if lambung <= 0.0:
		tenggelamkan()

func tenggelamkan() -> void:
	if tenggelam:
		return
	tenggelam = true
	waktu_tenggelam = 0.0
	waktu_turbo = 0.0
	gas = 0.0
	lambung = 0.0
	percik(1.0)
	gelembung.emitting = true
	mulai_tenggelam.emit()

func maju() -> Vector3:
	return Vector3(sin(yaw), 0, cos(yaw))

func laju_maju() -> float:
	return kecepatan.dot(maju())

func arah_ke(sasaran: Vector3, laju_mau := INF) -> Vector2:
	var d := sasaran - global_position
	d.y = 0.0
	if d.length() < 0.2:
		return Vector2.ZERO
	var beda := wrapf(atan2(d.x, d.z) - yaw, -PI, PI)
	var belok := clampf(-beda * 2.2 + laju_yaw * 0.45, -1.0, 1.0)
	var g := clampf(cos(beda) * 1.3, 0.25, 1.0)
	if laju_mau < INF:
		var r := clampf((laju_mau - laju_maju()) * 0.5, -0.6, 1.0)
		g = minf(g, r) if r >= 0.0 else r
	return Vector2(belok, -g)

func _cari_idx(p: Vector3, awal: int, akhir: int) -> int:
	var j := sungai.jalur_sungai
	var terbaik := awal
	var jarak := INF
	for i in range(maxi(awal, 0), mini(akhir, j.size() - 2) + 1):
		var d := Vector2(j[i].x - p.x, j[i].z - p.z).length_squared()
		if d < jarak:
			jarak = d
			terbaik = i
	return terbaik

func bingkai_sungai(p: Vector3) -> Dictionary:
	idx_kini = _cari_idx(p, idx_kini - 4, idx_kini + 4)
	var j := sungai.jalur_sungai
	var i := clampi(idx_kini, 0, j.size() - 2)
	var a := j[i]
	var b := j[i + 1]
	var ab := Vector2(b.x - a.x, b.z - a.z)
	var ap := Vector2(p.x - a.x, p.z - a.z)
	var f := ap.dot(ab) / maxf(ab.length_squared(), 0.0001)
	if f < 0.0 and i > 0:
		i -= 1
		a = j[i]
		b = j[i + 1]
		ab = Vector2(b.x - a.x, b.z - a.z)
		ap = Vector2(p.x - a.x, p.z - a.z)
		f = ap.dot(ab) / maxf(ab.length_squared(), 0.0001)
	f = clampf(f, 0.0, 1.0)
	var pusat := Vector2(a.x, a.z) + ab * f
	var hulu := ab.normalized()
	var kanan := Vector2(-hulu.y, hulu.x)
	var w := lerpf(sungai.lebar_sungai[i], sungai.lebar_sungai[i + 1], f)
	return {"i": i, "f": f, "pusat": pusat, "hulu": hulu, "kanan": kanan, "lintang": (Vector2(p.x, p.z) - pusat).dot(kanan), "lebar": w}

func _physics_process(dt: float) -> void:
	if sungai == null:
		return
	waktu += dt
	jeda_tabrak = maxf(jeda_tabrak - dt, 0.0)
	kebal = maxf(kebal - dt, 0.0)
	waktu_turbo = maxf(waktu_turbo - dt, 0.0)
	if tenggelam:
		_proses_tenggelam(dt)
		return
	var pos := global_position
	var arus := Vector3.ZERO
	if not laut:
		var bs := bingkai_sungai(pos)
		var hulu: Vector2 = bs["hulu"]
		arus = Vector3(-hulu.x, 0, -hulu.y) * ARUS
	var fwd := maju()
	var kanan := fwd.cross(Vector3.UP)
	var kendali := dikemudi and not kunci
	var gas_mau := 0.0
	var kemudi_mau := 0.0
	if kendali and masuk.length() > 0.08:
		gas_mau = clampf(-masuk.y, -1.0, 1.0)
		kemudi_mau = clampf(masuk.x, -1.0, 1.0)
	gas = move_toward(gas, gas_mau, dt * (2.6 if absf(gas_mau) > absf(gas) else 4.0))
	kemudi = lerpf(kemudi, kemudi_mau, 1.0 - exp(-7.0 * dt))
	var rpm_mau := (0.16 + 0.84 * absf(gas) + (0.18 if waktu_turbo > 0.0 else 0.0)) if mesin_aktif else 0.0
	rpm = lerpf(rpm, rpm_mau, 1.0 - exp(-3.2 * dt))
	var rel := kecepatan - arus
	var v_f := rel.dot(fwd)
	var v_l := rel.dot(kanan)
	if kendali:
		v_f += DORONG * gas * (1.0 if gas > 0.0 else DORONG_MUNDUR) * (KALI_TURBO if waktu_turbo > 0.0 else 1.0) * dt
	var hambat := HAMBAT + (0.65 if absf(gas) < 0.08 else 0.0)
	v_f -= (hambat * v_f + HAMBAT_KUADRAT * v_f * absf(v_f)) * dt
	var cengkram := lerpf(CENGKRAM_PELAN, CENGKRAM_CEPAT, clampf(absf(v_f) / 12.0, 0.0, 1.0))
	v_l *= exp(-cengkram * dt)
	if kendali:
		var efek := clampf(0.3 + absf(v_f) / 5.0, 0.3, 1.0) * (1.0 - 0.3 * clampf(absf(v_f) / 14.0, 0.0, 1.0))
		if v_f < -0.5:
			efek = -efek
		laju_yaw = lerpf(laju_yaw, -kemudi * PUTAR * efek, 1.0 - exp(-3.6 * dt))
	else:
		laju_yaw = lerpf(laju_yaw, 0.0, 1.0 - exp(-2.0 * dt))
	yaw += laju_yaw * dt
	if not dikemudi and tambat != Vector3.ZERO:
		var ke := tambat - pos
		ke.y = 0.0
		rel = fwd * v_f + kanan * v_l
		kecepatan = rel * exp(-1.5 * dt) + ke * 2.0 * dt
		yaw = lerp_angle(yaw, tambat_yaw, 1.0 - exp(-1.2 * dt))
	else:
		kecepatan = fwd * v_f + kanan * v_l + arus
	pos += kecepatan * dt
	pos = _jepit(pos)
	pos.y = air_y
	var gerak := Vector2(pos.x - global_position.x, pos.z - global_position.z).length() / maxf(dt, 0.0001)
	global_position = pos
	if kendali and absf(gas) > 0.5 and gerak < 0.6:
		waktu_macet += dt
		if waktu_macet > BATAS_MACET:
			waktu_macet = 0.0
			lepas_macet()
			tersangkut.emit()
	else:
		waktu_macet = maxf(waktu_macet - dt * 2.0, 0.0)
	_apung(dt, v_f)
	if absf(oleng) > OLENG_TERBALIK:
		waktu_miring += dt
		if waktu_miring > 0.3:
			tenggelamkan()
	else:
		waktu_miring = maxf(waktu_miring - dt, 0.0)
	t_lalu = t_kini
	_terapkan_transform()
	_efek(v_f)

func _proses_tenggelam(dt: float) -> void:
	waktu_tenggelam += dt
	var f := clampf(waktu_tenggelam / LAMA_TENGGELAM, 0.0, 1.0)
	kecepatan *= exp(-2.5 * dt)
	global_position += Vector3(kecepatan.x, 0, kecepatan.z) * dt
	rpm = lerpf(rpm, 0.0, 1.0 - exp(-4.0 * dt))
	naik = lerpf(0.0, -1.9, f * f)
	angguk = lerpf(angguk, 0.45, 1.0 - exp(-1.5 * dt))
	var arah_guling := signf(oleng) if absf(oleng) > 0.01 else 1.0
	oleng = lerpf(oleng, 0.9 * arah_guling, 1.0 - exp(-1.8 * dt))
	gelembung.global_position = global_position
	jejak.emitting = false
	ekor.emitting = false
	asap.emitting = false
	for s in semprot:
		s.emitting = false
	if suara_mesin.playing:
		suara_mesin.volume_db = lerpf(suara_mesin.volume_db, -60.0, 0.05)
	t_lalu = t_kini
	_terapkan_transform()
	if waktu_tenggelam >= LAMA_TENGGELAM and waktu_tenggelam - dt < LAMA_TENGGELAM:
		karam.emit()

func _jepit(pos: Vector3) -> Vector3:
	if laut:
		return _jepit_laut(pos)
	var bs := bingkai_sungai(pos)
	var i: int = bs["i"]
	var w: float = bs["lebar"]
	var batas := maxf(w / 2.0 - JARI_TABRAK, 0.5)
	var lintang: float = bs["lintang"]
	var kanan: Vector2 = bs["kanan"]
	var hulu: Vector2 = bs["hulu"]
	var kuat := 0.0
	var rusak_n := 0.0
	if absf(lintang) > batas:
		var n := Vector3(kanan.x, 0, kanan.y) * signf(lintang)
		var keluar := maxf(kecepatan.dot(n), 0.0)
		pos -= n * (absf(lintang) - batas)
		kecepatan -= n * keluar * 1.35
		kecepatan *= 0.97
		kuat = maxf(kuat, keluar)
		rusak_n = maxf(rusak_n, (keluar - 3.0) * 2.0)
	if i < idx_min or (i == idx_min and float(bs["f"]) < 0.0):
		var n := Vector3(-hulu.x, 0, -hulu.y)
		var a := sungai.jalur_sungai[idx_min]
		var lewat := Vector2(pos.x - a.x, pos.z - a.z).dot(Vector2(n.x, n.z))
		if lewat > 0.0:
			var keluar := maxf(kecepatan.dot(n), 0.0)
			pos -= n * lewat
			kecepatan -= n * keluar * 1.35
			kuat = maxf(kuat, keluar)
	if i >= idx_maks:
		var n := Vector3(hulu.x, 0, hulu.y)
		var a := sungai.jalur_sungai[idx_maks]
		var lewat := Vector2(pos.x - a.x, pos.z - a.z).dot(Vector2(n.x, n.z))
		if lewat > 0.0:
			var keluar := maxf(kecepatan.dot(n), 0.0)
			pos -= n * lewat
			kecepatan -= n * keluar * 1.35
			kuat = maxf(kuat, keluar)
	var hasil := _jepit_rintang(pos)
	pos = hasil[0]
	kuat = maxf(kuat, float(hasil[1]))
	rusak_n = maxf(rusak_n, float(hasil[2]))
	_benturan(pos, kuat, rusak_n)
	return pos

func _jepit_laut(pos: Vector3) -> Vector3:
	var kuat := 0.0
	var rusak_n := 0.0
	if batas_laut.is_valid():
		var tepat: Vector3 = batas_laut.call(pos)
		var geser := Vector3(tepat.x - pos.x, 0, tepat.z - pos.z)
		if geser.length() > 0.0001:
			var n := geser.normalized()
			var masuk_v := maxf(-kecepatan.dot(n), 0.0)
			pos = Vector3(tepat.x, pos.y, tepat.z)
			kecepatan += n * masuk_v * 1.35
			kecepatan *= 0.97
			kuat = masuk_v
			rusak_n = (masuk_v - 3.0) * 2.0
	var hasil := _jepit_rintang(pos)
	pos = hasil[0]
	kuat = maxf(kuat, float(hasil[1]))
	rusak_n = maxf(rusak_n, float(hasil[2]))
	_benturan(pos, kuat, rusak_n)
	return pos

func _jepit_rintang(pos: Vector3) -> Array:
	var kuat := 0.0
	var rusak_n := 0.0
	for r in rintang:
		var a: Vector3 = r["a"]
		var b: Vector3 = r["b"]
		var ab := Vector2(b.x - a.x, b.z - a.z)
		var ap := Vector2(pos.x - a.x, pos.z - a.z)
		var f := clampf(ap.dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var q := Vector2(a.x, a.z) + ab * f
		var d := Vector2(pos.x, pos.z) - q
		var jarak_min: float = float(r["w"]) + JARI_TABRAK * 0.5
		if d.length() < jarak_min and d.length() > 0.001:
			var n := Vector3(d.x, 0, d.y).normalized()
			var masuk_v := maxf(-kecepatan.dot(n), 0.0)
			pos += n * (jarak_min - d.length())
			kecepatan += n * masuk_v * 1.4
			kecepatan *= 0.9
			kuat = maxf(kuat, masuk_v)
			rusak_n = maxf(rusak_n, (masuk_v - 2.0) * 3.6 * float(r.get("keras", 1.0)))
	return [pos, kuat, rusak_n]

func _benturan(pos: Vector3, kuat: float, rusak_n: float) -> void:
	if kuat > 0.6 and jeda_tabrak <= 0.0:
		jeda_tabrak = 0.5
		oleng_v += clampf(kuat, 0.0, 8.0) * 0.32 * (1.0 if randf() < 0.5 else -1.0)
		naik_v += kuat * 0.15
		percik(clampf(kuat / 5.0, 0.2, 1.0), pos + maju() * 1.5)
		menabrak.emit(clampf(kuat / 6.0, 0.0, 1.0))
		_rusak(rusak_n)

static func tabrak_antar(a: Perahu, b: Perahu) -> float:
	if a.tenggelam or b.tenggelam:
		return 0.0
	var d := Vector2(b.global_position.x - a.global_position.x, b.global_position.z - a.global_position.z)
	var jarak := d.length()
	var batas := JARI_ANTAR * 2.0
	if jarak >= batas or jarak < 0.001:
		return 0.0
	var n2 := d / jarak
	var n := Vector3(n2.x, 0, n2.y)
	var geser := (batas - jarak) / 2.0
	a.global_position -= n * geser
	b.global_position += n * geser
	var rel := (a.kecepatan - b.kecepatan).dot(n)
	if rel <= 0.0:
		return 0.0
	var tukar := rel * 0.75
	a.kecepatan -= n * tukar
	b.kecepatan += n * tukar
	a.oleng_v -= rel * 0.25
	b.oleng_v += rel * 0.25
	if rel > 1.2:
		var titik := (a.global_position + b.global_position) / 2.0
		a.percik(clampf(rel / 6.0, 0.25, 1.0), titik)
		var kerusakan := maxf(rel - 2.0, 0.0) * 2.2
		a._rusak(kerusakan)
		b._rusak(kerusakan)
		a.menabrak.emit(clampf(rel / 6.0, 0.0, 1.0))
		b.menabrak.emit(clampf(rel / 6.0, 0.0, 1.0))
	return rel

func _apung(dt: float, v_f: float) -> void:
	var p := global_position
	var fwd := maju()
	var kanan := fwd.cross(Vector3.UP)
	var h_depan := tinggi_air(p.x + fwd.x * 2.0, p.z + fwd.z * 2.0)
	var h_belakang := tinggi_air(p.x - fwd.x * 2.0, p.z - fwd.z * 2.0)
	var h_kanan := tinggi_air(p.x + kanan.x * 1.0, p.z + kanan.z * 1.0)
	var h_kiri := tinggi_air(p.x - kanan.x * 1.0, p.z - kanan.z * 1.0)
	var rasio := clampf(absf(v_f) / 11.0, 0.0, 1.0)
	var getar := sin(waktu * 31.0) * 0.006 * rpm
	var sasaran_naik := (h_depan + h_belakang + h_kanan + h_kiri) / 4.0 + rasio * 0.08 + getar
	var sasaran_angguk := atan2(h_belakang - h_depan, 4.0) - 0.09 * rasio * signf(v_f) - (0.05 if waktu_turbo > 0.0 else 0.0)
	var sasaran_oleng := atan2(h_kanan - h_kiri, 2.0) - clampf(laju_yaw * absf(v_f) * 0.028, -0.2, 0.2)
	naik_v += (PEGAS * (sasaran_naik - naik) - REDAM * naik_v) * dt
	naik += naik_v * dt
	angguk_v += (PEGAS * (sasaran_angguk - angguk) - REDAM * angguk_v) * dt
	angguk += angguk_v * dt
	oleng_v += (PEGAS * 0.7 * (sasaran_oleng - oleng) - REDAM * 0.8 * oleng_v) * dt
	oleng += oleng_v * dt
	oleng = clampf(oleng, -1.1, 1.1)

func tinggi_air(x: float, z: float) -> float:
	var h := gelombang(x, z, waktu)
	if ombak > 0.0:
		h += OmbakLaut.tinggi(x, z, waktu, ombak)
	return h

func _terapkan_transform() -> void:
	var b := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, angguk) * Basis(Vector3(0, 0, 1), oleng)
	t_kini = Transform3D(b, Vector3(global_position.x, air_y + naik, global_position.z))

func posisi_tampil() -> Vector3:
	return badan.global_position if badan != null else global_position

func _process(dt: float) -> void:
	if badan == null:
		return
	var f := Engine.get_physics_interpolation_fraction()
	if t_lalu.origin.distance_squared_to(t_kini.origin) > 16.0:
		badan.global_transform = t_kini
	else:
		var b := t_lalu.basis.get_rotation_quaternion().slerp(t_kini.basis.get_rotation_quaternion(), f)
		badan.global_transform = Transform3D(Basis(b), t_lalu.origin.lerp(t_kini.origin, f))
	if mesin != null:
		mesin.rotation.y = lerpf(mesin.rotation.y, kemudi * 0.42, 1.0 - exp(-10.0 * dt))
		mesin.position.y = 0.5 + sin(waktu * 47.0) * 0.008 * rpm
		baling.rotation.z += dt * rpm * 60.0
	if bendera != null:
		bendera.rotation.y = sin(waktu * 6.0) * 0.12 + clampf(laju_yaw * 0.3, -0.3, 0.3)
	badan.visible = not (kebal > 0.6 and not tenggelam and fmod(kebal, 0.24) < 0.08)

func _efek(v_f: float) -> void:
	var fwd := maju()
	var laju := absf(v_f)
	var turbo := waktu_turbo > 0.0
	var buritan := global_position - fwd * (PANJANG / 2.0 - 0.2)
	jejak.global_position = Vector3(buritan.x, air_y + 0.04, buritan.z)
	jejak.global_basis = Basis(Vector3.UP, yaw)
	jejak.emitting = laju > 0.7
	jejak.initial_velocity_max = 0.6 + laju * 0.2
	var kanan := fwd.cross(Vector3.UP)
	for i in semprot.size():
		var s := -1.0 if i == 0 else 1.0
		var haluan := global_position + fwd * (PANJANG / 2.0 - 0.8) + kanan * s * 0.55
		semprot[i].global_position = Vector3(haluan.x, air_y + 0.1, haluan.z)
		semprot[i].global_basis = Basis(Vector3.UP, yaw)
		semprot[i].emitting = laju > 5.0
	if baling != null and mesin != null:
		var pb := baling.global_position
		ekor.global_position = Vector3(pb.x, air_y + 0.08, pb.z)
		ekor.global_basis = Basis(Vector3.UP, yaw + mesin.rotation.y)
		ekor.emitting = rpm > 0.45 and laju > 2.5
		ekor.initial_velocity_max = 4.0 + (3.5 if turbo else 0.0)
		ekor.scale_amount_max = 0.24 if turbo else 0.16
		asap.global_position = mesin.to_global(Vector3(-0.12, 0.44, -0.3))
		asap.emitting = mesin_aktif and rpm > 0.08
		asap.speed_scale = 0.6 + rpm * 1.2
	if riak != null:
		var sasaran := lerpf(-26.0, -10.0, clampf(laju / 10.0, 0.0, 1.0))
		riak.volume_db = lerpf(riak.volume_db, sasaran, 0.1)
		if not riak.playing and riak.stream != null and is_inside_tree():
			riak.play()
	if suara_mesin != null:
		var keras := lerpf(-16.0, -5.0, rpm) - (5.0 if bot else 0.0)
		if not mesin_aktif:
			keras = -60.0
		suara_mesin.volume_db = lerpf(suara_mesin.volume_db, keras, 0.15)
		suara_mesin.pitch_scale = 0.7 + rpm * 1.05 + (0.15 if turbo else 0.0)
		if not suara_mesin.playing and mesin_aktif and suara_mesin.stream != null and is_inside_tree():
			suara_mesin.play()
