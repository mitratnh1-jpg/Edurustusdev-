extends SceneTree

var main: Node3D
var frame := 0
var jarak_maks := 0.0
var kecepatan_maks := 0.0
var indeks_terjauh := 0
var jatuh := false
var putaran_selesai := 0
var indeks_terakhir := 0
var drift_terpicu := false
var boost_terpicu := false

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame < 5:
		return false
	var kart: KartController = main.kart
	var trek: TrackBuilder = main.trek
	var idx := trek.indeks_terdekat(kart.global_position, indeks_terakhir, 40)
	if idx < indeks_terakhir - trek.jumlah / 2:
		putaran_selesai += 1
	indeks_terakhir = idx
	var target := trek.titik[(idx + 12) % trek.jumlah]
	var ke_target := target - kart.global_position
	var maju := Vector3(-sin(kart.heading), 0, -cos(kart.heading))
	var kanan_kart := maju.cross(Vector3.UP)
	var selisih := clampf(ke_target.normalized().dot(kanan_kart) * 2.5, -1.0, 1.0)
	Input.action_release("kemudi_kiri")
	Input.action_release("kemudi_kanan")
	if selisih > 0.0:
		Input.action_press("kemudi_kanan", selisih)
	else:
		Input.action_press("kemudi_kiri", -selisih)
	if false:
		var lat := (kart.global_position - trek.titik[idx]).dot(trek.kanan(idx))
		print("t=%d v=%.1f idx=%d lat=%.1f y=%.1f slide=%d" % [frame / 60, kart.kecepatan, idx, lat, kart.global_position.y, kart.get_slide_collision_count()])
	if int(frame / 240) % 3 == 1:
		Input.action_press("drift")
	else:
		Input.action_release("drift")
	drift_terpicu = drift_terpicu or kart.drift_aktif
	boost_terpicu = boost_terpicu or kart.waktu_boost > 0.0
	kecepatan_maks = maxf(kecepatan_maks, kart.kecepatan)
	var total := putaran_selesai * trek.jumlah + idx
	indeks_terjauh = maxi(indeks_terjauh, total)
	if kart.global_position.y < trek.batas_bawah - 3.0:
		jatuh = true
	if frame >= 5400:
		var panjang := float(trek.jumlah) * 2.0
		print("HASIL frame=%d kecepatan_maks=%.1f putaran=%.2f jatuh=%s drift=%s boost=%s jumlah_titik=%d panjang=%.0f m" % [frame, kecepatan_maks, float(indeks_terjauh) / float(trek.jumlah), str(jatuh), str(drift_terpicu), str(boost_terpicu), trek.jumlah, panjang])
		return true
	return false
