extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var lampu_merah := false
var lampu_hijau := false
var turbo_pad := false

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
	if frame == 3:
		Petualangan.muat().catat_adegan("kendali.kart")
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
		cek(main.kamera.intro_berjalan(), "intro kamera berjalan")
		cek(main.hud.lapis_intro.visible and main.hud.judul_intro.text.to_lower().contains(Istilah.nama_bab("balap").to_lower()), "kartu judul dan pita sinema tampil")
		cek(main.race.tahap == RaceManager.Tahap.MENUNGGU, "hitung mundur menunggu intro")
		cek(main.lajur != null and main.lajur.pad.size() == 5, "5 lajur turbo dibangun")
	if frame == 60:
		cek(main.kart.terkunci, "kart terkunci selama intro")
		var awal: Vector3 = main.kamera.global_position
		var maju_kart := Vector3(-sin(main.kart.heading), 0, -cos(main.kart.heading))
		cek((awal - main.kart.global_position).dot(maju_kart) > 4.0, "intro kamera dimulai dari depan kart")
		main.kamera.yaw = main.kart.heading
		main.kamera._pasang_intro(1.0)
		var ujung: Vector3 = main.kamera.global_position
		cek(ujung.distance_to(main.kamera._posisi_ideal()) < 0.05, "akhir intro tepat di posisi kamera kejar (tanpa lompatan)")
		main.kamera._pasang_intro(0.0)
		var e := InputEventKey.new()
		e.keycode = KEY_SPACE
		e.pressed = true
		Input.parse_input_event(e)
	if frame == 64:
		cek(not main.kamera.intro_berjalan(), "intro bisa dilewati dengan tombol")
		cek(main.race.tahap == RaceManager.Tahap.HITUNG_MUNDUR, "hitung mundur mulai setelah intro")
	if main.race != null and main.race.tahap == RaceManager.Tahap.HITUNG_MUNDUR:
		var w: Array = main.hud.warna_lampu()
		if (w[0] as Color).is_equal_approx(RaceHud.MERAH_LAMPU):
			lampu_merah = true
	if tahap == 0 and main.race != null and main.race.tahap == RaceManager.Tahap.BERJALAN:
		var w2: Array = main.hud.warna_lampu()
		lampu_hijau = (w2[3] as Color).is_equal_approx(RaceHud.HIJAU_LAMPU)
		cek(lampu_merah, "lampu start menyala merah saat hitung mundur")
		cek(lampu_hijau, "semua lampu hijau saat mulai")
		var k: KartController = main.kart
		var tr: Transform3D = main.lajur.pad[0]
		k.tempatkan(Transform3D(Basis(), tr.origin + tr.basis.z * 6.0 + Vector3.UP * 1.0), atan2(tr.basis.z.x, tr.basis.z.z))
		k.kecepatan = 14.0
		k.waktu_boost = 0.0
		main.lajur.dilewati.connect(func(kk: KartController) -> void:
			if kk == main.kart:
				turbo_pad = true)
		tahap = 1
		frame = 1000
	if tahap == 1 and turbo_pad:
		cek(main.kart.waktu_boost > 0.0, "lajur turbo memberi boost")
		cek(main.hud.label_turbo.text == Istilah.TENAGA_SERU, "tulisan TURBO muncul")
		cek(int(main.suara.jumlah_bunyi.get("lajur_turbo", 0)) >= 1, "bunyi lajur turbo diputar")
		tahap = 2
	if tahap == 2:
		main.kart.waktu_boost = 1.0
		tahap = 3
		frame = 2000
	if tahap == 3 and frame > 2040:
		cek(main.kamera.tarik_turbo > 0.5 and main.kamera.fov > 80.0, "kamera menarik mundur dan FOV melebar saat turbo")
		cek(main.suara.api_turbo.volume_db > -20.0, "raungan api turbo terdengar")
		var rig: KartRig = main.kart.visual
		cek(rig.api_knalpot.size() == 2 and rig.api_knalpot[0].visible, "api keluar dari dua knalpot")
		cek((rig.api_knalpot[0] as Node3D).position.z < -1.2, "api terpasang di ujung knalpot belakang")
		tahap = 4
	if tahap == 4 or (tahap == 1 and frame > 1400) or frame > 3000 and tahap < 4 or (tahap == 0 and frame > 900):
		cek(tahap == 4, "alur intro, lampu, lajur turbo selesai")
		print("SELESAI gagal=%d" % gagal)
		quit()
	return false
