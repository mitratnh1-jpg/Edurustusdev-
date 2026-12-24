extends SceneTree

var BABAK := Array(OS.get_environment("BABAK").split(",")) if OS.get_environment("BABAK") != "" else ["balap", "candi", "dermaga", "ulang_sungai", "sungai", "laut", "pulau", "ulang_gua", "gua", "perut", "jantung", "kampung"]
const TUMBUH_NODE := 1.03
const TUMBUH_MEMORI := 1.05

var main: Node3D
var gagal := 0
var frame := 0
var total := 0
var i := -1
var putaran := 0
var lama := int(OS.get_environment("LAMA")) if OS.get_environment("LAMA") != "" else 420
var banyak := int(OS.get_environment("PUTARAN")) if OS.get_environment("PUTARAN") != "" else 4
var acak := RandomNumberGenerator.new()
var catatan: Array = []
var jatuh := 0
var rusak := 0
var puncak_gambar := 0.0
var lama_ganti := {}
var layar_kedua := false

func _initialize() -> void:
	acak.seed = int(OS.get_environment("BENIH")) if OS.get_environment("BENIH") != "" else 5
	Petualangan.new().simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _physics_process(_dt: float) -> bool:
	frame += 1
	total += 1
	if i < 0:
		if frame == 40:
			_berikut()
		return false
	_main_acak()
	if frame >= lama:
		_periksa()
		if not _berikut():
			_akhiri()
			return true
	return false

func _berikut() -> bool:
	i += 1
	if i >= BABAK.size():
		i = 0
		putaran += 1
		_ke_menu()
		_catat()
		if putaran >= banyak:
			return false
	frame = 0
	if OS.has_environment("RINCI"):
		print("INFO bingkai %d mulai %s" % [total, BABAK[i]])
	var mulai := Time.get_ticks_usec()
	main.intro_aktif = BABAK[i] == "balap"
	main.kuis_aktif = true
	main.mulai_balapan(["rutu", "kira", "laras"][putaran % 3])
	if BABAK[i] != "balap":
		main.mulai_petualangan(BABAK[i])
	var ms := float(Time.get_ticks_usec() - mulai) / 1000.0
	lama_ganti[BABAK[i]] = maxf(float(lama_ganti.get(BABAK[i], 0.0)), ms)
	return true

func _ke_menu() -> void:
	main._bersihkan_balapan()
	main._tampil_menu()
	main.menu.queue_free()
	main.menu = null

func _main_acak() -> void:
	if frame % 45 == 0:
		if main.layar != null:
			main.layar.stik_arah = Vector2.RIGHT.rotated(acak.randf() * TAU)
			if acak.randf() < 0.3:
				main.layar.aksi_ditekan.emit()
		if main.kart != null and BABAK[i] == "balap":
			Input.action_press("gas")
	if frame == lama / 2:
		root.propagate_notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
		root.propagate_notification(Node.NOTIFICATION_APPLICATION_PAUSED)
	if frame == lama / 2 + 20:
		root.propagate_notification(Node.NOTIFICATION_APPLICATION_RESUMED)
		root.propagate_notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN)
	if main.karakter != null and main.karakter.global_position.y < main.karakter.lantai_y - 5.0:
		jatuh += 1
	for n: Node3D in [main.karakter, main.kart, root.get_camera_3d()]:
		if n != null and is_instance_valid(n) and not n.global_transform.is_finite():
			rusak += 1

func _periksa() -> void:
	Input.action_release("gas")
	if root.get_camera_3d() == null:
		rusak += 1
		print("INFO tidak ada kamera di ", BABAK[i])

func _catat() -> void:
	var d := [Performance.get_monitor(Performance.OBJECT_COUNT), Performance.get_monitor(Performance.OBJECT_NODE_COUNT), Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT), Performance.get_monitor(Performance.OBJECT_RESOURCE_COUNT), OS.get_static_memory_usage() / 1048576.0]
	catatan.append(d)
	print("INFO putaran %d menit %.1f: objek %d node %d yatim %d sumber %d memori %.1f MB" % ([putaran, total / 3600.0] + d))

func _akhiri() -> void:
	print("INFO lama perpindahan babak (ms) ", lama_ganti)
	var a: Array = catatan[mini(1, catatan.size() - 1)]
	var b: Array = catatan[-1]
	cek(b[1] <= a[1] * TUMBUH_NODE + 5, "jumlah node tidak bertambah terus (%d lalu %d)" % [a[1], b[1]])
	cek(b[2] <= a[2] + 5, "tidak ada node yatim yang menumpuk (%d lalu %d)" % [a[2], b[2]])
	cek(b[0] <= a[0] * TUMBUH_MEMORI + 50, "jumlah objek tidak bertambah terus (%d lalu %d)" % [a[0], b[0]])
	cek(b[4] <= a[4] * TUMBUH_MEMORI, "memori tidak bertambah terus (%.1f lalu %.1f MB)" % [a[4], b[4]])
	cek(jatuh == 0, "murid tidak jatuh menembus dunia (%d)" % jatuh)
	cek(rusak == 0, "posisi dan kamera selalu sah (%d)" % rusak)
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
