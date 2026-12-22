extends SceneTree

var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _segitiga(n: Node) -> int:
	var jumlah := 0
	for mi: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false):
		if String(mi.name).begins_with("Bayang"):
			continue
		for s in mi.mesh.get_surface_count():
			jumlah += (mi.mesh.surface_get_arrays(s)[Mesh.ARRAY_INDEX] as PackedInt32Array).size() / 3
	return jumlah

func _initialize() -> void:
	_uji()

func _uji() -> void:
	await process_frame
	for j: Dictionary in DaftarKarakter.JENJANG:
		var jenis := {}
		for id: String in j["isi"]:
			jenis[DaftarKarakter.ambil(id, "jenis")] = true
		cek(jenis.size() == 2, "jenjang %s punya pilihan laki-laki dan perempuan" % j["nama"])
	for id: String in DaftarKarakter.DATA:
		cek(KartModel.tersedia(id) and KarakterJalan.tersedia(id), "%s: model kart dan jalan ada" % id)
		cek(ResourceLoader.exists("res://assets/characters/%s-potret.webp" % id) and FileAccess.file_exists("res://data/kart_stats/%s.json" % DaftarKarakter.dasar(id)), "%s: potret dan data kart ada" % id)
		var r := DaftarKarakter.rival(id)
		cek(r.size() == 3 and not r.has(id) and not r.has(DaftarKarakter.dasar(id)), "%s: tiga rival dengan warna kart berbeda" % id)
		var km := KartModel.new(id)
		root.add_child(km)
		await process_frame
		var bagian := ["DR_Driver", "DR_HeadPivot", "DR_Eye_L", "DR_Eye_R", "DR_Brow_L", "DR_Brow_R", "DR_Mouth", "SM_Kart_Body", "SM_Steering"]
		cek(bagian.all(func(n: String) -> bool: return km.find_children(n, "Node3D", true, false).size() == 1), "%s: bagian pengemudi dan kart lengkap" % id)
		cek(_segitiga(km) < 48000, "%s: kart %d segitiga" % [id, _segitiga(km)])
		km.free()
		var k := KarakterJalan.new(id)
		root.add_child(k)
		await process_frame
		cek(k.lengan.size() == 2 and k.kaki.size() == 2 and _segitiga(k.model) < 20000, "%s: karakter jalan %d segitiga" % [id, _segitiga(k.model)])
		k.lama_udara = 1.0
		k.velocity.y = -4.0
		for _i in 30:
			k.animasi_manual(1.0 / 60.0, true)
		var luar := true
		for l in k.lengan:
			var ujung: Vector3 = l.transform.basis * Vector3(0, -0.5, 0)
			luar = luar and signf(ujung.x) == signf((k.dasar[l] as Transform3D).origin.x)
		cek(luar, "%s: lengan membuka ke luar saat melompat" % id)
		k.free()
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
