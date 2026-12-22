class_name Gabung
extends RefCounted

static var _satu_sisi: ShaderMaterial
static var _dua_sisi: ShaderMaterial

static func bahan(dua_sisi := false) -> ShaderMaterial:
	if _satu_sisi == null:
		_satu_sisi = load("res://assets/bahan/rutu.tres")
		var s := Shader.new()
		s.code = _satu_sisi.shader.code.replace("specular_schlick_ggx;", "specular_schlick_ggx, cull_disabled;")
		_dua_sisi = ShaderMaterial.new()
		_dua_sisi.shader = s
	return _dua_sisi if dua_sisi else _satu_sisi

static func _polos(m: Material) -> bool:
	if m is ShaderMaterial:
		return (m as ShaderMaterial).shader == bahan().shader
	var s := m as StandardMaterial3D
	if s == null:
		return false
	return s.transparency == BaseMaterial3D.TRANSPARENCY_DISABLED and s.albedo_texture == null and s.normal_texture == null and s.shading_mode != BaseMaterial3D.SHADING_MODE_UNSHADED and s.billboard_mode == BaseMaterial3D.BILLBOARD_DISABLED

static func rapatkan(akar: Node3D, kecuali: Array = []) -> MeshInstance3D:
	var sumber: Array[MeshInstance3D] = []
	_cari(akar, kecuali, sumber)
	var isi := [_kosong(), _kosong()]
	var dipakai: Array[MeshInstance3D] = []
	for mi in sumber:
		var semua := true
		for s in mi.mesh.get_surface_count():
			semua = semua and _polos(mi.get_active_material(s))
		if not semua:
			continue
		var t := mi.transform
		var induk := mi.get_parent()
		while induk != akar:
			t = (induk as Node3D).transform * t
			induk = induk.get_parent()
		for s in mi.mesh.get_surface_count():
			_tambah(isi, mi.mesh.surface_get_arrays(s), mi.get_active_material(s), t)
		dipakai.append(mi)
	var mesh := ArrayMesh.new()
	for k in 2:
		var a: Dictionary = isi[k]
		if (a["v"] as PackedVector3Array).is_empty():
			continue
		var arr := []
		arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX] = a["v"]
		arr[Mesh.ARRAY_NORMAL] = a["n"]
		arr[Mesh.ARRAY_COLOR] = a["c"]
		arr[Mesh.ARRAY_TEX_UV] = a["u"]
		arr[Mesh.ARRAY_TEX_UV2] = a["w"]
		arr[Mesh.ARRAY_INDEX] = a["i"]
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
		mesh.surface_set_material(mesh.get_surface_count() - 1, bahan(k == 1))
	if mesh.get_surface_count() == 0:
		return null
	for mi in dipakai:
		if mi.get_child_count() == 0:
			mi.get_parent().remove_child(mi)
			mi.queue_free()
		else:
			mi.mesh = null
	var hasil := MeshInstance3D.new()
	hasil.name = "Rapat"
	hasil.mesh = mesh
	akar.add_child(hasil)
	return hasil

static func _kosong() -> Dictionary:
	return {"v": PackedVector3Array(), "n": PackedVector3Array(), "c": PackedColorArray(), "u": PackedVector2Array(), "w": PackedVector2Array(), "i": PackedInt32Array()}

static func _cari(n: Node, kecuali: Array, hasil: Array[MeshInstance3D]) -> void:
	for c in n.get_children():
		if c in kecuali or not (c is Node3D) or not (c as Node3D).visible:
			continue
		if c is MeshInstance3D and (c as MeshInstance3D).mesh != null and (c as MeshInstance3D).cast_shadow != GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			hasil.append(c)
		_cari(c, kecuali, hasil)

static func _tambah(isi: Array, arr: Array, m: Material, t: Transform3D) -> void:
	var std := m as StandardMaterial3D
	var a: Dictionary = isi[1 if std != null and std.cull_mode == BaseMaterial3D.CULL_DISABLED else 0]
	var v: PackedVector3Array = a["v"]
	var n: PackedVector3Array = a["n"]
	var c: PackedColorArray = a["c"]
	var u: PackedVector2Array = a["u"]
	var w: PackedVector2Array = a["w"]
	var idx: PackedInt32Array = a["i"]
	var dasar := v.size()
	var titik: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	var normal: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]
	var jumlah := titik.size()
	v.append_array(t * titik)
	var tn := Transform3D(t.basis.inverse().transposed(), Vector3.ZERO)
	var putar := tn * normal
	for i in jumlah:
		putar[i] = putar[i].normalized()
	n.append_array(putar)
	var warna: PackedColorArray = arr[Mesh.ARRAY_COLOR] if arr[Mesh.ARRAY_COLOR] != null else PackedColorArray()
	if std != null:
		var isi_warna := PackedColorArray()
		isi_warna.resize(jumlah)
		isi_warna.fill(std.albedo_color)
		if std.vertex_color_use_as_albedo and warna.size() == jumlah:
			if std.albedo_color == Color.WHITE:
				isi_warna = warna
			else:
				for i in jumlah:
					isi_warna[i] = warna[i] * std.albedo_color
		c.append_array(isi_warna)
		var uv := PackedVector2Array()
		uv.resize(jumlah)
		uv.fill(Vector2(std.roughness, std.metallic))
		u.append_array(uv)
		uv.fill(Vector2(std.emission_energy_multiplier if std.emission_enabled else 0.0, 0.0))
		w.append_array(uv)
	else:
		c.append_array(warna)
		u.append_array(arr[Mesh.ARRAY_TEX_UV])
		w.append_array(arr[Mesh.ARRAY_TEX_UV2])
	if arr[Mesh.ARRAY_INDEX] != null:
		for i: int in arr[Mesh.ARRAY_INDEX]:
			idx.append(dasar + i)
	else:
		for i in jumlah:
			idx.append(dasar + i)
	a["v"] = v
	a["n"] = n
	a["c"] = c
	a["u"] = u
	a["w"] = w
	a["i"] = idx
