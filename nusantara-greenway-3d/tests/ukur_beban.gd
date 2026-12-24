extends SceneTree

var BABAK := Array(OS.get_environment("BABAK").split(",")) if OS.get_environment("BABAK") != "" else ["balap", "candi", "dermaga", "sungai", "laut", "pulau", "gua", "perut", "jantung", "kampung"]
var TENANG := int(OS.get_environment("TENANG")) if OS.get_environment("TENANG") != "" else 200
var UKUR := int(OS.get_environment("UKUR")) if OS.get_environment("UKUR") != "" else 300
var tekan := int(OS.get_environment("TEKAN"))
var regu: Array[KarakterJalan] = []

var main: Node3D
var i := -1
var f := 0
var lalu := 0
var waktu: PackedFloat32Array = []
var gambar := 0.0
var segitiga := 0.0
var badan := 0.0
var ganti := 0.0
var mulai_muat := 0
var acak := RandomNumberGenerator.new()

func _initialize() -> void:
	mulai_muat = Time.get_ticks_msec()
	acak.seed = 3
	KualitasAdaptif.paksa_sentuh = true
	Petualangan.new().simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _process(_dt: float) -> bool:
	var kini := Time.get_ticks_usec()
	var ms := (kini - lalu) / 1000.0
	lalu = kini
	f += 1
	if i < 0:
		if f == 3:
			print("MUAT menu %d ms" % (Time.get_ticks_msec() - mulai_muat))
			KualitasAdaptif.atur_mode(int(OS.get_environment("MODE")) if OS.get_environment("MODE") != "" else 1, root)
		return _lanjut() if f == 40 else false
	if f % 40 == 0 and main.layar != null:
		main.layar.stik_arah = Vector2.RIGHT.rotated(acak.randf() * TAU)
	if f == TENANG * 3 / 4 and tekan > 0:
		_kerahkan()
	if f % 30 == 0:
		for k in regu:
			k.arah_masuk = Vector2.RIGHT.rotated(acak.randf() * TAU)
	if f <= TENANG:
		return false
	waktu.append(ms)
	gambar = maxf(gambar, Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
	segitiga = maxf(segitiga, Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
	badan = maxf(badan, Performance.get_monitor(Performance.PHYSICS_3D_ACTIVE_OBJECTS))
	if f < TENANG + UKUR:
		return false
	var urut := waktu.duplicate()
	urut.sort()
	var jumlah := 0.0
	for w in urut:
		jumlah += w
	print("BEBAN %-8s rata %.2f p95 %.2f p99 %.2f maks %.1f ms | gambar %d segitiga %dk | badan aktif %d node %d | tekstur %.1f MB video %.1f MB memori %.1f MB | ganti %.0f ms" % [BABAK[i], jumlah / urut.size(), urut[int(urut.size() * 0.95)], urut[int(urut.size() * 0.99)], urut[-1], gambar, segitiga / 1000.0, badan, Performance.get_monitor(Performance.OBJECT_NODE_COUNT), Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED) / 1048576.0, Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1048576.0, OS.get_static_memory_usage() / 1048576.0, ganti])
	return _lanjut()

func _kerahkan() -> void:
	var mata := root.get_camera_3d().global_transform
	var depan := Vector3(-mata.basis.z.x, 0, -mata.basis.z.z).normalized()
	var ruang := main.get_world_3d().direct_space_state
	for n in tekan:
		var p := mata.origin + depan * (4.0 + 1.6 * (n / 6)) + depan.cross(Vector3.UP) * (n % 6 - 2.5) * 1.3
		var kena := ruang.intersect_ray(PhysicsRayQueryParameters3D.create(p + Vector3.UP, p + Vector3.DOWN * 12.0, 33))
		var k := KarakterJalan.new(["laras", "bayu", "tari", "arka", "dina", "kira"][n % 6])
		main.add_child(k)
		k.tempatkan(kena["position"] if not kena.is_empty() else p, acak.randf() * TAU)
		regu.append(k)
	if BABAK[i] == "sungai" and main.pelayaran.layar != null:
		main.pelayaran._mulai_badai()

func _lanjut() -> bool:
	for k in regu:
		k.queue_free()
	regu.clear()
	i += 1
	f = 0
	waktu.clear()
	gambar = 0.0
	segitiga = 0.0
	badan = 0.0
	if i >= BABAK.size():
		return true
	var t := Time.get_ticks_usec()
	main.intro_aktif = false
	main.mulai_balapan("rutu")
	if BABAK[i] != "balap":
		main.mulai_petualangan(BABAK[i])
	ganti = (Time.get_ticks_usec() - t) / 1000.0
	return false
