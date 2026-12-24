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
const JARI_KAMERA := 0.25
const JARAK_DEKAT := 0.12
const JARAK_SESAK := 2.4
const JARAK_TUBUH := 0.85
const TUNGGU_SESAK := 0.5
const JARAK_BALIK := 2.2
const BATAS_STIK := 0.6
const MASKER := 1 | (1 << 5) | (1 << (Penghalang.LAPIS - 1)) | (1 << (Penghalang.LAPIS_KAMERA - 1))
const SELA_LENSA := 0.05
const LEBAR_BENDA := 0.7
const WAKTU_DUGA := 0.3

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
var masker := MASKER
var sempit := false
var pitch_kini := SUDUT_TURUN
var perlu_pulih := false
var lama_diam := 0.0
var abaikan: Array[RID] = []
var tiang: Callable
var ruang: Callable
var goyang: Callable
var kini_ruang := {}
var lama_sesak := 0.0
var yaw_stik := 0.0
var stik_tahan := Vector2.ZERO
var bola := SphereShape3D.new()
var yaw_lalu := 0.0
var laju_yaw := 0.0

func ikuti(k: KarakterJalan, awal: Transform3D, arah_yaw: float, durasi := 1.2) -> void:
	lepas_kendaraan()
	sasaran = k
	sorotan = false
	sempit = false
	abaikan = []
	tiang = Callable()
	ruang = Callable()
	goyang = Callable()
	kini_ruang = {}
	stik_tahan = Vector2.ZERO
	if k.visual != null:
		k.visual.visible = true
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
		if kini_ruang.get("tutup", false) and stik_tahan == Vector2.ZERO and perlu_pulih and jarak_kini < JARAK_BALIK and sasaran.arah_masuk != Vector2.ZERO:
			stik_tahan = sasaran.arah_masuk
			yaw_stik = yaw
		if stik_tahan != Vector2.ZERO:
			yaw = lerp_angle(yaw, atan2(-v.x, -v.z), 1.0 - exp(-7.0 * dt))
			return
		yaw = lerp_angle(yaw, atan2(-v.x, -v.z), 1.0 - exp(-1.2 * (1.0 - smoothstep(deg_to_rad(80.0), deg_to_rad(130.0), beda)) * dt))
		return
	lama_diam += dt
	if not perlu_pulih:
		_hindari_tiang(dt)
	if lama_diam > TUNGGU_PULIH and not perlu_pulih:
		_cari_lega(dt)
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
	return _jarak_ruang(ruang, arah)

func _jarak_ruang(isi: PhysicsDirectSpaceState3D, arah: Vector3) -> float:
	var bagian := _sapu(isi, fokus, arah * JARAK)
	if bagian > 0.0:
		return maxf(bagian * JARAK - SELA_LENSA, JARAK_DEKAT)
	return maxf(_jarak_sinar(isi, fokus, arah) - JARI_KAMERA, JARAK_DEKAT)

func _sapu(isi: PhysicsDirectSpaceState3D, asal: Vector3, gerak: Vector3) -> float:
	bola.radius = JARI_KAMERA
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = bola
	q.transform = Transform3D(Basis(), asal)
	q.motion = gerak
	q.collision_mask = masker
	q.exclude = abaikan
	return isi.cast_motion(q)[0]

func _jarak_sinar(isi: PhysicsDirectSpaceState3D, asal: Vector3, arah: Vector3) -> float:
	var q := PhysicsRayQueryParameters3D.create(asal, asal + arah * JARAK)
	q.collision_mask = masker
	q.exclude = abaikan
	var kena := isi.intersect_ray(q)
	return JARAK if kena.is_empty() else asal.distance_to(kena["position"])

func _jarak_duga(v: Vector3, dt: float) -> float:
	laju_yaw = lerpf(laju_yaw, clampf(angle_difference(yaw_lalu, yaw) / maxf(dt, 0.001), -4.0, 4.0), 1.0 - exp(-12.0 * dt))
	yaw_lalu = yaw
	if absf(laju_yaw) < 0.15 and v.length_squared() < 1.0:
		return JARAK
	var isi := get_world_3d().direct_space_state
	var y := yaw + laju_yaw * WAKTU_DUGA
	var asal := fokus + v * WAKTU_DUGA
	if isi == null or _sapu(isi, fokus, asal - fokus) < 0.99:
		return JARAK
	return maxf(_sapu(isi, asal, Vector3(sin(y) * cos(pitch_kini), sin(pitch_kini), cos(y) * cos(pitch_kini)) * JARAK) * JARAK, JARAK_DEKAT)

func _jaga_fokus(kepala: Vector3) -> void:
	var isi := get_world_3d().direct_space_state
	var gerak := fokus - kepala
	if isi != null and gerak.length_squared() > 0.0004:
		fokus = kepala + gerak * _sapu(isi, kepala, gerak)

func _benda_lebar(arah: Vector3, jarak: float) -> bool:
	var isi := get_world_3d().direct_space_state
	var sisi := arah.cross(Vector3.UP).normalized() * LEBAR_BENDA / 2.0
	return minf(_jarak_sinar(isi, fokus + sisi, arah), _jarak_sinar(isi, fokus - sisi, arah)) < jarak + LEBAR_BENDA

func _di_bawah_atap(jarak: float, p: float) -> float:
	var atap: float = kini_ruang.get("atap", INF)
	return jarak if atap == INF or p <= 0.0 else minf(jarak, maxf((atap - fokus.y) / sin(p), JARAK_DEKAT))

func _cari_lega(dt: float) -> void:
	lama_sesak = lama_sesak + dt if kini_ruang.get("tutup", false) and jarak_kini < JARAK_SESAK else 0.0
	if lama_sesak < TUNGGU_SESAK:
		return
	var asal := yaw
	var terbaik := jarak_kini + 0.3
	var arah := 0.0
	for g: float in [0.25, -0.25, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]:
		yaw = asal + g
		var j := _di_bawah_atap(_jarak_bebas(PITCH_RENDAH[0]), PITCH_RENDAH[0])
		if j > terbaik + 0.4:
			terbaik = j
			arah = g
	yaw = asal + signf(arah) * minf(absf(arah), 2.0 * dt)
	if arah != 0.0:
		perlu_pulih = false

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
	if stik_tahan != Vector2.ZERO and (sasaran.arah_masuk == Vector2.ZERO or absf(stik_tahan.angle_to(sasaran.arah_masuk)) > BATAS_STIK):
		stik_tahan = Vector2.ZERO
	sasaran.yaw_kamera = yaw if stik_tahan == Vector2.ZERO else yaw_stik
	var mau_fokus := sasaran.posisi_tampil() + Vector3.UP * TINGGI_SASARAN
	fokus = mau_fokus if sempit and fokus.distance_squared_to(mau_fokus) > 6.0 else fokus.lerp(mau_fokus, 1.0 - exp(-10.0 * dt))
	_jaga_fokus(mau_fokus)
	kini_ruang = ruang.call(fokus) if ruang.is_valid() else {}
	var tutup: bool = kini_ruang.get("tutup", false)
	var jarak := _di_bawah_atap(_jarak_bebas(pitch), pitch)
	if sempit:
		var pitch_mau := pitch
		if jarak < JARAK_LEGA:
			for p: float in PITCH_RENDAH:
				var j := _di_bawah_atap(_jarak_bebas(p), p) if p < pitch else 0.0
				if j > jarak + 0.3:
					jarak = j
					pitch_mau = p
				if jarak >= JARAK_LEGA:
					break
		pitch_kini = lerpf(pitch_kini, pitch_mau, 1.0 - exp(-7.0 * dt))
		jarak = minf(jarak, _di_bawah_atap(_jarak_bebas(pitch_kini), pitch_kini))
	else:
		pitch_kini = pitch
	var arah := Vector3(sin(yaw) * cos(pitch_kini), sin(pitch_kini), cos(yaw) * cos(pitch_kini))
	var duga := minf(jarak, _jarak_duga(v, dt))
	jarak_kini = lerpf(jarak_kini, duga, 1.0 - exp(-((18.0 if jarak < jarak_kini else 9.0) if duga < jarak_kini else 3.0) * dt))
	if jarak < jarak_kini and (tutup or sempit or _benda_lebar(arah, jarak)):
		jarak_kini = jarak
	var posisi := fokus + arah * jarak_kini
	var tujuan := Transform3D(Basis(), posisi).looking_at(fokus, Vector3.UP)
	sasaran.visual.visible = jarak_kini > JARAK_TUBUH
	if ruang.is_valid():
		if goyang.is_valid() and float(kini_ruang.get("dalam", 0.0)) > 0.0:
			tujuan = tujuan.interpolate_with(goyang.call(tujuan), kini_ruang["dalam"])
	if baur < 1.0:
		baur = minf(baur + dt / lama_baur, 1.0)
		var f := smoothstep(0.0, 1.0, baur)
		global_transform = dari.interpolate_with(tujuan, f)
	else:
		global_transform = tujuan
