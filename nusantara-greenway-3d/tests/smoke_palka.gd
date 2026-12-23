extends SceneTree

const LAPIS_KAPAL := 1 << 5

var main: Node3D
var frame := 0
var gagal := 0
var rute: Array[Vector3] = []
var titik := 0
var lama := 0.0
var bingkai := 0
var luar := 0
var bocor := 0
var laut := 0
var terdekat := INF
var jumlah_jarak := 0.0
var turun := false
var naik := false
var keluar := ""
var foto := 0
var macet := 0
var laju_puncak := 0.0
var kamera_lalu := Vector3.INF

func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size() > 0:
		keluar = a[0]
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "sungai", "xp": 120, "koin": 0, "artefak": [], "karakter": "rutu"}))
	f.close()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _susun_rute() -> void:
	var x := KapalPinisi.PALKA_X - 0.6
	var z0 := KapalPinisi.PALKA_Z0 + 0.8
	var z1 := KapalPinisi.PALKA_Z1 - 2.0
	var kaki := KapalPinisi.LUBANG_Z0 - 1.1
	var d := KapalPinisi.DEK_Y
	var p := KapalPinisi.PALKA_Y
	var tepi := KapalPinisi.LUBANG_X + 0.55
	rute = [Vector3(0, d, 1.6), Vector3(0, p, kaki), Vector3(tepi, p, kaki), Vector3(tepi, p, z1), Vector3(x, p, z1), Vector3(tepi, p, z1), Vector3(tepi, p, kaki), Vector3(tepi, p, -4.6), Vector3(0.3, p, -6.4), Vector3(0.3, p, -7.4), Vector3(-1.6, p, -8.4), Vector3(0, p, -10.3), Vector3(-tepi, p, z0), Vector3(-tepi, p, kaki), Vector3(-tepi, p, z1), Vector3(-tepi, p, kaki), Vector3(0, p, kaki), Vector3(0, d, 2.4)]

func _lewat_lubang(dari: Vector3, arah: Vector3) -> bool:
	if arah.y <= 0.001:
		return false
	var q := dari + arah * ((KapalPinisi.DEK_Y - dari.y) / arah.y)
	return absf(q.x) < KapalPinisi.LUBANG_X + 0.05 and q.z > KapalPinisi.LUBANG_Z0 - 0.05 and q.z < KapalPinisi.LUBANG_Z1 + 0.05

func _periksa(v: Pelayaran, k: KarakterJalan) -> void:
	var kam: KameraJalan = main.kamera_jalan
	var tampil := v.kapal.visual.global_transform.affine_inverse() * kam.global_transform
	var tubuh := v.kapal.lokal(k.global_position)
	bingkai += 1
	jumlah_jarak += tampil.origin.distance_to(tubuh + Vector3.UP * 1.55)
	terdekat = minf(terdekat, tampil.origin.distance_to(tubuh + Vector3.UP * 1.55))
	if kamera_lalu.is_finite():
		laju_puncak = maxf(laju_puncak, kamera_lalu.distance_to(tampil.origin))
	kamera_lalu = tampil.origin
	var dalam := absf(tampil.origin.x) < KapalPinisi.PALKA_X and tampil.origin.z > KapalPinisi.PALKA_Z0 and tampil.origin.z < KapalPinisi.PALKA_Z1 and (tampil.origin.y < KapalPinisi.DEK_Y or (tubuh.y > KapalPinisi.DEK_Y - 2.4 and tampil.origin.y < KapalPinisi.DEK_Y + 0.75 and absf(tampil.origin.x) < KapalPinisi.LUBANG_X)) and tampil.origin.y > KapalPinisi.PALKA_Y
	if not dalam:
		luar += 1
	var ruang := main.get_world_3d().direct_space_state as PhysicsDirectSpaceState3D
	var kena_laut := false
	var tembus := false
	for ix in 7:
		for iy in 5:
			var t := tan(deg_to_rad(kam.fov * 0.5))
			var arah := (tampil.basis * Vector3((float(ix) / 3.0 - 1.0) * t * 1.78, (float(iy) / 2.0 - 1.0) * t, -1.0)).normalized()
			var q := PhysicsRayQueryParameters3D.create(v.kapal.kini * tampil.origin, v.kapal.kini * (tampil.origin + arah * 60.0), LAPIS_KAPAL)
			q.hit_back_faces = true
			q.hit_from_inside = true
			if ruang.intersect_ray(q).is_empty() and not (dalam and _lewat_lubang(tampil.origin, arah)):
				tembus = true
				if arah.y < 0.0:
					kena_laut = true
	if OS.get_cmdline_user_args().size() > 1 and bingkai % 25 == 0:
		print("INFO t%d badan %s jarak %.2f pitch %.2f atap %s" % [titik, tubuh, kam.jarak_kini, kam.pitch_kini, kam.kini_ruang.get("atap", INF) - kam.fokus.y])
	bocor += int(tembus and tubuh.y < KapalPinisi.DEK_Y - 2.4)
	laut += int(kena_laut)
	if (tembus or not dalam) and OS.get_cmdline_user_args().size() > 1:
		print("INFO bocor titik %d badan %s kamera %s" % [titik, tubuh, tampil.origin])

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.lanjutkan_petualangan()
	var v: Pelayaran = main.pelayaran
	if v == null or v.tahap == "mati" or frame < 240:
		return false
	var k: KarakterJalan = main.karakter
	if rute.is_empty():
		_susun_rute()
		k.tempatkan(v.kapal.titik(Vector3(0, KapalPinisi.DEK_Y + 0.1, 3.4)), v.kapal.yaw() + PI)
		main.kamera_jalan.yaw = v.kapal.yaw()
		return false
	var l := v.kapal.lokal(k.global_position)
	var tuju := rute[titik]
	var ke := Vector2(tuju.x - l.x, tuju.z - l.z)
	lama += dt
	if l.y < KapalPinisi.DEK_Y - 1.75:
		turun = true
		_periksa(v, k)
	else:
		kamera_lalu = Vector3.INF
	if keluar != "" and frame % 40 == 0:
		root.get_viewport().get_texture().get_image().save_png("%s/layar_%d_t%d.png" % [keluar, foto, titik])
		foto += 1
	if ke.length() < 0.35 or lama > 9.0:
		macet += int(lama > 9.0)
		if lama > 9.0:
			print("INFO macet menuju %s di %s" % [tuju, l])
		main.layar.stik_arah = Vector2.ZERO
		if lama < 9.0 and titik > 1 and henti < 0.7:
			henti += dt
			lama -= dt
			return false
		henti = 0.0
		lama = 0.0
		titik += 1
		if titik >= rute.size():
			naik = l.y > KapalPinisi.DEK_Y - 0.4
			return _akhiri()
		return false
	var dunia := (v.kapal.kini.basis * Vector3(ke.x, 0, ke.y)).normalized()
	var yaw: float = k.yaw_kamera
	var kanan := Vector3(cos(yaw), 0, -sin(yaw))
	var depan := Vector3(-sin(yaw), 0, -cos(yaw))
	main.layar.stik_arah = Vector2(dunia.dot(kanan), -dunia.dot(depan))
	return false

var henti := 0.0

func _akhiri() -> bool:
	cek(turun and naik and macet == 0, "murid turun ke palka, berkeliling ke tiap sudut, lalu naik lagi (macet %d)" % macet)
	cek(luar == 0, "kamera tidak pernah keluar dari ruang palka (%d dari %d bingkai)" % [luar, bingkai])
	cek(bocor == 0, "tidak ada celah ke luar kapal selain lewat lubang tangga (%d bingkai)" % bocor)
	cek(laut == 0, "laut tidak pernah terlihat dari dalam palka (%d bingkai)" % laut)
	cek(jumlah_jarak / maxf(bingkai, 1.0) > 2.6, "kamera cukup jauh dari pemain (rata-rata %.1f m, terdekat %.1f m)" % [jumlah_jarak / maxf(bingkai, 1.0), terdekat])
	print("INFO perpindahan kamera terbesar dalam satu bingkai %.2f m" % laju_puncak)
	print("SELESAI gagal=%d" % gagal)
	DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
	quit(1 if gagal > 0 else 0)
	return true
