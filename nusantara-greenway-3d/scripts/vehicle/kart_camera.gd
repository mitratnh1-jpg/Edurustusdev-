class_name KartCamera
extends Camera3D

var target: KartController
var yaw := 0.0
var jarak := 5.6
var tinggi := 2.9
var trauma := 0.0
var kekuatan_guncang := 1.0
var fase_guncang := 0.0
var tarik_turbo := 0.0
var intro_total := 0.0
var intro_sisa := 0.0
var intro_pusat := Vector3.ZERO
var intro_sudut := 0.0

signal intro_selesai

func mulai_intro(durasi: float, pusat: Vector3, sudut_awal: float) -> void:
	intro_total = durasi
	intro_sisa = durasi
	intro_pusat = pusat
	intro_sudut = sudut_awal
	global_position = _posisi_intro(0.0)
	look_at(intro_pusat + Vector3.UP * 1.0, Vector3.UP)

func lewati_intro() -> void:
	if intro_sisa > 0.0:
		intro_sisa = 0.0
		global_position = _posisi_ideal()
		_arahkan()
		intro_selesai.emit()

func intro_berjalan() -> bool:
	return intro_sisa > 0.0

func _posisi_intro(u: float) -> Vector3:
	var a := intro_sudut + u * PI * 1.15
	var r := lerpf(26.0, 15.0, u)
	return intro_pusat + Vector3(cos(a) * r, lerpf(14.0, 5.0, u), sin(a) * r)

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
	var tambahan := clampf(target.kecepatan / target.stats.kecepatan_maks, 0.0, 1.4) * 1.6 + tarik_turbo * 1.3
	return pusat + belakang * (jarak + tambahan) + Vector3.UP * (tinggi - tarik_turbo * 0.35)

func _arahkan() -> void:
	var maju := Vector3(-sin(yaw), 0, -cos(yaw))
	var pusat := _pusat_kart()
	look_at(pusat + maju * 3.0 + Vector3.UP * 1.4, Vector3.UP)

func _physics_process(dt: float) -> void:
	if target == null:
		return
	if intro_sisa > 0.0:
		intro_sisa = maxf(intro_sisa - dt, 0.0)
		var u := 1.0 - intro_sisa / intro_total
		var orbit := _posisi_intro(minf(u / 0.75, 1.0))
		var campur := smoothstep(0.7, 1.0, u)
		yaw = target.heading
		global_position = orbit.lerp(_posisi_ideal(), campur)
		var lihat_orbit := intro_pusat + Vector3.UP * 1.0
		var maju := Vector3(-sin(yaw), 0, -cos(yaw))
		look_at(lihat_orbit.lerp(_pusat_kart() + maju * 3.0 + Vector3.UP * 1.4, campur), Vector3.UP)
		fov = 58.0 + 10.0 * campur
		if intro_sisa <= 0.0:
			intro_selesai.emit()
		return
	yaw = lerp_angle(yaw, target.heading, 1.0 - exp(-4.2 * dt))
	global_position = global_position.lerp(_posisi_ideal(), 1.0 - exp(-11.0 * dt))
	_arahkan()
	_terapkan_guncang(dt)
	var rasio := clampf(target.kecepatan / target.stats.kecepatan_maks, 0.0, 1.5)
	var turbo := target.waktu_boost > 0.0
	tarik_turbo = lerpf(tarik_turbo, 1.0 if turbo else 0.0, 1.0 - exp(-(7.0 if turbo else 2.5) * dt))
	var sasaran := 68.0 + 8.0 * rasio + 12.0 * tarik_turbo
	fov = lerpf(fov, sasaran, 1.0 - exp(-(9.0 if turbo else 4.0) * dt))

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
