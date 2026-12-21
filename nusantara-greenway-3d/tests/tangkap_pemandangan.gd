extends SceneTree

var main: Node3D
var frame := 0
var kamera: Camera3D
var antre: Array = []
var tunggu := 0
var nama := ""

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		return false
	if frame < 8 or main.race == null:
		return false
	if kamera == null:
		main.race.set_process(false)
		main.race.set_physics_process(false)
		if main.hud != null:
			main.hud.visible = false
		if main.sentuh != null:
			main.sentuh.visible = false
		kamera = Camera3D.new()
		kamera.fov = 62.0
		kamera.far = 1500.0
		root.add_child(kamera)
		kamera.make_current()
		var trek: TrackBuilder = main.trek
		var env: EnvironmentBuilder = null
		for c in main.get_children():
			if c is EnvironmentBuilder:
				env = c
		var t0 := trek.titik[trek.jumlah - 14] + Vector3.UP * 2.6
		antre.append(["start", t0, trek.titik[6] + Vector3.UP * 4.0])
		var g: Vector3 = env.penanda["gunung_api"]
		var mid := (EnvironmentBuilder.SUDUT_AWAL + EnvironmentBuilder.SUDUT_AKHIR) / 2.0
		var dari := Vector3(cos(mid) * 150.0, trek.tanah_y() + 12.0, sin(mid) * 150.0)
		antre.append(["sawah", dari, Vector3(g.x, trek.tanah_y() + 50.0, g.z)])
		var d: Vector3 = env.penanda["desa"]
		var i := int(trek.jumlah * 0.33)
		antre.append(["desa", trek.titik[i] - trek.teruskan(i) * 30.0 + Vector3.UP * 3.0, d + Vector3.UP * 4.0])
		var c2: Vector3 = env.penanda["candi"]
		var arah := Vector3(c2.x, 0, c2.z).normalized()
		antre.append(["candi", c2 - arah * 120.0 + Vector3(0, 8.0 - c2.y + trek.tanah_y() + 10.0, 0), c2])
		antre.append(["udara", Vector3(0, 200.0, 330.0), Vector3(0, 0, -60.0)])
		var f := 20 + 36 * 3
		var mf := trek.teruskan(f)
		var sf := 1.0 if 3 % 2 == 0 else -1.0
		var tiang_f := trek.titik[f] + trek.kanan(f) * sf * (TrackBuilder.LEBAR / 2.0 + 1.3)
		antre.append(["bendera", tiang_f - trek.kanan(f) * sf * 13.0 + mf * 0.6 + Vector3.UP * 3.5, tiang_f + mf * 0.6 + Vector3.UP * 4.9])
		var jb: Jembatan = env.jembatan
		var a0 := trek.jembatan_awal
		var pj: Vector3 = jb.penanda["puncak"]
		var mj := (trek.titik[trek.jembatan_akhir] - trek.titik[a0]).normalized()
		antre.append(["jembatan_dekat", trek.titik[a0 - 22] + Vector3.UP * 2.8, trek.titik[a0 + 10] + Vector3.UP * 4.0])
		var kj := trek.kanan(a0 + 17)
		antre.append(["jembatan_udara", pj - mj * 70.0 + kj * 45.0 + Vector3.UP * 30.0, pj + Vector3.DOWN * 14.0])
		antre.append(["sungai", (jb.penanda["pusat"] as Vector3) + kj * 70.0 + mj * 40.0 + Vector3(0, trek.tanah_y() - (jb.penanda["pusat"] as Vector3).y + 6.0, 0), pj + Vector3.DOWN * 12.0])
		var js: Array = jb.jalur_sungai
		var tengah_hulu: Vector3 = js[int(js.size() * 0.72)]
		antre.append(["hulu", tengah_hulu + Vector3.UP * 14.0, (jb.penanda["mata_air"] as Vector3) + Vector3.DOWN * 6.0])
		antre.append(["hulu_udara", pj + Vector3.UP * 150.0 - mj * 40.0, (js[int(js.size() * 0.8)] as Vector3)])
		var jk: JembatanKabel = env.jembatan_kabel
		var k0 := trek.kabel_awal
		var py0: Vector3 = jk.penanda["pylon_0"]
		var py1: Vector3 = jk.penanda["pylon_1"]
		var tengah_k := (py0 + py1) / 2.0
		antre.append(["kabel_dekat", trek.titik[k0 - 20] + Vector3.UP * 2.8, trek.titik[k0 + 14] + Vector3.UP * 8.0])
		var muara: Vector3 = jb.penanda["muara"]
		var ke_laut := Jembatan.arah_laut()
		var dari_k := Vector3(tengah_k.x, trek.tanah_y() + 3.0, tengah_k.z) + (muara - tengah_k).normalized() * 150.0
		dari_k.y = trek.tanah_y() + 4.0
		antre.append(["kabel_sungai", dari_k, tengah_k + Vector3.DOWN * 22.0])
		antre.append(["kabel_udara", tengah_k + Vector3(0, 60.0, 0) + (muara - tengah_k).normalized() * 120.0, tengah_k + Vector3.DOWN * 30.0])
		var pantai := Jembatan.titik_pantai(-60.0, trek.tanah_y() + 2.2, -16.0)
		antre.append(["pantai", pantai, pantai + ke_laut * 100.0 + Vector3(-ke_laut.z, 0, ke_laut.x) * 70.0 + Vector3.DOWN * 2.0])
		antre.append(["muara", muara - ke_laut * 40.0 + Vector3(-ke_laut.z, 0, ke_laut.x) * 90.0 + Vector3.UP * 22.0, tengah_k + Vector3.DOWN * 10.0])
		antre.append(["laut_udara", Vector3(0, 260.0, 0) - ke_laut * 120.0, muara + ke_laut * 80.0])
		var j := int(trek.jumlah * 0.12)
		antre.append(["jalan", trek.titik[j] + trek.kanan(j) * 3.0 + Vector3.UP * 1.6, trek.titik[j + 14] + Vector3.UP * 1.0])
	if tunggu > 0:
		tunggu -= 1
		if tunggu == 0:
			root.get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/584849897831/scratchpad/pm_%s.png" % nama)
		return false
	if antre.is_empty():
		return true
	var a: Array = antre.pop_front()
	nama = a[0]
	kamera.global_position = a[1]
	kamera.look_at(a[2], Vector3.UP)
	tunggu = 4
	return false
