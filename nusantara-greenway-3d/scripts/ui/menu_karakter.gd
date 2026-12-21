class_name MenuKarakter
extends CanvasLayer

signal dipilih(id: String)

const DAFTAR := [
	{"id": "rutu", "nama": "RUTU", "jenjang": "SD", "ciri": "Seimbang, mudah dikendalikan"},
	{"id": "kira", "nama": "KIRA", "jenjang": "SMP", "ciri": "Paling cepat dan lincah"},
	{"id": "arka", "nama": "ARKA", "jenjang": "SMA/SMK", "ciri": "Berat dan stabil"},
]

func _ready() -> void:
	layer = 20
	var latar := ColorRect.new()
	latar.color = Color(0.03, 0.09, 0.2, 0.92)
	latar.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(latar)
	var tengah := CenterContainer.new()
	tengah.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(tengah)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 16)
	tengah.add_child(kolom)
	var judul := Label.new()
	judul.text = "Nusantara Greenway 3D"
	judul.add_theme_font_size_override("font_size", 40)
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kolom.add_child(judul)
	var sub := Label.new()
	sub.text = "Pilih pembalap"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kolom.add_child(sub)
	var baris := HBoxContainer.new()
	baris.add_theme_constant_override("separation", 16)
	kolom.add_child(baris)
	for d in DAFTAR:
		var tombol := Button.new()
		tombol.custom_minimum_size = Vector2(190, 300)
		tombol.pressed.connect(func() -> void: dipilih.emit(d["id"]))
		var isi := VBoxContainer.new()
		isi.set_anchors_preset(Control.PRESET_FULL_RECT)
		isi.mouse_filter = Control.MOUSE_FILTER_IGNORE
		isi.alignment = BoxContainer.ALIGNMENT_CENTER
		var gambar := TextureRect.new()
		gambar.texture = load("res://assets/characters/%s-potret.webp" % d["id"])
		gambar.custom_minimum_size = Vector2(170, 170)
		gambar.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		gambar.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		gambar.mouse_filter = Control.MOUSE_FILTER_IGNORE
		isi.add_child(gambar)
		for teks in [d["nama"], d["jenjang"], d["ciri"]]:
			var l := Label.new()
			l.text = teks
			l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			l.mouse_filter = Control.MOUSE_FILTER_IGNORE
			isi.add_child(l)
		tombol.add_child(isi)
		baris.add_child(tombol)
