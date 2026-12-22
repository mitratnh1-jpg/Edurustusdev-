class_name RahasiaPulau
extends Node3D

const JUMLAH_KERANG := 5
const XP_KERANG := 5
const XP_KALUNG := 25
const XP_PETI := 40
const RADIUS_KERANG := 1.25
const RADIUS_PETI := 1.9
const SUDUT_KERANG := [0.95, 2.05, 3.0, -1.05, -2.3]
const EMAS := Color("f6c343")
const KAYU := Color("6b4423")

var pulau: PulauMisteri
var pemain: KarakterJalan
var kamera: KameraJalan
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var kerang: Array[Dictionary] = []
var peti: Node3D
var tutup: Node3D
var kilau: CPUParticles3D
var pos_peti := Vector3.ZERO
var hadap_peti := Vector3.FORWARD
var aktif := false
var sibuk := false
var peti_terbuka := false
var dekat_peti := false
var waktu := 0.0

func bangun(p: PulauMisteri) -> void:
	pulau = p
	_bangun_kerang()
	_bangun_peti()
	set_physics_process(false)
	set_process(false)

func _bahan_emas() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = EMAS
	m.metallic = 0.85
	m.roughness = 0.25
	m.emission_enabled = true
	m.emission = EMAS
	m.emission_energy_multiplier = 0.55
	return m

func _mesh_kerang() -> ArrayMesh:
	var st := Rakit.baru()
	var n := 9
	var pangkal := Vector3(0, 0, 0)
	for i in n:
		var a0 := lerpf(-1.25, 1.25, float(i) / float(n))
		var a1 := lerpf(-1.25, 1.25, float(i + 1) / float(n))
		var r0 := 0.34 + (0.03 if i % 2 == 0 else 0.0)
		var b := Vector3(sin(a0) * r0, cos(a0) * r0, 0.05 if i % 2 == 0 else 0.0)
		var c := Vector3(sin(a1) * r0, cos(a1) * r0, 0.0 if i % 2 == 0 else 0.05)
		Rakit.segi3(st, pangkal, c, b, Vector3.BACK, EMAS)
		Rakit.segi3(st, pangkal, b, c, Vector3.FORWARD, EMAS.darkened(0.15))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, -0.02, 0)), Vector3(0.14, 0.08, 0.06), EMAS.darkened(0.1))
	var mesh := ArrayMesh.new()
	st.commit(mesh)
	mesh.surface_set_material(0, _bahan_emas())
	return mesh

func _partikel_kilau(jumlah: int, luas: float) -> CPUParticles3D:
	var c := CPUParticles3D.new()
	c.amount = jumlah
	c.lifetime = 1.3
	c.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	c.emission_sphere_radius = luas
	c.direction = Vector3.UP
	c.spread = 30.0
	c.initial_velocity_min = 0.2
	c.initial_velocity_max = 0.6
	c.gravity = Vector3.ZERO
	c.scale_amount_min = 0.4
	c.scale_amount_max = 1.0
	var qm := QuadMesh.new()
	qm.size = Vector2(0.12, 0.12)
	var b := StandardMaterial3D.new()
	b.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	b.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	b.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	b.albedo_texture = Perahu.tekstur_buih()
	b.albedo_color = Color("ffe9a8")
	b.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	qm.material = b
	c.mesh = qm
	return c

func _bangun_kerang() -> void:
	var mesh := _mesh_kerang()
	for th0: float in SUDUT_KERANG:
		var th := pulau.sudut_dermaga + th0
		var d := 0.92
		var q := pulau.titik_kutub(th, d)
		while q.y < pulau.y_laut + 0.25 and d > 0.6:
			d -= 0.02
			q = pulau.titik_kutub(th, d)
		var node := MeshInstance3D.new()
		node.mesh = mesh
		node.position = q + Vector3.UP * 0.55
		add_child(node)
		var kl := _partikel_kilau(8, 0.35)
		kl.position = node.position
		add_child(kl)
		kerang.append({"node": node, "kilau": kl, "pos": q, "ambil": false})

func _bangun_peti() -> void:
	pos_peti = pulau.titik["peti"]
	hadap_peti = pulau.titik["arah_peti"]
	peti = Node3D.new()
	peti.name = "PetiKuno"
	peti.transform = Transform3D(Basis.looking_at(-hadap_peti, Vector3.UP), pos_peti)
	add_child(peti)
	var st := Rakit.baru()
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.3, 0)), Vector3(1.1, 0.6, 0.7), KAYU)
	for x: float in [-0.42, 0.42]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(x, 0.3, 0)), Vector3(0.09, 0.62, 0.72), EMAS.darkened(0.2))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.45, 0.36)), Vector3(0.18, 0.2, 0.04), EMAS)
	Rakit.pasang(peti, st, Rakit.bahan_warna(0.7))
	tutup = Node3D.new()
	tutup.position = Vector3(0, 0.6, -0.35)
	peti.add_child(tutup)
	var tst := Rakit.baru()
	Rakit.kotak(tst, Transform3D(Basis(), Vector3(0, 0.12, 0.35)), Vector3(1.14, 0.24, 0.74), KAYU.lightened(0.08))
	for x: float in [-0.42, 0.42]:
		Rakit.kotak(tst, Transform3D(Basis(), Vector3(x, 0.12, 0.35)), Vector3(0.09, 0.26, 0.76), EMAS.darkened(0.2))
	Rakit.pasang(tutup, tst, Rakit.bahan_warna(0.7))
	var isi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.2
	sm.height = 0.4
	isi.mesh = sm
	isi.material_override = _bahan_emas()
	isi.position = Vector3(0, 0.55, 0)
	isi.name = "Kompas"
	peti.add_child(isi)
	kilau = _partikel_kilau(14, 0.6)
	kilau.position = pos_peti + Vector3.UP * 0.7
	add_child(kilau)
	var badan := StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	var cs := CollisionShape3D.new()
	var bx := BoxShape3D.new()
	bx.size = Vector3(1.1, 0.62, 0.7)
	cs.shape = bx
	cs.position = Vector3(0, 0.31, 0)
	badan.add_child(cs)
	peti.add_child(badan)

func mulai(k: KarakterJalan, kam: KameraJalan, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	for d in kerang:
		d["ambil"] = petualangan != null and petualangan.artefak.has("kalung_kerang")
		(d["node"] as Node3D).visible = not bool(d["ambil"])
		(d["kilau"] as CPUParticles3D).emitting = not bool(d["ambil"])
	peti_terbuka = petualangan != null and petualangan.artefak.has("kompas_kuno")
	tutup.rotation.x = -1.9 if peti_terbuka else 0.0
	kilau.emitting = not peti_terbuka
	(peti.get_node("Kompas") as Node3D).visible = not peti_terbuka
	dekat_peti = false
	aktif = true
	sibuk = false
	if not layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.connect(_saat_aksi)
	set_physics_process(true)
	set_process(true)

func berhenti() -> void:
	aktif = false
	sibuk = false
	if layar != null:
		if layar.aksi_ditekan.is_connected(_saat_aksi):
			layar.aksi_ditekan.disconnect(_saat_aksi)
		if dekat_peti:
			layar.atur_aksi("")
	dekat_peti = false
	pemain = null
	kamera = null
	layar = null
	set_physics_process(false)
	set_process(false)

func kerang_terkumpul() -> int:
	var n := 0
	for d in kerang:
		if d["ambil"]:
			n += 1
	return n

func teks() -> String:
	return "Kerang emas %d/%d" % [kerang_terkumpul(), JUMLAH_KERANG]

func _process(dt: float) -> void:
	waktu += dt
	for i in kerang.size():
		var d := kerang[i]
		var node: Node3D = d["node"]
		if not node.visible:
			continue
		node.rotation.y = waktu * 1.6 + float(i)
		node.position.y = (d["pos"] as Vector3).y + 0.55 + sin(waktu * 2.2 + float(i)) * 0.1

func _physics_process(_dt: float) -> void:
	if not aktif or sibuk or pemain == null:
		return
	var pos := pemain.global_position
	for d in kerang:
		if d["ambil"]:
			continue
		var q: Vector3 = d["pos"]
		if Vector2(pos.x - q.x, pos.z - q.z).length() < RADIUS_KERANG and absf(pos.y - q.y) < 2.0:
			_ambil_kerang(d)
	var dekat := not peti_terbuka and not pemain.terkunci and Vector2(pos.x - pos_peti.x, pos.z - pos_peti.z).length() < RADIUS_PETI
	if dekat != dekat_peti:
		dekat_peti = dekat
		layar.atur_aksi("BUKA PETI" if dekat else "")
		if dekat:
			layar.umumkan("Peti kuno!", "Tekan BUKA PETI untuk membukanya.", 2.5)

func _ambil_kerang(d: Dictionary) -> void:
	d["ambil"] = true
	(d["node"] as Node3D).visible = false
	var kl: CPUParticles3D = d["kilau"]
	kl.emitting = false
	var ledak := _partikel_kilau(24, 0.2)
	ledak.one_shot = true
	ledak.explosiveness = 0.9
	ledak.initial_velocity_min = 1.5
	ledak.initial_velocity_max = 3.0
	ledak.position = (d["node"] as Node3D).position
	add_child(ledak)
	ledak.emitting = true
	get_tree().create_timer(2.0).timeout.connect(ledak.queue_free)
	var n := kerang_terkumpul()
	if petualangan != null:
		petualangan.tambah_xp(XP_KERANG)
	if suara != null:
		suara.bunyi("benar", -5.0, 1.0 + float(n) * 0.06)
	pemain.reaksi("gembira", 0.8)
	if n >= JUMLAH_KERANG:
		if petualangan != null:
			petualangan.tambah_xp(XP_KALUNG)
			if not petualangan.artefak.has("kalung_kerang"):
				petualangan.artefak.append("kalung_kerang")
				petualangan.simpan()
		if layar != null:
			layar.umumkan("Kalung Kerang Emas!", "Kelima kerang emas terkumpul (+%d XP). Kerang dan siput laut membentuk cangkang dari kalsium karbonat yang mereka ambil dari air laut." % XP_KALUNG, 5.5)
		if suara != null:
			suara.bunyi("suara_yey", -4.0, 1.0, "Suara")
	elif layar != null:
		layar.umumkan("Kerang emas %d/%d" % [n, JUMLAH_KERANG], "+%d XP. Kerang lain tersebar di pantai pulau." % XP_KERANG, 2.2)
	if layar != null and petualangan != null:
		layar.xp(petualangan.xp)

func _saat_aksi() -> void:
	if not aktif or sibuk or not dekat_peti or peti_terbuka:
		return
	buka_peti()

func buka_peti() -> void:
	sibuk = true
	peti_terbuka = true
	dekat_peti = false
	layar.atur_aksi("")
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "terkejut"
	if kamera != null:
		var mata := pos_peti + hadap_peti * 2.6 + hadap_peti.cross(Vector3.UP) * 1.2 + Vector3.UP * 1.7
		kamera.sorot(Transform3D(Basis(), mata).looking_at(pos_peti + Vector3.UP * 0.5, Vector3.UP), 0.9)
	if suara != null:
		suara.bunyi("gerbang", -5.0, 1.3)
	var tw := create_tween()
	tw.tween_property(tutup, "rotation:x", -1.9, 0.9).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	var kompas := peti.get_node("Kompas") as Node3D
	tw.tween_property(kompas, "position:y", 1.6, 0.6).set_trans(Tween.TRANS_SINE)
	await tw.finished
	kilau.emitting = false
	if petualangan != null:
		petualangan.tambah_xp(XP_PETI)
		if not petualangan.artefak.has("kompas_kuno"):
			petualangan.artefak.append("kompas_kuno")
			petualangan.simpan()
	if layar != null:
		layar.umumkan("Rahasia ditemukan: Kompas Kuno!", "+%d XP. Pelaut Nusantara dahulu membaca arah dari bintang, angin, dan arus laut. Kompas memakai jarum magnet yang selalu menunjuk ke arah utara-selatan bumi." % XP_PETI, 6.5)
		if petualangan != null:
			layar.xp(petualangan.xp)
	if suara != null:
		suara.bunyi("selesai", -5.0)
		suara.bunyi("suara_yey", -4.0, 1.0, "Suara")
	await get_tree().create_timer(2.2).timeout
	kompas.visible = false
	kompas.position.y = 0.55
	if not aktif or pemain == null:
		sibuk = false
		return
	pemain.terkunci = false
	pemain.ekspresi = "santai"
	pemain.reaksi("gembira", 2.0)
	if kamera != null:
		kamera.ikuti(pemain, kamera.global_transform, kamera.yaw, 1.0)
	sibuk = false
