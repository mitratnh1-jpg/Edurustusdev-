extends "res://tests/alat_lantai.gd"

const TEMPAT := 36
const TENANG := 45
const LAMA := 150
const JARI_LENSA := 0.1
const BATAS_HALANG := 0.01
const BATAS_MASUK := 0.002

var tahap := "muat"
var acak := RandomNumberGenerator.new()
var calon: Array = []
var hitung := 0
var bingkai := 0
var halang := {}
var masuk := {}
var jumlah_halang := 0
var jumlah_masuk := 0
var lompat := 0.0
var jumlah_lompat := 0
var kamera_lalu := Vector3.INF
var badan_lalu := Vector3.INF
var bola := SphereShape3D.new()
var geser := Vector2.ZERO

func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	if DisplayServer.get_name() == "headless":
		print("INFO tanpa layar: tanaman berkelompok tidak diperiksa")
	bola.radius = JARI_LENSA
	wajar = ["KolamAirTerjun", "AirTerjun", "rintangan_jalan.gd/@Node3D", "kotak_pertanyaan.gd", "Kabut", "taman_candi.gd/@MultiMesh", "pusat_kampung.gd/@Node3D", "jantung_bumi.gd/@Node3D", "gua_terlarang.gd/@Node3D", "perut_bumi.gd/@Node3D", "Sinar"]
	babak_uji = Array(OS.get_environment("BABAK").split(",")) if OS.get_environment("BABAK") != "" else ["candi", "dermaga", "kampung", "pulau", "bawahgua", "bawahperut", "bawahjantung"]
	_buka_dunia()

func _physics_process(_dt: float) -> bool:
	frame += 1
	match tahap:
		"muat":
			if _jalankan_muat():
				for n: Node in main.find_children("*", "", true, false):
					if n is KotakPertanyaan:
						(n as KotakPertanyaan).aktif = false
						(n as KotakPertanyaan).set_process(false)
						(n as KotakPertanyaan).visible = false
				_susun()
				tahap = "siap"
				frame = 0
		"siap":
			if frame == 3:
				_pilih()
				tahap = "jalan"
				frame = 0
				hitung = 0
				bingkai = 0
				jumlah_halang = 0
				jumlah_masuk = 0
				lompat = 0.0
				jumlah_lompat = 0
				halang.clear()
				masuk.clear()
		"jalan":
			_gerakkan()
			if hitung >= mini(TEMPAT, calon.size()):
				_lapor()
				_tutup_dunia()
				tahap = "ganti"
				frame = 0
		"ganti":
			if frame == 5:
				ke += 1
				if ke >= babak_uji.size():
					DirAccess.remove_absolute(Petualangan.BERKAS)
					print("SELESAI gagal=%d" % gagal)
					quit(1 if gagal > 0 else 0)
					return true
				_buka_dunia()
				tahap = "muat"
	return false

func _pilih() -> void:
	calon.clear()
	acak.seed = 11
	var ruang := main.get_world_3d().direct_space_state
	var c := CylinderShape3D.new()
	c.radius = 1.1
	c.height = 1.3
	var s := PhysicsShapeQueryParameters3D.new()
	s.shape = c
	s.collision_mask = LAPIS_UJI
	for kunci: Vector2i in lantai:
		if not _boleh(lantai[kunci]):
			continue
		s.transform = Transform3D(Basis(), (lantai[kunci] as Vector3) + Vector3.UP * 1.2)
		if not ruang.intersect_shape(s, 1).is_empty():
			calon.append(lantai[kunci])
	for i in range(calon.size() - 1, 0, -1):
		var j := acak.randi_range(0, i)
		var x: Vector3 = calon[i]
		calon[i] = calon[j]
		calon[j] = x

func _boleh(p: Vector3) -> bool:
	var batas: Callable = main.karakter.batas
	if not batas.is_valid():
		return true
	if babak_uji[ke] == "kampung":
		main.pusat.idx_u = clampi(main.trek.indeks_terdekat(p) - main.pusat.kampung.pangkal, main.pusat.U_MIN, main.pusat.U_MAKS)
	return (batas.call(p) as Vector3).distance_to(p) < 0.1

func _gerakkan() -> void:
	var k: KarakterJalan = main.karakter
	var kam: KameraJalan = main.kamera_jalan
	var f := (frame - 1) % LAMA
	if f == 0:
		var p: Vector3 = calon[hitung]
		k.terkunci = false
		_boleh(p)
		k.velocity = Vector3.ZERO
		k.tempatkan(p + Vector3.UP * 0.05, acak.randf() * TAU)
		kam.sorotan = false
		kam.baur = 1.0
		kam.yaw = k.hadap + PI
		kam.fokus = p + Vector3.UP * KameraJalan.TINGGI_SASARAN
		kam.jarak_kini = 1.0
		kamera_lalu = Vector3.INF
	if f == TENANG or f == TENANG + 50:
		k.arah_masuk = Vector2.RIGHT.rotated(acak.randf() * TAU)
	if f == TENANG + 80:
		geser = Vector2(acak.randf_range(-0.05, 0.05), acak.randf_range(-0.01, 0.01))
	if f >= TENANG + 80 and f < TENANG + 100:
		kam.putar(geser.x, geser.y)
	if f >= TENANG:
		_periksa(k, kam)
	if f == LAMA - 1:
		k.arah_masuk = Vector2.ZERO
		hitung += 1

func _periksa(k: KarakterJalan, kam: KameraJalan) -> void:
	bingkai += 1
	var ruang := main.get_world_3d().direct_space_state
	var mata := kam.global_position
	var kepala := k.global_position + Vector3.UP * KameraJalan.TINGGI_SASARAN
	if kamera_lalu.is_finite():
		lompat = maxf(lompat, kamera_lalu.distance_to(mata))
		jumlah_lompat += int(kamera_lalu.distance_to(mata) > 0.8)
	kamera_lalu = mata
	var q := PhysicsRayQueryParameters3D.create(kepala, mata, LAPIS_UJI)
	q.hit_back_faces = true
	var kena := ruang.intersect_ray(q)
	if not kena.is_empty():
		jumlah_halang += 1
		_catat(halang, kena["collider"], kepala, mata)
	var s := PhysicsShapeQueryParameters3D.new()
	s.shape = bola
	s.collision_mask = LAPIS_UJI
	s.transform = Transform3D(Basis(), mata)
	var isi := ruang.intersect_shape(s, 1)
	if not isi.is_empty():
		jumlah_masuk += 1
		_catat(masuk, isi[0]["collider"], kepala, mata)

func _catat(d: Dictionary, badan: Object, kepala: Vector3, mata: Vector3) -> void:
	var nama: String = badan.get_meta("nama")
	if not d.has(nama):
		d[nama] = [0, kepala, mata]
	d[nama][0] += 1

func _lapor() -> void:
	for d: Array in [["terhalang", halang], ["masuk benda", masuk]]:
		var isi: Dictionary = d[1]
		var urut := isi.keys()
		urut.sort_custom(func(a: String, b: String) -> bool: return isi[a][0] > isi[b][0])
		for n: String in urut.slice(0, 8):
			print("INFO %s %s: %s %d bingkai, kepala %s kamera %s" % [babak_uji[ke], d[0], n, isi[n][0], isi[n][1], isi[n][2]])
	print("INFO %s perpindahan kamera terbesar %.2f m per bingkai, lebih dari 0,8 m: %d kali" % [babak_uji[ke], lompat, jumlah_lompat])
	cek(bingkai > 1500 and float(jumlah_halang) / bingkai <= BATAS_HALANG, "%s: murid tidak tertutup benda (%d dari %d bingkai)" % [babak_uji[ke], jumlah_halang, bingkai])
	cek(float(jumlah_masuk) / maxf(bingkai, 1.0) <= BATAS_MASUK, "%s: kamera tidak masuk ke dalam benda (%d dari %d bingkai)" % [babak_uji[ke], jumlah_masuk, bingkai])
