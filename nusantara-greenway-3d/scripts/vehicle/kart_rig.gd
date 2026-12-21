class_name KartRig
extends Node3D

const SKALA := 0.95
const JARI_RODA := 0.34
const LEBAR_RODA := 0.24
const PUTAR_KEMUDI_MAKS := 0.48
const MIRING_MAKS := 0.12

const PALET := {
	"rutu": {"badan": "1264c8", "aksen": "ffc928", "rambut": "39251f", "kulit": "f2c5a5", "kuncir": false},
	"kira": {"badan": "d946a8", "aksen": "7c3aed", "rambut": "3a2418", "kulit": "f4cdb0", "kuncir": true},
	"arka": {"badan": "dc2626", "aksen": "f1f5f9", "rambut": "1f1a17", "kulit": "e9b992", "kuncir": false},
	"dina": {"badan": "65a30d", "aksen": "facc15", "rambut": "4a2c1c", "kulit": "f0c4a4", "kuncir": true},
}

var sheet := "rutu"
var akar: Node3D
var badan: Node3D
var roda: Array[Node3D] = []
var roda_depan: Array[Node3D] = []
var mulut: MeshInstance3D
var mata: Array[MeshInstance3D] = []
var alis: Array[MeshInstance3D] = []
var api_knalpot: Array[MeshInstance3D] = []
var lampu_rem: Array[MeshInstance3D] = []
var bayangan: MeshInstance3D
var asap: CPUParticles3D
var percikan: CPUParticles3D
var bahan: Dictionary = {}
var yaw_visual := 0.0
var kemudi_visual := 0.0
var basis_halus := Basis.IDENTITY
var ekspresi := "fokus"
var waktu_kejut := 0.0
var kerlip := 0.0

func _init(id_sheet := "rutu") -> void:
	sheet = id_sheet

func _warna(kunci: String) -> Color:
	var p: Dictionary = PALET.get(sheet, PALET["rutu"])
	return Color(p[kunci])

func _bahan(kunci: String, warna: Color, logam := 0.1, kasar := 0.45, pancar := Color.BLACK) -> StandardMaterial3D:
	if bahan.has(kunci):
		return bahan[kunci]
	var m := StandardMaterial3D.new()
	m.albedo_color = warna
	m.metallic = logam
	m.roughness = kasar
	if pancar != Color.BLACK:
		m.emission_enabled = true
		m.emission = pancar
		m.emission_energy_multiplier = 1.6
	bahan[kunci] = m
	return m

func _kotak(induk: Node3D, ukuran: Vector3, pos: Vector3, warna: Color) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = ukuran
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	mi.material_override = _bahan("k%s" % warna.to_html(), warna, 0.12, 0.38)
	induk.add_child(mi)
	return mi

func _bola(induk: Node3D, jari: float, pos: Vector3, warna: Color, skala := Vector3.ONE) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = jari
	mesh.height = jari * 2.0
	mesh.radial_segments = 14
	mesh.rings = 8
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	mi.scale = skala
	mi.material_override = _bahan("b%s" % warna.to_html(), warna, 0.0, 0.5)
	induk.add_child(mi)
	return mi

func _silinder(induk: Node3D, jari: float, tinggi: float, pos: Vector3, warna: Color, putar_z := 0.0) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.top_radius = jari
	mesh.bottom_radius = jari
	mesh.height = tinggi
	mesh.radial_segments = 16
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	mi.rotation.z = putar_z
	mi.material_override = _bahan("s%s" % warna.to_html(), warna, 0.18, 0.4)
	induk.add_child(mi)
	return mi

func _ready() -> void:
	akar = Node3D.new()
	add_child(akar)
	badan = Node3D.new()
	badan.rotation.y = PI
	badan.scale = Vector3.ONE * SKALA
	akar.add_child(badan)
	_bangun_kart()
	_bangun_pengemudi()
	_bangun_efek()

func _bangun_kart() -> void:
	var utama := _warna("badan")
	var aksen := _warna("aksen")
	var gelap := Color("202936")
	var karet := Color("171b22")
	var putih := Color("f3f5f8")
	_kotak(badan, Vector3(1.55, 0.28, 2.05), Vector3(0, 0.48, 0), utama)
	_kotak(badan, Vector3(1.08, 0.22, 0.72), Vector3(0, 0.53, 0.93), aksen)
	_kotak(badan, Vector3(0.82, 0.10, 0.48), Vector3(0, 0.69, 0.93), putih)
	_kotak(badan, Vector3(0.28, 0.25, 1.35), Vector3(-0.78, 0.47, 0.02), aksen)
	_kotak(badan, Vector3(0.28, 0.25, 1.35), Vector3(0.78, 0.47, 0.02), aksen)
	_kotak(badan, Vector3(1.7, 0.22, 0.25), Vector3(0, 0.42, -1.08), gelap)
	_kotak(badan, Vector3(1.85, 0.10, 0.38), Vector3(0, 0.91, -0.93), utama)
	_kotak(badan, Vector3(1.9, 0.045, 0.12), Vector3(0, 0.97, -0.93), aksen)
	_kotak(badan, Vector3(0.62, 0.62, 0.55), Vector3(0, 0.86, -0.22), gelap)
	_kotak(badan, Vector3(0.035, 0.36, 0.52), Vector3(-0.94, 0.58, 0.05), putih)
	_kotak(badan, Vector3(0.04, 0.26, 0.22), Vector3(-0.965, 0.58, 0.05), utama)
	_kotak(badan, Vector3(0.035, 0.36, 0.52), Vector3(0.94, 0.58, 0.05), putih)
	_kotak(badan, Vector3(0.04, 0.26, 0.22), Vector3(0.965, 0.58, 0.05), utama)
	for x in [-0.91, 0.91]:
		for z in [-0.68, 0.72]:
			var poros := Node3D.new()
			poros.position = Vector3(x, 0.36, z)
			badan.add_child(poros)
			_silinder(poros, JARI_RODA, LEBAR_RODA, Vector3.ZERO, karet, PI * 0.5)
			var pelek := TorusMesh.new()
			pelek.inner_radius = JARI_RODA * 0.48
			pelek.outer_radius = JARI_RODA * 0.72
			pelek.rings = 16
			pelek.ring_segments = 6
			var pn := MeshInstance3D.new()
			pn.mesh = pelek
			pn.rotation.z = PI * 0.5
			pn.material_override = _bahan("pelek", aksen, 0.55, 0.28)
			poros.add_child(pn)
			var jari_jari := _kotak(poros, Vector3(LEBAR_RODA + 0.02, 0.07, JARI_RODA * 1.4), Vector3.ZERO, putih)
			jari_jari.material_override = _bahan("jari", putih, 0.2, 0.5)
			roda.append(poros)
			if z > 0:
				roda_depan.append(poros)
	for x in [-0.48, 0.48]:
		var lensa := _kotak(badan, Vector3(0.22, 0.11, 0.045), Vector3(x, 0.64, 1.30), Color("fff4bf"))
		lensa.material_override = _bahan("lampu_depan", Color("fff4bf"), 0.0, 0.2, Color("fff0a8"))
	for x in [-0.58, 0.58]:
		var lensa2 := _kotak(badan, Vector3(0.25, 0.10, 0.04), Vector3(x, 0.58, -1.23), Color("e83c42"))
		lensa2.material_override = _bahan("lampu_rem", Color("7a1f24"), 0.0, 0.25, Color("3a0d10"))
		lampu_rem.append(lensa2)
	for x in [-0.25, 0.25]:
		_silinder(badan, 0.11, 0.32, Vector3(x, 0.42, -1.25), Color("9aa5b1"), PI * 0.5)
		var api := _bola(badan, 0.14, Vector3(x, 0.42, -1.55), Color("ff9b25"), Vector3(0.8, 0.8, 1.8))
		api.material_override = _bahan("api", Color("ff9b25"), 0.0, 0.2, Color("ff6a12"))
		api.visible = false
		api_knalpot.append(api)

func _bangun_pengemudi() -> void:
	var p: Dictionary = PALET.get(sheet, PALET["rutu"])
	var putih := Color("f3f5f8")
	var rambut := _warna("rambut")
	var pengemudi := Node3D.new()
	pengemudi.position = Vector3(0, 0.94, -0.12)
	badan.add_child(pengemudi)
	_kotak(pengemudi, Vector3(0.58, 0.55, 0.42), Vector3(0, 0.16, -0.02), putih)
	_kotak(pengemudi, Vector3(0.10, 0.34, 0.045), Vector3(0, 0.12, 0.205), Color("e83c42"))
	_bola(pengemudi, 0.47, Vector3(0, 0.82, 0.02), _warna("kulit"), Vector3(0.93, 1.05, 0.82))
	_bola(pengemudi, 0.48, Vector3(0, 1.04, -0.10), rambut, Vector3(1.0, 0.62, 0.9))
	_bola(pengemudi, 0.46, Vector3(0, 0.86, -0.14), rambut, Vector3(0.97, 0.95, 0.72))
	for i in 5:
		_bola(pengemudi, 0.20, Vector3(-0.30 + i * 0.15, 1.30 + (0.06 if i % 2 == 0 else 0.0), -0.04), rambut, Vector3(0.9, 0.85, 1.0))
	if bool(p["kuncir"]):
		_bola(pengemudi, 0.2, Vector3(0.0, 1.0, -0.5), rambut, Vector3(0.9, 1.5, 0.9))
		_bola(pengemudi, 0.16, Vector3(0.0, 0.72, -0.58), rambut, Vector3(0.8, 1.3, 0.8))
	else:
		_bola(pengemudi, 0.22, Vector3(-0.42, 0.92, -0.05), rambut, Vector3(0.6, 1.0, 1.0))
		_bola(pengemudi, 0.22, Vector3(0.42, 0.92, -0.05), rambut, Vector3(0.6, 1.0, 1.0))
	for x in [-0.16, 0.16]:
		var m := _bola(pengemudi, 0.075, Vector3(x, 0.86, 0.38), Color("241b19"), Vector3(0.8, 1.1, 0.5))
		mata.append(m)
		var a := _kotak(pengemudi, Vector3(0.18, 0.04, 0.04), Vector3(x, 0.99, 0.38), rambut)
		alis.append(a)
	mulut = _bola(pengemudi, 0.055, Vector3(0, 0.68, 0.405), Color("8e3434"), Vector3(1.4, 0.55, 0.35))
	_silinder(pengemudi, 0.23, 0.055, Vector3(0, 0.40, 0.46), Color("202936"), PI * 0.5)
	var lengan_k := _kotak(pengemudi, Vector3(0.16, 0.16, 0.55), Vector3(-0.31, 0.39, 0.26), putih)
	lengan_k.rotation.x = -0.35
	var lengan_n := _kotak(pengemudi, Vector3(0.16, 0.16, 0.55), Vector3(0.31, 0.39, 0.26), putih)
	lengan_n.rotation.x = -0.35

func _bangun_efek() -> void:
	asap = _partikel(Color(0.85, 0.85, 0.85, 0.55), 0.9, 1.6, Vector3(0, 0.4, 1.2))
	percikan = _partikel(Color(1.0, 0.6, 0.15, 0.9), 0.35, 5.0, Vector3(0, 0.6, 1.5))
	bayangan = MeshInstance3D.new()
	var kuad := QuadMesh.new()
	kuad.size = Vector2(2.6, 3.2)
	bayangan.mesh = kuad
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_texture = load("res://assets/characters/bayangan.webp")
	bayangan.material_override = m
	bayangan.top_level = true
	add_child(bayangan)

func _partikel(warna: Color, umur: float, kecepatan: float, pos: Vector3) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.emitting = false
	p.amount = 24
	p.lifetime = umur
	p.local_coords = false
	p.direction = Vector3(0, 1, 0)
	p.spread = 35.0
	p.initial_velocity_min = kecepatan * 0.5
	p.initial_velocity_max = kecepatan
	p.gravity = Vector3(0, 0.5, 0)
	p.scale_amount_min = 0.25
	p.scale_amount_max = 0.5
	var bola := SphereMesh.new()
	bola.radius = 0.3
	bola.height = 0.6
	bola.radial_segments = 6
	bola.rings = 3
	p.mesh = bola
	var m := StandardMaterial3D.new()
	m.albedo_color = warna
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	p.material_override = m
	p.position = pos * SKALA
	badan.add_child(p)
	return p

func kejut() -> void:
	waktu_kejut = 0.9

func _pilih_ekspresi(drift: bool, boost: bool, kecepatan: float, rem: bool) -> String:
	if waktu_kejut > 0.0:
		return "terkejut"
	if boost:
		return "gembira"
	if drift:
		return "semangat"
	if rem and kecepatan > 4.0:
		return "tegang"
	if kecepatan > 14.0:
		return "fokus"
	return "santai"

func _terapkan_ekspresi(nama: String, dt: float) -> void:
	if mulut == null:
		return
	var skala_mulut := Vector3(1.4, 0.55, 0.35)
	var skala_mata := Vector3(0.8, 1.1, 0.5)
	var miring_alis := 0.0
	var tinggi_alis := 0.99
	match nama:
		"gembira", "semangat":
			skala_mulut = Vector3(1.8, 1.4, 0.35)
			skala_mata = Vector3(0.9, 0.7, 0.5)
			tinggi_alis = 1.02
		"terkejut":
			skala_mulut = Vector3(0.85, 1.6, 0.35)
			skala_mata = Vector3(1.1, 1.5, 0.5)
			tinggi_alis = 1.06
		"tegang":
			skala_mulut = Vector3(1.0, 0.35, 0.35)
			miring_alis = 0.35
		"fokus":
			skala_mulut = Vector3(1.1, 0.4, 0.35)
			skala_mata = Vector3(0.85, 0.85, 0.5)
			miring_alis = -0.28
	kerlip -= dt
	var pejam := kerlip < 0.0 and kerlip > -0.12
	if kerlip < -0.12:
		kerlip = 2.0 + randf() * 3.0
	if pejam:
		skala_mata.y = 0.12
	var k := 1.0 - exp(-14.0 * dt)
	mulut.scale = mulut.scale.lerp(skala_mulut, k)
	for i in mata.size():
		mata[i].scale = mata[i].scale.lerp(skala_mata, k)
		alis[i].position.y = lerpf(alis[i].position.y, tinggi_alis, k)
		alis[i].rotation.z = lerpf(alis[i].rotation.z, miring_alis * (1.0 if i == 0 else -1.0), k)

func perbarui(dt: float, kemudi: float, drift: bool, arah_drift: float, kecepatan: float, normal: Vector3, heading: float, boost := false, rem := false) -> void:
	waktu_kejut = maxf(waktu_kejut - dt, 0.0)
	var target_yaw := 0.0
	if drift:
		target_yaw = arah_drift * 0.45
	yaw_visual = lerpf(yaw_visual, target_yaw, 1.0 - exp(-8.0 * dt))
	kemudi_visual = lerpf(kemudi_visual, kemudi, 1.0 - exp(-10.0 * dt))
	var maju := Vector3(-sin(heading), 0, -cos(heading))
	var atas := normal.normalized()
	var depan := (maju - atas * maju.dot(atas)).normalized()
	var kanan := depan.cross(atas).normalized()
	var target_basis := Basis(kanan, atas, -depan).orthonormalized()
	basis_halus = basis_halus.slerp(target_basis, 1.0 - exp(-12.0 * dt))
	akar.global_basis = basis_halus
	badan.rotation.y = PI - yaw_visual
	var miring := kemudi_visual * MIRING_MAKS * (1.45 if drift else 1.0)
	badan.rotation.z = lerpf(badan.rotation.z, miring, 1.0 - exp(-6.0 * dt))
	var putar := kecepatan * dt / (JARI_RODA * SKALA)
	for r in roda:
		r.rotate_x(putar)
	for r in roda_depan:
		r.rotation.y = lerpf(r.rotation.y, -kemudi_visual * PUTAR_KEMUDI_MAKS, 1.0 - exp(-10.0 * dt))
	for a in api_knalpot:
		a.visible = boost
	for l in lampu_rem:
		l.material_override = _bahan("lampu_rem_nyala", Color("e83c42"), 0.0, 0.25, Color("ff3b3b")) if rem else _bahan("lampu_rem", Color("7a1f24"), 0.0, 0.25, Color("3a0d10"))
	asap.emitting = drift
	percikan.emitting = boost
	bayangan.global_position = global_position + Vector3(0, 0.06, 0)
	bayangan.global_rotation = Vector3(-PI / 2.0, heading, 0)
	_terapkan_ekspresi(_pilih_ekspresi(drift, boost, kecepatan, rem), dt)
