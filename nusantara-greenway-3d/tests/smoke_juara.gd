extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var finis := -1
var rendah := 0.0
var foto := OS.get_environment("FOTO")

func _initialize() -> void:
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _tinggi_tangan(k: KartController, i: int) -> float:
	var t: TubuhMurid = (k.visual as KartRig).model.tubuh
	return t.rangka.get_bone_global_pose(t.tangan[i]).origin.y - t.rangka.get_bone_global_pose(t.lengan_atas[i]).origin.y

func _sisi_kamera() -> float:
	var maju := Vector3(-sin(main.kart.heading), 0, -cos(main.kart.heading))
	return (main.kamera.global_position - main.kart.visual.global_position).dot(maju)

func _potret(nama: String) -> void:
	if foto != "":
		root.get_texture().get_image().save_png(foto + nama + ".png")

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
	if frame < 10 or main.race == null or main.race.tahap != RaceManager.Tahap.BERJALAN:
		return frame > 3000
	if finis < 0:
		main.kart.kecepatan = 14.0
		if main.race.waktu > 1.0:
			rendah = _tinggi_tangan(main.kart, 0)
			cek(rendah < 0.09 and _tinggi_tangan(main.kart, 1) < 0.09, "selama balapan kedua tangan memegang setir")
			cek(_sisi_kamera() < 0.0, "selama balapan kamera di belakang kart")
			main.race.pemain().putaran = main.race.jumlah_putaran
			finis = frame
		return false
	var lewat := frame - finis
	if lewat == 20:
		_potret("juara_1")
	if lewat == 130:
		cek(_tinggi_tangan(main.kart, 0) > 0.12 and _tinggi_tangan(main.kart, 1) > 0.12, "juara 1 mengangkat dua tangan")
		cek((main.kart.visual as KartRig).ekspresi == "gembira", "juara 1 berwajah gembira")
		cek(KameraPerahu.tenang() or _sisi_kamera() > 2.0, "kamera berputar ke depan supaya wajah juara terlihat")
		_potret("juara_2")
		main.race.pembalap[1].putaran = main.race.jumlah_putaran
	if lewat == 230:
		cek(_tinggi_tangan(main.race.pembalap[1].kart, 0) < 0.12, "lawan yang kalah tidak ikut merayakan")
		_potret("juara_3")
	if lewat == 480:
		cek(_tinggi_tangan(main.kart, 0) < rendah + 0.08 and _tinggi_tangan(main.kart, 1) < rendah + 0.08, "setelah merayakan, tangan kembali ke setir")
		cek(_sisi_kamera() < -3.0, "kamera kembali ke belakang kart")
		main.kart.reaksi("podium")
	if lewat == 540:
		cek(_tinggi_tangan(main.kart, 0) > 0.12 and _tinggi_tangan(main.kart, 1) < 0.12, "juara 2 mengangkat satu tangan")
		_potret("juara_4")
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
	return false
