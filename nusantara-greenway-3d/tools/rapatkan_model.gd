extends SceneTree

const TUJUAN := "res://assets/models/rapat/"
const KASAR_BAYANG := 0.07
const SUSUT_BAYANG := 0.03

var bahan: ShaderMaterial

func _process(_dt: float) -> bool:
	bahan = ShaderMaterial.new()
	bahan.shader = load("res://assets/bahan/rutu.gdshader")
	ResourceSaver.save(bahan, "res://assets/bahan/rutu.tres")
	bahan = load("res://assets/bahan/rutu.tres")
	var folder: String = OS.get_cmdline_user_args()[0]
	for berkas in DirAccess.get_files_at(folder):
		if berkas.ends_with(".glb"):
			_rapatkan(folder.path_join(berkas), berkas.get_basename())
	return true

func _rapatkan(asal: String, nama: String) -> void:
	var dok := GLTFDocument.new()
	var keadaan := GLTFState.new()
	if dok.append_from_file(asal, keadaan) != OK:
		push_error("GLB tidak terbaca: " + asal)
		return
	var akar := dok.generate_scene(keadaan) as Node3D
	root.add_child(akar)
	akar.name = nama
	var baru := Node3D.new()
	baru.name = nama
	_salin(akar, baru, baru)
	var bayang := MeshInstance3D.new()
	bayang.name = "Bayang"
	bayang.mesh = _bayang(akar)
	bayang.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	baru.add_child(bayang)
	bayang.owner = baru
	var paket := PackedScene.new()
	paket.pack(baru)
	var galat := ResourceSaver.save(paket, TUJUAN + nama + ".scn", ResourceSaver.FLAG_COMPRESS)
	print("RAPAT ", nama, " galat ", galat, " ukuran ", FileAccess.get_file_as_bytes(TUJUAN + nama + ".scn").size())
	akar.queue_free()
	baru.queue_free()

func _bayang(akar: Node3D) -> ArrayMesh:
	var v := PackedVector3Array()
	var idx := PackedInt32Array()
	for mi: MeshInstance3D in akar.find_children("*", "MeshInstance3D", true, false):
		var t := mi.transform
		var p := mi.get_parent()
		while p != akar:
			t = (p as Node3D).transform * t
			p = p.get_parent()
		for s in mi.mesh.get_surface_count():
			var arr := mi.mesh.surface_get_arrays(s)
			var titik: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
			var i: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
			var arah: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]
			var satuan := {}
			var peta := PackedInt32Array()
			for n in titik.size():
				var q := t * titik[n] - (t.basis * arah[n]).normalized() * SUSUT_BAYANG
				var kunci := q.snapped(Vector3.ONE * KASAR_BAYANG)
				if not satuan.has(kunci):
					satuan[kunci] = v.size()
					v.append(q)
				peta.append(satuan[kunci])
			for k in range(0, i.size(), 3):
				var a := peta[i[k]]
				var b := peta[i[k + 1]]
				var c := peta[i[k + 2]]
				if a != b and b != c and a != c:
					idx.append_array([a, b, c])
	var arr2 := []
	arr2.resize(Mesh.ARRAY_MAX)
	arr2[Mesh.ARRAY_VERTEX] = v
	arr2[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr2)
	print("  bayang segitiga ", idx.size() / 3)
	return m

func _salin(dari: Node, ke: Node, pemilik: Node) -> void:
	for a in dari.get_children():
		if not (a is Node3D) or a.name == "DR_Siluet":
			continue
		var n: Node3D
		if a is MeshInstance3D:
			var mi := MeshInstance3D.new()
			mi.mesh = _gabung(a as MeshInstance3D)
			n = mi
		else:
			n = Node3D.new()
		n.name = a.name
		n.transform = (a as Node3D).transform
		ke.add_child(n)
		n.owner = pemilik
		_salin(a, n, pemilik)

func _gabung(mi: MeshInstance3D) -> Mesh:
	var v := PackedVector3Array()
	var nr := PackedVector3Array()
	var w := PackedColorArray()
	var uv := PackedVector2Array()
	var uv2 := PackedVector2Array()
	var idx := PackedInt32Array()
	var im := ImporterMesh.new()
	var rem: Array = []
	for s in mi.mesh.get_surface_count():
		var arr := mi.mesh.surface_get_arrays(s)
		var m := mi.mesh.surface_get_material(s) as StandardMaterial3D
		if m.resource_name == "MAT_Taillight":
			rem.append([arr, m])
			continue
		var c: Color = m.albedo_color
		var titik: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
		var dasar := v.size()
		v.append_array(titik)
		nr.append_array(arr[Mesh.ARRAY_NORMAL])
		var pancar := m.emission_energy_multiplier if m.emission_enabled else 0.0
		for i in titik.size():
			w.append(c)
			uv.append(Vector2(m.roughness, m.metallic))
			uv2.append(Vector2(pancar, 0.0))
		if arr[Mesh.ARRAY_INDEX] != null:
			for i: int in arr[Mesh.ARRAY_INDEX]:
				idx.append(dasar + i)
		else:
			for i in titik.size():
				idx.append(dasar + i)
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = v
	a[Mesh.ARRAY_NORMAL] = nr
	a[Mesh.ARRAY_COLOR] = w
	a[Mesh.ARRAY_TEX_UV] = uv
	a[Mesh.ARRAY_TEX_UV2] = uv2
	a[Mesh.ARRAY_INDEX] = idx
	im.add_surface(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, bahan)
	for r in rem:
		var ar: Array = r[0]
		var bersih := []
		bersih.resize(Mesh.ARRAY_MAX)
		bersih[Mesh.ARRAY_VERTEX] = ar[Mesh.ARRAY_VERTEX]
		bersih[Mesh.ARRAY_NORMAL] = ar[Mesh.ARRAY_NORMAL]
		bersih[Mesh.ARRAY_INDEX] = ar[Mesh.ARRAY_INDEX]
		var mr := StandardMaterial3D.new()
		mr.resource_name = "MAT_Taillight"
		mr.albedo_color = (r[1] as StandardMaterial3D).albedo_color
		mr.roughness = 0.25
		mr.emission_enabled = true
		mr.emission = (r[1] as StandardMaterial3D).emission
		im.add_surface(Mesh.PRIMITIVE_TRIANGLES, bersih, [], {}, mr)
	im.generate_lods(25.0, 60.0, [])
	print("  ", mi.name, " lod ", im.get_surface_lod_count(0), " dari ", idx.size() / 3, " ke ", im.get_surface_lod_indices(0, im.get_surface_lod_count(0) - 1).size() / 3 if im.get_surface_lod_count(0) > 0 else -1)
	return im.get_mesh()
