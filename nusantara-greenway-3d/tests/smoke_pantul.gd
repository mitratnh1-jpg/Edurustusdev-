extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var maks_lateral := 0.0
var jumlah_tabrak := 0
var kecepatan_setelah := 0.0
var arah_pantul_ok := false

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _physics_process(_dt: float) -> bool:
	frame += 1
	Input.action_press("gas")
	if frame == 5:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
	if frame == 6:
		main.kart.tabrak.connect(func(_k: float) -> void: jumlah_tabrak += 1)
	if frame == 260:
		var i: int = main.trek.indeks_terdekat(main.kart.global_position, 0, 80)
		var arah: Vector3 = main.trek.teruskan(i)
		var dasar := atan2(-arah.x, -arah.z)
		main.kart.heading = dasar - 0.7
		main.kart.rotation.y = main.kart.heading
		main.kart.kecepatan = 20.0
	if frame > 260 and frame < 700:
		var i2: int = main.trek.indeks_terdekat(main.kart.global_position, 0, 80)
		var pusat: Vector3 = main.trek.titik[i2]
		var kn: Vector3 = main.trek.kanan(i2)
		var lat := absf((main.kart.global_position - pusat).dot(kn))
		maks_lateral = maxf(maks_lateral, lat)
	if frame == 700:
		cek(jumlah_tabrak >= 1, "tabrakan dinding terdeteksi (%d)" % jumlah_tabrak)
		cek(maks_lateral < 7.4, "kart tidak masuk ke dalam dinding (lateral maks %.2f)" % maks_lateral)
		cek(main.kart.kecepatan > 5.0, "kart masih melaju setelah memantul (%.1f)" % main.kart.kecepatan)
		cek(main.kart.global_position.y > -1.0, "kart tidak jatuh")
		print("SELESAI gagal=%d" % gagal)
		quit()
	return false
