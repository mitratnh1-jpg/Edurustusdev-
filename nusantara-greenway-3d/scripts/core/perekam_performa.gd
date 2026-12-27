class_name PerekamPerforma
extends CanvasLayer

const K := LaporanPerforma.K
const KAPASITAS := 108000
const SELANG_HUD := 0.5
const SELANG_SUHU := 2.0
const BERKAS_CSV := "user://laporan_performa.csv"
const BERKAS_TEKS := "user://laporan_performa.txt"
const JUDUL := "Laporan performa Ekspedisi Nusantara"

static var nyala := false
static var aktif: PerekamPerforma

var data: Array = []
var isi := 0
var awal := 0
var awal_lalu := 0
var gambar_ini := -1
var fisika_mulai := 0
var fisika := 0.0
var cpu := 0.0
var race: RaceManager
var trek: TrackBuilder
var merekam := false
var bab := Callable()
var tugas := -1
var hitungan := {}
var waktu := 0.0
var waktu_mulai := 0
var jumlah_bayang := 0
var skala_lalu := 0.0
var benda_lalu := 0.0
var video_lalu := 0.0
var arah_lalu := 0.0
var suhu := -1
var suhu_awal := -1
var suhu_maks := -1
var suhu_berikut := 0.0
var hud_berikut := 0.0
var hud_n := 0
var hud_maks := 0.0
var telat_lalu := Vector2.ZERO
var skrip := 0.0
var hud_ms := 0.0
var hud_cpu := 0.0
var jumlah_lambat := 0
var teks_laporan := ""
var alas: PanelContainer
var label: Label
var tombol_lihat: Button
var layar_laporan: Control
var isi_laporan: Label
var tombol_kirim: Button
var tombol_tutup: Button
var penutup: Penutup
var beku_awal := false

class Penutup:
	extends Node
	var saat := Callable()
	func _init() -> void:
		process_mode = Node.PROCESS_MODE_ALWAYS
		process_physics_priority = 100000
	func _physics_process(_dt: float) -> void:
		saat.call()

static func atur(ya: bool, induk: Node) -> void:
	nyala = ya
	if ya and not is_instance_valid(aktif):
		aktif = PerekamPerforma.new()
		induk.add_child(aktif)
	elif not ya and is_instance_valid(aktif):
		aktif.queue_free()
		aktif = null

static func mulai(r: RaceManager, t: TrackBuilder, sumber_bab := Callable()) -> void:
	if nyala and is_instance_valid(aktif):
		aktif.bab = sumber_bab
		aktif._mulai(r, t)

func _init() -> void:
	name = "PerekamPerforma"
	layer = 118
	process_mode = Node.PROCESS_MODE_ALWAYS
	process_priority = -100000
	process_physics_priority = -100000

func _ready() -> void:
	penutup = Penutup.new()
	penutup.saat = func() -> void: fisika += float(Time.get_ticks_usec() - fisika_mulai) / 1000.0
	add_child(penutup)
	_bangun()
	RenderingServer.frame_pre_draw.connect(_mulai_gambar)
	RenderingServer.frame_post_draw.connect(_selesai_gambar)
	get_viewport().size_changed.connect(_tata)
	_tata()

func _exit_tree() -> void:
	RenderingServer.frame_pre_draw.disconnect(_mulai_gambar)
	RenderingServer.frame_post_draw.disconnect(_selesai_gambar)
	if tugas >= 0:
		WorkerThreadPool.wait_for_task_completion(tugas)
		tugas = -1
	if layar_laporan != null and layar_laporan.visible:
		get_tree().paused = beku_awal
	if aktif == self:
		aktif = null

func _bangun() -> void:
	alas = PanelContainer.new()
	alas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	alas.add_theme_stylebox_override("panel", Tema.gaya(Color(0.03, 0.05, 0.12, 0.82), 10, Tema.GARIS, 1, 0, 12, 6))
	add_child(alas)
	var kolom := VBoxContainer.new()
	kolom.mouse_filter = Control.MOUSE_FILTER_IGNORE
	alas.add_child(kolom)
	label = Label.new()
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.add_theme_font_size_override("font_size", 15)
	label.text = "Perekam performa menyala"
	kolom.add_child(label)
	tombol_lihat = Button.new()
	tombol_lihat.text = "Lihat laporan"
	tombol_lihat.visible = false
	tombol_lihat.focus_mode = Control.FOCUS_NONE
	tombol_lihat.custom_minimum_size = Vector2(190, 52)
	tombol_lihat.add_theme_font_size_override("font_size", 18)
	tombol_lihat.pressed.connect(buka)
	kolom.add_child(tombol_lihat)
	layar_laporan = Control.new()
	layar_laporan.visible = false
	layar_laporan.set_anchors_preset(Control.PRESET_FULL_RECT)
	layar_laporan.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(layar_laporan)
	var gelap := ColorRect.new()
	gelap.color = Color(0.03, 0.05, 0.12, 0.96)
	gelap.set_anchors_preset(Control.PRESET_FULL_RECT)
	gelap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layar_laporan.add_child(gelap)
	var susun := VBoxContainer.new()
	susun.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 20)
	susun.add_theme_constant_override("separation", 10)
	layar_laporan.add_child(susun)
	var baris := HBoxContainer.new()
	baris.alignment = BoxContainer.ALIGNMENT_END
	baris.add_theme_constant_override("separation", 12)
	susun.add_child(baris)
	tombol_kirim = Button.new()
	tombol_kirim.text = "Kirim laporan"
	tombol_kirim.theme_type_variation = "TombolUtama"
	tombol_kirim.pressed.connect(kirim)
	tombol_tutup = Button.new()
	tombol_tutup.text = "Tutup"
	tombol_tutup.pressed.connect(tutup)
	for keadaan in ["normal", "hover", "pressed", "focus"]:
		tombol_tutup.add_theme_stylebox_override(keadaan, Tema.gaya(Color("b91c1c"), 18, Color(1, 1, 1, 0.25), 1, 0, 18, 8))
	for b: Button in [tombol_kirim, tombol_tutup]:
		b.custom_minimum_size = Vector2(170, 56)
		b.add_theme_font_size_override("font_size", 20)
		baris.add_child(b)
	var gulir := ScrollContainer.new()
	gulir.size_flags_vertical = Control.SIZE_EXPAND_FILL
	gulir.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	susun.add_child(gulir)
	isi_laporan = Label.new()
	isi_laporan.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	isi_laporan.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	isi_laporan.add_theme_font_size_override("font_size", 17)
	gulir.add_child(isi_laporan)
	PengawasInput.daftar(layar_laporan, func() -> Control: return tombol_tutup, tutup)

func _tata() -> void:
	var tepi := Tema.aman()
	alas.reset_size()
	alas.position = Vector2(maxf((get_viewport().get_visible_rect().size.x - alas.size.x) * 0.5, tepi.x), 8.0 + tepi.y)

func _mulai(r: RaceManager, t: TrackBuilder) -> void:
	if tugas >= 0:
		return
	race = r
	trek = t
	merekam = true
	isi = 0
	waktu = 0.0
	waktu_mulai = Time.get_ticks_usec()
	jumlah_lambat = 0
	hud_n = 0
	hud_ms = 0.0
	hud_cpu = 0.0
	hud_maks = 0.0
	suhu_berikut = 0.0
	hud_berikut = 0.0
	teks_laporan = ""
	tombol_lihat.visible = false
	_tata()
	if data.is_empty():
		for i in LaporanPerforma.NAMA_KOLOM.size():
			var kolom := PackedFloat32Array()
			kolom.resize(KAPASITAS)
			data.append(kolom)
	suhu = Irama.suhu()
	suhu_awal = suhu
	suhu_maks = suhu
	jumlah_bayang = PetaBayangan.aktif.jumlah_rekam if PetaBayangan.aktif != null else 0
	skala_lalu = get_viewport().scaling_3d_scale
	benda_lalu = Performance.get_monitor(Performance.OBJECT_NODE_COUNT)
	video_lalu = Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)

func _tandai_awal() -> void:
	var g := Engine.get_process_frames()
	if g == gambar_ini:
		return
	gambar_ini = g
	awal_lalu = awal
	awal = Time.get_ticks_usec()
	if merekam and not get_tree().paused and awal_lalu > 0:
		_catat(float(awal - awal_lalu) / 1000.0)
	fisika = 0.0

func _physics_process(_dt: float) -> void:
	_tandai_awal()
	fisika_mulai = Time.get_ticks_usec()

func _process(_dt: float) -> void:
	_tandai_awal()
	_cek_susunan()

func _mulai_gambar() -> void:
	skrip = float(Time.get_ticks_usec() - awal) / 1000.0

func _selesai_gambar() -> void:
	cpu = float(Time.get_ticks_usec() - awal) / 1000.0

func _catat(ms: float) -> void:
	if not is_instance_valid(race) or not is_instance_valid(race.pemain().kart):
		_berhenti()
		return
	var p := race.pemain()
	if race.tahap < RaceManager.Tahap.BERJALAN:
		return
	waktu += ms / 1000.0
	if isi >= KAPASITAS:
		_berhenti()
		return
	var keadaan: Array = bab.call() if bab.is_valid() else []
	if not keadaan.is_empty() and keadaan[2]:
		return
	if not tombol_lihat.visible and (p.selesai or not keadaan.is_empty()):
		tombol_lihat.visible = true
		_tata()
	var nomor := LaporanPerforma.BAB.find(keadaan[0]) if not keadaan.is_empty() else -1
	var kart := p.kart
	var letak: Vector3 = kart.global_position if keadaan.is_empty() else keadaan[1]
	var irama := Irama.catatan()
	var kam := get_viewport().get_camera_3d()
	var arah := kam.global_rotation.y if kam != null else 0.0
	if waktu >= suhu_berikut:
		suhu_berikut = waktu + SELANG_SUHU
		suhu = Irama.suhu()
		suhu_maks = maxi(suhu_maks, suhu)
	var i := isi
	data[K.WAKTU][i] = waktu
	data[K.MS][i] = ms
	data[K.CPU][i] = cpu
	data[K.FISIKA][i] = fisika
	data[K.GPU][i] = irama[2] if irama.size() >= 5 else -1.0
	data[K.GAMBAR][i] = Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
	data[K.SEGITIGA][i] = Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)
	data[K.SEGMEN][i] = float(p.idx * LaporanPerforma.SEGMEN / maxi(trek.jumlah, 1) if nomor < 0 else LaporanPerforma.SEGMEN + nomor)
	data[K.LAJU][i] = kart.kecepatan
	data[K.X][i] = letak.x
	data[K.Y][i] = letak.y
	data[K.Z][i] = letak.z
	data[K.PUTAR][i] = rad_to_deg(absf(angle_difference(arah_lalu, arah))) * 1000.0 / maxf(ms, 1.0) if i > 0 else 0.0
	data[K.PUTARAN][i] = float(p.putaran if nomor < 0 else LaporanPerforma.AWAL_BAB + nomor)
	data[K.KEJADIAN][i] = float(_kejadian(kart))
	data[K.DETAK][i] = irama[0] if irama.size() >= 5 else 0.0
	data[K.SUHU][i] = float(suhu)
	data[K.MUTU][i] = float(KualitasAdaptif.tingkat_efektif())
	data[K.LANGKAH][i] = irama[1] if irama.size() >= 5 else 0.0
	arah_lalu = arah
	isi += 1
	if ms > 1000.0 / _tuju() * LaporanPerforma.LEWAT:
		jumlah_lambat += 1
	_segarkan_hud(ms, irama)

func _tuju() -> float:
	return float(Perangkat.laju_tuju) if Perangkat.laju_tuju > 0 else 60.0

func _kejadian(kart: KartController) -> int:
	var tanda := 0
	var peta := PetaBayangan.aktif
	if peta != null:
		if peta.jumlah_rekam != jumlah_bayang:
			jumlah_bayang = peta.jumlah_rekam
			tanda |= 1
		if peta.petak >= 0 or peta.selaras >= 0:
			tanda |= 2
	var skala := get_viewport().scaling_3d_scale
	if skala != skala_lalu:
		skala_lalu = skala
		tanda |= 4
	if kart.waktu_boost > 0.0:
		tanda |= 8
	if kart.waktu_benturan > 0.0:
		tanda |= 16
	if kart.drift_aktif:
		tanda |= 32
	if PengawasInput.sibuk():
		tanda |= 64
	var benda := Performance.get_monitor(Performance.OBJECT_NODE_COUNT)
	if benda != benda_lalu:
		benda_lalu = benda
		tanda |= 128
	var video := Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)
	if video != video_lalu:
		video_lalu = video
		tanda |= 256
	return tanda

func _segarkan_hud(ms: float, irama: PackedFloat32Array) -> void:
	hud_n += 1
	hud_ms += ms
	hud_cpu += cpu
	hud_maks = maxf(hud_maks, ms)
	if waktu < hud_berikut and hud_berikut - waktu <= SELANG_HUD:
		return
	hud_berikut = waktu + SELANG_HUD
	var i := isi - 1
	var rata := hud_ms / float(hud_n)
	label.text = "%d/dtk  %.1f ms  terlama %.0f  patah %d\nCPU %.1f  skrip %.1f  fisika %.1f  GPU %s  s%02d\nLayar %d Hz%s%s" % [roundi(1000.0 / maxf(rata, 0.01)), rata, hud_maks, jumlah_lambat, hud_cpu / float(hud_n), skrip, fisika, "%.1f" % irama[2] if irama.size() >= 5 and irama[2] >= 0.0 else "-", int(data[K.SEGMEN][i]), roundi(Irama.segar()), " terkunci" if Irama.aktif() else "", "  suhu %d" % suhu if suhu >= 0 else ""] + _teks_jadwal(irama)
	hud_n = 0
	hud_ms = 0.0
	hud_cpu = 0.0
	hud_maks = 0.0
	_tata()

func _teks_jadwal(irama: PackedFloat32Array) -> String:
	if irama.size() < 10:
		return ""
	var gambar := irama[5] - telat_lalu.x
	var telat := irama[6] - telat_lalu.y
	telat_lalu = Vector2(irama[5], irama[6])
	return "\nTelat %d%%  tampil %.0f  batas %.1f  mutu %d%s" % [roundi(100.0 * telat / maxf(gambar, 1.0)), irama[9], irama[8], KualitasAdaptif.TINGKAT_MAKS + 1 - KualitasAdaptif.tingkat_efektif(), "  dorong" if irama[7] > 0.5 else ""]

func _telat_semua() -> String:
	var irama := Irama.catatan()
	return "%.1f%%%s" % [100.0 * irama[6] / maxf(irama[5], 1.0), ", dorong" if irama[7] > 0.5 else ""] if irama.size() >= 10 else "tidak terbaca"

func _info() -> Dictionary:
	var u := get_viewport().get_visible_rect().size
	var jendela := get_window().size
	var skala := get_viewport().scaling_3d_scale
	return {
		"putaran": race.jumlah_putaran if is_instance_valid(race) else 3,
		"versi": str(ProjectSettings.get_setting("application/config/version")),
		"alat": OS.get_model_name() if OS.has_feature("android") else OS.get_name(),
		"gpu": RenderingServer.get_video_adapter_name(),
		"layar": "%.1f" % Irama.segar(),
		"irama": "terkunci layar" if Irama.aktif() else "biasa",
		"ukuran": "%dx%d dari %dx%d" % [roundi(jendela.x * skala), roundi(jendela.y * skala), jendela.x, jendela.y] + ("" if Irama.kanvas() >= 1.0 else ", layar asli %d%%" % roundi(100.0 / Irama.kanvas())) if jendela.x > 0 else "%dx%d" % [u.x, u.y],
		"mutu": "%d dari %d (%s)" % [KualitasAdaptif.TINGKAT_MAKS + 1 - KualitasAdaptif.tingkat_efektif(), KualitasAdaptif.TINGKAT_MAKS + 1, KualitasAdaptif.nama_mode()],
		"telat": _telat_semua(),
		"suhu": "%d > %d" % [suhu_awal, suhu_maks] if suhu_maks >= 0 else "tidak terbaca",
	}

func _berhenti() -> void:
	merekam = false
	tombol_lihat.visible = isi >= LaporanPerforma.SAMPEL_MIN
	_tata()

func susun() -> bool:
	if isi < LaporanPerforma.SAMPEL_MIN or tugas >= 0:
		return false
	var potong: Array = []
	for kolom: PackedFloat32Array in data:
		potong.append(kolom.slice(0, isi))
	hitungan = {"data": potong, "tuju": _tuju(), "info": _info()}
	tugas = WorkerThreadPool.add_task(_hitung.bind(hitungan), false, "laporan performa")
	return true

static func _hitung(h: Dictionary) -> void:
	var hasil := LaporanPerforma.hitung(h["data"], h["tuju"])
	h["teks"] = LaporanPerforma.teks(h["data"], hasil, h["info"])
	LaporanPerforma.csv(h["data"], BERKAS_CSV)
	var f := FileAccess.open(BERKAS_TEKS, FileAccess.WRITE)
	if f != null:
		f.store_string(h["teks"])

func _cek_susunan() -> void:
	if tugas < 0 or not WorkerThreadPool.is_task_completed(tugas):
		return
	WorkerThreadPool.wait_for_task_completion(tugas)
	tugas = -1
	teks_laporan = hitungan["teks"]
	hitungan = {}
	isi_laporan.text = teks_laporan
	tombol_kirim.disabled = false

func buka() -> void:
	if layar_laporan.visible or not susun():
		return
	isi_laporan.text = "Menyusun laporan..."
	tombol_kirim.disabled = true
	tombol_kirim.text = "Kirim laporan"
	layar_laporan.visible = true
	alas.visible = false
	beku_awal = get_tree().paused
	get_tree().paused = true

func tutup() -> void:
	if not layar_laporan.visible:
		return
	layar_laporan.visible = false
	alas.visible = true
	get_tree().paused = beku_awal

func kirim() -> void:
	if not Irama.bagikan(ProjectSettings.globalize_path(BERKAS_CSV), JUDUL, teks_laporan):
		DisplayServer.clipboard_set(teks_laporan)
		tombol_kirim.text = "Tersalin"
