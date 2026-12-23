class_name Warga
extends Node3D

const FOLDER := "res://assets/models/rapat/"
const TINGGI_PINGGUL := 0.56
const BATAS_KAKI := 0.655
const LEBAR_KAKI := 0.24
const SUMBU_KAKI := -0.2
const AYUN_KAKI := 0.52
const PETA := {
	"warga_l": {"f6f6fa": "baju", "2f5fbf": "aksen", "d73129": "celana", "b72729": "celana", "492d1e": "rambut", "2a2e3c": "alas"},
	"warga_p": {"f6f6fa": "baju", "2f5fbf": "aksen", "263789": "celana", "2b4695": "celana", "1c1717": "rambut", "d1222b": "pita", "2a2e3c": "alas"},
	"warga_l2": {"f6f6fa": "baju", "2f5fbf": "aksen", "5a8adf": "celana", "2e57b4": "celana", "291d17": "rambut", "2a2e3c": "alas"},
}
const ORANG := {
	"kepala": {"nama": "Kepala Kampung", "model": "warga_l2", "baju": "8a4b2a", "aksen": "d9a441", "celana": "3a2a20", "rambut": "8f8f94", "alas": "3b2a1e", "sarung": "5b2f1f", "topi": "peci", "kumis": true, "besar": 1.14},
	"daeng": {"nama": "Kapten Daeng", "model": "warga_l", "baju": "f3f1e6", "aksen": "1e293b", "celana": "1e293b", "rambut": "2a1c14", "alas": "1a1f2b", "topi": "kapten", "besar": 1.08},
	"ibu_ratna": {"nama": "Bu Ratna", "model": "warga_p", "baju": "2f8f6b", "aksen": "f2c230", "celana": "1f5d49", "rambut": "231a18", "pita": "f2c230", "alas": "5a3a24", "sarung": "a8432f", "besar": 1.06},
	"pak_made": {"nama": "Pak Made", "model": "warga_l", "baju": "f4efe2", "aksen": "c9a227", "celana": "6b4a2f", "rambut": "3a3230", "alas": "4a3324", "sarung": "c9a227", "topi": "udeng", "besar": 1.08},
	"ibu_sinta": {"nama": "Bu Sinta", "model": "warga_p", "baju": "c2416b", "aksen": "f7d9e3", "celana": "7a2347", "rambut": "1c1717", "pita": "f7d9e3", "alas": "3b2a1e", "sarung": "3f5f9a", "besar": 1.05},
	"pak_tulus": {"nama": "Pak Tulus", "model": "warga_l2", "baju": "3a78a8", "aksen": "f3ead2", "celana": "4a4036", "rambut": "2b211c", "alas": "3b2a1e", "topi": "caping", "besar": 1.07},
	"budi": {"nama": "Budi", "model": "warga_l", "baju": "f08a2c", "aksen": "7a3a12", "celana": "2f6db5", "rambut": "2a1b14", "alas": "e8e4da", "besar": 0.86},
	"wulan": {"nama": "Wulan", "model": "warga_p", "baju": "f7e08a", "aksen": "d6453b", "celana": "d6453b", "rambut": "2a1b14", "pita": "2f8f6b", "alas": "e8e4da", "besar": 0.84},
	"yosef": {"nama": "Yosef", "model": "warga_l2", "baju": "7ac043", "aksen": "f5f0dc", "celana": "5e3d24", "rambut": "17110f", "alas": "e8e4da", "besar": 0.88},
	"awak_sari": {"nama": "Awak Sari", "model": "warga_p", "baju": "f3f1e6", "aksen": "dc2626", "celana": "1e3a5f", "rambut": "1c1717", "pita": "dc2626", "alas": "3b2a1e"},
	"awak_bima": {"nama": "Awak Bima", "model": "warga_l", "baju": "3a78a8", "aksen": "f3ead2", "celana": "3a2a20", "rambut": "2a1b14", "alas": "3b2a1e", "topi": "caping", "besar": 0.92},
	"laras": {"nama": "Laras", "model": "warga_p", "baju": "8f6bd1", "aksen": "f7e08a", "celana": "4b3a86", "rambut": "3a241a", "pita": "f08a2c", "alas": "e8e4da", "besar": 0.9},
}

static var _bentuk := {}
static var _alas: PlaneMesh

var kunci := ""
var badan: Node3D
var lengan: Node3D
var dasar_lengan := Transform3D.IDENTITY
var papan: Label3D
var gaya := "diam"
var fase := 0.0
var hadap := 0.0
var lihat: Node3D

static func buat(id: String, bernama := false) -> Warga:
	var w := Warga.new()
	w.kunci = id
	w.name = "Warga_" + id
	w.fase = float(hash(id) % 628) / 100.0
	w._bangun(bernama)
	return w

static func patung(id: String) -> Node3D:
	var m := _mesh(id)
	var akar := Node3D.new()
	akar.scale = Vector3.ONE * float((ORANG[id] as Dictionary).get("besar", 1.0))
	var tubuh := MeshInstance3D.new()
	tubuh.mesh = m[0]
	tubuh.scale = Vector3.ONE * KarakterJalan.SKALA
	akar.add_child(tubuh)
	var tangan := MeshInstance3D.new()
	tangan.mesh = m[1]
	tangan.transform = m[2]
	tubuh.add_child(tangan)
	if m[3] != null:
		var pakaian := MeshInstance3D.new()
		pakaian.mesh = m[3]
		akar.add_child(pakaian)
	return akar

static func patung_jalan(id: String) -> Array[Node3D]:
	var akar := patung(id)
	var tubuh := akar.get_child(0) as MeshInstance3D
	var bagian := _pisah_kaki(tubuh.mesh)
	tubuh.mesh = bagian[0]
	var kaki: Array[Node3D] = [akar]
	for i in 2:
		var k := MeshInstance3D.new()
		k.name = "Kaki%d" % i
		k.mesh = bagian[i + 1]
		k.position = Vector3(0, TINGGI_PINGGUL, SUMBU_KAKI) * KarakterJalan.SKALA
		k.scale = Vector3.ONE * KarakterJalan.SKALA
		kaki.append(k)
	Gabung.rapatkan(akar)
	akar.add_child(kaki[1])
	akar.add_child(kaki[2])
	return kaki

static func _pisah_kaki(mesh: ArrayMesh) -> Array[ArrayMesh]:
	var isi := mesh.surface_get_arrays(0)
	var v: PackedVector3Array = isi[Mesh.ARRAY_VERTEX]
	var urut: PackedInt32Array = isi[Mesh.ARRAY_INDEX]
	var pecah: Array[PackedInt32Array] = [PackedInt32Array(), PackedInt32Array(), PackedInt32Array()]
	for t in range(0, urut.size(), 3):
		var a := v[urut[t]]
		var b := v[urut[t + 1]]
		var c := v[urut[t + 2]]
		var tengah := (a + b + c) / 3.0
		var kaki := maxf(a.y, maxf(b.y, c.y)) < BATAS_KAKI and maxf(absf(a.x), maxf(absf(b.x), absf(c.x))) < LEBAR_KAKI
		var ke := (1 if tengah.x < 0.0 else 2) if kaki else 0
		for k in 3:
			pecah[ke].append(urut[t + k])
	var hasil: Array[ArrayMesh] = []
	for i in 3:
		var potong := isi.duplicate()
		potong[Mesh.ARRAY_INDEX] = pecah[i]
		if i > 0:
			potong[Mesh.ARRAY_VERTEX] = Transform3D(Basis(), Vector3(0, -TINGGI_PINGGUL, -SUMBU_KAKI)) * v
		var m := ArrayMesh.new()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, potong)
		m.surface_set_material(0, Gabung.bahan())
		hasil.append(m)
	return hasil

static func nama(id: String) -> String:
	return ORANG[id]["nama"]

static func _mesh(id: String) -> Array:
	if _bentuk.has(id):
		return _bentuk[id]
	var d: Dictionary = ORANG[id]
	var asal: Node3D = (load(FOLDER + String(d["model"]) + ".scn") as PackedScene).instantiate()
	var peta := {}
	for lama: String in PETA[d["model"]]:
		var bagian: String = PETA[d["model"]][lama]
		if d.has(bagian):
			peta[Color(lama).to_rgba32()] = Color(d[bagian])
	var bdn := asal.get_node("Badan") as MeshInstance3D
	var lgn := asal.get_node("Lengan") as MeshInstance3D
	_bentuk[id] = [_warnai(bdn.mesh, peta), _warnai(lgn.mesh, peta), lgn.transform, _pakaian(d)]
	asal.free()
	return _bentuk[id]

static func _warnai(mesh: Mesh, peta: Dictionary) -> ArrayMesh:
	var isi := mesh.surface_get_arrays(0)
	var warna: PackedColorArray = isi[Mesh.ARRAY_COLOR]
	for i in warna.size():
		var c: Variant = peta.get(warna[i].to_rgba32())
		if c != null:
			warna[i] = c
	isi[Mesh.ARRAY_COLOR] = warna
	var hasil := ArrayMesh.new()
	hasil.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, isi)
	hasil.surface_set_material(0, Gabung.bahan())
	return hasil

static func _pakaian(d: Dictionary) -> ArrayMesh:
	var st := Rakit.baru()
	var ada := false
	if d.has("sarung"):
		ada = true
		var w := Color(d["sarung"])
		var t := Transform3D(Basis(), Vector3(0, 0, -0.2))
		Rakit.putar(st, t, [Vector2(0.27, 0.1), Vector2(0.285, 0.1), Vector2(0.27, 0.3), Vector2(0.26, 0.48), Vector2(0.245, 0.6)], 16, w)
		for y: float in [0.16, 0.24]:
			Rakit.putar(st, t, [Vector2(0.283, y - 0.012), Vector2(0.293, y), Vector2(0.283, y + 0.012)], 16, w.lightened(0.45))
	match String(d.get("topi", "")):
		"peci":
			ada = true
			Rakit.putar(st, Transform3D(Basis(Vector3.RIGHT, -0.05), Vector3(0, 1.72, -0.07)), [Vector2(0.5, 0.0), Vector2(0.515, 0.05), Vector2(0.475, 0.32), Vector2(0.43, 0.37), Vector2(0.0, 0.39)], 20, Color("17171c"))
		"kapten":
			ada = true
			Rakit.putar(st, Transform3D(Basis(), Vector3(0, 1.86, -0.05)), [Vector2(0.56, 0.0), Vector2(0.58, 0.2)], 18, Color("1e293b"))
			Rakit.putar(st, Transform3D(Basis(), Vector3(0, 2.05, -0.05)), [Vector2(0.58, 0.0), Vector2(0.7, 0.12), Vector2(0.6, 0.28), Vector2(0.0, 0.32)], 18, Color("f8f8f4"))
			Rakit.kotak(st, Transform3D(Basis(Vector3.RIGHT, 0.25), Vector3(0, 1.88, 0.6)), Vector3(0.7, 0.05, 0.3), Color("0f172a"))
			Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 2.0, 0.54)), Vector3(0.16, 0.16, 0.05), Color("d4a017"))
		"caping":
			ada = true
			Rakit.putar(st, Transform3D(Basis(), Vector3(0, 1.84, -0.05)), [Vector2(0.92, 0.0), Vector2(0.9, 0.05), Vector2(0.0, 0.58)], 18, Color("d6b26a"))
		"udeng":
			ada = true
			Rakit.putar(st, Transform3D(Basis(Vector3.RIGHT, -0.12), Vector3(0, 1.74, -0.06)), [Vector2(0.6, 0.0), Vector2(0.625, 0.07), Vector2(0.6, 0.17), Vector2(0.5, 0.2)], 18, Color("f4efe2"))
			Rakit.gumpal(st, Vector3(0, 1.98, 0.5), Vector3(0.09, 0.15, 0.06), Color("c9a227"), RandomNumberGenerator.new(), 5, 8)
	if d.get("kumis", false):
		ada = true
		for s: float in [-1.0, 1.0]:
			Rakit.kotak_halus(st, Transform3D(Basis(Vector3.BACK, -s * 0.3), Vector3(s * 0.075, 1.125, 0.305)), Vector3(0.16, 0.045, 0.05), Color(d["rambut"]).lightened(0.35), 0.02, 2)
	if not ada:
		return null
	var hasil := Rakit.selesai(st)
	hasil.surface_set_material(0, Rakit.bahan_warna(0.85))
	return hasil

func _bangun(bernama: bool) -> void:
	var d: Dictionary = ORANG[kunci]
	var m := _mesh(kunci)
	badan = Node3D.new()
	add_child(badan)
	badan.scale = Vector3.ONE * float(d.get("besar", 1.0))
	var tubuh := MeshInstance3D.new()
	tubuh.mesh = m[0]
	tubuh.scale = Vector3.ONE * KarakterJalan.SKALA
	badan.add_child(tubuh)
	lengan = MeshInstance3D.new()
	(lengan as MeshInstance3D).mesh = m[1]
	lengan.transform = m[2]
	dasar_lengan = m[2]
	tubuh.add_child(lengan)
	if m[3] != null:
		var pakaian := MeshInstance3D.new()
		pakaian.mesh = m[3]
		badan.add_child(pakaian)
	if _alas == null:
		_alas = PlaneMesh.new()
		_alas.size = Vector2(1.25, 1.25)
		_alas.material = Rakit.bahan_bayangan(0.5)
	var bayang := MeshInstance3D.new()
	bayang.mesh = _alas
	bayang.position.y = 0.03
	add_child(bayang)
	for m3: Node in find_children("*", "GeometryInstance3D", true, false):
		(m3 as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if bernama:
		papan = Label3D.new()
		papan.text = String(d["nama"])
		papan.font_size = 30
		papan.pixel_size = 0.008
		papan.outline_size = 8
		papan.position = Vector3(0, 2.62 * float(d.get("besar", 1.0)), 0)
		papan.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		papan.visibility_range_end = 30.0
		add_child(papan)

func padatkan() -> Warga:
	Penghalang.tabung(Penghalang.badan(self), Vector3.ZERO, 0.34 * float((ORANG[kunci] as Dictionary).get("besar", 1.0)), 1.8)
	return self

func taruh(pos: Vector3, arah: float) -> void:
	visible = true
	global_position = pos
	hadap = arah
	rotation.y = arah

func menghadap(ke: Vector3) -> void:
	hadap = atan2(ke.x - global_position.x, ke.z - global_position.z)

func _process(dt: float) -> void:
	fase += dt
	if lihat != null and is_instance_valid(lihat) and global_position.distance_squared_to(lihat.global_position) < 90.0:
		menghadap(lihat.global_position)
	rotation.y = lerp_angle(rotation.y, hadap, 1.0 - exp(-5.0 * dt))
	var napas := sin(fase * 1.9)
	var tinggi := 0.0
	var putar := 0.0
	var buka := 0.04 + 0.02 * napas
	match gaya:
		"lambai":
			buka = 2.45 + sin(fase * 8.5) * 0.3
			putar = -0.35
		"sorak":
			buka = 2.7 + sin(fase * 12.0) * 0.2
			putar = -0.2
			tinggi = absf(sin(fase * 6.0)) * 0.16
		"bicara":
			buka = 0.55 + sin(fase * 3.1) * 0.22
			putar = -0.75 + sin(fase * 2.3) * 0.15
	badan.position.y = lerpf(badan.position.y, tinggi, 1.0 - exp(-20.0 * dt))
	badan.rotation.z = sin(fase * 1.3) * (0.02 if gaya == "diam" else 0.05)
	var tuju := Basis(Vector3.BACK, -buka) * Basis(Vector3.RIGHT, putar) * dasar_lengan.basis
	lengan.transform = Transform3D(Basis(lengan.transform.basis.get_rotation_quaternion().slerp(tuju.get_rotation_quaternion(), 1.0 - exp(-12.0 * dt))), dasar_lengan.origin)
