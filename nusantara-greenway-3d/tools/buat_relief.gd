extends SceneTree

const SUMBER := "/../tools/blender/relief/relief.json"
const TUJUAN := "res://assets/candi/relief_%s.res"
const LEBAR := 1.508
const DALAM := 0.62

func _process(_dt: float) -> bool:
	var berkas := ProjectSettings.globalize_path("res://").trim_suffix("/") + SUMBER
	var args := OS.get_cmdline_user_args()
	if not args.is_empty():
		berkas = args[0]
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(berkas))
	for nama: String in ["dekat", "jauh"]:
		var titik := PackedVector3Array()
		var normal := PackedVector3Array()
		var uv := PackedVector2Array()
		var indeks := PackedInt32Array()
		for v: Array in data[nama]["v"]:
			titik.append(Vector3(v[0], v[1], float(v[2]) * DALAM))
			normal.append(Vector3.BACK)
			uv.append(Vector2(float(v[0]) / LEBAR + 0.5, 0.5 - float(v[1])))
		for f: Array in data[nama]["f"]:
			var a := titik[int(f[0])]
			var b := titik[int(f[1])]
			var c := titik[int(f[2])]
			var urut := [f[0], f[2], f[1]] if (b - a).cross(c - a).z > 0.0 else [f[0], f[1], f[2]]
			for i: float in urut:
				indeks.append(int(i))
		var isi := []
		isi.resize(Mesh.ARRAY_MAX)
		isi[Mesh.ARRAY_VERTEX] = titik
		isi[Mesh.ARRAY_NORMAL] = normal
		isi[Mesh.ARRAY_TEX_UV] = uv
		isi[Mesh.ARRAY_INDEX] = indeks
		var mesh := ArrayMesh.new()
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, isi, [], {}, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
		print(nama, " ", titik.size(), " titik ", indeks.size() / 3, " segitiga simpan=", ResourceSaver.save(mesh, TUJUAN % nama, ResourceSaver.FLAG_COMPRESS))
	return true
