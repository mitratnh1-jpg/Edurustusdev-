class_name Tema
extends RefCounted

const MALAM := Color(0.055, 0.09, 0.19, 0.8)
const EMAS := Color("fcd34d")
const HIJAU := Color("15803d")
const BIRU := Color("0369a1")
const KERTAS := Color("fffdf6")
const TINTA := Color("2f1c0d")
const TINTA_MUDA := Color("573515")
const TINTA_JUDUL := Color("7a2410")
const TINTA_HIJAU := Color("14532d")
const KERTAS_GELAP := Color("dec694")
const GARIS := Color(1, 1, 1, 0.16)
const CSS_KECIL := 500.0

static var terpasang := false
static var _lingkar: Dictionary = {}
static var _aman := Vector4.ZERO
static var _alas: StyleBoxFlat
static var _isi: StyleBoxFlat
static var _kaca: StyleBoxFlat
static var _lencana: StyleBoxFlat

static func gaya(isi: Color, jari := 18, tepi := Color(0, 0, 0, 0), tebal := 0, bayang := 8, isi_x := 18.0, isi_y := 12.0) -> StyleBoxFlat:
	var g := StyleBoxFlat.new()
	g.bg_color = isi
	g.set_corner_radius_all(jari)
	g.corner_detail = 12
	g.anti_aliasing_size = 1.2
	g.border_color = tepi
	g.set_border_width_all(tebal)
	g.border_blend = false
	if bayang > 0:
		g.shadow_color = Color(0.01, 0.02, 0.08, 0.28)
		g.shadow_size = bayang
		g.shadow_offset = Vector2(0, bayang * 0.4)
	g.content_margin_left = isi_x
	g.content_margin_right = isi_x
	g.content_margin_top = isi_y
	g.content_margin_bottom = isi_y
	return g

static func kaca(jari := 20) -> StyleBoxFlat:
	return gaya(MALAM, jari, GARIS, 1, 10)

static func kertas(isi_x := 28.0, isi_y := 22.0, kecil := false, warna := Color.WHITE) -> StyleBoxTexture:
	var g := StyleBoxTexture.new()
	g.texture = load("res://assets/ui/kertas_kecil.png" if kecil else "res://assets/ui/kertas.png")
	g.set_texture_margin_all(32.0 if kecil else 64.0)
	g.set_expand_margin_all(5.0 if kecil else 8.0)
	g.axis_stretch_horizontal = StyleBoxTexture.AXIS_STRETCH_MODE_TILE_FIT
	g.axis_stretch_vertical = StyleBoxTexture.AXIS_STRETCH_MODE_TILE_FIT
	g.modulate_color = warna
	g.content_margin_left = isi_x
	g.content_margin_right = isi_x
	g.content_margin_top = isi_y
	g.content_margin_bottom = isi_y
	return g

static func _terang(c: Color) -> float:
	var l := c.srgb_to_linear()
	return 0.2126 * l.r + 0.7152 * l.g + 0.0722 * l.b

static func kontras(a: Color, b: Color) -> float:
	var x := _terang(a) + 0.05
	var y := _terang(b) + 0.05
	return maxf(x, y) / minf(x, y)

static func tinta_dari(warna: Color) -> Color:
	var c := Color.from_hsv(warna.h, minf(warna.s * 1.5, 1.0), warna.v)
	while kontras(c, KERTAS_GELAP) < 5.0 and c.v > 0.02:
		c = c.darkened(0.05)
	return c

static func judul_kuno(teks: String, ukuran: int, warna := TINTA_JUDUL) -> Label:
	var l := judul(teks, ukuran, warna)
	l.add_theme_font_override("font", Huruf.kuno())
	return l

static func _tombol(t: Theme, jenis: String, dasar: Color, teks: Color, jari := 20, tepi := Color(1, 1, 1, 0.18)) -> void:
	var bawah := dasar.darkened(0.32)
	bawah.a = minf(dasar.a + 0.15, 1.0)
	for keadaan in ["normal", "hover", "pressed", "disabled", "hover_pressed"]:
		var w := dasar
		var g: StyleBoxFlat
		match keadaan:
			"hover":
				w = dasar.lightened(0.09)
			"pressed", "hover_pressed":
				w = dasar.darkened(0.1)
			"disabled":
				w = Color(dasar.lerp(Color(0.5, 0.55, 0.65), 0.35), dasar.a * 0.75)
		g = gaya(w, jari, tepi, 0, 5, 20.0, 11.0)
		g.border_color = bawah
		g.border_width_bottom = 0 if keadaan.contains("pressed") or keadaan == "disabled" else 4
		g.border_blend = false
		if keadaan.contains("pressed"):
			g.content_margin_top = 13.0
			g.content_margin_bottom = 9.0
			g.shadow_size = 2
		t.set_stylebox(keadaan, jenis, g)
	var fokus := gaya(Color(0, 0, 0, 0), jari + 3, EMAS, 3, 0)
	fokus.draw_center = false
	fokus.expand_margin_left = 3.0
	fokus.expand_margin_right = 3.0
	fokus.expand_margin_top = 3.0
	fokus.expand_margin_bottom = 3.0
	t.set_stylebox("focus", jenis, fokus)
	for nama in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]:
		t.set_color(nama, jenis, teks)
	t.set_color("font_disabled_color", jenis, Color(teks, 0.75))

static func pasang() -> void:
	if terpasang:
		return
	terpasang = true
	var t := Theme.new()
	t.set_font("font", "Button", Huruf.tebal())
	_tombol(t, "Button", Color(0.42, 0.25, 0.13, 0.97), Color("fff7e6"))
	for v in [["TombolUtama", HIJAU, Color.WHITE], ["TombolEmas", Color("fbbf24"), Color("3b2503")], ["TombolBiru", BIRU, Color.WHITE], ["TombolJawab", Color("fff6de"), TINTA], ["TombolMerah", Color("dc2626"), Color.WHITE], ["TombolBenar", Color("15803d"), Color.WHITE], ["TombolSalah", Color("b91c1c"), Color.WHITE]]:
		t.set_type_variation(v[0], "Button")
		_tombol(t, v[0], v[1], v[2])
	for v in ["TombolBenar", "TombolSalah"]:
		var g := (t.get_stylebox("normal", v) as StyleBoxFlat).duplicate() as StyleBoxFlat
		t.set_stylebox("disabled", v, g)
		t.set_color("font_disabled_color", v, Color.WHITE)
	t.set_type_variation("TombolKartu", "Button")
	_tombol(t, "TombolKartu", KERTAS, TINTA, 10)
	for v in [["normal", 1.0], ["hover", 1.05], ["pressed", 0.9], ["hover_pressed", 0.9], ["disabled", 0.75]]:
		t.set_stylebox(v[0], "TombolKartu", kertas(28.0, 22.0, false, Color(v[1], v[1], v[1])))
	t.set_stylebox("panel", "PanelContainer", kertas())
	t.set_stylebox("panel", "Panel", kaca())
	t.set_type_variation("PanelKaca", "PanelContainer")
	t.set_stylebox("panel", "PanelKaca", kaca())
	t.set_type_variation("PanelKertas", "PanelContainer")
	t.set_stylebox("panel", "PanelKertas", kertas())
	t.set_stylebox("background", "ProgressBar", gaya(Color(0.35, 0.42, 0.55, 0.3), 10, Color(0, 0, 0, 0), 0, 0, 0.0, 0.0))
	t.set_stylebox("fill", "ProgressBar", gaya(Color("22c55e"), 10, Color(0, 0, 0, 0), 0, 0, 0.0, 0.0))
	t.set_font("bold_font", "RichTextLabel", Huruf.kuno())
	t.set_color("default_color", "RichTextLabel", TINTA)
	t.set_font_size("normal_font_size", "RichTextLabel", 20)
	t.set_font_size("bold_font_size", "RichTextLabel", 29)
	t.set_constant("line_separation", "RichTextLabel", 5)
	ThemeDB.get_default_theme().merge_with(t)

static func sesuaikan_layar(jendela: Window) -> void:
	if jendela == null:
		return
	var rasio := maxf(DisplayServer.screen_get_scale(), 1.0) if OS.has_feature("web") or Perangkat.seluler() else 1.0
	var css := float(mini(jendela.size.x, jendela.size.y)) / (rasio * Irama.kanvas())
	jendela.content_scale_factor = 1.18 if css < CSS_KECIL else 1.0
	_aman = Vector4.ZERO
	var bagian := JedaWeb.tepi_aman()
	if bagian.size() == 4 and jendela.size.x > 0:
		var ke_ui := rasio * jendela.get_visible_rect().size.x / float(jendela.size.x)
		_aman = Vector4(bagian[0], bagian[1], bagian[2], bagian[3]) * ke_ui
	elif jendela.size.x > 0:
		_aman = Perangkat.tepi_aman() * jendela.get_visible_rect().size.x / float(jendela.size.x)

static func aman() -> Vector4:
	return _aman

static func muncul(c: Control, dari := 0.9, lama := 0.24) -> void:
	if not c.is_inside_tree():
		return
	c.modulate.a = 0.0
	c.scale = Vector2.ONE * dari
	c.pivot_offset = c.size / 2.0
	var tw := c.create_tween().set_parallel(true).set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(c, "modulate:a", 1.0, lama * 0.7).set_ease(Tween.EASE_OUT)
	tw.tween_property(c, "scale", Vector2.ONE, lama).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

static func hidupkan(b: BaseButton) -> void:
	var tekan := func(ke: float, lama: float) -> void:
		if not b.is_inside_tree():
			return
		b.pivot_offset = b.size / 2.0
		var tw := b.create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
		tw.tween_property(b, "scale", Vector2.ONE * ke, lama).set_trans(Tween.TRANS_SINE if ke < 1.0 else Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	b.button_down.connect(tekan.bind(0.955, 0.07))
	b.button_up.connect(tekan.bind(1.0, 0.2))

static func _tekstur(kunci: String, warna: PackedColorArray, titik: PackedFloat32Array) -> GradientTexture2D:
	if not _lingkar.has(kunci):
		var g := Gradient.new()
		g.colors = warna
		g.offsets = titik
		var tx := GradientTexture2D.new()
		tx.gradient = g
		tx.width = 128
		tx.height = 128
		tx.fill = GradientTexture2D.FILL_RADIAL
		tx.fill_from = Vector2(0.5, 0.5)
		tx.fill_to = Vector2(1.0, 0.5)
		_lingkar[kunci] = tx
	return _lingkar[kunci]

static func sorot() -> GradientTexture2D:
	return _tekstur("sorot", PackedColorArray([Color(1, 1, 1, 0.75), Color(1, 1, 1, 0.35), Color(1, 1, 1, 0.0)]), PackedFloat32Array([0.0, 0.5, 1.0]))

static func titik() -> GradientTexture2D:
	return _tekstur("titik", PackedColorArray([Color.WHITE, Color.WHITE, Color(1, 1, 1, 0)]), PackedFloat32Array([0.0, 0.94, 1.0]))

static func _bayang() -> GradientTexture2D:
	return _tekstur("bayang", PackedColorArray([Color(0, 0, 0.06, 0.42), Color(0, 0, 0.06, 0.36), Color(0, 0, 0.06, 0.0)]), PackedFloat32Array([0.0, 0.72, 1.0]))

static func bulatan(k: CanvasItem, pusat: Vector2, r: float, warna: Color, ditekan: bool) -> void:
	var rb := r * (1.12 if ditekan else 1.22)
	k.draw_texture_rect(_bayang(), Rect2(pusat + Vector2(0, r * 0.07) - Vector2.ONE * rb, Vector2.ONE * rb * 2.0), false)
	if ditekan:
		r *= 0.95
	k.draw_circle(pusat, r, Color(warna.darkened(0.12), 0.9 if ditekan else 0.62), true, -1.0, true)
	var kilau := _tekstur("kilau", PackedColorArray([Color(1, 1, 1, 0.34), Color(1, 1, 1, 0.0)]), PackedFloat32Array([0.0, 1.0]))
	k.draw_texture_rect(kilau, Rect2(pusat + Vector2(-r * 0.8, -r * 0.98), Vector2(r * 1.6, r * 1.3)), false)
	k.draw_arc(pusat, r - 1.5, 0.0, TAU, 56, Color(1, 1, 1, 0.75), 2.5, true)

static func alas_stik(k: CanvasItem, pusat: Vector2, r: float, aktif: bool) -> void:
	var f := 1.0 if aktif else 0.55
	k.draw_circle(pusat, r, Color(0.05, 0.09, 0.2, 0.3 * f), true, -1.0, true)
	k.draw_arc(pusat, r, 0.0, TAU, 64, Color(1, 1, 1, 0.5 * f), 2.5, true)
	for i in 4:
		var a := PI / 2.0 * float(i)
		var arah := Vector2(cos(a), sin(a))
		var sisi := Vector2(-arah.y, arah.x)
		var ujung := pusat + arah * r * 0.84
		k.draw_polyline(PackedVector2Array([ujung - arah * r * 0.09 + sisi * r * 0.1, ujung, ujung - arah * r * 0.09 - sisi * r * 0.1]), Color(1, 1, 1, 0.55 * f), 2.5, true)

static func kenop_stik(k: CanvasItem, p: Vector2, r_kenop: float, aktif: bool) -> void:
	var f := 1.0 if aktif else 0.55
	k.draw_texture_rect(_bayang(), Rect2(p + Vector2(0, 3) - Vector2.ONE * r_kenop * 1.3, Vector2.ONE * r_kenop * 2.6), false, Color(1, 1, 1, f))
	k.draw_circle(p, r_kenop, Color(0.93, 0.96, 1.0, 0.88 * f), true, -1.0, true)
	k.draw_arc(p, r_kenop * 0.68, 0.0, TAU, 40, Color(0.2, 0.3, 0.5, 0.25 * f), 2.0, true)

static func teks_tengah(k: CanvasItem, pusat: Vector2, teks: String, ukuran: int, warna := Color.WHITE) -> void:
	var f := Huruf.tebal()
	var lebar := f.get_string_size(teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran).x
	var p := pusat + Vector2(-lebar / 2.0, float(ukuran) * 0.36)
	k.draw_string_outline(f, p, teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran, maxi(3, ukuran / 6), Color(0, 0.02, 0.1, 0.45))
	k.draw_string(f, p, teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran, warna)

static func lencana_tombol(k: CanvasItem, pusat: Vector2, teks: String, ukuran: int) -> void:
	if teks == "":
		return
	if _lencana == null:
		_lencana = gaya(KERTAS, 8, Color(0, 0.02, 0.1, 0.35), 1, 3, 0, 0)
	var f := Huruf.tebal_lengkap()
	var lebar := f.get_string_size(teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran).x
	var u := Vector2(maxf(lebar + ukuran * 0.8, ukuran * 1.55), ukuran * 1.55)
	_lencana.set_corner_radius_all(int(u.y * 0.36))
	k.draw_style_box(_lencana, Rect2(pusat - u * 0.5, u))
	k.draw_string(f, pusat + Vector2(-lebar * 0.5, ukuran * 0.36), teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran, TINTA)

static func bilah(k: CanvasItem, kotak: Rect2, f: float, warna: Color) -> void:
	if _alas == null:
		_alas = gaya(Color(0.04, 0.07, 0.16, 0.7), 4, Color(1, 1, 1, 0.35), 1, 4, 0, 0)
		_isi = gaya(warna, 4, Color(0, 0, 0, 0), 0, 0, 0, 0)
	var r := int(kotak.size.y / 2.0)
	_alas.set_corner_radius_all(r)
	k.draw_style_box(_alas, kotak)
	if f <= 0.01:
		return
	var dalam := kotak.grow(-3.0)
	dalam.size.x = maxf(dalam.size.x * clampf(f, 0.0, 1.0), dalam.size.y)
	_isi.bg_color = warna
	_isi.set_corner_radius_all(r)
	k.draw_style_box(_isi, dalam)
	var y := dalam.position.y + dalam.size.y * 0.28
	k.draw_line(Vector2(dalam.position.x + dalam.size.y * 0.4, y), Vector2(dalam.position.x + maxf(dalam.size.x - dalam.size.y * 0.4, dalam.size.y * 0.45), y), Color(1, 1, 1, 0.4), 1.5, true)

static func kotak_kaca(k: CanvasItem, kotak: Rect2, jari: int) -> void:
	if _kaca == null:
		_kaca = kaca()
	_kaca.set_corner_radius_all(jari)
	k.draw_style_box(_kaca, kotak)

static func skala(k: Viewport) -> float:
	var u := k.get_visible_rect().size
	var w := k.get_window()
	var faktor := w.content_scale_factor if w != null else 1.0
	return clampf(minf(u.x / 1280.0, u.y / 720.0) * faktor, 0.7, 1.35)

static func judul(teks: String, ukuran: int, warna := Color.WHITE) -> Label:
	var l := Label.new()
	l.text = teks
	l.add_theme_font_override("font", Huruf.tebal())
	l.add_theme_font_size_override("font_size", ukuran)
	l.add_theme_color_override("font_color", warna)
	return l

static func lipat(l: Label, teks: String, muat: float) -> void:
	var huruf := l.get_theme_font("font")
	var ukuran := l.get_theme_font_size("font_size")
	var baris := PackedStringArray()
	for bagian in teks.split("\n"):
		var kini := ""
		for kata in bagian.split(" "):
			var coba := kata if kini == "" else kini + " " + kata
			if kini != "" and huruf.get_string_size(coba, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran).x > muat:
				baris.append(kini)
				kini = kata
			else:
				kini = coba
		baris.append(kini)
	l.text = "\n".join(baris)

static func sakelar_kerudung(aktif: bool, saat_ubah: Callable) -> Button:
	var b := Button.new()
	b.toggle_mode = true
	b.add_theme_font_override("font", Huruf.tebal())
	b.button_pressed = aktif
	b.custom_minimum_size = Vector2(340, 52)
	b.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	b.add_theme_font_size_override("font_size", 20)
	var tulis := func(ya: bool) -> void:
		b.text = "Kerudung murid perempuan: %s" % ("Ya" if ya else "Tidak")
		b.theme_type_variation = "TombolBenar" if ya else ""
	tulis.call(aktif)
	b.toggled.connect(func(ya: bool) -> void:
		tulis.call(ya)
		saat_ubah.call(ya))
	hidupkan(b)
	return b
