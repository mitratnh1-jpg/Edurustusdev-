class_name TouchControls
extends CanvasLayer

const BERKAS_PENGATURAN := "user://pengaturan.cfg"
const BATAS_ATAS_PX := 96.0

var kontrol: DriveInput
var kanvas: Control
var panel: PanelContainer
var tombol_mode: Button
var label_sensitivitas: Label
var sensitivitas := 1.0
var stik_jari := -1
var stik_pusat := Vector2.ZERO
var stik_posisi := Vector2.ZERO
var jari_gas := -1
var jari_rem := -1
var jari_drift := -1
var tampil := true
const GRUP_MATAHARI := "matahari"

var hemat := false
var tombol_grafik: Button
var tombol_suara: Button
var suara_aktif := true

func pasang(drive: DriveInput) -> void:
	kontrol = drive
	_muat()
	layer = 10
	kanvas = Control.new()
	kanvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	kanvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kanvas.draw.connect(_gambar)
	add_child(kanvas)
	_bangun_bilah_atas()
	get_viewport().size_changed.connect(_tata)
	_tata()

func _skala() -> float:
	var ukuran := get_viewport().get_visible_rect().size
	return clampf(minf(ukuran.x, ukuran.y) / 720.0, 0.6, 1.6)

func _bangun_bilah_atas() -> void:
	panel = PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	panel.offset_left = -580
	panel.offset_top = 10
	panel.offset_right = -10
	var baris := HBoxContainer.new()
	baris.add_theme_constant_override("separation", 6)
	panel.add_child(baris)
	tombol_mode = Button.new()
	tombol_mode.custom_minimum_size = Vector2(120, 56)
	tombol_mode.pressed.connect(_ganti_mode)
	baris.add_child(tombol_mode)
	tombol_grafik = Button.new()
	tombol_grafik.custom_minimum_size = Vector2(110, 56)
	tombol_grafik.pressed.connect(_ganti_grafik)
	baris.add_child(tombol_grafik)
	tombol_suara = Button.new()
	tombol_suara.custom_minimum_size = Vector2(120, 56)
	tombol_suara.pressed.connect(_ganti_suara)
	baris.add_child(tombol_suara)
	var kurang := Button.new()
	kurang.text = "-"
	kurang.custom_minimum_size = Vector2(56, 56)
	kurang.pressed.connect(_ubah_sensitivitas.bind(-0.1))
	baris.add_child(kurang)
	label_sensitivitas = Label.new()
	label_sensitivitas.custom_minimum_size = Vector2(60, 56)
	label_sensitivitas.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label_sensitivitas.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	baris.add_child(label_sensitivitas)
	var tambah := Button.new()
	tambah.text = "+"
	tambah.custom_minimum_size = Vector2(56, 56)
	tambah.pressed.connect(_ubah_sensitivitas.bind(0.1))
	baris.add_child(tambah)
	add_child(panel)
	_segarkan_teks()

func _segarkan_teks() -> void:
	tombol_mode.text = kontrol.nama_mode()
	label_sensitivitas.text = "Sens %.1f" % sensitivitas
	tombol_grafik.text = "Grafik: Hemat" if hemat else "Grafik: Tinggi"
	tombol_suara.text = "Suara: Hidup" if suara_aktif else "Suara: Mati"

func _ganti_mode() -> void:
	kontrol.mode = (kontrol.mode + 1) % 3
	_segarkan_teks()
	_simpan()
	kanvas.queue_redraw()

func _ganti_grafik() -> void:
	hemat = not hemat
	terapkan_grafik(get_viewport(), hemat)
	_segarkan_teks()
	_simpan()

static func terapkan_grafik(vp: Viewport, mode_hemat: bool) -> void:
	vp.scaling_3d_scale = 0.7 if mode_hemat else 1.0
	var pohon := vp.get_tree()
	if pohon == null:
		return
	for n in pohon.get_nodes_in_group(GRUP_MATAHARI):
		var lampu := n as DirectionalLight3D
		if lampu != null:
			lampu.shadow_enabled = not mode_hemat
	Vegetasi.terapkan_hemat(pohon, mode_hemat)

func _ganti_suara() -> void:
	suara_aktif = not suara_aktif
	AudioServer.set_bus_mute(0, not suara_aktif)
	_segarkan_teks()
	_simpan()

func _ubah_sensitivitas(delta: float) -> void:
	sensitivitas = clampf(snappedf(sensitivitas + delta, 0.1), 0.5, 1.5)
	_segarkan_teks()
	_simpan()

func _muat() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(BERKAS_PENGATURAN) != OK:
		return
	sensitivitas = clampf(float(cfg.get_value("kontrol", "sensitivitas", 1.0)), 0.5, 1.5)
	kontrol.mode = clampi(int(cfg.get_value("kontrol", "mode", DriveInput.Mode.AUTO_GAS)), 0, 2)
	hemat = bool(cfg.get_value("grafik", "hemat", false))
	suara_aktif = bool(cfg.get_value("suara", "aktif", true))
	AudioServer.set_bus_mute(0, not suara_aktif)
	terapkan_grafik(get_viewport(), hemat)

func _simpan() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("kontrol", "sensitivitas", sensitivitas)
	cfg.set_value("kontrol", "mode", kontrol.mode)
	cfg.set_value("grafik", "hemat", hemat)
	cfg.set_value("suara", "aktif", suara_aktif)
	cfg.save(BERKAS_PENGATURAN)

func jari_radius_stik() -> float:
	return 92.0 * _skala()

func posisi_tombol(nama: String) -> Vector2:
	var u := get_viewport().get_visible_rect().size
	var s := _skala()
	match nama:
		"gas":
			return Vector2(u.x - 130.0 * s, u.y - 150.0 * s)
		"rem":
			return Vector2(u.x - 300.0 * s, u.y - 100.0 * s)
		"drift":
			return Vector2(u.x - 300.0 * s, u.y - 235.0 * s)
	return Vector2.ZERO

func radius_tombol(nama: String) -> float:
	var s := _skala()
	return (84.0 if nama == "gas" else 62.0) * s

func _tata() -> void:
	if kanvas:
		kanvas.queue_redraw()

func _di_dalam(nama: String, p: Vector2) -> bool:
	return p.distance_to(posisi_tombol(nama)) <= radius_tombol(nama) * 1.25

func _input(event: InputEvent) -> void:
	if kontrol == null:
		return
	if event is InputEventScreenTouch:
		var e := event as InputEventScreenTouch
		if e.pressed:
			_sentuh_turun(e.index, e.position)
		else:
			_sentuh_naik(e.index)
	elif event is InputEventScreenDrag:
		var d := event as InputEventScreenDrag
		if d.index == stik_jari:
			stik_posisi = d.position
			_hitung_stik()
			kanvas.queue_redraw()

func _sentuh_turun(indeks: int, p: Vector2) -> void:
	if p.y < BATAS_ATAS_PX and p.x > get_viewport().get_visible_rect().size.x - 460.0:
		return
	if jari_gas == -1 and _di_dalam("gas", p):
		jari_gas = indeks
		kontrol.touch_throttle = 1.0
	elif jari_rem == -1 and _di_dalam("rem", p):
		jari_rem = indeks
		kontrol.touch_brake = 1.0
	elif jari_drift == -1 and _di_dalam("drift", p):
		jari_drift = indeks
		kontrol.touch_drift = true
	elif stik_jari == -1 and p.x < get_viewport().get_visible_rect().size.x * 0.5:
		stik_jari = indeks
		stik_pusat = p
		stik_posisi = p
		_hitung_stik()
	kanvas.queue_redraw()

func _sentuh_naik(indeks: int) -> void:
	if indeks == stik_jari:
		stik_jari = -1
		kontrol.touch_steer = 0.0
	if indeks == jari_gas:
		jari_gas = -1
		kontrol.touch_throttle = 0.0
	if indeks == jari_rem:
		jari_rem = -1
		kontrol.touch_brake = 0.0
	if indeks == jari_drift:
		jari_drift = -1
		kontrol.touch_drift = false
	kanvas.queue_redraw()

func _hitung_stik() -> void:
	var r := jari_radius_stik()
	var dx := clampf((stik_posisi.x - stik_pusat.x) / r, -1.0, 1.0)
	var kurva := signf(dx) * pow(absf(dx), 1.4)
	if absf(dx) < 0.08:
		kurva = 0.0
	kontrol.touch_steer = clampf(kurva * sensitivitas, -1.0, 1.0)

func _gambar() -> void:
	if not tampil or kontrol == null:
		return
	var s := _skala()
	if stik_jari != -1:
		var r := jari_radius_stik()
		kanvas.draw_circle(stik_pusat, r, Color(1, 1, 1, 0.16))
		kanvas.draw_arc(stik_pusat, r, 0.0, TAU, 48, Color(1, 1, 1, 0.55), 3.0)
		var knob := stik_pusat + Vector2(clampf(stik_posisi.x - stik_pusat.x, -r, r), 0.0)
		kanvas.draw_circle(knob, 34.0 * s, Color(1, 1, 1, 0.65))
	else:
		var u := get_viewport().get_visible_rect().size
		var p := Vector2(150.0 * s, u.y - 130.0 * s)
		kanvas.draw_arc(p, jari_radius_stik(), 0.0, TAU, 48, Color(1, 1, 1, 0.25), 3.0)
		kanvas.draw_circle(p, 34.0 * s, Color(1, 1, 1, 0.25))
	var manual := kontrol.mode == DriveInput.Mode.MANUAL
	_tombol("gas", "GAS", Color("22c55e"), jari_gas != -1, 1.0 if manual else 0.25)
	_tombol("rem", "REM", Color("ef4444"), jari_rem != -1, 1.0)
	_tombol("drift", "DRIFT", Color("f59e0b"), jari_drift != -1, 1.0)

func _tombol(nama: String, teks: String, warna: Color, ditekan: bool, tembus: float) -> void:
	var p := posisi_tombol(nama)
	var r := radius_tombol(nama)
	var isi := warna
	isi.a = (0.75 if ditekan else 0.4) * tembus
	kanvas.draw_circle(p, r, isi)
	var garis := Color(1, 1, 1, 0.8 * tembus)
	kanvas.draw_arc(p, r, 0.0, TAU, 40, garis, 4.0)
	var font := ThemeDB.fallback_font
	var ukuran := int(26.0 * _skala())
	var lebar := font.get_string_size(teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran).x
	kanvas.draw_string(font, p + Vector2(-lebar / 2.0, ukuran * 0.35), teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran, Color(1, 1, 1, tembus))
