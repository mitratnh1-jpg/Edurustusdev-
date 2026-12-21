class_name KartVisual
extends Node3D

var roda_depan_kiri: Node3D
var roda_depan_kanan: Node3D
var roda_belakang_kiri: Node3D
var roda_belakang_kanan: Node3D
var sudut_roda := 0.0
var roll_halus := 0.0

func _ready() -> void:
	_bangun_bodi()
	_bangun_pengemudi()
	roda_depan_kiri = _buat_roda(Vector3(-0.95, 0.38, -1.05))
	roda_depan_kanan = _buat_roda(Vector3(0.95, 0.38, -1.05))
	roda_belakang_kiri = _buat_roda(Vector3(-1.0, 0.42, 1.0), 1.12)
	roda_belakang_kanan = _buat_roda(Vector3(1.0, 0.42, 1.0), 1.12)

func _bahan(warna: Color, kasar := 0.7) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = warna
	m.roughness = kasar
	return m

func _kotak(ukuran: Vector3, posisi: Vector3, warna: Color) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = ukuran
	mi.mesh = mesh
	mi.position = posisi
	mi.material_override = _bahan(warna)
	add_child(mi)
	return mi

func _bangun_bodi() -> void:
	_kotak(Vector3(1.5, 0.45, 2.7), Vector3(0, 0.72, 0), Color("2563eb"))
	_kotak(Vector3(1.1, 0.3, 1.2), Vector3(0, 1.0, -0.95), Color("1d4ed8"))
	_kotak(Vector3(1.9, 0.12, 0.7), Vector3(0, 1.45, 1.35), Color("facc15"))
	_kotak(Vector3(0.12, 0.5, 0.12), Vector3(-0.6, 1.2, 1.3), Color("1e293b"))
	_kotak(Vector3(0.12, 0.5, 0.12), Vector3(0.6, 1.2, 1.3), Color("1e293b"))
	_kotak(Vector3(1.7, 0.1, 0.5), Vector3(0, 0.5, -1.55), Color("facc15"))

func _bangun_pengemudi() -> void:
	var kepala := MeshInstance3D.new()
	var bola := SphereMesh.new()
	bola.radius = 0.55
	bola.height = 1.1
	kepala.mesh = bola
	kepala.position = Vector3(0, 1.95, 0.15)
	kepala.material_override = _bahan(Color("f1b887"))
	add_child(kepala)
	var rambut := MeshInstance3D.new()
	var topi := SphereMesh.new()
	topi.radius = 0.6
	topi.height = 0.9
	rambut.mesh = topi
	rambut.position = Vector3(0, 2.12, 0.25)
	rambut.material_override = _bahan(Color("3b2418"))
	add_child(rambut)
	var badan := _kotak(Vector3(0.8, 0.6, 0.6), Vector3(0, 1.35, 0.2), Color("f8fafc"))
	badan.name = "BadanPengemudi"

func _buat_roda(posisi: Vector3, skala := 1.0) -> Node3D:
	var pivot := Node3D.new()
	pivot.position = posisi
	add_child(pivot)
	var mi := MeshInstance3D.new()
	var silinder := CylinderMesh.new()
	silinder.top_radius = 0.42 * skala
	silinder.bottom_radius = 0.42 * skala
	silinder.height = 0.4 * skala
	mi.mesh = silinder
	mi.rotation_degrees = Vector3(0, 0, 90)
	mi.material_override = _bahan(Color("111827"), 0.9)
	pivot.add_child(mi)
	var pelek := MeshInstance3D.new()
	var tutup := CylinderMesh.new()
	tutup.top_radius = 0.2 * skala
	tutup.bottom_radius = 0.2 * skala
	tutup.height = 0.44 * skala
	pelek.mesh = tutup
	pelek.rotation_degrees = Vector3(0, 0, 90)
	pelek.material_override = _bahan(Color("facc15"), 0.4)
	pivot.add_child(pelek)
	return pivot

func perbarui(dt: float, kemudi: float, drift: bool, arah_drift: float, kecepatan: float, normal: Vector3, heading: float) -> void:
	var maju := Vector3(-sin(heading), 0, -cos(heading))
	var sumbu_y := normal.normalized()
	var sumbu_z := (-maju - sumbu_y * (-maju).dot(sumbu_y)).normalized()
	var sumbu_x := sumbu_y.cross(sumbu_z).normalized()
	var target_roll := -kemudi * 0.1 * clampf(kecepatan / 12.0, 0.0, 1.0)
	if drift:
		target_roll = -arah_drift * 0.22
	roll_halus = lerpf(roll_halus, target_roll, 1.0 - exp(-9.0 * dt))
	var basis_dasar := Basis(sumbu_x, sumbu_y, sumbu_z)
	var basis_target := basis_dasar * Basis(Vector3(0, 0, 1), roll_halus)
	var kini := global_transform.basis.get_rotation_quaternion()
	var hasil := kini.slerp(basis_target.get_rotation_quaternion(), 1.0 - exp(-12.0 * dt))
	global_transform.basis = Basis(hasil)
	sudut_roda += kecepatan * dt / 0.42
	for roda in [roda_depan_kiri, roda_depan_kanan, roda_belakang_kiri, roda_belakang_kanan]:
		var mesh_roda: Node3D = roda.get_child(0)
		var pelek: Node3D = roda.get_child(1)
		mesh_roda.rotation = Vector3(sudut_roda, 0, PI / 2)
		pelek.rotation = Vector3(sudut_roda, 0, PI / 2)
	var belok := -kemudi * 0.42
	roda_depan_kiri.rotation.y = belok
	roda_depan_kanan.rotation.y = belok
