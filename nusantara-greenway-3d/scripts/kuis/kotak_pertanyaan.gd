class_name KotakPertanyaan
extends Node3D

const UKURAN := 1.7
const JARI_SENTUH := 2.0
const MUNCUL_LAGI := 4.0

var aktif := true
var sisa_muncul := 0.0
var fase := 0.0
var inti: Node3D
var pecahan: CPUParticles3D

static var _bahan_kaca: StandardMaterial3D
static var _bahan_rangka: StandardMaterial3D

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
	_bahan_rangka.roughness = 0.4

func _ready() -> void:
	KotakPertanyaan._bahan()
	inti = Node3D.new()
	add_child(inti)
	var kaca := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3.ONE * UKURAN
	kaca.mesh = bm
	kaca.material_override = _bahan_kaca
	kaca.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	inti.add_child(kaca)
	var h := UKURAN / 2.0
	for a in 3:
		for sx: float in [-1.0, 1.0]:
			for sy: float in [-1.0, 1.0]:
				var rusuk := MeshInstance3D.new()
				var rm := BoxMesh.new()
				var ukuran := Vector3.ONE * 0.12
				ukuran[a] = UKURAN + 0.12
				rm.size = ukuran
				rusuk.mesh = rm
				var pos := Vector3.ZERO
				pos[(a + 1) % 3] = sx * h
				pos[(a + 2) % 3] = sy * h
				rusuk.position = pos
				rusuk.material_override = _bahan_rangka
				inti.add_child(rusuk)
	for sisi in 4:
		var l := Label3D.new()
		l.text = "?"
		l.font_size = 160
		l.pixel_size = 0.008
		l.outline_size = 28
		l.modulate = Color("fff7c2")
		l.outline_modulate = Color("7a3b00")
		l.double_sided = false
		var b := Basis(Vector3.UP, PI / 2.0 * float(sisi))
		l.transform = Transform3D(b, b * Vector3(0, 0, h + 0.02))
		inti.add_child(l)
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
	pecahan.scale_amount_min = 0.15
	pecahan.scale_amount_max = 0.3
	var q := BoxMesh.new()
	q.size = Vector3.ONE
	pecahan.mesh = q
	pecahan.material_override = _bahan_rangka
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
