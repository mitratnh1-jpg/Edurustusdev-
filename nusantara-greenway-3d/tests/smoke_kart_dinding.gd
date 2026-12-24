extends "res://tests/alat_lantai.gd"

const REGU := 24
const LAMA := 70
const SUDUT := [0.45, 0.9, 1.5]
const TITIK := 48
const LEBIH_WAJAR := 0.2
const JARI_KART := 1.2
const BAGIAN_KAMERA := 0.01

var karts: Array[KartController] = []
var tugas: Array = []
var diuji := 0
var tembus := 0
var jatuh := 0
var terdalam := 0.0
var bingkai := 0
var kamera_masuk := {}
var kamera_halang := {}
var jumlah_kamera := 0
var bola := SphereShape3D.new()
var tahap := "muat"

func _initialize() -> void:
	bola.radius = 0.1
	wajar = ["LajurTurbo", "lajur_turbo.gd", "race_manager.gd", "kart"]
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _physics_process(_dt: float) -> bool:
	frame += 1
	match tahap:
		"muat":
			if frame == 5:
				main.menu.kuis_aktif = false
				main.intro_aktif = false
				main.mulai_balapan("rutu")
			if frame == 60:
				_siapkan()
				tahap = "uji"
				frame = 0
		"uji":
			var f := (frame - 1) % LAMA
			if f == 0:
				_bersihkan()
				if tugas.is_empty():
					return _akhiri()
				_kerahkan()
			else:
				_ukur(f)
	return false

func _siapkan() -> void:
	for k in main.karts:
		k.set_physics_process(false)
		k.set_process(false)
		k.global_position = Vector3(0, -400, 0)
	var kotak := AABB(main.trek.titik[0], Vector3.ZERO)
	for p: Vector3 in main.trek.titik:
		kotak = kotak.expand(p)
	_salin_bentuk(kotak.grow(12.0), main.karts + main.karts.map(func(k: KartController) -> Node: return k.visual))
	for i in TITIK:
		for s: float in [-1.0, 1.0]:
			for a: float in SUDUT:
				tugas.append([int(float(i) / TITIK * main.trek.titik.size()), s, a])

func _kerahkan() -> void:
	for n in REGU:
		if tugas.is_empty():
			return
		var t: Array = tugas.pop_back()
		var maju: Vector3 = main.trek.teruskan(t[0])
		var k := KartController.new()
		k.sheet = "rutu"
		main.add_child(k)
		k.set_process(false)
		k.visual.visible = false
		k.ai = null
		k.tempatkan(Transform3D(Basis(), main.trek.titik[t[0]] + Vector3.UP * 0.4), atan2(-maju.x, -maju.z) - float(t[1]) * float(t[2]))
		k.kecepatan = k.stats.boost_kecepatan
		k.waktu_boost = 2.0
		k.set_meta("idx", t[0])
		karts.append(k)

func _ukur(f: int) -> void:
	var ruang := main.get_world_3d().direct_space_state
	for k in karts:
		k.kecepatan = maxf(k.kecepatan, 6.0)
		var i: int = main.trek.indeks_terdekat(k.global_position, k.get_meta("idx"), 60)
		k.set_meta("idx", i)
		var lat := absf((k.global_position - main.trek.titik[i] as Vector3).dot(main.trek.kanan(i)))
		k.set_meta("lat", maxf(k.get_meta("lat", 0.0), lat))
		k.set_meta("rendah", minf(k.get_meta("rendah", 0.0), k.global_position.y - (main.trek.titik[i] as Vector3).y))
		if f % 3 != 0:
			continue
		bingkai += 1
		var pusat := k.global_position + Vector3.UP * 0.9
		var mata := k.global_position + Vector3(sin(k.heading), 0, cos(k.heading)) * 7.0 + Vector3.UP * 2.9
		var s := PhysicsShapeQueryParameters3D.new()
		s.shape = bola
		s.collision_mask = LAPIS_UJI
		s.transform = Transform3D(Basis(), mata)
		var isi := ruang.intersect_shape(s, 1)
		if not isi.is_empty():
			var nama: String = isi[0]["collider"].get_meta("nama")
			kamera_masuk[nama] = int(kamera_masuk.get(nama, 0)) + 1
			jumlah_kamera += 1
		var q := PhysicsRayQueryParameters3D.create(pusat, mata, LAPIS_UJI)
		var kena := ruang.intersect_ray(q)
		if not kena.is_empty():
			var nama: String = kena["collider"].get_meta("nama")
			kamera_halang[nama] = int(kamera_halang.get(nama, 0)) + 1

func _bersihkan() -> void:
	for k in karts:
		diuji += 1
		var lebih: float = float(k.get_meta("lat")) - (TrackBuilder.LEBAR * 0.5 + 0.5 - JARI_KART)
		terdalam = maxf(terdalam, lebih)
		if lebih > LEBIH_WAJAR:
			tembus += 1
			print("INFO tembus idx %d lateral %.2f posisi %s" % [k.get_meta("idx"), k.get_meta("lat"), k.global_position])
		if float(k.get_meta("rendah")) < -1.5:
			jatuh += 1
			print("INFO jatuh idx %d %.2f" % [k.get_meta("idx"), k.get_meta("rendah")])
		k.queue_free()
	karts.clear()

func _akhiri() -> bool:
	print("INFO badan kart terdalam masuk pagar %.2f m" % terdalam)
	print("INFO kamera masuk benda ", kamera_masuk)
	print("INFO kamera terhalang ", kamera_halang)
	cek(diuji == TITIK * 6 and tembus == 0, "kart dengan turbo tidak menembus pagar lintasan (%d dari %d)" % [tembus, diuji])
	cek(jatuh == 0, "kart tidak jatuh menembus jalan (%d dari %d)" % [jatuh, diuji])
	cek(jumlah_kamera <= bingkai * BAGIAN_KAMERA, "posisi kamera saat kart melintang ke pagar paling banyak 1 persen di dalam benda (%d dari %d titik)" % [jumlah_kamera, bingkai])
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true
