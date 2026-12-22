class_name KualitasAdaptif
extends Node

enum Mode { OTOMATIS, TINGGI, HEMAT }

const TINGKAT_MAKS := 3
const JENDELA := 2.0
const JEDA_AWAL := 3.0
const FPS_MIN := 48.0
const BERKAS := "user://kualitas.cfg"
const TAHAN := 1.0e9

static var mode := Mode.OTOMATIS
static var tingkat := 0
static var aktif: KualitasAdaptif

var jeda := TAHAN
var kumpul := 0.0
var bingkai := 0

static func pasang(induk: Node) -> KualitasAdaptif:
	var k := KualitasAdaptif.new()
	k.name = "KualitasAdaptif"
	induk.add_child(k)
	aktif = k
	var cfg := ConfigFile.new()
	if cfg.load(BERKAS) == OK:
		tingkat = clampi(int(cfg.get_value("otomatis", "tingkat", 0)), 0, TINGKAT_MAKS)
	return k

static func tunda(detik: float) -> void:
	if aktif == null:
		return
	aktif.jeda = detik
	aktif.kumpul = 0.0
	aktif.bingkai = 0

static func nama_mode() -> String:
	match mode:
		Mode.TINGGI:
			return "Grafik: Tinggi"
		Mode.HEMAT:
			return "Grafik: Hemat"
	return "Grafik: Otomatis"

static func tingkat_efektif() -> int:
	match mode:
		Mode.TINGGI:
			return 0
		Mode.HEMAT:
			return TINGKAT_MAKS
	return tingkat

static func atur_mode(m: int, vp: Viewport) -> void:
	mode = m as Mode
	if aktif != null:
		aktif.jeda = maxf(aktif.jeda, JEDA_AWAL)
		aktif.kumpul = 0.0
		aktif.bingkai = 0
	terapkan(vp)

static func terapkan(vp: Viewport, ganti_bayangan := true) -> void:
	if vp == null:
		return
	var t := tingkat_efektif()
	vp.scaling_3d_scale = [1.0, 0.85, 0.72, 0.62][t]
	var pohon := vp.get_tree()
	if pohon == null:
		return
	for n in pohon.get_nodes_in_group(TouchControls.GRUP_MATAHARI):
		var lampu := n as DirectionalLight3D
		if lampu == null:
			continue
		if ganti_bayangan:
			lampu.shadow_enabled = t < 3
			lampu.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if t == 0 else DirectionalLight3D.SHADOW_ORTHOGONAL
		lampu.directional_shadow_max_distance = [80.0, 55.0, 40.0, 25.0][t]
	Vegetasi.terapkan_hemat(pohon, t >= 2)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

func _process(dt: float) -> void:
	if mode != Mode.OTOMATIS or tingkat >= TINGKAT_MAKS:
		return
	var pohon := get_tree()
	if pohon.paused or Engine.time_scale <= 0.0 or not get_window().has_focus():
		jeda = maxf(jeda, 1.0) if jeda < TAHAN else jeda
		kumpul = 0.0
		bingkai = 0
		return
	if jeda > 0.0:
		jeda -= dt
		return
	kumpul += dt
	bingkai += 1
	if kumpul < JENDELA:
		return
	var fps := float(bingkai) / kumpul
	kumpul = 0.0
	bingkai = 0
	if fps < FPS_MIN:
		tingkat += 1
		jeda = JEDA_AWAL
		terapkan(get_viewport(), false)
		var cfg := ConfigFile.new()
		cfg.set_value("otomatis", "tingkat", tingkat)
		cfg.save(BERKAS)
