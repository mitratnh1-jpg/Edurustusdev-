extends Node3D

const SHEET_RIVAL := {"rutu": ["kira", "arka", "dina"], "kira": ["rutu", "arka", "dina"], "arka": ["rutu", "kira", "dina"]}
const NAMA := {"rutu": "RUTU", "kira": "KIRA", "arka": "ARKA", "dina": "DINA"}
const FAKTOR_RIVAL := [1.0, 0.95, 0.9]
const JALUR_RIVAL := [-3.5, 3.5, 0.0]

var trek: TrackBuilder
var kart: KartController
var kamera: KartCamera
var hud: RaceHud
var sentuh: TouchControls
var race: RaceManager
var suara: AudioManager
var menu: MenuKarakter
var karts: Array[KartController] = []
var dunia_siap := false

func _ready() -> void:
	DriveInput.daftarkan_aksi()
	_siapkan_lingkungan()
	trek = TrackBuilder.new()
	add_child(trek)
	trek.bangun()
	var lingkungan := EnvironmentBuilder.new()
	add_child(lingkungan)
	lingkungan.bangun(trek)
	dunia_siap = true
	_tampil_menu()

func _tampil_menu() -> void:
	menu = MenuKarakter.new()
	add_child(menu)
	menu.dipilih.connect(mulai_balapan)

func _bersihkan_balapan() -> void:
	for n in [kamera, hud, sentuh, race, suara]:
		if n != null:
			n.queue_free()
	for k in karts:
		k.queue_free()
	karts.clear()
	kamera = null
	hud = null
	sentuh = null
	race = null
	suara = null

func _buat_kart(sheet: String, nama: String, indeks: int, sisi: float) -> KartController:
	var k := KartController.new()
	k.sheet = sheet
	k.nama = nama
	k.stats = KartStats.dari_berkas("res://data/kart_stats/%s.json" % sheet)
	add_child(k)
	var maju := trek.teruskan(indeks)
	var posisi := trek.titik[indeks] + trek.kanan(indeks) * sisi + Vector3.UP * 1.2
	k.tempatkan(Transform3D(Basis(), posisi), atan2(-maju.x, -maju.z))
	karts.append(k)
	return k

func mulai_balapan(id: String) -> void:
	if menu != null:
		menu.queue_free()
		menu = null
	_bersihkan_balapan()
	race = RaceManager.new()
	add_child(race)
	race.siapkan(trek, 3)
	kart = _buat_kart(id, "Kamu", 14, -3.5)
	race.tambah(kart, "Kamu (%s)" % NAMA[id], id, 14)
	var rival: Array = SHEET_RIVAL[id]
	for i in rival.size():
		var indeks := 10 - i * 4
		var rk := _buat_kart(rival[i], NAMA[rival[i]], indeks, JALUR_RIVAL[i])
		rk.ai = RivalController.new(trek, FAKTOR_RIVAL[i], JALUR_RIVAL[i] * 0.6)
		rk.ai.idx = indeks
		race.tambah(rk, NAMA[rival[i]], rival[i], indeks)
	kamera = KartCamera.new()
	add_child(kamera)
	kamera.current = true
	kamera.far = 600.0
	kamera.ikuti(kart)
	hud = RaceHud.new()
	add_child(hud)
	hud.ikat(kart, race, trek)
	hud.ulangi.connect(func() -> void: mulai_balapan(id))
	hud.ke_menu.connect(func() -> void:
		_bersihkan_balapan()
		_tampil_menu())
	sentuh = TouchControls.new()
	add_child(sentuh)
	sentuh.pasang(kart.kontrol)
	race.pemain_selesai.connect(func() -> void: kart.ai = RivalController.new(trek, 0.8, 0.0))
	suara = AudioManager.new()
	add_child(suara)
	suara.ikat(kart, race)
	race.mulai_hitung_mundur(3.0)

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
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.93, 0.95, 1.0)
	env.ambient_light_energy = 0.75
	env.fog_enabled = true
	env.fog_light_color = Color("e0f2fe")
	env.fog_density = 0.0007
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var matahari := DirectionalLight3D.new()
	matahari.rotation_degrees = Vector3(-52, -35, 0)
	matahari.light_energy = 1.1
	matahari.shadow_enabled = false
	add_child(matahari)
