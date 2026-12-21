class_name KarakterJalan
extends CharacterBody3D

signal mendarat(kuat: float)
signal melangkah

const FOLDER := "res://assets/models/"
const BERKAS := {"rutu": "rutu_biru_berdiri", "kira": "rutu_pink_berdiri", "arka": "rutu_merah_berdiri", "dina": "rutu_pink_berdiri"}
const SKALA := 0.9
const LARI := 6.2
const PERCEPATAN := 26.0
const PENGEREMAN := 30.0
const GRAVITASI := 24.0
const LOMPAT := 8.2

var sheet := "rutu"
var arah_masuk := Vector2.ZERO
var minta_lompat := false
var yaw_kamera := 0.0
var terkunci := false
var batas: Callable
var visual: Node3D
var model: Node3D
var badan: Node3D
var lengan: Array[Node3D] = []
var kaki: Array[Node3D] = []
var dasar: Dictionary = {}
var wajah := WajahRutu.new()
var ekspresi := "santai"
var hadap := 0.0
var fase := 0.0
var tekuk: Array[float] = [0.0, 0.0]
var langkah_terakhir := 0
var di_udara := false
var laju_jatuh := 0.0
var posisi_aman := Vector3.ZERO
var lantai_y := -1000.0
var paksa_udara := false

func _init(id := "rutu") -> void:
	sheet = id

static func tersedia(id: String) -> bool:
	return BERKAS.has(id) and ResourceLoader.exists(FOLDER + BERKAS[id] + ".glb")

func _ready() -> void:
	collision_layer = 0
	set_collision_layer_value(5, true)
	collision_mask = 0
	set_collision_mask_value(1, true)
	set_collision_mask_value(6, true)
	floor_snap_length = 0.6
	floor_max_angle = deg_to_rad(50.0)
	var bentuk := CollisionShape3D.new()
	var kapsul := CapsuleShape3D.new()
	kapsul.radius = 0.38
	kapsul.height = 1.7
	bentuk.shape = kapsul
	bentuk.position = Vector3(0, 0.85, 0)
	add_child(bentuk)
	visual = Node3D.new()
	add_child(visual)
	if tersedia(sheet):
		var paket: PackedScene = load(FOLDER + BERKAS[sheet] + ".glb")
		model = paket.instantiate()
		model.scale = Vector3.ONE * SKALA
		model.position = Vector3(0, 0, 0.22 * SKALA)
		visual.add_child(model)
		badan = model.find_child("DR_Body", true, false) as Node3D
		for n in ["DR_Arm_L", "DR_Arm_R"]:
			var b := model.find_child(n, true, false) as Node3D
			if b != null:
				lengan.append(b)
		for n in ["DR_Leg_L", "DR_Leg_R"]:
			var b := model.find_child(n, true, false) as Node3D
			if b != null:
				kaki.append(b)
		for b: Node3D in [badan] + lengan + kaki:
			if b != null:
				dasar[b] = b.transform
		wajah.siapkan(model)
		for mi in model.find_children("*", "MeshInstance3D", true, false):
			(mi as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	posisi_aman = global_position

func tempatkan(pos: Vector3, arah: float) -> void:
	global_position = pos
	hadap = arah
	visual.rotation.y = arah
	velocity = Vector3.ZERO
	posisi_aman = pos

func arah_maju() -> Vector3:
	return Vector3(sin(hadap), 0, cos(hadap))

func kecepatan_datar() -> float:
	return Vector2(velocity.x, velocity.z).length()

func _physics_process(dt: float) -> void:
	var masuk := arah_masuk.limit_length(1.0) if not terkunci else Vector2.ZERO
	var depan := Vector3(-sin(yaw_kamera), 0, -cos(yaw_kamera))
	var kanan := Vector3(cos(yaw_kamera), 0, -sin(yaw_kamera))
	var mau := (kanan * masuk.x + depan * -masuk.y) * LARI
	var datar := Vector3(velocity.x, 0, velocity.z)
	var laju := PERCEPATAN if mau.length() > 0.1 else PENGEREMAN
	if not is_on_floor():
		laju *= 0.45
	datar = datar.move_toward(mau, laju * dt)
	velocity.x = datar.x
	velocity.z = datar.z
	if is_on_floor():
		if minta_lompat and not terkunci:
			velocity.y = LOMPAT
			di_udara = true
	else:
		velocity.y -= GRAVITASI * dt
	minta_lompat = false
	laju_jatuh = minf(laju_jatuh, velocity.y)
	move_and_slide()
	if batas.is_valid():
		var tepat: Vector3 = batas.call(global_position)
		if not tepat.is_equal_approx(global_position):
			var geser := tepat - global_position
			global_position = tepat
			var n := Vector3(geser.x, 0, geser.z).normalized()
			if n != Vector3.ZERO:
				var v := Vector3(velocity.x, 0, velocity.z)
				var masuk_dinding := v.dot(-n)
				if masuk_dinding > 0.0:
					velocity += n * masuk_dinding
	if is_on_floor():
		if di_udara or laju_jatuh < -6.0:
			mendarat.emit(clampf(-laju_jatuh / 14.0, 0.0, 1.0))
		di_udara = false
		laju_jatuh = 0.0
		posisi_aman = global_position
	if global_position.y < lantai_y:
		tempatkan(posisi_aman + Vector3.UP * 0.5, hadap)
	if datar.length() > 0.4:
		var sasaran := atan2(datar.x, datar.z)
		hadap = lerp_angle(hadap, sasaran, 1.0 - exp(-12.0 * dt))
	visual.rotation.y = hadap
	_animasi(dt)

func animasi_manual(dt: float, udara: bool) -> void:
	paksa_udara = udara
	_animasi(dt)
	paksa_udara = false

func _animasi(dt: float) -> void:
	var v := kecepatan_datar()
	var r := clampf(v / LARI, 0.0, 1.0)
	var udara := not is_on_floor() or paksa_udara
	fase += dt * (4.0 + 8.5 * r)
	var ayun := sin(fase) * 0.85 * r
	var naik := absf(sin(fase)) * 0.07 * r
	var napas := sin(fase * 0.5) * 0.012 * (1.0 - r)
	var k := 1.0 - exp(-14.0 * dt)
	var langkah := int(floor(fase / PI))
	if r > 0.2 and not udara and langkah != langkah_terakhir:
		melangkah.emit()
	langkah_terakhir = langkah
	if badan != null:
		var tb: Transform3D = dasar[badan]
		var condong := 0.16 * r if not udara else -0.08
		badan.transform = Transform3D(Basis(Vector3.RIGHT, condong) * tb.basis, tb.origin + Vector3(0, naik + napas, 0))
	for i in kaki.size():
		var tanda := 1.0 if i == 0 else -1.0
		var sudut := ayun * tanda
		if udara:
			sudut = -0.7 if i == 0 else 0.35
		tekuk[i] = lerpf(tekuk[i], sudut, k) if udara else sudut
		var tk: Transform3D = dasar[kaki[i]]
		kaki[i].transform = Transform3D(Basis(Vector3.RIGHT, tekuk[i]) * tk.basis, tk.origin)
	for i in lengan.size():
		var tanda := -1.0 if i == 0 else 1.0
		var sudut := ayun * tanda * 0.8
		var buka := 0.08 * (1.0 if i == 1 else -1.0)
		if udara:
			sudut = -2.5
			buka = 0.35 * (1.0 if i == 1 else -1.0)
		var tl: Transform3D = dasar[lengan[i]]
		lengan[i].transform = Transform3D(Basis(Vector3.FORWARD, buka) * Basis(Vector3.RIGHT, sudut) * tl.basis, tl.origin)
	var nama := ekspresi
	if udara:
		nama = "gembira"
	elif r > 0.6 and ekspresi == "santai":
		nama = "semangat"
	wajah.perbarui(dt, nama, 0.0, -0.05 * r)
