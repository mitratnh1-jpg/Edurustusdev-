class_name HudSungai
extends CanvasLayer

var kanvas: Control
var peringkat := 1
var jumlah := 4
var tahap := 1
var jumlah_tahap := 3
var sisa_jarak := 0.0
var lambung := 100.0
var turbo := 0.0
var turbo_maks := 3.0
var hitung := ""
var waktu_hitung := 0.0
var daftar: Array = []
var batas_tahap: Array = []
var kilat := 0.0
var judul_solo := ""
var lambung_tampil := 100.0
var ketuk := 0.0

func _ready() -> void:
	layer = 8
	kanvas = Control.new()
	kanvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	kanvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kanvas.draw.connect(_gambar)
	add_child(kanvas)

func tampil_hitung(teks: String) -> void:
	hitung = teks
	waktu_hitung = 0.9

func kena() -> void:
	kilat = 0.45

func _process(dt: float) -> void:
	var hidup := waktu_hitung > 0.0 or kilat > 0.0
	waktu_hitung = maxf(waktu_hitung - dt, 0.0)
	kilat = maxf(kilat - dt, 0.0)
	lambung_tampil = move_toward(lambung_tampil, lambung, dt * 60.0)
	ketuk += dt
	if hidup or ketuk > 0.05:
		ketuk = 0.0
		kanvas.queue_redraw()

func _skala() -> float:
	return Tema.skala(kanvas.get_viewport())

func _teks(p: Vector2, teks: String, ukuran: int, warna: Color, rata := HORIZONTAL_ALIGNMENT_LEFT, lebar := -1.0) -> void:
	var f := Huruf.tebal()
	kanvas.draw_string_outline(f, p, teks, rata, lebar, ukuran, maxi(4, ukuran / 6), Color(0, 0.02, 0.1, 0.7))
	kanvas.draw_string(f, p, teks, rata, lebar, ukuran, warna)

func _muat(teks: String, ukuran: int, lebar: float) -> int:
	var w := Huruf.tebal().get_string_size(teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran).x
	return ukuran if w <= lebar else maxi(int(float(ukuran) * lebar / w), 12)

func _garis_lomba(p: Vector2, panjang: float, s: float) -> void:
	kanvas.draw_line(p, p + Vector2(panjang, 0), Color(1, 1, 1, 0.35), 5.0 * s, true)
	for b: float in batas_tahap + [1.0]:
		var x := p.x + panjang * b
		kanvas.draw_line(Vector2(x, p.y - 8.0 * s), Vector2(x, p.y + 8.0 * s), Tema.EMAS if b >= 1.0 else Color(1, 1, 1, 0.7), 2.0 * s)
	for d: Dictionary in daftar:
		if bool(d.get("pemain", false)):
			continue
		var q := p + Vector2(panjang * float(d.get("bagian", 0.0)), 0)
		kanvas.draw_circle(q, 5.5 * s, Color(0, 0.02, 0.1, 0.8))
		kanvas.draw_circle(q, 4.0 * s, d.get("warna", Color.WHITE))
	for d: Dictionary in daftar:
		if bool(d.get("pemain", false)):
			var q := p + Vector2(panjang * float(d.get("bagian", 0.0)), 0)
			kanvas.draw_circle(q, 9.0 * s, Color(0, 0.02, 0.1, 0.9))
			kanvas.draw_circle(q, 7.0 * s, Tema.EMAS)

func _gambar() -> void:
	var u := kanvas.get_viewport_rect().size
	var s := _skala()
	if kilat > 0.0:
		kanvas.draw_rect(Rect2(Vector2.ZERO, u), Color(0.85, 0.1, 0.05, kilat * 0.35))
	var kanan := u.x - 16.0 * s - Tema.aman().z
	var atas := TouchControls.BATAS_LENCANA + Tema.aman().y
	var lebar := 250.0 * s
	var kiri := kanan - lebar
	var lega := 16.0 * s
	if judul_solo != "":
		Tema.kotak_kaca(kanvas, Rect2(kiri, atas, lebar, 78.0 * s), int(22.0 * s))
		_teks(Vector2(kiri + lega, atas + 34.0 * s), judul_solo, _muat(judul_solo, int(25.0 * s), lebar - lega * 2.0), Tema.EMAS)
		_teks(Vector2(kiri + lega, atas + 62.0 * s), "%d m lagi" % int(sisa_jarak), int(21.0 * s), Color.WHITE)
	else:
		var tinggi := 116.0 * s + 28.0 * s * daftar.size()
		Tema.kotak_kaca(kanvas, Rect2(kiri, atas, lebar, tinggi), int(22.0 * s))
		_teks(Vector2(kiri + lega, atas + 54.0 * s), "%d/%d" % [peringkat, jumlah], int(44.0 * s), Tema.EMAS)
		_teks(Vector2(kiri + 100.0 * s, atas + 33.0 * s), "%s %d/%d" % [Istilah.TAHAP, tahap, jumlah_tahap], int(19.0 * s), Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT, lebar - 100.0 * s - lega)
		_teks(Vector2(kiri + 100.0 * s, atas + 57.0 * s), "%d m" % int(sisa_jarak), int(19.0 * s), Color("bfdbfe"), HORIZONTAL_ALIGNMENT_RIGHT, lebar - 100.0 * s - lega)
		var y := atas + 92.0 * s
		for d in daftar:
			var warna := Color("fde68a") if bool(d.get("pemain", false)) else Color(1, 1, 1, 0.92)
			_teks(Vector2(kiri + lega, y), "%d. %s" % [int(d["urut"]), String(d["nama"])], int(18.0 * s), warna)
			y += 28.0 * s
		_garis_lomba(Vector2(kiri + lega, y - 4.0 * s), lebar - lega * 2.0, s)
	var lb := 240.0 * s
	var tb := 20.0 * s
	var bx := (u.x - lb) / 2.0
	var by := u.y - 40.0 * s - Tema.aman().w
	var penuh := clampf(lambung_tampil / Perahu.LAMBUNG_PENUH, 0.0, 1.0)
	_teks(Vector2(bx, by - 8.0 * s), Istilah.PERAHU, int(17.0 * s), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER, lb)
	Tema.bilah(kanvas, Rect2(bx, by, lb, tb), penuh, Color("ef4444").lerp(Color("22c55e"), penuh))
	if turbo > 0.0:
		var ty := by - 52.0 * s
		_teks(Vector2(bx, ty - 8.0 * s), Istilah.TENAGA, int(17.0 * s), Color("7dd3fc"), HORIZONTAL_ALIGNMENT_CENTER, lb)
		Tema.bilah(kanvas, Rect2(bx, ty, lb, tb), turbo / turbo_maks, Color("38bdf8"))
	if waktu_hitung > 0.0 and hitung != "":
		var ukuran := int(lerpf(120.0, 96.0, 1.0 - waktu_hitung / 0.9) * s)
		var warna := Color("fde047") if hitung != Istilah.MULAI_SERU else Color("4ade80")
		warna.a = clampf(waktu_hitung / 0.3, 0.0, 1.0)
		_teks(Vector2(0, maxf(u.y * 0.53, 310.0)), hitung, ukuran, warna, HORIZONTAL_ALIGNMENT_CENTER, u.x)
