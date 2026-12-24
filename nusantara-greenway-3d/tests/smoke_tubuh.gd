extends SceneTree

const SEL := 0.6
const LAPIS_UJI := 1 << 19
const REGU := 48
const PUTARAN := 5
const LAMA := 75
const DALAM_WAJAR := 0.12
const BAGIAN_WAJAR := 0.06
var BABAK := OS.get_environment("BABAK").split(",") if OS.get_environment("BABAK") != "" else PackedStringArray(["candi", "dermaga", "kampung", "bawahperut", "bawahjantung", "pulau"])
const MAKS := {"pulau": 26000}
const TANAMAN_PADAT := {"kamboja": 0.35, "rindang": 0.5, "pisang": 0.3, "bambu": 0.6, "semak": 0.45, "batu": 0.35}
const WAJAR := ["taman_candi.gd/@MultiMesh", "kotak_pertanyaan.gd", "KolamAirTerjun", "AirTerjun", "SulurTebing", "MedanPulau", "vegetasi.gd", "lorong_gua.gd/@MultiMesh", "pulau_misteri.gd/@MultiMesh", "pusat_kampung.gd/@Node3D", "dermaga_hulu.gd/@Node3D", "jelajah_pulau.gd/@Node3D", "jantung_bumi.gd/@Node3D", "rintangan_jalan.gd/@Node3D", "rintangan_pulau.gd"]

var main: Node3D
var regu: Array[KarakterJalan] = []
var calon: Array = []
var putaran := 0
var hasil := {}
var diuji := 0
var acak := RandomNumberGenerator.new()
var frame := 0
var ke := 0
var gagal := 0
var tahap := "muat"
var lantai := {}
var badan_uji: Array[StaticBody3D] = []
var mask := 1 | (1 << 5) | (1 << (Penghalang.LAPIS - 1))

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	if DisplayServer.get_name() == "headless":
		print("INFO tanpa layar: tanaman berkelompok tidak diperiksa")
	_mulai()

func _mulai() -> void:
	var b: String = BABAK[ke]
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "pulau" if b.begins_with("bawah") else b, "xp": 321, "koin": 0, "adegan": ["kampung.peta_tua", "kampung.sambut", "kampung.penutup"], "artefak": ["keping_prasasti", "keping_air"], "karakter": "kira"}))
	f.close()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	frame = 0
	tahap = "muat"

func _physics_process(_dt: float) -> bool:
	frame += 1
	match tahap:
		"muat":
			if frame == 5:
				main.rintangan_aktif = true
				main.lanjutkan_petualangan()
			if frame == 60 and BABAK[ke].begins_with("bawah"):
				main._mulai_bawah({"bawahperut": main.bab_perut, "bawahjantung": main.bab_jantung}[BABAK[ke]])
			if frame == 300:
				_susun()
				frame = 0
				tahap = "periksa"
		"periksa":
			if frame == 3:
				_pilih()
			if frame >= 3 and (frame - 3) % LAMA == 0:
				_nilai()
				if putaran < PUTARAN:
					_kerahkan()
					return false
				_lapor()
				for b in badan_uji:
					b.queue_free()
				badan_uji.clear()
				lantai.clear()
				main.queue_free()
				tahap = "ganti"
				frame = 0
		"ganti":
			if frame == 5:
				ke += 1
				if ke >= BABAK.size():
					DirAccess.remove_absolute(Petualangan.BERKAS)
					print("SELESAI gagal=%d" % gagal)
					quit(1 if gagal > 0 else 0)
					return true
				_mulai()
	return false

func _benih() -> Array:
	match BABAK[ke]:
		"candi":
			return Array(main.jalur.tengah) + Array(main.jalur.cabang_tengah)
		"kampung":
			return Array(main.pusat.titik)
		"bawahperut", "bawahjantung":
			var l: LorongGua = (main.bab_perut if BABAK[ke] == "bawahperut" else main.bab_jantung).ruang.lorong
			var h := []
			for i in int(l.total / 2.0):
				h.append(l.titik(i * 2.0 + 1.0, 0.0))
			return h
	return []

func _kunci(p: Vector3) -> Vector2i:
	return Vector2i(floori(p.x / SEL), floori(p.z / SEL))

func _muat(p: Vector3) -> bool:
	var c := CapsuleShape3D.new()
	c.radius = 0.45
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
	while i < antre.size() and antre.size() < int(MAKS.get(BABAK[ke], 60000)):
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
	kotak = kotak.grow(2.0)
	for n: Node in main.find_children("*", "GeometryInstance3D", true, false):
		var gi := n as GeometryInstance3D
		if not gi.is_visible_in_tree() or gi is Label3D or gi is CPUParticles3D or k.is_ancestor_of(n):
			continue
		var nama := _nama(n)
		if WAJAR.any(func(w: String) -> bool: return nama.contains(w)):
			continue
		var muka := PackedVector3Array()
		if gi is MultiMeshInstance3D:
			var mm := (gi as MultiMeshInstance3D).multimesh
			if mm == null or mm.mesh == null or DisplayServer.get_name() == "headless":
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

func _batasi(p: Vector3) -> Vector3:
	main.pusat.idx_u = clampi(main.trek.indeks_terdekat(p) - main.pusat.kampung.pangkal, main.pusat.U_MIN, main.pusat.U_MAKS)
	return main.pusat.batasi(p)

func _pilih() -> void:
	calon.clear()
	hasil.clear()
	diuji = 0
	putaran = 0
	acak.seed = 7
	var ruang := main.get_world_3d().direct_space_state
	var c := CylinderShape3D.new()
	c.radius = 0.95
	c.height = 1.3
	var s := PhysicsShapeQueryParameters3D.new()
	s.shape = c
	s.collision_mask = mask | LAPIS_UJI
	s.exclude = [(main.karakter as KarakterJalan).get_rid()]
	for kunci: Vector2i in lantai:
		var p: Vector3 = lantai[kunci]
		if BABAK[ke] == "kampung" and _batasi(p).distance_to(p) > 0.1:
			continue
		s.transform = Transform3D(Basis(), p + Vector3.UP * 1.1)
		var t := ruang.collide_shape(s, 4)
		if t.size() >= 2:
			var d := t[0] - t[1]
			if Vector2(d.x, d.z).length() > absf(d.y):
				calon.append([p, Vector2(d.x, d.z).normalized()])
	for i in range(calon.size() - 1, 0, -1):
		var j := acak.randi_range(0, i)
		var x: Array = calon[i]
		calon[i] = calon[j]
		calon[j] = x

func _kerahkan() -> void:
	putaran += 1
	for i in REGU:
		if calon.is_empty():
			break
		var c: Array = calon.pop_back()
		var k := KarakterJalan.new("laras")
		main.add_child(k)
		k.batas = _batasi if BABAK[ke] == "kampung" else main.karakter.batas
		k.set_process(false)
		k.visual.visible = false
		k.tempatkan((c[0] as Vector3) + Vector3.UP * 0.02, 0.0)
		k.arah_masuk = (c[1] as Vector2).rotated([0.0, 0.7, -0.7][i % 3])
		regu.append(k)

func _nilai() -> void:
	var ruang := main.get_world_3d().direct_space_state
	for k in regu:
		diuji += 1
		for b: Array in [[0.46, 1.05, 1.65], [0.3, 0.42, 1.0]]:
			var c := CylinderShape3D.new()
			c.radius = b[0]
			c.height = float(b[2]) - float(b[1])
			var s := PhysicsShapeQueryParameters3D.new()
			s.shape = c
			s.collision_mask = LAPIS_UJI
			s.transform = Transform3D(Basis(), k.global_position + Vector3.UP * (float(b[1]) + float(b[2])) * 0.5)
			for h: Dictionary in ruang.intersect_shape(s, 8):
				var nama: String = (h["collider"] as Node).get_meta("nama")
				var titik := ruang.collide_shape(s, 6)
				var dalam := 0.0
				for q in range(0, titik.size() - 1, 2):
					dalam = maxf(dalam, (titik[q + 1] - titik[q]).length())
				if dalam < DALAM_WAJAR:
					continue
				if not hasil.has(nama):
					hasil[nama] = {}
				(hasil[nama] as Dictionary)[k] = k.global_position
		k.queue_free()
	regu.clear()

func _lapor() -> void:
	var urut := hasil.keys()
	urut.sort_custom(func(a: String, b: String) -> bool: return hasil[a].size() > hasil[b].size())
	var orang := {}
	for n: String in urut:
		for k in hasil[n]:
			orang[k] = true
		var p: Array = (hasil[n] as Dictionary).values()
		print("INFO %s %s: %d, misal %s" % [BABAK[ke], n, p.size(), p.slice(0, 3)])
	cek(diuji >= 100 and orang.size() <= int(float(diuji) * BAGIAN_WAJAR), "%s: %d dari %d murid yang didorong ke benda masuk lebih dari %d cm" % [BABAK[ke], orang.size(), diuji, roundi(DALAM_WAJAR * 100.0)])
