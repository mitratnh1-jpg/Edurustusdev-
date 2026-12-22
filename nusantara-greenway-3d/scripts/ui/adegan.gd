class_name Adegan
extends CanvasLayer

signal maju
signal lewat

const LEBAR := 200.0
const TINGGI := 58.0
const TEPI := 18.0

var kode := ""
var catatan: Petualangan
var kamera: KameraJalan
var dilewati := false
var sisa := 0.0
var gerak: Tween
var tombol: Button

static func mulai(induk: Node, id: String, p: Petualangan, k: KameraJalan = null) -> Adegan:
	var a := Adegan.new()
	a.kode = id
	a.catatan = p
	a.kamera = k
	induk.add_child(a)
	if p != null and p.pernah(id):
		a.tampilkan_tombol()
	return a

func _init() -> void:
	layer = 15

func tampilkan_tombol() -> void:
	if tombol != null:
		return
	tombol = Button.new()
	tombol.focus_mode = Control.FOCUS_NONE
	tombol.theme_type_variation = "TombolEmas"
	tombol.custom_minimum_size = Vector2(LEBAR, TINGGI)
	tombol.add_theme_font_size_override("font_size", 21)
	tombol.pressed.connect(lewati)
	Tema.hidupkan(tombol)
	add_child(tombol)
	_tulis()
	get_viewport().size_changed.connect(_tata)
	if is_instance_valid(PengawasInput.aktif):
		PengawasInput.aktif.alat_ganti.connect(_tulis)

func _tulis() -> void:
	var t := PengawasInput.petunjuk("lewati")
	tombol.text = Istilah.LEWATI if t == "" else "%s (%s)" % [Istilah.LEWATI, t]
	tombol.reset_size()
	_tata()

func _tata() -> void:
	var u := get_viewport().get_visible_rect().size
	tombol.position = Vector2((u.x - tombol.size.x) * 0.5, u.y - tombol.size.y - TEPI - Tema.aman().w)

func tunggu(detik: float) -> void:
	if dilewati or not is_inside_tree():
		return
	sisa = detik
	await maju

func tuntas(tw: Tween) -> void:
	if dilewati:
		tw.custom_step(100.0)
		return
	gerak = tw
	await tw.finished
	gerak = null

func lewati() -> void:
	if dilewati:
		return
	dilewati = true
	if tombol != null:
		tombol.visible = false
	if kamera != null:
		kamera.tuntaskan()
	lewat.emit()
	if gerak != null and gerak.is_valid():
		gerak.custom_step(100.0)
	if sisa > 0.0:
		sisa = 0.0
		maju.emit()

func selesai() -> void:
	if catatan != null:
		catatan.catat_adegan(kode)
	queue_free()

func batal() -> void:
	queue_free()

func _process(dt: float) -> void:
	if sisa > 0.0:
		sisa -= dt
		if sisa <= 0.0:
			sisa = 0.0
			maju.emit()

func _input(event: InputEvent) -> void:
	if tombol == null or dilewati or PengawasInput.sibuk():
		return
	if event.is_action_pressed("lewati"):
		get_viewport().set_input_as_handled()
		lewati()
