extends SceneTree

var main: Node3D
var frame := 0
var tahap := 0
var keluar := "/tmp/claude-0/s/584849897831/scratchpad/"

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func _simpan(nama: String) -> void:
	root.get_viewport().get_texture().get_image().save_png(keluar + "ft_%s.png" % nama)

func _taruh(idx: int, lateral := 0.0, kecepatan := 0.0) -> void:
	var trek: TrackBuilder = main.trek
	var j: int = posmod(idx, trek.jumlah)
	var maju := trek.teruskan(j)
	main.kart.tempatkan(Transform3D(Basis(), trek.titik[j] + trek.kanan(j) * lateral + Vector3.UP * 1.0), atan2(-maju.x, -maju.z))
	main.kart.kecepatan = kecepatan
	main.kamera.ikuti(main.kart)

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 3 and tahap == 0:
		Engine.time_scale = 0.12
		main.menu.kuis_aktif = true
		main.mulai_balapan("rutu")
	if frame < 5:
		return false
	var kam: KartCamera = main.kamera
	if tahap == 0 and kam.intro_sisa < 3.4:
		_simpan("intro_a")
		tahap = 1
	if tahap == 1 and kam.intro_sisa < 1.6:
		_simpan("intro_b")
		tahap = 2
	if tahap == 2 and main.race.tahap == RaceManager.Tahap.HITUNG_MUNDUR and main.race.sisa_hitung < 2.5:
		_simpan("lampu")
		tahap = 3
	if tahap == 3 and main.race.tahap == RaceManager.Tahap.BERJALAN:
		_simpan("go")
		for r in main.race.pembalap:
			if r.kart != main.kart:
				r.kart.process_mode = Node.PROCESS_MODE_DISABLED
				r.kart.visible = false
		main.kart.terkunci = true
		_taruh(main.kuis.indeks_deret[0] - 11, 4.6, 0.0)
		tahap = 4
		frame = 0
	if tahap == 4 and frame == 25:
		_simpan("kotak")
		_taruh(int(main.trek.jumlah * LajurTurbo.POSISI[0]) - 9, -3.6, 0.0)
		tahap = 5
		frame = 0
	if tahap == 5 and frame == 25:
		_simpan("lajur")
		main.kart.terkunci = false
		_taruh(int(main.trek.jumlah * 0.43), 0.0, 0.0)
		main.kart.waktu_boost = 30.0
		main.kart.kecepatan = main.kart.stats.boost_kecepatan
		tahap = 6
		frame = 0
	if tahap == 6 and frame == 40:
		_simpan("turbo")
		quit()
	return false
