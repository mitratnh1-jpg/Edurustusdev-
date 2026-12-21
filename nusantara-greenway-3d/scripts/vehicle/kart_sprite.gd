class_name KartSprite
extends Node3D

const UKURAN_FRAME := 192.0
const PIXEL := 0.026
const TITIK_TANAH := 174.0

var sprite: Sprite3D
var bayangan: MeshInstance3D
var sheet := "rutu"
var roll_halus := 0.0
var yaw_visual := 0.0
var kerlip := 0.0
var asap: CPUParticles3D
var api: CPUParticles3D

func _init(id_sheet := "rutu") -> void:
	sheet = id_sheet

func _ready() -> void:
	sprite = Sprite3D.new()
	sprite.texture = load("res://assets/characters/%s.webp" % sheet)
	sprite.hframes = 4
	sprite.vframes = 2
	sprite.pixel_size = PIXEL
	sprite.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	sprite.shaded = false
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_OPAQUE_PREPASS
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	sprite.offset = Vector2(0, TITIK_TANAH - UKURAN_FRAME / 2.0)
	sprite.frame = 6
	add_child(sprite)
	asap = _buat_partikel(Color(0.85, 0.85, 0.85, 0.55), 0.9, 1.6)
	api = _buat_partikel(Color(1.0, 0.6, 0.15, 0.9), 0.35, 5.0)
	bayangan = MeshInstance3D.new()
	var kuad := QuadMesh.new()
	kuad.size = Vector2(3.2, 2.0)
	bayangan.mesh = kuad
	bayangan.rotation_degrees = Vector3(-90, 0, 0)
	bayangan.position = Vector3(0, 0.06, 0)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_texture = load("res://assets/characters/bayangan.webp")
	bayangan.material_override = m
	bayangan.top_level = true
	add_child(bayangan)

func _buat_partikel(warna: Color, umur: float, kecepatan: float) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.emitting = false
	p.amount = 24
	p.lifetime = umur
	p.local_coords = false
	p.direction = Vector3(0, 1, 0)
	p.spread = 35.0
	p.initial_velocity_min = kecepatan * 0.5
	p.initial_velocity_max = kecepatan
	p.gravity = Vector3(0, 0.5, 0)
	p.scale_amount_min = 0.25
	p.scale_amount_max = 0.5
	var bola := SphereMesh.new()
	bola.radius = 0.3
	bola.height = 0.6
	bola.radial_segments = 6
	bola.rings = 3
	p.mesh = bola
	var m := StandardMaterial3D.new()
	m.albedo_color = warna
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	p.material_override = m
	p.position = Vector3(0, 0.4, 0)
	add_child(p)
	return p

func frame_untuk(heading: float) -> int:
	var kamera := get_viewport().get_camera_3d()
	if kamera == null:
		return 6
	var arah_pandang := global_position - kamera.global_position
	arah_pandang.y = 0.0
	if arah_pandang.length() < 0.01:
		return 6
	arah_pandang = arah_pandang.normalized()
	var maju := Vector3(-sin(heading), 0, -cos(heading))
	var kanan := arah_pandang.cross(Vector3.UP)
	var sudut := atan2(maju.dot(kanan), maju.dot(arah_pandang))
	var langkah := int(roundf(sudut / (PI / 4.0)))
	return posmod(6 + langkah, 8)

func perbarui(dt: float, kemudi: float, drift: bool, arah_drift: float, kecepatan: float, normal: Vector3, heading: float, boost := false) -> void:
	var target_yaw := kemudi * 0.5 * clampf(kecepatan / 10.0, 0.0, 1.0)
	if drift:
		target_yaw = arah_drift * 0.8
	yaw_visual = lerpf(yaw_visual, target_yaw, 1.0 - exp(-8.0 * dt))
	sprite.frame = frame_untuk(heading - yaw_visual)
	var target := -kemudi * 0.06 * clampf(kecepatan / 12.0, 0.0, 1.0)
	if drift:
		target = -arah_drift * 0.1
	roll_halus = lerpf(roll_halus, target, 1.0 - exp(-9.0 * dt))
	sprite.rotation.z = roll_halus
	kerlip += dt * kecepatan * 0.9
	sprite.position.y = sin(kerlip) * 0.03 * clampf(kecepatan / 20.0, 0.0, 1.0)
	asap.emitting = drift
	api.emitting = boost
	bayangan.global_position = global_position + Vector3(0, 0.06, 0)
	bayangan.global_rotation = Vector3(-PI / 2.0, heading, 0)
