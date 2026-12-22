class_name LayarJalan
extends CanvasLayer

signal lanjut_ditekan
signal ke_menu
signal aksi_ditekan

const BATAS_ATAS_PX := 96.0

var karakter: KarakterJalan
var kamera: KameraJalan
var kanvas: Control
var label_tujuan: Label
var label_xp: Label
var spanduk: PanelContainer
var teks_spanduk: Label
var sub_spanduk: Label
var waktu_spanduk := 0.0
var panel_akhir: PanelContainer
var teks_akhir: RichTextLabel
var tombol_lanjut: Button
var layar_hitam: ColorRect
var stik_jari := -1
var stik_pusat := Vector2.ZERO
var stik_posisi := Vector2.ZERO
var stik_arah := Vector2.ZERO
var putar_jari := -1
var sentuh_terakhir := -100000
var penunjuk_aktif := false
var penunjuk_ke := Vector3.ZERO
var putar_terakhir := Vector2.ZERO
var lompat_jari := -1
var tikus_putar := false
var aksi_teks := ""
var aksi_jari := -1
var tanpa_lompat := false:
	set(nilai):
		tanpa_lompat = nilai
		if kanvas != null:
			kanvas.queue_redraw()

static func daftarkan_aksi() -> void:
	var peta := {
		"jalan_maju": [KEY_W, KEY_UP],
		"jalan_mundur": [KEY_S, KEY_DOWN],
		"jalan_kiri": [KEY_A, KEY_LEFT],
		"jalan_kanan": [KEY_D, KEY_RIGHT],
		"jalan_lompat": [KEY_SPACE],
		"jalan_aksi": [KEY_F, KEY_ENTER],
		"kamera_kiri": [KEY_Q],
		"kamera_kanan": [KEY_E],
	}
	for nama in peta.keys():
		if not InputMap.has_action(nama):
			InputMap.add_action(nama)
		for kode in peta[nama]:
			var ev := InputEventKey.new()
			ev.physical_keycode = kode
			if not InputMap.action_has_event(nama, ev):
				InputMap.action_add_event(nama, ev)

func pasang(k: KarakterJalan, kam: KameraJalan) -> void:
	karakter = k
	kamera = kam
	kanvas.queue_redraw()

func _ready() -> void:
	daftarkan_aksi()
	layer = 9
	kanvas = Control.new()
	kanvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	kanvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kanvas.draw.connect(_gambar)
	add_child(kanvas)
	label_tujuan = Label.new()
	label_tujuan.position = Vector2(24, 20)
	label_tujuan.add_theme_font_size_override("font_size", 26)
	label_tujuan.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	label_tujuan.add_theme_constant_override("outline_size", 8)
	add_child(label_tujuan)
	label_xp = Label.new()
	label_xp.position = Vector2(24, 58)
	label_xp.add_theme_font_size_override("font_size", 22)
	label_xp.add_theme_color_override("font_color", Color("fde68a"))
	label_xp.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	label_xp.add_theme_constant_override("outline_size", 6)
	add_child(label_xp)
	layar_hitam = ColorRect.new()
	layar_hitam.color = Color(0, 0, 0, 0)
	layar_hitam.set_anchors_preset(Control.PRESET_FULL_RECT)
	layar_hitam.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(layar_hitam)
	_bangun_spanduk()
	_bangun_akhir()

func _bangun_spanduk() -> void:
	spanduk = PanelContainer.new()
	spanduk.set_anchors_preset(Control.PRESET_CENTER_TOP)
	spanduk.grow_horizontal = Control.GROW_DIRECTION_BOTH
	spanduk.offset_top = 110
	var gaya := StyleBoxFlat.new()
	gaya.bg_color = Color(0.08, 0.1, 0.16, 0.82)
	gaya.border_color = Color("fbbf24")
	gaya.set_border_width_all(3)
	gaya.set_corner_radius_all(14)
	gaya.content_margin_left = 28
	gaya.content_margin_right = 28
	gaya.content_margin_top = 14
	gaya.content_margin_bottom = 14
	spanduk.add_theme_stylebox_override("panel", gaya)
	var kolom := VBoxContainer.new()
	teks_spanduk = Label.new()
	teks_spanduk.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	teks_spanduk.add_theme_font_size_override("font_size", 34)
	teks_spanduk.add_theme_color_override("font_color", Color("fde68a"))
	kolom.add_child(teks_spanduk)
	sub_spanduk = Label.new()
	sub_spanduk.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub_spanduk.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sub_spanduk.custom_minimum_size = Vector2(560, 0)
	sub_spanduk.add_theme_font_size_override("font_size", 22)
	kolom.add_child(sub_spanduk)
	spanduk.add_child(kolom)
	spanduk.visible = false
	add_child(spanduk)

func _bangun_akhir() -> void:
	panel_akhir = PanelContainer.new()
	panel_akhir.set_anchors_preset(Control.PRESET_CENTER)
	panel_akhir.grow_horizontal = Control.GROW_DIRECTION_BOTH
	panel_akhir.grow_vertical = Control.GROW_DIRECTION_BOTH
	panel_akhir.visible = false
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 10)
	teks_akhir = RichTextLabel.new()
	teks_akhir.bbcode_enabled = true
	teks_akhir.fit_content = true
	teks_akhir.custom_minimum_size = Vector2(460, 160)
	kolom.add_child(teks_akhir)
	tombol_lanjut = Button.new()
	tombol_lanjut.text = "Jelajahi lagi"
	tombol_lanjut.custom_minimum_size = Vector2(0, 60)
	tombol_lanjut.pressed.connect(func() -> void: lanjut_ditekan.emit())
	kolom.add_child(tombol_lanjut)
	var menu := Button.new()
	menu.text = "Pilih karakter"
	menu.custom_minimum_size = Vector2(0, 60)
	menu.pressed.connect(func() -> void: ke_menu.emit())
	kolom.add_child(menu)
	panel_akhir.add_child(kolom)
	add_child(panel_akhir)

func tujuan(teks: String) -> void:
	label_tujuan.text = teks

func penunjuk(ke: Vector3) -> void:
	penunjuk_aktif = true
	penunjuk_ke = ke
	kanvas.queue_redraw()

func tanpa_penunjuk() -> void:
	if penunjuk_aktif:
		penunjuk_aktif = false
		kanvas.queue_redraw()

func arah_penunjuk() -> Vector2:
	if not penunjuk_aktif or kamera == null or karakter == null:
		return Vector2.ZERO
	var d := penunjuk_ke - karakter.global_position
	d.y = 0.0
	if d.length() < 0.5:
		return Vector2.ZERO
	d = d.normalized()
	var depan := Vector3(-sin(kamera.yaw), 0.0, -cos(kamera.yaw))
	var kanan := Vector3(cos(kamera.yaw), 0.0, -sin(kamera.yaw))
	return Vector2(d.dot(kanan), -d.dot(depan)).normalized()

func _gambar_penunjuk(s: float) -> void:
	var arah := arah_penunjuk()
	if arah == Vector2.ZERO:
		return
	var ukuran := label_tujuan.get_minimum_size()
	var pusat := label_tujuan.position + Vector2(ukuran.x + 40.0 * s, ukuran.y * 0.5)
	var r := 26.0 * s
	kanvas.draw_circle(pusat, r, Color(0, 0, 0, 0.45))
	kanvas.draw_arc(pusat, r, 0.0, TAU, 32, Color("f2c230"), 2.5 * s)
	var tegak := Vector2(-arah.y, arah.x)
	var titik := PackedVector2Array([
		pusat + arah * r * 0.78,
		pusat - arah * r * 0.45 + tegak * r * 0.55,
		pusat - arah * r * 0.15,
		pusat - arah * r * 0.45 - tegak * r * 0.55,
	])
	kanvas.draw_colored_polygon(titik, Color("f2c230"))

func xp(nilai: int) -> void:
	label_xp.text = "XP %d" % nilai

func umumkan(judul: String, isi: String, lama := 4.5) -> void:
	teks_spanduk.text = judul
	sub_spanduk.text = isi
	spanduk.visible = true
	spanduk.modulate.a = 1.0
	waktu_spanduk = lama

func tampil_akhir(teks: String) -> void:
	teks_akhir.text = teks
	panel_akhir.visible = true

func gelap(nilai: float) -> void:
	layar_hitam.color.a = clampf(nilai, 0.0, 1.0)

func _skala() -> float:
	var u := get_viewport().get_visible_rect().size
	return clampf(minf(u.x, u.y) / 720.0, 0.6, 1.6)

func posisi_lompat() -> Vector2:
	var u := get_viewport().get_visible_rect().size
	var s := _skala()
	return Vector2(u.x - 140.0 * s, u.y - 150.0 * s)

func atur_aksi(teks: String) -> void:
	if teks == aksi_teks:
		return
	aksi_teks = teks
	kanvas.queue_redraw()

func kotak_aksi() -> Rect2:
	var s := _skala()
	var ukuran := Vector2(230.0, 70.0) * s
	var pl := posisi_lompat()
	var pusat := pl if tanpa_lompat else pl - Vector2(0, radius_lompat() + 70.0 * s)
	pusat.x = minf(pusat.x, get_viewport().get_visible_rect().size.x - ukuran.x / 2.0 - 16.0 * s)
	return Rect2(pusat - ukuran / 2.0, ukuran)

func _tekan_aksi() -> void:
	if aksi_teks != "":
		aksi_ditekan.emit()

func radius_lompat() -> float:
	return 78.0 * _skala()

func jari_stik() -> float:
	return 92.0 * _skala()

func _input(event: InputEvent) -> void:
	if karakter == null or panel_akhir.visible:
		return
	if event is InputEventScreenTouch or event is InputEventScreenDrag:
		sentuh_terakhir = Time.get_ticks_msec()
	elif event is InputEventMouse:
		if (event as InputEventMouse).device == InputEvent.DEVICE_ID_EMULATION or Time.get_ticks_msec() - sentuh_terakhir < 1000:
			tikus_putar = false
			return
	var u := get_viewport().get_visible_rect().size
	if event is InputEventScreenTouch:
		var e := event as InputEventScreenTouch
		if e.pressed:
			if e.position.y < BATAS_ATAS_PX and e.position.x > u.x - 460.0:
				return
			if aksi_teks != "" and aksi_jari == -1 and kotak_aksi().grow(14.0).has_point(e.position):
				aksi_jari = e.index
				_tekan_aksi()
			elif not tanpa_lompat and lompat_jari == -1 and e.position.distance_to(posisi_lompat()) <= radius_lompat() * 1.2:
				lompat_jari = e.index
				karakter.minta_lompat = true
			elif stik_jari == -1 and e.position.x < u.x * 0.5:
				stik_jari = e.index
				stik_pusat = e.position
				stik_posisi = e.position
				_hitung_stik()
			elif putar_jari == -1:
				putar_jari = e.index
				putar_terakhir = e.position
		else:
			if e.index == stik_jari:
				stik_jari = -1
				stik_arah = Vector2.ZERO
			if e.index == putar_jari:
				putar_jari = -1
			if e.index == lompat_jari:
				lompat_jari = -1
			if e.index == aksi_jari:
				aksi_jari = -1
		kanvas.queue_redraw()
	elif event is InputEventScreenDrag:
		var d := event as InputEventScreenDrag
		if d.index == stik_jari:
			stik_posisi = d.position
			_hitung_stik()
			kanvas.queue_redraw()
		elif d.index == putar_jari and kamera != null:
			var g := (d.position - putar_terakhir).limit_length(60.0)
			putar_terakhir = d.position
			kamera.putar(g.x * 0.006, g.y * 0.002)
	elif event is InputEventMouseButton:
		var m := event as InputEventMouseButton
		if m.pressed and m.button_index == MOUSE_BUTTON_LEFT and aksi_teks != "" and kotak_aksi().has_point(m.position):
			_tekan_aksi()
			return
		if m.button_index == MOUSE_BUTTON_RIGHT or (m.button_index == MOUSE_BUTTON_LEFT and m.position.x > u.x * 0.5 and m.position.y > BATAS_ATAS_PX):
			tikus_putar = m.pressed
	elif event is InputEventMouseMotion and tikus_putar and kamera != null:
		var mm := event as InputEventMouseMotion
		var gm := mm.relative.limit_length(60.0)
		kamera.putar(gm.x * 0.006, gm.y * 0.002)

func _hitung_stik() -> void:
	var r := jari_stik()
	stik_arah = ((stik_posisi - stik_pusat) / r).limit_length(1.0)
	if stik_arah.length() < 0.12:
		stik_arah = Vector2.ZERO

func _process(dt: float) -> void:
	if karakter == null:
		return
	var papan := Vector2(Input.get_action_strength("jalan_kanan") - Input.get_action_strength("jalan_kiri"), Input.get_action_strength("jalan_mundur") - Input.get_action_strength("jalan_maju"))
	karakter.arah_masuk = (papan + stik_arah).limit_length(1.0) if not panel_akhir.visible else Vector2.ZERO
	if Input.is_action_just_pressed("jalan_lompat") and not tanpa_lompat:
		karakter.minta_lompat = true
	if Input.is_action_just_pressed("jalan_aksi") and not panel_akhir.visible:
		_tekan_aksi()
	if kamera != null:
		kamera.putar_manual = Input.get_action_strength("kamera_kanan") - Input.get_action_strength("kamera_kiri")
	if waktu_spanduk > 0.0:
		waktu_spanduk -= dt
		spanduk.modulate.a = clampf(waktu_spanduk / 0.6, 0.0, 1.0)
		if waktu_spanduk <= 0.0:
			spanduk.visible = false

func _gambar() -> void:
	if karakter == null:
		return
	var s := _skala()
	_gambar_penunjuk(s)
	var r := jari_stik()
	if stik_jari != -1:
		kanvas.draw_circle(stik_pusat, r, Color(1, 1, 1, 0.16))
		kanvas.draw_arc(stik_pusat, r, 0.0, TAU, 48, Color(1, 1, 1, 0.55), 3.0)
		kanvas.draw_circle(stik_pusat + stik_arah * r, 34.0 * s, Color(1, 1, 1, 0.65))
	else:
		var u := get_viewport().get_visible_rect().size
		var p := Vector2(150.0 * s, u.y - 130.0 * s)
		kanvas.draw_arc(p, r, 0.0, TAU, 48, Color(1, 1, 1, 0.25), 3.0)
		kanvas.draw_circle(p, 34.0 * s, Color(1, 1, 1, 0.25))
	var font := ThemeDB.fallback_font
	if aksi_teks != "":
		var ka := kotak_aksi()
		var warna_aksi := Color("f59e0b")
		warna_aksi.a = 0.95 if aksi_jari != -1 else 0.82
		var jari_sudut := ka.size.y / 2.0
		kanvas.draw_circle(ka.position + Vector2(jari_sudut, jari_sudut), jari_sudut, warna_aksi)
		kanvas.draw_circle(ka.end - Vector2(jari_sudut, jari_sudut), jari_sudut, warna_aksi)
		kanvas.draw_rect(Rect2(ka.position + Vector2(jari_sudut, 0), ka.size - Vector2(jari_sudut * 2.0, 0)), warna_aksi)
		var ua := int(24.0 * s)
		var la := font.get_string_size(aksi_teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ua).x
		kanvas.draw_string(font, ka.get_center() + Vector2(-la / 2.0, ua * 0.35), aksi_teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ua, Color.WHITE)
	if tanpa_lompat:
		return
	var pl := posisi_lompat()
	var isi := Color("38bdf8")
	isi.a = 0.75 if lompat_jari != -1 else 0.4
	kanvas.draw_circle(pl, radius_lompat(), isi)
	kanvas.draw_arc(pl, radius_lompat(), 0.0, TAU, 40, Color(1, 1, 1, 0.8), 4.0)
	var ukuran := int(24.0 * s)
	var lebar := font.get_string_size("LOMPAT", HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran).x
	kanvas.draw_string(font, pl + Vector2(-lebar / 2.0, ukuran * 0.35), "LOMPAT", HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran, Color.WHITE)
