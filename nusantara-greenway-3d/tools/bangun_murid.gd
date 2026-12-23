extends SceneTree

const TUJUAN := "res://assets/models/rapat/murid_%s.scn"
const KASAR := {"MAT_kulit": 0.62, "MAT_kain": 0.82, "MAT_rambut": 0.5, "MAT_mata": 0.28, "MAT_iris": 0.28, "MAT_kulit_sepatu": 0.55, "MAT_mulut": 0.6}
const KASAR_BAYANG := 0.055
const HALUS := 1.0 / 2048.0
const LEMBUT := ["MAT_kulit", "MAT_kain", "MAT_rambut"]

func _process(_dt: float) -> bool:
	var folder: String = OS.get_cmdline_user_args()[0]
	for berkas in DirAccess.get_files_at(folder):
		if berkas.ends_with(".glb"):
			_bangun(folder.path_join(berkas), berkas.get_basename())
	return true

func _bangun(jalur: String, nama: String) -> void:
	var dok := GLTFDocument.new()
	var keadaan := GLTFState.new()
	if dok.append_from_file(jalur, keadaan) != OK:
		push_error("GLB tidak terbaca: " + jalur)
		return
	var asal := dok.generate_scene(keadaan)
	root.add_child(asal)
	var sk: Skeleton3D = asal.find_children("*", "Skeleton3D", true, false)[0]
	var akar := Node3D.new()
	akar.name = "Murid_" + nama
	var rangka := Skeleton3D.new()
	rangka.name = "Rangka"
	for i in sk.get_bone_count():
		rangka.add_bone("Tas" if String(sk.get_bone_name(i)).begins_with("Tas") else sk.get_bone_name(i))
	for i in sk.get_bone_count():
		rangka.set_bone_parent(i, sk.get_bone_parent(i))
		rangka.set_bone_rest(i, sk.get_bone_rest(i))
	rangka.reset_bone_poses()
	akar.add_child(rangka)
	rangka.owner = akar
	var kepala := rangka.find_bone("Head")
	var ke_kepala := rangka.get_bone_global_rest(kepala).affine_inverse()
	var tubuh: Array[MeshInstance3D] = []
	var muka: Array[MeshInstance3D] = []
	for mi: MeshInstance3D in asal.find_children("*", "MeshInstance3D", true, false):
		(muka if String(mi.name).begins_with("Wajah_") else tubuh).append(mi)
	var skin := Skin.new()
	for i in rangka.get_bone_count():
		skin.add_named_bind(rangka.get_bone_name(i), rangka.get_bone_global_rest(i).affine_inverse())
	var bahan: ShaderMaterial = load("res://assets/bahan/rutu.tres")
	var badan := MeshInstance3D.new()
	badan.name = "Badan"
	badan.mesh = _satukan(tubuh, sk, rangka, Transform3D.IDENTITY, true, bahan)
	badan.skin = skin
	rangka.add_child(badan)
	badan.owner = akar
	badan.skeleton = NodePath("..")
	badan.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var bayang := MeshInstance3D.new()
	bayang.name = "Bayang"
	bayang.mesh = _bayang(badan.mesh)
	bayang.skin = skin
	bayang.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	rangka.add_child(bayang)
	bayang.owner = akar
	bayang.skeleton = NodePath("..")
	var titik := BoneAttachment3D.new()
	titik.name = "Kepala"
	titik.bone_name = "Head"
	rangka.add_child(titik)
	titik.owner = akar
	for mi in muka:
		var w := MeshInstance3D.new()
		w.name = mi.name
		w.mesh = _satukan([mi], sk, rangka, ke_kepala, false, bahan)
		w.visible = String(mi.name) == "Wajah_santai"
		w.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		titik.add_child(w)
		w.owner = akar
	akar.set_meta("telapak", _telapak(badan.mesh, rangka))
	akar.set_meta("berrok", _pakai_tulang(badan.mesh, rangka.find_bone("Rok0B")))
	akar.set_meta("tinggi", badan.mesh.get_aabb().end.y)
	var paket := PackedScene.new()
	paket.pack(akar)
	var galat := ResourceSaver.save(paket, TUJUAN % nama, ResourceSaver.FLAG_COMPRESS)
	print("MURID %s galat %d segitiga %d titik %d telapak %s tinggi %.2f ukuran %d" % [nama, galat, badan.mesh.surface_get_array_index_len(0) / 3, badan.mesh.surface_get_array_len(0), akar.get_meta("telapak"), akar.get_meta("tinggi"), FileAccess.get_file_as_bytes(TUJUAN % nama).size()])
	asal.queue_free()
	akar.queue_free()

func _bayang(mesh: Mesh) -> ArrayMesh:
	var arr := mesh.surface_get_arrays(0)
	var titik: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	var urut: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
	var satuan := {}
	var peta := PackedInt32Array()
	var v := PackedVector3Array()
	var tl := PackedInt32Array()
	var bb := PackedFloat32Array()
	var idx := PackedInt32Array()
	for i in titik.size():
		var kunci := titik[i].snapped(Vector3.ONE * KASAR_BAYANG)
		if not satuan.has(kunci):
			satuan[kunci] = v.size()
			v.append(kunci)
			tl.append_array((arr[Mesh.ARRAY_BONES] as PackedInt32Array).slice(i * 4, i * 4 + 4))
			bb.append_array((arr[Mesh.ARRAY_WEIGHTS] as PackedFloat32Array).slice(i * 4, i * 4 + 4))
		peta.append(satuan[kunci])
	var ada := {}
	for k in range(0, urut.size(), 3):
		var a := peta[urut[k]]
		var b := peta[urut[k + 1]]
		var c := peta[urut[k + 2]]
		var kunci := Vector3i(mini(a, mini(b, c)), a + b + c, maxi(a, maxi(b, c)))
		if a != b and b != c and a != c and not ada.has(kunci):
			ada[kunci] = true
			idx.append_array([a, b, c])
	var isi := []
	isi.resize(Mesh.ARRAY_MAX)
	isi[Mesh.ARRAY_VERTEX] = v
	isi[Mesh.ARRAY_BONES] = tl
	isi[Mesh.ARRAY_WEIGHTS] = bb
	isi[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, isi)
	print("  bayang segitiga ", idx.size() / 3)
	return m

func _telapak(mesh: Mesh, rangka: Skeleton3D) -> Vector3:
	var arr := mesh.surface_get_arrays(0)
	var titik: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	var tulang: PackedInt32Array = arr[Mesh.ARRAY_BONES]
	var kaki := rangka.find_bone("LeftFoot")
	var z0 := INF
	var z1 := -INF
	var y0 := INF
	for i in titik.size():
		if tulang[i * 4] == kaki:
			y0 = minf(y0, titik[i].y)
	for i in titik.size():
		if tulang[i * 4] == kaki and titik[i].y < y0 + 0.02:
			z0 = minf(z0, titik[i].z)
			z1 = maxf(z1, titik[i].z)
	return Vector3(z0, y0, z1)

func _pakai_tulang(mesh: Mesh, tulang: int) -> bool:
	var arr := mesh.surface_get_arrays(0)
	var bobot: PackedFloat32Array = arr[Mesh.ARRAY_WEIGHTS]
	for i in bobot.size():
		if bobot[i] > 0.2 and arr[Mesh.ARRAY_BONES][i] == tulang:
			return true
	return false

func _satukan(sumber: Array[MeshInstance3D], sk: Skeleton3D, rangka: Skeleton3D, ubah: Transform3D, bertulang: bool, bahan: Material) -> ArrayMesh:
	var v := PackedVector3Array()
	var nr := PackedVector3Array()
	var w := PackedColorArray()
	var uv := PackedVector2Array()
	var uv2 := PackedVector2Array()
	var tl := PackedInt32Array()
	var bb := PackedFloat32Array()
	var idx := PackedInt32Array()
	for mi in sumber:
		for s in mi.mesh.get_surface_count():
			var arr := mi.mesh.surface_get_arrays(s)
			var titik: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
			var normal: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]
			var warna: PackedColorArray = arr[Mesh.ARRAY_COLOR]
			var nama_bahan := mi.mesh.surface_get_material(s).resource_name
			if not KASAR.has(nama_bahan):
				push_error("bahan tidak dikenal: " + nama_bahan)
			var dasar := v.size()
			var n_tulang: int = (arr[Mesh.ARRAY_BONES] as PackedInt32Array).size() / titik.size() if bertulang else 0
			for i in titik.size():
				v.append((ubah * titik[i]).snapped(Vector3.ONE * HALUS))
				nr.append((ubah.basis * normal[i]).normalized().snapped(Vector3.ONE / 96.0).normalized())
				var c := warna[i]
				c.a = 0.0 if nama_bahan == "MAT_iris" else 1.0
				w.append(c)
				uv.append(Vector2(KASAR[nama_bahan], 0.0))
				uv2.append(Vector2(0.0, 0.35 if nama_bahan in LEMBUT else 0.0))
				if bertulang:
					var isi := []
					for k in n_tulang:
						var b: float = arr[Mesh.ARRAY_WEIGHTS][i * n_tulang + k]
						if b > 0.0:
							var ikat: int = arr[Mesh.ARRAY_BONES][i * n_tulang + k]
							var nama_tulang := String(mi.skin.get_bind_name(ikat))
							isi.append([b, sk.find_bone(nama_tulang) if nama_tulang != "" else mi.skin.get_bind_bone(ikat)])
					isi.sort_custom(func(a: Array, z: Array) -> bool: return a[0] > z[0])
					var jumlah := 0.0
					for k in mini(isi.size(), 4):
						jumlah += isi[k][0]
					for k in 4:
						tl.append(isi[k][1] if k < isi.size() else 0)
						bb.append(roundf(isi[k][0] / jumlah * 128.0) / 128.0 if k < isi.size() else 0.0)
			for i: int in arr[Mesh.ARRAY_INDEX]:
				idx.append(dasar + i)
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = v
	a[Mesh.ARRAY_NORMAL] = nr
	a[Mesh.ARRAY_COLOR] = w
	a[Mesh.ARRAY_TEX_UV] = uv
	a[Mesh.ARRAY_TEX_UV2] = uv2
	a[Mesh.ARRAY_INDEX] = idx
	var pose := []
	if bertulang:
		a[Mesh.ARRAY_BONES] = tl
		a[Mesh.ARRAY_WEIGHTS] = bb
		for i in rangka.get_bone_count():
			pose.append(Transform3D.IDENTITY)
	var im := ImporterMesh.new()
	im.add_surface(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, bahan)
	im.generate_lods(25.0, 60.0, pose)
	return im.get_mesh()
