extends SceneTree
var main: Node3D
var frame := 0
var n := -1
var w := 0.0
var macet := 0
func _initialize() -> void:
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "sungai", "xp": 1, "koin": 0, "artefak": [], "karakter": "rutu"}))
	f.close()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
func _mulai() -> void:
	n += 1
	w = 0.0
	var v: Pelayaran = main.pelayaran
	main.karakter.tempatkan(v.kapal.titik(Vector3(0.6 + 0.01 * (n % 80), 3.42, -6.6 + 0.05 * (n % 7))), 0.0)
func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.lanjutkan_petualangan()
	if frame < 200:
		return false
	if n < 0 and frame < 210:
		var vv: Pelayaran = main.pelayaran
		vv.tugas["navigasi"] = true
		vv.jarak = vv.panjang * Pelayaran.BATAS_TUNGGU + 2.0
		return false
	if n < 0:
		_mulai()
	var v: Pelayaran = main.pelayaran
	w += dt
	var k: KarakterJalan = main.karakter
	var l := v.kapal.lokal(k.global_position)
	var d := (v.kapal.kini.basis * Vector3(-l.x, 0, -8.3 - l.z)).normalized()
	var yaw: float = k.yaw_kamera
	main.layar.stik_arah = Vector2(d.dot(Vector3(cos(yaw), 0, -sin(yaw))), -d.dot(Vector3(-sin(yaw), 0, -cos(yaw))))
	if Vector2(l.x, l.z + 8.3).length() < 0.35 or w > 4.0:
		if w > 4.0:
			macet += 1
			print("MACET n ", n, " di ", l, " v ", v.kapal.kini.basis.inverse() * k.velocity, " lantai ", k.is_on_floor(), " dinding ", k.get_wall_normal() * v.kapal.kini.basis)
		if n >= 240:
			print(("LULUS" if macet == 0 else "GAGAL") + " 240 kali masuk pintu ruang kapten tanpa tersangkut di sudut kusen (macet %d)" % macet)
			DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
			print("SELESAI gagal=%d" % (0 if macet == 0 else 1))
			quit()
		_mulai()
	return false
