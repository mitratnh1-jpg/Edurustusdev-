class_name KartController
extends CharacterBody3D

const AMBANG_DRIFT := 0.5
const BOOST_KECIL := 1.1
const BOOST_BESAR := 2.0

var stats := KartStats.new()
var kontrol := DriveInput.new()
var visual: Node3D
var sheet := ""
var ai: RivalController
var terkunci := false
var nama := "Kamu"
var heading := 0.0
var kecepatan := 0.0
var kemudi_halus := 0.0
var drift_aktif := false
var arah_drift := 0.0
var muatan_drift := 0.0
var waktu_boost := 0.0
var transform_awal := Transform3D.IDENTITY
var gravitasi := 24.0
var waktu_pantul := 0.0

signal tabrak(kekuatan: float)

func _ready() -> void:
	collision_layer = 2
	collision_mask = 1
	floor_max_angle = deg_to_rad(55.0)
	floor_snap_length = 0.9
	floor_stop_on_slope = false
	floor_block_on_wall = false
	motion_mode = CharacterBody3D.MOTION_MODE_GROUNDED
	var bentuk := CollisionShape3D.new()
	var bola := SphereShape3D.new()
	bola.radius = 1.2
	bentuk.shape = bola
	bentuk.position = Vector3(0, 1.2, 0)
	add_child(bentuk)
	visual = KartRig.new(sheet) if sheet != "" else KartVisual.new()
	visual.top_level = true
	add_child(visual)

func tempatkan(t: Transform3D, arah: float) -> void:
	transform_awal = t
	global_transform = t
	heading = arah
	rotation.y = arah
	kecepatan = 0.0
	velocity = Vector3.ZERO
	kemudi_halus = 0.0
	drift_aktif = false
	muatan_drift = 0.0
	waktu_boost = 0.0

func kecepatan_puncak() -> float:
	return stats.boost_kecepatan if waktu_boost > 0.0 else stats.kecepatan_maks

func _physics_process(dt: float) -> void:
	if ai != null:
		ai.perbarui(self, kontrol)
	else:
		kontrol.perbarui(kecepatan, stats.kecepatan_maks)
	if terkunci:
		kontrol.throttle = 0.0
		kontrol.brake = 0.0
		kontrol.steer = 0.0
		kecepatan = 0.0
		velocity.x = 0.0
		velocity.z = 0.0
	if ai == null and Input.is_action_just_pressed("reset") or global_position.y < transform_awal.origin.y - 40.0:
		tempatkan(transform_awal, heading)
	waktu_boost = maxf(waktu_boost - dt, 0.0)
	var di_lantai := is_on_floor()
	_hitung_kecepatan(dt)
	_hitung_kemudi(dt, di_lantai)
	_gerakkan(dt, di_lantai)
	var normal := get_floor_normal() if di_lantai else Vector3.UP
	visual.global_position = global_position
	if visual is KartRig:
		visual.perbarui(dt, kemudi_halus, drift_aktif, arah_drift, kecepatan, normal, heading, waktu_boost > 0.0, kontrol.brake > 0.3)
	else:
		visual.perbarui(dt, kemudi_halus, drift_aktif, arah_drift, kecepatan, normal, heading)

func _hitung_kecepatan(dt: float) -> void:
	var puncak := kecepatan_puncak()
	if kontrol.throttle > 0.0 and kecepatan >= -0.1:
		var sisa := clampf(1.0 - kecepatan / puncak, 0.12, 1.0)
		kecepatan += kontrol.throttle * stats.akselerasi * sisa * dt
	if kontrol.brake > 0.0:
		if kecepatan > 0.5:
			kecepatan -= stats.rem * kontrol.brake * dt
		else:
			kecepatan -= stats.akselerasi * 0.5 * kontrol.brake * dt
	if kontrol.throttle <= 0.0 and kontrol.brake <= 0.0:
		kecepatan = move_toward(kecepatan, 0.0, stats.hambatan * 8.0 * dt)
	if kecepatan > puncak:
		kecepatan = move_toward(kecepatan, puncak, 9.0 * dt)
	kecepatan = maxf(kecepatan, -stats.kecepatan_mundur)

func _hitung_kemudi(dt: float, di_lantai: bool) -> void:
	var laju := 9.0 if absf(kontrol.steer) < absf(kemudi_halus) else 6.0
	kemudi_halus = move_toward(kemudi_halus, kontrol.steer, laju * dt)
	var maks := stats.kecepatan_maks
	var bawah := clampf(absf(kecepatan) / 5.0, 0.0, 1.0)
	var atas := 1.0 - 0.4 * clampf(absf(kecepatan) / maks, 0.0, 1.0)
	var arah := 1.0 if kecepatan >= 0.0 else -1.0
	if not drift_aktif and kontrol.drift and di_lantai and kecepatan > maks * AMBANG_DRIFT and absf(kemudi_halus) > 0.3:
		drift_aktif = true
		arah_drift = signf(kemudi_halus)
		muatan_drift = 0.0
	if drift_aktif:
		var lanjut := kontrol.drift and kecepatan > maks * (AMBANG_DRIFT - 0.1)
		if lanjut:
			muatan_drift += dt * (0.7 + 0.6 * clampf(kemudi_halus * arah_drift, 0.0, 1.0))
		else:
			_akhiri_drift()
	var belok: float
	if drift_aktif:
		belok = arah_drift * stats.belok_maks * bawah * (0.95 + 0.45 * clampf(kemudi_halus * arah_drift, -1.0, 1.0)) * 0.7
	else:
		belok = kemudi_halus * stats.belok_maks * bawah * atas * arah
	if not di_lantai:
		belok *= 0.4
	heading -= belok * dt

func _akhiri_drift() -> void:
	if muatan_drift > BOOST_BESAR:
		waktu_boost = 1.6
	elif muatan_drift > BOOST_KECIL:
		waktu_boost = 1.0
	drift_aktif = false
	arah_drift = 0.0
	muatan_drift = 0.0

func _gerakkan(dt: float, di_lantai: bool) -> void:
	var maju := Vector3(-sin(heading), 0, -cos(heading))
	var atas := get_floor_normal() if di_lantai else Vector3.UP
	var sejajar := (maju - atas * maju.dot(atas)).normalized()
	var grip := stats.grip_drift if drift_aktif else stats.grip
	if di_lantai:
		var bidang := velocity - atas * velocity.dot(atas)
		bidang = bidang.lerp(sejajar * kecepatan, 1.0 - exp(-grip * dt))
		velocity = bidang - atas * 2.0
	else:
		velocity.y -= gravitasi * dt
	rotation.y = heading
	var laju_sebelum := Vector3(velocity.x, 0.0, velocity.z)
	waktu_pantul = maxf(waktu_pantul - dt, 0.0)
	move_and_slide()
	for i in get_slide_collision_count():
		var tabrakan := get_slide_collision(i)
		var normal_dinding := tabrakan.get_normal()
		if normal_dinding.y > 0.6:
			continue
		var n := Vector3(normal_dinding.x, 0.0, normal_dinding.z)
		if n.length() < 0.01:
			continue
		n = n.normalized()
		var masuk := laju_sebelum.dot(n)
		global_position += n * 0.08
		if masuk < -1.5 and waktu_pantul <= 0.0:
			var pantul := laju_sebelum - 2.0 * masuk * n
			var sudut_pantul := atan2(-pantul.x, -pantul.z)
			heading = lerp_angle(heading, sudut_pantul, 0.65)
			kecepatan = maxf(absf(masuk) * 0.55, kecepatan * 0.45)
			velocity = pantul * 0.55 + n * 3.0
			velocity.y = 0.0
			waktu_pantul = 0.35
			kemudi_halus *= 0.3
			if drift_aktif:
				_akhiri_drift()
			if visual is KartRig:
				(visual as KartRig).kejut()
			tabrak.emit(absf(masuk))
		break
