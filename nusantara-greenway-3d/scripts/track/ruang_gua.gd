class_name RuangGua
extends Node3D

const UKURAN_LANDASAN := Vector3(3.6, 0.7, 3.4)
const KAYU := Color("8a6238")
const JATAH_CICIL := 30

var lorong: LorongGua
var pintu: Array[Dictionary] = []
var lentera: OmniLight3D
var papan: Array[Dictionary] = []
var bongkah: Array[Dictionary] = []
var landasan: Array[Dictionary] = []
var debu: CPUParticles3D
var cicil := false:
	set(ya):
		cicil = ya
		napas_lalu = Time.get_ticks_msec()
var napas_lalu := 0
var s := {}
var rng := RandomNumberGenerator.new()

func _napas() -> void:
	if cicil and Time.get_ticks_msec() - napas_lalu > JATAH_CICIL:
		await get_tree().process_frame
		napas_lalu = Time.get_ticks_msec()

func _cahaya_dasar() -> void:
	lentera = OmniLight3D.new()
	lentera.light_color = Color("ffd9a0")
	lentera.light_energy = 1.5
	lentera.omni_range = 9.0
	lentera.omni_attenuation = 1.3
	lentera.shadow_enabled = false
	add_child(lentera)
	var redup := DirectionalLight3D.new()
	redup.rotation_degrees = Vector3(-58, -30, 0)
	redup.light_color = Color(0.72, 0.84, 1.0)
	redup.light_energy = 0.5
	redup.shadow_enabled = false
	add_child(redup)

func _tempel(sj: float, sisi: float, naik := 0.0, dekat := 0.93) -> Vector3:
	return lorong.titik(sj, sisi * lorong.lebar_di(sj) * dekat, naik)

func _gugus(sj: float, sisi: float, besar: float, warna: Color, jari: float, kuat := 1.0, naik := 0.0) -> void:
	var tegak := (Vector3.UP * (1.0 if naik < 1.0 else 0.35) - lorong.kanan(sj) * sisi * 0.55).normalized()
	lorong.kristal(_tempel(sj, sisi, naik - 0.15), tegak, besar, warna, jari, kuat)

func _pintu(sj: float) -> void:
	var p := lorong.titik(sj)
	var maju := lorong.maju(sj)
	var kn := lorong.kanan(sj)
	var b := Basis(kn, Vector3.UP, -maju)
	var w := lorong.lebar_di(sj)
	var h := lorong.tinggi_di(sj)
	var st := Rakit.baru()
	for sisi: float in [-1.0, 1.0]:
		var luar := (w + 1.6 - 1.9) * 0.5
		Rakit.kotak_halus(st, Transform3D(b, p + kn * sisi * (1.9 + luar) + Vector3.UP * (h * 0.5)), Vector3(luar * 2.0, h + 2.2, 1.3), Color.WHITE, 0.12, 1)
		for y in 4:
			Rakit.kotak_halus(st, Transform3D(b, p + kn * sisi * 2.25 + Vector3.UP * (0.42 + float(y) * 0.92) + maju * -0.72), Vector3(0.78, 0.8, 0.34), Color(1.25, 1.2, 1.1), 0.07, 1)
		var cs := CollisionShape3D.new()
		var kotak := BoxShape3D.new()
		kotak.size = Vector3(luar * 2.0, h + 2.0, 1.5)
		cs.shape = kotak
		cs.transform = Transform3D(b, p + kn * sisi * (1.9 + luar) + Vector3.UP * h * 0.5)
		lorong.badan.add_child(cs)
	Rakit.kotak_halus(st, Transform3D(b, p + Vector3.UP * (3.7 + (h - 3.7 + 1.4) * 0.5)), Vector3(3.9, h - 3.7 + 1.4, 1.3), Color.WHITE, 0.1, 1)
	Rakit.kotak_halus(st, Transform3D(b, p + Vector3.UP * 3.95 - maju * 0.62), Vector3(5.6, 0.62, 0.6), Color(1.3, 1.25, 1.1), 0.09, 1)
	lorong.pasang_batu(st)
	var daun := AnimatableBody3D.new()
	daun.collision_layer = 0
	daun.set_collision_layer_value(6, true)
	daun.collision_mask = 0
	daun.sync_to_physics = false
	daun.transform = Transform3D(b, p)
	add_child(daun)
	var ps := Rakit.baru()
	Rakit.kotak_halus(ps, Transform3D(Basis(), Vector3(0, 1.8, 0)), Vector3(3.86, 3.8, 0.55), Color("5d5149"), 0.08, 1)
	for x: float in [-1.25, 0.0, 1.25]:
		Rakit.kotak_halus(ps, Transform3D(Basis(), Vector3(x, 1.8, 0.3)), Vector3(0.95, 3.1, 0.12), Color("77685b"), 0.04, 1)
	var arr := Rakit.selesai(ps)
	var mi := MeshInstance3D.new()
	mi.mesh = arr
	mi.material_override = BahanAlam.batu(0.92, false, 0.0)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	daun.add_child(mi)
	var bentuk := CollisionShape3D.new()
	var k2 := BoxShape3D.new()
	k2.size = Vector3(3.9, 3.9, 0.7)
	bentuk.shape = k2
	bentuk.position.y = 1.9
	daun.add_child(bentuk)
	pintu.append({"badan": daun, "y": p.y, "s": sj, "buka": 0.0})

func buka_pintu(i: int, f: float) -> void:
	var d := pintu[i]
	d["buka"] = f
	(d["badan"] as Node3D).position.y = float(d["y"]) - 4.1 * f

func _tiang_batu(sj: float, x: float, jari: float, dalam: float) -> void:
	var p := lorong.titik(sj, x)
	var st := Rakit.baru()
	Rakit.putar(st, Transform3D(Basis(Vector3.UP, rng.randf() * TAU), p), [Vector2(jari * 1.5, -dalam - 1.0), Vector2(jari * 1.05, -dalam * 0.6), Vector2(jari * 0.8, -4.0), Vector2(jari * 0.92, -1.2), Vector2(jari * 1.04, -0.35), Vector2(jari, 0.0), Vector2(0.0, 0.02)], 14, Color.WHITE)
	lorong.pasang_batu(st)
	var cs := CollisionShape3D.new()
	var c := CylinderShape3D.new()
	c.radius = jari
	c.height = 3.0
	cs.shape = c
	cs.position = p + Vector3.DOWN * 1.49
	lorong.badan.add_child(cs)

func _bidang(ukuran: Vector2, bahan: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var m := PlaneMesh.new()
	m.size = ukuran
	mi.mesh = m
	mi.material_override = bahan
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return mi

func _bahan_nyala(warna: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = warna
	return m

func _jamur(ruang: LorongGua, topi: SurfaceTool, tangkai: SurfaceTool, p: Vector3, h: float) -> void:
	var r := h * 0.42
	Rakit.putar(tangkai, Transform3D(Basis(Vector3.RIGHT, rng.randf_range(-0.08, 0.08)), p), [Vector2(h * 0.12, 0.0), Vector2(h * 0.07, h * 0.3), Vector2(h * 0.055, h * 0.7), Vector2(h * 0.08, h * 0.92)], 10, Color(1.7, 1.6, 1.5))
	var t := Transform3D(Basis(), p + Vector3.UP * h * 0.86)
	var profil := []
	for i in 8:
		var a := PI * 0.5 * float(i) / 7.0
		profil.append(Vector2(cos(a) * r, sin(a) * r * 0.62))
	Rakit.putar(topi, t, [Vector2(0.0, h * 0.03), Vector2(r * 0.7, -h * 0.01), Vector2(r, 0.0)] + profil.slice(1), 18, Color.WHITE)
	ruang.tambah_pendar(t.origin, Color("ff8fc4"), r * 3.0)
	ruang.tambah_lampu(t.origin + Vector3.DOWN * 1.0, Color("ff8fc4"), h * 1.8, 0.8)

func _alas(sj: float) -> Basis:
	return Basis(lorong.kanan(sj), Vector3.UP, -lorong.maju(sj))

func _terjun(atas: Vector3, luar: Vector3, sepanjang: Vector3, turun: float, lebar_atas: float) -> Vector3:
	var jatuh := []
	var lebar := []
	for i in 9:
		var f := float(i) / 8.0
		jatuh.append(atas - luar * (1.5 + 2.2 * sqrt(f)) + Vector3.DOWN * f * turun)
		lebar.append(lebar_atas * (1.0 + 0.6 * f))
	var mi := MeshInstance3D.new()
	mi.mesh = Rakit.pita_air(jatuh, lebar, sepanjang)
	mi.material_override = BahanGua.terjun()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	var buih := CPUParticles3D.new()
	buih.amount = 22
	buih.lifetime = 1.5
	buih.position = jatuh[8]
	buih.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	buih.emission_sphere_radius = 2.0
	buih.direction = Vector3.UP
	buih.spread = 50.0
	buih.initial_velocity_min = 0.6
	buih.initial_velocity_max = 1.8
	buih.gravity = Vector3(0, -0.5, 0)
	buih.scale_amount_min = 1.2
	buih.scale_amount_max = 3.0
	buih.mesh = EfekBenturan.butiran(1.0, Color(0.6, 0.85, 0.95, 0.16))
	add_child(buih)
	return jatuh[8]

func _tabung_padat(p: Vector3, jari: float, tinggi: float) -> void:
	var cs := CollisionShape3D.new()
	var c := CylinderShape3D.new()
	c.radius = jari
	c.height = tinggi
	cs.shape = c
	cs.position = p + Vector3.UP * tinggi * 0.5
	lorong.badan.add_child(cs)

func _kotak_padat(t: Transform3D, ukuran: Vector3) -> void:
	var cs := CollisionShape3D.new()
	var k := BoxShape3D.new()
	k.size = ukuran
	cs.shape = k
	cs.transform = t
	lorong.badan.add_child(cs)

func _badan_gerak(t: Transform3D, bentuk: Shape3D, naik := 0.0) -> AnimatableBody3D:
	var badan := AnimatableBody3D.new()
	badan.sync_to_physics = false
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	badan.transform = t
	add_child(badan)
	var cs := CollisionShape3D.new()
	cs.shape = bentuk
	cs.position.y = naik
	badan.add_child(cs)
	return badan

func _pasang(induk: Node3D, st: SurfaceTool, bahan: Material) -> MeshInstance3D:
	var mi := Rakit.pasang(induk, st, bahan)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

func _papan_rapuh(a: float, panjang: float, jatuh: float) -> float:
	var bahan := BahanAlam.kayu(0.92)
	var st := Rakit.baru()
	Rakit.kotak_halus(st, Transform3D.IDENTITY, Vector3(2.5, 0.09, 0.5), KAYU, 0.025, 1)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(-0.95, -0.06, 0)), Vector3(0.09, 0.05, 0.58), KAYU.darkened(0.25))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0.95, -0.06, 0)), Vector3(0.09, 0.05, 0.58), KAYU.darkened(0.25))
	var mesh := Rakit.selesai(st)
	var n := int(panjang / 0.58)
	for i in n:
		var sj := a - 0.4 + (float(i) + 0.5) * 0.58
		var badan := AnimatableBody3D.new()
		badan.sync_to_physics = false
		badan.collision_layer = 0
		badan.set_collision_layer_value(6, true)
		badan.collision_mask = 0
		var lentur := -0.35 * sin(PI * float(i) / float(n - 1))
		var t := Transform3D(Basis(lorong.kanan(sj), Vector3.UP, -lorong.maju(sj)), lorong.titik(sj, 0.0, lentur - 0.04))
		badan.transform = t
		add_child(badan)
		var cs := CollisionShape3D.new()
		var kotak := BoxShape3D.new()
		kotak.size = Vector3(2.5, 0.12, 0.62)
		cs.shape = kotak
		badan.add_child(cs)
		var mi := MeshInstance3D.new()
		mi.mesh = mesh
		mi.material_override = bahan
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.rotation.z = rng.randf_range(-0.03, 0.03)
		badan.add_child(mi)
		papan.append({"badan": badan, "rupa": mi, "bentuk": cs, "t": t, "s": sj, "injak": -1.0, "vy": 0.0, "kukuh": i == 0 or i == n - 1, "jatuh": jatuh})
	var b := a - 0.4 + float(n) * 0.58
	var tali := Rakit.baru()
	for sisi: float in [-1.0, 1.0]:
		var jalur := []
		var jari := []
		for i in 13:
			var f := float(i) / 12.0
			jalur.append(lorong.titik(lerpf(a - 0.5, b + 0.3, f), sisi * 1.3, 1.05 - 0.55 * sin(PI * f)))
			jari.append(0.04)
		Rakit.tabung(tali, jalur, jari, 6, Color("c2a66b"))
		for ujung: float in [a - 0.6, b + 0.4]:
			var p := lorong.titik(ujung, sisi * 1.35)
			Rakit.tabung(tali, [p + Vector3.DOWN * 0.4, p + Vector3.UP * 1.3], [0.14, 0.11], 8, KAYU, KAYU.lightened(0.1))
	Rakit.pasang(self, tali, bahan).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return b

func _bongkah() -> void:
	var bahan_bg := Rakit.bahan_bayangan(0.85)
	var bahan_awas := BahanAlam.lingkaran(Color("ff6a3d"))
	for i in 6:
		var st := Rakit.baru()
		Rakit.gumpal(st, Vector3.ZERO, Vector3(0.75, 0.68, 0.75), Color("8d8078"), rng, 6, 10)
		var mi := Rakit.pasang(self, st, BahanAlam.batu(0.94, false, 0.0))
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		var tanda := _bidang(Vector2(2.6, 2.6), bahan_awas)
		tanda.visible = false
		var bayang := _bidang(Vector2(2.0, 2.0), bahan_bg)
		bayang.visible = false
		bongkah.append({"batu": mi, "tanda": tanda, "bayang": bayang, "tahap": "diam", "t": 0.0, "vy": 0.0, "bawah": Vector3.ZERO})
	debu = CPUParticles3D.new()
	debu.emitting = false
	debu.one_shot = true
	debu.amount = 16
	debu.lifetime = 0.8
	debu.explosiveness = 0.95
	debu.direction = Vector3.UP
	debu.spread = 80.0
	debu.initial_velocity_min = 1.5
	debu.initial_velocity_max = 3.5
	debu.gravity = Vector3(0, -3.0, 0)
	debu.scale_amount_min = 0.6
	debu.scale_amount_max = 1.5
	debu.mesh = EfekBenturan.butiran(0.8, Color(0.66, 0.6, 0.54, 0.4))
	add_child(debu)

func _landasan_di(sj: float, ayun: float, lama: float, fase: float, x := 0.0, maju := 0.0) -> void:
	var badan := AnimatableBody3D.new()
	badan.sync_to_physics = false
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	var b := Basis(lorong.kanan(sj), Vector3.UP, -lorong.maju(sj))
	badan.transform = Transform3D(b, lorong.titik(sj, 0.0, -0.35))
	add_child(badan)
	var cs := CollisionShape3D.new()
	var kotak := BoxShape3D.new()
	kotak.size = UKURAN_LANDASAN
	cs.shape = kotak
	badan.add_child(cs)
	var rupa := Node3D.new()
	rupa.top_level = true
	badan.add_child(rupa)
	var st := Rakit.baru()
	Rakit.kotak_halus(st, Transform3D.IDENTITY, UKURAN_LANDASAN, Color("9a8f86"), 0.14, 2)
	Rakit.kotak_halus(st, Transform3D(Basis(), Vector3(0, UKURAN_LANDASAN.y * 0.5, 0)), Vector3(2.7, 0.06, 2.5), Color("b9ab98"), 0.02, 1)
	Rakit.putar(st, Transform3D(Basis(), Vector3(0, -0.3, 0)), [Vector2(0.0, -1.5), Vector2(0.6, -0.9), Vector2(1.35, 0.0)], 9, Color("6d655f"))
	Rakit.pasang(rupa, st, BahanAlam.batu(0.92, false, 0.0)).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var garis := MeshInstance3D.new()
	var gs := Rakit.baru()
	for sisi in 4:
		var bs := Basis(Vector3.UP, PI * 0.5 * float(sisi))
		Rakit.kotak(gs, Transform3D(bs, bs * Vector3(0, -0.05, 1.71 if sisi % 2 == 0 else 1.81)), Vector3(3.0, 0.07, 0.03), Color.WHITE)
	garis.mesh = Rakit.selesai(gs)
	garis.material_override = BahanGua.kristal(BahanGua.SIAN)
	garis.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	rupa.add_child(garis)
	landasan.append({"badan": badan, "rupa": rupa, "s": sj, "ayun": ayun, "waktu": lama, "fase": fase, "x": x, "maju": maju, "lalu": badan.position, "kini": badan.position})

func gerakkan_landasan(t: float) -> void:
	for d in landasan:
		var f := sin(TAU * t / float(d["waktu"]) * 0.5 + float(d["fase"]))
		var p := lorong.titik(float(d["s"]) + f * float(d["maju"]), float(d["x"]) + f * float(d["ayun"]), -0.35)
		d["lalu"] = d["kini"]
		d["kini"] = p
		(d["badan"] as Node3D).position = p

func tampilkan_landasan() -> void:
	var f := Engine.get_physics_interpolation_fraction()
	for d in landasan:
		var badan := d["badan"] as Node3D
		(d["rupa"] as Node3D).global_transform = Transform3D(badan.global_basis, global_transform * (d["lalu"] as Vector3).lerp(d["kini"], f))

func _bahan_halo(warna: Color) -> StandardMaterial3D:
	var m := _bahan_nyala(Color(warna, 0.5))
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.disable_fog = true
	var g := Gradient.new()
	g.set_color(0, Color.WHITE)
	g.set_color(1, Color(1, 1, 1, 0))
	var t := GradientTexture2D.new()
	t.gradient = g
	t.width = 64
	t.height = 64
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	m.albedo_texture = t
	return m

func _halo(induk: Node3D, warna: Color, besar: float, p := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2.ONE * besar
	mi.mesh = q
	mi.material_override = _bahan_halo(warna)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = p
	induk.add_child(mi)
	return mi
