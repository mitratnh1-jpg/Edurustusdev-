extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var awal := Vector3.ZERO
var arah_awal := Vector3.ZERO
var belok := 0.0
var jauh_layar := 0.0
var dekat := INF

func _initialize() -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _lanjut(ke: int) -> void:
	tahap = ke
	waktu = 0.0
	dekat = INF
	jauh_layar = 0.0

func _taruh(v: Pelayaran, l: Vector3, kamera_ke: float) -> void:
	main.karakter.tempatkan(v.kapal.titik(l + Vector3.UP * 0.1), v.kapal.yaw() + kamera_ke)
	main.kamera_jalan.yaw = v.kapal.yaw() + kamera_ke + PI
	main.kamera_jalan.tunda_ikut = 0.0

func _pantau_kamera() -> void:
	var k: KarakterJalan = main.karakter
	var kam: Camera3D = main.kamera_jalan
	var tubuh := k.visual.global_position + Vector3.UP
	dekat = minf(dekat, kam.global_position.distance_to(tubuh))
	var layar_ukuran := root.get_visible_rect().size
	var p := kam.unproject_position(tubuh) - layar_ukuran * 0.5
	jauh_layar = maxf(jauh_layar, 9.0 if kam.is_position_behind(tubuh) else maxf(absf(p.x) / layar_ukuran.x, absf(p.y) / layar_ukuran.y))

func _physics_process(dt: float) -> bool:
	frame += 1
	waktu += dt
	if frame == 5:
		main.rintangan_aktif = false
		main.mulai_balapan("biru")
	if frame == 30:
		main.mulai_petualangan()
	if frame > 60 * 120:
		cek(false, "uji selesai sebelum batas waktu (tahap %d)" % tahap)
		return _akhiri()
	if main.karakter == null:
		return false
	var k: KarakterJalan = main.karakter
	var v: Pelayaran = main.pelayaran
	match tahap:
		0:
			if k.is_physics_processing() and not k.terkunci:
				main.jalur.pemain = null
				main.jalur.sudah_sampai = true
				main._mulai_balap_sungai()
				_lanjut(1)
		1:
			if main.balap_sungai.tahap == "balap":
				cek(k.tumpangan != null, "pemain duduk di perahu balap sungai")
				main._mulai_babak_laut()
				_lanjut(2)
		2:
			if v.tahap == "jelajah" and waktu > 4.5:
				_pantau_kamera()
				var selisih := k.visual.global_position.distance_to(k.global_position)
				cek(k.tumpangan == null and k.is_visible_in_tree(), "pemain berdiri lagi setelah turun dari perahu balap")
				cek(selisih < 0.6, "tubuh pemain digambar di dek kapal (selisih %.2f m)" % selisih)
				cek(jauh_layar < 0.25 and dekat > 3.0, "tubuh pemain berada di tengah layar (geser %.2f, jarak %.1f m)" % [jauh_layar, dekat])
				_taruh(v, Vector3(1.8, KapalPinisi.DEK_Y, 9.0), 0.0)
				_lanjut(3)
		3:
			if waktu > 0.5 and waktu < 2.6:
				if awal == Vector3.ZERO:
					awal = v.kapal.lokal(k.global_position)
				main.layar.stik_arah = Vector2(0, 1)
				var g := v.kapal.lokal(k.global_position) - awal
				if g.length() > 1.0:
					if arah_awal == Vector3.ZERO:
						arah_awal = g.normalized()
					belok = maxf(belok, rad_to_deg(arah_awal.angle_to(g.normalized())))
			elif waktu >= 2.6:
				main.layar.stik_arah = Vector2.ZERO
				var g := v.kapal.lokal(k.global_position) - awal
				cek(g.z < -4.0 and belok < 8.0, "tahan stik ke bawah berjalan lurus ke buritan (%.1f m, belok %.0f derajat)" % [-g.z, belok])
				_lanjut(4)
		4:
			if waktu > 2.4:
				var sudut := rad_to_deg(absf(angle_difference(main.kamera_jalan.yaw, k.hadap + PI)))
				cek(sudut < 25.0, "setelah berhenti, kamera pindah ke belakang pemain (selisih %.0f derajat)" % sudut)
				_taruh(v, Vector3(1.8, KapalPinisi.PALKA_Y, -3.0), PI)
				_lanjut(5)
		5:
			if waktu > 1.6:
				_pantau_kamera()
			if waktu > 2.0:
				cek(dekat > 3.0 and jauh_layar < 0.25, "di palka tubuh pemain tetap terlihat (jarak kamera %.1f m)" % dekat)
				_taruh(v, Vector3(1.6, KapalPinisi.DEK_Y, -9.0), 0.0)
				_lanjut(6)
		6:
			if waktu > 1.6:
				_pantau_kamera()
			if waktu > 2.0:
				cek(dekat > 2.0 and jauh_layar < 0.3, "di ruang kapten tubuh pemain tetap terlihat (jarak kamera %.1f m)" % dekat)
				_taruh(v, Vector3(0.0, KapalPinisi.DEK_Y, 7.2), 0.0)
				_lanjut(7)
		7:
			if waktu > 2.0:
				_pantau_kamera()
			if waktu > 2.4:
				var l := v.kapal.lokal(main.kamera_jalan.global_position)
				var o := v.kapal.lokal(k.global_position)
				var t := Vector2(0.0, KapalPinisi.TIANG[0])
				var sela := Geometry2D.get_closest_point_to_segment(t, Vector2(l.x, l.z), Vector2(o.x, o.z)).distance_to(t)
				cek(dekat > 4.6 and sela > 0.6, "tiang di belakang pemain tidak menutupi pandangan (jarak kamera %.1f m, sela %.2f m)" % [dekat, sela])
				return _akhiri()
	return false

func _akhiri() -> bool:
	print("SELESAI gagal=%d" % gagal)
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	quit(1 if gagal > 0 else 0)
	return true
