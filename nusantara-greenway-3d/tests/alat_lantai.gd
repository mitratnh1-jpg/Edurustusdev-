extends SceneTree

const SEL := 0.6
const LAPIS_UJI := 1 << 19

var main: Node3D
var gagal := 0
var ke := 0
var frame := 0
var babak_uji: Array = []
var lantai := {}
var badan_uji: Array[StaticBody3D] = []
var mask := 1 | (1 << 5) | (1 << (Penghalang.LAPIS - 1))
var jari_muat := 0.36
var maks_lantai := {"pulau": 26000}
var wajar: Array = []

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _buka_dunia() -> void:
	var b: String = babak_uji[ke]
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "pulau" if b.begins_with("bawah") else b, "xp": 321, "koin": 0, "adegan": ["kampung.peta_tua", "kampung.sambut", "kampung.penutup"], "artefak": ["keping_prasasti", "keping_air"], "karakter": "kira"}))
	f.close()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	frame = 0

func _bab_bawah(b: String) -> BabBawah:
	return {"bawahgua": main.bab_gua, "bawahperut": main.bab_perut, "bawahjantung": main.bab_jantung}.get(b)

func _jalankan_muat() -> bool:
	if frame == 5:
		main.rintangan_aktif = true
		main.lanjutkan_petualangan()
	if frame == 60 and _bab_bawah(babak_uji[ke]) != null:
		main._mulai_bawah(_bab_bawah(babak_uji[ke]))
	return frame == 300

func _tutup_dunia() -> void:
	for b in badan_uji:
		if is_instance_valid(b):
			b.queue_free()
	badan_uji.clear()
	lantai.clear()
	main.queue_free()

func _benih() -> Array:
	match babak_uji[ke]:
		"candi":
			return Array(main.jalur.tengah) + Array(main.jalur.cabang_tengah)
		"kampung":
			return Array(main.pusat.titik)
		"bawahgua", "bawahperut", "bawahjantung":
			var l: LorongGua = _bab_bawah(babak_uji[ke]).ruang.lorong
			var h := []
			for i in int(l.total / 2.0):
				h.append(l.titik(i * 2.0 + 1.0, 0.0))
			return h
	return []

func _kunci(p: Vector3) -> Vector2i:
	return Vector2i(floori(p.x / SEL), floori(p.z / SEL))

func _muat(p: Vector3) -> bool:
	var c := CapsuleShape3D.new()
	c.radius = jari_muat
	c.height = 1.5
	var s := PhysicsShapeQueryParameters3D.new()
	s.shape = c
	s.collision_mask = mask
	s.exclude = [(main.karakter as KarakterJalan).get_rid()]
	s.transform = Transform3D(Basis(), p + Vector3.UP * 1.15)
	return main.get_world_3d().direct_space_state.intersect_shape(s, 1).is_empty()

func _susun() -> void:
	var k: KarakterJalan = main.karakter
	var ruang := main.get_world_3d().direct_space_state
	var antre: Array[Vector3] = [k.global_position]
	for b: Vector3 in _benih():
		var h0 := ruang.intersect_ray(PhysicsRayQueryParameters3D.create(b + Vector3.UP * 1.5, b + Vector3.DOWN * 3.0, mask, [k.get_rid()]))
		if not h0.is_empty() and _muat(h0["position"]):
			antre.append(h0["position"])
	for b in antre:
		lantai[_kunci(b)] = b
	var i := 0
	while i < antre.size() and antre.size() < int(maks_lantai.get(babak_uji[ke], 60000)):
		var p := antre[i]
		i += 1
		for g: Vector2 in [Vector2(SEL, 0), Vector2(-SEL, 0), Vector2(0, SEL), Vector2(0, -SEL)]:
			var q := p + Vector3(g.x, 0, g.y)
			var kunci := _kunci(q)
			if lantai.has(kunci):
				continue
			var kena := ruang.intersect_ray(PhysicsRayQueryParameters3D.create(q + Vector3.UP * 1.1, q + Vector3.DOWN * 1.2, mask, [k.get_rid()]))
			if kena.is_empty() or (kena["normal"] as Vector3).y < 0.6:
				continue
			q.y = (kena["position"] as Vector3).y
			if k.batas.is_valid():
				var b: Vector3 = k.batas.call(q)
				if Vector2(b.x - q.x, b.z - q.z).length() > 0.05:
					continue
			if not _muat(q):
				continue
			lantai[kunci] = q
			antre.append(q)
	var kotak := AABB(antre[0], Vector3.ZERO)
	for p in antre:
		kotak = kotak.expand(p)
	_salin_bentuk(kotak.grow(2.0), [k, k.visual])

func _salin_bentuk(kotak: AABB, abaikan: Array) -> void:
	for n: Node in main.find_children("*", "GeometryInstance3D", true, false):
		var gi := n as GeometryInstance3D
		if not gi.is_visible_in_tree() or gi is Label3D or gi is CPUParticles3D or abaikan.any(func(x: Node) -> bool: return x == n or x.is_ancestor_of(n)):
			continue
		var nama := _nama(n)
		if wajar.any(func(w: String) -> bool: return nama.contains(w)):
			continue
		var muka := PackedVector3Array()
		if gi is MultiMeshInstance3D:
			var mm := (gi as MultiMeshInstance3D).multimesh
			if mm == null or mm.mesh == null or mm.mesh is QuadMesh or DisplayServer.get_name() == "headless":
				continue
			var f := mm.mesh.get_faces()
			var aabb := mm.mesh.get_aabb()
			for j in mm.instance_count:
				var t := gi.global_transform * mm.get_instance_transform(j)
				if kotak.intersects(t * aabb):
					muka.append_array(t * f)
		elif gi is MeshInstance3D and (gi as MeshInstance3D).mesh != null and kotak.intersects(gi.global_transform * gi.get_aabb()):
			muka = gi.global_transform * (gi as MeshInstance3D).mesh.get_faces()
		if muka.is_empty():
			continue
		var badan := StaticBody3D.new()
		badan.collision_layer = LAPIS_UJI
		badan.collision_mask = 0
		var bentuk := ConcavePolygonShape3D.new()
		bentuk.set_faces(muka)
		bentuk.backface_collision = true
		var cs := CollisionShape3D.new()
		cs.shape = bentuk
		badan.add_child(cs)
		badan.set_meta("nama", nama)
		root.add_child(badan)
		badan_uji.append(badan)

func _nama(n: Node) -> String:
	var a := []
	var p := n
	while p != null and p != main and a.size() < 5:
		var sk: Script = p.get_script()
		a.push_front(sk.resource_path.get_file() if sk != null else String(p.name).left(18))
		p = p.get_parent()
	return "/".join(a)
