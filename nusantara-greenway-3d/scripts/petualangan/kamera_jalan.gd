class_name KameraJalan
extends Camera3D

const JARAK := 6.2
const TINGGI_SASARAN := 1.55
const SUDUT_TURUN := 0.3
const PITCH_MIN := 0.12
const PITCH_MAKS := 0.52
const PITCH_INTIP := 0.5
const JARAK_INTIP := 8.0
const PITCH_RENDAH := [0.17, 0.05]
const JARAK_LEGA := 4.6
const TUNGGU_PULIH := 0.3
const SELA_TIANG := 0.85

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
var sempit := false
var pitch_kini := SUDUT_TURUN
var perlu_pulih := false
var lama_diam := 0.0
var abaikan: Array[RID] = []
var tiang: Callable

func ikuti(k: KarakterJalan, awal: Transform3D, arah_yaw: float, durasi := 1.2) -> void:
	lepas_kendaraan()
	sasaran = k
	sorotan = false
	sempit = false
	abaikan = []
	tiang = Callable()
	perlu_pulih = false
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

func _ikut_sempit(v: Vector3, dt: float) -> void:
	if v.length() > 1.5:
		lama_diam = 0.0
		var beda := absf(angle_difference(yaw, atan2(-v.x, -v.z)))
		perlu_pulih = beda > deg_to_rad(75.0)
		yaw = lerp_angle(yaw, atan2(-v.x, -v.z), 1.0 - exp(-1.2 * (1.0 - smoothstep(deg_to_rad(80.0), deg_to_rad(130.0), beda)) * dt))
		return
	lama_diam += dt
	_hindari_tiang(dt)
	if not perlu_pulih or lama_diam < TUNGGU_PULIH or sasaran.arah_masuk != Vector2.ZERO or sasaran.terkunci:
		return
	var mau := sasaran.hadap + PI
	yaw = lerp_angle(yaw, mau, 1.0 - exp(-3.2 * dt))
	perlu_pulih = absf(angle_difference(yaw, mau)) > 0.04

func _hindari_tiang(dt: float) -> void:
	if not tiang.is_valid():
		return
	for p: Vector3 in tiang.call():
		var ke := Vector2(p.x - fokus.x, p.z - fokus.z)
		if ke.length() > JARAK or absf(p.y - sasaran.global_position.y) > 1.6:
			continue
		var beda := angle_difference(yaw, atan2(ke.x, ke.y))
		var kurang := atan2(SELA_TIANG, ke.length()) - absf(beda)
		if kurang > 0.0:
			yaw -= (signf(beda) if beda != 0.0 else 1.0) * minf(kurang, 1.6 * dt)
			perlu_pulih = false

func _jarak_bebas(p: float) -> float:
	var ruang := get_world_3d().direct_space_state
	if ruang == null:
		return JARAK
	var arah := Vector3(sin(yaw) * cos(p), sin(p), cos(yaw) * cos(p))
	var q := PhysicsRayQueryParameters3D.create(fokus, fokus + arah * (JARAK + 0.4))
	q.collision_mask = masker
	q.exclude = abaikan
	var kena := ruang.intersect_ray(q)
	return JARAK if kena.is_empty() else clampf(fokus.distance_to(kena["position"]) - 0.4, 1.4, JARAK)

func putar(dx: float, dy := 0.0) -> void:
	perlu_pulih = false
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
	if sempit:
		if tunda_ikut <= 0.0:
			_ikut_sempit(v, dt)
	elif tunda_ikut <= 0.0 and v.length() > 1.5:
		var belakang := atan2(-v.x, -v.z)
		yaw = lerp_angle(yaw, belakang, 1.0 - exp(-1.2 * dt))
	if tunda_ikut <= 0.0:
		pitch = lerpf(pitch, _pitch_santai(), 1.0 - exp(-2.0 * dt))
	sasaran.yaw_kamera = yaw
	fokus = fokus.lerp(sasaran.posisi_tampil() + Vector3.UP * TINGGI_SASARAN, 1.0 - exp(-10.0 * dt))
	var jarak := _jarak_bebas(pitch)
	if sempit:
		var pitch_mau := pitch
		if jarak < JARAK_LEGA:
			for p: float in PITCH_RENDAH:
				var j := _jarak_bebas(p) if p < pitch else 0.0
				if j > jarak + 0.3:
					jarak = j
					pitch_mau = p
				if jarak >= JARAK_LEGA:
					break
		pitch_kini = lerpf(pitch_kini, pitch_mau, 1.0 - exp(-7.0 * dt))
		jarak = minf(jarak, _jarak_bebas(pitch_kini))
	else:
		pitch_kini = pitch
	var arah := Vector3(sin(yaw) * cos(pitch_kini), sin(pitch_kini), cos(yaw) * cos(pitch_kini))
	jarak_kini = lerpf(jarak_kini, jarak, 1.0 - exp(-(18.0 if jarak < jarak_kini else 3.0) * dt))
	var posisi := fokus + arah * jarak_kini
	var tujuan := Transform3D(Basis(), posisi).looking_at(fokus, Vector3.UP)
	if baur < 1.0:
		baur = minf(baur + dt / lama_baur, 1.0)
		var f := smoothstep(0.0, 1.0, baur)
		global_transform = dari.interpolate_with(tujuan, f)
	else:
		global_transform = tujuan
