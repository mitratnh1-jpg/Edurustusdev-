extends SceneTree

const TUJUAN := "res://assets/models/rapat/murid_%s.scn"
const TERTUTUP := ["UpperLeg", "LowerLeg", "UpperArm", "LowerArm"]
const JAUH_KAIN := 0.16
const SELA_TEPI := 0.03
const MIRING := 0.9
const TEMBUS := 0.02
const CUKUP := 7
const PALING_RINGAN := 2400
const PENUH := 0.85
const CELANA_PANJANG := 0.2
const KAUS := Color(0.957, 0.957, 0.949)
const SISI_KAUS := 10
const KAUS_JARI: Array[float] = [0.052, 0.054, 0.056, 0.05, 0.044, 0.038, 0.03, 0.025]
const KAUS_MUNDUR: Array[float] = [-0.012, -0.012, -0.01, -0.016, -0.02, -0.02, -0.02, -0.02]
const PETAK := 0.05
const KEPALA := ["Head", "Neck"]
const JAUH_KEPALA := 0.3
const SELA_KEPALA := 0.025
const MASUK_KEPALA := 0.004
const ULANG_KEPALA := 8

func _initialize() -> void:
	for id: String in _daftar():
		_rapikan(id)
	quit()

func _daftar() -> Array[String]:
	var hasil: Array[String] = []
	for b in DirAccess.get_files_at("res://assets/models/rapat"):
		if b.begins_with("murid_") and b.ends_with(".scn"):
			hasil.append(b.trim_prefix("murid_").trim_suffix(".scn"))
	return hasil

static func kulit(c: Color) -> bool:
	return c.h > 0.05 and c.h < 0.1 and c.s > 0.28 and c.s < 0.56 and c.v > 0.55

static func pulau(titik: PackedVector3Array, urut: PackedInt32Array) -> PackedInt32Array:
	var induk := PackedInt32Array()
	var sama := {}
	for i in titik.size():
		if not sama.has(titik[i]):
			sama[titik[i]] = i
		induk.append(sama[titik[i]])
	var cari := func(a: int) -> int:
		while induk[a] != a:
			induk[a] = induk[induk[a]]
			a = induk[a]
		return a
	for k in range(0, urut.size(), 3):
		var a: int = cari.call(urut[k])
		for j in [1, 2]:
			induk[cari.call(urut[k + j])] = a
	for i in titik.size():
		induk[i] = cari.call(i)
	return induk

static func tersembunyi(mesh: ArrayMesh, rangka: Skeleton3D) -> PackedByteArray:
	var isi := mesh.surface_get_arrays(0)
	var titik: PackedVector3Array = isi[Mesh.ARRAY_VERTEX]
	var normal: PackedVector3Array = isi[Mesh.ARRAY_NORMAL]
	var warna: PackedColorArray = isi[Mesh.ARRAY_COLOR]
	var ikut: PackedInt32Array = isi[Mesh.ARRAY_BONES]
	var bobot: PackedFloat32Array = isi[Mesh.ARRAY_WEIGHTS]
	var urut: PackedInt32Array = isi[Mesh.ARRAY_INDEX]
	var grup := pulau(titik, urut)
	var kulit_grup := {}
	for i in titik.size():
		if kulit(warna[i]):
			kulit_grup[grup[i]] = int(kulit_grup.get(grup[i], 0)) + 1
	var dalam := PackedByteArray()
	dalam.resize(titik.size())
	var betis := PackedByteArray()
	betis.resize(titik.size())
	var ujung := INF
	var rok := false
	for i in titik.size():
		var tulang := _tulang(i, ikut, bobot, rangka)
		var kaus := tulang.ends_with("LowerLeg") and warna[i].s < 0.12 and warna[i].v > 0.7
		for n: String in TERTUTUP:
			if tulang.ends_with(n) and (int(kulit_grup.get(grup[i], 0)) > 40 or kaus):
				dalam[i] = 1
		rok = rok or tulang.begins_with("Rok")
		if tulang.ends_with("Leg"):
			betis[i] = 1
			if dalam[i] == 0:
				ujung = minf(ujung, titik[i].y)
	var petak := _petakkan(titik, urut, dalam)
	var tutup := PackedByteArray()
	tutup.resize(titik.size())
	var tampak: Array[Vector3] = []
	for i in titik.size():
		if dalam[i] == 0:
			continue
		var n := normal[i]
		var a := n.cross(Vector3.UP if absf(n.y) < 0.9 else Vector3.RIGHT).normalized()
		var b := n.cross(a)
		var kena := 0
		for q in 9:
			var arah := n if q == 8 else (n + (a * cos(TAU * q / 8.0) + b * sin(TAU * q / 8.0)) * MIRING).normalized()
			kena += int(_kena(petak, titik, urut, titik[i] - n * TEMBUS, titik[i] + arah * JAUH_KAIN) >= 0)
		if kena >= CUKUP:
			tutup[i] = 1
		else:
			tampak.append(titik[i])
	var isi_grup := {}
	for i in titik.size():
		if dalam[i] == 1 and kulit(warna[i]):
			var g: Vector2i = isi_grup.get(grup[i], Vector2i.ZERO)
			isi_grup[grup[i]] = g + Vector2i(1, tutup[i])
	for i in titik.size():
		var g: Vector2i = isi_grup.get(grup[i], Vector2i.ZERO)
		if dalam[i] == 1 and betis[i] == 1 and not rok and ujung < CELANA_PANJANG and titik[i].y > ujung + 0.06:
			tutup[i] = 1
		elif dalam[i] == 1 and g.x > 40 and float(g.y) / g.x > PENUH:
			tutup[i] = 1
		elif tutup[i] == 1:
			for p in tampak:
				if p.distance_squared_to(titik[i]) < SELA_TEPI * SELA_TEPI:
					tutup[i] = 0
					break
	return tutup

static func _tulang(i: int, ikut: PackedInt32Array, bobot: PackedFloat32Array, rangka: Skeleton3D) -> String:
	var paling := 0
	for q in range(1, 4):
		if bobot[i * 4 + q] > bobot[i * 4 + paling]:
			paling = q
	return rangka.get_bone_name(ikut[i * 4 + paling])

static func _petakkan(titik: PackedVector3Array, urut: PackedInt32Array, dalam: PackedByteArray) -> Dictionary:
	var petak := {}
	for k in range(0, urut.size(), 3):
		if dalam[urut[k]] == 0 and dalam[urut[k + 1]] == 0 and dalam[urut[k + 2]] == 0:
			var kotak := AABB(titik[urut[k]], Vector3.ZERO).expand(titik[urut[k + 1]]).expand(titik[urut[k + 2]])
			var awal := Vector3i((kotak.position / PETAK).floor())
			var akhir := Vector3i((kotak.end / PETAK).floor())
			for x in range(awal.x, akhir.x + 1):
				for y in range(awal.y, akhir.y + 1):
					for z in range(awal.z, akhir.z + 1):
						petak.get_or_add(Vector3i(x, y, z), PackedInt32Array()).append(k)
	return petak

static func kepala_tertutup(mesh: ArrayMesh, rangka: Skeleton3D) -> Dictionary:
	var isi := mesh.surface_get_arrays(0)
	var titik: PackedVector3Array = isi[Mesh.ARRAY_VERTEX]
	var normal: PackedVector3Array = isi[Mesh.ARRAY_NORMAL]
	var warna: PackedColorArray = isi[Mesh.ARRAY_COLOR]
	var ikut: PackedInt32Array = isi[Mesh.ARRAY_BONES]
	var bobot: PackedFloat32Array = isi[Mesh.ARRAY_WEIGHTS]
	var urut: PackedInt32Array = isi[Mesh.ARRAY_INDEX]
	var kulitnya := PackedByteArray()
	kulitnya.resize(titik.size())
	var penutup := PackedByteArray()
	penutup.resize(titik.size())
	for i in titik.size():
		kulitnya[i] = int(kulit(warna[i]))
		var tulang := _tulang(i, ikut, bobot, rangka)
		penutup[i] = int(tulang == "Head" or tulang.begins_with("Rambut") or tulang.begins_with("Kerudung"))
	var petak := _petakkan(titik, urut, kulitnya)
	var hasil := {}
	var tampak: Array[Vector3] = []
	for i in titik.size():
		if kulitnya[i] == 0:
			continue
		if _tulang(i, ikut, bobot, rangka) not in KEPALA:
			continue
		var n := normal[i]
		var a := n.cross(Vector3.UP if absf(n.y) < 0.9 else Vector3.RIGHT).normalized()
		var b := n.cross(a)
		var kena := 0
		var contoh := -1
		for q in 9:
			var arah := n if q == 8 else (n + (a * cos(TAU * q / 8.0) + b * sin(TAU * q / 8.0)) * MIRING).normalized()
			var k := _kena(petak, titik, urut, titik[i] - n * TEMBUS, titik[i] + arah * JAUH_KEPALA)
			if k >= 0:
				kena += 1
				if penutup[urut[k]] == 1:
					contoh = urut[k]
		if kena >= CUKUP and contoh >= 0:
			hasil[i] = contoh
		else:
			tampak.append(titik[i])
	for i: int in hasil.keys():
		for p in tampak:
			if p.distance_squared_to(titik[i]) < SELA_KEPALA * SELA_KEPALA:
				hasil.erase(i)
				break
	return hasil

static func _warnai_kepala(isi: Array, urut: PackedInt32Array, tertutup: Dictionary) -> PackedInt32Array:
	var jumlah := (isi[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
	var hasil := urut.duplicate()
	var asal := PackedInt32Array()
	var salinan := {}
	for k in range(0, urut.size(), 3):
		if not (tertutup.has(urut[k]) and tertutup.has(urut[k + 1]) and tertutup.has(urut[k + 2])):
			continue
		for j in 3:
			var i := urut[k + j]
			if not salinan.has(i):
				salinan[i] = jumlah + asal.size()
				asal.append(i)
			hasil[k + j] = salinan[i]
	for k in isi.size():
		if isi[k] == null or k == Mesh.ARRAY_INDEX:
			continue
		var per: int = isi[k].size() / jumlah
		var kolom: Variant = isi[k].duplicate()
		for i in asal:
			var dari: int = tertutup[i] if k in [Mesh.ARRAY_COLOR, Mesh.ARRAY_TEX_UV, Mesh.ARRAY_TEX_UV2] else i
			for q in per:
				kolom.append(isi[k][dari * per + q])
		isi[k] = kolom
	for n in asal.size():
		isi[Mesh.ARRAY_VERTEX][jumlah + n] -= isi[Mesh.ARRAY_NORMAL][jumlah + n] * MASUK_KEPALA
	return hasil

static func _kena(petak: Dictionary, titik: PackedVector3Array, urut: PackedInt32Array, dari: Vector3, ke: Vector3) -> int:
	var lalu := Vector3i.MAX
	var langkah := int(ceil(dari.distance_to(ke) / (PETAK * 0.25)))
	for n in langkah + 1:
		var sel := Vector3i((dari.lerp(ke, float(n) / langkah) / PETAK).floor())
		if sel == lalu:
			continue
		lalu = sel
		for k: int in petak.get(sel, PackedInt32Array()):
			if Geometry3D.segment_intersects_triangle(dari, ke, titik[urut[k]], titik[urut[k + 1]], titik[urut[k + 2]]) != null:
				return k
	return -1

static func _panjangkan_kaus(isi: Array, rangka: Skeleton3D) -> void:
	var uv := Vector2(0.82, 0.0)
	for s: String in TubuhMurid.SISI:
		var paha := rangka.find_bone(s + "UpperLeg")
		var betis := rangka.find_bone(s + "LowerLeg")
		var atas := rangka.get_bone_global_rest(paha).origin
		var dengkul := rangka.get_bone_global_rest(betis).origin
		var tinggi := [0.2, 0.245, lerpf(0.245, dengkul.y, 0.6), dengkul.y - 0.03, dengkul.y, dengkul.y + 0.03, lerpf(dengkul.y, atas.y, 0.5), atas.y - 0.06]
		var dasar: int = isi[Mesh.ARRAY_VERTEX].size()
		for r in tinggi.size():
			var y: float = tinggi[r]
			var bagi := smoothstep(dengkul.y - 0.04, dengkul.y + 0.04, y)
			for k in SISI_KAUS:
				var a := TAU * k / SISI_KAUS
				var n := Vector3(sin(a), 0, cos(a))
				isi[Mesh.ARRAY_VERTEX].append(Vector3(atas.x, y, KAUS_MUNDUR[r]) + n * KAUS_JARI[r])
				isi[Mesh.ARRAY_NORMAL].append(n)
				isi[Mesh.ARRAY_TANGENT].append_array(PackedFloat32Array([n.z, 0.0, -n.x, 1.0]))
				isi[Mesh.ARRAY_COLOR].append(KAUS)
				isi[Mesh.ARRAY_TEX_UV].append(uv)
				isi[Mesh.ARRAY_TEX_UV2].append(Vector2(0.0, 0.35))
				isi[Mesh.ARRAY_BONES].append_array(PackedInt32Array([betis, paha, 0, 0]))
				isi[Mesh.ARRAY_WEIGHTS].append_array(PackedFloat32Array([1.0 - bagi, bagi, 0.0, 0.0]))
				if r > 0:
					var p := dasar + (r - 1) * SISI_KAUS
					var q := (k + 1) % SISI_KAUS
					isi[Mesh.ARRAY_INDEX].append_array(PackedInt32Array([p + k, p + k + SISI_KAUS, p + q, p + q, p + k + SISI_KAUS, p + q + SISI_KAUS]))

static func _padatkan(isi: Array, urut: PackedInt32Array) -> Array:
	var jumlah := (isi[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
	var peta := PackedInt32Array()
	peta.resize(jumlah)
	peta.fill(-1)
	var asal := PackedInt32Array()
	var ganti := PackedInt32Array()
	for i in urut:
		if peta[i] < 0:
			peta[i] = asal.size()
			asal.append(i)
		ganti.append(peta[i])
	var hasil := isi.duplicate()
	for k in isi.size():
		if isi[k] == null or k == Mesh.ARRAY_INDEX:
			continue
		var per: int = isi[k].size() / jumlah
		var kolom: Variant = isi[k].duplicate()
		kolom.resize(asal.size() * per)
		for n in asal.size():
			for q in per:
				kolom[n * per + q] = isi[k][asal[n] * per + q]
		hasil[k] = kolom
	hasil[Mesh.ARRAY_INDEX] = ganti
	return hasil

func _tepi_rok(isi: Array, rangka: Skeleton3D) -> PackedVector2Array:
	var titik: PackedVector3Array = isi[Mesh.ARRAY_VERTEX]
	var ikut: PackedInt32Array = isi[Mesh.ARRAY_BONES]
	var bobot: PackedFloat32Array = isi[Mesh.ARRAY_WEIGHTS]
	var hasil := PackedVector2Array()
	for n in TubuhMurid.ARAH_ROK:
		var tulang := rangka.find_bone("Rok%dB" % n)
		var f := TAU * float(n) / float(TubuhMurid.ARAH_ROK)
		var tepi := Vector2(0.0, INF)
		for i in titik.size():
			for q in 4:
				if ikut[i * 4 + q] == tulang and bobot[i * 4 + q] > 0.5:
					tepi = Vector2(maxf(tepi.x, titik[i].x * sin(f) + titik[i].z * cos(f)), minf(tepi.y, titik[i].y))
		if tepi.y == INF:
			return PackedVector2Array()
		hasil.append(tepi)
	return hasil

func _rapikan(id: String) -> void:
	var akar := (load(TUJUAN % id) as PackedScene).instantiate()
	var rangka := akar.get_node("Rangka") as Skeleton3D
	var badan := rangka.get_node("Badan") as MeshInstance3D
	var tutup := tersembunyi(badan.mesh, rangka)
	var isi := badan.mesh.surface_get_arrays(0)
	var urut: PackedInt32Array = isi[Mesh.ARRAY_INDEX]
	var baru := PackedInt32Array()
	for k in range(0, urut.size(), 3):
		if tutup[urut[k]] == 0 or tutup[urut[k + 1]] == 0 or tutup[urut[k + 2]] == 0:
			baru.append_array(urut.slice(k, k + 3))
	if akar.has_meta("rapi"):
		print("%s sudah rapi" % id)
		akar.free()
		return
	var tepi := _tepi_rok(isi, rangka)
	var kepala := 0
	for ulang in ULANG_KEPALA:
		var sementara := ArrayMesh.new()
		isi[Mesh.ARRAY_INDEX] = baru
		sementara.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, isi)
		var sebelum := (isi[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
		baru = _warnai_kepala(isi, baru, kepala_tertutup(sementara, rangka))
		var tambah := (isi[Mesh.ARRAY_VERTEX] as PackedVector3Array).size() - sebelum
		kepala += tambah
		if tambah == 0:
			break
	isi = _padatkan(isi, baru)
	akar.set_meta("rapi", true)
	if not tepi.is_empty():
		_panjangkan_kaus(isi, rangka)
		akar.set_meta("tepi_rok", tepi)
	var pose := []
	for i in rangka.get_bone_count():
		pose.append(Transform3D.IDENTITY)
	var im := ImporterMesh.new()
	im.add_surface(Mesh.PRIMITIVE_TRIANGLES, isi, [], {}, badan.mesh.surface_get_material(0))
	im.generate_lods(25.0, 60.0, pose)
	var ringan := {}
	for n in im.get_surface_lod_count(0):
		var muka := im.get_surface_lod_indices(0, n)
		if muka.size() / 3 >= PALING_RINGAN:
			ringan[im.get_surface_lod_size(0, n)] = muka
	im.clear()
	im.add_surface(Mesh.PRIMITIVE_TRIANGLES, isi, [], ringan, badan.mesh.surface_get_material(0))
	badan.mesh = im.get_mesh()
	var paket := PackedScene.new()
	paket.pack(akar)
	var galat := ResourceSaver.save(paket, TUJUAN % id, ResourceSaver.FLAG_COMPRESS)
	print("%s %s kulit kepala tertutup %d, segitiga %d menjadi %d, titik %d" % [id, error_string(galat), kepala, urut.size() / 3, baru.size() / 3, badan.mesh.surface_get_array_len(0)])
	akar.free()
