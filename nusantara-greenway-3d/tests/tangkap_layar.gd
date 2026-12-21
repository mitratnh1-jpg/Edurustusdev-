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
	if main.race == null:
		return false
	var kart: KartController = main.kart
	var trek: TrackBuilder = main.trek
	var idx: int = main.race.pemain().idx
	var target := trek.titik[(idx + 12) % trek.jumlah]
	var maju := Vector3(-sin(kart.heading), 0, -cos(kart.heading))
	var selisih := clampf((target - kart.global_position).normalized().dot(maju.cross(Vector3.UP)) * 2.5, -1.0, 1.0)
	Input.action_release("kemudi_kiri")
	Input.action_release("kemudi_kanan")
	if selisih > 0.0:
		Input.action_press("kemudi_kanan", selisih)
	else:
		Input.action_press("kemudi_kiri", -selisih)
	if frame == 560:
		var t: TouchControls = main.sentuh
		var e := InputEventScreenTouch.new()
		e.index = 0
		e.position = Vector2(190, 330)
		e.pressed = true
		t._input(e)
		var d := InputEventScreenDrag.new()
		d.index = 0
		d.position = Vector2(190 + 40, 330)
		t._input(d)
		var e2 := InputEventScreenTouch.new()
		e2.index = 1
		e2.position = t.posisi_tombol("drift")
		e2.pressed = true
		t._input(e2)
	if frame == 700:
		var cam: Camera3D = main.kamera
		cam.top_level = true
	if frame == 1500:
		main.race.pemain().putaran = 3
		main.race.pemain().selesai = true
		main.race.pemain().waktu_selesai = main.race.waktu
		main.race.urutan_selesai.append(main.race.pemain())
	if frame == 1530:
		var img2 := root.get_viewport().get_texture().get_image()
		img2.save_png("/tmp/claude-0/s/584849897831/scratchpad/gh.png")
	if frame == 620:
		var img := root.get_viewport().get_texture().get_image()
		img.save_png("/tmp/claude-0/s/584849897831/scratchpad/gt%d.png" % int(root.get_visible_rect().size.y))
	return frame >= 1532
