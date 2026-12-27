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
const FOV_JUARA := 56.0
const JARAK_INTRO := 8.5
const TINGGI_INTRO := 1.3
const LENGKUNG_INTRO := 2.2
const KEJAR := 12.1
const KEJAR_ARAH := 4.35
const PEGAS_TINGGI := 13.0
const LOMPAT_JAUH := 8.0

var tinggi_halus := INF
var laju_tinggi := 0.0
var pusat_y := 0.0
var ideal_lalu := Vector3.INF
var letak_ikut := Vector3.ZERO
var arah_lalu := 0.0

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

func _pasang_juara(dt: float) -> float:
	juara_sisa = maxf(juara_sisa - dt, 0.0)
	var lewat := juara_total - juara_sisa
	var e := smoothstep(0.0, 1.8, lewat) * smoothstep(0.0, 1.8, juara_sisa)
	var pusat := _pusat_kart()
	var biasa := letak_ikut - pusat
	var sudut := atan2(biasa.x, biasa.z) + SUDUT_JUARA * e
	var r := lerpf(Vector2(biasa.x, biasa.z).length(), JARAK_JUARA, e)
	global_position = pusat + Vector3(sin(sudut), 0, cos(sudut)) * r + Vector3.UP * lerpf(biasa.y, TINGGI_JUARA, e)
	var maju := Vector3(-sin(yaw), 0, -cos(yaw))
	look_at((pusat + maju * 3.0 + Vector3.UP * 1.4).lerp(pusat + Vector3.UP * 1.35, e), Vector3.UP)
	return e

func guncang(jumlah: float) -> void:
	if not KameraPerahu.tenang():
		trauma = minf(trauma + maxf(jumlah, 0.0), 1.0)

func ikuti(kart: KartController) -> void:
	target = kart
	top_level = true
	yaw = kart.heading
	if trek != null:
		idx_trek = trek.indeks_terdekat(kart.global_position)
	tinggi_halus = INF
	ideal_lalu = Vector3.INF
	global_position = _posisi_ideal()
	_arahkan()

func _pusat_kart() -> Vector3:
	var p := target.visual.global_position
	if tinggi_halus != INF:
		p.y = tinggi_halus
	return p

func _ratakan_tinggi(dt: float) -> void:
	var y := target.visual.global_position.y
	if tinggi_halus == INF or absf(y - tinggi_halus) > LOMPAT_JAUH or dt <= 0.0:
		tinggi_halus = y
		laju_tinggi = 0.0
	else:
		var laju := (y - pusat_y) / dt
		var bagi := ceili(dt / 0.017)
		var h := dt / bagi
		for i in bagi:
			var tuju := pusat_y + laju * h * float(i + 1)
			laju_tinggi += ((tuju - tinggi_halus) * PEGAS_TINGGI * PEGAS_TINGGI + (laju - laju_tinggi) * 2.0 * PEGAS_TINGGI) * h
			tinggi_halus += laju_tinggi * h
	pusat_y = y

func _kejar(beda_lalu: float, geser: float, kuat: float, dt: float) -> float:
	var tinggal := geser / maxf(kuat * dt, 0.0001)
	return -tinggal + (beda_lalu + tinggal) * exp(-kuat * dt)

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
	var arah := trek.teruskan(idx_trek)
	var datar := Vector2(arah.x, arah.z).normalized()
	var maju := Vector2(p.x - a.x, p.z - a.z).dot(datar)
	var b := trek.titik[posmod(idx_trek + (1 if maju >= 0.0 else -1), trek.jumlah)]
	return lerpf(a.y, b.y, clampf(absf(maju) / maxf(Vector2(b.x - a.x, b.z - a.z).length(), 0.01), 0.0, 1.0))

func _arahkan() -> void:
	var maju := Vector3(-sin(yaw), 0, -cos(yaw))
	var pusat := _pusat_kart()
	look_at(pusat + maju * 3.0 + Vector3.UP * 1.4, Vector3.UP)

func _process(dt: float) -> void:
	if target == null:
		return
	_ratakan_tinggi(dt)
	if intro_sisa > 0.0:
		intro_sisa = maxf(intro_sisa - dt, 0.0)
		yaw = target.arah_tampil()
		_pasang_intro(1.0 - intro_sisa / intro_total)
		if intro_sisa <= 0.0:
			global_position = _posisi_ideal()
			_arahkan()
			intro_selesai.emit()
		return
	var arah := target.arah_tampil()
	if ideal_lalu == Vector3.INF:
		arah_lalu = arah
	yaw = arah + _kejar(angle_difference(arah_lalu, yaw), angle_difference(arah_lalu, arah), KEJAR_ARAH, dt)
	arah_lalu = arah
	var ideal := _posisi_ideal()
	if ideal_lalu == Vector3.INF or ideal.distance_squared_to(ideal_lalu) > LOMPAT_JAUH * LOMPAT_JAUH:
		ideal_lalu = ideal
	if juara_sisa <= 0.0:
		letak_ikut = global_position
	var sisa := letak_ikut - ideal_lalu
	var geser := ideal - ideal_lalu
	letak_ikut = ideal + Vector3(_kejar(sisa.x, geser.x, KEJAR, dt), _kejar(sisa.y, geser.y, KEJAR, dt), _kejar(sisa.z, geser.z, KEJAR, dt))
	ideal_lalu = ideal
	var sorot := 0.0
	if juara_sisa > 0.0:
		sorot = _pasang_juara(dt)
	else:
		global_position = letak_ikut
		_arahkan()
	_terapkan_guncang(dt)
	var rasio := clampf(target.kecepatan / target.stats.kecepatan_maks, 0.0, 1.5)
	var turbo := target.waktu_boost > 0.0
	tarik_turbo = lerpf(tarik_turbo, 1.0 if turbo else 0.0, 1.0 - exp(-(7.0 if turbo else 2.5) * dt))
	var sasaran := lerpf(68.0 + 8.0 * rasio + 12.0 * tarik_turbo, FOV_JUARA, sorot)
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
