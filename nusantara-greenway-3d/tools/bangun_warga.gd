extends SceneTree

const SUMBER := "res://tools/warga_asal/"
const HASIL := "res://assets/models/rapat/"
const DAFTAR := {"warga_l": "rutu_biru_berdiri", "warga_p": "rutu_merah_p_berdiri", "warga_l2": "rutu_pink_l_berdiri"}
const SASARAN := 5200
const SASARAN_LENGAN := 420

func _process(_dt: float) -> bool:
	for nama: String in DAFTAR:
		_bangun(nama, DAFTAR[nama])
	return true

func _bangun(nama: String, asal: String) -> void:
	var model: Node3D = (load(SUMBER + asal + ".scn") as PackedScene).instantiate()
	root.add_child(model)
	var bayang := model.get_node_or_null("Bayang")
	if bayang != null:
		bayang.free()
	var lengan := model.find_child("DR_Arm_L", true, false) as MeshInstance3D
	var pangkal := _relatif(lengan, model)
	var tangan := lengan.mesh
	var rapat := Gabung.rapatkan(model, [lengan])
	var baru := Node3D.new()
	baru.name = nama
	var badan := MeshInstance3D.new()
	badan.name = "Badan"
	badan.mesh = _sederhana(rapat.mesh, SASARAN)
	baru.add_child(badan)
	badan.owner = baru
	var l := MeshInstance3D.new()
	l.name = "Lengan"
	l.mesh = _sederhana(tangan, SASARAN_LENGAN)
	l.transform = pangkal
	baru.add_child(l)
	l.owner = baru
	var paket := PackedScene.new()
	paket.pack(baru)
	var galat := ResourceSaver.save(paket, HASIL + nama + ".scn", ResourceSaver.FLAG_COMPRESS)
	print("WARGA %s galat %d badan %d lengan %d ukuran %d" % [nama, galat, badan.mesh.get_faces().size() / 3, l.mesh.get_faces().size() / 3, FileAccess.get_file_as_bytes(HASIL + nama + ".scn").size()])
	model.queue_free()
	baru.queue_free()

func _relatif(n: Node3D, akar: Node3D) -> Transform3D:
	var t := n.transform
	var p := n.get_parent()
	while p != akar:
		t = (p as Node3D).transform * t
		p = p.get_parent()
	return t

func _sederhana(mesh: Mesh, sasaran: int) -> ArrayMesh:
	var arr := mesh.surface_get_arrays(0)
	var im := ImporterMesh.new()
	im.add_surface(Mesh.PRIMITIVE_TRIANGLES, arr)
	im.generate_lods(25.0, 60.0, [])
	var urut: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
	for k in im.get_surface_lod_count(0):
		var coba := im.get_surface_lod_indices(0, k)
		if coba.size() / 3 < sasaran / 2:
			break
		urut = coba
		if urut.size() / 3 <= sasaran:
			break
	return _padatkan(arr, urut)

func _padatkan(arr: Array, urut: PackedInt32Array) -> ArrayMesh:
	var peta := {}
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var u := PackedVector2Array()
	var w := PackedVector2Array()
	var idx := PackedInt32Array()
	for i in urut:
		if not peta.has(i):
			peta[i] = v.size()
			v.append(arr[Mesh.ARRAY_VERTEX][i])
			n.append(arr[Mesh.ARRAY_NORMAL][i])
			c.append(arr[Mesh.ARRAY_COLOR][i])
			u.append(arr[Mesh.ARRAY_TEX_UV][i])
			w.append(arr[Mesh.ARRAY_TEX_UV2][i])
		idx.append(peta[i])
	var isi := []
	isi.resize(Mesh.ARRAY_MAX)
	isi[Mesh.ARRAY_VERTEX] = v
	isi[Mesh.ARRAY_NORMAL] = n
	isi[Mesh.ARRAY_COLOR] = c
	isi[Mesh.ARRAY_TEX_UV] = u
	isi[Mesh.ARRAY_TEX_UV2] = w
	isi[Mesh.ARRAY_INDEX] = idx
	var hasil := ArrayMesh.new()
	hasil.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, isi)
	hasil.surface_set_material(0, load("res://assets/bahan/rutu.tres"))
	return hasil
