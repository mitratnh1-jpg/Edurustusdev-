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
var kilat := 0.0
var judul_solo := ""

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
	waktu_hitung = maxf(waktu_hitung - dt, 0.0)
	kilat = maxf(kilat - dt, 0.0)
	kanvas.queue_redraw()

func _skala() -> float:
	var u := kanvas.get_viewport_rect().size
	return clampf(minf(u.x / 1280.0, u.y / 720.0), 0.6, 1.6)

func _teks(p: Vector2, teks: String, ukuran: int, warna: Color, rata := HORIZONTAL_ALIGNMENT_LEFT, lebar := -1.0) -> void:
	var f := ThemeDB.fallback_font
	kanvas.draw_string_outline(f, p, teks, rata, lebar, ukuran, maxi(4, ukuran / 6), Color(0, 0, 0, 0.8))
	kanvas.draw_string(f, p, teks, rata, lebar, ukuran, warna)

func _gambar() -> void:
	var u := kanvas.get_viewport_rect().size
	var s := _skala()
	if kilat > 0.0:
		kanvas.draw_rect(Rect2(Vector2.ZERO, u), Color(0.85, 0.1, 0.05, kilat * 0.35))
	var kanan := u.x - 24.0 * s
	if judul_solo != "":
		_teks(Vector2(kanan - 420.0 * s, 64.0 * s), judul_solo, int(30.0 * s), Color("fde047"), HORIZONTAL_ALIGNMENT_RIGHT, 420.0 * s)
		_teks(Vector2(kanan - 320.0 * s, 98.0 * s), "%d m lagi" % int(sisa_jarak), int(24.0 * s), Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT, 320.0 * s)
	else:
		_teks(Vector2(kanan - 200.0 * s, 70.0 * s), "%d/%d" % [peringkat, jumlah], int(56.0 * s), Color("fde047"), HORIZONTAL_ALIGNMENT_RIGHT, 200.0 * s)
		_teks(Vector2(kanan - 320.0 * s, 104.0 * s), "Etape %d/%d  ·  %d m" % [tahap, jumlah_tahap, int(sisa_jarak)], int(22.0 * s), Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT, 320.0 * s)
	var y := 140.0 * s
	for d in daftar:
		var warna := Color("fde68a") if bool(d.get("pemain", false)) else Color(1, 1, 1, 0.9)
		_teks(Vector2(kanan - 260.0 * s, y), "%d. %s" % [int(d["urut"]), String(d["nama"])], int(19.0 * s), warna, HORIZONTAL_ALIGNMENT_RIGHT, 260.0 * s)
		y += 24.0 * s
	var bx := 24.0 * s
	var by := u.y - 250.0 * s
	var lb := 220.0 * s
	var tb := 16.0 * s
	_teks(Vector2(bx, by - 8.0 * s), "Lambung perahu", int(18.0 * s), Color.WHITE)
	kanvas.draw_rect(Rect2(bx, by, lb, tb), Color(0, 0, 0, 0.55))
	var f := clampf(lambung / Perahu.LAMBUNG_PENUH, 0.0, 1.0)
	var w := Color("22c55e").lerp(Color("ef4444"), 1.0 - f)
	kanvas.draw_rect(Rect2(bx, by, lb * f, tb), w)
	kanvas.draw_rect(Rect2(bx, by, lb, tb), Color(1, 1, 1, 0.7), false, 2.0)
	if turbo > 0.0:
		var ty := by + 44.0 * s
		_teks(Vector2(bx, ty - 8.0 * s), "TURBO", int(18.0 * s), Color("38bdf8"))
		kanvas.draw_rect(Rect2(bx, ty, lb, tb), Color(0, 0, 0, 0.55))
		kanvas.draw_rect(Rect2(bx, ty, lb * clampf(turbo / turbo_maks, 0.0, 1.0), tb), Color("38bdf8"))
	if waktu_hitung > 0.0 and hitung != "":
		var ukuran := int(lerpf(120.0, 96.0, 1.0 - waktu_hitung / 0.9) * s)
		var warna := Color("fde047") if hitung != "MULAI!" else Color("4ade80")
		warna.a = clampf(waktu_hitung / 0.3, 0.0, 1.0)
		_teks(Vector2(0, u.y * 0.42), hitung, ukuran, warna, HORIZONTAL_ALIGNMENT_CENTER, u.x)
