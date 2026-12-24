extends SceneTree

const ANAK := [{"pijak": 0.3, "turun": 0.2}, {"pijak": 0.42, "turun": 0.25}, {"pijak": 0.32, "turun": 0.28}]
const JUMLAH := 14
const LEBAR := 60.0

var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _tangga(z: float, ukuran: Dictionary) -> StaticBody3D:
	var pijak: float = ukuran["pijak"]
	var turun: float = ukuran["turun"]
	var badan := StaticBody3D.new()
	badan.collision_layer = 1 << 5
	var cs := CollisionShape3D.new()
	var bentuk := ConcavePolygonShape3D.new()
	var a := Vector3(-LEBAR, 0, 0)
	var b := Vector3(LEBAR, 0, 0)
	var c := Vector3(LEBAR, -turun * JUMLAH, pijak * JUMLAH)
	var d := Vector3(-LEBAR, -turun * JUMLAH, pijak * JUMLAH)
	bentuk.backface_collision = true
	bentuk.set_faces(PackedVector3Array([a, b, c, a, c, d]))
	cs.shape = bentuk
	badan.add_child(cs)
	badan.position = Vector3(0, 0, z)
	root.add_child(badan)
	KarakterJalan.tandai_tangga(badan, Transform3D(Basis(), Vector3.ZERO), LEBAR * 2.0, pijak, turun, JUMLAH, turun - 0.03)
	return badan

func _initialize() -> void:
	_uji()

func _uji() -> void:
	await process_frame
	var z := 0.0
	for ukuran: Dictionary in ANAK:
		_tangga(z, ukuran)
		var orang: Array[KarakterJalan] = []
		var x := -LEBAR + 1.5
		for id: String in DaftarKarakter.DATA:
			for n in 6:
				var k := KarakterJalan.new(id)
				root.add_child(k)
				k.arah_masuk = Vector2.ZERO
				var maju := 1.4 + float(n) * float(ukuran["pijak"]) * 0.21
				k.tempatkan(Vector3(x, -float(ukuran["turun"]) / float(ukuran["pijak"]) * maju + 0.05, z + maju), TAU * float(n) / 6.0 + 0.2)
				k.fase = float(n) * 1.1
				orang.append(k)
				x += 1.9
		for _i in 90:
			await physics_frame
			await process_frame
		var lutut := 0.0
		var melayang := 0.0
		var tenggelam := 0.0
		var geser := 0.0
		var banyak := 0
		for k in orang:
			var tekuk := maxf(k.sudut_lutut[0], k.sudut_lutut[1])
			lutut = maxf(lutut, tekuk)
			banyak += 1 if tekuk > 0.35 else 0
			var pos := k.visual.global_position
			var b := Basis(Vector3.UP, k.hadap)
			for i in 2:
				var sela := k._sela_telapak(i, pos, b) + k.turun_badan
				melayang = maxf(melayang, sela)
				tenggelam = maxf(tenggelam, -sela)
			geser = maxf(geser, Vector2(pos.x - k.global_position.x, pos.z - k.global_position.z).length())
		var nama := "tangga %.2f x %.2f" % [ukuran["pijak"], ukuran["turun"]]
		cek(banyak == 0, "%s: %d dari %d berdiri dengan lutut tertekuk, terbesar %.0f derajat" % [nama, banyak, orang.size(), rad_to_deg(lutut)])
		cek(melayang < 0.05 and tenggelam < 0.03, "%s: telapak menapak (melayang %.3f, tenggelam %.3f)" % [nama, melayang, tenggelam])
		cek(geser < 0.21, "%s: badan bergeser paling jauh %.3f m" % [nama, geser])
		for k in orang:
			k.free()
		z += 40.0
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
