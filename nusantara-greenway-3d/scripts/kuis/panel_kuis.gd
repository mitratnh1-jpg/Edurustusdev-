class_name PanelKuis
extends CanvasLayer

signal dijawab(benar: bool)
signal bantuan_selesai

const GRUP := "panel_kuis"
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
var tombol_baca: Button
var sisa := 0.0
var aktif := false
var menunggu_lanjut := 0.0
var hasil_benar := false
var pemutar: AudioStreamPlayer
var teks_hadiah := ""
var teks_lanjut := "Lanjut balapan"
var gulir: ScrollContainer
var isi: VBoxContainer
var kisi: GridContainer
var gulir_ke_balikan := 0
var rapikan := 0
var salah_kali := 0
var dilewati := false
var tahap := "utama"
var tahap_berikut := ""
var dicoba: Array = []
var salah_dukungan: Array[int] = []
var urutan: Array[int] = []
var tanpa_waktu := false
var otomatis := 0.0
var hanya_bantuan := false
var kabar_nilai := false
var judul_soal := ""
var label_antar: Label
var menunggu_server := -1
var gagal_kirim := 0
var sisa_gulir := 0.0
var gaya_tombol: Dictionary = {}
var gaya_waktu: StyleBoxFlat
var menyiapkan := false
var soal_siap: Dictionary = {}

static var bergerak: PanelKuis

const WARNA_HURUF := [Color("0369a1"), Color("b45309"), Color("7e22ce"), Color("be185d")]

func _ready() -> void:
	layer = 30
	add_to_group(GRUP)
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
	var kepala := HBoxContainer.new()
	kepala.add_theme_constant_override("separation", 12)
	kolom.add_child(kepala)
	label_judul = _label(20, Tema.TINTA_JUDUL)
	label_judul.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kepala.add_child(label_judul)
	tombol_baca = Button.new()
	tombol_baca.text = "Bacakan soal"
	tombol_baca.custom_minimum_size = Vector2(0, 52)
	tombol_baca.add_theme_font_size_override("font_size", 20)
	tombol_baca.pressed.connect(_bacakan)
	kepala.add_child(tombol_baca)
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
	label_antar = _label(19, Tema.TINTA_JUDUL)
	isi.add_child(label_antar)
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
		b.pressed.connect(_tekan.bind(i))
		kisi.add_child(b)
		b.add_theme_font_override("font", Huruf.tebal_lengkap())
		_beri_lencana(b, i)
		Tema.hidupkan(b)
		tombol.append(b)
	label_balikan = _label(22, Tema.TINTA_HIJAU)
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

func hangatkan() -> void:
	visible = true
	_atur_tinggi()
	visible = false

func _fokus_awal() -> Control:
	if aktif:
		for b in tombol:
			if b.visible and not b.disabled:
				return b
	return tombol_lanjut if tombol_lanjut.visible else null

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
	label_antar.custom_minimum_size.x = lebar_isi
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
		return AturanGuru.waktu(s, clampf(float(s["waktu"]), 5.0, WAKTU_MAKS))
	var huruf := str(s.get("tanya", "")).length()
	for p in s.get("pilihan", []):
		huruf += str(p).length()
	return AturanGuru.waktu(s, clampf(WAKTU + float(maxi(huruf - 120, 0)) / 12.0, WAKTU, WAKTU_MAKS))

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

func siapkan_soal(s: Dictionary, judul: String) -> void:
	if visible or aktif or s.is_empty():
		return
	soal = s
	judul_soal = judul
	salah_kali = 0
	dicoba = []
	hanya_bantuan = false
	tanpa_waktu = AturanGuru.tanpa_batas(soal)
	menyiapkan = true
	_buka("utama")
	hangatkan()
	menyiapkan = false
	soal_siap = s

func _pakai_siap(judul: String) -> bool:
	var sama := is_same(soal, soal_siap) and not soal_siap.is_empty() and judul_soal == judul and salah_kali == 0
	soal_siap = {}
	return sama

func tampil(s: Dictionary, judul: String) -> void:
	var catatan := BantuanBelajar.baca()
	var siap := catatan.is_empty() and is_same(s, soal_siap) and _pakai_siap(judul)
	soal = TugasGuru.pilih(s) if catatan.is_empty() else catatan["soal"]
	judul_soal = judul
	menunggu_server = -1
	gagal_kirim = 0
	salah_kali = int(catatan.get("salah", 0))
	dicoba = catatan.get("dicoba", [])
	dilewati = false
	hanya_bantuan = false
	kabar_nilai = false
	tanpa_waktu = salah_kali > 0 or AturanGuru.tanpa_batas(soal)
	aktif = true
	if siap and is_same(soal, s):
		JedaWeb.bacakan("")
		_pindah_fokus()
	else:
		_buka(str(catatan.get("tahap", "utama")))
	_munculkan()

func tampil_bantuan(s: Dictionary, judul: String, salah: int) -> void:
	soal = s
	judul_soal = judul
	menunggu_server = -1
	salah_kali = salah
	dilewati = false
	hanya_bantuan = true
	aktif = true
	_buka(BantuanBelajar.langkah(soal)[0])
	_munculkan()

func _munculkan() -> void:
	otomatis = 0.0
	visible = true
	rapikan = 6
	_atur_tinggi()
	latar.modulate.a = 0.0
	create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS).tween_property(latar, "modulate:a", 1.0, 0.2)
	Tema.muncul.call_deferred(kotak)
	get_tree().paused = true
	_bunyi("gerbang")

func _isi_langkah() -> Dictionary:
	match tahap:
		"prasyarat":
			return BantuanBelajar.dasar(soal)
		"penjelasan":
			return {"tanya": BantuanBelajar.penjelasan(soal, salah_kali), "pilihan": []}
		"penguatan":
			return soal["penguatan"]
	return soal

func _buka(ke: String) -> void:
	var daftar := BantuanBelajar.langkah(soal)
	if ke != "utama" and not daftar.has(ke):
		ke = daftar[0] if ke == "prasyarat" else "utama"
	tahap = ke
	if not menyiapkan:
		JedaWeb.bacakan("")
	tombol_baca.visible = AturanGuru.ya("bacakan") and JedaWeb.bisa_baca()
	tahap_berikut = ""
	salah_dukungan.clear()
	var bantu := tahap != "utama"
	label_judul.text = "Langkah %d dari %d  ·  %s" % [daftar.find(tahap) + 1, daftar.size(), BantuanBelajar.JUDUL[tahap]] if bantu else judul_soal
	var intensif := not bantu and salah_kali == 0 and AturanGuru.pilih("petunjuk") == "intensif"
	label_antar.visible = bantu or salah_kali > 0 or intensif
	label_antar.text = BantuanBelajar.petunjuk(soal, 1) if intensif else BantuanBelajar.PENGANTAR[tahap]
	label_antar.add_theme_font_size_override("font_size", AturanGuru.huruf(19))
	label_balikan.add_theme_font_size_override("font_size", AturanGuru.huruf(22))
	var isi_langkah := _isi_langkah()
	label_tanya.text = str(isi_langkah["tanya"])
	label_tanya.add_theme_font_size_override("font_size", AturanGuru.huruf(ukuran_tanya(label_tanya.text)))
	var pilihan: Array = isi_langkah["pilihan"]
	kisi.visible = not pilihan.is_empty()
	urutan.assign(BantuanBelajar.acak(pilihan.size()) if (bantu or salah_kali > 0) and AturanGuru.ya("acakUlang") else range(pilihan.size()))
	var terpanjang := 0
	for p in pilihan:
		terpanjang = maxi(terpanjang, str(p).length())
	for n in tombol.size():
		var b := tombol[n]
		b.visible = n < pilihan.size()
		b.disabled = false
		b.focus_mode = Control.FOCUS_ALL
		_rupa(b, "TombolJawab")
		b.add_theme_font_size_override("font_size", AturanGuru.huruf(24 if terpanjang <= 40 else (20 if terpanjang <= 80 else 17)))
		if b.visible:
			b.text = str(pilihan[urutan[n]]) + (" (sudah dicoba)" if not bantu and salah_kali > 2 and dicoba.has(urutan[n]) else "")
	label_balikan.text = ""
	tombol_lanjut.visible = false
	tombol_lanjut.text = teks_lanjut
	sisa = waktu_soal(soal)
	bilah_waktu.max_value = sisa
	bilah_waktu.visible = not bantu and not tanpa_waktu
	if tahap == "penjelasan":
		_tawarkan("penguatan" if daftar.has("penguatan") else "utama")
	gulir.scroll_vertical = 0
	gulir_ke_balikan = 0
	rapikan = 4
	_atur_tinggi()
	if not menyiapkan:
		_pindah_fokus()

func _tawarkan(ke: String) -> void:
	tahap_berikut = ke
	otomatis = 0.0
	tombol_lanjut.text = BantuanBelajar.JUDUL[ke] if ke != "utama" else "Kembali ke tantangan utama"
	tombol_lanjut.visible = true
	if not hanya_bantuan:
		BantuanBelajar.simpan(soal, ke, salah_kali, dicoba)

func _balikan(teks: String, warna: Color) -> void:
	label_balikan.add_theme_color_override("font_color", warna)
	label_balikan.text = teks
	_atur_tinggi()
	_pindah_fokus()
	_tunjukkan_balikan()

func _tombol_untuk(i: int) -> Button:
	return tombol[urutan.find(i)]

func _tekan(n: int) -> void:
	if n < urutan.size():
		_pilih(urutan[n])

func _kirim(i: int) -> void:
	menunggu_server = i
	for b in tombol:
		b.disabled = true
	tombol_lanjut.visible = false
	_balikan("Memeriksa jawaban...", Tema.TINTA_MUDA)
	TugasGuru.jawab(str(soal["id"]), i, bool(soal["sudah"]))

func _cek_kiriman() -> void:
	var h := TugasGuru.kiriman(soal)
	if h.is_empty():
		return
	var i := menunggu_server
	menunggu_server = -1
	if not h.get("gagal", false):
		gagal_kirim = 0
		kabar_nilai = kabar_nilai or typeof(h.get("hasil")) == TYPE_DICTIONARY
		_nilai_utama(i, soal.has("benar") and i == int(soal["benar"]))
		return
	var pesan := str(h.get("pesan", ""))
	if h.get("mati", false):
		BantuanBelajar.hapus()
		_lewati()
		_balikan((pesan if pesan != "" else "Tugas ini sudah ditutup.") + " Kamu tetap bisa melanjutkan permainan.", Tema.TINTA_JUDUL)
		_tunggu_baca(6.0)
		return
	gagal_kirim += 1
	for b in tombol:
		b.disabled = false
	sisa = waktu_soal(soal)
	bilah_waktu.max_value = sisa
	tombol_lanjut.visible = gagal_kirim >= 2
	tombol_lanjut.text = "Lewati dulu"
	_balikan((pesan if pesan != "" else "Internet terputus, jawabanmu belum terkirim.") + " Pilih lagi jawabanmu untuk mengirim ulang.", Tema.TINTA_JUDUL)

func _lewati() -> void:
	aktif = false
	hasil_benar = false
	dilewati = true
	salah_kali = maxi(salah_kali, 1)
	tombol_lanjut.text = teks_lanjut
	tombol_lanjut.visible = true

func _tunggu_baca(dasar: float) -> void:
	menunggu_lanjut = waktu_baca(label_balikan.text, dasar)
	bilah_waktu.visible = true
	bilah_waktu.max_value = menunggu_lanjut
	gaya_waktu.bg_color = Color("0284c7")
	_atur_tinggi()

func _pilih(i: int) -> void:
	if not aktif or menunggu_server >= 0 or tahap_berikut != "":
		return
	if tahap != "utama":
		_pilih_dukungan(i)
	elif soal.has("benar"):
		_nilai_utama(i, i == int(soal["benar"]))
	else:
		_kirim(i)

func _tandai(i: int, jenis: String, kunci_semua: bool) -> void:
	for b in tombol:
		b.disabled = b.disabled or kunci_semua
	_tombol_untuk(i).disabled = true
	_rupa(_tombol_untuk(i), jenis)

func _pilih_dukungan(i: int) -> void:
	if i < 0 or salah_dukungan.has(i):
		return
	if i == int(_isi_langkah()["benar"]):
		_tandai(i, "TombolBenar", true)
		_bunyi("benar")
		_tawarkan("penjelasan" if tahap == "prasyarat" else "utama")
		_balikan("Benar! " + ("Konsep dasarnya sudah kamu ingat." if tahap == "prasyarat" else "Tantangan utama terbuka kembali."), Tema.TINTA_HIJAU)
		otomatis = waktu_baca(label_balikan.text, 3.5)
		return
	salah_dukungan.append(i)
	_tandai(i, "TombolSalah", false)
	_bunyi("salah")
	if AturanGuru.pilih("petunjuk") == "mati":
		_balikan("%s Coba pilihan lain." % Istilah.BELUM_TEPAT, Tema.TINTA_JUDUL)
		return
	_balikan("%s %s" % [Istilah.BELUM_TEPAT, BantuanBelajar.penjelasan(soal, 1) if tahap == "penguatan" else BantuanBelajar.petunjuk(soal, salah_dukungan.size(), soal.get("prasyarat", {}))], Tema.TINTA_JUDUL)

func _nilai_utama(i: int, tepat: bool) -> void:
	if not tepat:
		salah_kali += 1
		if not dicoba.has(i):
			dicoba.append(i)
		tanpa_waktu = true
		bilah_waktu.visible = false
		_tandai(i, "TombolSalah", true)
		_bunyi("salah")
		_tawarkan(BantuanBelajar.langkah(soal)[0])
		_balikan("%s Tidak apa-apa, kita pelajari bersama lalu coba lagi." % Istilah.BELUM_TEPAT, Tema.TINTA_JUDUL)
		otomatis = waktu_baca(label_balikan.text, 4.0)
		return
	aktif = false
	hasil_benar = salah_kali == 0
	BantuanBelajar.hapus()
	_tandai(i, "TombolBenar", true)
	_bunyi("benar")
	tombol_lanjut.visible = true
	tombol_lanjut.text = teks_lanjut
	var bagian: Array[String] = [Istilah.JAWABAN_TEPAT, Istilah.pengalaman(Petualangan.muat().sisa_soal(soal, salah_kali))]
	if salah_kali > 0:
		bagian.insert(1, "Pemahaman diperkuat.")
		if teks_hadiah != "":
			bagian.append(Istilah.SYARAT_TENAGA)
	elif teks_hadiah != "":
		bagian.append(teks_hadiah)
	bagian.append(AturanGuru.pembahasan(soal, salah_kali, _jumlah_soal()))
	var teks := " ".join(bagian).strip_edges()
	if kabar_nilai and not TugasGuru.hasil.is_empty():
		teks += "\nSemua soal tugas sudah terjawab. " + TugasGuru.nilai()
	_balikan(teks, Tema.TINTA_HIJAU)
	_tunggu_baca(4.5)

func _jumlah_soal() -> int:
	return ((TugasGuru.data if TugasGuru.aktif() else BankSoal.muat())["soal"] as Array).size()

func _bacakan() -> void:
	var isi_langkah := _isi_langkah()
	var bagian: Array[String] = [str(isi_langkah["tanya"])]
	var pilihan: Array = isi_langkah["pilihan"]
	for n in pilihan.size():
		bagian.append("Pilihan %s. %s" % [char(65 + n), str(pilihan[urutan[n]])])
	JedaWeb.bacakan(". ".join(bagian))

func _waktu_habis() -> void:
	tanpa_waktu = true
	bilah_waktu.visible = false
	_balikan("Waktunya habis, tidak apa-apa. Baca lagi soalnya pelan-pelan, sekarang tanpa batas waktu.", Tema.TINTA_JUDUL)

func _lanjut() -> void:
	if aktif and visible and tahap_berikut != "":
		if tahap_berikut == "utama" and hanya_bantuan:
			aktif = false
			visible = false
			get_tree().paused = false
			bantuan_selesai.emit()
		else:
			otomatis = 0.0
			_buka(tahap_berikut)
		return
	if aktif and visible and menunggu_server < 0 and gagal_kirim >= 2 and tombol_lanjut.visible:
		_lewati()
	if aktif or not visible:
		return
	JedaWeb.bacakan("")
	visible = false
	get_tree().paused = false
	dijawab.emit(hasil_benar)

static func sedang_bergerak() -> bool:
	return is_instance_valid(bergerak) and bergerak.visible and bergerak.bilah_waktu.visible

func _process(dt: float) -> void:
	if not visible:
		return
	bergerak = self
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
	elif aktif and otomatis > 0.0:
		otomatis -= dt
		if otomatis <= 0.0:
			_lanjut()
	elif aktif:
		if not bilah_waktu.visible:
			return
		sisa -= dt
		bilah_waktu.value = maxf(sisa, 0.0)
		gaya_waktu.bg_color = Color("16a34a").lerp(Color("dc2626"), smoothstep(0.55, 0.9, 1.0 - sisa / maxf(bilah_waktu.max_value, 0.1)))
		if sisa <= 0.0:
			_waktu_habis()
	elif menunggu_lanjut > 0.0:
		menunggu_lanjut -= dt
		bilah_waktu.value = maxf(menunggu_lanjut, 0.0)
		if menunggu_lanjut <= 0.0:
			_lanjut()
