class_name PilihJalur
extends CanvasLayer

signal dipilih(jalur: int)
signal batal

const JUDUL := "PILIH JALUR EKSPEDISI"
const LEBAR_KARTU := 338.0
const SEMUA_SAMA := "Semua jalur: cerita, benda peninggalan, materi belajar, dan akhir ekspedisi sama."

var kartu: Array[Button] = []
var kini := JalurEkspedisi.BAWAAN
var anak_judul := "Tentukan bagaimana kamu akan menjelajahi Nusantara."
var catatan: Array[String] = []
var tombol_kembali: Button
var latar: ColorRect

static func buka(induk: Node, jalur: int, saat_pilih: Callable, saat_batal := Callable()) -> PilihJalur:
	var p := PilihJalur.new()
	p.kini = jalur
	p.dipilih.connect(saat_pilih)
	if saat_batal.is_valid():
		p.batal.connect(saat_batal)
	induk.add_child(p)
	return p

func _init() -> void:
	layer = 30
	process_mode = Node.PROCESS_MODE_ALWAYS

func _ready() -> void:
	latar = ColorRect.new()
	latar.color = Color(0.02, 0.05, 0.15, 0.985)
	latar.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(latar)
	var tengah := CenterContainer.new()
	tengah.set_anchors_preset(Control.PRESET_FULL_RECT)
	latar.add_child(tengah)
	var ringkas := get_viewport().get_visible_rect().size.y < 700.0
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 8 if ringkas else 14)
	tengah.add_child(kolom)
	var judul := Tema.judul_kuno(JUDUL, 36 if ringkas else 42, Tema.EMAS)
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kolom.add_child(judul)
	kolom.add_child(_teks(anak_judul, 20, Color(0.9, 0.94, 1.0)))
	var baris := HBoxContainer.new()
	baris.alignment = BoxContainer.ALIGNMENT_CENTER
	baris.add_theme_constant_override("separation", 14)
	kolom.add_child(baris)
	for j in JalurEkspedisi.PROFIL.size():
		var k := _kartu(j, ringkas)
		kartu.append(k)
		baris.add_child(k)
	kolom.add_child(_teks(SEMUA_SAMA, 18, Color("bbf7d0")))
	tombol_kembali = Button.new()
	tombol_kembali.theme_type_variation = "TombolMerah"
	tombol_kembali.text = "Kembali"
	tombol_kembali.custom_minimum_size = Vector2(220, 54)
	tombol_kembali.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	tombol_kembali.add_theme_font_size_override("font_size", 20)
	tombol_kembali.pressed.connect(_batalkan)
	Tema.hidupkan(tombol_kembali)
	kolom.add_child(tombol_kembali)
	PengawasInput.daftar(latar, func() -> Control: return kartu[kini], _batalkan)

func pilih(j: int) -> void:
	if is_queued_for_deletion():
		return
	queue_free()
	dipilih.emit(j)

func _batalkan() -> void:
	if is_queued_for_deletion():
		return
	queue_free()
	batal.emit()

func _teks(isi: String, ukuran: int, warna: Color, rata := HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := Label.new()
	l.text = isi
	l.horizontal_alignment = rata
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.add_theme_font_override("font", Huruf.biasa())
	l.add_theme_font_size_override("font_size", ukuran)
	l.add_theme_color_override("font_color", warna)
	return l

func _kartu(j: int, ringkas: bool) -> Button:
	var d: Dictionary = JalurEkspedisi.PROFIL[j]
	var warna := Tema.tinta_dari(d["warna"])
	var tombol := Button.new()
	tombol.theme_type_variation = "TombolKartu"
	tombol.pressed.connect(pilih.bind(j))
	Tema.hidupkan(tombol)
	var bingkai := MarginContainer.new()
	bingkai.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bingkai.set_anchors_preset(Control.PRESET_FULL_RECT)
	for sisi: String in ["left", "right", "top", "bottom"]:
		bingkai.add_theme_constant_override("margin_" + sisi, 22)
	tombol.add_child(bingkai)
	var isi := VBoxContainer.new()
	isi.mouse_filter = Control.MOUSE_FILTER_IGNORE
	isi.add_theme_constant_override("separation", 4 if ringkas else 8)
	bingkai.add_child(isi)
	var kepala := HBoxContainer.new()
	kepala.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kepala.add_theme_constant_override("separation", 10)
	isi.add_child(kepala)
	var gambar := Control.new()
	gambar.custom_minimum_size = Vector2(58, 40)
	gambar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	gambar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	gambar.draw.connect(func() -> void: JalurEkspedisi.gambar_puncak(gambar, Rect2(Vector2.ZERO, gambar.size), j))
	kepala.add_child(gambar)
	var nama := VBoxContainer.new()
	nama.mouse_filter = Control.MOUSE_FILTER_IGNORE
	nama.add_theme_constant_override("separation", -4)
	kepala.add_child(nama)
	var judul := Tema.judul_kuno(d["nama"], 27)
	judul.mouse_filter = Control.MOUSE_FILTER_IGNORE
	nama.add_child(judul)
	var tanda := " (disarankan)" if j == JalurEkspedisi.BAWAAN else ""
	var tingkat := _teks(String(d["tingkat"]) + tanda, 18, warna, HORIZONTAL_ALIGNMENT_LEFT)
	tingkat.autowrap_mode = TextServer.AUTOWRAP_OFF
	nama.add_child(tingkat)
	var uraian := _teks(d["isi"], 18, Tema.TINTA, HORIZONTAL_ALIGNMENT_LEFT)
	uraian.custom_minimum_size.y = 78
	isi.add_child(uraian)
	for r: Array in d["ringkas"]:
		var baris := HBoxContainer.new()
		baris.mouse_filter = Control.MOUSE_FILTER_IGNORE
		isi.add_child(baris)
		var kiri := _teks(r[0], 18, Tema.TINTA_MUDA, HORIZONTAL_ALIGNMENT_LEFT)
		kiri.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		baris.add_child(kiri)
		var kanan := _teks(r[1], 18, warna, HORIZONTAL_ALIGNMENT_RIGHT)
		kanan.autowrap_mode = TextServer.AUTOWRAP_OFF
		kanan.add_theme_font_override("font", Huruf.tebal())
		baris.add_child(kanan)
	if j < catatan.size():
		isi.add_child(_teks(catatan[j], 17, Tema.TINTA_JUDUL, HORIZONTAL_ALIGNMENT_LEFT))
	elif j == kini:
		isi.add_child(_teks("Jalurmu sekarang", 17, Tema.TINTA_JUDUL, HORIZONTAL_ALIGNMENT_LEFT))
	tombol.custom_minimum_size = Vector2(LEBAR_KARTU, 0)
	bingkai.minimum_size_changed.connect(func() -> void: tombol.custom_minimum_size.y = bingkai.get_combined_minimum_size().y)
	return tombol
