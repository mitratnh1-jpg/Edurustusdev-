extends Node3D

var trek: TrackBuilder
var kart: KartController
var kamera: KartCamera
var hud: RaceHud
var sentuh: TouchControls

func _ready() -> void:
	DriveInput.daftarkan_aksi()
	_siapkan_lingkungan()
	trek = TrackBuilder.new()
	add_child(trek)
	trek.bangun()
	kart = KartController.new()
	kart.stats = KartStats.dari_berkas("res://data/kart_stats/balanced.json")
	add_child(kart)
	var t := trek.teruskan(0)
	var arah := atan2(-t.x, -t.z)
	var awal := Transform3D(Basis(), trek.titik[0] + Vector3.UP * 1.2 + trek.teruskan(0) * -6.0)
	kart.tempatkan(awal, arah)
	kamera = KartCamera.new()
	add_child(kamera)
	kamera.current = true
	kamera.far = 600.0
	kamera.ikuti(kart)
	hud = RaceHud.new()
	add_child(hud)
	sentuh = TouchControls.new()
	add_child(sentuh)
	sentuh.pasang(kart.kontrol)

func _siapkan_lingkungan() -> void:
	var langit := ProceduralSkyMaterial.new()
	langit.sky_top_color = Color("38bdf8")
	langit.sky_horizon_color = Color("e0f2fe")
	langit.ground_horizon_color = Color("e0f2fe")
	langit.ground_bottom_color = Color("86efac")
	var sky := Sky.new()
	sky.sky_material = langit
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.9
	env.fog_enabled = true
	env.fog_light_color = Color("e0f2fe")
	env.fog_density = 0.0016
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var matahari := DirectionalLight3D.new()
	matahari.rotation_degrees = Vector3(-52, -35, 0)
	matahari.light_energy = 1.1
	matahari.shadow_enabled = false
	add_child(matahari)

func _process(_dt: float) -> void:
	if hud and kart:
		hud.perbarui(kart)
