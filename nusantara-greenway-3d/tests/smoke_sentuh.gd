extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func sentuh(indeks: int, p: Vector2, tekan: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = indeks
	e.position = p
	e.pressed = tekan
	main.sentuh._input(e)

func geser(indeks: int, p: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = indeks
	e.position = p
	main.sentuh._input(e)

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		return false
	if main.sentuh == null:
		return false
	var t: TouchControls = main.sentuh
	var k: DriveInput = main.kart.kontrol
	var u := root.get_visible_rect().size
	if frame == 10:
		sentuh(0, Vector2(200, 400), true)
		cek(t.stik_jari == 0, "sentuhan kiri memulai stik")
		geser(0, Vector2(200 + 20, 400))
		cek(k.touch_steer > 0.0 and k.touch_steer < 0.35, "geser sedikit menghasilkan belok sedikit")
		geser(0, Vector2(200 + t.jari_radius_stik(), 400))
		cek(is_equal_approx(k.touch_steer, 1.0), "geser penuh menghasilkan belok penuh")
		geser(0, Vector2(200 - t.jari_radius_stik() * 0.7, 400))
		cek(k.touch_steer < 0.0, "geser ke kiri membelok ke kiri")
		sentuh(1, t.posisi_tombol("drift"), true)
		cek(k.touch_drift and t.stik_jari == 0, "drift dan stik bisa bersamaan (multi-touch)")
		sentuh(0, Vector2(200, 400), false)
		cek(k.touch_steer == 0.0 and t.stik_jari == -1, "lepas stik mengembalikan kemudi ke lurus")
		sentuh(1, t.posisi_tombol("drift"), false)
		cek(not k.touch_drift, "lepas tombol drift")
		k.mode = DriveInput.Mode.MANUAL
		sentuh(2, t.posisi_tombol("gas"), true)
		cek(k.touch_throttle == 1.0, "tombol gas aktif")
		sentuh(2, t.posisi_tombol("gas"), false)
		cek(k.touch_throttle == 0.0, "lepas gas")
		sentuh(3, t.posisi_tombol("rem"), true)
		cek(k.touch_brake == 1.0, "tombol rem aktif")
		sentuh(3, t.posisi_tombol("rem"), false)
		k.mode = DriveInput.Mode.AUTO_GAS
		sentuh(4, Vector2(u.x - 20, 20), true)
		cek(t.stik_jari == -1 and t.jari_gas == -1, "bilah atas tidak memicu kontrol")
		sentuh(4, Vector2(u.x - 20, 20), false)
		for nama in ["gas", "rem", "drift"]:
			var p: Vector2 = t.posisi_tombol(nama)
			cek(p.x > 0 and p.y > 0 and p.x < u.x and p.y < u.y, "tombol %s berada di dalam layar %dx%d" % [nama, u.x, u.y])
		k.touch_steer = 1.0
		main.kart.kemudi_halus = 0.0
	if frame == 330:
		var kart: KartController = main.kart
		cek(kart.kemudi_halus > 0.9 and kart.kecepatan > 5.0, "kart berbelok kanan dari input sentuh")
		k.touch_steer = 0.0
		print("SELESAI gagal=%d" % gagal)
		return true
	return false
