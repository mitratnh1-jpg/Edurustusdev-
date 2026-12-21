extends SceneTree

var main: Node3D
var frame := 0

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		return false
	if main.kamera == null:
		return false
	main.kamera.set_physics_process(false)
	var arah := [0.0, 1.57, 4.71]
	var sudut: float = 4.7
	var pusat := Vector3(0, 0, 0)
	var idx := frame % 3
	if frame == 10:
		_foto(Vector3(cos(4.7) * 160.0, 14.0, sin(4.7) * 160.0), Vector3(cos(4.7) * 300.0, 22.0, sin(4.7) * 300.0), "a")
	if frame == 14:
		var i := int(main.trek.jumlah * 0.33)
		var p: Vector3 = main.trek.titik[i] + main.trek.kanan(i) * 12.0 + Vector3.UP * 5.0
		_foto(p - main.trek.teruskan(i) * 40.0 + Vector3.UP * 8.0, p + main.trek.kanan(i) * 35.0, "b")
	return frame >= 18

func _foto(dari: Vector3, ke: Vector3, nama: String) -> void:
	main.kamera.global_position = dari
	main.kamera.look_at(ke, Vector3.UP)
	main.kamera.fov = 70.0
	await root.get_tree().process_frame
	await root.get_tree().process_frame
	root.get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/584849897831/scratchpad/env_%s.png" % nama)
