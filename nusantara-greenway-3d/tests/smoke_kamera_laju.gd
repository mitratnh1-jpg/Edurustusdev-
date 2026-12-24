extends "res://tests/alat_lantai.gd"

const LAMA_KART := 4200
const LAMA_PERAHU := 5400
const BATAS := 0.005

var tahap := "muat"
var bola := SphereShape3D.new()
var acak := RandomNumberGenerator.new()
var masuk := {}
var halang := {}
var bingkai := 0
var jumlah := [0, 0]
var lompat := 0.0
var mata_lalu := Vector3.INF
var arah_perahu := 1

func _initialize() -> void:
	bola.radius = 0.1
	acak.seed = 9
	wajar = ["Kabut", "kotak_pertanyaan.gd", "LajurTurbo", "lajur_turbo.gd", "Air", "Busa", "race_manager.gd"]
	babak_uji = ["kart", "ulang_sungai"]
	Petualangan.new().simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _physics_process(_dt: float) -> bool:
	frame += 1
	if tahap == "muat":
		if frame == 5:
			main.menu.kuis_aktif = false
			main.intro_aktif = false
			main.mulai_balapan("rutu")
			main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
		if frame == 60:
			_salin(main.trek.titik, main.karts + main.karts.map(func(k: KartController) -> Node: return k.visual))
			tahap = "kart"
			frame = 0
	elif tahap == "kart":
		var k: KartController = main.kart
		if frame % 240 == 0:
			k.heading += acak.randf_range(-0.9, 0.9)
		_periksa(k.visual.global_position + Vector3.UP * 1.0)
		if frame >= LAMA_KART:
			_lapor("kart")
			for b in badan_uji:
				b.queue_free()
			badan_uji.clear()
			main.mulai_petualangan("ulang_sungai")
			tahap = "naik"
			frame = 0
	elif tahap == "naik":
		if frame == 150:
			var p := _perahu()
			var garis: Array = []
			for i in range(p.idx_min, p.idx_maks):
				garis.append(p.sungai.jalur_sungai[i])
			_salin(garis, main.find_children("*", "", true, false).filter(func(n: Node) -> bool: return n is Perahu) + [p.badan])
			tahap = "perahu"
			frame = 0
	elif tahap == "perahu":
		_layari()
		_periksa(_perahu().posisi_tampil() + Vector3.UP * 1.4)
		if frame >= LAMA_PERAHU:
			_lapor("perahu")
			DirAccess.remove_absolute(Petualangan.BERKAS)
			print("SELESAI gagal=%d" % gagal)
			quit(1 if gagal > 0 else 0)
			return true
	return false

func _perahu() -> Perahu:
	return (main.kamera_jalan as KameraPerahu).perahu

func _layari() -> void:
	var p := _perahu()
	p.kunci = false
	p.dikemudi = true
	var kam: KameraPerahu = main.kamera_jalan
	if frame % 200 == 0:
		main.layar.stik_arah = Vector2(acak.randf_range(-0.8, 0.8), -1.0 if acak.randf() < 0.8 else 1.0)
	if frame % 330 < 25:
		kam.putar(0.06 if (frame / 330) % 2 == 0 else -0.06)

func _salin(garis: Array, abaikan: Array) -> void:
	var kotak := AABB(garis[0], Vector3.ZERO)
	for p: Vector3 in garis:
		kotak = kotak.expand(p)
	_salin_bentuk(kotak.grow(14.0), abaikan)

func _periksa(kepala: Vector3) -> void:
	bingkai += 1
	var ruang := main.get_world_3d().direct_space_state
	var mata := root.get_camera_3d().global_position
	if mata_lalu.is_finite():
		lompat = maxf(lompat, mata_lalu.distance_to(mata))
	mata_lalu = mata
	var q := PhysicsRayQueryParameters3D.create(kepala, mata, LAPIS_UJI)
	var kena := ruang.intersect_ray(q)
	if not kena.is_empty():
		jumlah[0] += 1
		_catat(halang, kena["collider"], mata)
	var s := PhysicsShapeQueryParameters3D.new()
	s.shape = bola
	s.collision_mask = LAPIS_UJI
	s.transform = Transform3D(Basis(), mata)
	var isi := ruang.intersect_shape(s, 1)
	if not isi.is_empty():
		jumlah[1] += 1
		_catat(masuk, isi[0]["collider"], mata)

func _catat(d: Dictionary, badan: Object, mata: Vector3) -> void:
	var nama: String = badan.get_meta("nama")
	if not d.has(nama):
		d[nama] = [0, mata]
	d[nama][0] += 1

func _lapor(n: String) -> void:
	print("INFO %s terhalang %s" % [n, halang])
	print("INFO %s masuk %s" % [n, masuk])
	print("INFO %s perpindahan kamera terbesar %.2f m" % [n, lompat])
	cek(bingkai > 3000 and float(jumlah[1]) / bingkai <= BATAS, "kamera %s tidak masuk ke dalam benda (%d dari %d bingkai)" % [n, jumlah[1], bingkai])
	cek(float(jumlah[0]) / bingkai <= 0.03, "%s tidak tertutup benda (%d dari %d bingkai)" % [n, jumlah[0], bingkai])
	halang.clear()
	masuk.clear()
	jumlah = [0, 0]
	bingkai = 0
	lompat = 0.0
	mata_lalu = Vector3.INF
