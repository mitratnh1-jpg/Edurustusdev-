class_name GerbangKuis
extends Node3D

var indeks := 0
var lebar := 15.0
var tirai: MeshInstance3D
var bahan_tirai: StandardMaterial3D
var tanda: Label3D
var fase := 0.0
var redup := 0.0

func _bahan(warna: Color, pancar := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = warna
	m.roughness = 0.5
	if pancar > 0.0:
		m.emission_enabled = true
		m.emission = warna
		m.emission_energy_multiplier = pancar
	return m

func _kotak(ukuran: Vector3, pos: Vector3, bahan: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size = ukuran
	mi.mesh = b
	mi.position = pos
	mi.material_override = bahan
	add_child(mi)
	return mi

func bangun(posisi: Vector3, maju: Vector3, lebar_jalan: float, nomor: int) -> void:
	lebar = lebar_jalan
	global_position = posisi
	look_at(posisi + maju, Vector3.UP)
	var setengah := lebar * 0.5 + 0.6
	var tiang := _bahan(Color("1b216a"))
	var emas := _bahan(Color("fde047"), 0.6)
	for x in [-setengah, setengah]:
		_kotak(Vector3(0.7, 6.2, 0.7), Vector3(x, 3.1, 0), tiang)
		_kotak(Vector3(1.0, 0.3, 1.0), Vector3(x, 0.15, 0), emas)
		_kotak(Vector3(0.8, 0.25, 0.8), Vector3(x, 6.25, 0), emas)
	_kotak(Vector3(setengah * 2.0 + 0.7, 1.3, 0.5), Vector3(0, 6.0, 0), _bahan(Color("0369a1")))
	_kotak(Vector3(setengah * 2.0 + 0.7, 0.14, 0.55), Vector3(0, 5.3, 0), emas)
	var papan := Label3D.new()
	papan.text = "GERBANG PENGETAHUAN %d" % nomor
	papan.font_size = 96
	papan.pixel_size = 0.0075
	papan.outline_size = 18
	papan.modulate = Color("ffffff")
	papan.outline_modulate = Color("0c1445")
	papan.position = Vector3(0, 6.0, 0.28)
	papan.rotation.y = PI
	add_child(papan)
	tanda = Label3D.new()
	tanda.text = "?"
	tanda.font_size = 220
	tanda.pixel_size = 0.012
	tanda.outline_size = 24
	tanda.modulate = Color("fde047")
	tanda.outline_modulate = Color("7c2d12")
	tanda.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	tanda.position = Vector3(0, 8.0, 0)
	add_child(tanda)
	tirai = MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(setengah * 2.0 - 0.7, 4.9)
	tirai.mesh = q
	tirai.position = Vector3(0, 2.65, 0)
	bahan_tirai = StandardMaterial3D.new()
	bahan_tirai.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bahan_tirai.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bahan_tirai.cull_mode = BaseMaterial3D.CULL_DISABLED
	bahan_tirai.albedo_color = Color(0.45, 0.85, 1.0, 0.18)
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 0.0))
	g.set_color(1, Color(1, 1, 1, 1.0))
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill_from = Vector2(0.5, 1.0)
	t.fill_to = Vector2(0.5, 0.0)
	bahan_tirai.albedo_texture = t
	tirai.material_override = bahan_tirai
	add_child(tirai)

func lewati() -> void:
	redup = 1.0

func _process(dt: float) -> void:
	fase += dt
	if tanda != null:
		tanda.position.y = 8.0 + sin(fase * 2.4) * 0.25
		tanda.rotation.y = fase * 1.5
	if bahan_tirai != null:
		redup = maxf(redup - dt * 0.6, 0.0)
		var a := 0.14 + 0.06 * sin(fase * 3.0)
		bahan_tirai.albedo_color = Color(0.45 + 0.5 * redup, 0.85, 1.0 - 0.6 * redup, a + 0.3 * redup)
