extends SceneTree

var main: Node3D
var frame := 0
var jatuh := false
var drift_terpicu := false
var boost_terpicu := false
var kecepatan_maks := 0.0
var angka_mundur: Array[int] = []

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
		main.race.hitung_mundur.connect(func(a: int) -> void: angka_mundur.append(a))
		return false
	if main.race == null:
		return false
	var kart: KartController = main.kart
	var trek: TrackBuilder = main.trek
	var race: RaceManager = main.race
	var idx := race.pemain().idx
	var target := trek.titik[(idx + 12) % trek.jumlah]
	var maju := Vector3(-sin(kart.heading), 0, -cos(kart.heading))
	var selisih := clampf((target - kart.global_position).normalized().dot(maju.cross(Vector3.UP)) * 2.5, -1.0, 1.0)
	Input.action_press("gas")
	Input.action_release("kemudi_kiri")
	Input.action_release("kemudi_kanan")
	if selisih > 0.0:
		Input.action_press("kemudi_kanan", selisih)
	else:
		Input.action_press("kemudi_kiri", -selisih)
	if race.tahap == RaceManager.Tahap.BERJALAN:
		if int(race.waktu / 4.0) % 5 == 1:
			Input.action_press("drift")
		else:
			Input.action_release("drift")
	drift_terpicu = drift_terpicu or kart.drift_aktif
	boost_terpicu = boost_terpicu or kart.waktu_boost > 0.0
	kecepatan_maks = maxf(kecepatan_maks, kart.kecepatan)
	for k in main.karts:
		if k.global_position.y < trek.batas_bawah - 3.0:
			jatuh = true
	if race.tahap == RaceManager.Tahap.SELESAI or race.waktu > 400.0 or frame > 60 * 520:
		print("HASIL tahap=%d waktu=%.1f hitung_mundur=%s kecepatan_maks=%.1f jatuh=%s drift=%s boost=%s" % [race.tahap, race.waktu, str(angka_mundur), kecepatan_maks, str(jatuh), str(drift_terpicu), str(boost_terpicu)])
		for p in race.urutan():
			print("  %d. %s lap=%d selesai=%s waktu=%.1f terbaik=%.1f" % [p.posisi, p.nama, p.putaran, str(p.selesai), p.waktu_selesai, p.terbaik])
			print("     putaran=%s" % str(p.daftar_putaran))
		return true
	return false
