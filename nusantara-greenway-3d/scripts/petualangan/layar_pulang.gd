class_name LayarPulang
extends CanvasLayer

signal ditutup

const LEBAR_MAKS := 980.0
const SKALA_TEGAK := 1.45

var latar: ColorRect
var kotak: PanelContainer
var badan: VBoxContainer
var gulung: ScrollContainer
var tombol_x: Button
var fokus: Control
var saat_tutup: Callable
var kata_tengah: Label
var terbuka := false

func _ready() -> void:
	layer = 14
	kata_tengah = Tema.judul("", 32, Color("fde68a"))
	kata_tengah.set_anchors_preset(Control.PRESET_FULL_RECT)
	kata_tengah.offset_left = 60
	kata_tengah.offset_right = -60
	kata_tengah.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kata_tengah.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	kata_tengah.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	kata_tengah.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(kata_tengah)
	get_viewport().size_changed.connect(_ukur)

func kata(teks: String, ukuran := 32) -> void:
	kata_tengah.text = teks
	kata_tengah.add_theme_font_size_override("font_size", ukuran)
	kata_tengah.modulate.a = 0.0
	create_tween().tween_property(kata_tengah, "modulate:a", 1.0, 0.5)

func buka(judul: String, tutup := Callable()) -> void:
	_bersihkan()
	saat_tutup = tutup
	terbuka = true
	latar = ColorRect.new()
	latar.color = Color(0.01, 0.03, 0.1, 0.62)
	latar.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(latar)
	kotak = PanelContainer.new()
	latar.add_child(kotak)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 10)
	kotak.add_child(kolom)
	var kepala := HBoxContainer.new()
	kepala.add_theme_constant_override("separation", 12)
	kolom.add_child(kepala)
	var teks_judul := Tema.judul(judul, 27, Tema.EMAS)
	teks_judul.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	teks_judul.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	kepala.add_child(teks_judul)
	tombol_x = Button.new()
	tombol_x.theme_type_variation = "TombolMerah"
	tombol_x.text = "X"
	tombol_x.tooltip_text = "Tutup"
	tombol_x.custom_minimum_size = Vector2(58, 58)
	tombol_x.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	tombol_x.add_theme_font_size_override("font_size", 22)
	tombol_x.pressed.connect(tutup_panel)
	Tema.hidupkan(tombol_x)
	kepala.add_child(tombol_x)
	gulung = ScrollContainer.new()
	gulung.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	gulung.follow_focus = true
	kolom.add_child(gulung)
	badan = VBoxContainer.new()
	badan.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	badan.add_theme_constant_override("separation", 8)
	gulung.add_child(badan)
	fokus = tombol_x
	PengawasInput.daftar(latar, func() -> Control: return fokus, tutup_panel)

func tampil() -> void:
	var ini := kotak
	kotak.modulate.a = 0.0
	for i in 3:
		_ukur()
		await get_tree().process_frame
		if kotak == null or kotak != ini:
			return
	_ukur()
	kotak.modulate.a = 1.0
	Tema.muncul(kotak)

func _ukur() -> void:
	if kotak == null or badan == null:
		return
	var skala := SKALA_TEGAK if tegak() else 1.0
	var u := get_viewport().get_visible_rect().size / skala
	var lebar := minf(u.x - 40.0, LEBAR_MAKS)
	gulung.custom_minimum_size = Vector2(lebar - 48.0, 0)
	gulung.custom_minimum_size.y = minf(badan.get_combined_minimum_size().y, u.y - 150.0)
	kotak.reset_size()
	latar.scale = Vector2.ONE * skala
	kotak.position = ((u - kotak.size) * 0.5).max(Vector2.ZERO)

func tegak() -> bool:
	var u := get_viewport().get_visible_rect().size
	return u.y > u.x

func tutup_panel() -> void:
	if not terbuka:
		return
	var panggil := saat_tutup
	_bersihkan()
	ditutup.emit()
	if panggil.is_valid():
		panggil.call()

func _bersihkan() -> void:
	terbuka = false
	saat_tutup = Callable()
	if latar != null:
		latar.queue_free()
	latar = null
	kotak = null
	badan = null
	gulung = null

func teks(isi: String, ukuran := 22, warna := Color(0.9, 0.94, 1.0), induk: Control = null) -> Label:
	var l := Label.new()
	l.text = isi
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.add_theme_font_override("font", Huruf.biasa())
	l.add_theme_font_size_override("font_size", ukuran)
	l.add_theme_color_override("font_color", warna)
	(induk if induk != null else badan).add_child(l)
	return l

func baris(kiri: String, kanan: String) -> void:
	var b := HBoxContainer.new()
	b.add_theme_constant_override("separation", 14)
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	badan.add_child(b)
	teks(kiri, 22, Color(0.8, 0.87, 1.0), b).size_flags_stretch_ratio = 0.8
	var k := teks(kanan, 22, Color.WHITE, b)
	k.add_theme_font_override("font", Huruf.tebal())

func kisi(kolom: int) -> GridContainer:
	var g := GridContainer.new()
	g.columns = 1 if tegak() else kolom
	g.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	g.add_theme_constant_override("h_separation", 10)
	g.add_theme_constant_override("v_separation", 10)
	badan.add_child(g)
	return g

func kartu(judul: String, isi: String, warna: Color, induk: Control) -> void:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", Tema.gaya(Color(1, 1, 1, 0.08), 16, Color(warna, 0.8), 2, 0, 14, 10))
	p.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	induk.add_child(p)
	var k := VBoxContainer.new()
	k.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(k)
	teks(judul, 22, warna, k).add_theme_font_override("font", Huruf.tebal())
	teks(isi, 20, Color(0.9, 0.94, 1.0), k)

func tombol(judul: String, saat: Callable, gaya := "", induk: Control = null) -> Button:
	var b := Button.new()
	b.text = judul
	if gaya != "":
		b.theme_type_variation = gaya
	b.custom_minimum_size = Vector2(0, 58)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.add_theme_font_size_override("font_size", 22)
	b.pressed.connect(saat)
	Tema.hidupkan(b)
	(induk if induk != null else badan).add_child(b)
	if fokus == tombol_x:
		fokus = b
	return b
