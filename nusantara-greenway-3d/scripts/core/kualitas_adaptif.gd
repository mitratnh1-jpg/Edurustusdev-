class_name KualitasAdaptif
extends Node

signal bayangan_diganti

enum Mode { OTOMATIS, TINGGI, HEMAT }
enum Laju { DIAM, TENANG, MAIN, IRIT }

const TINGKAT_MAKS := 3
const BERKAS := "user://kualitas.cfg"
const BERKAS_PENGATURAN := "user://pengaturan.cfg"
const TAHAN := 1.0e9
const LAMBAT := 0.0195
const SANGAT_LAMBAT := 0.03
const TERPUTUS := 0.6
const SAMPEL_MIN := 5
const BUANG_TERLAMA := 0.1
const UJI_JENDELA := 0.9
const UJI_TUNGGU := 0.8
const UJI_JEDA := 0.5
const UJI_BEBAN := 1.2
const UJI_SAAT_INTRO := 1.4
const JAGA_JENDELA := 2.0
const JAGA_JEDA := 3.0
const JAGA_AWAL := 2.5
const UNTUNG_MIN := 0.93
const LONGGAR_TERBATAS := 1.25
const TINGKAT_TERBATAS := 2
const SKALA := [1.0, 0.85, 0.72, 0.62]
const PIKSEL_SENTUH := [1.6e6, 1.3e6, 0.95e6, 0.65e6]
const PIKSEL_MEJA := [3.0e6, 2.1e6, 1.5e6, 1.0e6]
const JAUH_BALAP := [80.0, 55.0, 40.0, 25.0]
const JAUH_JALAN := [40.0, 32.0, 26.0, 20.0]
const JAUH_SENTUH := Vector2(50.0, 30.0)

static var mode := Mode.OTOMATIS
static var tingkat := 0
static var aktif: KualitasAdaptif
static var bayangan_dekat := false
static var beban := 1.0
static var pola_bayangan := -1
static var dunia_siap := false

var jeda := TAHAN
var contoh := PackedFloat32Array()
var kumpul := 0.0
var menguji := false
var pernah_uji := false
var ukur_awal := 0.0
var batas := LAMBAT
var lambat_beruntun := 0
var detik_lalu := 0
var laju_kini := -1

static func pasang(induk: Node) -> KualitasAdaptif:
	var k := KualitasAdaptif.new()
	k.name = "KualitasAdaptif"
	induk.add_child(k)
	aktif = k
	dunia_siap = false
	muat()
	return k

static func muat() -> void:
	var cfg := ConfigFile.new()
	tingkat = 0
	if cfg.load(BERKAS) == OK:
		tingkat = clampi(int(cfg.get_value("otomatis", "tingkat", 0)) - 1, 0, TINGKAT_MAKS)
	var atur := ConfigFile.new()
	if atur.load(BERKAS_PENGATURAN) == OK:
		var cadangan := Mode.HEMAT if bool(atur.get_value("grafik", "hemat", false)) else Mode.OTOMATIS
		mode = clampi(int(atur.get_value("grafik", "mode", cadangan)), 0, 2) as Mode

static func simpan() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("otomatis", "tingkat", tingkat)
	cfg.save(BERKAS)

static func tunda(detik: float) -> void:
	if aktif == null:
		return
	aktif.jeda = detik
	aktif._kosongkan()

static func uji(vp: Viewport) -> void:
	terapkan(vp)
	if aktif == null or aktif.pernah_uji or mode != Mode.OTOMATIS or vp == null:
		return
	aktif.pernah_uji = true
	aktif.menguji = true
	aktif.ukur_awal = 0.0
	aktif.jeda = UJI_TUNGGU
	aktif._kosongkan()
	beban = UJI_BEBAN
	terapkan(vp, false)

static func ke_balapan(vp: Viewport) -> void:
	if aktif == null:
		return
	if aktif.menguji and beban > 1.0:
		beban = 1.0
		terapkan(vp, false)
	tunda(UJI_SAAT_INTRO if aktif.menguji else TAHAN)

static func mulai_jaga(detik := JAGA_AWAL) -> void:
	if aktif == null:
		return
	if aktif.menguji:
		aktif._selesai_uji()
	tunda(detik)

func laju_layar() -> int:
	if menguji or not dunia_siap:
		return Laju.MAIN
	if JedaWeb.dijeda:
		return Laju.DIAM
	if (Engine.get_main_loop() as SceneTree).paused:
		return Laju.TENANG
	return Laju.IRIT if mode == Mode.HEMAT else Laju.MAIN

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
	beban = 1.0
	if aktif != null:
		aktif.menguji = false
		aktif.jeda = maxf(aktif.jeda, JAGA_JEDA)
		aktif._kosongkan()
	terapkan(vp)
	if aktif != null:
		aktif.bayangan_diganti.emit()

static func atur_bayangan_dekat(ya: bool, vp: Viewport) -> void:
	if bayangan_dekat == ya:
		return
	bayangan_dekat = ya
	terapkan(vp, false)

static func jauh_bayangan(t: int, sentuh: bool) -> float:
	var jauh: float = (JAUH_JALAN if bayangan_dekat else JAUH_BALAP)[t]
	return minf(jauh, JAUH_SENTUH.y if bayangan_dekat else JAUH_SENTUH.x) if sentuh else jauh

static func terapkan(vp: Viewport, ganti_bayangan := true) -> void:
	if vp == null:
		return
	var t := tingkat_efektif()
	var sentuh := layar_sentuh()
	vp.scaling_3d_scale = beban * skala_gambar(t, vp.get_window().size if vp.get_window() != null else Vector2i(vp.get_visible_rect().size), sentuh)
	vp.mesh_lod_threshold = [1.5, 2.5, 4.0, 6.0][t] if sentuh else [1.0, 1.5, 3.0, 5.0][t]
	vp.msaa_3d = Viewport.MSAA_2X if t <= (0 if sentuh else 1) else Viewport.MSAA_DISABLED
	var pohon := vp.get_tree()
	if pohon == null:
		return
	if ganti_bayangan:
		RenderingServer.directional_shadow_atlas_set_size(2048 if sentuh or t >= 2 else 4096, true)
	for n in pohon.get_nodes_in_group(TouchControls.GRUP_MATAHARI):
		var lampu := n as DirectionalLight3D
		if lampu == null:
			continue
		if ganti_bayangan:
			lampu.shadow_enabled = t < 3
			lampu.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if t == 0 and not sentuh else DirectionalLight3D.SHADOW_ORTHOGONAL
		lampu.directional_shadow_max_distance = jauh_bayangan(t, sentuh)
		pola_bayangan = int(lampu.directional_shadow_mode) if lampu.shadow_enabled else -1
	Vegetasi.terapkan_hemat(pohon, t >= 2)

static func layar_sentuh() -> bool:
	return OS.has_feature("web_android") or OS.has_feature("web_ios") or OS.has_feature("mobile") or (OS.has_feature("web") and DisplayServer.is_touchscreen_available())

static func skala_gambar(t: int, ukuran: Vector2i, sentuh: bool) -> float:
	var batas: float = (PIKSEL_SENTUH if sentuh else PIKSEL_MEJA)[t]
	var piksel := maxf(float(ukuran.x) * float(ukuran.y), 1.0)
	return clampf(minf(SKALA[t], sqrt(batas / piksel)), 0.35, 1.0)

func _saat_ukuran_berubah() -> void:
	terapkan(get_viewport(), false)
	_kosongkan()
	if menguji:
		jeda = maxf(jeda, UJI_JEDA)

func _ready() -> void:
	get_window().size_changed.connect(_saat_ukuran_berubah)
	process_mode = Node.PROCESS_MODE_ALWAYS

func _process(_dt: float) -> void:
	var kini := Time.get_ticks_usec()
	var dt := float(kini - detik_lalu) / 1.0e6
	detik_lalu = kini
	var laju := laju_layar()
	if laju != laju_kini:
		laju_kini = laju
		JedaWeb.laju(laju)
	if mode != Mode.OTOMATIS:
		return
	if not menguji and (get_tree().paused or Engine.time_scale <= 0.0 or not get_window().has_focus()):
		jeda = maxf(jeda, 1.0)
		_kosongkan()
		return
	catat(dt)

func catat(dt: float) -> void:
	if jeda > 0.0:
		jeda -= minf(dt, 0.1)
		return
	if dt > TERPUTUS:
		return
	contoh.append(dt)
	kumpul += dt
	if kumpul < (UJI_JENDELA if menguji else JAGA_JENDELA) or contoh.size() < SAMPEL_MIN:
		return
	var rata := rerata(contoh)
	_kosongkan()
	if menguji:
		_nilai_uji(rata)
	else:
		_nilai_jaga(rata)

static func rerata(isi: PackedFloat32Array) -> float:
	var urut := isi.duplicate()
	urut.sort()
	var n := maxi(1, urut.size() - int(ceil(float(urut.size()) * BUANG_TERLAMA)))
	var jumlah := 0.0
	for i in n:
		jumlah += urut[i]
	return jumlah / float(n)

func _kosongkan() -> void:
	contoh.clear()
	kumpul = 0.0

func _nilai_uji(rata: float) -> void:
	if ukur_awal <= 0.0:
		ukur_awal = rata
	if rata <= LAMBAT:
		_selesai_uji()
	elif tingkat >= TINGKAT_MAKS:
		if rata > ukur_awal * UNTUNG_MIN:
			batas = rata * LONGGAR_TERBATAS
			tingkat = TINGKAT_TERBATAS
		_selesai_uji()
	else:
		tingkat = mini(tingkat + (2 if rata > SANGAT_LAMBAT else 1), TINGKAT_MAKS)
		jeda = UJI_JEDA
		terapkan(get_viewport())

func _selesai_uji() -> void:
	menguji = false
	beban = 1.0
	jeda = JAGA_JEDA
	terapkan(get_viewport())
	simpan()
	bayangan_diganti.emit()

func _nilai_jaga(rata: float) -> void:
	if rata <= batas or tingkat >= TINGKAT_MAKS:
		lambat_beruntun = 0
		return
	lambat_beruntun += 1
	var parah := rata > maxf(SANGAT_LAMBAT, batas * 1.5)
	if lambat_beruntun < 2 and not parah:
		return
	lambat_beruntun = 0
	tingkat = mini(tingkat + (2 if parah else 1), TINGKAT_MAKS)
	jeda = JAGA_JEDA
	terapkan(get_viewport(), false)
	simpan()
