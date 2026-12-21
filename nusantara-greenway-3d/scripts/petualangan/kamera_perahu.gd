class_name KameraPerahu
extends KameraJalan

const JARAK_PERAHU := 8.6
const TINGGI_FOKUS := 1.4
const SUDUT_PERAHU := 0.34

var perahu: Perahu

func ikuti_perahu(p: Perahu, awal: Transform3D, arah_yaw: float, durasi := 1.2) -> void:
	perahu = p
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

func _process(dt: float) -> void:
	if sorotan or perahu == null:
		super._process(dt)
		return
	tunda_ikut = maxf(tunda_ikut - dt, 0.0)
	if putar_manual != 0.0:
		putar(putar_manual * 2.2 * dt)
	var laju := perahu.kecepatan.length()
	if tunda_ikut <= 0.0 and laju > 0.6:
		var belakang := perahu.yaw + PI
		yaw = lerp_angle(yaw, belakang, 1.0 - exp(-1.6 * dt))
	if tunda_ikut <= 0.0:
		pitch = lerpf(pitch, SUDUT_PERAHU, 1.0 - exp(-2.0 * dt))
	perahu.yaw_kamera = yaw
	var depan := perahu.maju() * clampf(laju / 7.0, 0.0, 1.0) * 2.5
	fokus = fokus.lerp(perahu.posisi_tampil() + Vector3.UP * TINGGI_FOKUS + depan, 1.0 - exp(-6.0 * dt))
	var jarak := JARAK_PERAHU + clampf(laju / 7.0, 0.0, 1.0) * 1.6
	var arah := Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
	var tujuan := Transform3D(Basis(), fokus + arah * jarak).looking_at(fokus, Vector3.UP)
	if baur < 1.0:
		baur = minf(baur + dt / lama_baur, 1.0)
		global_transform = dari.interpolate_with(tujuan, smoothstep(0.0, 1.0, baur))
	else:
		global_transform = tujuan
