class_name Penghalang

const LAPIS := 7
const LAPIS_KAMERA := 8

static func badan(induk: Node3D, lapis := LAPIS) -> StaticBody3D:
	var b := StaticBody3D.new()
	b.collision_layer = 0
	b.set_collision_layer_value(lapis, true)
	b.collision_mask = 0
	b.add_to_group("penghalang")
	induk.add_child(b)
	return b

static func kotak(b: PhysicsBody3D, t: Transform3D, ukuran: Vector3) -> CollisionShape3D:
	var bentuk := BoxShape3D.new()
	bentuk.size = ukuran
	return _pasang(b, bentuk, t)

static func tabung(b: PhysicsBody3D, kaki: Vector3, jari: float, tinggi: float) -> CollisionShape3D:
	var bentuk := CylinderShape3D.new()
	bentuk.radius = jari
	bentuk.height = tinggi
	return _pasang(b, bentuk, Transform3D(Basis(), kaki + Vector3.UP * tinggi / 2.0))

static func muka(b: PhysicsBody3D, segi: PackedVector3Array) -> CollisionShape3D:
	if segi.is_empty():
		return null
	var bentuk := ConcavePolygonShape3D.new()
	bentuk.set_faces(segi)
	bentuk.backface_collision = true
	return _pasang(b, bentuk, Transform3D.IDENTITY)

static func dinding(segi: PackedVector3Array, a: Vector3, c: Vector3, tebal: float, tinggi: float, turun := 0.2) -> void:
	var maju := (c - a).normalized()
	var sm := maju.cross(Vector3.UP).normalized() * tebal / 2.0
	var bawah := Vector3.DOWN * turun
	var atas := Vector3.UP * tinggi
	var sudut := [a - sm, a + sm, c + sm, c - sm]
	for k in 4:
		var p: Vector3 = sudut[k]
		var q: Vector3 = sudut[(k + 1) % 4]
		segi.append_array([p + bawah, q + bawah, q + atas, p + bawah, q + atas, p + atas])
	segi.append_array([a - sm + atas, a + sm + atas, c + sm + atas, a - sm + atas, c + sm + atas, c - sm + atas])

static func saring(segi: PackedVector3Array, boleh: Callable) -> PackedVector3Array:
	var hasil := PackedVector3Array()
	for i in range(0, segi.size() - 2, 3):
		var p := segi[i]
		var q := segi[i + 1]
		var r := segi[i + 2]
		if boleh.call(p, q, r):
			hasil.append(p)
			hasil.append(q)
			hasil.append(r)
	return hasil

static func _pasang(b: PhysicsBody3D, bentuk: Shape3D, t: Transform3D) -> CollisionShape3D:
	var cs := CollisionShape3D.new()
	cs.shape = bentuk
	cs.transform = t
	b.add_child(cs)
	return cs
