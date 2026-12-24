class_name LayarMisi
extends CanvasLayer

signal selesai

var panel: PanelKuis
var kotak: PanelContainer
var tombol_selesai: Button

func _ready() -> void:
	layer = 28
	process_mode = Node.PROCESS_MODE_ALWAYS
	var latar := ColorRect.new()
	latar.color = Color(0.02, 0.06, 0.17, 0.82)
	latar.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(latar)
	await _tanya_sisa()
	if not is_inside_tree():
		return
	MisiGuru.tuntas()
	_tampil()

func _tanya_sisa() -> void:
	var sisa := TugasGuru.belum()
	if sisa.is_empty():
		return
	panel = PanelKuis.new()
	panel.teks_lanjut = "Lanjut"
	add_child(panel)
	for n in sisa.size():
		if sisa[n]["sudah"]:
			continue
		panel.tampil(sisa[n], "Soal penutup  ·  %d dari %d" % [n + 1, sisa.size()])
		await panel.dijawab
		if not is_inside_tree():
			return
		Petualangan.muat().catat_panel(panel)
		if panel.dilewati or TugasGuru.mati:
			break

func _tampil() -> void:
	var tengah := CenterContainer.new()
	tengah.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(tengah)
	kotak = PanelContainer.new()
	kotak.theme_type_variation = "PanelKertas"
	tengah.add_child(kotak)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 14)
	kotak.add_child(kolom)
	var judul := Tema.judul_kuno("Misi selesai!", 36)
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kolom.add_child(judul)
	var simpanan := Petualangan.muat()
	var baris: Array[String] = []
	for id: String in simpanan.misi_tamat:
		baris.append("✔  " + MisiGuru.NAMA[id])
	baris.append("Jawaban tepat langsung: %d  ·  setelah petunjuk: %d" % [simpanan.tepat, simpanan.dibantu])
	if TugasGuru.aktif():
		baris.append(TugasGuru.ringkasan())
		if not TugasGuru.belum().is_empty():
			baris.append("Masih ada %d soal yang belum terkirim. Buka lagi dari menu saat internet lancar." % TugasGuru.belum().size())
	var isi := Label.new()
	isi.text = "\n".join(baris)
	isi.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	isi.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	isi.custom_minimum_size = Vector2(clampf(get_viewport().get_visible_rect().size.x - 160.0, 300.0, 620.0), 0)
	isi.add_theme_font_override("font", Huruf.biasa())
	isi.add_theme_font_size_override("font_size", 21)
	isi.add_theme_color_override("font_color", Tema.TINTA)
	kolom.add_child(isi)
	if simpanan.bisa_kirim_nilai():
		var kirim := Button.new()
		kirim.theme_type_variation = "TombolEmas"
		kirim.text = Istilah.KIRIM_NILAI
		kirim.pressed.connect(JedaWeb.kirim_nilai)
		_rapikan(kirim, kolom)
	tombol_selesai = Button.new()
	tombol_selesai.theme_type_variation = "TombolUtama"
	tombol_selesai.text = "Ke menu"
	tombol_selesai.pressed.connect(func() -> void: selesai.emit())
	_rapikan(tombol_selesai, kolom)
	Tema.muncul.call_deferred(kotak)
	PengawasInput.daftar(kotak, func() -> Control: return tombol_selesai)

func _rapikan(b: Button, kolom: VBoxContainer) -> void:
	b.custom_minimum_size = Vector2(0, 58)
	b.add_theme_font_size_override("font_size", 22)
	Tema.hidupkan(b)
	kolom.add_child(b)
