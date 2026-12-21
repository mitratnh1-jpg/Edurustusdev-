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
var tabrakan: KartTabrakan
var kuis: KuisBalap
var kuis_aktif := true
var efek: EfekBenturan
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
	tabrakan = KartTabrakan.new()
	add_child(tabrakan)
	tabrakan.gesekan_kart.connect(func(_a: KartController, _b: KartController, titik: Vector3) -> void: efek.gesek(titik))
	efek = EfekBenturan.new()
	add_child(efek)
	dunia_siap = true
	_tampil_menu()

func _saat_posisi_berubah(p: RaceManager.Pembalap, lama: int, baru: int) -> void:
	if baru < lama:
		p.kart.reaksi("tertawa")
	elif p.kart == kart:
		p.kart.reaksi("tegang")

func _saat_benturan(kekuatan: float, titik: Vector3, normal: Vector3, lawan: Node, k: KartController) -> void:
	if lawan == null or k.get_instance_id() < lawan.get_instance_id():
		efek.ledak(titik, normal, kekuatan)
	if k == kart and kamera != null:
		kamera.guncang(clampf(kekuatan / 16.0, 0.12, 0.75))

func _tampil_menu() -> void:
	menu = MenuKarakter.new()
	add_child(menu)
	menu.dipilih.connect(mulai_balapan)

func _bersihkan_balapan() -> void:
	get_tree().paused = false
	for n in [kamera, hud, sentuh, race, suara, kuis]:
		if n != null:
			n.queue_free()
	for k in karts:
		k.queue_free()
	karts.clear()
	if tabrakan != null:
		tabrakan.kosongkan()
	kamera = null
	hud = null
	sentuh = null
	race = null
	suara = null
	kuis = null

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
	tabrakan.daftarkan(k)
	k.benturan.connect(_saat_benturan.bind(k))
	return k

func mulai_balapan(id: String) -> void:
	if menu != null:
		kuis_aktif = menu.kuis_aktif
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
		rk.ai.lawan = karts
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
	if kuis_aktif:
		kuis = KuisBalap.new()
		add_child(kuis)
		kuis.siapkan(trek, race, kart, BankSoal.muat())
		hud.kuis = kuis
	suara = AudioManager.new()
	add_child(suara)
	suara.ikat(kart, race, karts, tabrakan)
	kamera.doppler_tracking = Camera3D.DOPPLER_TRACKING_PHYSICS_STEP
	race.posisi_berubah.connect(_saat_posisi_berubah)
	race.pemain_selesai.connect(func() -> void: kart.reaksi("senang" if race.pemain().posisi <= 2 else "sedih"))
	race.mulai_hitung_mundur(3.0)

func _siapkan_lingkungan() -> void:
	var sky := Sky.new()
	sky.sky_material = BahanAlam.langit()
	sky.radiance_size = Sky.RADIANCE_SIZE_64
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.7, 0.77, 0.88)
	env.ambient_light_energy = 0.62
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.08
	env.tonemap_white = 6.0
	env.fog_enabled = true
	env.fog_light_color = Color(0.62, 0.74, 0.86)
	env.fog_density = 0.00042
	env.fog_sky_affect = 0.0
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.12
	env.adjustment_contrast = 1.05
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var matahari := DirectionalLight3D.new()
	matahari.rotation_degrees = Vector3(-42, -38, 0)
	matahari.light_color = Color(1.0, 0.95, 0.86)
	matahari.light_energy = 1.35
	matahari.shadow_enabled = true
	matahari.shadow_blur = 1.5
	matahari.shadow_bias = 0.06
	matahari.shadow_normal_bias = 1.2
	matahari.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	matahari.directional_shadow_max_distance = 80.0
	matahari.directional_shadow_split_1 = 0.25
	matahari.add_to_group(TouchControls.GRUP_MATAHARI)
	add_child(matahari)
