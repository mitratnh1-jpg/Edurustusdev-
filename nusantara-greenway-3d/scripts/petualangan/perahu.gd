class_name Perahu
extends Node3D

signal menabrak(kuat: float)

const PANJANG := 4.8
const LEBAR := 1.3
const DORONG := 7.0
const HAMBAT := 0.45
const HAMBAT_KUADRAT := 0.06
const CENGKRAM_SAMPING := 2.4
const PUTAR := 1.5
const ARUS := 0.9
const JARI_TABRAK := 2.2
const LEBAR_MIN_ALUR := 9.0
const PEGAS := 45.0
const REDAM := 8.0

var sungai: Jembatan
var air_y := 0.0
var idx_min := 0
var idx_maks := 0
var idx_kini := 0
var dikemudi := false
var masuk := Vector2.ZERO
var yaw_kamera := 0.0
var yaw := 0.0
var laju_yaw := 0.0
var kecepatan := Vector3.ZERO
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
var jejak: CPUParticles3D
var semprot: Array[CPUParticles3D] = []
var cipratan: CPUParticles3D
var riak: AudioStreamPlayer3D
var jeda_tabrak := 0.0

static func gelombang(x: float, z: float, t: float) -> float:
	return 0.05 * sin(0.55 * x + 1.2 * t) + 0.04 * sin(0.8 * z - 0.9 * t + 1.3) + 0.025 * sin(1.7 * (x + z) + 2.1 * t)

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

func tambah_rintangan(a: Vector3, b: Vector3, setengah_lebar: float) -> void:
	rintang.append({"a": a, "b": b, "w": setengah_lebar})

func tempatkan(pos: Vector3, arah: float) -> void:
	yaw = arah
	kecepatan = Vector3.ZERO
	laju_yaw = 0.0
	global_position = Vector3(pos.x, air_y, pos.z)
	idx_kini = _cari_idx(global_position, 0, sungai.jalur_sungai.size() - 1)
	_terapkan_transform()
	t_lalu = t_kini
	if badan != null:
		badan.global_transform = t_kini

func _ready() -> void:
	process_priority = -10
	badan = Node3D.new()
	badan.top_level = true
	add_child(badan)
	_bangun_model()
	kursi = Node3D.new()
	kursi.position = Vector3(0, -0.05, -0.55)
	badan.add_child(kursi)
	_bangun_efek()

func _bangun_model() -> void:
	var st := Rakit.baru()
	var stasiun := 12
	var sisi_kiri: Array[Vector3] = []
	var sisi_kanan: Array[Vector3] = []
	var lunas: Array[Vector3] = []
	for i in stasiun + 1:
		var f := float(i) / float(stasiun)
		var z := lerpf(-PANJANG / 2.0, PANJANG / 2.0, f)
		var u := absf(f * 2.0 - 1.0)
		var w := LEBAR / 2.0 * (1.0 - pow(u, 2.4))
		var tinggi := 0.3 + pow(u, 3.0) * 0.55
		var dasar := -0.28 + pow(u, 2.0) * 0.18
		sisi_kiri.append(Vector3(-w, tinggi, z))
		sisi_kanan.append(Vector3(w, tinggi, z))
		lunas.append(Vector3(0, dasar, z))
	for i in stasiun:
		var j := i + 1
		var garis := i % 3 == 1
		var warna_badan := Color("1d6fa5")
		var warna_atas := Color("f2f2ea") if not garis else Color("e0a526")
		for s in [sisi_kiri, sisi_kanan]:
			var a: Vector3 = s[i]
			var b: Vector3 = s[j]
			var tengah_a := a.lerp(lunas[i], 0.35)
			var tengah_b := b.lerp(lunas[j], 0.35)
			var arah := Vector3(signf(a.x + b.x), 0.2, 0).normalized()
			Rakit.segi4(st, a, b, tengah_b, tengah_a, arah, warna_atas)
			Rakit.segi4(st, tengah_a, tengah_b, lunas[j], lunas[i], Vector3(arah.x, -0.6, 0).normalized(), warna_badan)
	for i in stasiun:
		var a := Vector3(0, -0.08, lerpf(-PANJANG / 2.0, PANJANG / 2.0, float(i) / float(stasiun)))
		var w := absf(sisi_kanan[i].x) * 0.85
		var w2 := absf(sisi_kanan[i + 1].x) * 0.85
		var b := Vector3(0, -0.08, lerpf(-PANJANG / 2.0, PANJANG / 2.0, float(i + 1) / float(stasiun)))
		Rakit.segi4(st, a + Vector3(-w, 0, 0), a + Vector3(w, 0, 0), b + Vector3(w2, 0, 0), b + Vector3(-w2, 0, 0), Vector3.UP, Color("9b7046") if i % 2 == 0 else Color("8a623c"))
	for z: float in [-1.0, 0.35, 1.3]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.12, z)), Vector3(LEBAR * 0.82, 0.06, 0.28), Color("6b4a2b"))
	for ujung: float in [-1.0, 1.0]:
		var p := Vector3(0, 0.82, ujung * PANJANG / 2.0)
		Rakit.balok(st, p, p + Vector3(0, 0.38, ujung * 0.18), 0.09, 0.09, Color("c0392b"))
	var bambu := Color("c9b26a")
	for s: float in [-1.0, 1.0]:
		var x := s * 2.0
		Rakit.balok(st, Vector3(x, 0.02, -1.7), Vector3(x, 0.02, 1.7), 0.14, 0.14, bambu, Vector3.UP)
		for z: float in [-0.9, 0.9]:
			Rakit.balok(st, Vector3(0, 0.38, z), Vector3(x, 0.1, z), 0.09, 0.09, Color("a38a4c"), Vector3(0, 0, 1))
		for ujung: float in [-1.0, 1.0]:
			Rakit.balok(st, Vector3(x, 0.02, ujung * 1.7), Vector3(x, 0.16, ujung * 1.95), 0.12, 0.12, bambu, Vector3.RIGHT)
	var mi := Rakit.pasang(badan, st, Rakit.bahan_warna(0.75, true))
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON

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
	riak = AudioStreamPlayer3D.new()
	var s: AudioStream = load("res://assets/audio/riak.wav")
	if s is AudioStreamWAV:
		var w := (s as AudioStreamWAV).duplicate() as AudioStreamWAV
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_begin = 0
		w.loop_end = w.data.size() / 2
		s = w
	riak.stream = s
	riak.bus = "SFX"
	riak.volume_db = -30.0
	riak.unit_size = 6.0
	badan.add_child(riak)

func percik(kuat := 1.0, titik := Vector3.INF) -> void:
	cipratan.global_position = (global_position if titik == Vector3.INF else titik) + Vector3.UP * 0.2
	cipratan.amount = int(lerpf(18.0, 40.0, clampf(kuat, 0.0, 1.0)))
	cipratan.restart()
	cipratan.emitting = true

func dorong_masuk(berat: float) -> void:
	naik_v -= 0.9 * berat
	oleng_v += 0.8 * berat
	percik(0.6)

func maju() -> Vector3:
	return Vector3(sin(yaw), 0, cos(yaw))

func laju_maju() -> float:
	return kecepatan.dot(maju())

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
	var pos := global_position
	var bs := bingkai_sungai(pos)
	var hulu: Vector2 = bs["hulu"]
	var arus := Vector3(-hulu.x, 0, -hulu.y) * ARUS
	var fwd := maju()
	var kanan := fwd.cross(Vector3.UP)
	var gas := 0.0
	var kemudi := 0.0
	if dikemudi and masuk.length() > 0.08:
		var depan := Vector3(-sin(yaw_kamera), 0, -cos(yaw_kamera))
		var kanan_kam := Vector3(cos(yaw_kamera), 0, -sin(yaw_kamera))
		var mau := (kanan_kam * masuk.x + depan * -masuk.y)
		var sasaran := atan2(mau.x, mau.z)
		var beda := wrapf(sasaran - yaw, -PI, PI)
		kemudi = clampf(beda * 1.6, -1.0, 1.0)
		gas = minf(masuk.length(), 1.0) * clampf(0.3 + 0.7 * cos(beda), 0.0, 1.0)
	var rel := kecepatan - arus
	var v_f := rel.dot(fwd)
	var v_l := rel.dot(kanan)
	v_f += gas * DORONG * dt
	v_f *= exp(-HAMBAT * dt)
	v_f -= signf(v_f) * v_f * v_f * HAMBAT_KUADRAT * dt
	v_l *= exp(-CENGKRAM_SAMPING * dt)
	var laju_putar := kemudi * PUTAR * clampf(0.3 + absf(v_f) / 5.0, 0.3, 1.0)
	laju_yaw = lerpf(laju_yaw, laju_putar, 1.0 - exp(-4.0 * dt))
	yaw += laju_yaw * dt
	if not dikemudi:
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
	global_position = pos
	_apung(dt, v_f)
	t_lalu = t_kini
	_terapkan_transform()
	_efek(v_f)

func _jepit(pos: Vector3) -> Vector3:
	var bs := bingkai_sungai(pos)
	var i: int = bs["i"]
	var w: float = bs["lebar"]
	var batas := maxf(w / 2.0 - JARI_TABRAK, 0.5)
	var lintang: float = bs["lintang"]
	var kanan: Vector2 = bs["kanan"]
	var hulu: Vector2 = bs["hulu"]
	var kuat := 0.0
	if absf(lintang) > batas:
		var n := Vector3(kanan.x, 0, kanan.y) * signf(lintang)
		var keluar := maxf(kecepatan.dot(n), 0.0)
		pos -= n * (absf(lintang) - batas)
		kecepatan -= n * keluar * 1.35
		kuat = maxf(kuat, keluar)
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
			kecepatan += n * masuk_v * 1.35
			kuat = maxf(kuat, masuk_v)
	if kuat > 0.6 and jeda_tabrak <= 0.0:
		jeda_tabrak = 0.5
		oleng_v += clampf(kuat, 0.0, 6.0) * 0.35 * (1.0 if randf() < 0.5 else -1.0)
		naik_v += kuat * 0.15
		percik(clampf(kuat / 5.0, 0.2, 1.0), pos + maju() * 1.5)
		menabrak.emit(clampf(kuat / 6.0, 0.0, 1.0))
	return pos

func _apung(dt: float, v_f: float) -> void:
	var p := global_position
	var fwd := maju()
	var kanan := fwd.cross(Vector3.UP)
	var h_depan := gelombang(p.x + fwd.x * 2.0, p.z + fwd.z * 2.0, waktu)
	var h_belakang := gelombang(p.x - fwd.x * 2.0, p.z - fwd.z * 2.0, waktu)
	var h_kanan := gelombang(p.x + kanan.x * 1.0, p.z + kanan.z * 1.0, waktu)
	var h_kiri := gelombang(p.x - kanan.x * 1.0, p.z - kanan.z * 1.0, waktu)
	var rasio := clampf(absf(v_f) / 7.5, 0.0, 1.0)
	var sasaran_naik := (h_depan + h_belakang + h_kanan + h_kiri) / 4.0 + rasio * 0.06
	var sasaran_angguk := atan2(h_belakang - h_depan, 4.0) - 0.06 * rasio * signf(v_f)
	var sasaran_oleng := atan2(h_kanan - h_kiri, 2.0) - clampf(laju_yaw * absf(v_f) * 0.045, -0.2, 0.2)
	naik_v += (PEGAS * (sasaran_naik - naik) - REDAM * naik_v) * dt
	naik += naik_v * dt
	angguk_v += (PEGAS * (sasaran_angguk - angguk) - REDAM * angguk_v) * dt
	angguk += angguk_v * dt
	oleng_v += (PEGAS * 0.7 * (sasaran_oleng - oleng) - REDAM * 0.8 * oleng_v) * dt
	oleng += oleng_v * dt
	oleng = clampf(oleng, -0.45, 0.45)

func _terapkan_transform() -> void:
	var b := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, angguk) * Basis(Vector3(0, 0, 1), oleng)
	t_kini = Transform3D(b, Vector3(global_position.x, air_y + naik, global_position.z))

func posisi_tampil() -> Vector3:
	return badan.global_position if badan != null else global_position

func _process(_dt: float) -> void:
	if badan == null:
		return
	var f := Engine.get_physics_interpolation_fraction()
	if t_lalu.origin.distance_squared_to(t_kini.origin) > 16.0:
		badan.global_transform = t_kini
		return
	var b := t_lalu.basis.get_rotation_quaternion().slerp(t_kini.basis.get_rotation_quaternion(), f)
	badan.global_transform = Transform3D(Basis(b), t_lalu.origin.lerp(t_kini.origin, f))

func _efek(v_f: float) -> void:
	var fwd := maju()
	var laju := absf(v_f)
	var buritan := global_position - fwd * (PANJANG / 2.0 - 0.2)
	jejak.global_position = Vector3(buritan.x, air_y + 0.04, buritan.z)
	jejak.global_basis = Basis(Vector3.UP, yaw)
	jejak.emitting = laju > 0.7
	jejak.initial_velocity_max = 0.6 + laju * 0.25
	var kanan := fwd.cross(Vector3.UP)
	for i in semprot.size():
		var s := -1.0 if i == 0 else 1.0
		var haluan := global_position + fwd * (PANJANG / 2.0 - 0.7) + kanan * s * 0.55
		semprot[i].global_position = Vector3(haluan.x, air_y + 0.1, haluan.z)
		semprot[i].global_basis = Basis(Vector3.UP, yaw)
		semprot[i].emitting = laju > 3.5
	if riak != null:
		var sasaran := lerpf(-26.0, -8.0, clampf(laju / 7.0, 0.0, 1.0))
		riak.volume_db = lerpf(riak.volume_db, sasaran, 0.1)
		if not riak.playing and riak.stream != null and is_inside_tree():
			riak.play()
