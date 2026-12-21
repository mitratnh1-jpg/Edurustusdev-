class_name Pemanasan
extends Node3D

const UMUR := 3

var sisa := UMUR

static func jalankan(akar: Node, kamera: Camera3D, tambahan: Array = []) -> Pemanasan:
	if kamera == null or akar == null:
		return null
	var bahan := {}
	for m in tambahan:
		if m is Material:
			bahan[m] = true
	for n in akar.find_children("*", "", true, false):
		_kumpulkan(n, bahan)
	var p := Pemanasan.new()
	p.name = "Pemanasan"
	kamera.add_child(p)
	p.position = Vector3(0, 0, -max(kamera.near * 4.0, 0.4))
	var kuad := QuadMesh.new()
	kuad.size = Vector2.ONE * 0.004
	var i := 0
	for m: Material in bahan.keys():
		var mi := MeshInstance3D.new()
		mi.mesh = kuad
		mi.material_override = m
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.position = Vector3(float(i % 16) * 0.005 - 0.04, float(i / 16) * 0.005 - 0.04, 0)
		p.add_child(mi)
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = kuad
		mm.instance_count = 1
		mm.set_instance_transform(0, Transform3D.IDENTITY)
		mm.set_instance_color(0, Color.WHITE)
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.material_override = m
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mmi.position = mi.position + Vector3(0.0025, 0, 0)
		p.add_child(mmi)
		i += 1
	return p

static func _kumpulkan(n: Node, bahan: Dictionary) -> void:
	if n is GeometryInstance3D:
		var g := n as GeometryInstance3D
		if g.material_override != null:
			bahan[g.material_override] = true
		if g.material_overlay != null:
			bahan[g.material_overlay] = true
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		if mi.mesh != null:
			for s in mi.mesh.get_surface_count():
				var m := mi.get_active_material(s)
				if m != null:
					bahan[m] = true
	elif n is CPUParticles3D:
		var c := n as CPUParticles3D
		if c.mesh != null:
			for s in c.mesh.get_surface_count():
				var m := c.mesh.surface_get_material(s)
				if m != null:
					bahan[m] = true
	elif n is MultiMeshInstance3D:
		var mm := (n as MultiMeshInstance3D).multimesh
		if mm != null and mm.mesh != null:
			for s in mm.mesh.get_surface_count():
				var m := mm.mesh.surface_get_material(s)
				if m != null:
					bahan[m] = true

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

func _process(_dt: float) -> void:
	sisa -= 1
	if sisa <= 0:
		queue_free()
