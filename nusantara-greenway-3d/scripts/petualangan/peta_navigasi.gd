class_name PetaNavigasi
extends Control

const ARAH := ["Utara", "Timur Laut", "Timur", "Tenggara", "Selatan", "Barat Daya", "Barat", "Barat Laut"]
const SINGKAT := ["U", "TL", "T", "TG", "S", "BD", "B", "BL"]
const LANGKAH := [20.0, 25.0, 40.0, 50.0, 100.0, 200.0, 250.0, 400.0, 500.0]
const PILIHAN := ["A", "B", "C", "D"]
const JEDA_GAMBAR := 0.2
const LAPIS := 14
const JEDA_UCAP := 7.0
const TEPI_ATUR := 68.0
const LEBAR_SISI := 330.0
const TEPI_PETA := 22.0
const SUDUT_BELOK := 0.52
const LAUT := Color("8ccbe0")
const LAUT_DALAM := Color("79bcd4")
const DARAT := Color("dfe8c4")
const PASIR := Color("f3e6bf")
const JALUR := Color("ffffff")
const RUTE := Color("1d6fe0")
const RUTE_TEPI := Color("0b3f91")
const BAHAYA := Color(0.72, 0.11, 0.11, 0.28)
const LATIHAN := ["arah", "petak", "jarak"]
const TANYA := {
	"arah": "Dari posisimu, ke arah mana %s?",
	"petak": "Di petak mana letak %s?",
	"jarak": "Kira-kira berapa jarak lurus ke %s?",
}
const BANTU := {
	"arah": "Utara ada di atas peta. Bayangkan garis dari panah biru ke pin merah, lalu cocokkan dengan mawar angin.",
	"petak": "Cari pin merah. Huruf dibaca di tepi atas, angka dibaca di tepi kiri.",
	"jarak": "Satu petak panjangnya %s. Hitung ada berapa petak dari panah biru ke pin merah.",
}

var layar: LayarJalan
var petualangan: Petualangan
var data := {}
var pos := Vector2.ZERO
var hadap := Vector2(0, -1)
var rute := PackedVector2Array()
var tujuan := Vector2.INF
var nama_tujuan := ""
var perintah := {}
var mini: Control
var bingkai: Control
var kartu: PanelContainer
var ikon: Control
var teks_utama: Label
var teks_sisa: Label
var penuh: Control
var kanvas: Control
var kotak: PanelContainer
var info: Label
var tanya: Label
var saran: Label
var kisi: GridContainer
var tutup_x: Button
var tombol: Array[Button] = []
var jenis := ""
var kunci := ""
var salah := 0
var tunggu := 0.0
var kode_ucap := ""
var jeda_ucap := 0.0
var beku := false
var langkah_petak := 50.0
var kotak_dunia := Rect2()
var peta_kotak := Rect2()

static func nama_arah(d: Vector2) -> String:
	return ARAH[_delapan(d)]

static func _delapan(d: Vector2) -> int:
	return posmod(roundi(atan2(d.x, -d.y) / (TAU / 8.0)), 8)

static func datar(p: Vector3) -> Vector2:
	return Vector2(p.x, p.z)

static func panjang(r: PackedVector2Array) -> float:
	var n := 0.0
	for i in r.size() - 1:
		n += r[i].distance_to(r[i + 1])
	return n

static func di_jarak(r: PackedVector2Array, s: float) -> Vector2:
	for i in r.size() - 1:
		var l := r[i].distance_to(r[i + 1])
		if s <= l and l > 0.001:
			return r[i].lerp(r[i + 1], s / l)
		s -= l
	return r[r.size() - 1]

static func belokan(r: PackedVector2Array, jendela: float) -> Dictionary:
	var total := panjang(r)
	if r.size() < 2 or total < 0.5:
		return {"jarak": total, "sudut": 0.0, "awal": Vector2.ZERO, "lalu": Vector2.ZERO, "total": total}
	var w := minf(jendela, total)
	var awal := (di_jarak(r, w) - r[0]).normalized()
	var s := w * 0.5
	while s + w * 0.5 < total:
		var d := di_jarak(r, minf(s + w, total)) - di_jarak(r, s)
		if d.length() > 0.2 and absf(awal.angle_to(d)) > SUDUT_BELOK:
			var e := minf(s + w * 1.5, total - 0.1)
			var lalu := (di_jarak(r, minf(e + w, total)) - di_jarak(r, e)).normalized()
			if absf(awal.angle_to(lalu)) < SUDUT_BELOK:
				lalu = d.normalized()
			return {"jarak": s + w * 0.5, "sudut": awal.angle_to(lalu), "awal": awal, "lalu": lalu, "total": total}
		s += w * 0.5
	return {"jarak": total, "sudut": 0.0, "awal": awal, "lalu": awal, "total": total}

static func bulat(m: float) -> String:
	if m >= 1000.0:
		return ("%.1f km" % (m / 1000.0)).replace(".", ",")
	return "%d m" % (int(m) if m < 20.0 else int(roundf(m / 10.0) * 10.0))

static func susun_perintah(r: PackedVector2Array, muka: Vector2, jendela: float) -> Dictionary:
	var b := belokan(r, jendela)
	var total: float = b["total"]
	if total < 2.0:
		return {"ikon": 0.0, "utama": "Kamu sudah sampai", "sisa": "", "kode": "sampai"}
	var awal: Vector2 = b["awal"]
	var serong := muka.angle_to(awal)
	var sisa := "Sisa %s" % bulat(total)
	if absf(serong) > 2.1:
		return {"ikon": PI, "utama": "Putar balik ke %s" % nama_arah(awal), "sisa": sisa, "kode": "putar"}
	if absf(serong) > 0.8:
		var sisi := "kanan" if serong > 0.0 else "kiri"
		return {"ikon": signf(serong) * PI * 0.5, "utama": "Belok %s ke %s" % [sisi, nama_arah(awal)], "sisa": sisa, "kode": sisi}
	if float(b["sudut"]) == 0.0:
		return {"ikon": 0.0, "utama": "Lurus ke %s" % nama_arah(awal), "sisa": sisa, "kode": "lurus"}
	var belok := "kanan" if float(b["sudut"]) > 0.0 else "kiri"
	return {"ikon": signf(float(b["sudut"])) * PI * 0.25, "utama": "%s lagi belok %s ke %s" % [bulat(b["jarak"]), belok, nama_arah(b["lalu"])], "sisa": sisa, "kode": "nanti_" + belok}

static func rute_jalan(jalan: PackedVector2Array, dari: Vector2, ke: Vector2) -> PackedVector2Array:
	if jalan.size() < 2 or dari.distance_to(ke) < 9.0:
		return PackedVector2Array([dari, ke])
	var a := _terdekat(jalan, dari)
	var b := _terdekat(jalan, ke)
	var hasil := PackedVector2Array([dari])
	var arah := 1 if b >= a else -1
	var i := a
	while i != b + arah:
		if i != a or dari.distance_to(jalan[i]) > 3.0:
			hasil.append(jalan[i])
		i += arah
	if hasil.size() > 2 and hasil[0].distance_to(hasil[2]) < hasil[1].distance_to(hasil[2]):
		hasil.remove_at(1)
	hasil.append(ke)
	return hasil

static func _terdekat(jalan: PackedVector2Array, p: Vector2) -> int:
	var n := 0
	var jarak := INF
	for i in jalan.size():
		var d := jalan[i].distance_squared_to(p)
		if d < jarak:
			jarak = d
			n = i
	return n

static func data_pulau(p: PulauMisteri) -> Dictionary:
	var c := datar(p.pusat)
	var garis := PackedVector2Array()
	var dalam := PackedVector2Array()
	var jauh := 0.0
	for i in 72:
		var th := TAU * float(i) / 72.0
		var r := p.jari_pantai(th)
		jauh = maxf(jauh, r)
		var a := datar(p.arah_sudut(th))
		garis.append(c + a * r)
		dalam.append(c + a * r * 0.87)
	var jalan := PackedVector2Array()
	for q in p.jalan_setapak:
		jalan.append(datar(q))
	var dermaga := PackedVector2Array([datar(p.dermaga_awal), datar(p.dermaga_ujung)])
	var batas := Rect2(c - Vector2.ONE * (jauh + 8.0), Vector2.ONE * (jauh + 8.0) * 2.0).expand(dermaga[1])
	return {
		"id": "pulau", "judul": "Peta Pulau Rahasia", "batas": batas, "radius": 46.0, "jendela": 9.0, "laju": 4.0, "cara": "jalan kaki",
		"darat": [[garis, PASIR], [dalam, DARAT]], "jalan": jalan, "dermaga": dermaga, "bahaya": [], "gerbang": [],
		"tempat": [
			["Dermaga", datar(p.dermaga_ujung), Color("7a4e2a"), 1],
			["Prasasti", datar(p.titik["prasasti"]), Color("6b4fa0"), 1],
			["Air Terjun", datar(p.titik["kolam"]), Color("0369a1"), 1],
			["Reruntuhan", datar(p.titik["reruntuhan"]), Color("8a5a12"), 1],
			["Gua", datar(p.titik["gua"]), Color("374151"), -1],
		],
	}

static func data_laut(p: PulauMisteri, dari: Vector3, ke: Vector3, badai: Vector2) -> Dictionary:
	var c := datar(p.pusat)
	var garis := PackedVector2Array()
	for i in 48:
		var th := TAU * float(i) / 48.0
		garis.append(c + datar(p.arah_sudut(th)) * p.jari_pantai(th))
	var benua := PackedVector2Array()
	for i in 61:
		benua.append(datar(Jembatan.titik_pantai(-1500.0 + 50.0 * float(i), 0.0)))
	benua.append(datar(Jembatan.titik_pantai(1500.0, 0.0, -1500.0)))
	benua.append(datar(Jembatan.titik_pantai(-1500.0, 0.0, -1500.0)))
	var a := datar(dari)
	var b := datar(ke)
	var arah := (b - a).normalized()
	var sisi := Vector2(-arah.y, arah.x) * 90.0
	var s := a + arah * badai.x
	var e := a + arah * badai.y
	var batas := Rect2(a, Vector2.ZERO).expand(b).expand(c + Vector2.ONE * PulauMisteri.JARI).expand(c - Vector2.ONE * PulauMisteri.JARI).grow(110.0)
	return {
		"id": "laut", "judul": "Peta Laut Nusantara", "batas": batas, "radius": 120.0, "jendela": 45.0, "laju": 9.0, "cara": "berlayar",
		"darat": [[benua, DARAT], [garis, DARAT]], "jalan": PackedVector2Array(), "dermaga": PackedVector2Array(),
		"bahaya": [PackedVector2Array([s - sisi, s + sisi, e + sisi, e - sisi])], "gerbang": [],
		"tempat": [
			["Pelabuhan", a, Color("7a4e2a"), 1],
			["Badai dan karang", (s + e) * 0.5, Color("b91c1c"), 1],
			["Pulau Rahasia", c, Color("166534"), -1],
		],
	}

func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false

func _ready() -> void:
	mini = Control.new()
	mini.clip_contents = true
	mini.mouse_filter = Control.MOUSE_FILTER_IGNORE
	mini.draw.connect(_gambar_mini)
	add_child(mini)
	bingkai = Control.new()
	bingkai.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bingkai.draw.connect(_gambar_bingkai)
	add_child(bingkai)
	kartu = PanelContainer.new()
	kartu.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kartu.add_theme_stylebox_override("panel", Tema.gaya(Color(0.043, 0.29, 0.2, 0.94), 16, Color(1, 1, 1, 0.22), 1, 6, 10, 5))
	var baris := HBoxContainer.new()
	baris.add_theme_constant_override("separation", 8)
	ikon = Control.new()
	ikon.custom_minimum_size = Vector2(30, 34)
	ikon.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	ikon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ikon.draw.connect(_gambar_ikon)
	baris.add_child(ikon)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", -2)
	kolom.alignment = BoxContainer.ALIGNMENT_CENTER
	teks_utama = Tema.judul("", 17)
	teks_utama.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	teks_utama.custom_minimum_size.x = 180
	kolom.add_child(teks_utama)
	teks_sisa = Label.new()
	teks_sisa.add_theme_font_size_override("font_size", 15)
	teks_sisa.add_theme_color_override("font_color", Color("d1fae5"))
	kolom.add_child(teks_sisa)
	baris.add_child(kolom)
	kartu.add_child(baris)
	add_child(kartu)

func pasang(d: Dictionary, pt: Petualangan) -> void:
	data = d
	petualangan = pt
	rute = PackedVector2Array()
	tujuan = Vector2.INF
	perintah = {}
	tunggu = 0.0
	_atur_petak()
	visible = true
	tata()

func lepas() -> void:
	tutup()
	visible = false
	data = {}

func aktif() -> bool:
	return visible and not data.is_empty()

func perbarui(p: Vector3, muka: Vector3, titik: PackedVector2Array, nama: String) -> void:
	pos = datar(p)
	var m := datar(muka)
	if m.length() > 0.01:
		hadap = m.normalized()
	rute = titik
	nama_tujuan = nama
	tujuan = titik[titik.size() - 1] if not titik.is_empty() else Vector2.INF
	perintah = susun_perintah(titik, hadap, data["jendela"]) if titik.size() > 1 else {}

func _process(dt: float) -> void:
	if not aktif():
		return
	jeda_ucap -= dt
	tunggu -= dt
	if tunggu > 0.0:
		return
	tunggu = JEDA_GAMBAR
	segarkan()

func _pandu_suara() -> void:
	if perintah.is_empty() or perintah["kode"] == kode_ucap or jeda_ucap > 0.0 or layar.waktu_spanduk > 0.0 or JedaWeb.sedang_ucap():
		return
	kode_ucap = perintah["kode"]
	jeda_ucap = JEDA_UCAP
	Ucapan.ucapkan(Ucapan.PEMANDU, String(perintah["utama"]).replace(" m lagi", " meter lagi"))

func segarkan() -> void:
	kartu.visible = not perintah.is_empty() and (int(JalurEkspedisi.nilai("rute")) == 2 or _diarahkan())
	if kartu.visible:
		_pandu_suara()
	if kartu.visible:
		if teks_utama.text != perintah["utama"]:
			teks_utama.text = perintah["utama"]
			tata.call_deferred()
		teks_sisa.text = perintah["sisa"]
		teks_sisa.visible = perintah["sisa"] != ""
		ikon.queue_redraw()
	tata()
	mini.queue_redraw()

func _diarahkan() -> bool:
	return layar != null and layar.pemandu.panah_tampak()

func _garis_tampak() -> bool:
	return int(JalurEkspedisi.nilai("rute")) >= 1 or _diarahkan()

func ukuran_mini() -> float:
	return clampf(170.0 * layar._skala(), 104.0, 220.0)

func daerah_mini() -> Rect2:
	return Rect2(mini.position, mini.size) if aktif() else Rect2()

func tata() -> void:
	if layar == null or mini == null:
		return
	var n := ukuran_mini()
	var y := layar.kotak_xp.position.y + (layar.kotak_xp.get_combined_minimum_size().y + 10.0 if layar.kotak_xp.visible else 0.0)
	mini.position = Vector2(layar.kotak_tujuan.position.x, y)
	mini.size = Vector2(n * 1.25, n)
	bingkai.position = mini.position
	bingkai.size = mini.size
	kartu.position = mini.position + Vector2(0, n + 8.0)
	kartu.reset_size()
	bingkai.queue_redraw()

func _gambar_bingkai() -> void:
	var g := StyleBoxFlat.new()
	g.draw_center = false
	g.set_border_width_all(3)
	g.border_color = Color("fffdf6")
	g.set_corner_radius_all(6)
	bingkai.draw_style_box(g, Rect2(Vector2(-2, -2), bingkai.size + Vector2(4, 4)))
	var f := Huruf.tebal()
	var c := Vector2(bingkai.size.x - 17.0, 20.0)
	bingkai.draw_circle(c, 13.0, Color("fffdf6"), true, -1.0, true)
	bingkai.draw_colored_polygon(PackedVector2Array([c + Vector2(0, -11), c + Vector2(4.5, -2), c + Vector2(-4.5, -2)]), Color("b91c1c"))
	bingkai.draw_string(f, c + Vector2(-4.5, 9.5), "U", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("0f1b3d"))
	var t := "Peta"
	var kunci_teks := PengawasInput.petunjuk("buka_peta")
	if kunci_teks != "":
		t += " (%s)" % kunci_teks
	var l := f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x
	var k := Rect2(Vector2(bingkai.size.x - l - 18.0, bingkai.size.y - 24.0), Vector2(l + 14.0, 20.0))
	bingkai.draw_style_box(Tema.gaya(Color("0f1b3d"), 9, Color(0, 0, 0, 0), 0, 0, 0, 0), k)
	bingkai.draw_string(f, k.position + Vector2(7, 15), t, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color.WHITE)

func _gambar_mini() -> void:
	if data.is_empty():
		return
	var sk := mini.size.x * 0.5 / float(data["radius"])
	var ubah := Transform2D(Vector2(sk, 0), Vector2(0, sk), mini.size * 0.5 - pos * sk)
	_gambar_dunia(mini, ubah, mini.size, false)
	_gambar_skala(mini, sk, Vector2(8, mini.size.y - 8.0), mini.size.x * 0.34)

func _gambar_dunia(k: Control, ubah: Transform2D, u: Vector2, besar: bool) -> void:
	k.draw_rect(Rect2(Vector2.ZERO, u), LAUT)
	for d: Array in data["darat"]:
		k.draw_colored_polygon(ubah * (d[0] as PackedVector2Array), d[1])
	for b: PackedVector2Array in data["bahaya"]:
		k.draw_colored_polygon(ubah * b, BAHAYA)
	var tebal := 6.0 if besar else 5.0
	var jalan: PackedVector2Array = data["jalan"]
	if jalan.size() > 1:
		k.draw_polyline(ubah * jalan, Color("c9b98c"), tebal + 3.0, true)
		k.draw_polyline(ubah * jalan, JALUR, tebal, true)
	var dermaga: PackedVector2Array = data["dermaga"]
	if dermaga.size() > 1:
		k.draw_polyline(ubah * dermaga, Color("8a5a2b"), tebal, true)
	if rute.size() > 1 and _garis_tampak():
		var r := ubah * rute
		k.draw_polyline(r, RUTE_TEPI, tebal + 3.0, true)
		k.draw_polyline(r, RUTE, tebal, true)
	for g: Array in data["gerbang"]:
		k.draw_circle(ubah * (g[0] as Vector2), 3.0 if besar else 4.0, Color("dc2626"), true, -1.0, true)
		k.draw_circle(ubah * (g[1] as Vector2), 3.0 if besar else 4.0, Color("15803d"), true, -1.0, true)
	for t: Array in data["tempat"]:
		var q := ubah * (t[1] as Vector2)
		if not Rect2(Vector2.ZERO, u).grow(6.0).has_point(q):
			continue
		k.draw_circle(q, 7.0 if besar else 5.0, Color.WHITE, true, -1.0, true)
		k.draw_circle(q, 5.0 if besar else 3.6, t[2], true, -1.0, true)
	if tujuan != Vector2.INF and (besar or _garis_tampak()):
		var q := ubah * tujuan
		var aman := Rect2(Vector2.ZERO, u).grow(-14.0)
		if aman.has_point(q):
			_pin(k, q, 1.0 if besar else 0.85)
		else:
			var c := u * 0.5
			var arah := (q - c).normalized()
			var f := minf(aman.size.x * 0.5 / maxf(absf(arah.x), 0.001), aman.size.y * 0.5 / maxf(absf(arah.y), 0.001))
			_panah(k, c + arah * f, arah, 9.0, Color("dc2626"))
	_panah(k, ubah * pos, hadap, 12.0 if besar else 11.0, RUTE)

func _pin(k: Control, q: Vector2, s: float) -> void:
	var c := q + Vector2(0, -17.0 * s)
	var bentuk := PackedVector2Array([q])
	for i in 13:
		var a := PI * 0.82 + PI * 1.36 * float(i) / 12.0
		bentuk.append(c + Vector2(cos(a), sin(a)) * 10.0 * s)
	k.draw_colored_polygon(bentuk, Color("dc2626"))
	bentuk.append(q)
	k.draw_polyline(bentuk, Color.WHITE, 1.6, true)
	k.draw_circle(c, 3.8 * s, Color.WHITE, true, -1.0, true)

func _panah(k: Control, q: Vector2, arah: Vector2, r: float, warna: Color) -> void:
	var t := Vector2(-arah.y, arah.x)
	var p := PackedVector2Array([q + arah * r, q - arah * r * 0.75 + t * r * 0.72, q - arah * r * 0.35, q - arah * r * 0.75 - t * r * 0.72])
	k.draw_circle(q, r * 1.25, Color(1, 1, 1, 0.9), true, -1.0, true)
	k.draw_colored_polygon(p, warna)

func _gambar_skala(k: Control, sk: float, kiri_bawah: Vector2, muat: float) -> void:
	var m := 10.0
	for c: float in [10.0, 20.0, 50.0, 100.0, 200.0, 500.0, 1000.0]:
		if c * sk <= muat:
			m = c
	var l := m * sk
	var warna := Color("0f1b3d")
	var y := kiri_bawah.y
	var alas := Rect2(kiri_bawah + Vector2(-4, -20), Vector2(maxf(l, 34.0) + 10.0, 24))
	k.draw_rect(alas, Color(1, 1, 1, 0.82))
	k.draw_line(Vector2(kiri_bawah.x, y), Vector2(kiri_bawah.x + l, y), warna, 2.5)
	for x: float in [0.0, l]:
		k.draw_line(Vector2(kiri_bawah.x + x, y - 5.0), Vector2(kiri_bawah.x + x, y + 1.0), warna, 2.5)
	k.draw_string(Huruf.tebal(), Vector2(kiri_bawah.x + 1.0, y - 6.0), bulat(m), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, warna)

func _gambar_ikon() -> void:
	if perintah.is_empty():
		return
	var c := ikon.size * 0.5
	var sudut: float = perintah["ikon"]
	if perintah["kode"] == "sampai":
		_pin(ikon, c + Vector2(0, 13), 1.0)
		return
	var putih := Color.WHITE
	if absf(sudut) > 3.0:
		var lengkung := PackedVector2Array([c + Vector2(8, 13), c + Vector2(8, -2)])
		for i in 7:
			var a := -PI * float(i) / 6.0
			lengkung.append(c + Vector2(cos(a) * 8.0, -3.0 + sin(a) * 8.0))
		lengkung.append(c + Vector2(-8, 5))
		ikon.draw_polyline(lengkung, putih, 4.5, true)
		ikon.draw_colored_polygon(PackedVector2Array([c + Vector2(-8, 14), c + Vector2(-15, 4), c + Vector2(-1, 4)]), putih)
		return
	var arah := Vector2(sin(sudut), -cos(sudut))
	var siku := c + Vector2(-signf(sudut) * 6.0, 0.0)
	var ujung := siku + arah * 10.0
	ikon.draw_polyline(PackedVector2Array([c + Vector2(-signf(sudut) * 6.0, 14), siku, ujung]), putih, 4.5, true)
	var t := Vector2(-arah.y, arah.x)
	ikon.draw_colored_polygon(PackedVector2Array([ujung + arah * 9.0, ujung + t * 7.5, ujung - t * 7.5]), putih)

func _atur_petak() -> void:
	var b: Rect2 = data["batas"]
	langkah_petak = LANGKAH[LANGKAH.size() - 1]
	for s: float in LANGKAH:
		if maxf(b.size.x, b.size.y) / s <= 7.0:
			langkah_petak = s
			break
	var n := Vector2(ceilf(b.size.x / langkah_petak), ceilf(b.size.y / langkah_petak))
	kotak_dunia = Rect2(b.get_center() - n * langkah_petak * 0.5, n * langkah_petak)

func petak(p: Vector2) -> String:
	var q := (p - kotak_dunia.position) / langkah_petak
	var n := kotak_dunia.size / langkah_petak
	return "%s%d" % [String.chr(65 + clampi(int(q.x), 0, int(n.x) - 1)), clampi(int(q.y), 0, int(n.y) - 1) + 1]

func buka() -> void:
	if not aktif() or (penuh != null and penuh.visible):
		return
	if penuh == null:
		_bangun_penuh()
	layar.lepas_sentuhan()
	penuh.visible = true
	_ukur_penuh()
	_susun_latihan()
	beku = get_tree().paused
	get_tree().paused = true
	Tema.muncul(kotak)

func terbuka() -> bool:
	return penuh != null and penuh.visible

func tutup() -> void:
	if not terbuka():
		return
	penuh.visible = false
	get_tree().paused = beku

func _bangun_penuh() -> void:
	penuh = Control.new()
	penuh.process_mode = Node.PROCESS_MODE_ALWAYS
	penuh.set_anchors_preset(Control.PRESET_FULL_RECT)
	penuh.mouse_filter = Control.MOUSE_FILTER_STOP
	var gelap := ColorRect.new()
	gelap.color = Color(0.02, 0.05, 0.13, 0.72)
	gelap.set_anchors_preset(Control.PRESET_FULL_RECT)
	gelap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	penuh.add_child(gelap)
	kotak = PanelContainer.new()
	kotak.add_theme_stylebox_override("panel", Tema.kertas(24.0, 22.0))
	penuh.add_child(kotak)
	var baris := HBoxContainer.new()
	baris.add_theme_constant_override("separation", 14)
	kotak.add_child(baris)
	kanvas = Control.new()
	kanvas.clip_contents = true
	kanvas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kanvas.size_flags_vertical = Control.SIZE_EXPAND_FILL
	kanvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kanvas.draw.connect(_gambar_penuh)
	baris.add_child(kanvas)
	var sisi := VBoxContainer.new()
	sisi.custom_minimum_size.x = LEBAR_SISI
	sisi.add_theme_constant_override("separation", 6)
	baris.add_child(sisi)
	var atas := HBoxContainer.new()
	sisi.add_child(atas)
	var judul := Tema.judul_kuno("Peta", 26)
	judul.name = "Judul"
	judul.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	judul.clip_text = true
	atas.add_child(judul)
	tutup_x = Button.new()
	tutup_x.text = "X"
	tutup_x.theme_type_variation = "TombolMerah"
	tutup_x.custom_minimum_size = Vector2(48, 44)
	tutup_x.add_theme_font_size_override("font_size", 20)
	tutup_x.pressed.connect(tutup)
	atas.add_child(tutup_x)
	var gulir := ScrollContainer.new()
	gulir.size_flags_vertical = Control.SIZE_EXPAND_FILL
	gulir.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sisi.add_child(gulir)
	var isi := VBoxContainer.new()
	isi.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	isi.add_theme_constant_override("separation", 8)
	gulir.add_child(isi)
	info = _label(17, Tema.TINTA_MUDA)
	isi.add_child(info)
	tanya = _label(19, Tema.TINTA)
	tanya.add_theme_font_override("font", Huruf.tebal())
	isi.add_child(tanya)
	kisi = GridContainer.new()
	kisi.columns = 2
	kisi.add_theme_constant_override("h_separation", 8)
	kisi.add_theme_constant_override("v_separation", 8)
	isi.add_child(kisi)
	for i in 4:
		var b := Button.new()
		b.custom_minimum_size = Vector2(0, 48)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.add_theme_font_size_override("font_size", 18)
		b.pressed.connect(_jawab.bind(i))
		kisi.add_child(b)
		tombol.append(b)
	saran = _label(17, Tema.TINTA_JUDUL)
	isi.add_child(saran)
	var lapis := CanvasLayer.new()
	lapis.layer = LAPIS
	lapis.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(lapis)
	lapis.add_child(penuh)
	PengawasInput.daftar(penuh, func() -> Control: return tombol[0] if kisi.visible and not tombol[0].disabled else tutup_x, tutup)
	get_viewport().size_changed.connect(_ukur_penuh)

func _label(ukuran: int, warna: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", ukuran)
	l.add_theme_color_override("font_color", warna)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return l

func _ukur_penuh() -> void:
	if not terbuka():
		return
	var aman := Tema.aman()
	var u := get_viewport().get_visible_rect().size
	var ruang := Rect2(Vector2(aman.x + 14.0, aman.y + 12.0), u - Vector2(aman.x + aman.z + 28.0, aman.y + aman.w + 24.0))
	var banding := kotak_dunia.size.x / kotak_dunia.size.y
	var lebar := minf(ruang.size.x, (ruang.size.y - 44.0 - TEPI_PETA) * banding + TEPI_PETA + LEBAR_SISI + 66.0)
	if ruang.size.x - lebar < TEPI_ATUR * 2.0:
		ruang.position.y += TEPI_ATUR
		ruang.size.y -= TEPI_ATUR
	kotak.position = Vector2(ruang.position.x + (ruang.size.x - lebar) * 0.5, ruang.position.y)
	kotak.size = Vector2(lebar, ruang.size.y)
	kanvas.queue_redraw()

func _kunci_latihan(j: String) -> String:
	return "peta.%s.%s" % [data["id"], j]

func _susun_latihan() -> void:
	(kotak.find_child("Judul", true, false) as Label).text = data["judul"]
	salah = 0
	saran.text = ""
	jenis = ""
	if tujuan == Vector2.INF:
		info.text = "Kamu di petak %s, menghadap %s." % [petak(pos), nama_arah(hadap)]
		tanya.text = ""
		kisi.visible = false
		return
	var total := panjang(rute)
	var menit := maxf(total / float(data["laju"]) / 60.0, 0.1)
	var waktu := "kurang dari 1 menit" if menit < 1.0 else "sekitar %d menit" % roundi(menit)
	info.text = "Kamu di petak %s, menghadap %s.\nTujuan: %s. " % [petak(pos), nama_arah(hadap), nama_tujuan]
	info.text += "Ikuti garis biru sejauh %s, %s %s." % [bulat(total), waktu, data["cara"]] if _garis_tampak() else "Cari sendiri jalan ke pin merah."
	for j: String in LATIHAN:
		if petualangan == null or petualangan.sisa_xp(Petualangan.XP_BENDA, _kunci_latihan(j)) > 0:
			jenis = j
			break
	if jenis == "":
		tanya.text = "Latihan baca peta selesai. Hebat!"
		kisi.visible = false
		return
	tanya.text = "Latihan %d dari 3: " % (LATIHAN.find(jenis) + 1) + TANYA[jenis] % nama_tujuan
	kisi.visible = true
	var pilihan := _pilihan()
	kunci = pilihan[0]
	pilihan.shuffle()
	for i in tombol.size():
		tombol[i].text = pilihan[i]
		tombol[i].disabled = false
		tombol[i].theme_type_variation = "TombolJawab"

func _pilihan() -> Array:
	var d := tujuan - pos
	match jenis:
		"arah":
			var i := _delapan(d)
			return [ARAH[i], ARAH[(i + 4) % 8], ARAH[(i + 2) % 8], ARAH[(i + 6) % 8]]
		"petak":
			var hasil: Array = [petak(tujuan)]
			for g: Vector2 in [Vector2(1, 0), Vector2(0, 1), Vector2(-1, 0), Vector2(0, -1), Vector2(2, 1), Vector2(-2, -1), Vector2(1, 2), Vector2(-1, -2)]:
				var c := petak(tujuan + g * langkah_petak)
				if hasil.size() < 4 and not hasil.has(c):
					hasil.append(c)
			return hasil
		_:
			var satu := langkah_petak * 0.5 if langkah_petak < 100.0 else langkah_petak
			var dasar := maxf(roundf(d.length() / satu), 1.0) * satu
			var beda := maxf(langkah_petak, roundf(dasar * 0.6 / satu) * satu)
			return [_tentang(dasar), _tentang(dasar + beda), _tentang(dasar + beda * 2.0), _tentang(dasar + beda * 3.0)]

func _tentang(m: float) -> String:
	return bulat(m) if m >= 1000.0 else "%d m" % int(m)

func _jawab(i: int) -> void:
	if tombol[i].text != kunci:
		salah += 1
		tombol[i].theme_type_variation = "TombolSalah"
		tombol[i].disabled = true
		saran.add_theme_color_override("font_color", Tema.TINTA_JUDUL)
		var bantu: String = BANTU[jenis]
		saran.text = "Belum tepat, coba lagi. " + (bantu % bulat(langkah_petak) if bantu.contains("%s") else bantu)
		_bunyi("salah")
		return
	for b in tombol:
		b.disabled = true
	tombol[i].theme_type_variation = "TombolBenar"
	var dapat := petualangan.tambah_xp(Petualangan.XP_BENDA, _kunci_latihan(jenis)) if petualangan != null else 0
	saran.add_theme_color_override("font_color", Tema.TINTA_HIJAU)
	saran.text = "Tepat! %s: %s.%s" % [nama_tujuan, kunci, " +%d %s" % [dapat, Istilah.PENGALAMAN] if dapat > 0 else ""]
	if petualangan != null:
		layar.xp(petualangan.xp)
	_bunyi("benar")
	_berikutnya()

func _berikutnya() -> void:
	await get_tree().create_timer(1.8, true).timeout
	if terbuka():
		_susun_latihan()

func _bunyi(nama: String) -> void:
	if layar.suara != null:
		layar.suara.bunyi(nama, -4.0)

func _gambar_penuh() -> void:
	if data.is_empty():
		return
	var u := kanvas.size
	var layar_kini := maxf(kanvas.get_viewport().get_screen_transform().get_scale().x, 0.1)
	var tebal := maxf(1.0, 1.1 / layar_kini)
	var besar := clampf(0.7 / layar_kini, 1.0, 1.25)
	var huruf := roundi(15.0 * minf(besar, 1.15))
	var huruf_nama := roundi(14.0 * besar)
	var tepi := TEPI_PETA
	kanvas.draw_rect(Rect2(Vector2.ZERO, u), Color("e8dfc4"))
	var sk := minf((u.x - tepi) / kotak_dunia.size.x, (u.y - tepi) / kotak_dunia.size.y)
	var ruang := Rect2(Vector2(tepi, tepi), u - Vector2(tepi, tepi))
	var asal := ruang.position + (ruang.size - kotak_dunia.size * sk) * 0.5
	peta_kotak = Rect2(asal, kotak_dunia.size * sk)
	kanvas.draw_set_transform(asal)
	var ubah := Transform2D(Vector2(sk, 0), Vector2(0, sk), -kotak_dunia.position * sk)
	_gambar_dunia(kanvas, ubah, peta_kotak.size, true)
	kanvas.draw_set_transform(Vector2.ZERO)
	for k: Rect2 in [Rect2(0, 0, u.x, asal.y), Rect2(0, 0, asal.x, u.y), Rect2(peta_kotak.end.x, 0, u.x, u.y), Rect2(0, peta_kotak.end.y, u.x, u.y)]:
		kanvas.draw_rect(k, Color("e8dfc4"))
	var f := Huruf.tebal()
	var n := Vector2i((kotak_dunia.size / langkah_petak).round())
	var g := langkah_petak * sk
	var garis := Color(0.06, 0.11, 0.24, 0.28)
	for i in n.x + 1:
		kanvas.draw_line(asal + Vector2(i * g, 0), asal + Vector2(i * g, peta_kotak.size.y), garis, tebal)
		if i < n.x:
			kanvas.draw_string(f, asal + Vector2((i + 0.5) * g - 5.0, -6.0), String.chr(65 + i), HORIZONTAL_ALIGNMENT_LEFT, -1, huruf, Tema.TINTA)
	for i in n.y + 1:
		kanvas.draw_line(asal + Vector2(0, i * g), asal + Vector2(peta_kotak.size.x, i * g), garis, tebal)
		if i < n.y:
			kanvas.draw_string(f, asal + Vector2(-16.0, (i + 0.5) * g + 5.0), str(i + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, huruf, Tema.TINTA)
	kanvas.draw_rect(peta_kotak, Tema.TINTA, false, 2.0)
	for t: Array in data["tempat"]:
		var nama: String = t[0]
		var l := f.get_string_size(nama, HORIZONTAL_ALIGNMENT_LEFT, -1, huruf_nama).x
		var q := asal + ubah * (t[1] as Vector2) + Vector2(-l * 0.5, 22.0 * besar if int(t[3]) > 0 else -12.0)
		q.x = clampf(q.x, peta_kotak.position.x + 4.0, peta_kotak.end.x - l - 4.0)
		kanvas.draw_string_outline(f, q, nama, HORIZONTAL_ALIGNMENT_LEFT, -1, huruf_nama, 5, Color(1, 1, 1, 0.95))
		kanvas.draw_string(f, q, nama, HORIZONTAL_ALIGNMENT_LEFT, -1, huruf_nama, Tema.TINTA)
	_mawar(Vector2(peta_kotak.end.x - 42.0, peta_kotak.position.y + 42.0))
	_gambar_skala(kanvas, sk, Vector2(peta_kotak.position.x + 10.0, peta_kotak.end.y - 10.0), peta_kotak.size.x * 0.3)

func _mawar(c: Vector2) -> void:
	var f := Huruf.tebal()
	kanvas.draw_circle(c, 37.0, Color(1, 0.99, 0.96, 0.93), true, -1.0, true)
	kanvas.draw_arc(c, 37.0, 0, TAU, 48, Tema.TINTA, 1.5, true)
	for i in 8:
		var a := float(i) * TAU / 8.0
		var arah := Vector2(sin(a), -cos(a))
		var t := Vector2(-arah.y, arah.x)
		var r := 17.0 if i % 2 == 0 else 11.0
		kanvas.draw_colored_polygon(PackedVector2Array([c + arah * r, c + t * 3.2, c - t * 3.2]), Color("b91c1c") if i == 0 else Tema.TINTA)
		var teks: String = SINGKAT[i]
		var s := 12 if i % 2 == 0 else 9
		var l := f.get_string_size(teks, HORIZONTAL_ALIGNMENT_LEFT, -1, s).x
		kanvas.draw_string(f, c + arah * 27.5 + Vector2(-l * 0.5, s * 0.36), teks, HORIZONTAL_ALIGNMENT_LEFT, -1, s, Color("b91c1c") if i == 0 else Tema.TINTA)
