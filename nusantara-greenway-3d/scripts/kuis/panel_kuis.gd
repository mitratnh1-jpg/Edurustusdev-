class_name PanelKuis
extends CanvasLayer

signal dijawab(benar: bool)

const WAKTU := 15.0
const WAKTU_MAKS := 60.0
const LEBAR := 820.0
const LEBAR_PANJANG := 1080.0
const TEPI_LAYAR := 14.0
const BACA_PER_DETIK := 13.0
const BACA_MAKS := 45.0
const LAJU_GULIR := 620.0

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
var teks_hadiah := Istilah.TENAGA + "."
var teks_hadiah_ulang := "Kamu berhasil setelah memakai petunjuk."
var teks_lanjut := "Lanjut balapan"
var gulir: ScrollContainer
var isi: VBoxContainer
var kisi: GridContainer
var gulir_ke_balikan := 0
var rapikan := 0
var salah_kali := 0
var menunggu_server := -1
var gagal_kirim := 0
var sisa_gulir := 0.0
var gaya_tombol: Dictionary = {}
var gaya_waktu: StyleBoxFlat

const WARNA_HURUF := [Color("0369a1"), Color("b45309"), Color("7e22ce"), Color("be185d")]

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
	kotak.custom_minimum_size = Vector2(LEBAR, 0)
	kotak.theme_type_variation = "PanelKertas"
	tengah.add_child(kotak)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 12)
	kotak.add_child(kolom)
	label_judul = _label(20, Color("0369a1"))
	kolom.add_child(label_judul)
	label_judul.add_theme_font_override("font", Huruf.tebal_lengkap())
	bilah_waktu = ProgressBar.new()
	bilah_waktu.max_value = WAKTU
	bilah_waktu.show_percentage = false
	bilah_waktu.custom_minimum_size = Vector2(0, 14)
	gaya_waktu = (bilah_waktu.get_theme_stylebox("fill") as StyleBoxFlat).duplicate() as StyleBoxFlat
	bilah_waktu.add_theme_stylebox_override("fill", gaya_waktu)
	kolom.add_child(bilah_waktu)
	gulir = ScrollContainer.new()
	gulir.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	gulir.scroll_deadzone = 12
	gulir.follow_focus = true
	kolom.add_child(gulir)
	isi = VBoxContainer.new()
	isi.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	isi.add_theme_constant_override("separation", 12)
	gulir.add_child(isi)
	isi.minimum_size_changed.connect(_atur_tinggi)
	label_tanya = _label(30, Tema.TINTA)
	label_tanya.add_theme_font_override("font", Huruf.tebal_lengkap())
	isi.add_child(label_tanya)
	kisi = GridContainer.new()
	kisi.columns = 2
	kisi.add_theme_constant_override("h_separation", 12)
	kisi.add_theme_constant_override("v_separation", 12)
	isi.add_child(kisi)
	for i in 4:
		var b := Button.new()
		b.theme_type_variation = "TombolJawab"
		b.custom_minimum_size = Vector2(0, 82)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.mouse_filter = Control.MOUSE_FILTER_PASS
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.add_theme_font_size_override("font_size", 24)
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.pressed.connect(_pilih.bind(i))
		kisi.add_child(b)
		b.add_theme_font_override("font", Huruf.tebal_lengkap())
		_beri_lencana(b, i)
		Tema.hidupkan(b)
		tombol.append(b)
	label_balikan = _label(22, Color("166534"))
	isi.add_child(label_balikan)
	tombol_lanjut = Button.new()
	tombol_lanjut.text = "Lanjut balapan"
	tombol_lanjut.theme_type_variation = "TombolUtama"
	tombol_lanjut.custom_minimum_size = Vector2(0, 60)
	Tema.hidupkan(tombol_lanjut)
	tombol_lanjut.add_theme_font_size_override("font_size", 24)
	tombol_lanjut.pressed.connect(_lanjut)
	kolom.add_child(tombol_lanjut)
	get_viewport().size_changed.connect(_atur_tinggi)
	PengawasInput.daftar(kotak, _fokus_awal)
	pemutar = AudioStreamPlayer.new()
	pemutar.bus = "SFX"
	add_child(pemutar)

func _fokus_awal() -> Control:
	if not aktif:
		return tombol_lanjut
	for b in tombol:
		if b.visible and not b.disabled:
			return b
	return null

func _pindah_fokus() -> void:
	for b in tombol:
		b.focus_mode = Control.FOCUS_NONE if b.disabled else Control.FOCUS_ALL
	if PengawasInput.pakai_tombol() and is_instance_valid(PengawasInput.aktif):
		PengawasInput.aktif.fokuskan()

func _beri_lencana(b: Button, i: int) -> void:
	for keadaan in ["normal", "hover", "pressed", "hover_pressed", "disabled"]:
		for jenis in ["TombolJawab", "TombolBenar", "TombolSalah"]:
			var g := (ThemeDB.get_default_theme().get_stylebox(keadaan, jenis) as StyleBoxFlat).duplicate() as StyleBoxFlat
			g.content_margin_left = 70.0
			gaya_tombol[jenis + keadaan] = g
	var bulat := Panel.new()
	bulat.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bulat.add_theme_stylebox_override("panel", Tema.gaya(WARNA_HURUF[i], 22, Color(1, 1, 1, 0.85), 2, 2, 0, 0))
	bulat.anchor_top = 0.5
	bulat.anchor_bottom = 0.5
	bulat.offset_left = 14
	bulat.offset_right = 58
	bulat.offset_top = -24
	bulat.offset_bottom = 20
	var huruf := Tema.judul(char(65 + i), 23)
	huruf.set_anchors_preset(Control.PRESET_FULL_RECT)
	huruf.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	huruf.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	huruf.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bulat.add_child(huruf)
	b.add_child(bulat)
	_rupa(b, "TombolJawab")

func _rupa(b: Button, jenis: String) -> void:
	b.theme_type_variation = jenis
	for keadaan in ["normal", "hover", "pressed", "hover_pressed", "disabled"]:
		b.add_theme_stylebox_override(keadaan, gaya_tombol[jenis + keadaan])

func _huruf_soal() -> int:
	var n := str(soal.get("tanya", "")).length()
	for p in soal.get("pilihan", []):
		n += str(p).length()
	return n

func _ruang() -> Vector2:
	var a := Tema.aman()
	var layar := kotak.get_viewport_rect().size
	return layar - Vector2(a.x + a.z, a.y + a.w) - Vector2.ONE * TEPI_LAYAR * 2.0

func _atur_tinggi() -> void:
	if not visible:
		return
	var ruang := _ruang()
	kotak.custom_minimum_size.x = minf(LEBAR_PANJANG if _huruf_soal() > 220 else LEBAR, ruang.x)
	var kolom := kotak.get_child(0) as VBoxContainer
	var gaya := kotak.get_theme_stylebox("panel")
	var lebar_isi := kotak.custom_minimum_size.x - gaya.get_minimum_size().x - 10.0
	label_tanya.custom_minimum_size.x = lebar_isi
	label_balikan.custom_minimum_size.x = lebar_isi
	for b in tombol:
		b.custom_minimum_size.x = floorf((lebar_isi - 12.0) / 2.0)
	var tetap := gaya.get_minimum_size().y
	for c: Control in kolom.get_children():
		if c != gulir and c.visible:
			tetap += c.get_combined_minimum_size().y + float(kolom.get_theme_constant("separation"))
	gulir.custom_minimum_size.y = minf(isi.get_combined_minimum_size().y, maxf(ruang.y - tetap, 80.0))
	kotak.reset_size()

static func waktu_baca(teks: String, dasar: float) -> float:
	return clampf(maxf(dasar, 2.5 + float(teks.length()) / BACA_PER_DETIK), dasar, BACA_MAKS)

func _tunjukkan_balikan() -> void:
	gulir_ke_balikan = 4
	rapikan = 4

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
	s = TugasGuru.pilih(s)
	soal = s
	menunggu_server = -1
	gagal_kirim = 0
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
		b.focus_mode = Control.FOCUS_ALL
		_rupa(b, "TombolJawab")
		b.add_theme_font_size_override("font_size", 24 if terpanjang <= 40 else (20 if terpanjang <= 80 else 17))
		if b.visible:
			b.text = str(pilihan[i])
	label_balikan.text = ""
	salah_kali = 0
	tombol_lanjut.visible = false
	tombol_lanjut.text = teks_lanjut
	sisa = waktu_soal(s)
	bilah_waktu.max_value = sisa
	aktif = true
	visible = true
	gulir.scroll_vertical = 0
	gulir_ke_balikan = 0
	rapikan = 6
	_atur_tinggi()
	latar.modulate.a = 0.0
	create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS).tween_property(latar, "modulate:a", 1.0, 0.2)
	Tema.muncul.call_deferred(kotak)
	get_tree().paused = true
	_bunyi("gerbang")

func _kirim(i: int) -> void:
	menunggu_server = i
	for b in tombol:
		b.disabled = true
	tombol_lanjut.visible = false
	label_balikan.add_theme_color_override("font_color", Color("0369a1"))
	label_balikan.text = "Memeriksa jawaban..."
	_atur_tinggi()
	_pindah_fokus()
	_tunjukkan_balikan()
	TugasGuru.jawab(str(soal["id"]), i)

func _cek_kiriman() -> void:
	var h := TugasGuru.kiriman(soal)
	if h.is_empty():
		return
	var i := menunggu_server
	menunggu_server = -1
	if not h.get("gagal", false):
		for j in tombol.size():
			tombol[j].disabled = false
		_pilih(i)
		if not aktif and not TugasGuru.hasil.is_empty() and typeof(h.get("hasil")) == TYPE_DICTIONARY:
			label_balikan.text += "\nSemua soal tugas sudah terjawab. " + TugasGuru.nilai()
			menunggu_lanjut = waktu_baca(label_balikan.text, 4.5)
			bilah_waktu.max_value = menunggu_lanjut
			_atur_tinggi()
		return
	label_balikan.add_theme_color_override("font_color", Color("b45309"))
	var pesan := str(h.get("pesan", ""))
	if h.get("mati", false):
		label_balikan.text = (pesan if pesan != "" else "Tugas ini sudah ditutup.") + " Kamu tetap bisa melanjutkan permainan."
		_lewati()
		menunggu_lanjut = waktu_baca(label_balikan.text, 6.0)
		bilah_waktu.max_value = menunggu_lanjut
	else:
		gagal_kirim += 1
		label_balikan.text = (pesan if pesan != "" else "Internet terputus, jawabanmu belum terkirim.") + " Pilih lagi jawabanmu untuk mengirim ulang."
		for b in tombol:
			b.disabled = false
		sisa = waktu_soal(soal)
		bilah_waktu.max_value = sisa
		tombol_lanjut.visible = gagal_kirim >= 2
		tombol_lanjut.text = "Lewati dulu"
	_atur_tinggi()
	_pindah_fokus()
	_tunjukkan_balikan()

func _lewati() -> void:
	aktif = false
	hasil_benar = false
	salah_kali = maxi(salah_kali, 1)
	tombol_lanjut.visible = true

func _pilih(i: int) -> void:
	if not aktif or menunggu_server >= 0:
		return
	if not soal.has("benar") and i >= 0:
		_kirim(i)
		return
	var benar_i := int(soal.get("benar", -2))
	if i != benar_i:
		_beri_petunjuk(i)
		return
	aktif = false
	hasil_benar = salah_kali == 0
	for j in tombol.size():
		tombol[j].disabled = true
		if j == benar_i:
			_rupa(tombol[j], "TombolBenar")
	var jelas := str(soal.get("penjelasan", ""))
	label_balikan.add_theme_color_override("font_color", Color("166534"))
	label_balikan.text = "%s %s %s" % [Istilah.JAWABAN_TEPAT, teks_hadiah if salah_kali == 0 else teks_hadiah_ulang, jelas]
	_bunyi("benar")
	tombol_lanjut.visible = true
	menunggu_lanjut = waktu_baca(label_balikan.text, 4.5)
	bilah_waktu.max_value = menunggu_lanjut
	gaya_waktu.bg_color = Color("0284c7")
	_atur_tinggi()
	_pindah_fokus()
	_tunjukkan_balikan()

func _beri_petunjuk(i: int) -> void:
	salah_kali += 1
	if i >= 0:
		tombol[i].disabled = true
		_rupa(tombol[i], "TombolSalah")
	var jelas := str(soal.get("penjelasan", ""))
	label_balikan.add_theme_color_override("font_color", Color("b45309"))
	var awal := "Waktu habis. " if i < 0 else Istilah.BELUM_TEPAT + " Pilihan itu sudah dicoret. "
	if salah_kali >= 2 and jelas != "":
		label_balikan.text = awal + "%s: %s %s!" % [Istilah.PETUNJUK_BELAJAR, jelas, Istilah.COBA_LAGI]
	else:
		label_balikan.text = awal + "Baca lagi soalnya pelan-pelan. %s!" % Istilah.COBA_LAGI
	sisa = waktu_soal(soal) + float(label_balikan.text.length()) / BACA_PER_DETIK
	bilah_waktu.max_value = sisa
	_bunyi("salah")
	_atur_tinggi()
	_pindah_fokus()
	_tunjukkan_balikan()

func _lanjut() -> void:
	if aktif and visible and menunggu_server < 0 and gagal_kirim >= 2 and tombol_lanjut.visible:
		_lewati()
	if aktif or not visible:
		return
	visible = false
	get_tree().paused = false
	dijawab.emit(hasil_benar)

func _process(dt: float) -> void:
	if not visible:
		return
	if rapikan > 0:
		rapikan -= 1
		_atur_tinggi()
	if gulir_ke_balikan > 0:
		gulir_ke_balikan -= 1
		if gulir_ke_balikan == 0:
			gulir.ensure_control_visible(label_balikan)
	var geser := Input.get_axis("kamera_atas", "kamera_bawah")
	if geser != 0.0:
		sisa_gulir += geser * LAJU_GULIR * dt
		gulir.scroll_vertical += int(sisa_gulir)
		sisa_gulir -= int(sisa_gulir)
	if aktif and menunggu_server >= 0:
		_cek_kiriman()
	elif aktif:
		sisa -= dt
		bilah_waktu.value = maxf(sisa, 0.0)
		gaya_waktu.bg_color = Color("16a34a").lerp(Color("dc2626"), smoothstep(0.55, 0.9, 1.0 - sisa / maxf(bilah_waktu.max_value, 0.1)))
		if sisa <= 0.0:
			_pilih(-1)
	elif menunggu_lanjut > 0.0:
		menunggu_lanjut -= dt
		bilah_waktu.value = maxf(menunggu_lanjut, 0.0)
		if menunggu_lanjut <= 0.0:
			_lanjut()
