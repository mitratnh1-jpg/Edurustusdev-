extends SceneTree

const BATAS_TUNGGU := 900

var main: Node
var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _isi(bab: BabBawah) -> String:
	var titik := 0
	var muka := 0
	for n in bab.ruang.find_children("*", "", true, false):
		if n is MeshInstance3D and (n as MeshInstance3D).mesh is ArrayMesh:
			titik += ((n as MeshInstance3D).mesh as ArrayMesh).get_faces().size()
		elif n is CollisionShape3D and (n as CollisionShape3D).shape is ConcavePolygonShape3D:
			muka += ((n as CollisionShape3D).shape as ConcavePolygonShape3D).get_faces().size()
	return "%d simpul, %d titik gambar, %d titik tabrakan" % [bab.ruang.find_children("*", "", true, false).size(), titik, muka]

func _mulai(babak: String, bertahap: bool) -> void:
	main.get_script().set("bertahap", bertahap)
	main.mulai_balapan("rutu")
	await process_frame
	main.mulai_petualangan(babak)

func _tunggu_bawah() -> Dictionary:
	var h := {"bangun": 0, "terang": 0, "teks": false}
	for i in BATAS_TUNGGU:
		await process_frame
		if main.menuju_bawah and main.layar.layar_hitam.color.a >= 0.99:
			h["bangun"] += 1
			h["teks"] = h["teks"] or main.layar.label_muat.visible
		elif main.menuju_bawah and h["bangun"] > 0:
			h["terang"] += 1
		if main.bab_bawah != null:
			break
	return h

func _keluar() -> void:
	main._bersihkan_balapan()
	main._tampil_menu()
	for i in 5:
		await process_frame

func _initialize() -> void:
	Petualangan.new().simpan()
	var skrip: GDScript = load("res://scripts/core/main.gd")
	skrip.set("bertahap", false)
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	await process_frame
	await process_frame
	for babak: String in ["ulang_gua", "gua", "perut"]:
		await _mulai(babak, false)
		await _tunggu_bawah()
		cek(main.bab_bawah != null, "%s: dibangun sekaligus" % babak)
		var sekaligus := _isi(main.bab_bawah)
		var bab: BabBawah = main.bab_bawah
		await _keluar()
		bab.buang()
		await _mulai(babak, true)
		var h: Dictionary = await _tunggu_bawah()
		cek(main.bab_bawah == bab and h["bangun"] >= 6, "%s: dibangun dicicil (%d bingkai)" % [babak, h["bangun"]])
		cek(h["terang"] == 0 and h["teks"], "%s: layar tetap gelap dan bertulisan selama dibangun" % babak)
		cek(_isi(bab) == sekaligus, "%s: isi sama dengan sekaligus (%s)" % [babak, sekaligus])
		for i in 90:
			await process_frame
		cek(main.layar.layar_hitam.color.a < 0.05 and not main.layar.label_muat.visible, "%s: layar terbuka lagi" % babak)
		cek(main.karakter.is_physics_processing() and bab.aktif, "%s: karakter bisa dimainkan" % babak)
		await _keluar()
	main.bab_gua.buang()
	await _mulai("ulang_gua", true)
	for i in BATAS_TUNGGU:
		await process_frame
		if main.bab_gua.sedang_bangun:
			break
	cek(main.bab_gua.sedang_bangun, "keluar ke menu di tengah pembangunan")
	await _keluar()
	cek(main.menu != null and not main.menuju_bawah, "menu tampil lagi")
	await _mulai("ulang_gua", true)
	await _tunggu_bawah()
	cek(main.bab_bawah == main.bab_gua and main.bab_gua.aktif and not main.bab_gua.sedang_bangun, "masuk lagi setelah keluar tetap berhasil")
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal else 0)
