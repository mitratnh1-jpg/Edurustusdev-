class_name LayarJalan
extends CanvasLayer

signal lanjut_ditekan
signal kedua_ditekan
signal ke_menu
signal aksi_ditekan
signal ganti_jalur

const JARI_PANAH := 25.0
const LAMA_NAIK := 5.0
const RUANG_KELUAR := 194.0

const KERAS_ADEGAN := -6.0
const NADA_ADEGAN := {
	"dramatis": ["Tanah bergetar...", "Pintu masuk tertutup!", "Dinding jebol, air masuk!", "Lari!", "Penjaga Rahasia terbangun", "Awas buaya!"],
	"misteri": ["Masuk ke Gua Terlarang...", "Dunia di Perut Bumi", "Rahasia Jantung Bumi", "Relief kuno terbuka", "Prasasti Jantung Bumi", "Peti kuno!", "Pintu batu bergetar..."],
	"bahagia": ["Angkat sauh!", "Layar terkembang!", "Muatan rapi!", "Gerbang terbuka!", "Sandi terpecahkan!", "Semua petunjuk bersatu!", "Ujian Penjaga selesai!", "Kalung Kerang Emas!", "Gerbang Akhir terbuka!", "Lumba-lumba!"],
}
const LANJUT_MIN := 8.0
const LANJUT_MAKS := 45.0
const LEBAR_SPANDUK := 560.0
const SISI_SPANDUK := 334.0
const LEBAR_KABAR := 520.0

var karakter: KarakterJalan
var kamera: KameraJalan
var kanvas: Control
var stik: StikSentuh
var panah: Control
var label_tujuan: Label
var kotak_tujuan: PanelContainer
var isi_tujuan := ""
var kotak_xp: PanelContainer
var label_xp: Label
var xp_web := -1
var xp_terakhir := 0
var tingkat := 0
var spanduk: PanelContainer
var teks_spanduk: Label
var sub_spanduk: Label
var waktu_spanduk := 0.0
var kotak_kabar: PanelContainer
var teks_kabar: Label
var waktu_kabar := 0.0
var pemandu: PemanduMisi
var satuan := RegEx.create_from_string("(\\d) m\\b")
var buang_jarak := RegEx.create_from_string("  ·  \\d+ m\\b")
var panah_lalu := true
var tahan_lanjut := false
var panel_akhir: PanelContainer
var teks_akhir: RichTextLabel
var tombol_lanjut: Button
var tombol_kedua: Button
var tombol_jalur: Button
var layar_hitam: ColorRect
var label_muat: Label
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
var gaya_aksi := Tema.gaya(Color("d97706"), 30, Color(1, 1, 1, 0.55), 2, 8, 0, 0)
var pedal_jari := {}
var teks_lanjut := ""
var peta: PetaNavigasi
var suara: AudioManager
var sisa_lanjut := 0.0
var nama_gas := "GAS"
var tanpa_lompat := false:
	set(nilai):
		if tanpa_lompat != nilai:
			tanpa_lompat = nilai
			lepas_sentuhan()

static func daftarkan_aksi() -> void:
	PetaTombol.daftarkan()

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
	stik = StikSentuh.new()
	kanvas.add_child(stik)
	panah = Control.new()
	panah.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panah.visible = false
	panah.draw.connect(_gambar_penunjuk)
	kanvas.add_child(panah)
	kotak_tujuan = PanelContainer.new()
	kotak_tujuan.add_theme_stylebox_override("panel", Tema.gaya(Tema.MALAM, 22, Tema.GARIS, 1, 8, 18, 7))
	kotak_tujuan.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(kotak_tujuan)
	label_tujuan = Tema.judul("", 21)
	kotak_tujuan.add_child(label_tujuan)
	kotak_tujuan.visible = false
	kotak_xp = PanelContainer.new()
	kotak_xp.add_theme_stylebox_override("panel", Tema.gaya(Color(0.6, 0.38, 0.02, 0.88), 18, Color(1, 1, 1, 0.25), 1, 6, 16, 4))
	kotak_xp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(kotak_xp)
	label_xp = Tema.judul("", 18)
	kotak_xp.add_child(label_xp)
	peta = PetaNavigasi.new()
	peta.layar = self
	add_child(peta)
	get_viewport().size_changed.connect(_tata)
	_tata()
	layar_hitam = ColorRect.new()
	layar_hitam.color = Color(0, 0, 0, 0)
	layar_hitam.set_anchors_preset(Control.PRESET_FULL_RECT)
	layar_hitam.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(layar_hitam)
	label_muat = Tema.judul("", 24)
	label_muat.set_anchors_preset(Control.PRESET_FULL_RECT)
	label_muat.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label_muat.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label_muat.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label_muat.visible = false
	add_child(label_muat)
	_bangun_spanduk()
	_bangun_kabar()
	_bangun_akhir()
	pemandu = PemanduMisi.new()
	pemandu.layar = self
	add_child(pemandu)
	PengawasInput.daftar(panel_akhir, func() -> Control: return tombol_lanjut)
	if is_instance_valid(PengawasInput.aktif):
		PengawasInput.aktif.alat_ganti.connect(kanvas.queue_redraw)

func _tata() -> void:
	var aman := Tema.aman()
	kotak_tujuan.position = Vector2(16 + aman.x, 14 + aman.y)
	_susun_tujuan()
	if peta != null:
		peta.tata()
	kanvas.queue_redraw()

func lepas_sentuhan() -> void:
	stik_jari = -1
	stik_arah = Vector2.ZERO
	putar_jari = -1
	lompat_jari = -1
	aksi_jari = -1
	pedal_jari.clear()
	tikus_putar = false
	if kanvas != null:
		kanvas.queue_redraw()

func _notification(apa: int) -> void:
	if apa in [NOTIFICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_WINDOW_FOCUS_OUT]:
		lepas_sentuhan()

func _lepas_jari(indeks: int) -> void:
	if indeks == stik_jari:
		stik_jari = -1
		stik_arah = Vector2.ZERO
	pedal_jari.erase(indeks)
	if indeks == putar_jari:
		putar_jari = -1
	if indeks == lompat_jari:
		lompat_jari = -1
	if indeks == aksi_jari:
		aksi_jari = -1
	kanvas.queue_redraw()

func _mulai_stik(indeks: int, p: Vector2) -> void:
	stik_jari = indeks
	stik_pusat = p
	stik_posisi = p
	_hitung_stik()
	kanvas.queue_redraw()

func _jari_dikenal(indeks: int) -> bool:
	return indeks in [stik_jari, putar_jari, lompat_jari, aksi_jari] or pedal_jari.has(indeks)

func _bangun_spanduk() -> void:
	spanduk = PanelContainer.new()
	spanduk.set_anchors_preset(Control.PRESET_CENTER_TOP)
	spanduk.grow_horizontal = Control.GROW_DIRECTION_BOTH
	spanduk.offset_top = 74
	spanduk.add_theme_stylebox_override("panel", Tema.kertas(30.0, 16.0, true))
	spanduk.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var kolom := VBoxContainer.new()
	teks_spanduk = Label.new()
	teks_spanduk.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	teks_spanduk.add_theme_font_override("font", Huruf.kuno())
	teks_spanduk.add_theme_font_size_override("font_size", 31)
	teks_spanduk.add_theme_color_override("font_color", Tema.TINTA_JUDUL)
	kolom.add_child(teks_spanduk)
	sub_spanduk = Label.new()
	sub_spanduk.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub_spanduk.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sub_spanduk.custom_minimum_size = Vector2(LEBAR_SPANDUK, 0)
	sub_spanduk.add_theme_font_size_override("font_size", 20)
	sub_spanduk.add_theme_color_override("font_color", Tema.TINTA)
	kolom.add_child(sub_spanduk)
	spanduk.add_child(kolom)
	spanduk.visible = false
	add_child(spanduk)

func _bangun_kabar() -> void:
	kotak_kabar = PanelContainer.new()
	kotak_kabar.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	kotak_kabar.grow_horizontal = Control.GROW_DIRECTION_BOTH
	kotak_kabar.grow_vertical = Control.GROW_DIRECTION_BEGIN
	kotak_kabar.add_theme_stylebox_override("panel", Tema.kertas(26.0, 15.0, true))
	kotak_kabar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	teks_kabar = Tema.judul("", 19, Tema.TINTA)
	teks_kabar.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kotak_kabar.add_child(teks_kabar)
	kotak_kabar.visible = false
	add_child(kotak_kabar)

func kabar(isi: String, lama := 2.6) -> void:
	Tema.lipat(teks_kabar, isi, LEBAR_KABAR)
	kotak_kabar.visible = true
	kotak_kabar.modulate.a = 1.0
	var ukuran := kotak_kabar.get_combined_minimum_size()
	kotak_kabar.offset_left = -ukuran.x * 0.5
	kotak_kabar.offset_right = ukuran.x * 0.5
	kotak_kabar.offset_bottom = -22.0 - Tema.aman().w
	kotak_kabar.offset_top = kotak_kabar.offset_bottom - ukuran.y
	waktu_kabar = lama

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
	kolom.add_child(teks_akhir)
	var baris := HBoxContainer.new()
	baris.add_theme_constant_override("separation", 14)
	kolom.add_child(baris)
	tombol_lanjut = Button.new()
	tombol_lanjut.text = "Jelajahi lagi"
	tombol_lanjut.theme_type_variation = "TombolUtama"
	tombol_lanjut.pressed.connect(func() -> void: lanjut_ditekan.emit())
	baris.add_child(tombol_lanjut)
	tombol_kedua = Button.new()
	tombol_kedua.visible = false
	tombol_kedua.pressed.connect(func() -> void: kedua_ditekan.emit())
	baris.add_child(tombol_kedua)
	var menu := Button.new()
	menu.text = "Pilih karakter"
	menu.pressed.connect(func() -> void: ke_menu.emit())
	baris.add_child(menu)
	tombol_jalur = Button.new()
	tombol_jalur.pressed.connect(func() -> void: ganti_jalur.emit())
	kolom.add_child(tombol_jalur)
	for b: Button in [tombol_lanjut, tombol_kedua, menu, tombol_jalur]:
		b.custom_minimum_size = Vector2(0, 58)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.add_theme_font_size_override("font_size", 21)
		Tema.hidupkan(b)
	panel_akhir.add_child(kolom)
	add_child(panel_akhir)

func catat_ulang() -> void:
	if pemandu.petualangan != null:
		pemandu.petualangan.catat_bab("ulang")
	pemandu.gagal()

func peringatan(judul: String, isi: String, lama := 3.2) -> void:
	if JalurEkspedisi.kini == JalurEkspedisi.PENAKLUK:
		kabar(judul, lama)
	else:
		umumkan(judul, isi, lama)

func tujuan(teks: String, bantuan := "") -> void:
	if isi_tujuan == teks and pemandu.bantuan == bantuan:
		return
	isi_tujuan = teks
	pemandu.catat(teks, bantuan)
	_susun_tujuan()
	_atur_penunjuk()

func _susun_tujuan() -> void:
	var huruf := label_tujuan.get_theme_font("font")
	var ukuran := label_tujuan.get_theme_font_size("font_size")
	var muat := get_viewport().get_visible_rect().size.x * 0.5 - kotak_tujuan.position.x - RUANG_KELUAR
	var baris := PackedStringArray([""])
	var isi := isi_tujuan if JalurEkspedisi.nilai("jarak") else buang_jarak.sub(isi_tujuan, "", true)
	for kata in satuan.sub(isi, "$1\u00a0m", true).replace("  ·  ", "\u00a0·\u00a0").split(" "):
		var akhir := baris.size() - 1
		var coba := kata if baris[akhir] == "" else baris[akhir] + " " + kata
		if baris[akhir] != "" and huruf.get_string_size(coba, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran).x > muat:
			baris.append(kata)
		else:
			baris[akhir] = coba
	label_tujuan.text = "\n".join(baris)
	kotak_tujuan.visible = isi_tujuan != ""
	kotak_tujuan.reset_size()
	var tinggi := kotak_tujuan.get_combined_minimum_size().y if isi_tujuan != "" else 44.0
	kotak_xp.position = kotak_tujuan.position + Vector2(0, maxf(tinggi, 44.0) + 8.0)
	if spanduk != null:
		spanduk.offset_top = maxf(74.0, kotak_tujuan.position.y + tinggi + 10.0)

func penunjuk(ke: Vector3) -> void:
	penunjuk_aktif = true
	penunjuk_ke = ke
	_atur_penunjuk()

func tanpa_penunjuk() -> void:
	if penunjuk_aktif:
		penunjuk_aktif = false
		_atur_penunjuk()

func arah_penunjuk() -> Vector2:
	if not penunjuk_aktif or kamera == null or karakter == null:
		return Vector2.ZERO
	var d := penunjuk_ke - karakter.global_position
	d.y = 0.0
	if d.length() < 0.5:
		return Vector2.ZERO
	d = d.normalized()
	var putar := kamera.global_rotation.y if kamera.sorotan else kamera.yaw
	var depan := Vector3(-sin(putar), 0.0, -cos(putar))
	var kanan := Vector3(cos(putar), 0.0, -sin(putar))
	return Vector2(d.dot(kanan), -d.dot(depan)).normalized()

func _atur_penunjuk() -> void:
	var arah := arah_penunjuk()
	panah.visible = arah != Vector2.ZERO and pemandu.panah_tampak()
	if not panah.visible:
		return
	panah.position = kotak_tujuan.position + Vector2(kotak_tujuan.get_combined_minimum_size().x + JARI_PANAH + 12.0, kotak_tujuan.get_combined_minimum_size().y * 0.5)
	panah.rotation = arah.angle()

func _gambar_penunjuk() -> void:
	var r := JARI_PANAH
	panah.draw_circle(Vector2.ZERO, r, Tema.MALAM, true, -1.0, true)
	panah.draw_arc(Vector2.ZERO, r, 0.0, TAU, 40, Tema.EMAS, 2.5, true)
	var titik := PackedVector2Array([Vector2(0.78, 0.0) * r, Vector2(-0.45, 0.55) * r, Vector2(-0.15, 0.0) * r, Vector2(-0.45, -0.55) * r])
	panah.draw_colored_polygon(titik, Tema.EMAS)
	titik.append(titik[0])
	panah.draw_polyline(titik, Tema.EMAS, 2.0, true)

func xp(nilai: int) -> void:
	if xp_web < 0:
		xp_web = Petualangan.xp_web()
	var n := Petualangan.tingkat(nilai + xp_web)
	var teks := "Tingkat %d  ·  %s %d" % [n, Istilah.PENGALAMAN_PENDEK, nilai + xp_web]
	label_xp.text = teks
	if tingkat > 0 and n > tingkat:
		label_xp.text = "Naik ke Tingkat %d: %s!" % [n, Petualangan.nama_tingkat(n)]
		get_tree().create_timer(LAMA_NAIK).timeout.connect(func() -> void:
			if is_instance_valid(label_xp) and tingkat == n:
				xp(xp_terakhir))
	tingkat = n
	xp_terakhir = nilai
	kotak_xp.reset_size()

func umumkan(judul: String, isi: String, lama := 4.5) -> void:
	teks_spanduk.text = judul
	sub_spanduk.custom_minimum_size.x = clampf(get_viewport().get_visible_rect().size.x - (SISI_SPANDUK + Tema.aman().x) * 2.0, 360.0, LEBAR_SPANDUK)
	sub_spanduk.text = isi
	spanduk.visible = true
	spanduk.reset_size()
	spanduk.modulate.a = 1.0
	spanduk.pivot_offset = Vector2(spanduk.size.x / 2.0, 0.0)
	spanduk.scale = Vector2(0.92, 0.92)
	create_tween().tween_property(spanduk, "scale", Vector2.ONE, 0.26).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	waktu_spanduk = maxf(lama, Ucapan.lama(isi)) if Ucapan.ucapkan(judul, isi) else lama
	_nada_adegan(judul)

func _nada_adegan(judul: String) -> void:
	if suara == null:
		return
	for nama: String in NADA_ADEGAN:
		if (NADA_ADEGAN[nama] as Array).has(judul):
			suara.bunyi(nama, KERAS_ADEGAN)

func tampil_akhir(teks: String, lanjut := "Lanjut sekarang", kedua := "") -> void:
	teks_akhir.text = teks
	teks_lanjut = lanjut
	if suara != null:
		suara.bunyi("fanfare", KERAS_ADEGAN)
	sisa_lanjut = clampf(PanelKuis.waktu_baca(teks_akhir.get_parsed_text(), LANJUT_MIN), LANJUT_MIN, LANJUT_MAKS)
	_tulis_lanjut()
	tombol_kedua.text = kedua
	tombol_kedua.visible = kedua != ""
	tombol_jalur.visible = false
	tahan_lanjut = false
	teks_akhir.custom_minimum_size = Vector2(clampf(get_viewport().get_visible_rect().size.x - 120.0, 300.0, 780.0), 0)
	panel_akhir.visible = true
	panel_akhir.reset_size()
	Tema.muncul(panel_akhir)

func tawarkan_jalur() -> void:
	tombol_jalur.text = "Bab berikutnya: %s  ·  Ganti" % JalurEkspedisi.nama()
	tombol_jalur.visible = true
	panel_akhir.reset_size()

func _tulis_lanjut() -> void:
	tombol_lanjut.text = "%s (%d)" % [teks_lanjut, ceili(sisa_lanjut)]

func _hitung_lanjut(dt: float) -> void:
	if not panel_akhir.visible or sisa_lanjut <= 0.0 or tahan_lanjut:
		return
	sisa_lanjut -= dt
	_tulis_lanjut()
	if sisa_lanjut <= 0.0:
		lanjut_ditekan.emit()

func memuat(teks: String) -> void:
	label_muat.text = teks
	label_muat.visible = teks != ""

func gelap(nilai: float) -> void:
	layar_hitam.color.a = clampf(nilai, 0.0, 1.0)

func _skala() -> float:
	var u := get_viewport().get_visible_rect().size
	return clampf(minf(u.x, u.y) / 720.0, 0.6, 1.6)

func posisi_lompat() -> Vector2:
	var u := get_viewport().get_visible_rect().size
	var s := _skala()
	return Vector2(u.x - Tema.aman().z - 140.0 * s, u.y - 150.0 * s)

func atur_aksi(teks: String) -> void:
	if teks == aksi_teks:
		return
	aksi_teks = teks
	kanvas.queue_redraw()

func kotak_aksi() -> Rect2:
	var s := _skala()
	var ukuran := Vector2(230.0, 70.0) * s
	var pusat := posisi_lompat() - Vector2(0, radius_lompat() + (64.0 if tanpa_lompat else 70.0) * s)
	pusat.x = minf(pusat.x, get_viewport().get_visible_rect().size.x - ukuran.x / 2.0 - 16.0 * s)
	return Rect2(pusat - ukuran / 2.0, ukuran)

func _tekan_aksi() -> void:
	if aksi_teks != "":
		aksi_ditekan.emit()

func radius_lompat() -> float:
	return 78.0 * _skala()

func posisi_rem() -> Vector2:
	return posisi_lompat() + Vector2(-168.0, 44.0) * _skala()

func radius_rem() -> float:
	return 58.0 * _skala()

func _pedal_di(p: Vector2) -> int:
	if not tanpa_lompat:
		return 0
	if p.distance_to(posisi_lompat()) <= radius_lompat() * 1.25:
		return -1
	return 1 if p.distance_to(posisi_rem()) <= radius_rem() * 1.25 else 0

func pedal() -> float:
	var injak := pedal_jari.values()
	return 1.0 if injak.has(1) else (-1.0 if injak.has(-1) else 0.0)

func jari_stik() -> float:
	return 92.0 * _skala()

func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch and not (event as InputEventScreenTouch).pressed:
		_lepas_jari((event as InputEventScreenTouch).index)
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
			_lepas_jari(e.index)
			if TouchControls.di_pengaturan(e.position):
				return
			if peta.daerah_mini().has_point(e.position):
				peta.buka()
				return
			if aksi_teks != "" and aksi_jari == -1 and kotak_aksi().grow(14.0).has_point(e.position):
				aksi_jari = e.index
				_tekan_aksi()
			elif _pedal_di(e.position) != 0:
				pedal_jari[e.index] = _pedal_di(e.position)
			elif not tanpa_lompat and lompat_jari == -1 and e.position.distance_to(posisi_lompat()) <= radius_lompat() * 1.2:
				lompat_jari = e.index
				karakter.minta_lompat = true
			elif stik_jari == -1 and e.position.x < u.x * 0.5:
				_mulai_stik(e.index, e.position)
			elif putar_jari == -1:
				putar_jari = e.index
				putar_terakhir = e.position
		kanvas.queue_redraw()
	elif event is InputEventScreenDrag:
		var d := event as InputEventScreenDrag
		if d.index == stik_jari:
			stik_posisi = d.position
			_hitung_stik()
			_atur_stik()
		elif pedal_jari.has(d.index):
			var injak := _pedal_di(d.position)
			if injak != 0 and injak != pedal_jari[d.index]:
				pedal_jari[d.index] = injak
				kanvas.queue_redraw()
		elif d.index == putar_jari and kamera != null:
			var g := (d.position - putar_terakhir).limit_length(60.0)
			putar_terakhir = d.position
			kamera.putar(g.x * 0.006, g.y * 0.002)
		elif not _jari_dikenal(d.index) and not TouchControls.di_pengaturan(d.position):
			if _pedal_di(d.position) != 0:
				pedal_jari[d.index] = _pedal_di(d.position)
				kanvas.queue_redraw()
			elif stik_jari == -1 and d.position.x < u.x * 0.5:
				_mulai_stik(d.index, d.position)
	elif event is InputEventMouseButton:
		var m := event as InputEventMouseButton
		if m.pressed and TouchControls.di_pengaturan(m.position):
			return
		if m.pressed and m.button_index == MOUSE_BUTTON_LEFT and peta.daerah_mini().has_point(m.position):
			peta.buka()
			return
		if m.pressed and m.button_index == MOUSE_BUTTON_LEFT and aksi_teks != "" and kotak_aksi().has_point(m.position):
			_tekan_aksi()
			return
		if m.button_index == MOUSE_BUTTON_RIGHT or (m.button_index == MOUSE_BUTTON_LEFT and m.position.x > u.x * 0.5):
			tikus_putar = m.pressed
	elif event is InputEventMouseMotion and tikus_putar and kamera != null:
		var mm := event as InputEventMouseMotion
		var gm := mm.relative.limit_length(60.0)
		kamera.putar(gm.x * 0.006, gm.y * 0.002)

func _hitung_stik() -> void:
	var r := jari_stik()
	stik_arah = ((stik_posisi - stik_pusat) / r).limit_length(1.0)
	if tanpa_lompat:
		stik_arah.y = 0.0
	if stik_arah.length() < 0.12:
		stik_arah = Vector2.ZERO

func arah_tombol() -> Vector2:
	if PengawasInput.sibuk():
		return Vector2.ZERO
	var arah := Input.get_vector("jalan_kiri", "jalan_kanan", "jalan_maju", "jalan_mundur")
	if tanpa_lompat:
		var dorong := Input.get_axis("perahu_gas", "perahu_rem")
		if absf(dorong) > absf(arah.y):
			arah.y = dorong
	return arah if tanpa_lompat else arah.limit_length(1.0)

func arah_gerak() -> Vector2:
	var arah := arah_tombol() + stik_arah
	if tanpa_lompat:
		return Vector2(clampf(arah.x, -1.0, 1.0), clampf(arah.y + pedal(), -1.0, 1.0))
	return arah.limit_length(1.0)

func _process(dt: float) -> void:
	_hitung_lanjut(dt)
	if waktu_kabar > 0.0:
		waktu_kabar -= dt
		kotak_kabar.modulate.a = clampf(waktu_kabar / 0.5, 0.0, 1.0)
		kotak_kabar.visible = waktu_kabar > 0.0
	if karakter == null:
		return
	if penunjuk_aktif and panah_lalu != pemandu.panah_tampak():
		panah_lalu = not panah_lalu
		_atur_penunjuk()
	var bebas := not PengawasInput.sibuk()
	karakter.arah_masuk = arah_gerak() if not panel_akhir.visible else Vector2.ZERO
	if bebas and not panel_akhir.visible and Input.is_action_just_pressed("buka_peta"):
		peta.buka()
	if bebas and Input.is_action_just_pressed("jalan_lompat") and not tanpa_lompat:
		karakter.minta_lompat = true
	if bebas and Input.is_action_just_pressed("jalan_aksi"):
		_tekan_aksi()
	if kamera != null:
		kamera.putar_manual = Input.get_axis("kamera_kiri", "kamera_kanan") if bebas else 0.0
		kamera.angguk_manual = Input.get_axis("kamera_atas", "kamera_bawah") if bebas else 0.0
	if waktu_spanduk > 0.0:
		waktu_spanduk -= dt
		spanduk.modulate.a = clampf(waktu_spanduk / 0.6, 0.0, 1.0)
		if waktu_spanduk <= 0.0:
			spanduk.visible = false

func _atur_stik() -> void:
	var s := _skala()
	if stik_jari != -1:
		stik.atur(stik_pusat, jari_stik(), stik_arah * jari_stik(), 36.0 * s, true)
	else:
		stik.atur(Vector2(150.0 * s + Tema.aman().x, get_viewport().get_visible_rect().size.y - 130.0 * s), jari_stik(), Vector2.ZERO, 36.0 * s, false)

func _gambar() -> void:
	stik.visible = karakter != null
	if karakter == null:
		return
	var s := _skala()
	_atur_penunjuk()
	_atur_stik()
	if aksi_teks != "":
		var ka := kotak_aksi()
		if aksi_jari != -1:
			ka = ka.grow(-3.0 * s)
		gaya_aksi.set_corner_radius_all(int(ka.size.y / 2.0))
		gaya_aksi.bg_color = Color("b45309") if aksi_jari != -1 else Color("d97706")
		kanvas.draw_style_box(gaya_aksi, ka)
		var ua := int(24.0 * s)
		var lebar := Huruf.tebal().get_string_size(aksi_teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ua).x
		if lebar > ka.size.x - 24.0 * s:
			ua = maxi(int(float(ua) * (ka.size.x - 24.0 * s) / lebar), 12)
		Tema.teks_tengah(kanvas, ka.get_center(), aksi_teks, ua)
		Tema.lencana_tombol(kanvas, Vector2(ka.position.x + 6.0 * s, ka.position.y + 4.0 * s), PengawasInput.petunjuk("jalan_aksi"), int(19.0 * s))
	if tanpa_lompat:
		var injak := pedal()
		Tema.bulatan(kanvas, posisi_lompat(), radius_lompat(), Color("16a34a"), injak < 0.0)
		Tema.teks_tengah(kanvas, posisi_lompat(), nama_gas, int(28.0 * s))
		Tema.lencana_tombol(kanvas, posisi_lompat() + Vector2(0, radius_lompat() * 0.62), PengawasInput.petunjuk("perahu_gas"), int(19.0 * s))
		Tema.bulatan(kanvas, posisi_rem(), radius_rem(), Color("b91c1c"), injak > 0.0)
		Tema.teks_tengah(kanvas, posisi_rem(), "REM", int(22.0 * s))
		Tema.lencana_tombol(kanvas, posisi_rem() + Vector2(0, radius_rem() * 0.62), PengawasInput.petunjuk("perahu_rem"), int(17.0 * s))
		return
	Tema.bulatan(kanvas, posisi_lompat(), radius_lompat(), Color("0284c7"), lompat_jari != -1)
	Tema.teks_tengah(kanvas, posisi_lompat(), "LOMPAT", int(24.0 * s))
	Tema.lencana_tombol(kanvas, posisi_lompat() + Vector2(0, radius_lompat() * 0.62), PengawasInput.petunjuk("jalan_lompat"), int(19.0 * s))
