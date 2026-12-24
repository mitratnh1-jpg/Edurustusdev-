class_name Jeda
extends Control

const LEBAR_KARTU := 340.0

static var aktif := false

var kartu: PanelContainer
var tombol: Button
var skala_awal := 1.0
var beku_awal := false

func _init() -> void:
	name = "Jeda"
	visible = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP

func _ready() -> void:
	var gelap := ColorRect.new()
	gelap.color = Color(0.02, 0.05, 0.13, 0.62)
	gelap.set_anchors_preset(Control.PRESET_FULL_RECT)
	gelap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(gelap)
	var tengah := CenterContainer.new()
	tengah.set_anchors_preset(Control.PRESET_FULL_RECT)
	tengah.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(tengah)
	kartu = PanelContainer.new()
	kartu.custom_minimum_size.x = LEBAR_KARTU
	tengah.add_child(kartu)
	var kolom := VBoxContainer.new()
	kolom.add_theme_constant_override("separation", 16)
	kartu.add_child(kolom)
	var judul := Tema.judul_kuno(Istilah.DIJEDA, 32)
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kolom.add_child(judul)
	tombol = Button.new()
	tombol.text = Istilah.LANJUTKAN
	tombol.theme_type_variation = "TombolUtama"
	tombol.custom_minimum_size.y = 64
	tombol.add_theme_font_size_override("font_size", 24)
	tombol.pressed.connect(lanjutkan)
	kolom.add_child(tombol)
	PengawasInput.daftar(self, func() -> Control: return tombol, lanjutkan)

func _exit_tree() -> void:
	lanjutkan()

func mulai() -> void:
	if aktif:
		return
	aktif = true
	visible = true
	Ucapan.hentikan()
	skala_awal = Engine.time_scale
	beku_awal = get_tree().paused
	Engine.time_scale = 0.0
	get_tree().paused = true

func lanjutkan() -> void:
	if not visible:
		return
	aktif = false
	visible = false
	Engine.time_scale = skala_awal
	var pohon := Engine.get_main_loop() as SceneTree
	pohon.paused = beku_awal
