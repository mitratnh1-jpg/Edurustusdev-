class_name EfekBenturan
extends Node3D

const UKURAN_KOLAM := 6

var percikan: Array[CPUParticles3D] = []
var debu: Array[CPUParticles3D] = []
var serpih: Array[CPUParticles3D] = []
var giliran := 0
var kilat: MeshInstance3D
var umur_kilat := 0.0
var kuat_kilat := 0.0
var hemat := false

func _ready() -> void:
	for i in UKURAN_KOLAM:
		percikan.append(_buat_percikan())
		debu.append(_buat_debu())
		serpih.append(_buat_serpih())
	kilat = kilau(4.2, Color(1.0, 0.72, 0.35), true)
	add_child(kilat)

static var _kilau_jalan: StandardMaterial3D

static func bahan_kilau(warna: Color, menghadap: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.albedo_texture = tekstur_bulat()
	m.albedo_color = Color(warna, 0.0)
	m.disable_receive_shadows = true
	if menghadap:
		m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	return m

static func contoh_kilau_jalan() -> StandardMaterial3D:
	if _kilau_jalan == null:
		_kilau_jalan = bahan_kilau(Color.WHITE, false)
	return _kilau_jalan

static func kilau(ukuran: float, warna: Color, menghadap: bool) -> MeshInstance3D:
	var q := QuadMesh.new()
	q.size = Vector2.ONE * ukuran
	q.material = bahan_kilau(warna, menghadap)
	var mi := MeshInstance3D.new()
	mi.mesh = q
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visible = false
	return mi

static func terangkan(mi: MeshInstance3D, kuat: float) -> void:
	var m := (mi.mesh as QuadMesh).material as StandardMaterial3D
	m.albedo_color.a = clampf(kuat, 0.0, 1.0)
	mi.visible = kuat > 0.02

func _bahan(warna: Color, pancar: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = warna
	m.vertex_color_use_as_albedo = true
	if pancar > 0.0:
		m.albedo_color = Color(warna.r * pancar, warna.g * pancar, warna.b * pancar, warna.a)
	return m

static func bahan_asap() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.vertex_color_use_as_albedo = true
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.billboard_keep_scale = true
	m.albedo_texture = tekstur_bulat()
	m.disable_receive_shadows = true
	return m

static func butiran(ukuran: float, warna: Color, tambah := false) -> QuadMesh:
	var q := QuadMesh.new()
	q.size = Vector2.ONE * ukuran
	var m := bahan_asap()
	m.albedo_color = warna
	if tambah:
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	q.material = m
	return q

static var _bulat: GradientTexture2D

static func tekstur_bulat() -> GradientTexture2D:
	if _bulat != null:
		return _bulat
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	g.add_point(0.45, Color(1, 1, 1, 0.55))
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	t.width = 64
	t.height = 64
	_bulat = t
	return t

func _dasar(jumlah: int, umur: float) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.one_shot = true
	p.emitting = false
	p.explosiveness = 0.95
	p.amount = jumlah
	p.lifetime = umur
	p.local_coords = false
	add_child(p)
	return p

func _buat_percikan() -> CPUParticles3D:
	var p := _dasar(28, 0.45)
	var kotak := BoxMesh.new()
	kotak.size = Vector3(0.035, 0.32, 0.035)
	p.mesh = kotak
	p.material_override = _bahan(Color(1.0, 0.78, 0.35), 1.6)
	p.particle_flag_align_y = true
	p.direction = Vector3(0, 1, 0)
	p.spread = 70.0
	p.initial_velocity_min = 5.0
	p.initial_velocity_max = 13.0
	p.gravity = Vector3(0, -22, 0)
	p.damping_min = 1.0
	p.damping_max = 3.0
	p.scale_amount_min = 0.6
	p.scale_amount_max = 1.3
	var g := Gradient.new()
	g.set_color(0, Color(1.0, 1.0, 0.85, 1.0))
	g.set_color(1, Color(1.0, 0.35, 0.05, 0.0))
	p.color_ramp = g
	return p

func _buat_debu() -> CPUParticles3D:
	var p := _dasar(10, 0.9)
	var kuad := QuadMesh.new()
	kuad.size = Vector2(0.9, 0.9)
	p.mesh = kuad
	p.material_override = bahan_asap()
	p.direction = Vector3(0, 1, 0)
	p.spread = 80.0
	p.initial_velocity_min = 0.8
	p.initial_velocity_max = 2.6
	p.gravity = Vector3(0, 0.6, 0)
	p.damping_min = 1.5
	p.damping_max = 2.5
	var kurva := Curve.new()
	kurva.add_point(Vector2(0.0, 0.5))
	kurva.add_point(Vector2(1.0, 1.8))
	p.scale_amount_curve = kurva
	var g := Gradient.new()
	g.set_color(0, Color(0.9, 0.88, 0.84, 0.55))
	g.set_color(1, Color(0.9, 0.88, 0.84, 0.0))
	p.color_ramp = g
	return p

func _buat_serpih() -> CPUParticles3D:
	var p := _dasar(8, 0.8)
	var kotak := BoxMesh.new()
	kotak.size = Vector3(0.09, 0.03, 0.12)
	p.mesh = kotak
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	p.material_override = m
	p.direction = Vector3(0, 1, 0)
	p.spread = 60.0
	p.initial_velocity_min = 3.0
	p.initial_velocity_max = 7.0
	p.gravity = Vector3(0, -24, 0)
	p.angular_velocity_min = -720.0
	p.angular_velocity_max = 720.0
	p.particle_flag_rotate_y = true
	p.color = Color(0.2, 0.22, 0.26)
	return p

func ledak(titik: Vector3, normal: Vector3, kekuatan: float, warna_serpih := Color(0.2, 0.22, 0.26)) -> void:
	var tingkat := clampf(kekuatan / 14.0, 0.15, 1.0)
	var i := giliran
	giliran = (giliran + 1) % UKURAN_KOLAM
	var arah := (normal + Vector3.UP * 0.8).normalized()
	var p := percikan[i]
	p.global_position = titik
	p.direction = arah
	p.amount = maxi(6, int(28 * tingkat * (0.5 if hemat else 1.0)))
	p.initial_velocity_max = 6.0 + 9.0 * tingkat
	p.restart()
	var d := debu[i]
	d.global_position = titik - Vector3.UP * 0.5
	d.amount = maxi(3, int(10 * tingkat))
	d.restart()
	if tingkat > 0.45:
		var s := serpih[i]
		s.global_position = titik
		s.direction = arah
		s.color = warna_serpih
		s.restart()
	if tingkat > 0.3:
		kilat.global_position = titik + normal * 0.4
		umur_kilat = 0.14
		kuat_kilat = 0.75 * tingkat
		terangkan(kilat, kuat_kilat)

func gesek(titik: Vector3) -> void:
	var i := giliran
	giliran = (giliran + 1) % UKURAN_KOLAM
	var p := percikan[i]
	p.global_position = titik
	p.direction = Vector3.UP
	p.amount = 8
	p.initial_velocity_max = 6.0
	p.restart()

func _process(dt: float) -> void:
	if umur_kilat > 0.0:
		umur_kilat = maxf(umur_kilat - dt, 0.0)
		terangkan(kilat, kuat_kilat * umur_kilat / 0.14)
