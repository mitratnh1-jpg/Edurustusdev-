extends SceneTree

var main: Node3D
var frame := 0

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func _physics_process(_dt: float) -> bool:
	frame += 1
	var kart: KartController = main.kart
	var trek: TrackBuilder = main.trek
	var idx := trek.indeks_terdekat(kart.global_position, 0, -1)
	var target := trek.titik[(idx + 12) % trek.jumlah]
	var maju := Vector3(-sin(kart.heading), 0, -cos(kart.heading))
	var selisih := clampf((target - kart.global_position).normalized().dot(maju.cross(Vector3.UP)) * 2.5, -1.0, 1.0)
	Input.action_release("kemudi_kiri")
	Input.action_release("kemudi_kanan")
	if selisih > 0.0:
		Input.action_press("kemudi_kanan", selisih)
	else:
		Input.action_press("kemudi_kiri", -selisih)
	if frame in [300, 700, 900]:
		var img := root.get_viewport().get_texture().get_image()
		img.save_png("/tmp/claude-0/s/584849897831/scratchpad/gd%d.png" % frame)
	return frame >= 910
