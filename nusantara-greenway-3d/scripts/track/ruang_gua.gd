class_name RuangGua
extends Node3D

var lorong: LorongGua
var pintu: Array[Dictionary] = []
var lentera: OmniLight3D
var s := {}
var rng := RandomNumberGenerator.new()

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
