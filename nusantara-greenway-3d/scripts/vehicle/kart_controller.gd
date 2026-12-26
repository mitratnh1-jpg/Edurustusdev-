class_name KartController
extends CharacterBody3D

const AMBANG_DRIFT := 0.5
const BOOST_KECIL := 1.1
const BOOST_BESAR := 2.0
const JEDA_PULIH := 1.0
const PANDANG_DARAT := 0.4
const SARING_TINGGI := 0.3
const SARING_LAJU := SARING_TINGGI * SARING_TINGGI / (2.0 - SARING_TINGGI)
const PUDAR_TINGGI := 0.85
const SELISIH_TINGGI := 0.05

var stats := KartStats.new()
var kontrol := DriveInput.new()
var visual: Node3D
var sheet := ""
var ai: RivalController
var cari_pulih := Callable()
var jeda_pulih := 0.0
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
var dorongan := Vector3.ZERO
var waktu_benturan := 0.0

signal tabrak(kekuatan: float)
signal benturan(kekuatan: float, titik: Vector3, normal: Vector3, lawan: Node)
signal bereaksi(jenis: String)

const TANGAN_RAYAKAN := {"menang": 2, "podium": 1}
const REAKSI := {
	"aduh": ["terkejut", 1.1, 3],
	"kaget": ["terkejut", 0.9, 2],
	"menang": ["gembira", 6.5, 4],
	"podium": ["gembira", 4.0, 4],
	"senang": ["gembira", 1.6, 2],
	"semangat": ["semangat", 1.2, 1],
	"tertawa": ["gembira", 1.3, 1],
	"sedih": ["kecewa", 1.8, 2],
	"tegang": ["tegang", 1.0, 0],
}

var jeda_reaksi := 0.0
var prioritas_reaksi := 0
var pos_lalu := Vector3.ZERO
var pos_kini := Vector3.ZERO
var letak_lalu := Vector3.ZERO
var selisih_tinggi := 0.0
var turun_halus := 0.0
var arah_lalu := 0.0
var arah_kini := 0.0
var normal_kini := Vector3.UP
var lama_udara := 0.0
var tumbukan := 0.0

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
	pos_lalu = t.origin
	pos_kini = t.origin
	arah_lalu = arah
	arah_kini = arah
	heading = arah
	rotation.y = arah
	kecepatan = 0.0
	velocity = Vector3.ZERO
	kemudi_halus = 0.0
	drift_aktif = false
	muatan_drift = 0.0
	waktu_boost = 0.0
	dorongan = Vector3.ZERO

func pulihkan() -> void:
	if terkunci or jeda_pulih > 0.0:
		return
	jeda_pulih = JEDA_PULIH
	if cari_pulih.is_valid():
		var titik: Array = cari_pulih.call()
		tempatkan(titik[0], titik[1])
	else:
		tempatkan(transform_awal, heading)

func terima_benturan(dv: Vector3, titik: Vector3) -> void:
	var maju := Vector3(-sin(heading), 0.0, -cos(heading))
	var sejajar := dv.dot(maju)
	kecepatan = clampf(kecepatan + sejajar, -stats.kecepatan_mundur, stats.boost_kecepatan)
	velocity += maju * sejajar
	dorongan += (dv - maju * sejajar) * 1.15
	var lengan := Vector3(titik.x - global_position.x, 0.0, titik.z - global_position.z)
	var putar := lengan.cross(dv).y
	heading += clampf(putar * 0.05, -0.28, 0.28)
	kemudi_halus *= 0.6

func reaksi(jenis: String) -> void:
	if not REAKSI.has(jenis):
		return
	var data: Array = REAKSI[jenis]
	var prioritas: int = data[2]
	if jeda_reaksi > 0.0 and prioritas <= prioritas_reaksi:
		return
	jeda_reaksi = maxf(float(data[1]), 1.0)
	prioritas_reaksi = prioritas
	if visual is KartRig:
		if TANGAN_RAYAKAN.has(jenis):
			(visual as KartRig).rayakan(TANGAN_RAYAKAN[jenis], data[1])
		else:
			(visual as KartRig).tunjukkan(data[0], data[1])
	bereaksi.emit(jenis)

func saat_benturan(kekuatan: float, titik: Vector3, normal: Vector3, lawan: Node) -> void:
	waktu_benturan = 0.4
	if drift_aktif and kekuatan > 4.0:
		_akhiri_drift()
	if visual is KartRig:
		(visual as KartRig).kejut(kekuatan, lawan != null)
	if kekuatan > 7.0:
		reaksi("aduh")
	elif kekuatan > 2.5:
		reaksi("kaget")
	benturan.emit(kekuatan, titik, normal, lawan)

func kecepatan_puncak() -> float:
	return stats.boost_kecepatan if waktu_boost > 0.0 else stats.kecepatan_maks

func arah_tampil() -> float:
	if not is_physics_processing():
		return heading
	return lerp_angle(arah_lalu, arah_kini, Engine.get_physics_interpolation_fraction())

func _process(dt: float) -> void:
	if is_physics_processing() and pos_lalu.distance_squared_to(pos_kini) <= 64.0:
		visual.global_position = pos_lalu.lerp(pos_kini, Engine.get_physics_interpolation_fraction())
	else:
		visual.global_position = global_position
	if visual is KartRig:
		(visual as KartRig).perbarui(dt, kemudi_halus, drift_aktif, arah_drift, kecepatan, normal_kini, arah_tampil(), waktu_boost > 0.0, kontrol.brake > 0.3)

func _ukur_visual(di_lantai: bool, dt: float) -> void:
	if di_lantai:
		if lama_udara > 0.12 and visual is KartRig:
			(visual as KartRig).hentak(clampf(tumbukan / 10.0, 0.12, 1.0))
		lama_udara = 0.0
	else:
		lama_udara += dt
	if visual is KartRig:
		var kam := get_viewport().get_camera_3d()
		var dekat := ai == null or (kam != null and kam.global_position.distance_squared_to(global_position) < 1600.0)
		(visual as KartRig).ukur_tanah(get_world_3d().direct_space_state, pos_kini, lama_udara > 0.05, dekat)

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
	jeda_pulih = maxf(jeda_pulih - dt, 0.0)
	if ai == null and not PengawasInput.sibuk() and Input.is_action_just_pressed("reset") or global_position.y < transform_awal.origin.y - 40.0:
		pulihkan()
	waktu_boost = maxf(waktu_boost - dt, 0.0)
	waktu_benturan = maxf(waktu_benturan - dt, 0.0)
	jeda_reaksi = maxf(jeda_reaksi - dt, 0.0)
	if jeda_reaksi <= 0.0:
		prioritas_reaksi = 0
	var di_lantai := is_on_floor()
	var sebelum := velocity
	_hitung_kecepatan(dt)
	_hitung_kemudi(dt, di_lantai)
	_gerakkan(dt, di_lantai)
	if is_on_floor():
		normal_kini = get_floor_normal()
		if not di_lantai:
			tumbukan = maxf(-sebelum.dot(normal_kini), 0.0)
	else:
		normal_kini = normal_kini.lerp(_normal_udara(), 1.0 - exp(-7.0 * dt)).normalized()
	pos_lalu = pos_kini
	_ratakan_tinggi(di_lantai and is_on_floor())
	pos_kini = global_position + Vector3.UP * selisih_tinggi
	arah_lalu = arah_kini
	arah_kini = heading
	_ukur_visual(di_lantai, dt)
	if visual is KartVisual:
		visual.global_position = global_position
		visual.perbarui(dt, kemudi_halus, drift_aktif, arah_drift, kecepatan, normal_kini, heading)

func _ratakan_tinggi(menapak: bool) -> void:
	var geser := global_position - letak_lalu
	letak_lalu = global_position
	if geser.length_squared() > 4.0:
		selisih_tinggi = 0.0
		turun_halus = 0.0
		return
	if not menapak:
		selisih_tinggi *= PUDAR_TINGGI
		turun_halus = geser.y
		return
	var sisa := geser.y - turun_halus - selisih_tinggi
	turun_halus += sisa * SARING_LAJU
	selisih_tinggi = sisa * (SARING_TINGGI - 1.0)
	if absf(selisih_tinggi) > SELISIH_TINGGI:
		selisih_tinggi = clampf(selisih_tinggi, -SELISIH_TINGGI, SELISIH_TINGGI)
		turun_halus = lerpf(turun_halus, geser.y, SARING_TINGGI)

func _normal_udara() -> Vector3:
	var maju := Vector3(-sin(heading), 0.0, -cos(heading))
	var sudut := clampf(atan2(velocity.y, maxf(Vector2(velocity.x, velocity.z).length(), 8.0)) * 0.7, -0.4, 0.35)
	var hasil := Vector3.UP * cos(sudut) - maju * sin(sudut)
	var tuju := global_position + velocity * PANDANG_DARAT + Vector3.DOWN * (gravitasi * PANDANG_DARAT * PANDANG_DARAT * 0.5)
	var awal := global_position + Vector3.UP * 0.4
	var kena := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(awal, tuju, 1))
	if kena.is_empty() or (kena["normal"] as Vector3).y < 0.7:
		return hasil
	var dekat := awal.distance_to(kena["position"]) / maxf(awal.distance_to(tuju), 0.01)
	return hasil.lerp(kena["normal"], 1.0 - smoothstep(0.1, 1.0, dekat)).normalized()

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
		reaksi("semangat")
	elif muatan_drift > BOOST_KECIL:
		waktu_boost = 1.0
		reaksi("semangat")
	drift_aktif = false
	arah_drift = 0.0
	muatan_drift = 0.0

func _gerakkan(dt: float, di_lantai: bool) -> void:
	var maju := Vector3(-sin(heading), 0, -cos(heading))
	var atas := get_floor_normal() if di_lantai else Vector3.UP
	var sejajar := (maju - atas * maju.dot(atas)).normalized()
	var grip := stats.grip_drift if drift_aktif else stats.grip
	if di_lantai:
		var bidang := Vector3(velocity.x, -(velocity.x * atas.x + velocity.z * atas.z) / atas.y, velocity.z)
		bidang = bidang.lerp(sejajar * kecepatan, 1.0 - exp(-grip * dt))
		velocity = bidang + Vector3.DOWN * 2.0
	else:
		velocity.y -= gravitasi * dt
	rotation.y = heading
	var laju_sebelum := Vector3(velocity.x, 0.0, velocity.z)
	waktu_pantul = maxf(waktu_pantul - dt, 0.0)
	var dorong := dorongan
	velocity += dorong
	move_and_slide()
	velocity -= dorong
	dorongan *= exp(-4.5 * dt)
	if dorongan.length() < 0.05:
		dorongan = Vector3.ZERO
	for i in get_slide_collision_count():
		var tabrakan := get_slide_collision(i)
		var normal_dinding := tabrakan.get_normal()
		if normal_dinding.y > 0.6:
			continue
		var n := Vector3(normal_dinding.x, 0.0, normal_dinding.z)
		if n.length() < 0.01:
			continue
		n = n.normalized()
		var ke_dinding := dorongan.dot(n)
		if ke_dinding < 0.0:
			dorongan -= n * ke_dinding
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
			tabrak.emit(absf(masuk))
			saat_benturan(absf(masuk), tabrakan.get_position(), n, null)
		break
