extends SceneTree

const EKSPRESI := ["santai", "fokus", "semangat", "gembira", "terkejut", "tegang", "kecewa"]
const KELUAR := "/tmp/claude-0/s/584849897831/scratchpad/ekspresi_%s.png"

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
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	var we := WorldEnvironment.new()
	we.environment = env
	root.add_child(we)
	var matahari := DirectionalLight3D.new()
	matahari.rotation_degrees = Vector3(-40, 20, 0)
	root.add_child(matahari)
	var ids := ["rutu", "kira", "arka", "dina"]
	for i in 4:
		var r := KartRig.new(ids[i])
		root.add_child(r)
		r.global_position = Vector3(-4.5 + i * 3.0, 0, 0)
		rigs.append(r)
	kamera = Camera3D.new()
	root.add_child(kamera)
	kamera.current = true
	kamera.fov = 22.0
	kamera.global_position = Vector3(0, 2.0, 12.0)
	kamera.look_at(Vector3(0, 1.45, 0))

func _process(_dt: float) -> bool:
	frame += 1
	var tahap := frame / 40
	if tahap < EKSPRESI.size():
		for r in rigs:
			if frame % 40 == 1:
				r.tunjukkan(EKSPRESI[tahap], 2.0)
			r.perbarui(0.016, 0.0, false, 0.0, 0.0, Vector3.UP, PI)
		if frame % 40 == 35:
			root.get_viewport().get_texture().get_image().save_png(KELUAR % EKSPRESI[tahap])
	else:
		quit()
	return false
