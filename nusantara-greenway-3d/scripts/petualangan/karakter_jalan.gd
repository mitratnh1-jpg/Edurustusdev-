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
var pengali_laju := 1.0
var arah_paksa := Vector3.ZERO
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
var pos_lalu := Vector3.ZERO
var pos_kini := Vector3.ZERO
var napas_fase := 0.0
var lelah := 0.0
var diam := 0.0
var tunggu_gaya := 2.0
var gaya_diam := "santai"
var sela := ""
var sisa_sela := 0.0
var tekan := 0.0
var tumpangan: Node3D
var dayung_gas := 0.0
var fase_dayung := 0.0
var kemudi_perahu := 0.0
var terkunci_sudut := 0.0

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
	visual.top_level = true
	add_child(visual)
	mendarat.connect(_saat_mendarat)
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
	pos_lalu = global_position
	pos_kini = global_position
	visual.global_transform = Transform3D(Basis(Vector3.UP, hadap), global_position)

func tempatkan(pos: Vector3, arah: float) -> void:
	global_position = pos
	hadap = arah
	velocity = Vector3.ZERO
	posisi_aman = pos
	pos_lalu = pos
	pos_kini = pos
	if visual != null:
		visual.global_transform = Transform3D(Basis(Vector3.UP, arah), pos)

func posisi_tampil() -> Vector3:
	if not is_physics_processing():
		return global_position
	if pos_lalu.distance_squared_to(pos_kini) > 9.0:
		return pos_kini
	return pos_lalu.lerp(pos_kini, Engine.get_physics_interpolation_fraction())

func reaksi(nama: String, lama := 1.0) -> void:
	sela = nama
	sisa_sela = lama

func _saat_mendarat(kuat: float) -> void:
	tekan = maxf(tekan, 0.25 + kuat * 0.75)
	if kuat > 0.15:
		reaksi("gembira" if kuat < 0.7 else "terkejut", 0.6)

func _process(dt: float) -> void:
	if visual == null:
		return
	if tumpangan != null:
		visual.global_transform = tumpangan.global_transform
		_animasi_dayung(dt)
		return
	visual.global_transform = Transform3D(Basis(Vector3.UP, hadap), posisi_tampil())
	if is_physics_processing():
		_animasi(dt)

func arah_maju() -> Vector3:
	return Vector3(sin(hadap), 0, cos(hadap))

func kecepatan_datar() -> float:
	return Vector2(velocity.x, velocity.z).length()

func _physics_process(dt: float) -> void:
	var masuk := arah_masuk.limit_length(1.0) if not terkunci else Vector2.ZERO
	var depan := Vector3(-sin(yaw_kamera), 0, -cos(yaw_kamera))
	var kanan := Vector3(cos(yaw_kamera), 0, -sin(yaw_kamera))
	var mau := (kanan * masuk.x + depan * -masuk.y) * LARI * pengali_laju
	if arah_paksa != Vector3.ZERO:
		mau = arah_paksa * LARI * 0.45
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
	var sebelum := global_position
	move_and_slide()
	_lepas_sudut(mau, sebelum, dt)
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
	pos_lalu = pos_kini
	pos_kini = global_position

func _lepas_sudut(mau: Vector3, sebelum: Vector3, dt: float) -> void:
	var pindah := Vector2(global_position.x - sebelum.x, global_position.z - sebelum.z).length()
	if mau.length() < 1.0 or kecepatan_datar() < 1.0 or is_on_wall() or pindah > kecepatan_datar() * dt * 0.1:
		terkunci_sudut = 0.0
		return
	terkunci_sudut += dt
	if terkunci_sudut < 0.1:
		return
	terkunci_sudut = 0.0
	var samping := mau.normalized().cross(Vector3.UP)
	var t := global_transform.translated(Vector3.UP * 0.04)
	for jauh: float in [0.05, 0.12]:
		for sisi: float in [-1.0, 1.0]:
			var geser := samping * sisi * jauh
			if not test_move(t, geser):
				global_position += geser
				return
	var mundur := -mau.normalized() * 0.08
	if not test_move(t, mundur):
		global_position += mundur

func naik_ke(kursi: Node3D) -> void:
	tumpangan = kursi
	set_physics_process(false)
	terkunci = true
	velocity = Vector3.ZERO

func turun_dari(pos: Vector3, arah: float) -> void:
	tumpangan = null
	set_physics_process(true)
	terkunci = false
	tempatkan(pos, arah)

func _animasi_dayung(dt: float) -> void:
	fase_dayung += dt * lerpf(6.0, 22.0, dayung_gas)
	var getar := sin(fase_dayung) * 0.012 * dayung_gas
	lelah = clampf(lelah - 0.02 * dt, 0.0, 1.0)
	napas_fase += dt * TAU * lerpf(0.27, 0.45, dayung_gas)
	var napas := sin(napas_fase)
	var miring := lerpf(0.0, kemudi_perahu * 0.22, 1.0)
	if badan != null:
		var tb: Transform3D = dasar[badan]
		var condong := 0.05 - dayung_gas * 0.08
		badan.transform = Transform3D(Basis(Vector3(0, 0, 1), miring) * Basis(Vector3.RIGHT, condong) * tb.basis * Basis.from_scale(Vector3(1.0 + 0.012 * napas, 1.0 + 0.024 * napas, 1.0 + 0.012 * napas)), tb.origin + Vector3(0, -0.12 + getar, 0))
	for i in kaki.size():
		var tk: Transform3D = dasar[kaki[i]]
		kaki[i].transform = Transform3D(Basis(Vector3.RIGHT, -1.25) * tk.basis, tk.origin)
	for i in lengan.size():
		var tl: Transform3D = dasar[lengan[i]]
		var sudut := -0.55 + kemudi_perahu * 0.18 if i == 1 else -0.25 + napas * 0.03
		var buka := 0.2 + kemudi_perahu * 0.15 if i == 1 else -0.3
		lengan[i].transform = Transform3D(Basis(Vector3.FORWARD, buka) * Basis(Vector3.RIGHT, sudut) * tl.basis, tl.origin)
	wajah.bebas_toleh = dayung_gas < 0.1
	wajah.perbarui(dt, _pilih_ekspresi(dt, dayung_gas * 0.75, false), 0.0, 0.0)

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
	lelah = clampf(lelah + (r * 0.09 - 0.05) * dt, 0.0, 1.0)
	napas_fase += dt * TAU * lerpf(0.27, 0.62, lelah)
	var napas := sin(napas_fase) * (1.0 - r * 0.7)
	tekan = maxf(tekan - dt * 3.2, 0.0)
	var pegas := sin(tekan * PI) * tekan
	var k := 1.0 - exp(-14.0 * dt)
	var langkah := int(floor(fase / PI))
	if r > 0.2 and not udara and langkah != langkah_terakhir:
		melangkah.emit()
	langkah_terakhir = langkah
	if r < 0.08 and not udara:
		diam += dt
	else:
		diam = 0.0
	var tetap := r < 0.08 and not udara and not terkunci
	if badan != null:
		var tb: Transform3D = dasar[badan]
		var condong := 0.16 * r if not udara else -0.08
		var goyang := sin(napas_fase * 0.37) * 0.035 if tetap else 0.0
		var skala := Vector3(1.0 + 0.014 * napas + 0.12 * pegas, 1.0 + 0.028 * napas - 0.18 * pegas, 1.0 + 0.014 * napas + 0.12 * pegas)
		var bb := Basis(Vector3.FORWARD, goyang) * Basis(Vector3.RIGHT, condong) * tb.basis * Basis.from_scale(skala)
		badan.transform = Transform3D(bb, tb.origin + Vector3(0, naik + napas * 0.006 - 0.06 * pegas, 0))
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
		var sudut := ayun * tanda * 0.8 + napas * 0.04 * (1.0 - r)
		var buka := (0.08 + napas * 0.03 * (1.0 - r)) * (1.0 if i == 1 else -1.0)
		if udara:
			sudut = -2.5
			buka = 0.35 * (1.0 if i == 1 else -1.0)
		var tl: Transform3D = dasar[lengan[i]]
		lengan[i].transform = Transform3D(Basis(Vector3.FORWARD, buka) * Basis(Vector3.RIGHT, sudut) * tl.basis, tl.origin + Vector3(0, napas * 0.008, 0))
	wajah.bebas_toleh = tetap and diam > 1.2
	wajah.perbarui(dt, _pilih_ekspresi(dt, r, udara), 0.0, -0.05 * r)

func _pilih_ekspresi(dt: float, r: float, udara: bool) -> String:
	if sisa_sela > 0.0:
		sisa_sela -= dt
		return sela
	if ekspresi != "santai":
		return ekspresi
	if udara:
		return "gembira" if velocity.y > -9.0 else "terkejut"
	if r > 0.6:
		return "semangat"
	if r > 0.15:
		return "senyum"
	tunggu_gaya -= dt
	if tunggu_gaya <= 0.0:
		var pilihan := ["santai", "senyum", "senyum", "penasaran"]
		if lelah > 0.45:
			pilihan = ["lelah", "senyum", "santai"]
		gaya_diam = pilihan[randi() % pilihan.size()]
		tunggu_gaya = 2.5 + randf() * 3.5
	return gaya_diam
