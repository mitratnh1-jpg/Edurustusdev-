class_name StikSentuh
extends Control

var alas: Control
var kenop: Control
var jari := 0.0
var jari_kenop := 0.0
var aktif := false

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	alas = _lapis(func() -> void: Tema.alas_stik(alas, Vector2.ZERO, jari, aktif))
	kenop = _lapis(func() -> void: Tema.kenop_stik(kenop, Vector2.ZERO, jari_kenop, aktif))

func _lapis(gambar: Callable) -> Control:
	var c := Control.new()
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(gambar)
	add_child(c)
	return c

func atur(pusat: Vector2, r: float, geser: Vector2, r_kenop: float, ya: bool) -> void:
	alas.position = pusat
	kenop.position = pusat + geser
	if r == jari and r_kenop == jari_kenop and ya == aktif:
		return
	jari = r
	jari_kenop = r_kenop
	aktif = ya
	alas.queue_redraw()
	kenop.queue_redraw()
