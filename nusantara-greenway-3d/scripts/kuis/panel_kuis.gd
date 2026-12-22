class_name PanelKuis
extends CanvasLayer

signal dijawab(benar: bool)

const WAKTU := 15.0
const WAKTU_MAKS := 60.0

var soal: Dictionary = {}
var latar: ColorRect
var kotak: PanelContainer
var label_judul: Label
var label_tanya: Label
var label_balikan: Label
var bilah_waktu: ProgressBar
var tombol: Array[Button] = []
var tombol_lanjut: Button
var sisa := 0.0
var aktif := false
var menunggu_lanjut := 0.0
var hasil_benar := false
var pemutar: AudioStreamPlayer
var teks_hadiah := "Dapat BOOST."
var teks_lanjut := "Lanjut balapan"
var coba_lagi := false
var salah_kali := 0

func _ready() -> void:
	layer = 30
	process_mode = Node.PROCESS_MODE_ALWAYS
	visible = false
	latar = ColorRect.new()
	latar.color = Color(0.02, 0.05, 0.15, 0.55)
	latar.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(latar)
	var tengah := CenterContainer.new()
	tengah.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(tengah)
	kotak = PanelContainer.new()
	kotak.custom_minimum_size = Vector2(760, 0)
	var gaya := StyleBoxFlat.new()
	gaya.bg_color = Color("fffdf5")
	gaya.border_color = Color("1b216a")
	gaya.set_border_width_all(4)
	gaya.set_corner_radius_all(18)
	gaya.set_content_margin_all(22)
	kotak.add_theme_stylebox_override("panel", gaya)
	tengah.add_child(kotak)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 14)
	kotak.add_child(kolom)
	label_judul = _label(20, Color("0369a1"))
	kolom.add_child(label_judul)
	label_tanya = _label(30, Color("0c1445"))
	kolom.add_child(label_tanya)
	bilah_waktu = ProgressBar.new()
	bilah_waktu.max_value = WAKTU
	bilah_waktu.show_percentage = false
	bilah_waktu.custom_minimum_size = Vector2(0, 12)
	kolom.add_child(bilah_waktu)
	var kisi := GridContainer.new()
	kisi.columns = 2
	kisi.add_theme_constant_override("h_separation", 12)
	kisi.add_theme_constant_override("v_separation", 12)
	kolom.add_child(kisi)
	for i in 4:
		var b := Button.new()
		b.custom_minimum_size = Vector2(350, 84)
		b.add_theme_font_size_override("font_size", 24)
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.pressed.connect(_pilih.bind(i))
		kisi.add_child(b)
		tombol.append(b)
	label_balikan = _label(22, Color("166534"))
	kolom.add_child(label_balikan)
	tombol_lanjut = Button.new()
	tombol_lanjut.text = "Lanjut balapan"
	tombol_lanjut.custom_minimum_size = Vector2(0, 64)
	tombol_lanjut.add_theme_font_size_override("font_size", 24)
	tombol_lanjut.pressed.connect(_lanjut)
	kolom.add_child(tombol_lanjut)
	pemutar = AudioStreamPlayer.new()
	pemutar.bus = "SFX"
	add_child(pemutar)

static func ukuran_tanya(teks: String) -> int:
	var n := teks.length()
	if n <= 90:
		return 30
	if n <= 180:
		return 25
	return 21

static func waktu_soal(s: Dictionary) -> float:
	if s.has("waktu"):
		return clampf(float(s["waktu"]), 5.0, WAKTU_MAKS)
	var huruf := str(s.get("tanya", "")).length()
	for p in s.get("pilihan", []):
		huruf += str(p).length()
	return clampf(WAKTU + float(maxi(huruf - 120, 0)) / 12.0, WAKTU, WAKTU_MAKS)

func _label(ukuran: int, warna: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", ukuran)
	l.add_theme_color_override("font_color", warna)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l

func _bunyi(nama: String) -> void:
	pemutar.stream = load("res://assets/audio/%s.wav" % nama)
	pemutar.play()

func tampil(s: Dictionary, judul: String) -> void:
	soal = s
	label_judul.text = judul
	label_tanya.text = str(s["tanya"])
	label_tanya.add_theme_font_size_override("font_size", ukuran_tanya(label_tanya.text))
	var pilihan: Array = s["pilihan"]
	var terpanjang := 0
	for p in pilihan:
		terpanjang = maxi(terpanjang, str(p).length())
	for i in tombol.size():
		var b := tombol[i]
		b.visible = i < pilihan.size()
		b.disabled = false
		b.modulate = Color.WHITE
		b.add_theme_font_size_override("font_size", 24 if terpanjang <= 40 else (20 if terpanjang <= 80 else 17))
		if b.visible:
			b.text = "%s. %s" % [char(65 + i), pilihan[i]]
	label_balikan.text = ""
	salah_kali = 0
	tombol_lanjut.visible = false
	tombol_lanjut.text = teks_lanjut
	sisa = waktu_soal(s)
	bilah_waktu.max_value = sisa
	aktif = true
	visible = true
	get_tree().paused = true
	_bunyi("gerbang")

func _pilih(i: int) -> void:
	if not aktif:
		return
	var benar_i := int(soal["benar"])
	if coba_lagi and i != benar_i:
		_beri_petunjuk(i)
		return
	aktif = false
	hasil_benar = i == benar_i
	for j in tombol.size():
		tombol[j].disabled = true
		if j == benar_i:
			tombol[j].modulate = Color(0.7, 1.0, 0.7)
		elif j == i:
			tombol[j].modulate = Color(1.0, 0.65, 0.65)
	var jelas := str(soal.get("penjelasan", ""))
	if hasil_benar:
		label_balikan.add_theme_color_override("font_color", Color("166534"))
		label_balikan.text = "Benar! %s %s" % [teks_hadiah, jelas]
		_bunyi("benar")
	else:
		label_balikan.add_theme_color_override("font_color", Color("b91c1c"))
		var pilihan: Array = soal["pilihan"]
		var awal := "Waktu habis. " if i < 0 else "Belum tepat. "
		label_balikan.text = awal + "Jawaban: %s. %s" % [pilihan[benar_i], jelas]
		_bunyi("salah")
	tombol_lanjut.visible = true
	menunggu_lanjut = 4.5 if hasil_benar else 6.0

func _beri_petunjuk(i: int) -> void:
	salah_kali += 1
	if i >= 0:
		tombol[i].disabled = true
		tombol[i].modulate = Color(1.0, 0.65, 0.65)
	var jelas := str(soal.get("penjelasan", ""))
	label_balikan.add_theme_color_override("font_color", Color("b45309"))
	var awal := "Waktu habis. " if i < 0 else "Belum tepat, pilihan itu sudah dicoret. "
	if salah_kali >= 2 and jelas != "":
		label_balikan.text = awal + "Petunjuk: %s Coba lagi!" % jelas
	else:
		label_balikan.text = awal + "Baca lagi soalnya pelan-pelan, lalu coba lagi!"
	sisa = waktu_soal(soal)
	_bunyi("salah")

func _lanjut() -> void:
	if aktif or not visible:
		return
	visible = false
	get_tree().paused = false
	dijawab.emit(hasil_benar)

func _process(dt: float) -> void:
	if not visible:
		return
	if aktif:
		sisa -= dt
		bilah_waktu.value = maxf(sisa, 0.0)
		if sisa <= 0.0:
			_pilih(-1)
	elif menunggu_lanjut > 0.0:
		menunggu_lanjut -= dt
		if menunggu_lanjut <= 0.0:
			_lanjut()
