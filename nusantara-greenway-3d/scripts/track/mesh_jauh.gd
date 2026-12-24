class_name MeshJauh
extends RefCounted

const SUDUT_GABUNG := 25.0
const SUDUT_PISAH := 60.0

static var antre := 0

static func siapkan(mi: MeshInstance3D) -> MeshInstance3D:
	var mesh := mi.mesh as ArrayMesh
	if mesh == null or mesh.get_surface_count() != 1 or OS.has_feature("nothreads"):
		return mi
	var isi := mesh.surface_get_arrays(0)
	if isi.is_empty() or isi[Mesh.ARRAY_INDEX] == null:
		return mi
	antre += 1
	var kotak := [0]
	kotak[0] = WorkerThreadPool.add_task(_hitung.bind(mesh, isi, kotak), false, "MeshJauh")
	return mi

static func hitung(isi: Array) -> Array:
	var im := ImporterMesh.new()
	im.add_surface(Mesh.PRIMITIVE_TRIANGLES, isi)
	im.generate_lods(SUDUT_GABUNG, SUDUT_PISAH, [])
	var lod := {}
	for i in im.get_surface_lod_count(0):
		lod[im.get_surface_lod_size(0, i)] = im.get_surface_lod_indices(0, i)
	return [im.get_surface_arrays(0), lod]

static func _hitung(mesh: ArrayMesh, isi: Array, kotak: Array) -> void:
	_pasang.call_deferred(mesh, hitung(isi), kotak)

static func _pasang(mesh: ArrayMesh, hasil: Array, kotak: Array) -> void:
	antre -= 1
	WorkerThreadPool.wait_for_task_completion(kotak[0])
	if (hasil[1] as Dictionary).is_empty():
		return
	var bahan := mesh.surface_get_material(0)
	mesh.clear_surfaces()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, hasil[0], [], hasil[1])
	mesh.surface_set_material(0, bahan)
