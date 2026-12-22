extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var jumlah_benturan := 0
var jarak_min := 99.0
var jarak_min_balapan := 99.0
var rival: KartController
var tembus_balik := false

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _jarak_datar(a: Node3D, b: Node3D) -> float:
	var d := a.global_position - b.global_position
	d.y = 0.0
	return d.length()

func _physics_process(_dt: float) -> bool:
	frame += 1
	Input.action_press("gas")
	if frame == 5:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		main.tabrakan.benturan_kart.connect(func(_a, _b, _k, _t, _n) -> void: jumlah_benturan += 1)
	if frame > 5 and frame < 1400:
		for i in main.karts.size():
			for j in range(i + 1, main.karts.size()):
				jarak_min_balapan = minf(jarak_min_balapan, _jarak_datar(main.karts[i], main.karts[j]))
	if frame == 1400:
		rival = main.karts[1]
		var k: KartController = main.kart
		var maju := Vector3(-sin(k.heading), 0, -cos(k.heading))
		rival.ai = null
		rival.terkunci = true
		rival.global_position = k.global_position + maju * 7.0
		rival.heading = k.heading
		k.kecepatan = 20.0
		k.kontrol.steer = 0.0
		jarak_min = 99.0
	if frame > 1400 and frame < 1520:
		jarak_min = minf(jarak_min, _jarak_datar(main.kart, rival))
		var k2: KartController = main.kart
		var maju2 := Vector3(-sin(k2.heading), 0, -cos(k2.heading))
		var rel := rival.global_position - k2.global_position
		var samping := absf(rel.dot(maju2.cross(Vector3.UP)))
		if rel.dot(maju2) < 0.0 and samping < 1.4:
			tembus_balik = true
	if frame == 1520:
		var rig: KartRig = main.kart.visual
		cek(rig.model != null and rig.model.total_putar > 50.0, "roda model 3D berputar saat melaju (%.0f rad)" % (rig.model.total_putar if rig.model != null else 0.0))
		var putar_rival := 0.0
		for k3 in main.karts:
			if k3 != main.kart and (k3.visual as KartRig).model != null:
				putar_rival = maxf(putar_rival, (k3.visual as KartRig).model.total_putar)
		cek(putar_rival > 50.0, "roda rival juga berputar (%.0f rad)" % putar_rival)
		cek(jumlah_benturan >= 1, "benturan antar kart terdeteksi (%d)" % jumlah_benturan)
		cek(jarak_min > 1.5, "kart tidak menembus kart diam (jarak min %.2f)" % jarak_min)
		cek(not tembus_balik, "kart tidak muncul di sisi lain tanpa menyamping")
		cek(jarak_min_balapan > 1.4, "selama balapan tidak ada kart saling tembus (jarak min %.2f)" % jarak_min_balapan)
		var i3: int = main.trek.indeks_terdekat(main.kart.global_position, 0, main.trek.jumlah)
		var y_jalan: float = main.trek.titik[i3].y
		cek(absf(main.kart.global_position.y - y_jalan) < 3.0, "kart tetap di permukaan jalan (selisih %.2f)" % (main.kart.global_position.y - y_jalan))
		print("SELESAI gagal=%d" % gagal)
		quit()
	return false
