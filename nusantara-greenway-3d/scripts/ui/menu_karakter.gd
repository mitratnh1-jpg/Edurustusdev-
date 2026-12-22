class_name MenuKarakter
extends CanvasLayer

signal dipilih(id: String)
signal lanjutkan

var kuis_aktif := true

const DAFTAR := [
	{"id": "rutu", "nama": "RUTU", "jenjang": "SD", "ciri": "Seimbang, mudah dikendalikan", "warna": Color("38bdf8")},
	{"id": "kira", "nama": "KIRA", "jenjang": "SMP", "ciri": "Paling cepat dan lincah", "warna": Color("f472b6")},
	{"id": "arka", "nama": "ARKA", "jenjang": "SMA/SMK", "ciri": "Berat dan stabil", "warna": Color("f87171")},
]

func _enter_tree() -> void:
	JedaWeb.kabari_menu(true)

func _exit_tree() -> void:
	JedaWeb.kabari_menu(false)

func _ready() -> void:
	layer = 20
	var latar := TextureRect.new()
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(0.02, 0.07, 0.2, 0.62), Color(0.02, 0.06, 0.17, 0.9)])
	g.offsets = PackedFloat32Array([0.0, 1.0])
	var tx := GradientTexture2D.new()
	tx.gradient = g
	tx.fill = GradientTexture2D.FILL_RADIAL
	tx.fill_from = Vector2(0.5, 0.35)
	tx.fill_to = Vector2(1.05, 1.0)
	latar.texture = tx
	latar.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	latar.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(latar)
	var tengah := CenterContainer.new()
	tengah.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(tengah)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 12)
	tengah.add_child(kolom)
	var judul := Tema.judul("Nusantara Greenway 3D", 44, Tema.EMAS)
	judul.add_theme_color_override("font_shadow_color", Color(0, 0.02, 0.1, 0.6))
	judul.add_theme_constant_override("shadow_offset_y", 3)
	judul.add_theme_constant_override("shadow_outline_size", 8)
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kolom.add_child(judul)
	kolom.add_child(_teks("Pilih pembalap", 21, Color(0.86, 0.91, 1.0)))
	var baris := HBoxContainer.new()
	baris.alignment = BoxContainer.ALIGNMENT_CENTER
	baris.add_theme_constant_override("separation", 22)
	kolom.add_child(baris)
	for d in DAFTAR:
		baris.add_child(_kartu(d))
	var simpanan := Petualangan.muat()
	if simpanan.bisa_dilanjutkan():
		var lanjut := Button.new()
		lanjut.theme_type_variation = "TombolEmas"
		lanjut.text = "Lanjutkan Petualangan: %s (%s)" % [simpanan.nama_lanjutan(), Petualangan.NAMA_KARAKTER.get(simpanan.karakter, simpanan.karakter)]
		lanjut.custom_minimum_size = Vector2(0, 58)
		lanjut.add_theme_font_size_override("font_size", 21)
		lanjut.pressed.connect(func() -> void: lanjutkan.emit())
		lanjut.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		Tema.hidupkan(lanjut)
		kolom.add_child(lanjut)
	var data := BankSoal.muat()
	var jumlah: int = (data["soal"] as Array).size()
	var info := _teks(("Kuis dari guru: %s (%d soal)" if data.get("dari_guru", false) else "%s (%d soal). Guru bisa mengirim kuis dari Game Studio.") % [data["judul"], jumlah], 18, Color(0.86, 0.91, 1.0))
	info.add_theme_font_override("font", ThemeDB.fallback_font)
	info.custom_minimum_size = Vector2(600, 0)
	kolom.add_child(info)
	kolom.add_child(_teks("Gerbang pengetahuan wajib: 3 soal tiap putaran", 18, Color("fde68a")))

func _teks(isi: String, ukuran: int, warna: Color) -> Label:
	var l := Label.new()
	l.text = isi
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.add_theme_font_override("font", Huruf.biasa())
	l.add_theme_font_size_override("font_size", ukuran)
	l.add_theme_color_override("font_color", warna)
	return l

func _kartu(d: Dictionary) -> Button:
	var warna: Color = d["warna"]
	var tombol := Button.new()
	tombol.theme_type_variation = "TombolKartu"
	tombol.custom_minimum_size = Vector2(230, 312)
	tombol.pressed.connect(func() -> void: dipilih.emit(d["id"]))
	Tema.hidupkan(tombol)
	var isi := VBoxContainer.new()
	isi.set_anchors_preset(Control.PRESET_FULL_RECT)
	isi.offset_left = 14
	isi.offset_right = -14
	isi.offset_top = 12
	isi.offset_bottom = -14
	isi.mouse_filter = Control.MOUSE_FILTER_IGNORE
	isi.alignment = BoxContainer.ALIGNMENT_CENTER
	isi.add_theme_constant_override("separation", 5)
	tombol.add_child(isi)
	var gambar := TextureRect.new()
	gambar.texture = load("res://assets/characters/%s-potret.webp" % d["id"])
	gambar.custom_minimum_size = Vector2(160, 160)
	gambar.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	gambar.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	gambar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var cahaya := Control.new()
	cahaya.set_anchors_preset(Control.PRESET_FULL_RECT)
	cahaya.show_behind_parent = true
	cahaya.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cahaya.draw.connect(func() -> void: cahaya.draw_texture_rect(Tema.sorot(), Rect2(cahaya.size / 2.0 - Vector2(105, 100), Vector2(210, 200)), false, Color(warna, 0.6)))
	gambar.add_child(cahaya)
	isi.add_child(gambar)
	var nama := Tema.judul(d["nama"], 28)
	nama.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	nama.mouse_filter = Control.MOUSE_FILTER_IGNORE
	isi.add_child(nama)
	var lencana := PanelContainer.new()
	lencana.add_theme_stylebox_override("panel", Tema.gaya(Color(warna, 0.95), 13, Color(0, 0, 0, 0), 0, 0, 14, 2))
	lencana.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	lencana.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var jenjang := Tema.judul(d["jenjang"], 16, Tema.TINTA)
	lencana.add_child(jenjang)
	isi.add_child(lencana)
	isi.add_child(_teks(d["ciri"], 17, Color(0.88, 0.93, 1.0)))
	return tombol
