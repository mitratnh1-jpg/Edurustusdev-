class_name RaceHud
extends CanvasLayer

signal ulangi
signal ke_menu
signal ganti_jalur
signal petualangan

const SELANG_WAKTU := 0.05
const SISI_JARUM := 140.0
const KODE_JARUM := "shader_type canvas_item;
uniform float isi = -1.0;
uniform vec4 warna = vec4(1.0);
const float AWAL = 2.51327412;
const float RENTANG = 4.39822972;
const float SISI = 140.0;
vec4 timpa(vec4 bawah, vec4 atas) {
	float a = atas.a + bawah.a * (1.0 - atas.a);
	return vec4((atas.rgb * atas.a + bawah.rgb * bawah.a * (1.0 - atas.a)) / max(a, 0.0001), a);
}
void fragment() {
	vec2 p = (UV - 0.5) * SISI;
	float r = length(p);
	float halus = max(fwidth(p.x) + fwidth(p.y), 0.001) * 0.5;
	float putar = mod(atan(p.y, p.x) - AWAL, TAU);
	vec4 c = vec4(0.04, 0.07, 0.17, 0.62 * clamp((68.0 - r) / halus + 0.5, 0.0, 1.0));
	float pita = abs(r - 60.0) - 4.5;
	float ujung = (putar <= RENTANG ? min(putar, RENTANG - putar) : -min(putar - RENTANG, TAU - putar)) * r;
	c = timpa(c, vec4(1.0, 1.0, 1.0, 0.16 * clamp(0.5 - pita / halus, 0.0, 1.0) * clamp(0.5 + ujung / halus, 0.0, 1.0)));
	if (isi > 0.0) {
		float akhir = RENTANG * isi;
		vec2 a = vec2(cos(AWAL), sin(AWAL)) * 60.0;
		vec2 b = vec2(cos(AWAL + akhir), sin(AWAL + akhir)) * 60.0;
		float d = putar <= akhir ? pita : min(distance(p, a), distance(p, b)) - 4.5;
		c = timpa(c, vec4(warna.rgb, warna.a * clamp(0.5 - d / halus, 0.0, 1.0)));
	}
	COLOR = c;
}
"
const LEBAR_KENDALI := 480.0
const LAMA_HASIL := 12.0
var kart: KartController
var race: RaceManager
var trek: TrackBuilder
var label_kecepatan: Label
var label_kuis: Label
var kartu: PanelContainer
var gerigi: Control
var laju_tampil := 0.0
var turbo_tampil := 0.0
var emosi_lalu := ""
var urutan_lalu: Array = []
var hitung_urut := 0
var titik_peta: Control
var label_putaran: Label
var label_posisi: Label
var label_waktu: Label
var label_mundur: Label
var daftar: VBoxContainer
var baris_potret: Dictionary = {}
var peta: Control
var batas_min := Vector2.ZERO
var batas_ukuran := Vector2.ONE
var panel_hasil: PanelContainer
var tombol_jalur: Button
var tahan_lanjut := false
var rekap := Callable()
var tombol_petualangan: Button
var sisa_lanjut := 0.0
var teks_lanjut := "":
	set(nilai):
		teks_lanjut = nilai
		tombol_petualangan.text = nilai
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
var waktu_intro := 0.0
var label_turbo: Label
var waktu_turbo := 0.0
var label_syarat: Label
var kotak_kendali: PanelContainer
var label_kendali: Label
var jarum: ColorRect
var waktu_ditulis := INF
var waktu_kendali := 0.0

const MERAH_LAMPU := Color("ff2a2a")
const HIJAU_LAMPU := Color("27e36a")
const MATI_LAMPU := Color("2a2a2e")

func _label(ukuran: int, induk: Node, warna := Color.WHITE) -> Label:
	var l := Tema.judul("", ukuran, warna)
	induk.add_child(l)
	return l

func _garis(l: Label, ukuran: int, warna := Color(0.02, 0.05, 0.16, 0.85)) -> void:
	l.add_theme_font_override("font", Huruf.tebal())
	l.add_theme_color_override("font_outline_color", warna)
	l.add_theme_constant_override("outline_size", ukuran)

func _bangun_kartu() -> void:
	kartu = PanelContainer.new()
	kartu.theme_type_variation = "PanelKaca"
	kartu.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(kartu)
	var baris := HBoxContainer.new()
	baris.add_theme_constant_override("separation", 18)
	kartu.add_child(baris)
	label_posisi = _label(50, baris, Tema.EMAS)
	var kolom := VBoxContainer.new()
	kolom.alignment = BoxContainer.ALIGNMENT_CENTER
	kolom.add_theme_constant_override("separation", 0)
	baris.add_child(kolom)
	label_putaran = _label(21, kolom)
	label_waktu = _label(19, kolom, Color("bfdbfe"))
	label_kuis = _label(17, kolom, Color("bbf7d0"))
	label_kuis.visible = false
	kartu.minimum_size_changed.connect(_tata)

func _bangun_gerigi() -> void:
	gerigi = Control.new()
	gerigi.mouse_filter = Control.MOUSE_FILTER_IGNORE
	gerigi.size = Vector2(170, 150)
	add_child(gerigi)
	jarum = ColorRect.new()
	jarum.mouse_filter = Control.MOUSE_FILTER_IGNORE
	jarum.position = Vector2(85.0 - SISI_JARUM * 0.5, 80.0 - SISI_JARUM * 0.5)
	jarum.size = Vector2.ONE * SISI_JARUM
	jarum.material = _bahan_jarum()
	gerigi.add_child(jarum)
	_atur_jarum()
	label_kecepatan = _label(42, gerigi)
	label_kecepatan.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label_kecepatan.position = Vector2(0, 44)
	label_kecepatan.size = Vector2(170, 50)
	var satuan := _label(15, gerigi, Color("bfdbfe"))
	satuan.text = Istilah.KECEPATAN
	satuan.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	satuan.position = Vector2(0, 94)
	satuan.size = Vector2(170, 20)

static var _jarum: ShaderMaterial

static func _bahan_jarum() -> ShaderMaterial:
	if _jarum == null:
		var sh := Shader.new()
		sh.code = KODE_JARUM
		_jarum = ShaderMaterial.new()
		_jarum.shader = sh
	return _jarum

func _atur_jarum() -> void:
	var f := clampf(laju_tampil, 0.0, 1.0)
	var warna := Color("38bdf8").lerp(Color("fbbf24"), smoothstep(0.55, 1.0, f))
	if turbo_tampil > 0.0:
		warna = Color("fb923c")
	_bahan_jarum().set_shader_parameter("isi", f if f > 0.01 else -1.0)
	_bahan_jarum().set_shader_parameter("warna", warna)

func ikat(k: KartController, r: RaceManager, t: TrackBuilder) -> void:
	kart = k
	race = r
	trek = t
	_bangun_kartu()
	_bangun_gerigi()
	label_mundur = Label.new()
	label_mundur.set_anchors_preset(Control.PRESET_CENTER)
	label_mundur.grow_horizontal = Control.GROW_DIRECTION_BOTH
	label_mundur.grow_vertical = Control.GROW_DIRECTION_BOTH
	label_mundur.add_theme_font_size_override("font_size", 140)
	_garis(label_mundur, 26)
	label_mundur.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(label_mundur)
	label_emosi = _label(19, self)
	_garis(label_emosi, 5)
	label_turbo = Label.new()
	label_turbo.set_anchors_preset(Control.PRESET_CENTER_TOP)
	label_turbo.grow_horizontal = Control.GROW_DIRECTION_BOTH
	label_turbo.position.y = 190
	label_turbo.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label_turbo.add_theme_font_size_override("font_size", 46)
	_garis(label_turbo, 12)
	add_child(label_turbo)
	label_syarat = Label.new()
	label_syarat.set_anchors_preset(Control.PRESET_CENTER_TOP)
	label_syarat.grow_horizontal = Control.GROW_DIRECTION_BOTH
	label_syarat.position.y = 254
	label_syarat.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label_syarat.add_theme_font_size_override("font_size", 21)
	_garis(label_syarat, 8)
	add_child(label_syarat)
	_bangun_kendali()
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
	var aman := Tema.aman()
	kartu.position = Vector2(16 + aman.x, 14 + aman.y)
	gerigi.position = Vector2((u.x - 170.0) / 2.0, u.y - 158.0 - aman.w)
	label_emosi.position = Vector2((u.x - 170.0) / 2.0 + 172.0, u.y - 62.0 - aman.w)
	if daftar:
		daftar.position = Vector2(16 + aman.x, kartu.position.y + kartu.get_combined_minimum_size().y + 8.0)
	if peta:
		peta.position = Vector2(u.x - 176 - aman.z, TouchControls.BATAS_LENCANA + aman.y)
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

func _bangun_lampu() -> void:
	papan_lampu = PanelContainer.new()
	var gaya := Tema.gaya(Color(0.05, 0.07, 0.14, 0.9), 38, Color(1, 1, 1, 0.22), 2, 12, 16, 11)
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
		g.corner_detail = 14
		g.border_color = Color(1, 1, 1, 0.14)
		g.set_border_width_all(2)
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
	_garis(judul_intro, 16, Color(0.03, 0.1, 0.28, 0.9))
	lapis_intro.add_child(judul_intro)
	sub_intro = Label.new()
	sub_intro.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub_intro.add_theme_font_size_override("font_size", 28)
	_garis(sub_intro, 8)
	lapis_intro.add_child(sub_intro)
	lapis_intro.visible = false
	add_child(lapis_intro)

func mode_intro(aktif: bool, judul := "", sub := "") -> void:
	for n in [kartu, gerigi, label_emosi, daftar, peta]:
		if n != null:
			n.visible = not aktif
	if aktif:
		judul_intro.text = judul
		var lebar := judul_intro.get_theme_font("font").get_string_size(judul, HORIZONTAL_ALIGNMENT_LEFT, -1, 64).x + 32.0
		judul_intro.add_theme_font_size_override("font_size", int(minf(64.0, 64.0 * get_viewport().get_visible_rect().size.x * 0.92 / lebar)))
		sub_intro.text = sub
		lapis_intro.visible = true
		lapis_intro.modulate.a = 1.0
		waktu_intro = 0.0
		_tata()
	else:
		waktu_intro = 0.45

func _bangun_kendali() -> void:
	kotak_kendali = PanelContainer.new()
	kotak_kendali.set_anchors_preset(Control.PRESET_CENTER_TOP)
	kotak_kendali.grow_horizontal = Control.GROW_DIRECTION_BOTH
	kotak_kendali.add_theme_stylebox_override("panel", Tema.kertas(28.0, 18.0, true))
	kotak_kendali.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label_kendali = Tema.judul("", 21, Tema.TINTA)
	label_kendali.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kotak_kendali.add_child(label_kendali)
	kotak_kendali.visible = false
	add_child(kotak_kendali)

func tampil_kendali(teks: String, lama: float) -> void:
	Tema.lipat(label_kendali, teks, LEBAR_KENDALI)
	waktu_kendali = lama
	kotak_kendali.visible = true
	kotak_kendali.modulate.a = 1.0
	var ukuran := kotak_kendali.get_combined_minimum_size()
	kotak_kendali.offset_left = -ukuran.x * 0.5
	kotak_kendali.offset_right = ukuran.x * 0.5
	kotak_kendali.offset_top = 14.0 + Tema.aman().y
	kotak_kendali.offset_bottom = kotak_kendali.offset_top + ukuran.y

func tampil_turbo(teks: String, warna: Color, syarat := "") -> void:
	label_turbo.text = teks
	label_syarat.text = syarat
	label_syarat.modulate.a = 1.0
	label_turbo.add_theme_color_override("font_color", warna)
	label_turbo.modulate.a = 1.0
	label_turbo.scale = Vector2.ONE * 1.3
	waktu_turbo = 1.1 if syarat == "" else 3.2

func _bangun_daftar() -> void:
	daftar = VBoxContainer.new()
	daftar.add_theme_constant_override("separation", 4)
	add_child(daftar)
	for p in race.pembalap:
		var pemain := p == race.pemain()
		var bungkus := PanelContainer.new()
		bungkus.mouse_filter = Control.MOUSE_FILTER_IGNORE
		bungkus.add_theme_stylebox_override("panel", Tema.gaya(Color(0.75, 0.5, 0.05, 0.72) if pemain else Color(0.055, 0.09, 0.19, 0.6), 20, Color(1, 1, 1, 0.14), 1, 0, 7, 1))
		var baris := HBoxContainer.new()
		baris.add_theme_constant_override("separation", 7)
		bungkus.add_child(baris)
		var nomor := _label(18, baris, Tema.EMAS if not pemain else Color.WHITE)
		nomor.name = "Nomor"
		nomor.custom_minimum_size = Vector2(16, 0)
		nomor.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		var gambar := TextureRect.new()
		gambar.texture = DaftarKarakter.potret(p.sheet)
		gambar.custom_minimum_size = Vector2(36, 36)
		gambar.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		gambar.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		baris.add_child(gambar)
		var nama := _label(17, baris)
		nama.text = p.nama
		nama.custom_minimum_size = Vector2(64, 0)
		daftar.add_child(bungkus)
		baris_potret[p] = bungkus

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
	peta.custom_minimum_size = Vector2(160, 160)
	peta.size = Vector2(160, 160)
	peta.mouse_filter = Control.MOUSE_FILTER_IGNORE
	peta.draw.connect(_gambar_peta)
	add_child(peta)
	titik_peta = Control.new()
	titik_peta.set_anchors_preset(Control.PRESET_FULL_RECT)
	titik_peta.mouse_filter = Control.MOUSE_FILTER_IGNORE
	titik_peta.draw.connect(_gambar_titik)
	peta.add_child(titik_peta)

func _ke_peta(v: Vector3) -> Vector2:
	var skala := 126.0 / maxf(batas_ukuran.x, batas_ukuran.y)
	return Vector2(80, 80) + (Vector2(v.x, v.z) - batas_min - batas_ukuran / 2.0) * skala

func _gambar_peta() -> void:
	Tema.kotak_kaca(peta, Rect2(Vector2.ZERO, Vector2(160, 160)), 30)
	var garis := PackedVector2Array()
	for i in range(0, trek.titik.size(), 3):
		garis.append(_ke_peta(trek.titik[i]))
	garis.append(garis[0])
	peta.draw_polyline(garis, Color(0.02, 0.04, 0.12, 0.6), 9.0, true)
	peta.draw_polyline(garis, Color(1, 1, 1, 0.9), 4.5, true)

func _gambar_titik() -> void:
	for p in race.pembalap:
		var kamu := p == race.pemain()
		var c := _ke_peta(p.kart.global_position)
		_titik(c, 8.0 if kamu else 5.5, Color.WHITE)
		_titik(c, 6.0 if kamu else 4.0, Color("f59e0b") if kamu else Color("ef4444"))

func _titik(c: Vector2, r: float, warna: Color) -> void:
	titik_peta.draw_texture_rect(Tema.titik(), Rect2(c - Vector2.ONE * (r + 0.5), Vector2.ONE * (r * 2.0 + 1.0)), false, warna)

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
	teks_lanjut = "%s: %s" % [Istilah.LANJUTKAN, Istilah.nama_bab("candi")]
	tombol_petualangan.theme_type_variation = "TombolEmas"
	tombol_petualangan.pressed.connect(func() -> void: petualangan.emit())
	kolom.add_child(tombol_petualangan)
	tombol_jalur = Button.new()
	tombol_jalur.pressed.connect(func() -> void: ganti_jalur.emit())
	kolom.add_child(tombol_jalur)
	var jajar := HBoxContainer.new()
	jajar.add_theme_constant_override("separation", 10)
	kolom.add_child(jajar)
	var ulang := Button.new()
	ulang.text = "Ulangi balapan"
	ulang.theme_type_variation = "TombolUtama"
	ulang.pressed.connect(func() -> void: ulangi.emit())
	jajar.add_child(ulang)
	var menu := Button.new()
	menu.text = Istilah.PILIH_PEMBALAP
	menu.pressed.connect(func() -> void: ke_menu.emit())
	jajar.add_child(menu)
	for b: Button in [tombol_petualangan, tombol_jalur, ulang, menu]:
		b.custom_minimum_size = Vector2(0, 58)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.add_theme_font_size_override("font_size", 21)
		Tema.hidupkan(b)
	panel_hasil.add_child(kolom)
	add_child(panel_hasil)
	PengawasInput.daftar(panel_hasil, func() -> Control: return tombol_petualangan)

func _saat_hitung(angka: int) -> void:
	label_mundur.text = str(angka)
	_letupkan()
	label_mundur.add_theme_color_override("font_color", Color("ffd9d9"))
	waktu_mundur = 0.9
	_nyalakan_lampu(clampi(4 - angka, 1, 3), MERAH_LAMPU)
	waktu_lampu = 0.0

func _saat_mulai() -> void:
	label_mundur.text = Istilah.MULAI_SERU
	_letupkan()
	label_mundur.add_theme_color_override("font_color", HIJAU_LAMPU)
	waktu_mundur = 0.8
	_nyalakan_lampu(4, HIJAU_LAMPU)
	waktu_lampu = 1.4

func _letupkan() -> void:
	label_mundur.reset_size()
	label_mundur.pivot_offset = label_mundur.size / 2.0
	label_mundur.modulate.a = 1.0
	label_mundur.scale = Vector2.ONE * 1.5
	create_tween().tween_property(label_mundur, "scale", Vector2.ONE, 0.32).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func format_waktu(d: float) -> String:
	var menit := int(d / 60.0)
	return "%d:%05.2f" % [menit, d - menit * 60.0]

func _tulis_lanjut() -> void:
	tombol_petualangan.text = "%s (%d)" % [teks_lanjut, ceili(sisa_lanjut)]

func _hitung_lanjut(dt: float) -> void:
	if not panel_hasil.is_visible_in_tree() or sisa_lanjut <= 0.0 or tahan_lanjut:
		return
	sisa_lanjut -= dt
	_tulis_lanjut()
	if sisa_lanjut <= 0.0:
		petualangan.emit()

func segarkan_jalur() -> void:
	tombol_jalur.text = "%s  ·  Ganti" % JalurEkspedisi.nama()

func _tampil_hasil() -> void:
	var t := "[center][b]Hasil balapan[/b][/center]\n"
	for p in race.urutan():
		var tanda := " (kamu)" if p == race.pemain() else ""
		var sisa := format_waktu(p.waktu_selesai) if p.selesai else "belum finis"
		t += "%d. %s%s  %s\n" % [p.posisi, p.nama, tanda, sisa]
	t += "\nPutaran tercepat kamu: %s" % (format_waktu(race.pemain().terbaik) if race.pemain().terbaik > 0.0 else "-")
	if kuis != null:
		t += "\nJawaban tepat langsung: %d dari %d  ·  setelah petunjuk: %d (%s)" % [kuis.benar, kuis.total(), kuis.salah, kuis.judul()]
	if rekap.is_valid():
		t += "\n" + String(rekap.call())
	teks_hasil.text = t
	segarkan_jalur()
	for n: Control in [gerigi, label_emosi]:
		n.visible = false
	sisa_lanjut = LAMA_HASIL
	_tulis_lanjut()
	panel_hasil.visible = true
	panel_hasil.reset_size()
	Tema.muncul(panel_hasil)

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
	_hitung_lanjut(dt)
	if kart == null or race == null:
		return
	if not gerigi.is_visible_in_tree() and waktu_intro <= 0.0:
		if peta.is_visible_in_tree():
			titik_peta.queue_redraw()
		return
	label_kecepatan.text = str(int(absf(kart.kecepatan) * 4.0))
	var f := absf(kart.kecepatan) / maxf(kart.stats.kecepatan_maks * 1.25, 1.0)
	turbo_tampil = kart.waktu_boost
	if absf(f - laju_tampil) > 0.003:
		laju_tampil = lerpf(laju_tampil, f, 1.0 - exp(-12.0 * dt))
		_atur_jarum()
	var p := race.pemain()
	label_putaran.text = "%s %d/%d" % [Istilah.PUTARAN, mini(p.putaran + 1, race.jumlah_putaran), race.jumlah_putaran]
	label_posisi.text = "%d/%d" % [p.posisi, race.pembalap.size()]
	if race.waktu < waktu_ditulis or race.waktu - waktu_ditulis >= SELANG_WAKTU:
		waktu_ditulis = race.waktu
		label_waktu.text = format_waktu(race.waktu)
	if kuis != null:
		label_kuis.visible = kuis.total() > 0
		label_kuis.text = "Soal terjawab %d/%d" % [kuis.benar + kuis.salah, kuis.total()]
	var e := emosi()
	if e[0] != emosi_lalu:
		emosi_lalu = e[0]
		label_emosi.text = e[0]
		label_emosi.add_theme_color_override("font_color", e[1])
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
		label_syarat.modulate.a = label_turbo.modulate.a
		label_turbo.pivot_offset = label_turbo.size / 2.0
		label_turbo.scale = label_turbo.scale.lerp(Vector2.ONE, 1.0 - exp(-10.0 * dt))
	if waktu_kendali > 0.0:
		waktu_kendali -= dt
		kotak_kendali.modulate.a = clampf(waktu_kendali / 0.4, 0.0, 1.0)
		kotak_kendali.visible = waktu_kendali > 0.0
	if waktu_mundur > 0.0:
		waktu_mundur -= dt
		label_mundur.modulate.a = clampf(waktu_mundur / 0.25, 0.0, 1.0)
		if waktu_mundur <= 0.0:
			label_mundur.text = ""
	titik_peta.queue_redraw()
	hitung_urut += 1
	if hitung_urut % 8 != 0 and not urutan_lalu.is_empty():
		return
	var urut := race.urutan()
	if urut == urutan_lalu:
		return
	urutan_lalu = urut.duplicate()
	for i in urut.size():
		var baris: Control = baris_potret[urut[i]]
		daftar.move_child(baris, i)
		(baris.find_child("Nomor", true, false) as Label).text = str(i + 1)
