extends SceneTree

enum { KULIT, BAJU, AKSEN, CELANA, RAMBUT, PITA, ALAS, KAUS_KAKI }

var _pilah := {}

func _initialize() -> void:
	DirAccess.make_dir_recursive_absolute(Warga.FOLDER)
	for id: String in Warga.ORANG:
		var d: Dictionary = Warga.ORANG[id]
		var asal := (load(TubuhMurid.jalur(d["tubuh"])) as PackedScene).instantiate()
		var isi := _mesh(d, (asal.get_node("Rangka/Badan") as MeshInstance3D).mesh as ArrayMesh)
		asal.free()
		if isi.is_empty():
			printerr("Jalankan dengan layar (xvfb-run) dan --rendering-driver opengl3, bukan --headless")
			quit(1)
			return
		var r := Resource.new()
		for k: String in isi:
			r.set_meta(k, isi[k])
		var topi := _perlengkapan(d)
		if topi != null:
			r.set_meta("topi", topi)
		if d.has("sarung"):
			r.set_meta("kain", _kain(d))
		print("%s %s" % [id, error_string(ResourceSaver.save(r, Warga.jalur(id), ResourceSaver.FLAG_COMPRESS))])
	quit()

func _golongan(tulang: String, c: Color, y: float, sabuk: Vector2) -> int:
	if c.h > 0.05 and c.h < 0.1 and c.s > 0.28 and c.s < 0.56 and c.v > 0.55:
		return KULIT
	var putih := c.s < 0.12 and c.v > 0.7
	if tulang == "Head" or tulang == "Neck" or tulang.begins_with("Rambut") or tulang.begins_with("Kerudung"):
		if c.v < 0.34 or (c.h > 0.02 and c.h < 0.08 and c.s > 0.3 and c.v < 0.5):
			return RAMBUT
		return PITA if tulang.begins_with("Rambut") or putih or tulang == "Head" else AKSEN
	if tulang.ends_with("Foot"):
		return ALAS
	if tulang.begins_with("Rok") or tulang.ends_with("UpperLeg"):
		return CELANA
	if tulang.ends_with("LowerLeg"):
		return KAUS_KAKI if putih else CELANA
	if tulang.ends_with("LowerArm") and not putih:
		return AKSEN
	if putih and c.r > c.b + 0.012:
		return PITA
	if tulang == "Hips" or tulang == "Spine":
		if y <= sabuk.y and (c.v < 0.22 or (c.h > 0.09 and c.h < 0.16 and c.s > 0.5)):
			return AKSEN
		if y < sabuk.x or (y <= sabuk.y and not putih):
			return CELANA
	return BAJU

func _pilah_tubuh(id: String) -> Dictionary:
	if _pilah.has(id):
		return _pilah[id]
	var asal := (load(TubuhMurid.jalur(id)) as PackedScene).instantiate()
	var rangka := asal.get_node("Rangka") as Skeleton3D
	var mi := rangka.get_node("Badan") as MeshInstance3D
	var isi := mi.mesh.surface_get_arrays(0)
	var titik: PackedVector3Array = isi[Mesh.ARRAY_VERTEX]
	var warna: PackedColorArray = isi[Mesh.ARRAY_COLOR]
	var ikut: PackedInt32Array = isi[Mesh.ARRAY_BONES]
	var bobot: PackedFloat32Array = isi[Mesh.ARRAY_WEIGHTS]
	var per := ikut.size() / titik.size()
	var tulang: Array[String] = []
	for b in mi.skin.get_bind_count():
		var n := String(mi.skin.get_bind_name(b))
		tulang.append(n if n != "" else rangka.get_bone_name(mi.skin.get_bind_bone(b)))
	var utama := PackedInt32Array()
	utama.resize(titik.size())
	var sabuk := Vector2(INF, -INF)
	for i in titik.size():
		var paling := 0
		for q in range(1, per):
			if bobot[i * per + q] > bobot[i * per + paling]:
				paling = q
		utama[i] = ikut[i * per + paling]
		if warna[i].v < 0.22 and tulang[utama[i]] == "Hips":
			sabuk = Vector2(minf(sabuk.x, titik[i].y), maxf(sabuk.y, titik[i].y))
	var golongan := PackedByteArray()
	golongan.resize(titik.size())
	var terang := PackedFloat32Array()
	terang.resize(titik.size())
	var puncak := PackedFloat32Array([1, 1, 0, 0, 0, 0, 1, 1])
	for i in titik.size():
		var g := _golongan(tulang[utama[i]], warna[i], titik[i].y, sabuk)
		golongan[i] = g
		terang[i] = warna[i].get_luminance()
		if g == CELANA or g == RAMBUT or g == PITA:
			puncak[g] = maxf(puncak[g], terang[i])
	for i in titik.size():
		match golongan[i]:
			CELANA, PITA:
				terang[i] = clampf(terang[i] / puncak[golongan[i]] * 1.05, 0.62, 1.05)
			RAMBUT:
				terang[i] = clampf(terang[i] / puncak[RAMBUT] * 1.5, 0.72, 1.3)
			BAJU:
				terang[i] = clampf(terang[i] * 1.08, 0.7, 1.0) if warna[i].s < 0.12 and warna[i].v > 0.6 else 0.9
			ALAS:
				terang[i] = 0.78 if terang[i] > 0.5 else 1.0
			_:
				terang[i] = 1.0
	var kepala := rangka.get_bone_global_rest(rangka.find_bone("Head")).origin
	_pilah[id] = {"golongan": golongan, "terang": terang, "titik": titik, "kepala": kepala}
	asal.free()
	return _pilah[id]

func _kulit_kaki(isi: Dictionary, warna: PackedByteArray, geser: int, jarak: int) -> Color:
	var g: PackedByteArray = isi["golongan"]
	var i := g.find(KULIT)
	return Color8(warna[i * jarak + geser], warna[i * jarak + geser + 1], warna[i * jarak + geser + 2])

func _mesh(d: Dictionary, asal: ArrayMesh) -> Dictionary:
	var muka: Array = asal.get("_surfaces")
	if muka.is_empty() or not (muka[0] as Dictionary).has("attribute_data"):
		return {}
	var isi := _pilah_tubuh(d["tubuh"])
	var s: Dictionary = (muka[0] as Dictionary).duplicate()
	var warna: PackedByteArray = s["attribute_data"]
	var jumlah: int = s["vertex_count"]
	var bentuk: int = s["format"]
	var jarak := RenderingServer.mesh_surface_get_format_attribute_stride(bentuk, jumlah)
	var geser := RenderingServer.mesh_surface_get_format_offset(bentuk, jumlah, Mesh.ARRAY_COLOR)
	var golongan: PackedByteArray = isi["golongan"]
	var terang: PackedFloat32Array = isi["terang"]
	var cat: Array[Color] = [Color.WHITE]
	for n: String in ["baju", "aksen", "celana", "rambut", "pita", "alas"]:
		cat.append(Color(d.get(n, d["aksen"])))
	cat.append(_kulit_kaki(isi, warna, geser, jarak))
	for i in jumlah:
		var g := golongan[i]
		if g == KULIT:
			continue
		var c := cat[g]
		var t := terang[i] * 255.0
		var di := i * jarak + geser
		warna[di] = mini(int(c.r * t), 255)
		warna[di + 1] = mini(int(c.g * t), 255)
		warna[di + 2] = mini(int(c.b * t), 255)
	var hasil := {"warna": warna}
	if d.has("topi"):
		hasil["titik"] = _ratakan_rambut(s["vertex_data"], isi, String(d["topi"]), bentuk, jumlah)
	return hasil

func _batas_topi(topi: String) -> float:
	return {"peci": 0.56, "kapten": 0.56, "caping": 0.5, "udeng": 0.6, "ikat": 9.0}[topi]

func _ratakan_rambut(data: PackedByteArray, isi: Dictionary, topi: String, bentuk: int, jumlah: int) -> PackedByteArray:
	var golongan: PackedByteArray = isi["golongan"]
	var titik: PackedVector3Array = isi["titik"]
	var kepala: Vector3 = isi["kepala"]
	var batas := kepala.y + _batas_topi(topi)
	var jarak := RenderingServer.mesh_surface_get_format_vertex_stride(bentuk, jumlah)
	for i in jumlah:
		if golongan[i] != RAMBUT or titik[i].y <= batas:
			continue
		var v := titik[i]
		var u := clampf((v.y - batas) / 0.2, 0.0, 1.0)
		var tepi := Vector2(v.x, v.z)
		tepi = tepi.limit_length(lerpf(0.4, 0.3, u))
		data.encode_float(i * jarak, tepi.x)
		data.encode_float(i * jarak + 4, batas + (v.y - batas) * 0.3)
		data.encode_float(i * jarak + 8, tepi.y)
	return data

func _perlengkapan(d: Dictionary) -> ArrayMesh:
	var st := Rakit.baru()
	var ada := true
	var t := Transform3D(Basis(Vector3.RIGHT, -0.06), Vector3(0, 0.5, -0.01))
	match String(d.get("topi", "")):
		"peci":
			Rakit.putar(st, t, [Vector2(0.415, -0.01), Vector2(0.43, 0.0), Vector2(0.43, 0.02), Vector2(0.422, 0.05), Vector2(0.385, 0.25), Vector2(0.368, 0.278), Vector2(0.33, 0.292), Vector2(0.0, 0.296)], 32, Color("1d1d24"))
		"kapten":
			Rakit.putar(st, t, [Vector2(0.43, -0.02), Vector2(0.445, 0.0), Vector2(0.445, 0.13)], 32, Color("1e293b"))
			Rakit.putar(st, t, [Vector2(0.445, 0.125), Vector2(0.5, 0.17), Vector2(0.535, 0.23), Vector2(0.52, 0.28), Vector2(0.45, 0.315), Vector2(0.25, 0.335), Vector2(0.0, 0.34)], 32, Color("f8f8f4"))
			Rakit.putar(st, t, [Vector2(0.446, 0.02), Vector2(0.456, 0.03), Vector2(0.446, 0.045)], 32, Color("d4a017"))
			Rakit.kotak_halus(st, Transform3D(Basis(Vector3.RIGHT, 0.32), Vector3(0, 0.49, 0.46)), Vector3(0.56, 0.035, 0.24), Color("0f172a"), 0.017, 3)
			Rakit.kotak_halus(st, Transform3D(Basis(Vector3.RIGHT, -0.12), Vector3(0, 0.605, 0.44)), Vector3(0.12, 0.11, 0.035), Color("d4a017"), 0.017, 3)
		"caping":
			t.origin.y = 0.56
			Rakit.putar(st, t, [Vector2(0.0, 0.33), Vector2(0.36, 0.13), Vector2(0.72, -0.035), Vector2(0.74, -0.05)], 32, Color("b98f4b"))
			Rakit.putar(st, t, [Vector2(0.74, -0.05), Vector2(0.755, -0.035), Vector2(0.74, -0.015), Vector2(0.55, 0.075), Vector2(0.36, 0.17), Vector2(0.16, 0.3), Vector2(0.06, 0.36), Vector2(0.0, 0.375)], 32, Color("dcb970"))
			for r: Vector2 in [Vector2(0.55, 0.075), Vector2(0.36, 0.17)]:
				Rakit.putar(st, t, [r + Vector2(0.012, -0.012), r + Vector2(0.008, 0.012), r + Vector2(-0.016, 0.012)], 32, Color("c39a52"))
		"udeng", "ikat":
			var w := Color("f4efe2") if d["topi"] == "udeng" else Color("dc2626")
			var lebar := 0.0 if d["topi"] == "udeng" else 0.036
			t.origin.y = 0.52 if d["topi"] == "udeng" else 0.545
			Rakit.putar(st, t, [Vector2(0.425 + lebar, -0.01), Vector2(0.445 + lebar, 0.0), Vector2(0.447 + lebar, 0.045), Vector2(0.432 + lebar, 0.09), Vector2(0.4 + lebar, 0.1)], 32, w)
			if d["topi"] == "udeng":
				Rakit.putar(st, t, [Vector2(0.44, 0.1), Vector2(0.43, 0.17), Vector2(0.37, 0.23), Vector2(0.2, 0.265), Vector2(0.0, 0.27)], 32, w.darkened(0.06))
				Rakit.putar(st, t, [Vector2(0.45, 0.03), Vector2(0.458, 0.04), Vector2(0.45, 0.055)], 32, Color("c9a227"))
				Rakit.gumpal(st, Vector3(0, 0.66, 0.42), Vector3(0.06, 0.11, 0.045), Color("c9a227"), RandomNumberGenerator.new(), 8, 12)
			else:
				Rakit.gumpal(st, Vector3(0.12, 0.56, -0.48), Vector3(0.06, 0.06, 0.05), w, RandomNumberGenerator.new(), 8, 12)
				for s: float in [-1.0, 1.0]:
					Rakit.kotak_halus(st, Transform3D(Basis(Vector3.BACK, 0.35 * s) * Basis(Vector3.RIGHT, 0.25), Vector3(0.12 + 0.05 * s, 0.44, -0.51)), Vector3(0.07, 0.2, 0.02), w.darkened(0.08), 0.01, 2)
		_:
			ada = false
	if d.get("kumis", false):
		ada = true
		for s: float in [-1.0, 1.0]:
			Rakit.gumpal(st, Vector3(s * 0.062, 0.185, 0.375), Vector3(0.075, 0.024, 0.028), Color(d["rambut"]).lightened(0.25), RandomNumberGenerator.new(), 8, 12)
	if not ada:
		return null
	var hasil := Rakit.selesai(st)
	return hasil

func _kain(d: Dictionary) -> ArrayMesh:
	var st := Rakit.baru()
	var w := Color(d["sarung"])
	var t := Transform3D(Basis().scaled(Vector3(1.0, 1.0, 0.82)), Vector3(0, 0, 0.0))
	Rakit.putar(st, t, [Vector2(0.27, -0.47), Vector2(0.292, -0.475), Vector2(0.296, -0.45), Vector2(0.3, -0.2), Vector2(0.298, -0.02), Vector2(0.285, 0.1), Vector2(0.272, 0.14), Vector2(0.255, 0.145)], 28, w)
	for y: float in [-0.4, -0.35]:
		Rakit.putar(st, t, [Vector2(0.296, y - 0.012), Vector2(0.305, y), Vector2(0.297, y + 0.012)], 28, w.lightened(0.5))
	Rakit.kotak_halus(st, Transform3D(Basis(), Vector3(0.05, -0.16, 0.243)), Vector3(0.11, 0.58, 0.02), w.lightened(0.08), 0.01, 2)
	var hasil := Rakit.selesai(st)
	return hasil
