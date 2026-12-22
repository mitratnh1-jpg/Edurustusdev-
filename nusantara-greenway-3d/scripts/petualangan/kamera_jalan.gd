class_name KameraJalan
extends Camera3D

const JARAK := 6.2
const TINGGI_SASARAN := 1.55
const SUDUT_TURUN := 0.3
const PITCH_MIN := 0.12
const PITCH_MAKS := 0.52
const PITCH_INTIP := 0.5
const JARAK_INTIP := 8.0

var sasaran: KarakterJalan
var yaw := 0.0
var pitch := SUDUT_TURUN
var putar_manual := 0.0
var angguk_manual := 0.0
var tunda_ikut := 0.0
var baur := 1.0
var dari := Transform3D.IDENTITY
var lama_baur := 1.2
var fokus := Vector3.ZERO
var sorotan := false
var paku := Transform3D.IDENTITY
var jarak_kini := JARAK
var titik_intip := Vector3.INF
var masker := 1 | (1 << 5)

func ikuti(k: KarakterJalan, awal: Transform3D, arah_yaw: float, durasi := 1.2) -> void:
	lepas_kendaraan()
	sasaran = k
	sorotan = false
	titik_intip = Vector3.INF
	yaw = arah_yaw
	dari = awal
	baur = 0.0
	lama_baur = maxf(durasi, 0.01)
	fokus = k.global_position + Vector3.UP * TINGGI_SASARAN
	global_transform = awal

func intip_pagar() -> void:
	titik_intip = sasaran.global_position
	pitch = PITCH_INTIP

func _pitch_santai() -> float:
	if not titik_intip.is_finite():
		return SUDUT_TURUN
	var jauh := sasaran.global_position.distance_to(titik_intip)
	if jauh > JARAK_INTIP:
		titik_intip = Vector3.INF
	return lerpf(PITCH_INTIP, SUDUT_TURUN, smoothstep(1.5, JARAK_INTIP, jauh))

func lepas_kendaraan() -> void:
	pass

func sorot(tujuan: Transform3D, durasi := 1.2) -> void:
	sorotan = true
	paku = tujuan
	dari = global_transform
	baur = 0.0
	lama_baur = maxf(durasi, 0.01)

func tuntaskan() -> void:
	baur = 1.0
	if sorotan:
		global_transform = paku

func putar(dx: float, dy := 0.0) -> void:
	yaw -= dx
	pitch = clampf(pitch + dy, PITCH_MIN, PITCH_MAKS)
	tunda_ikut = 1.6

func _process(dt: float) -> void:
	if sorotan:
		baur = minf(baur + dt / lama_baur, 1.0)
		global_transform = dari.interpolate_with(paku, smoothstep(0.0, 1.0, baur))
		return
	if sasaran == null:
		return
	tunda_ikut = maxf(tunda_ikut - dt, 0.0)
	if putar_manual != 0.0:
		putar(putar_manual * 2.2 * dt)
	if angguk_manual != 0.0:
		putar(0.0, angguk_manual * 0.8 * dt)
	var v := Vector3(sasaran.velocity.x, 0, sasaran.velocity.z)
	if tunda_ikut <= 0.0 and v.length() > 1.5:
		var belakang := atan2(-v.x, -v.z)
		yaw = lerp_angle(yaw, belakang, 1.0 - exp(-1.2 * dt))
	if tunda_ikut <= 0.0:
		pitch = lerpf(pitch, _pitch_santai(), 1.0 - exp(-2.0 * dt))
	sasaran.yaw_kamera = yaw
	fokus = fokus.lerp(sasaran.posisi_tampil() + Vector3.UP * TINGGI_SASARAN, 1.0 - exp(-10.0 * dt))
	var arah := Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
	var jarak := JARAK
	var ruang := get_world_3d().direct_space_state
	if ruang != null:
		var q := PhysicsRayQueryParameters3D.create(fokus, fokus + arah * (JARAK + 0.4))
		q.collision_mask = masker
		var kena := ruang.intersect_ray(q)
		if not kena.is_empty():
			jarak = clampf(fokus.distance_to(kena["position"]) - 0.4, 1.4, JARAK)
	jarak_kini = lerpf(jarak_kini, jarak, 1.0 - exp(-(18.0 if jarak < jarak_kini else 3.0) * dt))
	var posisi := fokus + arah * jarak_kini
	var tujuan := Transform3D(Basis(), posisi).looking_at(fokus, Vector3.UP)
	if baur < 1.0:
		baur = minf(baur + dt / lama_baur, 1.0)
		var f := smoothstep(0.0, 1.0, baur)
		global_transform = dari.interpolate_with(tujuan, f)
	else:
		global_transform = tujuan
