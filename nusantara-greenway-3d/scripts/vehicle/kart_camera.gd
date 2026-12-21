class_name KartCamera
extends Camera3D

var target: KartController
var yaw := 0.0
var jarak := 5.6
var tinggi := 2.9
var trauma := 0.0
var kekuatan_guncang := 1.0
var fase_guncang := 0.0

func guncang(jumlah: float) -> void:
	trauma = minf(trauma + maxf(jumlah, 0.0), 1.0)

func ikuti(kart: KartController) -> void:
	target = kart
	top_level = true
	yaw = kart.heading
	global_position = _posisi_ideal()
	_arahkan()

func _pusat_kart() -> Vector3:
	return target.visual.global_position

func _posisi_ideal() -> Vector3:
	var belakang := Vector3(sin(yaw), 0, cos(yaw))
	var pusat := _pusat_kart()
	var tambahan := clampf(target.kecepatan / target.stats.kecepatan_maks, 0.0, 1.4) * 1.6
	return pusat + belakang * (jarak + tambahan) + Vector3.UP * tinggi

func _arahkan() -> void:
	var maju := Vector3(-sin(yaw), 0, -cos(yaw))
	var pusat := _pusat_kart()
	look_at(pusat + maju * 3.0 + Vector3.UP * 1.4, Vector3.UP)

func _physics_process(dt: float) -> void:
	if target == null:
		return
	yaw = lerp_angle(yaw, target.heading, 1.0 - exp(-4.2 * dt))
	global_position = global_position.lerp(_posisi_ideal(), 1.0 - exp(-11.0 * dt))
	_arahkan()
	_terapkan_guncang(dt)
	var rasio := clampf(target.kecepatan / target.stats.kecepatan_maks, 0.0, 1.5)
	var sasaran := 68.0 + 8.0 * rasio + (6.0 if target.waktu_boost > 0.0 else 0.0)
	fov = lerpf(fov, sasaran, 1.0 - exp(-5.0 * dt))

func _terapkan_guncang(dt: float) -> void:
	if trauma <= 0.0:
		h_offset = 0.0
		v_offset = 0.0
		return
	trauma = maxf(trauma - 1.7 * dt, 0.0)
	var s := trauma * trauma * kekuatan_guncang
	fase_guncang += dt * 34.0
	h_offset = 0.38 * s * sin(fase_guncang * 1.7)
	v_offset = 0.26 * s * sin(fase_guncang * 2.3 + 1.1)
	rotate_object_local(Vector3(0, 0, 1), 0.035 * s * sin(fase_guncang * 1.1))
