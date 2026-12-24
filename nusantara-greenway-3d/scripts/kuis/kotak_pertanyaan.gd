class_name KotakPertanyaan
extends Node3D

const UKURAN := 1.7
const JARI_SENTUH := 2.0
const MUNCUL_LAGI := 4.0
const JAUH_RINCI := 60.0

var aktif := true
var sisa_muncul := 0.0
var fase := 0.0
var inti: Node3D
var pecahan: CPUParticles3D

static var _bahan_kaca: StandardMaterial3D
static var _bahan_rangka: StandardMaterial3D
static var _mesh_kotak: ArrayMesh
static var _mesh_jauh: ArrayMesh
static var _kilau: QuadMesh

static func _bahan() -> void:
	if _bahan_kaca != null:
		return
	_bahan_kaca = StandardMaterial3D.new()
	_bahan_kaca.albedo_color = Color(0.2, 0.85, 0.55, 0.55)
	_bahan_kaca.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_bahan_kaca.emission_enabled = true
	_bahan_kaca.emission = Color("2fd27a")
	_bahan_kaca.emission_energy_multiplier = 0.9
	_bahan_kaca.roughness = 0.15
	_bahan_kaca.cull_mode = BaseMaterial3D.CULL_DISABLED
	_bahan_rangka = StandardMaterial3D.new()
	_bahan_rangka.albedo_color = Color("fde047")
	_bahan_rangka.emission_enabled = true
	_bahan_rangka.emission = Color("f5b81a")
	_bahan_rangka.emission_energy_multiplier = 0.7
	_bahan_rangka.roughness = 0.28
	_mesh_kotak = _bangun_mesh()
	_mesh_jauh = _bangun_mesh_jauh()
	_kilau = EfekBenturan.butiran(0.55, Color("ffdf6b"), true)

static func _bangun_mesh() -> ArrayMesh:
	var h := UKURAN / 2.0
	var kaca := Rakit.baru()
	Rakit.kotak_halus(kaca, Transform3D.IDENTITY, Vector3.ONE * UKURAN, Color.WHITE, 0.26, 3)
	var rangka := Rakit.baru()
	var d := h - 0.1
	for a in 3:
		for sx: float in [-1.0, 1.0]:
			for sy: float in [-1.0, 1.0]:
				var ukuran := Vector3.ONE * 0.15
				ukuran[a] = d * 2.0
				var pos := Vector3.ZERO
				pos[(a + 1) % 3] = sx * d
				pos[(a + 2) % 3] = sy * d
				Rakit.kotak_halus(rangka, Transform3D(Basis(), pos), ukuran, Color.WHITE, 0.06)
	for sx: float in [-1.0, 1.0]:
		for sy: float in [-1.0, 1.0]:
			for sz: float in [-1.0, 1.0]:
				Rakit.kotak_halus(rangka, Transform3D(Basis(), Vector3(sx, sy, sz) * d), Vector3.ONE * 0.27, Color.WHITE, 0.12, 2)
	var tanda := SurfaceTool.new()
	var teks := TextMesh.new()
	teks.text = "?"
	teks.font = Huruf.tebal()
	teks.font_size = 96
	teks.pixel_size = 0.0125
	teks.depth = 0.1
	teks.curve_step = 3.0
	for sisi in 4:
		var b := Basis(Vector3.UP, PI / 2.0 * float(sisi))
		for sf in teks.get_surface_count():
			tanda.append_from(teks, sf, Transform3D(b, b * Vector3(0, 0, h + 0.03)))
	var bahan_tanda := StandardMaterial3D.new()
	bahan_tanda.albedo_color = Color("fff7c2")
	bahan_tanda.emission_enabled = true
	bahan_tanda.emission = Color("ffe58a")
	bahan_tanda.emission_energy_multiplier = 0.8
	var mesh := ArrayMesh.new()
	Rakit.selesai(rangka, mesh)
	mesh.surface_set_material(0, _bahan_rangka)
	Rakit.selesai(tanda, mesh)
	mesh.surface_set_material(1, bahan_tanda)
	Rakit.selesai(kaca, mesh)
	mesh.surface_set_material(2, _bahan_kaca)
	return mesh

static func _bangun_mesh_jauh() -> ArrayMesh:
	var h := UKURAN / 2.0
	var d := h - 0.1
	var kaca := Rakit.baru()
	Rakit.kotak(kaca, Transform3D.IDENTITY, Vector3.ONE * (UKURAN - 0.14), Color(1, 1, 1, 0.99))
	var rangka := Rakit.baru()
	for a in 3:
		for sx: float in [-1.0, 1.0]:
			for sy: float in [-1.0, 1.0]:
				var ukuran := Vector3.ONE * 0.16
				ukuran[a] = UKURAN
				var pos := Vector3.ZERO
				pos[(a + 1) % 3] = sx * d
				pos[(a + 2) % 3] = sy * d
				Rakit.kotak_tumpul(rangka, Transform3D(Basis(), pos), ukuran, Color("fcc21f"), 0.02)
	var teks := TextMesh.new()
	teks.text = "?"
	teks.font = Huruf.tebal()
	teks.font_size = 96
	teks.pixel_size = 0.0125
	teks.depth = 0.0
	teks.curve_step = 10.0
	for sisi in 4:
		var b := Basis(Vector3.UP, PI / 2.0 * float(sisi))
		for sf in teks.get_surface_count():
			var huruf := teks.surface_get_arrays(sf)
			var titik: PackedVector3Array = huruf[Mesh.ARRAY_VERTEX]
			for k: int in huruf[Mesh.ARRAY_INDEX]:
				rangka.set_normal(b.z)
				rangka.set_color(Color("fff7c2"))
				rangka.set_uv(Vector2.ZERO)
				rangka.add_vertex(b * (titik[k] + Vector3(0, 0, h - 0.02)))
	var bahan := StandardMaterial3D.new()
	bahan.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bahan.vertex_color_use_as_albedo = true
	bahan.vertex_color_is_srgb = true
	var mesh := ArrayMesh.new()
	Rakit.selesai(rangka, mesh)
	mesh.surface_set_material(0, bahan)
	Rakit.selesai(kaca, mesh)
	mesh.surface_set_material(1, _bahan_kaca)
	return mesh

func _notification(apa: int) -> void:
	if apa == NOTIFICATION_VISIBILITY_CHANGED:
		set_process(is_visible_in_tree())

func _ready() -> void:
	KotakPertanyaan._bahan()
	inti = Node3D.new()
	add_child(inti)
	var tubuh := MeshInstance3D.new()
	tubuh.mesh = _mesh_kotak
	tubuh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	tubuh.visibility_range_end = JAUH_RINCI
	inti.add_child(tubuh)
	var jauh := MeshInstance3D.new()
	jauh.mesh = _mesh_jauh
	jauh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	jauh.visibility_range_begin = JAUH_RINCI
	inti.add_child(jauh)
	pecahan = CPUParticles3D.new()
	pecahan.emitting = false
	pecahan.one_shot = true
	pecahan.amount = 24
	pecahan.lifetime = 0.7
	pecahan.explosiveness = 1.0
	pecahan.direction = Vector3.UP
	pecahan.spread = 180.0
	pecahan.initial_velocity_min = 4.0
	pecahan.initial_velocity_max = 8.0
	pecahan.gravity = Vector3(0, -14, 0)
	pecahan.scale_amount_min = 0.35
	pecahan.scale_amount_max = 1.0
	var susut := Curve.new()
	susut.add_point(Vector2(0, 1.0))
	susut.add_point(Vector2(0.55, 0.8))
	susut.add_point(Vector2(1.0, 0.0))
	pecahan.scale_amount_curve = susut
	pecahan.mesh = _kilau
	add_child(pecahan)
	fase = randf() * TAU

func _process(dt: float) -> void:
	fase += dt
	if not aktif:
		sisa_muncul -= dt
		if sisa_muncul <= 0.0:
			aktif = true
			inti.visible = true
			inti.scale = Vector3.ONE * 0.2
		return
	inti.scale = inti.scale.lerp(Vector3.ONE, 1.0 - exp(-8.0 * dt))
	inti.rotation.y = fase * 1.6
	inti.rotation.x = sin(fase * 1.3) * 0.18
	inti.position.y = 1.5 + sin(fase * 2.4) * 0.22

func kena(posisi: Vector3) -> bool:
	if not aktif:
		return false
	var d := posisi - global_position
	return Vector2(d.x, d.z).length() < JARI_SENTUH and absf(d.y) < 3.0

func ambil() -> void:
	aktif = false
	sisa_muncul = MUNCUL_LAGI
	inti.visible = false
	pecahan.position = inti.position
	pecahan.restart()
	pecahan.emitting = true
