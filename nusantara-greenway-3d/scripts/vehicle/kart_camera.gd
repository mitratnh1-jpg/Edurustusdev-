class_name KartCamera
extends Camera3D

var target: KartController
var trek: TrackBuilder
var idx_trek := 0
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
var juara_total := 0.0
var juara_sisa := 0.0

signal intro_selesai

func _init() -> void:
	process_priority = 10

const DI_ATAS_JALAN := 1.7
const RENTANG_TREK := 12
const JAUH_TREK := 14.0
const SUDUT_JUARA := 2.55
const JARAK_JUARA := 5.4
const TINGGI_JUARA := 1.9
const JARAK_INTRO := 8.5
const TINGGI_INTRO := 1.3
const LENGKUNG_INTRO := 2.2

func mulai_intro(durasi: float, pusat: Vector3, sudut_awal: float) -> void:
	intro_total = durasi
	intro_sisa = durasi
	intro_pusat = pusat
	intro_sudut = sudut_awal
	if target != null:
		yaw = target.arah_tampil()
		_pasang_intro(0.0)

func lewati_intro() -> void:
	if intro_sisa > 0.0:
		intro_sisa = 0.0
		global_position = _posisi_ideal()
		_arahkan()
		intro_selesai.emit()

func intro_berjalan() -> bool:
	return intro_sisa > 0.0

func _kurva_intro(u: float) -> float:
	var v := clampf((u - 0.12) / 0.88, 0.0, 1.0)
	return v * v * v * (v * (v * 6.0 - 15.0) + 10.0)

func _pasang_intro(u: float) -> void:
	var e := _kurva_intro(u)
	var pusat := _pusat_kart()
	var sudut := yaw + PI * (1.0 - e)
	var r := lerpf(JARAK_INTRO, jarak, e)
	var h := lerpf(TINGGI_INTRO, tinggi, e) + LENGKUNG_INTRO * sin(PI * e)
	global_position = pusat + Vector3(sin(sudut), 0, cos(sudut)) * r + Vector3.UP * h
	var maju := Vector3(-sin(yaw), 0, -cos(yaw))
	var lihat := (pusat + Vector3.UP * 0.9).lerp(pusat + maju * 3.0 + Vector3.UP * 1.4, e)
	look_at(lihat, Vector3.UP)
	fov = lerpf(52.0, 68.0, e)

func sorot_juara(durasi: float) -> void:
	if KameraPerahu.tenang() or target == null:
		return
	juara_total = durasi
	juara_sisa = durasi

func _pasang_juara(dt: float) -> void:
	juara_sisa = maxf(juara_sisa - dt, 0.0)
	var lewat := juara_total - juara_sisa
	var e := smoothstep(0.0, 1.5, lewat) * smoothstep(0.0, 1.3, juara_sisa)
	yaw = lerp_angle(yaw, target.arah_tampil(), 1.0 - exp(-4.2 * dt))
	var pusat := _pusat_kart()
	var sudut := yaw + SUDUT_JUARA * e
	var biasa := _posisi_ideal() - pusat
	var r := lerpf(Vector2(biasa.x, biasa.z).length(), JARAK_JUARA, e)
	global_position = pusat + Vector3(sin(sudut), 0, cos(sudut)) * r + Vector3.UP * lerpf(biasa.y, TINGGI_JUARA, e)
	var maju := Vector3(-sin(yaw), 0, -cos(yaw))
	look_at((pusat + maju * 3.0 + Vector3.UP * 1.4).lerp(pusat + Vector3.UP * 1.35, e), Vector3.UP)
	fov = lerpf(fov, lerpf(70.0, 56.0, e), 1.0 - exp(-5.0 * dt))

func guncang(jumlah: float) -> void:
	if not KameraPerahu.tenang():
		trauma = minf(trauma + maxf(jumlah, 0.0), 1.0)

func ikuti(kart: KartController) -> void:
	target = kart
	top_level = true
	yaw = kart.heading
	if trek != null:
		idx_trek = trek.indeks_terdekat(kart.global_position)
	global_position = _posisi_ideal()
	_arahkan()

func _pusat_kart() -> Vector3:
	return target.visual.global_position

func _posisi_ideal() -> Vector3:
	var belakang := Vector3(sin(yaw), 0, cos(yaw))
	var pusat := _pusat_kart()
	var tambahan := clampf(target.kecepatan / target.stats.kecepatan_maks, 0.0, 1.4) * 1.6 + tarik_turbo * 1.3
	var hasil := pusat + belakang * (jarak + tambahan) + Vector3.UP * (tinggi - tarik_turbo * 0.35)
	hasil.y = maxf(hasil.y, _jalan_di(hasil) + DI_ATAS_JALAN)
	return hasil

func _jalan_di(p: Vector3) -> float:
	if trek == null or trek.jumlah == 0:
		return -INF
	idx_trek = trek.indeks_terdekat(p, posmod(idx_trek - RENTANG_TREK, trek.jumlah), RENTANG_TREK * 2 + 1)
	var a := trek.titik[idx_trek]
	if Vector2(p.x - a.x, p.z - a.z).length_squared() > JAUH_TREK * JAUH_TREK:
		idx_trek = trek.indeks_terdekat(p)
		return -INF
	return a.y

func _arahkan() -> void:
	var maju := Vector3(-sin(yaw), 0, -cos(yaw))
	var pusat := _pusat_kart()
	look_at(pusat + maju * 3.0 + Vector3.UP * 1.4, Vector3.UP)

func _process(dt: float) -> void:
	if target == null:
		return
	if intro_sisa > 0.0:
		intro_sisa = maxf(intro_sisa - dt, 0.0)
		yaw = target.arah_tampil()
		_pasang_intro(1.0 - intro_sisa / intro_total)
		if intro_sisa <= 0.0:
			global_position = _posisi_ideal()
			_arahkan()
			intro_selesai.emit()
		return
	if juara_sisa > 0.0:
		_pasang_juara(dt)
		return
	yaw = lerp_angle(yaw, target.arah_tampil(), 1.0 - exp(-4.2 * dt))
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
