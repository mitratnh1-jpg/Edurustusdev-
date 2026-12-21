class_name RaceHud
extends CanvasLayer

signal ulangi
signal ke_menu
signal petualangan

var kart: KartController
var race: RaceManager
var trek: TrackBuilder
var label_kecepatan: Label
var label_info: Label
var label_putaran: Label
var label_posisi: Label
var label_waktu: Label
var label_mundur: Label
var label_fps: Label
var daftar: VBoxContainer
var baris_potret: Dictionary = {}
var peta: Control
var batas_min := Vector2.ZERO
var batas_ukuran := Vector2.ONE
var panel_hasil: PanelContainer
var tombol_petualangan: Button
var teks_hasil: RichTextLabel
var waktu_mundur := 0.0
var label_emosi: Label
var kuis: KuisBalap
var papan_lampu: PanelContainer
var lampu: Array[Panel] = []
var waktu_lampu := 0.0
var lapis_intro: Control
var pita_atas: ColorRect
var pita_bawah: ColorRect
var judul_intro: Label
var sub_intro: Label
var petunjuk_intro: Label
var waktu_intro := 0.0
var label_turbo: Label
var waktu_turbo := 0.0

const MERAH_LAMPU := Color("ff2a2a")
const HIJAU_LAMPU := Color("27e36a")
const MATI_LAMPU := Color("2a2a2e")

func _label(ukuran: int, posisi: Vector2) -> Label:
	var l := Label.new()
	l.position = posisi
	l.add_theme_font_size_override("font_size", ukuran)
	l.add_theme_color_override("font_outline_color", Color.BLACK)
	l.add_theme_constant_override("outline_size", maxi(4, ukuran / 5))
	add_child(l)
	return l

func ikat(k: KartController, r: RaceManager, t: TrackBuilder) -> void:
	kart = k
	race = r
	trek = t
	label_kecepatan = _label(40, Vector2(24, 16))
	label_putaran = _label(30, Vector2(24, 70))
	label_posisi = _label(52, Vector2(24, 108))
	label_waktu = _label(26, Vector2(24, 180))
	label_info = _label(16, Vector2(24, 0))
	label_fps = _label(14, Vector2(24, 0))
	label_mundur = Label.new()
	label_mundur.set_anchors_preset(Control.PRESET_CENTER)
	label_mundur.grow_horizontal = Control.GROW_DIRECTION_BOTH
	label_mundur.grow_vertical = Control.GROW_DIRECTION_BOTH
	label_mundur.add_theme_font_size_override("font_size", 140)
	label_mundur.add_theme_color_override("font_outline_color", Color.BLACK)
	label_mundur.add_theme_constant_override("outline_size", 24)
	label_mundur.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(label_mundur)
	label_emosi = _label(24, Vector2(24, 0))
	label_turbo = Label.new()
	label_turbo.set_anchors_preset(Control.PRESET_CENTER_TOP)
	label_turbo.grow_horizontal = Control.GROW_DIRECTION_BOTH
	label_turbo.position.y = 190
	label_turbo.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label_turbo.add_theme_font_size_override("font_size", 46)
	label_turbo.add_theme_color_override("font_outline_color", Color.BLACK)
	label_turbo.add_theme_constant_override("outline_size", 10)
	add_child(label_turbo)
	_bangun_lampu()
	_bangun_intro()
	_bangun_daftar()
	_bangun_peta()
	_bangun_hasil()
	race.hitung_mundur.connect(_saat_hitung)
	race.balapan_mulai.connect(_saat_mulai)
	race.balapan_selesai.connect(_tampil_hasil)
	get_viewport().size_changed.connect(_tata)
	_tata()

func _tata() -> void:
	var u := get_viewport().get_visible_rect().size
	label_emosi.position = Vector2(24, u.y - 90)
	label_info.position = Vector2(24, u.y - 30)
	label_fps.position = Vector2(24, u.y - 52)
	if daftar:
		daftar.position = Vector2(24, 226)
	if peta:
		peta.position = Vector2(u.x - 190, 84)
	if papan_lampu:
		papan_lampu.position = Vector2((u.x - papan_lampu.size.x) / 2.0, 84)
	if pita_atas:
		var t := u.y * 0.12
		pita_atas.size = Vector2(u.x, t)
		pita_bawah.size = Vector2(u.x, t)
		pita_bawah.position = Vector2(0, u.y - t)
		judul_intro.position = Vector2(0, u.y - t - 150)
		judul_intro.size = Vector2(u.x, 80)
		sub_intro.position = Vector2(0, u.y - t - 72)
		sub_intro.size = Vector2(u.x, 40)
		petunjuk_intro.position = Vector2(0, u.y - t + (t - 30) / 2.0)
		petunjuk_intro.size = Vector2(u.x, 30)

func _bangun_lampu() -> void:
	papan_lampu = PanelContainer.new()
	var gaya := StyleBoxFlat.new()
	gaya.bg_color = Color(0.06, 0.06, 0.08, 0.92)
	gaya.set_corner_radius_all(18)
	gaya.set_content_margin_all(12)
	gaya.border_color = Color("fde047")
	gaya.set_border_width_all(3)
	papan_lampu.add_theme_stylebox_override("panel", gaya)
	var baris := HBoxContainer.new()
	baris.add_theme_constant_override("separation", 14)
	papan_lampu.add_child(baris)
	for i in 4:
		var p := Panel.new()
		p.custom_minimum_size = Vector2(54, 54)
		var g := StyleBoxFlat.new()
		g.bg_color = MATI_LAMPU
		g.set_corner_radius_all(27)
		g.border_color = Color(0, 0, 0)
		g.set_border_width_all(3)
		p.add_theme_stylebox_override("panel", g)
		baris.add_child(p)
		lampu.append(p)
	papan_lampu.visible = false
	add_child(papan_lampu)

func _nyalakan_lampu(jumlah: int, warna: Color) -> void:
	for i in lampu.size():
		var g := lampu[i].get_theme_stylebox("panel") as StyleBoxFlat
		var nyala := i < jumlah
		g.bg_color = warna if nyala else MATI_LAMPU
		g.shadow_color = Color(warna, 0.7) if nyala else Color(0, 0, 0, 0)
		g.shadow_size = 14 if nyala else 0
	papan_lampu.visible = true
	papan_lampu.reset_size()
	_tata()

func warna_lampu() -> Array:
	var hasil := []
	for p in lampu:
		hasil.append((p.get_theme_stylebox("panel") as StyleBoxFlat).bg_color)
	return hasil

func _bangun_intro() -> void:
	lapis_intro = Control.new()
	lapis_intro.set_anchors_preset(Control.PRESET_FULL_RECT)
	lapis_intro.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pita_atas = ColorRect.new()
	pita_atas.color = Color.BLACK
	pita_bawah = ColorRect.new()
	pita_bawah.color = Color.BLACK
	lapis_intro.add_child(pita_atas)
	lapis_intro.add_child(pita_bawah)
	judul_intro = Label.new()
	judul_intro.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	judul_intro.add_theme_font_size_override("font_size", 64)
	judul_intro.add_theme_color_override("font_color", Color("fde047"))
	judul_intro.add_theme_color_override("font_outline_color", Color("7a1010"))
	judul_intro.add_theme_constant_override("outline_size", 16)
	lapis_intro.add_child(judul_intro)
	sub_intro = Label.new()
	sub_intro.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub_intro.add_theme_font_size_override("font_size", 28)
	sub_intro.add_theme_color_override("font_outline_color", Color.BLACK)
	sub_intro.add_theme_constant_override("outline_size", 8)
	lapis_intro.add_child(sub_intro)
	petunjuk_intro = Label.new()
	petunjuk_intro.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	petunjuk_intro.add_theme_font_size_override("font_size", 18)
	petunjuk_intro.add_theme_color_override("font_color", Color(1, 1, 1, 0.75))
	petunjuk_intro.text = "Ketuk layar atau tekan tombol apa saja untuk lewati"
	lapis_intro.add_child(petunjuk_intro)
	lapis_intro.visible = false
	add_child(lapis_intro)

func mode_intro(aktif: bool, judul := "", sub := "") -> void:
	for n in [label_kecepatan, label_putaran, label_posisi, label_waktu, label_info, label_fps, label_emosi, daftar, peta]:
		if n != null:
			n.visible = not aktif
	if aktif:
		judul_intro.text = judul
		sub_intro.text = sub
		lapis_intro.visible = true
		lapis_intro.modulate.a = 1.0
		waktu_intro = 0.0
		_tata()
	else:
		waktu_intro = 0.45

func tampil_turbo(teks: String, warna: Color) -> void:
	label_turbo.text = teks
	label_turbo.add_theme_color_override("font_color", warna)
	label_turbo.modulate.a = 1.0
	label_turbo.scale = Vector2.ONE * 1.3
	waktu_turbo = 1.1

func _bangun_daftar() -> void:
	daftar = VBoxContainer.new()
	daftar.add_theme_constant_override("separation", 4)
	add_child(daftar)
	for p in race.pembalap:
		var baris := HBoxContainer.new()
		baris.add_theme_constant_override("separation", 6)
		var gambar := TextureRect.new()
		gambar.texture = load("res://assets/characters/%s-potret.webp" % p.sheet)
		gambar.custom_minimum_size = Vector2(44, 44)
		gambar.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		gambar.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		baris.add_child(gambar)
		var nama := Label.new()
		nama.text = p.nama
		nama.add_theme_font_size_override("font_size", 18)
		nama.add_theme_color_override("font_outline_color", Color.BLACK)
		nama.add_theme_constant_override("outline_size", 5)
		baris.add_child(nama)
		daftar.add_child(baris)
		baris_potret[p] = baris

func _bangun_peta() -> void:
	var minimum := Vector2(INF, INF)
	var maksimum := Vector2(-INF, -INF)
	for v in trek.titik:
		minimum.x = minf(minimum.x, v.x)
		minimum.y = minf(minimum.y, v.z)
		maksimum.x = maxf(maksimum.x, v.x)
		maksimum.y = maxf(maksimum.y, v.z)
	batas_min = minimum
	batas_ukuran = maksimum - minimum
	peta = Control.new()
	peta.custom_minimum_size = Vector2(170, 170)
	peta.size = Vector2(170, 170)
	peta.mouse_filter = Control.MOUSE_FILTER_IGNORE
	peta.draw.connect(_gambar_peta)
	add_child(peta)

func _ke_peta(v: Vector3) -> Vector2:
	var skala := 150.0 / maxf(batas_ukuran.x, batas_ukuran.y)
	return Vector2(10.0 + (v.x - batas_min.x) * skala, 10.0 + (v.z - batas_min.y) * skala)

func _gambar_peta() -> void:
	peta.draw_rect(Rect2(Vector2.ZERO, Vector2(170, 170)), Color(0, 0, 0, 0.35))
	var garis := PackedVector2Array()
	for i in range(0, trek.titik.size(), 3):
		garis.append(_ke_peta(trek.titik[i]))
	garis.append(garis[0])
	peta.draw_polyline(garis, Color(1, 1, 1, 0.85), 4.0)
	for p in race.pembalap:
		var warna := Color("facc15") if p == race.pemain() else Color("f87171")
		peta.draw_circle(_ke_peta(p.kart.global_position), 6.0 if p == race.pemain() else 4.5, warna)

func _bangun_hasil() -> void:
	panel_hasil = PanelContainer.new()
	panel_hasil.set_anchors_preset(Control.PRESET_CENTER)
	panel_hasil.grow_horizontal = Control.GROW_DIRECTION_BOTH
	panel_hasil.grow_vertical = Control.GROW_DIRECTION_BOTH
	panel_hasil.visible = false
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 10)
	teks_hasil = RichTextLabel.new()
	teks_hasil.bbcode_enabled = true
	teks_hasil.fit_content = true
	teks_hasil.custom_minimum_size = Vector2(420, 220)
	kolom.add_child(teks_hasil)
	tombol_petualangan = Button.new()
	tombol_petualangan.text = "Lanjut Petualangan: ke Candi"
	tombol_petualangan.custom_minimum_size = Vector2(0, 64)
	tombol_petualangan.add_theme_color_override("font_color", Color("fde68a"))
	tombol_petualangan.pressed.connect(func() -> void: petualangan.emit())
	kolom.add_child(tombol_petualangan)
	var ulang := Button.new()
	ulang.text = "Main lagi"
	ulang.custom_minimum_size = Vector2(0, 60)
	ulang.pressed.connect(func() -> void: ulangi.emit())
	kolom.add_child(ulang)
	var menu := Button.new()
	menu.text = "Pilih karakter"
	menu.custom_minimum_size = Vector2(0, 60)
	menu.pressed.connect(func() -> void: ke_menu.emit())
	kolom.add_child(menu)
	panel_hasil.add_child(kolom)
	add_child(panel_hasil)

func _saat_hitung(angka: int) -> void:
	label_mundur.text = str(angka)
	label_mundur.add_theme_color_override("font_color", Color("ffd9d9"))
	waktu_mundur = 0.9
	_nyalakan_lampu(clampi(4 - angka, 1, 3), MERAH_LAMPU)
	waktu_lampu = 0.0

func _saat_mulai() -> void:
	label_mundur.text = "GO!"
	label_mundur.add_theme_color_override("font_color", HIJAU_LAMPU)
	waktu_mundur = 0.8
	_nyalakan_lampu(4, HIJAU_LAMPU)
	waktu_lampu = 1.4

func format_waktu(d: float) -> String:
	var menit := int(d / 60.0)
	return "%d:%05.2f" % [menit, d - menit * 60.0]

func _tampil_hasil() -> void:
	var t := "[center][b]Hasil balapan[/b][/center]\n"
	for p in race.urutan():
		var tanda := " (kamu)" if p == race.pemain() else ""
		var sisa := format_waktu(p.waktu_selesai) if p.selesai else "belum finis"
		t += "%d. %s%s  %s\n" % [p.posisi, p.nama, tanda, sisa]
	t += "\nPutaran tercepat kamu: %s" % (format_waktu(race.pemain().terbaik) if race.pemain().terbaik > 0.0 else "-")
	if kuis != null:
		t += "\nGerbang pengetahuan: %d benar dari %d soal (%s)" % [kuis.benar, kuis.total(), kuis.judul()]
	teks_hasil.text = t
	panel_hasil.visible = true

func emosi() -> Array:
	var p := race.pemain()
	if p.selesai:
		return ["Gembira!", Color("fde047")] if p.posisi <= int(ceil(race.pembalap.size() / 2.0)) else ["Kecewa", Color("cbd5e1")]
	if kart.waktu_boost > 0.0:
		return ["Antusias", Color("fdba74")]
	if kart.drift_aktif:
		return ["Bersemangat", Color("c4b5fd")]
	if p.putaran == race.jumlah_putaran - 1 and p.idx > int(trek.jumlah * 0.8):
		return ["Tegang", Color("fde68a")]
	if kart.kecepatan > kart.stats.kecepatan_maks * 0.85:
		return ["Fokus", Color("7dd3fc")]
	return ["Santai", Color("86efac")]

func _process(dt: float) -> void:
	if kart == null or race == null:
		return
	label_kecepatan.text = "%d km/j" % int(absf(kart.kecepatan) * 4.0)
	var p := race.pemain()
	label_putaran.text = "Putaran %d/%d" % [mini(p.putaran + 1, race.jumlah_putaran), race.jumlah_putaran]
	label_posisi.text = "%d / %d" % [p.posisi, race.pembalap.size()]
	label_waktu.text = format_waktu(race.waktu)
	var status := "Mode: %s" % kart.kontrol.nama_mode()
	if kart.drift_aktif:
		status += "  |  DRIFT %.1f" % kart.muatan_drift
	if kart.waktu_boost > 0.0:
		status += "  |  BOOST"
	if kuis != null:
		status += "  |  Kuis %d/%d benar" % [kuis.benar, kuis.total()]
	label_info.text = status
	var e := emosi()
	label_emosi.text = e[0]
	label_emosi.add_theme_color_override("font_color", e[1])
	label_fps.text = "%d FPS" % Engine.get_frames_per_second()
	if waktu_lampu > 0.0:
		waktu_lampu -= dt
		if waktu_lampu <= 0.0:
			papan_lampu.visible = false
	if waktu_intro > 0.0:
		waktu_intro -= dt
		lapis_intro.modulate.a = clampf(waktu_intro / 0.45, 0.0, 1.0)
		if waktu_intro <= 0.0:
			lapis_intro.visible = false
	if waktu_turbo > 0.0:
		waktu_turbo -= dt
		label_turbo.modulate.a = clampf(waktu_turbo / 0.4, 0.0, 1.0)
		label_turbo.pivot_offset = label_turbo.size / 2.0
		label_turbo.scale = label_turbo.scale.lerp(Vector2.ONE, 1.0 - exp(-10.0 * dt))
	if waktu_mundur > 0.0:
		waktu_mundur -= dt
		if waktu_mundur <= 0.0:
			label_mundur.text = ""
	var urut := race.urutan()
	for i in urut.size():
		var baris: Control = baris_potret[urut[i]]
		daftar.move_child(baris, i)
		baris.modulate = Color(1, 1, 1, 1) if urut[i] == p else Color(1, 1, 1, 0.8)
	peta.queue_redraw()
