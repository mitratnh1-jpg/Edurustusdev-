class_name MenuKarakter
extends CanvasLayer

signal dipilih(id: String)
signal lanjutkan
signal baru

const LEBAR_KARTU := 152.0

var kuis_aktif := true
var konfirmasi: Control
var ringkas := false
var kartu: Array[Button] = []
var tombol_lanjut: Button
var tombol_batal: Button
var tombol_kerudung: Button
var kerudung := false
var potret := {}

func _enter_tree() -> void:
	JedaWeb.kabari_menu(true)

func _exit_tree() -> void:
	JedaWeb.kabari_menu(false)

func _ready() -> void:
	layer = 20
	ringkas = get_viewport().get_visible_rect().size.y < 700.0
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
	kolom.add_theme_constant_override("separation", 6 if ringkas else 12)
	tengah.add_child(kolom)
	var judul := Tema.judul(Istilah.JUDUL, 38 if ringkas else 44, Tema.EMAS)
	judul.add_theme_color_override("font_shadow_color", Color(0, 0.02, 0.1, 0.6))
	judul.add_theme_constant_override("shadow_offset_y", 3)
	judul.add_theme_constant_override("shadow_outline_size", 8)
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kolom.add_child(judul)
	kolom.add_child(_teks(Istilah.ANAK_JUDUL, 21, Color("fde68a")))
	if not ringkas:
		kolom.add_child(_teks(Istilah.PILIH_PEMBALAP, 19, Color(0.86, 0.91, 1.0)))
	var baris := HBoxContainer.new()
	baris.alignment = BoxContainer.ALIGNMENT_CENTER
	baris.add_theme_constant_override("separation", 20)
	kolom.add_child(baris)
	var simpanan := Petualangan.muat()
	simpanan.kabari_web()
	kerudung = DaftarKarakter.berkerudung(simpanan.karakter)
	for j: Dictionary in DaftarKarakter.JENJANG:
		baris.add_child(_kelompok(j))
	tombol_kerudung = Tema.sakelar_kerudung(kerudung, _atur_kerudung)
	kolom.add_child(tombol_kerudung)
	var misi := MisiGuru.aktif()
	if simpanan.misi_berjalan() if misi else simpanan.bisa_dilanjutkan():
		var lanjut := Button.new()
		lanjut.theme_type_variation = "TombolEmas"
		lanjut.text = "%s: %s (%s)" % [Istilah.LANJUTKAN, simpanan.nama_lanjutan(), DaftarKarakter.nama(simpanan.karakter)]
		if misi:
			var berikut := MisiGuru.berikut(simpanan.misi_tamat)
			lanjut.text = "%s: %s (%s)" % [Istilah.LANJUTKAN, MisiGuru.NAMA[berikut], DaftarKarakter.nama(simpanan.karakter)] if berikut != "" else ("Jawab soal penutup" if not TugasGuru.belum().is_empty() else "Main lagi sebagai latihan")
		lanjut.custom_minimum_size = Vector2(0, 58)
		lanjut.add_theme_font_size_override("font_size", 21)
		lanjut.pressed.connect(func() -> void: lanjutkan.emit())
		Tema.hidupkan(lanjut)
		tombol_lanjut = lanjut
		var ulang := Button.new()
		ulang.theme_type_variation = "TombolMerah"
		ulang.text = Istilah.PERJALANAN_BARU
		ulang.custom_minimum_size = Vector2(0, 58)
		ulang.add_theme_font_size_override("font_size", 19)
		ulang.pressed.connect(_tanya_baru)
		Tema.hidupkan(ulang)
		var deret := HBoxContainer.new()
		deret.alignment = BoxContainer.ALIGNMENT_CENTER
		deret.add_theme_constant_override("separation", 14)
		deret.add_child(lanjut)
		if misi:
			ulang.free()
		else:
			deret.add_child(ulang)
		kolom.add_child(deret)
		kolom.add_child(_teks(simpanan.ringkasan(), 18, Color("bbf7d0")))
	var data := BankSoal.muat()
	var info := _teks("Kuis dari guru: %s (%d soal)" % [data["judul"], (data["soal"] as Array).size()] if data.get("dari_guru", false) else "Kuis Nusantara: %d soal tentang Indonesia, berbeda di tiap babak.%s" % [BankSoal.jumlah_bawaan(), "" if Perangkat.seluler() else " Guru bisa mengirim kuis dari Game Studio."], 18, Color(0.86, 0.91, 1.0))
	if TugasGuru.aktif():
		info.text = TugasGuru.ringkasan()
	elif JedaWeb.dari_guru():
		info.text = "Tekan Keluar kapan saja untuk melihat nilai dan mengirimnya ke guru."
	info.add_theme_font_override("font", ThemeDB.fallback_font)
	info.custom_minimum_size = Vector2(600, 0)
	kolom.add_child(info)
	kolom.add_child(_teks(MisiGuru.judul() if misi else "Gerbang pengetahuan wajib: 3 soal tiap putaran", 18, Color("fde68a")))
	PengawasInput.daftar(tengah, func() -> Control: return tombol_lanjut if tombol_lanjut != null else kartu[0])

func _tanya_baru() -> void:
	if konfirmasi != null:
		return
	konfirmasi = ColorRect.new()
	(konfirmasi as ColorRect).color = Color(0.01, 0.03, 0.1, 0.72)
	konfirmasi.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(konfirmasi)
	var tengah := CenterContainer.new()
	tengah.set_anchors_preset(Control.PRESET_FULL_RECT)
	konfirmasi.add_child(tengah)
	var kotak := PanelContainer.new()
	kotak.theme_type_variation = "PanelKertas"
	tengah.add_child(kotak)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 14)
	kotak.add_child(kolom)
	var judul := Tema.judul_kuno("Mulai %s?" % Istilah.PERJALANAN_BARU, 32)
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kolom.add_child(judul)
	var isi := _teks("Bab yang sudah dibuka dan benda peninggalan di perangkat ini akan dihapus. Poin Pengalaman dan tingkatmu tetap tersimpan.", 20, Tema.TINTA)
	isi.custom_minimum_size = Vector2(520, 0)
	kolom.add_child(isi)
	var deret := HBoxContainer.new()
	deret.add_theme_constant_override("separation", 14)
	kolom.add_child(deret)
	var batal := Button.new()
	batal.theme_type_variation = "TombolUtama"
	batal.text = "Simpan yang lama"
	batal.pressed.connect(_tutup_konfirmasi)
	var ya := Button.new()
	ya.theme_type_variation = "TombolMerah"
	ya.text = "Hapus dan mulai baru"
	ya.pressed.connect(func() -> void:
		Petualangan.mulai_baru()
		baru.emit())
	for b: Button in [batal, ya]:
		b.custom_minimum_size = Vector2(0, 58)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.add_theme_font_size_override("font_size", 20)
		deret.add_child(b)
	Tema.muncul.call_deferred(kotak)
	tombol_batal = batal
	PengawasInput.daftar(konfirmasi, func() -> Control: return tombol_batal, _tutup_konfirmasi)

func _tutup_konfirmasi() -> void:
	if konfirmasi != null:
		konfirmasi.queue_free()
		konfirmasi = null

func _atur_kerudung(ya: bool) -> void:
	kerudung = ya
	for id: String in potret:
		(potret[id] as TextureRect).texture = DaftarKarakter.potret(DaftarKarakter.dengan_kerudung(id, ya))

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

func _kelompok(j: Dictionary) -> VBoxContainer:
	var warna: Color = j["warna"]
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 4 if ringkas else 8)
	var lencana := PanelContainer.new()
	lencana.add_theme_stylebox_override("panel", Tema.gaya(Color(warna, 0.95), 13, Color(0, 0, 0, 0), 0, 0, 16, 2))
	lencana.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	lencana.add_child(Tema.judul(j["nama"], 19, Tema.TINTA))
	kolom.add_child(lencana)
	var pasangan := HBoxContainer.new()
	pasangan.add_theme_constant_override("separation", 8)
	kolom.add_child(pasangan)
	for id: String in j["isi"]:
		var k := _kartu(id, warna)
		kartu.append(k)
		pasangan.add_child(k)
	kolom.add_child(_teks(j["ciri"], 18, Color(0.88, 0.93, 1.0)))
	return kolom

func _kartu(id: String, warna: Color) -> Button:
	var tombol := Button.new()
	tombol.name = id.capitalize()
	tombol.theme_type_variation = "TombolKartu"
	tombol.custom_minimum_size = Vector2(LEBAR_KARTU, 190 if ringkas else 244)
	tombol.pressed.connect(func() -> void: dipilih.emit(DaftarKarakter.dengan_kerudung(id, kerudung)))
	Tema.hidupkan(tombol)
	var isi := VBoxContainer.new()
	isi.set_anchors_preset(Control.PRESET_FULL_RECT)
	isi.offset_left = 11
	isi.offset_right = -11
	isi.offset_top = 14 if ringkas else 18
	isi.offset_bottom = -18 if ringkas else -20
	isi.mouse_filter = Control.MOUSE_FILTER_IGNORE
	isi.alignment = BoxContainer.ALIGNMENT_CENTER
	isi.add_theme_constant_override("separation", 0 if ringkas else 4)
	tombol.add_child(isi)
	var gambar := TextureRect.new()
	gambar.texture = DaftarKarakter.potret(DaftarKarakter.dengan_kerudung(id, kerudung))
	potret[id] = gambar
	gambar.custom_minimum_size = Vector2(96.0, 96.0) if ringkas else Vector2(110.0, 132.0)
	gambar.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	gambar.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	gambar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var cahaya := Control.new()
	cahaya.set_anchors_preset(Control.PRESET_FULL_RECT)
	cahaya.show_behind_parent = true
	cahaya.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cahaya.draw.connect(func() -> void: cahaya.draw_texture_rect(Tema.sorot(), Rect2(cahaya.size / 2.0 - Vector2(75, 75), Vector2(150, 150)), false, Color(warna, 0.6)))
	gambar.add_child(cahaya)
	isi.add_child(gambar)
	var nama := Tema.judul_kuno(DaftarKarakter.nama(id), 27)
	nama.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	nama.mouse_filter = Control.MOUSE_FILTER_IGNORE
	isi.add_child(nama)
	isi.add_child(_teks(DaftarKarakter.ambil(id, "jenis"), 16, Tema.TINTA_MUDA))
	return tombol
