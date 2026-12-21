class_name RaceHud
extends CanvasLayer

var label_kecepatan: Label
var label_info: Label

func _ready() -> void:
	label_kecepatan = Label.new()
	label_kecepatan.position = Vector2(24, 20)
	label_kecepatan.add_theme_font_size_override("font_size", 42)
	label_kecepatan.add_theme_color_override("font_outline_color", Color.BLACK)
	label_kecepatan.add_theme_constant_override("outline_size", 8)
	add_child(label_kecepatan)
	label_info = Label.new()
	label_info.position = Vector2(24, 84)
	label_info.add_theme_font_size_override("font_size", 20)
	label_info.add_theme_color_override("font_outline_color", Color.BLACK)
	label_info.add_theme_constant_override("outline_size", 6)
	add_child(label_info)

func perbarui(kart: KartController) -> void:
	label_kecepatan.text = "%d km/j" % int(absf(kart.kecepatan) * 4.0)
	var status := "Mode: %s  |  1 Manual  2 Auto Gas  3 Cruise  |  Panah/WASD kemudi, Spasi drift, R reset" % kart.kontrol.nama_mode()
	if kart.drift_aktif:
		status += "  |  DRIFT %.1f" % kart.muatan_drift
	if kart.waktu_boost > 0.0:
		status += "  |  BOOST"
	label_info.text = status
