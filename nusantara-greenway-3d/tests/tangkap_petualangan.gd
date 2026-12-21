extends SceneTree

var main: Node3D
var frame := 0
var tahap := 0
var waktu := 0.0
var keluar := "/tmp/claude-0/s/584849897831/scratchpad/"
var kam_lain: Camera3D

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func _simpan(nama: String) -> void:
	root.get_viewport().get_texture().get_image().save_png(keluar + "pt_%s.png" % nama)
	print("SIMPAN ", nama)

func _arahkan() -> void:
	var k: KarakterJalan = main.karakter
	var t: PackedVector3Array = main.jalur.tengah
	var terbaik := 0
	var jarak := INF
	for i in t.size():
		var dd := Vector2(t[i].x - k.global_position.x, t[i].z - k.global_position.z).length()
		if dd < jarak:
			jarak = dd
			terbaik = i
	var s := t[mini(terbaik + 2, t.size() - 1)]
	var d := s - k.global_position
	d.y = 0.0
	d = d.normalized()
	var yaw: float = k.yaw_kamera
	main.layar.stik_arah = Vector2(d.dot(Vector3(cos(yaw), 0, -sin(yaw))), -d.dot(Vector3(-sin(yaw), 0, -cos(yaw))))

func _process(dt: float) -> bool:
	frame += 1
	if frame == 3:
		Engine.time_scale = 0.3
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
	if frame == 12:
		main.mulai_petualangan()
	var k: KarakterJalan = main.karakter
	if k == null:
		return false
	var r: Dictionary = main.jalur.rancangan
	if tahap == 0 and not k.is_physics_processing() and main.layar.layar_hitam.color.a < 0.05 and k.global_position.y > float(r["jalan_y"]) + 1.6:
		_simpan("turun")
		tahap = 1
	if tahap == 1 and k.is_physics_processing():
		tahap = 2
		waktu = 0.0
	if tahap >= 2 and tahap < 7:
		waktu += dt
		if waktu > 1.6:
			_arahkan()
	if tahap == 2 and waktu > 1.4:
		_simpan("mendarat")
		tahap = 3
	if tahap == 3 and k.global_position.y < float(r["jalan_y"]) - 2.0:
		_simpan("tangga")
		tahap = 4
	if tahap == 4 and main.jalur.kemajuan(k.global_position) > 0.45:
		_simpan("jalan")
		tahap = 5
	if tahap == 5 and main.jalur.kemajuan(k.global_position) > 0.86:
		_simpan("gerbang")
		tahap = 6
	if tahap == 6 and main.jalur.sudah_sampai:
		main.layar.stik_arah = Vector2.ZERO
		tahap = 7
		waktu = 0.0
	if tahap == 7:
		waktu += dt
		if waktu > 0.7:
			_simpan("sampai")
			kam_lain = Camera3D.new()
			main.add_child(kam_lain)
			var depan := k.arah_maju()
			kam_lain.global_transform = Transform3D(Basis(), k.global_position + depan * 3.4 + Vector3.UP * 1.5).looking_at(k.global_position + Vector3.UP * 1.1, Vector3.UP)
			kam_lain.current = true
			main.layar.spanduk.visible = false
			main.layar.panel_akhir.visible = false
			tahap = 8
			waktu = 0.0
	if tahap == 8:
		waktu += dt
		if waktu > 0.3:
			_simpan("dekat")
			var awal: Vector3 = r["bawah"]
			var g: Vector3 = r["gerbang"]
			var tengah := (awal + g) / 2.0
			var keluar_v: Vector3 = r["keluar"]
			kam_lain.global_transform = Transform3D(Basis(), tengah - keluar_v.cross(Vector3.UP) * 55.0 + Vector3.UP * 38.0 - keluar_v * 20.0).looking_at(tengah + keluar_v * 10.0, Vector3.UP)
			kam_lain.far = 800.0
			tahap = 9
			waktu = 0.0
	if tahap == 9:
		waktu += dt
		if waktu > 0.3:
			_simpan("udara")
			quit(0)
	return false
