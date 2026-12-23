class_name KameraPerahu
extends KameraJalan

const JARAK_PERAHU := 8.6
const TINGGI_FOKUS := 1.4
const SUDUT_PERAHU := 0.34

static var kurangi_guncang := false

static func tenang() -> bool:
	return kurangi_guncang or AturanGuru.ya("kurangiGerak")

var perahu: Perahu
var guncang_kuat := 0.0
var fov_dasar := 70.0
var siap_fov := false
var tambah_jarak := 0.0
var tambah_sudut := 0.0
var putar_juara := 0.0

func guncang(kuat: float) -> void:
	if not tenang():
		guncang_kuat = maxf(guncang_kuat, clampf(kuat, 0.0, 1.0))

func ikuti_perahu(p: Perahu, awal: Transform3D, arah_yaw: float, durasi := 1.2) -> void:
	perahu = p
	putar_juara = 0.0
	if not siap_fov:
		fov_dasar = fov
		siap_fov = true
	sasaran = null
	sorotan = false
	yaw = arah_yaw
	pitch = SUDUT_PERAHU
	dari = awal
	baur = 0.0
	lama_baur = maxf(durasi, 0.01)
	fokus = p.posisi_tampil() + Vector3.UP * TINGGI_FOKUS
	global_transform = awal

func lepas_kendaraan() -> void:
	perahu = null
	tambah_jarak = 0.0
	tambah_sudut = 0.0
	putar_juara = 0.0
	guncang_kuat = 0.0
	if siap_fov:
		fov = fov_dasar

func _process(dt: float) -> void:
	if sorotan or perahu == null:
		super._process(dt)
		_goyangkan(dt)
		return
	tunda_ikut = maxf(tunda_ikut - dt, 0.0)
	if putar_manual != 0.0:
		putar(putar_manual * 2.2 * dt)
	if angguk_manual != 0.0:
		putar(0.0, angguk_manual * 0.8 * dt)
	var laju := perahu.kecepatan.length()
	if tunda_ikut <= 0.0:
		var belakang := perahu.yaw + PI + putar_juara
		yaw = lerp_angle(yaw, belakang, 1.0 - exp(-(2.6 if laju > 0.6 else 1.0) * dt))
	var fov_mau := fov_dasar + clampf(laju / 16.0, 0.0, 1.0) * 6.0 + (7.0 if perahu.waktu_turbo > 0.0 else 0.0)
	fov = lerpf(fov, fov_mau, 1.0 - exp(-4.0 * dt))
	if tunda_ikut <= 0.0:
		pitch = lerpf(pitch, SUDUT_PERAHU + tambah_sudut, 1.0 - exp(-2.0 * dt))
	perahu.yaw_kamera = yaw
	var depan := perahu.maju() * clampf(laju / 10.0, 0.0, 1.0) * 3.0
	fokus = fokus.lerp(perahu.posisi_tampil() + Vector3.UP * TINGGI_FOKUS + depan, 1.0 - exp(-6.0 * dt))
	var jarak := JARAK_PERAHU + tambah_jarak + clampf(laju / 12.0, 0.0, 1.0) * 2.2
	if perahu.tenggelam:
		jarak += 2.5
	var arah := Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
	var tujuan := Transform3D(Basis(), fokus + arah * jarak).looking_at(fokus, Vector3.UP)
	tujuan.origin += tujuan.basis * _getar(dt)
	if baur < 1.0:
		baur = minf(baur + dt / lama_baur, 1.0)
		global_transform = dari.interpolate_with(tujuan, smoothstep(0.0, 1.0, baur))
	else:
		global_transform = tujuan

func _getar(dt: float) -> Vector3:
	if guncang_kuat <= 0.001:
		return Vector3.ZERO
	var t := Time.get_ticks_msec() * 0.001
	var g := guncang_kuat * guncang_kuat
	guncang_kuat = maxf(guncang_kuat - dt * 2.2, 0.0)
	return Vector3(sin(t * 47.0) * 0.35 * g, sin(t * 59.0 + 1.3) * 0.28 * g, 0.0)

func _goyangkan(dt: float) -> void:
	if guncang_kuat > 0.001:
		global_position += global_basis * _getar(dt)
