extends SceneTree

var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _segitiga(n: Node) -> int:
	var jumlah := 0
	for mi: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false):
		if String(mi.name).begins_with("Bayang") or not mi.is_visible_in_tree():
			continue
		for s in mi.mesh.get_surface_count():
			jumlah += (mi.mesh.surface_get_arrays(s)[Mesh.ARRAY_INDEX] as PackedInt32Array).size() / 3
	return jumlah

func _kulit_tertutup(tubuh: TubuhMurid) -> int:
	var rapikan := load("res://tools/rapikan_kain.gd") as GDScript
	var isi := (tubuh.rangka.get_node("Badan") as MeshInstance3D).mesh.surface_get_arrays(0)
	var titik: PackedVector3Array = isi[Mesh.ARRAY_VERTEX]
	var warna: PackedColorArray = isi[Mesh.ARRAY_COLOR]
	var ikut: PackedInt32Array = isi[Mesh.ARRAY_BONES]
	var bobot: PackedFloat32Array = isi[Mesh.ARRAY_WEIGHTS]
	var batas := 0.26 if tubuh.berrok else 0.4
	var jumlah := 0
	for i in titik.size():
		if titik[i].y < batas or not rapikan.kulit(warna[i]):
			continue
		for q in 4:
			if bobot[i * 4 + q] > 0.5 and String(tubuh.rangka.get_bone_name(ikut[i * 4 + q])).ends_with("Leg"):
				jumlah += 1
	return jumlah

func _kulit_kepala(tubuh: TubuhMurid) -> int:
	var rapikan := load("res://tools/rapikan_kain.gd") as GDScript
	var mesh := (tubuh.rangka.get_node("Badan") as MeshInstance3D).mesh as ArrayMesh
	var tertutup: Dictionary = rapikan.kepala_tertutup(mesh, tubuh.rangka)
	var urut: PackedInt32Array = mesh.surface_get_arrays(0)[Mesh.ARRAY_INDEX]
	var jumlah := 0
	for i in range(0, urut.size(), 3):
		jumlah += int(tertutup.has(urut[i]) and tertutup.has(urut[i + 1]) and tertutup.has(urut[i + 2]))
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
	for id: String in ["tari", "kira", "laras"]:
		var k_id := DaftarKarakter.dengan_kerudung(id, true)
		cek(DaftarKarakter.ada(k_id) and k_id != id and DaftarKarakter.polos(k_id) == id and DaftarKarakter.dengan_kerudung(k_id, false) == id, "%s: kerudung pilihan yang bisa dipakai dan dilepas" % id)
		cek(DaftarKarakter.nama(k_id) == DaftarKarakter.nama(id) and DaftarKarakter.dasar(k_id) == DaftarKarakter.dasar(id), "%s: nama dan kart tetap sama dengan kerudung" % id)
	cek(DaftarKarakter.dengan_kerudung("arka", true) == "arka", "murid laki-laki tidak berubah")
	for id: String in DaftarKarakter.DATA:
		cek(KartModel.tersedia(id) and KarakterJalan.tersedia(id), "%s: model kart dan jalan ada" % id)
		cek(ResourceLoader.exists("res://assets/characters/%s-potret.webp" % id) and FileAccess.file_exists("res://data/kart_stats/%s.json" % DaftarKarakter.dasar(id)), "%s: potret dan data kart ada" % id)
		var r := DaftarKarakter.rival(id)
		cek(r.size() == 3 and not r.has(id) and not r.has(DaftarKarakter.dasar(id)), "%s: tiga rival dengan warna kart berbeda" % id)
		var km := KartModel.new(id)
		root.add_child(km)
		await process_frame
		var bagian := ["Rangka", "Badan", "Kepala", "Wajah_santai", "Wajah_kedip", "SM_Kart_Body", "SM_Steering"]
		cek(bagian.all(func(n: String) -> bool: return km.find_children(n, "Node3D", true, false).size() == 1), "%s: bagian pengemudi dan kart lengkap" % id)
		cek(_segitiga(km) < 36000, "%s: kart %d segitiga" % [id, _segitiga(km)])
		for belok: float in [0.0, 1.0, -1.0]:
			km.perbarui(1.0 / 60.0, belok, 5.0, "santai", false, 0.0)
			var jauh := 0.0
			var pusat := km.setir.global_position
			for i in 2:
				var tangan := km.tubuh.rangka.global_transform * km.tubuh.rangka.get_bone_global_pose(km.tubuh.tangan[i]).origin
				var geser := km.sasis.global_basis.inverse() * (tangan - pusat)
				var tegak := geser.dot(KartModel.SUMBU_SETIR)
				jauh = maxf(jauh, Vector2((geser - KartModel.SUMBU_SETIR * tegak).length() - KartModel.JARI_SETIR, tegak).length())
			cek(jauh < 0.12, "%s: tangan di lingkar setir saat belok %.0f (selisih %.3f)" % [id, belok, jauh])
		km.free()
		var k := KarakterJalan.new(id)
		root.add_child(k)
		await process_frame
		cek(k.tubuh.tempat_wajah.get_child_count() == 7 and _segitiga(k.tubuh) < 25000, "%s: karakter jalan %d segitiga dengan tujuh wajah" % [id, _segitiga(k.tubuh)])
		if k.tubuh.berrok or id == "arka":
			var sisa := _kulit_tertutup(k.tubuh)
			cek(sisa == 0, "%s: tidak ada kulit kaki di balik kain panjang (%d titik)" % [id, sisa])
		var kepala := _kulit_kepala(k.tubuh)
		cek(kepala <= 5, "%s: tidak ada kulit kepala di balik rambut atau kerudung (%d muka)" % [id, kepala])
		k.lama_udara = 1.0
		k.velocity.y = -4.0
		for _i in 30:
			k.animasi_manual(1.0 / 60.0, true)
		var luar := true
		for sisi: String in ["Right", "Left"]:
			var bahu := k.tubuh.rangka.get_bone_global_pose(k.tubuh.nomor[sisi + "UpperArm"]).origin
			var tangan := k.tubuh.rangka.get_bone_global_pose(k.tubuh.nomor[sisi + "Hand"]).origin
			luar = luar and signf(tangan.x) == signf(bahu.x) and absf(tangan.x) > absf(bahu.x)
		cek(luar, "%s: lengan membuka ke luar saat melompat" % id)
		k.free()
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
