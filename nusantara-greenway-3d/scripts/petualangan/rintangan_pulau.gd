class_name RintanganPulau
extends Node3D

signal kena_rintangan(jenis: String)

const XP_KOTAK := 15
const KOTAK := [45.0, 74.0, 162.0, 228.0]
const KEPITING := [[15.0, 1.9, 0.0], [21.0, 2.5, 2.1], [27.0, 1.6, 4.0]]
const KELAPA := [[58.0, 1.0], [63.5, -1.0], [69.0, 1.0]]
const LUMPUR := Vector2(173.0, 183.0)
const LEBAR_LUMPUR := 3.6
const TUNGGUL := [[175.0, 0.6], [177.1, -0.5], [179.2, 0.5], [181.2, -0.4]]
const TINGGI_TUNGGUL := 0.5
const BATU_GULIR := [[196.0, 0.0], [205.0, 2.3], [214.0, 1.1]]
const LINTAS_BATU := 9.0
const JARI_BATU := 0.85
const PERIODE_BATU := 4.6
const LAMA_GULIR := 2.4
const TINGGI_KELAPA := 7.4
const JARI_KEPITING := 0.8
const LAMA_TENGGELAM := 1.8
const PASIR := Color("e0c48a")
const KEPITING_WARNA := Color("e0532c")
const LUMPUR_WARNA := Color("4a3826")
const BATU := Color("7d7468")

var pulau: PulauMisteri
var jalan := PackedVector3Array()
var panjang := PackedFloat32Array()
var total := 0.0
var aktif := false
var sibuk := false
var pemain: KarakterJalan
var kamera: KameraJalan
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var panel: PanelKuis
var bank: Dictionary = {}
var antrean: Array = []
var kotak: Array[KotakPertanyaan] = []
var kepiting: Array[Dictionary] = []
var kelapa: Array[Dictionary] = []
var batu: Array[Dictionary] = []
var petunjuk: Array[Dictionary] = []
var titik_cek: Array[float] = []
var badan: StaticBody3D
var gelembung: CPUParticles3D
var debu: CPUParticles3D
var waktu := 0.0
var jeda_kena := 0.0
var di_lumpur := 0.0
var kotak_dibuka := 0
var kotak_benar := 0
var kena := {"kepiting": 0, "kelapa": 0, "batu": 0, "lumpur": 0}
var rng := RandomNumberGenerator.new()

func bangun(p: PulauMisteri, veg: Vegetasi) -> void:
	pulau = p
	rng.seed = 2024
	jalan.clear()
	for q in p.jalan_setapak:
		jalan.append(Vector3(q.x, p.tinggi(q.x, q.z), q.z))
	panjang.resize(jalan.size())
	total = 0.0
	panjang[0] = 0.0
	for k in range(1, jalan.size()):
		total += Vector2(jalan[k].x - jalan[k - 1].x, jalan[k].z - jalan[k - 1].z).length()
		panjang[k] = total
	badan = StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	add_child(badan)
	_bangun_kepiting()
	_cek(KEPITING[0][0] - 3.0, "Kepiting pantai!", "Capitnya menjepit. Lompati atau tunggu ia menyamping menjauh.")
	_bangun_kelapa(veg)
	_cek(KELAPA[0][0] - 3.0, "Awas kelapa jatuh!", "Lihat bayangan bulat di tanah. Menyingkir sebelum kelapa jatuh.")
	_bangun_lumpur()
	_cek(LUMPUR.x - 2.0, "Rawa lumpur!", "Lumpur menyedot kaki. Melompatlah dari tunggul ke tunggul.")
	_bangun_batu()
	_cek(BATU_GULIR[0][0] - 4.0, "Batu bergulir!", "Batu besar menggelinding dari lereng gunung. Tunggu celah, lalu lari.")
	for s: float in KOTAK:
		var kp := KotakPertanyaan.new()
		add_child(kp)
		kp.global_position = titik(s) + Vector3.UP * 0.1
		kotak.append(kp)
	titik_cek.sort()
	visible = false
	set_physics_process(false)
	set_process(false)

func titik(s: float) -> Vector3:
	s = clampf(s, 0.0, total)
	for k in range(1, jalan.size()):
		if panjang[k] >= s:
			var f := (s - panjang[k - 1]) / maxf(panjang[k] - panjang[k - 1], 0.001)
			var q := jalan[k - 1].lerp(jalan[k], f)
			q.y = pulau.tinggi(q.x, q.z)
			return q
	return jalan[jalan.size() - 1]

func arah(s: float) -> Vector3:
	var d := titik(s + 0.8) - titik(s - 0.8)
	d.y = 0.0
	return d.normalized()

func samping(s: float) -> Vector3:
	return arah(s).cross(Vector3.UP).normalized()

func di_tanah(q: Vector3) -> Vector3:
	return Vector3(q.x, pulau.tinggi(q.x, q.z), q.z)

func jarak_jalan(pos: Vector3) -> Vector2:
	var terbaik := INF
	var hasil := Vector2.ZERO
	var d := Vector2(pos.x, pos.z)
	for k in range(1, jalan.size()):
		var a := Vector2(jalan[k - 1].x, jalan[k - 1].z)
		var b := Vector2(jalan[k].x, jalan[k].z)
		var ab := b - a
		var f := clampf((d - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var jarak := d.distance_to(a + ab * f)
		if jarak < terbaik:
			terbaik = jarak
			var sisi := signf((d - a).dot(Vector2(ab.y, -ab.x)))
			hasil = Vector2(lerpf(panjang[k - 1], panjang[k], f), jarak * sisi)
	return hasil

func _cek(s: float, judul: String, isi: String) -> void:
	titik_cek.append(maxf(s, 1.0))
	petunjuk.append({"s": s - 4.0, "judul": judul, "isi": isi, "sudah": false})

func _tabrak_kotak(t: Transform3D, ukuran: Vector3) -> void:
	var cs := CollisionShape3D.new()
	var bx := BoxShape3D.new()
	bx.size = ukuran
	cs.shape = bx
	cs.transform = t
	badan.add_child(cs)

func _tabrak_tabung(p: Vector3, jari: float, tinggi: float) -> void:
	var cs := CollisionShape3D.new()
	var sh := CylinderShape3D.new()
	sh.radius = jari
	sh.height = tinggi
	cs.shape = sh
	cs.position = p + Vector3.UP * tinggi / 2.0
	badan.add_child(cs)

func _model_kepiting() -> Node3D:
	var akar := Node3D.new()
	var st := Rakit.baru()
	var r := RandomNumberGenerator.new()
	r.seed = 77
	Rakit.gumpal(st, Vector3(0, 0.26, 0), Vector3(0.42, 0.17, 0.32), KEPITING_WARNA, r, 3, 8)
	Rakit.gumpal(st, Vector3(0, 0.33, 0.05), Vector3(0.3, 0.08, 0.22), KEPITING_WARNA.lightened(0.15), r, 2, 8)
	for s: float in [-1.0, 1.0]:
		Rakit.tabung(st, [Vector3(s * 0.12, 0.36, 0.22), Vector3(s * 0.14, 0.5, 0.26)], [0.03, 0.025], 5, KEPITING_WARNA.darkened(0.2))
		Rakit.gumpal(st, Vector3(s * 0.14, 0.53, 0.26), Vector3.ONE * 0.055, Color("111111"), r, 2, 5)
		for k in 3:
			var z := -0.14 + float(k) * 0.13
			Rakit.tabung(st, [Vector3(s * 0.32, 0.24, z), Vector3(s * 0.55, 0.3, z * 1.2), Vector3(s * 0.68, 0.02, z * 1.4)], [0.035, 0.03, 0.02], 4, KEPITING_WARNA.darkened(0.25))
	Rakit.pasang(akar, st, Rakit.bahan_warna(0.5))
	for s: float in [-1.0, 1.0]:
		var capit := Node3D.new()
		capit.name = "Capit%s" % ("K" if s > 0.0 else "R")
		capit.position = Vector3(s * 0.3, 0.3, 0.28)
		var cst := Rakit.baru()
		Rakit.tabung(cst, [Vector3.ZERO, Vector3(s * 0.12, 0.04, 0.2)], [0.05, 0.05], 5, KEPITING_WARNA.darkened(0.1))
		Rakit.gumpal(cst, Vector3(s * 0.16, 0.06, 0.32), Vector3(0.13, 0.1, 0.17), KEPITING_WARNA.lightened(0.05), r, 3, 6)
		Rakit.limas(cst, Transform3D(Basis(Vector3.RIGHT, -PI / 2.0), Vector3(s * 0.14, 0.1, 0.42)), Vector2(0.08, 0.05), Vector2(0.01, 0.01), 0.16, Color("f4e2c8"))
		Rakit.pasang(capit, cst, Rakit.bahan_warna(0.5))
		akar.add_child(capit)
	akar.scale = Vector3.ONE * 1.6
	return akar

func _bangun_kepiting() -> void:
	for d: Array in KEPITING:
		var node := _model_kepiting()
		add_child(node)
		kepiting.append({"s": float(d[0]), "laju": float(d[1]), "fase": float(d[2]), "node": node, "lintang": 0.0, "jepit": 0.0})

func _bangun_kelapa(veg: Vegetasi) -> void:
	var condong := 2.1
	var mesh: ArrayMesh = veg._mesh_kelapa(TINGGI_KELAPA, condong) if veg != null else null
	var bayang := StandardMaterial3D.new()
	bayang.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bayang.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bayang.albedo_color = Color(0.05, 0.04, 0.02, 0.55)
	var cakram := CylinderMesh.new()
	cakram.top_radius = 0.9
	cakram.bottom_radius = 0.9
	cakram.height = 0.02
	cakram.radial_segments = 20
	var bola := Rakit.baru()
	var r := RandomNumberGenerator.new()
	r.seed = 31
	Rakit.gumpal(bola, Vector3.ZERO, Vector3(0.24, 0.27, 0.24), Color("6b5a24"), r, 3, 7)
	var mesh_bola := ArrayMesh.new()
	bola.commit(mesh_bola)
	mesh_bola.surface_set_material(0, Rakit.bahan_warna(0.6))
	var puncak_lokal := Vector3(condong * 1.6, TINGGI_KELAPA, condong * sin(2.0) * 0.3)
	for d: Array in KELAPA:
		var s: float = d[0]
		var sisi: float = d[1]
		var sasaran := titik(s)
		var kn := samping(s) * sisi
		var pangkal := di_tanah(sasaran + kn * 3.4)
		var sumbu_x := -kn
		var b := Basis(sumbu_x, Vector3.UP, sumbu_x.cross(Vector3.UP))
		var pohon := MeshInstance3D.new()
		pohon.mesh = mesh
		pohon.transform = Transform3D(b, pangkal + Vector3.DOWN * 0.1)
		add_child(pohon)
		_tabrak_tabung(pangkal, 0.32, 3.0)
		var mahkota := pohon.transform * puncak_lokal + Vector3.DOWN * 0.45
		var jatuh := di_tanah(Vector3(mahkota.x, 0, mahkota.z))
		var buah := MeshInstance3D.new()
		buah.mesh = mesh_bola
		buah.position = mahkota
		add_child(buah)
		var bg := MeshInstance3D.new()
		bg.mesh = cakram
		bg.material_override = bayang
		bg.position = jatuh + Vector3.UP * 0.04
		bg.visible = false
		add_child(bg)
		kelapa.append({"s": s, "atas": mahkota, "bawah": jatuh, "buah": buah, "bayang": bg, "tahap": "tunggu", "t": rng.randf_range(0.5, 2.5), "vy": 0.0, "guling": Vector3.ZERO})

func _bangun_lumpur() -> void:
	var st := Rakit.baru()
	var langkah := 24
	var lebar_ruas := 10
	for i in langkah:
		for j in lebar_ruas:
			var s0 := lerpf(LUMPUR.x, LUMPUR.y, float(i) / float(langkah))
			var s1 := lerpf(LUMPUR.x, LUMPUR.y, float(i + 1) / float(langkah))
			var l0 := lerpf(-LEBAR_LUMPUR, LEBAR_LUMPUR, float(j) / float(lebar_ruas))
			var l1 := lerpf(-LEBAR_LUMPUR, LEBAR_LUMPUR, float(j + 1) / float(lebar_ruas))
			var a := _titik_lumpur(s0, l0)
			var b := _titik_lumpur(s1, l0)
			var c := _titik_lumpur(s1, l1)
			var d := _titik_lumpur(s0, l1)
			var w := LUMPUR_WARNA.lerp(Color("2f2418"), rng.randf() * 0.5)
			Rakit.segi4(st, a, b, c, d, Vector3.UP, w)
	var bahan := Rakit.bahan_warna(0.8)
	bahan.metallic_specular = 0.15
	Rakit.pasang(self, st, bahan).name = "RawaLumpur"
	var kayu := Rakit.baru()
	for d: Array in TUNGGUL:
		var q := di_tanah(titik(float(d[0])) + samping(float(d[0])) * float(d[1]))
		Rakit.tabung(kayu, [q + Vector3.DOWN * 0.2, q + Vector3.UP * TINGGI_TUNGGUL], [0.5, 0.46], 9, Color("6b4a2c"), Color("b08a5a"))
		_tabrak_tabung(q + Vector3.DOWN * 0.2, 0.48, TINGGI_TUNGGUL + 0.2)
	var dinding := Rakit.baru()
	var n := int((LUMPUR.y - LUMPUR.x + 4.0) / 1.3)
	for i in n + 1:
		var s := LUMPUR.x - 2.0 + float(i) * 1.3
		for sisi: float in [-1.0, 1.0]:
			var q := di_tanah(titik(s) + samping(s) * sisi * (LEBAR_LUMPUR + 0.9))
			var j := rng.randf_range(0.9, 1.2)
			Rakit.gumpal(dinding, q + Vector3.UP * 0.9, Vector3(j, 1.15, j), BATU.lerp(Color("4f6b2a"), rng.randf() * 0.4), rng, 3, 6)
			_tabrak_tabung(q, 0.9, 2.4)
	Rakit.pasang(self, kayu, Rakit.bahan_warna(0.9))
	Rakit.pasang(self, dinding, Rakit.bahan_warna(0.95))
	gelembung = CPUParticles3D.new()
	gelembung.amount = 14
	gelembung.lifetime = 1.4
	gelembung.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	gelembung.emission_box_extents = Vector3(LEBAR_LUMPUR * 0.8, 0.02, (LUMPUR.y - LUMPUR.x) * 0.45)
	gelembung.direction = Vector3.UP
	gelembung.spread = 5.0
	gelembung.initial_velocity_min = 0.05
	gelembung.initial_velocity_max = 0.2
	gelembung.gravity = Vector3.ZERO
	gelembung.scale_amount_min = 0.5
	gelembung.scale_amount_max = 1.0
	var sm := SphereMesh.new()
	sm.radius = 0.09
	sm.height = 0.12
	sm.radial_segments = 6
	sm.rings = 3
	var bg := StandardMaterial3D.new()
	bg.albedo_color = Color("5a4630")
	bg.roughness = 0.2
	sm.material = bg
	gelembung.mesh = sm
	var tengah := (LUMPUR.x + LUMPUR.y) / 2.0
	var m := arah(tengah)
	gelembung.transform = Transform3D(Basis(m.cross(Vector3.UP), Vector3.UP, -m), titik(tengah) + Vector3.UP * 0.06)
	add_child(gelembung)

func _titik_lumpur(s: float, l: float) -> Vector3:
	var q := titik(s) + samping(s) * l
	return Vector3(q.x, pulau.tinggi(q.x, q.z) + 0.11, q.z)

func _bangun_batu() -> void:
	var st := Rakit.baru()
	var r := RandomNumberGenerator.new()
	r.seed = 909
	Rakit.gumpal(st, Vector3.ZERO, Vector3.ONE * JARI_BATU, BATU, r, 4, 8)
	Rakit.gumpal(st, Vector3(0.3, 0.45, 0.2), Vector3(0.35, 0.18, 0.3), Color("587a35"), r, 2, 6)
	var mesh := ArrayMesh.new()
	st.commit(mesh)
	mesh.surface_set_material(0, Rakit.bahan_warna(0.95))
	debu = CPUParticles3D.new()
	debu.emitting = false
	debu.one_shot = true
	debu.amount = 16
	debu.lifetime = 0.9
	debu.explosiveness = 0.85
	debu.direction = Vector3.UP
	debu.spread = 70.0
	debu.initial_velocity_min = 1.0
	debu.initial_velocity_max = 2.5
	debu.gravity = Vector3(0, -2, 0)
	debu.scale_amount_min = 0.4
	debu.scale_amount_max = 0.9
	var qm := QuadMesh.new()
	qm.size = Vector2(0.8, 0.8)
	var bd := StandardMaterial3D.new()
	bd.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bd.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bd.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	bd.albedo_texture = Perahu.tekstur_buih()
	bd.albedo_color = Color("c9b48a")
	qm.material = bd
	debu.mesh = qm
	add_child(debu)
	for d: Array in BATU_GULIR:
		var s: float = d[0]
		var kn := samping(s)
		var a := titik(s) + kn * LINTAS_BATU
		var b := titik(s) - kn * LINTAS_BATU
		if pulau.tinggi(b.x, b.z) > pulau.tinggi(a.x, a.z):
			var tukar := a
			a = b
			b = tukar
		var node := MeshInstance3D.new()
		node.mesh = mesh
		add_child(node)
		batu.append({"s": s, "a": a, "b": b, "fase": float(d[1]), "node": node, "pos": a, "putar": 0.0, "debu": false})

func mulai(k: KarakterJalan, kam: KameraJalan, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat()
	antrean.clear()
	if panel == null:
		panel = PanelKuis.new()
		panel.teks_hadiah = "+%d XP." % XP_KOTAK
		panel.teks_lanjut = "Lanjut menjelajah"
		add_child(panel)
		panel.dijawab.connect(_saat_dijawab)
	for kp in kotak:
		kp.aktif = true
		kp.visible = true
		kp.sisa_muncul = 0.0
	for p in petunjuk:
		p["sudah"] = false
	for key in kena:
		kena[key] = 0
	kotak_dibuka = 0
	kotak_benar = 0
	di_lumpur = 0.0
	visible = true
	aktif = true
	sibuk = false
	set_physics_process(true)
	set_process(true)

func berhenti() -> void:
	aktif = false
	sibuk = false
	if pemain != null:
		pemain.pengali_laju = 1.0
	pemain = null
	kamera = null
	layar = null
	visible = false
	set_physics_process(false)
	set_process(false)
	if panel != null and panel.visible:
		panel.visible = false

func _process(dt: float) -> void:
	waktu += dt
	for c in kepiting:
		var node: Node3D = c["node"]
		var s: float = c["s"]
		var l := sin(waktu * float(c["laju"]) * 0.55 + float(c["fase"])) * 2.6
		c["lintang"] = l
		var q := di_tanah(titik(s) + samping(s) * l)
		var maju := arah(s)
		node.global_transform = Transform3D(Basis(maju.cross(Vector3.UP), Vector3.UP, -maju).rotated(Vector3.UP, PI), q)
		node.position.y += absf(sin(waktu * 14.0 + float(c["fase"]))) * 0.04
		c["jepit"] = maxf(float(c["jepit"]) - dt, 0.0)
		var buka := 0.35 + sin(waktu * 6.0 + float(c["fase"])) * 0.2 + float(c["jepit"]) * 0.8
		(node.get_node("CapitK") as Node3D).rotation.y = -buka
		(node.get_node("CapitR") as Node3D).rotation.y = buka
	for b in batu:
		var t := fmod(waktu + float(b["fase"]), PERIODE_BATU)
		var node: MeshInstance3D = b["node"]
		if t > LAMA_GULIR:
			node.visible = false
			b["debu"] = false
			continue
		node.visible = true
		var f := t / LAMA_GULIR
		var a: Vector3 = b["a"]
		var c2: Vector3 = b["b"]
		var q := a.lerp(c2, f)
		q = di_tanah(q) + Vector3.UP * (JARI_BATU * 0.95)
		var gerak := q - (b["pos"] as Vector3)
		b["pos"] = q
		var sumbu := Vector3(gerak.z, 0, -gerak.x).normalized()
		if sumbu != Vector3.ZERO:
			b["putar"] = float(b["putar"]) + gerak.length() / JARI_BATU
			node.global_transform = Transform3D(Basis(sumbu, -float(b["putar"])), q)
		else:
			node.global_position = q
		if not bool(b["debu"]) and f > 0.02:
			b["debu"] = true
			if suara != null and pemain != null and pemain.global_position.distance_to(q) < 28.0:
				suara.bunyi_3d("benturan", q, -6.0, 0.45)

func _physics_process(dt: float) -> void:
	for d in kelapa:
		_kelapa(d, dt)
	if not aktif or sibuk or pemain == null:
		return
	if pemain.terkunci:
		pemain.pengali_laju = 1.0
		return
	jeda_kena = maxf(jeda_kena - dt, 0.0)
	var pos := pemain.global_position
	var posisi := jarak_jalan(pos)
	_tampilkan_petunjuk(posisi.x)
	for kp in kotak:
		if kp.kena(pos):
			_buka_kotak(kp)
			return
	var kaki := pos.y - pulau.tinggi(pos.x, pos.z)
	for c in kepiting:
		var node: Node3D = c["node"]
		var d := Vector2(pos.x - node.global_position.x, pos.z - node.global_position.z)
		if jeda_kena <= 0.0 and d.length() < JARI_KEPITING and kaki < 0.45:
			c["jepit"] = 0.6
			_terpental("kepiting", Vector3(d.x, 0, d.y).normalized(), 4.5, 4.0, "terkejut")
	for b in batu:
		var node: MeshInstance3D = b["node"]
		if not node.visible:
			continue
		var q: Vector3 = b["pos"]
		var d := Vector2(pos.x - q.x, pos.z - q.z)
		if jeda_kena <= 0.0 and d.length() < JARI_BATU + 0.45 and pos.y < q.y + JARI_BATU:
			var gulir := ((b["b"] as Vector3) - (b["a"] as Vector3))
			gulir.y = 0.0
			_terpental("batu", gulir.normalized() * 0.8 + Vector3(d.x, 0, d.y).normalized() * 0.4, 7.5, 5.5, "terkejut")
			if kamera != null and kamera.has_method("guncang"):
				kamera.guncang(0.6)
	var dalam_lumpur := posisi.x > LUMPUR.x + 0.2 and posisi.x < LUMPUR.y - 0.2 and absf(posisi.y) < LEBAR_LUMPUR - 0.2 and pemain.is_on_floor() and kaki < 0.3
	if dalam_lumpur:
		if di_lumpur == 0.0:
			if suara != null:
				suara.bunyi("cipratan", -8.0, 0.6)
			if layar != null:
				layar.umumkan("Terperosok lumpur!", "Cepat lompat ke tunggul terdekat.", 1.6)
		di_lumpur += dt
		pemain.pengali_laju = 0.3
		if di_lumpur > LAMA_TENGGELAM:
			_tenggelam_lumpur(posisi.x)
	else:
		di_lumpur = 0.0
		pemain.pengali_laju = 1.0

func _kelapa(d: Dictionary, dt: float) -> void:
	var buah: MeshInstance3D = d["buah"]
	var bg: MeshInstance3D = d["bayang"]
	var atas: Vector3 = d["atas"]
	var bawah: Vector3 = d["bawah"]
	match String(d["tahap"]):
		"tunggu":
			d["t"] = float(d["t"]) - dt
			buah.position = atas
			buah.visible = true
			if float(d["t"]) <= 0.0:
				if pemain == null or not aktif or pemain.global_position.distance_to(bawah) > 18.0:
					d["t"] = 1.0
					return
				d["tahap"] = "goyang"
				d["t"] = 1.1
				bg.visible = true
		"goyang":
			d["t"] = float(d["t"]) - dt
			var f := 1.0 - float(d["t"]) / 1.1
			bg.scale = Vector3.ONE * lerpf(0.35, 1.0, f)
			buah.position = atas + Vector3(sin(waktu * 40.0) * 0.05, 0, cos(waktu * 37.0) * 0.05)
			if float(d["t"]) <= 0.0:
				d["tahap"] = "jatuh"
				d["vy"] = 0.0
		"jatuh":
			d["vy"] = float(d["vy"]) - 22.0 * dt
			buah.position.y += float(d["vy"]) * dt
			if buah.position.y <= bawah.y + 0.25:
				buah.position.y = bawah.y + 0.25
				bg.visible = false
				d["tahap"] = "guling"
				d["t"] = 1.6
				var acak := Vector3(rng.randf_range(-1, 1), 0, rng.randf_range(-1, 1)).normalized()
				d["guling"] = acak * 1.6
				if suara != null and pemain != null and pemain.global_position.distance_to(bawah) < 25.0:
					suara.bunyi_3d("benturan", bawah, -4.0, 1.5)
				if aktif and not sibuk and pemain != null and not pemain.terkunci:
					var pos := pemain.global_position
					var dd := Vector2(pos.x - bawah.x, pos.z - bawah.z)
					if dd.length() < 1.05 and pos.y - bawah.y < 2.2:
						_terpental("kelapa", Vector3(dd.x, 0, dd.y).normalized() if dd.length() > 0.05 else Vector3.FORWARD, 3.0, 3.0, "kecewa")
		"guling":
			d["t"] = float(d["t"]) - dt
			var g: Vector3 = d["guling"]
			buah.position += g * dt
			buah.position.y = pulau.tinggi(buah.position.x, buah.position.z) + 0.25
			buah.rotate_object_local(Vector3.RIGHT, dt * 8.0)
			d["guling"] = g * (1.0 - 1.5 * dt)
			if float(d["t"]) <= 0.0:
				buah.visible = false
				buah.rotation = Vector3.ZERO
				d["tahap"] = "tunggu"
				d["t"] = rng.randf_range(1.2, 2.8)

func _terpental(jenis: String, arah_keluar: Vector3, kuat: float, naik: float, wajah: String) -> void:
	if arah_keluar == Vector3.ZERO:
		arah_keluar = Vector3.FORWARD
	pemain.velocity = arah_keluar.normalized() * kuat + Vector3.UP * naik
	pemain.reaksi(wajah, 1.2)
	pemain.wajah.goyang(0.8)
	jeda_kena = 1.0
	kena[jenis] = int(kena[jenis]) + 1
	kena_rintangan.emit(jenis)
	if suara != null:
		suara.bunyi("benturan", -8.0, 1.25)
		suara.bunyi("suara_aduh", -4.0, randf_range(0.95, 1.08), "Suara")

func _tampilkan_petunjuk(s: float) -> void:
	for p in petunjuk:
		if not p["sudah"] and s > float(p["s"]) and s < float(p["s"]) + 6.0:
			p["sudah"] = true
			if layar != null:
				layar.umumkan(p["judul"], p["isi"], 3.2)
			if suara != null:
				suara.bunyi("suara_ayo", -8.0, 1.0, "Suara")

func titik_aman(s: float) -> float:
	var hasil := 0.5
	for c in titik_cek:
		if c < s:
			hasil = c
	return hasil

func _tenggelam_lumpur(s: float) -> void:
	kena["lumpur"] = int(kena["lumpur"]) + 1
	kena_rintangan.emit("lumpur")
	di_lumpur = 0.0
	if suara != null:
		suara.bunyi("cipratan", -3.0, 0.7)
		suara.bunyi("suara_yah", -5.0, 1.0, "Suara")
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.pengali_laju = 1.0
	pemain.reaksi("kecewa", 1.6)
	await get_tree().create_timer(0.55).timeout
	if pemain == null or not aktif:
		sibuk = false
		return
	var s_aman := minf(titik_aman(s), LUMPUR.x - 1.0)
	var p := titik(s_aman) + Vector3.UP * 0.3
	var maju := arah(s_aman)
	pemain.tempatkan(p, atan2(maju.x, maju.z))
	pemain.terkunci = false
	if kamera != null:
		kamera.ikuti(pemain, kamera.global_transform, atan2(-maju.x, -maju.z), 0.5)
	sibuk = false

func _ambil_soal() -> Dictionary:
	if antrean.is_empty():
		antrean = (bank.get("soal", []) as Array).duplicate()
		antrean.shuffle()
	if antrean.is_empty():
		return {}
	return antrean.pop_back()

func _buka_kotak(kp: KotakPertanyaan) -> void:
	kp.ambil()
	kp.sisa_muncul = INF
	kotak_dibuka += 1
	if suara != null:
		suara.bunyi("kotak_pecah", -4.0)
	var s := _ambil_soal()
	if s.is_empty():
		return
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "fokus"
	panel.tampil(s, "Kotak Pertanyaan %d dari %d" % [kotak_dibuka, kotak.size()])

func _saat_dijawab(benar: bool) -> void:
	if not sibuk or pemain == null:
		sibuk = false
		return
	if benar:
		kotak_benar += 1
	if benar and petualangan != null:
		petualangan.tambah_xp(XP_KOTAK)
	if layar != null and petualangan != null:
		layar.xp(petualangan.xp)
	pemain.ekspresi = "santai"
	pemain.reaksi("gembira" if benar else "kecewa", 2.0)
	if suara != null:
		suara.bunyi("suara_yey" if benar else "suara_yah", -5.0, 1.0, "Suara")
	pemain.terkunci = false
	sibuk = false
