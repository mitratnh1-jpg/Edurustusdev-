extends SceneTree

var frame := 0
var rigs: Array[KartRig] = []
var kamera: Camera3D

func _initialize() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("9ad4f5")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(1, 1, 1)
	env.ambient_light_energy = 0.7
	var we := WorldEnvironment.new()
	we.environment = env
	root.add_child(we)
	var matahari := DirectionalLight3D.new()
	matahari.rotation_degrees = Vector3(-52, -35, 0)
	root.add_child(matahari)
	var lantai := MeshInstance3D.new()
	var kuad := PlaneMesh.new()
	kuad.size = Vector2(60, 60)
	lantai.mesh = kuad
	root.add_child(lantai)
	var ids := ["rutu", "rutu", "rutu", "rutu"]
	for i in 4:
		var r := KartRig.new(ids[i])
		root.add_child(r)
		r.global_position = Vector3(-6.0 + i * 4.0, 0, 0)
		rigs.append(r)
	kamera = Camera3D.new()
	root.add_child(kamera)
	kamera.current = true

func _process(_dt: float) -> bool:
	frame += 1
	for r in rigs:
		r.perbarui(0.016, 0.0, false, 0.0, 0.0, Vector3.UP, PI * 0.25 if frame < 100 else PI)
	if frame < 100:
		kamera.global_position = Vector3(0, 4.0, -9.0)
		kamera.look_at(Vector3(0, 0.8, 0))
		kamera.global_position = Vector3(0, 4.5, 11.0)
		kamera.look_at(Vector3(0, 0.8, 0))
	if frame == 60:
		root.get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/584849897831/scratchpad/rig_a.png")
	if frame == 160:
		kamera.global_position = Vector3(0, 3.5, -10.0)
		kamera.look_at(Vector3(0, 0.8, 0))
		root.get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/584849897831/scratchpad/rig_b.png")
	if frame == 200:
		rigs[0].kejut()
		kamera.global_position = Vector3(-6.0, 2.2, -4.2)
		kamera.look_at(Vector3(-6.0, 1.4, 0))
	if frame == 230:
		root.get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/584849897831/scratchpad/rig_c.png")
		kamera.global_position = Vector3(-2.0, 2.2, 4.2)
		kamera.look_at(Vector3(-2.0, 1.4, 0))
	if frame == 250:
		root.get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/584849897831/scratchpad/rig_d.png")
		quit()
	return false
