class_name TouchControls
extends CanvasLayer

signal pulih
signal petunjuk

const BERKAS_PENGATURAN := "user://pengaturan.cfg"
const LEBAR_TOMBOL := 208
const LAMA_MACET := 3.0
const LAJU_MACET := 1.2
const LAMA_TAWAR := 8.0
const TOMBOL := {"gas": [Istilah.GAS, Color("16a34a")], "rem": [Istilah.REM, Color("dc2626")], "drift": [Istilah.SELIP, Color("d97706")]}

var kontrol: DriveInput
var kanvas: Control
var stik: StikSentuh
var tombol_sentuh := {}
var rupa_tombol := {}
var lapis_atur: CanvasLayer
var panel: PanelContainer
var tombol_atur: Button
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
var tombol_musik: Button
var tombol_tokoh: Button
var tombol_guncang: Button
var tombol_rekam: Button
var tombol_pulih: Button
var tombol_jeda: Button
var layar_jeda: Jeda
var label_lancar: Label
var boleh_pulih := Callable()
var laju_kart := Callable()
var tombol_macet: Button
var tombol_petunjuk: Button
const BATAS_LENCANA := 114.0

var lencana: PanelContainer
var label_jalur: Label
var boleh_petunjuk := Callable()
var lama_macet := 0.0
var sisa_tawar := 0.0
var suara_aktif := true
var lingkup_atur: Dictionary = {}
static var pemilik: TouchControls
static var daerah_tombol := Rect2()
static var daerah_panel := Rect2()
static var daerah_macet := Rect2()
static var daerah_petunjuk := Rect2()

static func di_pengaturan(p: Vector2) -> bool:
	return daerah_tombol.has_point(p) or daerah_petunjuk.has_point(p) or daerah_panel.has_point(p) or daerah_macet.has_point(p)

func pasang(drive: DriveInput) -> void:
	kontrol = drive
	pemilik = self
	_muat()
	layer = 10
	kanvas = Control.new()
	kanvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	kanvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(kanvas)
	stik = StikSentuh.new()
	kanvas.add_child(stik)
	for nama: String in TOMBOL:
		var t := Control.new()
		t.mouse_filter = Control.MOUSE_FILTER_IGNORE
		t.draw.connect(_gambar_tombol.bind(nama, t))
		kanvas.add_child(t)
		tombol_sentuh[nama] = t
	_bangun_bilah_atas()
	get_viewport().size_changed.connect(_tata)
	if is_instance_valid(PengawasInput.aktif):
		PengawasInput.aktif.alat_ganti.connect(_segarkan)
	_tata()

func _skala() -> float:
	var ukuran := get_viewport().get_visible_rect().size
	return clampf(minf(ukuran.x, ukuran.y) / 720.0, 0.6, 1.6)

func _bangun_bilah_atas() -> void:
	lapis_atur = CanvasLayer.new()
	lapis_atur.layer = 25
	lapis_atur.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(lapis_atur)
	tombol_atur = Button.new()
	tombol_atur.custom_minimum_size = Vector2(60, 60)
	tombol_atur.focus_mode = Control.FOCUS_NONE
	tombol_atur.tooltip_text = "Pengaturan"
	var bulat := Tema.gaya(Tema.MALAM, 30, Color(1, 1, 1, 0.35), 2, 6, 0, 0)
	for keadaan in ["normal", "hover", "pressed"]:
		tombol_atur.add_theme_stylebox_override(keadaan, bulat)
	tombol_atur.draw.connect(_gambar_atur)
	tombol_atur.pressed.connect(_buka_atur)
	Tema.hidupkan(tombol_atur)
	lapis_atur.add_child(tombol_atur)
	tombol_petunjuk = Button.new()
	tombol_petunjuk.custom_minimum_size = Vector2(60, 60)
	tombol_petunjuk.focus_mode = Control.FOCUS_NONE
	tombol_petunjuk.tooltip_text = "Petunjuk"
	tombol_petunjuk.visible = false
	for keadaan in ["normal", "hover", "pressed"]:
		tombol_petunjuk.add_theme_stylebox_override(keadaan, bulat)
	tombol_petunjuk.draw.connect(_gambar_petunjuk)
	tombol_petunjuk.pressed.connect(func() -> void: petunjuk.emit())
	Tema.hidupkan(tombol_petunjuk)
	lapis_atur.add_child(tombol_petunjuk)
	lencana = PanelContainer.new()
	lencana.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lencana.add_theme_stylebox_override("panel", Tema.gaya(Tema.MALAM, 13, Tema.GARIS, 1, 4, 10, 2))
	var isi_lencana := HBoxContainer.new()
	isi_lencana.add_theme_constant_override("separation", 6)
	isi_lencana.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lencana.add_child(isi_lencana)
	var puncak := Control.new()
	puncak.custom_minimum_size = Vector2(26, 15)
	puncak.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	puncak.mouse_filter = Control.MOUSE_FILTER_IGNORE
	puncak.draw.connect(func() -> void: JalurEkspedisi.gambar_puncak(puncak, Rect2(Vector2.ZERO, puncak.size), JalurEkspedisi.kini))
	isi_lencana.add_child(puncak)
	label_jalur = Label.new()
	label_jalur.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label_jalur.size_flags_vertical = Control.SIZE_FILL
	label_jalur.add_theme_font_size_override("font_size", 15)
	label_jalur.mouse_filter = Control.MOUSE_FILTER_IGNORE
	isi_lencana.add_child(label_jalur)
	lapis_atur.add_child(lencana)
	segarkan_jalur()
	get_tree().process_frame.connect(_segarkan_petunjuk)
	panel = PanelContainer.new()
	panel.visible = false
	lapis_atur.add_child(panel)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 12)
	panel.add_child(kolom)
	kolom.add_child(Tema.judul_kuno("Pengaturan", 28))
	tombol_mode = Button.new()
	tombol_mode.visible = false
	kolom.add_child(tombol_mode)
	tombol_grafik = Button.new()
	tombol_grafik.pressed.connect(_ganti_grafik)
	tombol_suara = Button.new()
	tombol_suara.pressed.connect(_ganti_suara)
	tombol_pulih = Button.new()
	tombol_pulih.text = Istilah.PULIH
	tombol_pulih.pressed.connect(_pulihkan)
	tombol_jeda = Button.new()
	tombol_jeda.text = Istilah.JEDA
	tombol_jeda.pressed.connect(_jeda)
	tombol_musik = Button.new()
	tombol_musik.pressed.connect(_ganti_musik)
	tombol_guncang = Button.new()
	tombol_guncang.pressed.connect(_ganti_guncang)
	tombol_tokoh = Button.new()
	tombol_tokoh.pressed.connect(_ganti_tokoh)
	tombol_rekam = Button.new()
	tombol_rekam.visible = Perangkat.seluler()
	tombol_rekam.pressed.connect(_ganti_rekam)
	for b: Button in [tombol_jeda, tombol_pulih, tombol_grafik, tombol_guncang, tombol_suara, tombol_musik, tombol_tokoh, tombol_rekam]:
		b.custom_minimum_size = Vector2(LEBAR_TOMBOL, 58)
		b.focus_mode = Control.FOCUS_NONE
		b.add_theme_font_size_override("font_size", 20)
		Tema.hidupkan(b)
	var atas := HBoxContainer.new()
	atas.add_theme_constant_override("separation", 10)
	for b: Button in [tombol_jeda, tombol_pulih]:
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		atas.add_child(b)
	kolom.add_child(atas)
	for pasang: Array in [[tombol_grafik, tombol_guncang], [tombol_suara, tombol_musik], [tombol_tokoh, tombol_rekam]]:
		var jajar := HBoxContainer.new()
		jajar.add_theme_constant_override("separation", 10)
		for b: Button in pasang:
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			jajar.add_child(b)
		kolom.add_child(jajar)
	var baris := HBoxContainer.new()
	baris.add_theme_constant_override("separation", 10)
	kolom.add_child(baris)
	var kurang := Button.new()
	kurang.text = "-"
	kurang.pressed.connect(_ubah_sensitivitas.bind(-0.1))
	baris.add_child(kurang)
	label_sensitivitas = Label.new()
	label_sensitivitas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	label_sensitivitas.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label_sensitivitas.add_theme_font_size_override("font_size", 19)
	label_sensitivitas.add_theme_color_override("font_color", Tema.TINTA)
	baris.add_child(label_sensitivitas)
	var tambah := Button.new()
	tambah.text = "+"
	tambah.pressed.connect(_ubah_sensitivitas.bind(0.1))
	baris.add_child(tambah)
	for b: Button in [kurang, tambah]:
		b.custom_minimum_size = Vector2(58, 58)
		b.focus_mode = Control.FOCUS_NONE
		b.add_theme_font_size_override("font_size", 26)
		Tema.hidupkan(b)
	label_lancar = Label.new()
	label_lancar.add_theme_font_size_override("font_size", 15)
	label_lancar.add_theme_color_override("font_color", Tema.TINTA_MUDA)
	label_lancar.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label_lancar.visible = OS.has_feature("mobile")
	kolom.add_child(label_lancar)
	tombol_macet = Button.new()
	tombol_macet.custom_minimum_size = Vector2(290, 60)
	tombol_macet.focus_mode = Control.FOCUS_NONE
	tombol_macet.theme_type_variation = "TombolEmas"
	tombol_macet.add_theme_font_size_override("font_size", 21)
	tombol_macet.visible = false
	tombol_macet.pressed.connect(func() -> void:
		_tawarkan(false)
		pulih.emit())
	Tema.hidupkan(tombol_macet)
	lapis_atur.add_child(tombol_macet)
	lingkup_atur = PengawasInput.daftar(panel, func() -> Control: return tombol_jeda, _buka_atur, false)
	layar_jeda = Jeda.new()
	lapis_atur.add_child(layar_jeda)
	_segarkan_teks()

func segarkan_jalur() -> void:
	label_jalur.text = JalurEkspedisi.nama().trim_prefix("Jalur ")
	lencana.reset_size()
	for c in lencana.find_children("*", "Control", true, false):
		(c as Control).queue_redraw()
	_tata()

func _segarkan_petunjuk() -> void:
	if panel == null or not is_inside_tree():
		return
	lencana.visible = not panel.visible and not PengawasInput.sibuk()
	var ya: bool = lencana.visible and boleh_petunjuk.is_valid() and boleh_petunjuk.call()
	if ya and Input.is_action_just_pressed("petunjuk"):
		petunjuk.emit()
	if ya == tombol_petunjuk.visible:
		return
	tombol_petunjuk.visible = ya
	daerah_petunjuk = Rect2(tombol_petunjuk.position, tombol_petunjuk.size).grow(8.0) if ya else Rect2()

func _gambar_petunjuk() -> void:
	var c := tombol_petunjuk.size / 2.0
	Tema.teks_tengah(tombol_petunjuk, c, "?", 36, Tema.EMAS)
	Tema.lencana_tombol(tombol_petunjuk, c + Vector2(0, 26), PengawasInput.petunjuk("petunjuk"), 16)

func _tawarkan(ya: bool) -> void:
	lama_macet = 0.0
	sisa_tawar = LAMA_TAWAR if ya else 0.0
	tombol_macet.visible = ya
	if ya:
		var tombol := PengawasInput.petunjuk("reset")
		tombol_macet.text = Istilah.PULIH + ("  (%s)" % tombol if tombol != "" else "")
		tombol_macet.reset_size()
		_tata()
	else:
		daerah_macet = Rect2()

func _process(dt: float) -> void:
	if tombol_macet == null or not laju_kart.is_valid():
		return
	var boleh: bool = tampil and not panel.visible and boleh_pulih.is_valid() and boleh_pulih.call()
	var laju := absf(float(laju_kart.call())) if boleh else 0.0
	if tombol_macet.visible:
		sisa_tawar -= dt
		if not boleh or sisa_tawar <= 0.0 or laju > LAJU_MACET * 4.0:
			_tawarkan(false)
		return
	var menekan := kontrol.throttle > 0.3 or kontrol.brake > 0.3
	lama_macet = lama_macet + dt if boleh and menekan and laju < LAJU_MACET else 0.0
	if lama_macet > LAMA_MACET:
		_tawarkan(true)

func _pulihkan() -> void:
	_buka_atur()
	pulih.emit()

func _jeda() -> void:
	_buka_atur()
	layar_jeda.mulai()

func buka_lewat_tombol() -> void:
	if layar_jeda.visible:
		layar_jeda.lanjutkan()
		return
	if not panel.visible:
		_fokus_atur(true)
	_buka_atur()

func _fokus_atur(ya: bool) -> void:
	lingkup_atur["wajib"] = ya
	for b: Button in panel.find_children("*", "Button", true, false):
		b.focus_mode = Control.FOCUS_ALL if ya else Control.FOCUS_NONE

func _gambar_atur() -> void:
	var c := tombol_atur.size / 2.0
	if panel.visible:
		tombol_atur.draw_circle(c, 27.0, Color("dc2626"), true, -1.0, true)
		for t: float in [-1.0, 1.0]:
			tombol_atur.draw_line(c + Vector2(-9, -9 * t), c + Vector2(9, 9 * t), Color.WHITE, 4.0, true)
		return
	for i in 3:
		var y := c.y + float(i - 1) * 10.0
		var x: float = c.x + [5.0, -5.0, 3.0][i]
		tombol_atur.draw_line(Vector2(c.x - 13.0, y), Vector2(c.x + 13.0, y), Color(1, 1, 1, 0.85), 2.5, true)
		tombol_atur.draw_circle(Vector2(x, y), 4.5, Tema.EMAS, true, -1.0, true)

func _buka_atur() -> void:
	panel.visible = not panel.visible
	tombol_atur.queue_redraw()
	if panel.visible:
		tombol_pulih.visible = tampil and boleh_pulih.is_valid() and boleh_pulih.call()
		label_lancar.text = KualitasAdaptif.teks_kelancaran()
		panel.reset_size()
		_tata()
		Tema.muncul(panel, 0.92, 0.2)
	else:
		daerah_panel = Rect2()
		_fokus_atur(false)

func _exit_tree() -> void:
	if pemilik != self:
		return
	daerah_tombol = Rect2()
	daerah_panel = Rect2()
	daerah_macet = Rect2()
	daerah_petunjuk = Rect2()

func _segarkan_teks() -> void:
	tombol_mode.text = kontrol.nama_mode()
	kontrol.kepekaan = sensitivitas
	label_sensitivitas.text = "Setir %.1f" % sensitivitas
	tombol_grafik.text = KualitasAdaptif.nama_mode()
	tombol_suara.text = "Suara: Hidup" if suara_aktif else "Suara: Mati"
	tombol_musik.text = "Musik: Hidup" if PemutarMusik.nyala else "Musik: Mati"
	tombol_tokoh.text = "Suara tokoh: Hidup" if Ucapan.nyala else "Suara tokoh: Mati"
	tombol_rekam.text = "Uji performa: Hidup" if PerekamPerforma.nyala else "Uji performa: Mati"
	tombol_guncang.text = "Guncangan: Mati" if KameraPerahu.kurangi_guncang else "Guncangan: Hidup"

func _ganti_mode() -> void:
	kontrol.mode = DriveInput.Mode.MANUAL
	_segarkan_teks()
	_simpan()
	_segarkan()

func _ganti_grafik() -> void:
	KualitasAdaptif.atur_mode((KualitasAdaptif.mode + 1) % KualitasAdaptif.Mode.size(), get_viewport())
	hemat = KualitasAdaptif.mode == KualitasAdaptif.Mode.HEMAT
	_segarkan_teks()
	_simpan()

func _ganti_suara() -> void:
	suara_aktif = not suara_aktif
	AudioServer.set_bus_mute(0, not suara_aktif)
	Ucapan.hentikan()
	_segarkan_teks()
	_simpan()

func _ganti_musik() -> void:
	PemutarMusik.nyala = not PemutarMusik.nyala
	_segarkan_teks()
	_simpan()

func _ganti_tokoh() -> void:
	Ucapan.nyala = not Ucapan.nyala
	Ucapan.hentikan()
	_segarkan_teks()
	_simpan()

func _ganti_rekam() -> void:
	PerekamPerforma.atur(not PerekamPerforma.nyala, get_tree().root)
	_segarkan_teks()
	_simpan()

func _ganti_guncang() -> void:
	KameraPerahu.kurangi_guncang = not KameraPerahu.kurangi_guncang
	_segarkan_teks()
	_simpan()

func _ubah_sensitivitas(delta: float) -> void:
	sensitivitas = clampf(snappedf(sensitivitas + delta, 0.1), 0.5, 1.5)
	_segarkan_teks()
	_simpan()

func _muat() -> void:
	var cfg := ConfigFile.new()
	KameraPerahu.kurangi_guncang = JedaWeb.kurangi_gerak()
	if cfg.load(BERKAS_PENGATURAN) != OK:
		return
	sensitivitas = clampf(float(cfg.get_value("kontrol", "sensitivitas", 1.0)), 0.5, 1.5)
	kontrol.mode = DriveInput.Mode.MANUAL
	hemat = bool(cfg.get_value("grafik", "hemat", false))
	var cadangan := KualitasAdaptif.Mode.HEMAT if hemat else KualitasAdaptif.Mode.OTOMATIS
	KualitasAdaptif.mode = clampi(int(cfg.get_value("grafik", "mode", cadangan)), 0, KualitasAdaptif.Mode.size() - 1) as KualitasAdaptif.Mode
	suara_aktif = bool(cfg.get_value("suara", "aktif", true))
	AudioServer.set_bus_mute(0, not suara_aktif)
	PemutarMusik.nyala = bool(cfg.get_value("suara", "musik", true))
	Ucapan.nyala = bool(cfg.get_value("suara", "tokoh", true))
	KameraPerahu.kurangi_guncang = bool(cfg.get_value("kamera", "tenang", KameraPerahu.kurangi_guncang))
	if Perangkat.seluler():
		PerekamPerforma.atur(bool(cfg.get_value("grafik", "rekam", false)), get_tree().root)
	KualitasAdaptif.terapkan(get_viewport())

func _simpan() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("kontrol", "sensitivitas", sensitivitas)
	cfg.set_value("kontrol", "mode", kontrol.mode)
	cfg.set_value("grafik", "hemat", KualitasAdaptif.mode == KualitasAdaptif.Mode.HEMAT)
	cfg.set_value("grafik", "mode", KualitasAdaptif.mode)
	cfg.set_value("grafik", "rekam", PerekamPerforma.nyala)
	cfg.set_value("suara", "aktif", suara_aktif)
	cfg.set_value("suara", "musik", PemutarMusik.nyala)
	cfg.set_value("suara", "tokoh", Ucapan.nyala)
	cfg.set_value("kamera", "tenang", KameraPerahu.kurangi_guncang)
	cfg.save(BERKAS_PENGATURAN)

func jari_radius_stik() -> float:
	return 92.0 * _skala()

func posisi_tombol(nama: String) -> Vector2:
	var u := get_viewport().get_visible_rect().size
	var s := _skala()
	var kanan := u.x - Tema.aman().z
	match nama:
		"gas":
			return Vector2(kanan - 130.0 * s, u.y - 150.0 * s)
		"rem":
			return Vector2(kanan - 300.0 * s, u.y - 100.0 * s)
		"drift":
			return Vector2(kanan - 300.0 * s, u.y - 245.0 * s)
	return Vector2.ZERO

func radius_tombol(nama: String) -> float:
	var s := _skala()
	return (84.0 if nama == "gas" else 62.0) * s

func _tata() -> void:
	if kanvas:
		_segarkan()
	if tombol_atur == null:
		return
	var u := get_viewport().get_visible_rect().size
	var aman := Tema.aman()
	tombol_atur.position = Vector2(u.x - 74.0 - aman.z, 12.0 + aman.y)
	tombol_atur.size = Vector2(60, 60)
	daerah_tombol = Rect2(tombol_atur.position, tombol_atur.size).grow(10.0)
	tombol_petunjuk.position = tombol_atur.position - Vector2(80, 0)
	tombol_petunjuk.size = Vector2(60, 60)
	if daerah_petunjuk.has_area():
		daerah_petunjuk = Rect2(tombol_petunjuk.position, tombol_petunjuk.size).grow(8.0)
	lencana.position = Vector2(u.x - 14.0 - aman.z - lencana.get_combined_minimum_size().x, 77.0 + aman.y)
	if tombol_macet != null and tombol_macet.visible:
		tombol_macet.position = Vector2((u.x - tombol_macet.size.x) * 0.5, u.y - 236.0 * _skala() - tombol_macet.size.y - aman.w)
		daerah_macet = Rect2(tombol_macet.position, tombol_macet.size).grow(8.0)
	if panel != null and panel.visible:
		panel.position = Vector2(u.x - panel.size.x - 14.0 - aman.z, 84.0 + aman.y)
		daerah_panel = Rect2(panel.position, panel.size).grow(8.0)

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
			_segarkan()
		elif not d.index in [stik_jari, jari_gas, jari_rem, jari_drift]:
			_sentuh_turun(d.index, d.position)

func kemudi(ya: bool) -> void:
	tampil = ya
	if not ya:
		lepas_sentuhan()
	_segarkan()

func lepas_sentuhan() -> void:
	for jari: int in [stik_jari, jari_gas, jari_rem, jari_drift]:
		if jari != -1:
			_sentuh_naik(jari)

func _notification(apa: int) -> void:
	if kontrol != null and apa in [NOTIFICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_WINDOW_FOCUS_OUT]:
		lepas_sentuhan()

func _sentuh_turun(indeks: int, p: Vector2) -> void:
	_sentuh_naik(indeks)
	if not tampil or di_pengaturan(p):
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
	_segarkan()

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
	_segarkan()

func _hitung_stik() -> void:
	var r := jari_radius_stik()
	var dx := clampf((stik_posisi.x - stik_pusat.x) / r, -1.0, 1.0)
	var kurva := signf(dx) * pow(absf(dx), 1.4)
	if absf(dx) < 0.08:
		kurva = 0.0
	kontrol.touch_steer = clampf(kurva * sensitivitas, -1.0, 1.0)

func _ditekan(nama: String) -> bool:
	match nama:
		"gas":
			return jari_gas != -1
		"rem":
			return jari_rem != -1
	return jari_drift != -1

func _segarkan() -> void:
	if stik == null or kontrol == null or not is_inside_tree():
		return
	stik.visible = tampil
	for nama: String in tombol_sentuh:
		(tombol_sentuh[nama] as Control).visible = tampil
	if not tampil:
		return
	var s := _skala()
	var r := jari_radius_stik()
	if stik_jari != -1:
		stik.atur(stik_pusat, r, Vector2(clampf(stik_posisi.x - stik_pusat.x, -r, r), 0.0), 36.0 * s, true)
	else:
		stik.atur(Vector2(150.0 * s + Tema.aman().x, get_viewport().get_visible_rect().size.y - 130.0 * s), r, Vector2.ZERO, 36.0 * s, false)
	for nama: String in tombol_sentuh:
		var t := tombol_sentuh[nama] as Control
		t.position = posisi_tombol(nama)
		var rupa := [radius_tombol(nama), _ditekan(nama), PengawasInput.petunjuk(nama)]
		if rupa != rupa_tombol.get(nama):
			rupa_tombol[nama] = rupa
			t.queue_redraw()

func _gambar_tombol(nama: String, t: Control) -> void:
	var r := radius_tombol(nama)
	Tema.bulatan(t, Vector2.ZERO, r, TOMBOL[nama][1], _ditekan(nama))
	Tema.teks_tengah(t, Vector2.ZERO, TOMBOL[nama][0], int((30.0 if nama == "gas" else 23.0) * _skala()))
	Tema.lencana_tombol(t, Vector2(0, r * 0.6), PengawasInput.petunjuk(nama), int(18.0 * _skala()))
