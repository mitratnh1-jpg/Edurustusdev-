class_name KualitasAdaptif
extends Node

signal bayangan_diganti

enum Mode { OTOMATIS, TINGGI, HEMAT, RENDAH }
enum Laju { DIAM, TENANG, MAIN, IRIT, RENDAH, PENUH }

const TINGKAT_MAKS := 4
const TINGKAT_HEMAT := 3
const BERKAS := "user://kualitas.cfg"
const BERKAS_PENGATURAN := "user://pengaturan.cfg"
const TAHAN := 1.0e9
const LAMBAT := 0.0195
const LONGGAR_IRAMA := 1.12
const TINGKAT_IRAMA := 1
const SANGAT_LAMBAT := 0.03
const TERPUTUS := 0.6
const SAMPEL_MIN := 5
const BUANG_TERLAMA := 0.1
const UJI_JENDELA := 0.9
const UJI_TUNGGU := 0.8
const UJI_JEDA := 0.5
const UJI_BEBAN := 1.2
const UJI_BEBAN_SENTUH := 1.45
const UJI_SAAT_INTRO := 1.4
const JAGA_JENDELA := 1.3
const JAGA_JEDA := 3.0
const JAGA_AWAL := 2.5
const UNTUNG_MIN := 0.93
const PATAH := 0.04
const PATAH_BANYAK := 5
const TELAT_BANYAK := 0.1
const TELAT_GAMBAR_MIN := 40.0
const TINGKAT_TELAT := 2
const JENDELA_CATATAN := 5.0
const LAMA_FINIS := 12.0
const TAHAN_LAJU := 1500
const LONGGAR_TERBATAS := 1.25
const TINGKAT_TERBATAS := 2
const SKALA := [1.0, 0.85, 0.72, 0.62, 0.5]
const PIKSEL_SENTUH := [1.6e6, 1.3e6, 0.95e6, 0.65e6, 0.4e6]
const PIKSEL_MEJA := [3.0e6, 2.1e6, 1.5e6, 1.0e6, 0.6e6]
const JAUH_BALAP := [80.0, 55.0, 40.0, 25.0, 25.0]
const JAUH_JALAN := [40.0, 32.0, 26.0, 20.0, 20.0]
const ENERGI_SATU_LINTASAN := 2.3
const ENERGI_BENDA := 1.3
const JAUH_SENTUH := Vector2(50.0, 30.0)

static var mode := Mode.OTOMATIS
static var tingkat := 0
static var aktif: KualitasAdaptif
static var bayangan_dekat := false
static var beban := 1.0
static var pola_bayangan := -1
static var dunia_siap := false
static var paksa_sentuh := false

var jeda := TAHAN
var contoh := PackedFloat32Array()
var kumpul := 0.0
var menguji := false
var pernah_uji := false
var ukur_awal := 0.0
var batas := LAMBAT
var lambat_beruntun := 0
var telat_beruntun := 0
var telat_awal := Vector2(-1.0, -1.0)
var detik_lalu := 0
var laju_kini := -1
var laju_penuh_sampai := 0
var jeda_lalu := false
var hitung_gambar := 0
var hitung_waktu := 0.0
var hitung_lama := 0.0
var kelancaran := Vector2.ZERO
var sesudah_finis := Vector3.ZERO
var finis_waktu := 0.0
var finis_gambar := 0
var finis_lama := 0.0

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
		mode = clampi(int(atur.get_value("grafik", "mode", cadangan)), 0, Mode.size() - 1) as Mode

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
	beban = beban_uji()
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
	if (Engine.get_main_loop() as SceneTree).paused and not PanelKuis.sedang_bergerak():
		return Laju.TENANG
	if tingkat_efektif() >= TINGKAT_MAKS:
		return Laju.RENDAH
	if mode == Mode.HEMAT:
		return Laju.IRIT
	return Laju.PENUH if mode == Mode.TINGGI or (tingkat == 0 and not layar_sentuh()) else Laju.MAIN

static func nama_mode() -> String:
	match mode:
		Mode.TINGGI:
			return "Grafik: Tinggi"
		Mode.HEMAT:
			return "Grafik: Hemat"
		Mode.RENDAH:
			return "Grafik: Rendah"
	return "Grafik: Otomatis"

static func tingkat_efektif() -> int:
	match mode:
		Mode.TINGGI:
			return 0
		Mode.HEMAT:
			return TINGKAT_HEMAT
		Mode.RENDAH:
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
	vp.mesh_lod_threshold = [1.5, 2.5, 4.0, 6.0, 9.0][t] if sentuh else [1.0, 1.5, 3.0, 5.0, 8.0][t]
	vp.msaa_3d = Viewport.MSAA_2X if t <= (0 if sentuh else 1) else Viewport.MSAA_DISABLED
	if ganti_bayangan:
		BahanAlam.ringankan(t >= TINGKAT_MAKS)
	var pohon := vp.get_tree()
	if pohon == null:
		return
	if ganti_bayangan:
		RenderingServer.directional_shadow_atlas_set_size(2048 if sentuh or t >= 2 else 4096, true)
	var peta := pakai_peta() and t < TINGKAT_MAKS
	for n in pohon.get_nodes_in_group(TouchControls.GRUP_MATAHARI):
		var lampu := n as DirectionalLight3D
		if lampu == null:
			continue
		if ganti_bayangan:
			lampu.shadow_enabled = t < 3 and not pakai_peta()
			lampu.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if t == 0 and not sentuh else DirectionalLight3D.SHADOW_ORTHOGONAL
		lampu.directional_shadow_max_distance = jauh_bayangan(t, sentuh)
		lampu.light_energy = energi_dasar(lampu) * kali_matahari(lampu)
		peta = peta and not lampu.shadow_enabled
		PetaBayangan.terangi(1.0 if lampu.shadow_enabled else ENERGI_SATU_LINTASAN / ENERGI_BENDA)
		pola_bayangan = int(lampu.directional_shadow_mode) if lampu.shadow_enabled else (-2 if BahanAlam.ringan else -1)
	if PetaBayangan.aktif != null:
		PetaBayangan.aktif.balap = not bayangan_dekat
		PetaBayangan.aktif.atur(peta, t)
	Vegetasi.terapkan_hemat(pohon, t)

static func pakai_peta() -> bool:
	return layar_sentuh() or tingkat_efektif() >= 3

static func kali_matahari(lampu: DirectionalLight3D) -> float:
	return 1.0 if lampu.shadow_enabled else ENERGI_BENDA

static func energi_dasar(lampu: DirectionalLight3D) -> float:
	if not lampu.has_meta("energi_dasar"):
		lampu.set_meta("energi_dasar", lampu.light_energy)
	return float(lampu.get_meta("energi_dasar"))

static func layar_sentuh() -> bool:
	return paksa_sentuh or OS.has_feature("web_android") or OS.has_feature("web_ios") or OS.has_feature("mobile") or (OS.has_feature("web") and DisplayServer.is_touchscreen_available())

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
	Irama.ukur(true)
	process_mode = Node.PROCESS_MODE_ALWAYS

func _input(_event: InputEvent) -> void:
	laju_penuh_sampai = Time.get_ticks_msec() + TAHAN_LAJU

func _tahan_laju(laju: int, kini: int) -> int:
	var dijeda := get_tree().paused
	if dijeda and not jeda_lalu:
		laju_penuh_sampai = maxi(laju_penuh_sampai, kini + TAHAN_LAJU)
	jeda_lalu = dijeda
	if laju == Laju.TENANG and kini < laju_penuh_sampai:
		return Laju.RENDAH if tingkat_efektif() >= TINGKAT_MAKS else Laju.MAIN
	return laju

func _process(_dt: float) -> void:
	var kini := Time.get_ticks_usec()
	var dt := float(kini - detik_lalu) / 1.0e6
	detik_lalu = kini
	var laju := _tahan_laju(laju_layar(), Time.get_ticks_msec())
	if laju != laju_kini:
		laju_kini = laju
		JedaWeb.laju(laju)
		Perangkat.terapkan_laju(laju)
	if not get_tree().paused:
		_catat_kelancaran(dt)
	if mode != Mode.OTOMATIS:
		return
	if not menguji and (get_tree().paused or Engine.time_scale <= 0.0 or not get_window().has_focus()):
		jeda = maxf(jeda, 1.0)
		_kosongkan()
		return
	catat(dt)

static func mulai_finis() -> void:
	if aktif == null:
		return
	aktif.finis_waktu = LAMA_FINIS
	aktif.finis_gambar = 0
	aktif.finis_lama = 0.0

func _catat_finis(dt: float) -> void:
	finis_waktu -= dt
	finis_gambar += 1
	finis_lama = maxf(finis_lama, dt)
	if finis_waktu <= 0.0:
		sesudah_finis = Vector3(float(finis_gambar) / (LAMA_FINIS - finis_waktu), finis_lama * 1000.0, Irama.segar())

func _catat_kelancaran(dt: float) -> void:
	if menguji or not dunia_siap or dt > TERPUTUS * 5.0:
		return
	if finis_waktu > 0.0:
		_catat_finis(dt)
	hitung_gambar += 1
	hitung_waktu += dt
	hitung_lama = maxf(hitung_lama, dt)
	if hitung_waktu >= JENDELA_CATATAN:
		kelancaran = Vector2(float(hitung_gambar) / hitung_waktu, hitung_lama * 1000.0)
		hitung_gambar = 0
		hitung_waktu = 0.0
		hitung_lama = 0.0

static func teks_kelancaran() -> String:
	if aktif == null or aktif.kelancaran.x <= 0.0:
		return "Kelancaran: belum terukur"
	var teks := "Kelancaran: %d gambar/detik, terlama %d ms (mutu %d dari %d%s)" % [roundi(aktif.kelancaran.x), roundi(aktif.kelancaran.y), TINGKAT_MAKS + 1 - tingkat_efektif(), TINGKAT_MAKS + 1, _teks_layar(Irama.segar())]
	if aktif.sesudah_finis.x > 0.0:
		teks += "\nSesudah finis: %d gambar/detik, terlama %d ms%s" % [roundi(aktif.sesudah_finis.x), roundi(aktif.sesudah_finis.y), _teks_layar(aktif.sesudah_finis.z)]
	return teks

static func _teks_layar(segar: float) -> String:
	return ", layar %d Hz%s" % [roundi(segar), " terkunci" if Irama.aktif() else ""] if segar >= 1.0 else ""

static func banyak_patah(isi: PackedFloat32Array) -> bool:
	var n := 0
	for dt in isi:
		n += int(dt > PATAH)
	return n >= PATAH_BANYAK

func catat(dt: float) -> void:
	if jeda > 0.0:
		jeda -= minf(dt, 0.1)
		return
	if dt > TERPUTUS:
		return
	if telat_awal.x < 0.0:
		telat_awal = Irama.jumlah_telat()
	contoh.append(dt)
	kumpul += dt
	if kumpul < (UJI_JENDELA if menguji else JAGA_JENDELA) or contoh.size() < SAMPEL_MIN:
		return
	var rata := rerata(contoh)
	if not menguji and banyak_patah(contoh):
		rata = maxf(rata, batas * 1.01)
	var telat := bagian_telat(telat_awal, Irama.jumlah_telat())
	_kosongkan()
	if menguji:
		_nilai_uji(rata)
	else:
		_nilai_jaga(rata)
		_nilai_telat(telat)

static func bagian_telat(awal: Vector2, kini: Vector2) -> float:
	var gambar := kini.x - awal.x
	return (kini.y - awal.y) / gambar if awal.x >= 0.0 and gambar >= TELAT_GAMBAR_MIN else 0.0

func _nilai_telat(bagian: float) -> void:
	telat_beruntun = telat_beruntun + 1 if bagian > TELAT_BANYAK else 0
	if telat_beruntun < 2 or jeda > 0.0 or tingkat >= TINGKAT_TELAT:
		return
	telat_beruntun = 0
	tingkat += 1
	jeda = JAGA_JEDA
	terapkan(get_viewport(), false)
	simpan()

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
	telat_awal = Vector2(-1.0, -1.0)

static func beban_uji() -> float:
	return UJI_BEBAN_SENTUH if layar_sentuh() and tingkat < 2 else UJI_BEBAN

static func turun(langkah: int) -> int:
	return mini(tingkat + langkah, TINGKAT_HEMAT if tingkat < TINGKAT_HEMAT else TINGKAT_MAKS)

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
		tingkat = turun(2 if rata > SANGAT_LAMBAT else 1)
		if beban > 1.0:
			beban = beban_uji()
		jeda = UJI_JEDA
		terapkan(get_viewport())

func _selesai_uji() -> void:
	menguji = false
	beban = 1.0
	jeda = JAGA_JEDA
	terapkan(get_viewport())
	simpan()
	bayangan_diganti.emit()

static func batas_laju(dasar: float, laju: int) -> float:
	if laju <= 0:
		return dasar
	var pas := LONGGAR_IRAMA / float(laju)
	if Perangkat.bisa_diperlambat(laju):
		return minf(dasar, pas)
	return maxf(dasar, pas)

func _nilai_jaga(rata: float) -> void:
	_putuskan(rata, Perangkat.laju_tuju if Perangkat.seluler() else 0)

func _putuskan(rata: float, laju: int) -> void:
	var tenggat := batas_laju(batas, laju)
	if rata <= tenggat or (tingkat >= TINGKAT_MAKS and rata <= batas):
		lambat_beruntun = 0
		return
	lambat_beruntun += 1
	var parah := rata > maxf(SANGAT_LAMBAT, maxf(batas, tenggat) * 1.5)
	if lambat_beruntun < 2 and not parah:
		return
	lambat_beruntun = 0
	if rata <= batas and tingkat >= TINGKAT_IRAMA:
		Perangkat.irama = 1
		Perangkat.terapkan_laju(Perangkat.kelas_laju)
		jeda = JAGA_JEDA
		return
	if tingkat >= TINGKAT_MAKS:
		return
	tingkat = turun(2 if parah else 1)
	jeda = JAGA_JEDA
	terapkan(get_viewport(), false)
	simpan()
