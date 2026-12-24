class_name KarakterJalan
extends CharacterBody3D

signal mendarat(kuat: float)
signal melangkah

const SKALA := 0.9
const LARI := 6.2
const PERCEPATAN := 26.0
const PENGEREMAN := 30.0
const GRAVITASI := 24.0
const LOMPAT := 8.2
const TOLERANSI_TEPI := 0.12
const SIMPAN_LOMPAT := 0.14
const PINGGUL_DUDUK := 0.44
const MASKER_PIJAK := 1 | (1 << 5) | (1 << 7)
const PEKAT_BAYANGAN := 0.6
const TANGAN_KANAN := 0
const LAJU_DIAM := 0.25
const NAIK_DIAM := 0.36
const JARAK_SIKAP := [0.05, 0.09, 0.13, 0.17]
const ARAH_SIKAP := 12
const JEDA_SIKAP := 0.25
const TUNGGU_HINDAR := 0.12
const BANTU_TANJAKAN := 1.75
const TINGGI_BIBIR := 0.32
const JARAK_HINDAR := [0.25, 0.65, 1.0]
const JARI_KAPSUL := 0.46
const JARI_SEMPIT := 0.38
const CELAH_LEGA := 0.06
const TINGGI_KAPSUL := 1.95
const JARI_TUBUH := 0.54
const JARI_PANTAU := 0.9
const PANTAU_BAWAH := 0.38
const PANTAU_ATAS := 1.75
const REM_DINDING := 9.0
const DORONG_MAKS := 2.4
const LAMA_GERAK := {"salam": 1.9, "tunjuk": 2.6, "tersandung": 0.85}

var sheet := "rutu"
var arah_masuk := Vector2.ZERO
var minta_lompat := false
var yaw_kamera := 0.0
var terkunci := false
var pengali_laju := 1.0
var pengali_lompat := 1.0
var arah_paksa := Vector3.ZERO
var batas: Callable
var visual: Node3D
var tubuh: TubuhMurid
var wajah := WajahMurid.new()
var ekspresi := "santai"
var hadap := 0.0
var fase := 0.0
var sudut_kaki: Array[float] = [0.0, 0.0]
var sudut_lutut: Array[float] = [0.0, 0.0]
var sudut_lengan: Array[float] = [0.0, 0.0]
var sudut_siku: Array[float] = [0.0, 0.0]
var buka_lengan: Array[float] = [0.0, 0.0]
var angkat_kaki: Array[float] = [0.0, 0.0]
var turun_tanah := 0.0
var turun_badan := 0.0
var geser_sikap := Vector3.ZERO
var sasaran_sikap := Vector3.ZERO
var letak_sikap := Vector3.INF
var hadap_sikap := 0.0
var tunggu_sikap := 0.0
var sinar_kaki: PhysicsRayQueryParameters3D
var pegas_lompat := 0.0
var laju_pegas := 0.0
var baur_udara := 0.0
var miring_belok := 0.0
var hadap_lalu := 0.0
var hadap_kini := 0.0
var lama_udara := 0.0
var simpan_lompat := 0.0
var sudah_lompat := false
var bayangan: MeshInstance3D
var tanah_bayang := 0.0
var normal_bayang := Vector3.UP
var ubah_tampil: Callable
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
var tumpangan: Node3D
var dayung_gas := 0.0
var fase_dayung := 0.0
var kemudi_perahu := 0.0
var terkunci_sudut := 0.0
var gerak := ""
var tertahan := 0.0
var hindar := Vector3.ZERO
var kapsul: CapsuleShape3D
var sempit := false
var pantau: PhysicsShapeQueryParameters3D
var dekat_benda: Array[Dictionary] = []
var direm_benda := false
var sesak := 0.0
var sisa_hindar := 0.0
var waktu_rayakan := 0.0
var kadar_rayakan := 0.0
var fase_rayakan := 0.0
var tangan_angkat := 2
var membawa := false
var waktu_gerak := 0.0
var arah_gerak := Vector3.ZERO

func _init(id := "rutu") -> void:
	sheet = id

static func tersedia(id: String) -> bool:
	return DaftarKarakter.ada(id) and ResourceLoader.exists(TubuhMurid.jalur(id))

func _ready() -> void:
	collision_layer = 0
	set_collision_layer_value(5, true)
	collision_mask = 0
	set_collision_mask_value(1, true)
	set_collision_mask_value(6, true)
	set_collision_mask_value(Penghalang.LAPIS, true)
	floor_snap_length = 0.6
	floor_max_angle = deg_to_rad(50.0)
	var bentuk := CollisionShape3D.new()
	kapsul = CapsuleShape3D.new()
	kapsul.radius = JARI_KAPSUL
	kapsul.height = TINGGI_KAPSUL
	bentuk.shape = kapsul
	bentuk.position = Vector3(0, TINGGI_KAPSUL / 2.0, 0)
	add_child(bentuk)
	visual = Node3D.new()
	visual.top_level = true
	add_child(visual)
	mendarat.connect(_saat_mendarat)
	if tersedia(sheet):
		tubuh = TubuhMurid.buat(sheet)
		tubuh.scale = Vector3.ONE * SKALA
		visual.add_child(tubuh)
		wajah.siapkan(tubuh)
	_bangun_bayangan()
	posisi_aman = global_position
	pos_lalu = global_position
	pos_kini = global_position
	hadap_lalu = hadap
	hadap_kini = hadap
	visual.global_transform = Transform3D(Basis(Vector3.UP, hadap), global_position)

func _bangun_bayangan() -> void:
	bayangan = MeshInstance3D.new()
	var kuad := QuadMesh.new()
	kuad.size = Vector2(1.25, 1.25)
	bayangan.mesh = kuad
	bayangan.material_override = Rakit.bahan_bayangan(PEKAT_BAYANGAN)
	bayangan.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	bayangan.top_level = true
	add_child(bayangan)

func tempatkan(pos: Vector3, arah: float) -> void:
	tumpangan = null
	global_position = pos
	hadap = arah
	velocity = Vector3.ZERO
	posisi_aman = pos
	pos_lalu = pos
	pos_kini = pos
	hadap_lalu = arah
	hadap_kini = arah
	angkat_kaki = [0.0, 0.0]
	turun_tanah = 0.0
	geser_sikap = Vector3.ZERO
	sasaran_sikap = Vector3.ZERO
	letak_sikap = Vector3.INF
	if visual != null:
		visual.global_transform = Transform3D(Basis(Vector3.UP, arah), pos)

func posisi_tampil() -> Vector3:
	if not is_physics_processing():
		return global_position
	if pos_lalu.distance_squared_to(pos_kini) > 9.0:
		return pos_kini
	return pos_lalu.lerp(pos_kini, Engine.get_physics_interpolation_fraction())

func hadap_tampil() -> float:
	if not is_physics_processing():
		return hadap
	return lerp_angle(hadap_lalu, hadap_kini, Engine.get_physics_interpolation_fraction())

func reaksi(nama: String, lama := 1.0) -> void:
	sela = nama
	sisa_sela = lama

func rayakan(lama: float, tangan := 2) -> void:
	reaksi("gembira", lama)
	waktu_rayakan = lama
	tangan_angkat = tangan

func _rayakan(dt: float) -> float:
	waktu_rayakan = maxf(waktu_rayakan - dt, 0.0)
	var sebelum := kadar_rayakan
	kadar_rayakan = move_toward(kadar_rayakan, 1.0 if waktu_rayakan > 0.0 or membawa else 0.0, dt * 4.0)
	if waktu_rayakan > 0.0:
		fase_rayakan += dt * 9.0
	elif membawa:
		tangan_angkat = 2
		fase_rayakan = 0.0
	var kadar := smoothstep(0.0, 1.0, kadar_rayakan)
	if kadar > 0.0 or sebelum > 0.0:
		for i in tangan_angkat:
			tubuh.angkat_tangan(i, kadar, fase_rayakan)
	return kadar

func lakukan(nama: String, ke := Vector3.INF) -> void:
	if not LAMA_GERAK.has(nama):
		return
	gerak = nama
	waktu_gerak = 0.0
	if nama == "tersandung" and tubuh != null:
		tubuh.sentak(1.0)
	arah_gerak = Vector3.ZERO
	if ke != Vector3.INF:
		var d := ke - global_position
		arah_gerak = Vector3(d.x, 0, d.z).normalized()

func kuat_gerak() -> float:
	if gerak == "":
		return 0.0
	var lama: float = LAMA_GERAK[gerak]
	var masuk := 0.09 if gerak == "tersandung" else 0.28
	return smoothstep(0.0, masuk, waktu_gerak) * (1.0 - smoothstep(lama - (0.5 if gerak == "tersandung" else 0.35), lama, waktu_gerak))

func _majukan_gerak(dt: float) -> void:
	if gerak == "":
		return
	waktu_gerak += dt
	if waktu_gerak >= float(LAMA_GERAK[gerak]):
		gerak = ""

func _gerak_lengan(i: int, kuat: float) -> void:
	var tanda := 1.0 if i == TANGAN_KANAN else -1.0
	var sudut := sudut_lengan[i]
	var siku := sudut_siku[i]
	var buka := buka_lengan[i]
	match gerak:
		"salam":
			if i == TANGAN_KANAN:
				sudut = -0.35
				siku = -0.15
				buka = 1.62 + sin(waktu_gerak * 11.0) * 0.24
		"tunjuk":
			if i == TANGAN_KANAN:
				sudut = -1.5
				siku = 0.0
				buka = 0.12
			else:
				siku = -0.5
		"tersandung":
			sudut = -1.35 + sin(waktu_gerak * 17.0 + float(i) * 2.2) * 0.5
			siku = -0.35
			buka = 0.8 * tanda
	sudut_lengan[i] = lerpf(sudut_lengan[i], sudut, kuat)
	sudut_siku[i] = lerpf(sudut_siku[i], siku, kuat)
	buka_lengan[i] = lerpf(buka_lengan[i], buka, kuat)

func _saat_mendarat(kuat: float) -> void:
	laju_pegas -= lerpf(1.0, 3.4, kuat)
	if kuat > 0.15:
		reaksi("gembira" if kuat < 0.7 else "terkejut", 0.6)

func _process(dt: float) -> void:
	if visual == null:
		return
	if tumpangan != null:
		visual.global_transform = tumpangan.global_transform
		bayangan.visible = false
		_animasi_dayung(dt)
		return
	_atur_sikap(dt)
	var t := Transform3D(Basis(Vector3.UP, hadap_tampil()), posisi_tampil() + geser_sikap)
	visual.global_transform = ubah_tampil.call(t) if ubah_tampil.is_valid() else t
	_pasang_bayangan()
	if is_physics_processing():
		_animasi(dt)

func _pasang_bayangan() -> void:
	bayangan.visible = is_physics_processing() and visible
	if not bayangan.visible:
		return
	var p := posisi_tampil()
	var jauh := clampf(p.y - tanah_bayang, 0.0, 5.0)
	var n := normal_bayang
	var x := n.cross(Vector3.FORWARD).normalized()
	var skala := 1.0 - jauh * 0.13
	var panjang := 1.0
	var geser := Vector3.ZERO
	var arah := PetaBayangan.arah_jatuh()
	if arah != Vector3.ZERO and not ubah_tampil.is_valid():
		x = (arah - n * arah.dot(n)).normalized()
		panjang = 1.75
		geser = x * (0.42 + jauh * 0.6)
	var tb := Transform3D(Basis(x * skala * panjang, n.cross(x).normalized() * skala, n), Vector3(p.x, p.y - jauh, p.z) + geser + n * (0.035 if n.y > 0.97 else 0.07))
	bayangan.global_transform = ubah_tampil.call(tb) if ubah_tampil.is_valid() else tb
	(bayangan.material_override as StandardMaterial3D).albedo_color.a = PEKAT_BAYANGAN * (1.0 - jauh * 0.17)

static func tandai_tangga(badan: Node3D, puncak: Transform3D, lebar: float, pijak: float, turun: float, jumlah: int, geser: float) -> void:
	var daftar: Array = badan.get_meta("tangga", [])
	daftar.append({"t": puncak, "balik": puncak.affine_inverse(), "lebar": lebar * 0.5 + 0.1, "pijak": pijak, "turun": turun, "jumlah": jumlah, "geser": geser})
	badan.set_meta("tangga", daftar)

func tinggi_pijakan(kena: Dictionary) -> float:
	var p: Vector3 = kena["position"]
	var badan_tanah := kena["collider"] as Node3D
	if badan_tanah == null or not badan_tanah.has_meta("tangga"):
		return p.y
	var letak := badan_tanah.global_transform.affine_inverse() * p
	for tg: Dictionary in badan_tanah.get_meta("tangga"):
		var l: Vector3 = (tg["balik"] as Transform3D) * letak
		var pijak: float = tg["pijak"]
		var ke := int(floor(l.z / pijak))
		if absf(l.x) > float(tg["lebar"]) or ke < 0 or ke >= int(tg["jumlah"]):
			continue
		var y := float(tg["geser"]) - float(tg["turun"]) * float(ke + 1)
		if absf(l.y - y) > float(tg["turun"]) * 1.6:
			continue
		return (badan_tanah.global_transform * ((tg["t"] as Transform3D) * Vector3(l.x, y, l.z))).y
	return p.y

func _ukur_tanah() -> void:
	var ruang := get_world_3d().direct_space_state
	var q := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP * 0.7, global_position + Vector3.DOWN * 5.0, MASKER_PIJAK)
	q.exclude = [get_rid()]
	var kena := ruang.intersect_ray(q)
	if kena.is_empty():
		tanah_bayang = global_position.y - 5.0
		normal_bayang = Vector3.UP
	else:
		tanah_bayang = (kena["position"] as Vector3).y
		normal_bayang = kena["normal"]

func _sela_telapak(i: int, pos: Vector3, b: Basis) -> float:
	var ruang := get_world_3d().direct_space_state
	if sinar_kaki == null:
		sinar_kaki = PhysicsRayQueryParameters3D.create(pos, pos, MASKER_PIJAK, [get_rid()])
	var sela := INF
	for titik: Vector3 in [tubuh.tumit, tubuh.jari]:
		var l := _letak_telapak(i, titik)
		var p := pos + b * Vector3((-tubuh.setengah_pinggul if i == 0 else tubuh.setengah_pinggul) * SKALA, 0, l.y * SKALA)
		sinar_kaki.from = p + Vector3.UP * 0.8
		sinar_kaki.to = p + Vector3.DOWN * 0.8
		var kena := ruang.intersect_ray(sinar_kaki)
		if not kena.is_empty():
			sela = minf(sela, l.x + tubuh.pinggul - (tinggi_pijakan(kena) - pos.y) / SKALA)
	return sela if sela < INF else _tinggi_telapak(i)

func _tanah_diam(pos: Vector3, b: Basis) -> PackedFloat32Array:
	var ruang := get_world_3d().direct_space_state
	if sinar_kaki == null:
		sinar_kaki = PhysicsRayQueryParameters3D.create(pos, pos, MASKER_PIJAK, [get_rid()])
	var hasil := PackedFloat32Array()
	for i in 2:
		for titik: Vector3 in [tubuh.tumit, tubuh.jari]:
			var p := pos + b * Vector3((-tubuh.setengah_pinggul if i == 0 else tubuh.setengah_pinggul) * SKALA, 0, titik.z * SKALA)
			sinar_kaki.from = p + Vector3.UP * 0.8
			sinar_kaki.to = p + Vector3.DOWN * 0.8
			var kena := ruang.intersect_ray(sinar_kaki)
			hasil.append(-0.8 if kena.is_empty() else tinggi_pijakan(kena) - pos.y)
	return hasil

static func _nilai_sikap(tanah: PackedFloat32Array) -> float:
	return absf(maxf(tanah[0], tanah[1]) - maxf(tanah[2], tanah[3])) * 10.0 + absf(tanah[0] - tanah[1]) + absf(tanah[2] - tanah[3])

func _muat_sikap(g: Vector3) -> bool:
	for d in dekat_benda:
		var masuk := -g.dot(d["n"])
		if masuk > 0.0 and masuk > float(d["sela"]) - 0.02:
			return false
	return true

func _cari_sikap() -> void:
	sasaran_sikap = Vector3.ZERO
	var b := Basis(Vector3.UP, hadap)
	var tanah := _tanah_diam(global_position, b)
	if absf(maxf(tanah[0], tanah[1]) - maxf(tanah[2], tanah[3])) < 0.05:
		return
	var terbaik := _nilai_sikap(tanah) - 0.3
	for jarak: float in JARAK_SIKAP:
		for n in ARAH_SIKAP:
			var g := Vector3(sin(TAU * n / ARAH_SIKAP), 0, cos(TAU * n / ARAH_SIKAP)) * jarak
			if not _muat_sikap(g):
				continue
			var nilai := _nilai_sikap(_tanah_diam(global_position + g, b)) + jarak
			if nilai < terbaik:
				terbaik = nilai
				sasaran_sikap = g

func _atur_sikap(dt: float) -> void:
	if tubuh == null:
		return
	tunggu_sikap = maxf(tunggu_sikap - dt, 0.0)
	if not is_physics_processing() or not is_on_floor() or kecepatan_datar() > LAJU_DIAM:
		sasaran_sikap = Vector3.ZERO
		letak_sikap = Vector3.INF
	elif tunggu_sikap <= 0.0 and (letak_sikap == Vector3.INF or letak_sikap.distance_to(global_position) > 0.02 or absf(angle_difference(hadap_sikap, hadap)) > 0.05):
		letak_sikap = global_position
		hadap_sikap = hadap
		tunggu_sikap = JEDA_SIKAP
		_cari_sikap()
	geser_sikap = geser_sikap.lerp(sasaran_sikap, 1.0 - exp(-9.0 * dt))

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
	elif sisa_hindar > 0.0 and mau.length() > 1.0:
		sisa_hindar -= dt
		mau = mau * 0.35 + hindar * mau.length() * 0.65
	var datar := Vector3(velocity.x, 0, velocity.z)
	var laju := PERCEPATAN if mau.length() > 0.1 else PENGEREMAN
	if not is_on_floor():
		laju *= 0.45
	datar = datar.move_toward(mau, laju * dt)
	velocity.x = datar.x
	velocity.z = datar.z
	if minta_lompat:
		simpan_lompat = SIMPAN_LOMPAT
	minta_lompat = false
	if is_on_floor():
		lama_udara = 0.0
		sudah_lompat = false
	else:
		lama_udara += dt
		var berat := 1.0
		if absf(velocity.y) < 2.2:
			berat = 0.82
		elif velocity.y < 0.0:
			berat = 1.12
		velocity.y -= GRAVITASI * berat * dt
	if simpan_lompat > 0.0 and not terkunci and not sudah_lompat and lama_udara <= TOLERANSI_TEPI:
		velocity.y = LOMPAT * pengali_lompat
		di_udara = true
		sudah_lompat = true
		simpan_lompat = 0.0
		laju_pegas += 1.5
	simpan_lompat = maxf(simpan_lompat - dt, 0.0)
	laju_jatuh = minf(laju_jatuh, velocity.y)
	_jaga_jarak(mau)
	var sebelum := global_position
	var bantu := _bantu_tanjakan()
	velocity.x *= bantu
	velocity.z *= bantu
	move_and_slide()
	velocity.x /= bantu
	velocity.z /= bantu
	_lepas_sudut(mau, sebelum, dt)
	_menjauh(dt)
	if batas.is_valid():
		var tepat: Vector3 = batas.call(global_position)
		if not tepat.is_equal_approx(global_position):
			var geser := tepat - global_position
			if test_move(global_transform, geser) and (batas.call(sebelum) as Vector3).distance_to(sebelum) < 0.02:
				global_position = sebelum
			else:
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
	if gerak != "" and arah_gerak != Vector3.ZERO:
		hadap = lerp_angle(hadap, atan2(arah_gerak.x, arah_gerak.z), 1.0 - exp(-9.0 * dt))
	elif datar.length() > 0.4:
		var sasaran := atan2(datar.x, datar.z)
		hadap = lerp_angle(hadap, sasaran, 1.0 - exp(-12.0 * dt))
	pos_lalu = pos_kini
	pos_kini = global_position
	hadap_lalu = hadap_kini
	hadap_kini = hadap
	_ukur_tanah()

func _pantau() -> void:
	dekat_benda.clear()
	if pantau == null:
		var tabung := CylinderShape3D.new()
		tabung.radius = JARI_PANTAU
		tabung.height = PANTAU_ATAS - PANTAU_BAWAH
		pantau = PhysicsShapeQueryParameters3D.new()
		pantau.shape = tabung
		pantau.collision_mask = collision_mask
		pantau.exclude = [get_rid()]
	pantau.transform = Transform3D(Basis(), global_position + Vector3.UP * (PANTAU_ATAS + PANTAU_BAWAH) * 0.5)
	var titik := get_world_3d().direct_space_state.collide_shape(pantau, 24)
	for i in range(0, titik.size() - 1, 2):
		var keluar := titik[i + 1] - titik[i]
		var dalam := keluar.length()
		var datar := Vector2(keluar.x, keluar.z).length()
		if dalam < 0.001 or keluar.y > dalam * 0.6 or datar < dalam * 0.45:
			continue
		var n := Vector3(keluar.x, 0, keluar.z) / datar
		var sela := JARI_PANTAU - minf(dalam * dalam / datar, JARI_PANTAU) - JARI_TUBUH
		var sama := false
		for b in dekat_benda:
			if (b["n"] as Vector3).dot(n) > 0.92:
				sama = true
				if sela < float(b["sela"]):
					b["n"] = n
					b["sela"] = sela
				break
		if not sama:
			dekat_benda.append({"n": n, "sela": sela})
	_ukur_celah()

func _ukur_celah() -> void:
	var celah := INF
	for i in dekat_benda.size():
		for j in i:
			if (dekat_benda[i]["n"] as Vector3).dot(dekat_benda[j]["n"]) < -0.25:
				celah = minf(celah, float(dekat_benda[i]["sela"]) + float(dekat_benda[j]["sela"]))
	sempit = celah < CELAH_LEGA
	var jari := clampf(JARI_TUBUH + celah * 0.5 - 0.05, JARI_SEMPIT, JARI_KAPSUL) if sempit else JARI_KAPSUL
	if absf(kapsul.radius - jari) > 0.004:
		kapsul.radius = jari

func _jaga_jarak(mau: Vector3) -> void:
	direm_benda = false
	_pantau()
	if dekat_benda.is_empty() or sempit or arah_paksa != Vector3.ZERO or mau.length() < 0.5:
		return
	if not test_move(global_transform.translated(Vector3.UP * TINGGI_BIBIR), mau.normalized() * 0.8):
		return
	for b in dekat_benda:
		var n: Vector3 = b["n"]
		var masuk := -(velocity.x * n.x + velocity.z * n.z)
		var boleh := maxf(float(b["sela"]), 0.0) * REM_DINDING
		if masuk > boleh:
			velocity += n * (masuk - boleh)
			direm_benda = true

func _menjauh(dt: float) -> void:
	var dorong := Vector3.ZERO
	var paling := 0.0
	for b in dekat_benda:
		var kurang := -float(b["sela"])
		paling = maxf(paling, kurang + JARI_PANTAU - JARI_TUBUH)
		if kurang > 0.0:
			dorong += (b["n"] as Vector3) * kurang
	sesak = clampf(paling / (JARI_PANTAU - JARI_TUBUH), 0.0, 1.0)
	if arah_paksa != Vector3.ZERO or dorong.length() < 0.004:
		return
	var geser := (dorong * (1.0 - exp(-12.0 * dt))).limit_length(DORONG_MAKS * dt)
	if not test_move(global_transform.translated(Vector3.UP * 0.05), geser):
		global_position += geser

func _bantu_tanjakan() -> float:
	if not is_on_floor() or velocity.y > 0.1:
		return 1.0
	var n := get_floor_normal()
	if n.y > 0.985 or velocity.x * n.x + velocity.z * n.z >= 0.0:
		return 1.0
	var datar := Vector2(velocity.x, velocity.z).normalized()
	var miring := absf(datar.dot(Vector2(n.x, n.z).normalized()))
	return lerpf(1.0, minf(1.0 / (n.y * n.y), BANTU_TANJAKAN), miring)

func _naik_bibir(maju: Vector3) -> bool:
	var naik := Vector3.UP * TINGGI_BIBIR
	var langkah := maju * 0.25
	if test_move(global_transform, naik) or test_move(global_transform.translated(naik), langkah):
		return false
	var c := KinematicCollision3D.new()
	if not test_move(global_transform.translated(naik + langkah), -naik * 1.1, c):
		return false
	var tinggi := TINGGI_BIBIR + c.get_travel().y
	if c.get_normal().y < cos(floor_max_angle) or tinggi < 0.02:
		return false
	global_position += langkah + Vector3.UP * (tinggi + 0.01)
	return true

func _hindari_tiang(mau: Vector3, dt: float) -> void:
	if mau.length() < 1.0 or not (is_on_wall() or direm_benda) or not is_on_floor() or kecepatan_datar() > mau.length() * 0.15:
		tertahan = 0.0
		return
	if _naik_bibir(mau.normalized()):
		tertahan = 0.0
		return
	tertahan += dt
	if tertahan < TUNGGU_HINDAR:
		return
	tertahan = 0.0
	var maju := mau.normalized()
	var samping := maju.cross(Vector3.UP)
	var t := global_transform.translated(Vector3.UP * 0.06)
	for jauh: float in JARAK_HINDAR:
		for sisi: float in [-1.0, 1.0]:
			var geser := samping * sisi * jauh
			if not test_move(t, geser) and not test_move(t.translated(geser), maju * 0.85):
				hindar = samping * sisi
				sisa_hindar = 0.12 + jauh * 0.35
				return

func _lepas_sudut(mau: Vector3, sebelum: Vector3, dt: float) -> void:
	var pindah := Vector2(global_position.x - sebelum.x, global_position.z - sebelum.z).length()
	_hindari_tiang(mau, dt)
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
	if tubuh == null:
		return
	tubuh.atur_batang(0.05 - dayung_gas * 0.08, 0.0, -kemudi_perahu * 0.22, PINGGUL_DUDUK - tubuh.pinggul + getar, Vector3(1.0 + 0.012 * napas, 1.0 + 0.024 * napas, 1.0 + 0.012 * napas))
	for i in 2:
		sudut_kaki[i] = -1.45
		sudut_lutut[i] = 1.15
		tubuh.atur_kaki(i, sudut_kaki[i], sudut_lutut[i], 0.1)
		if i == TANGAN_KANAN:
			tubuh.atur_lengan(i, -0.55 + napas * 0.03, -0.55, -0.1)
		else:
			tubuh.atur_lengan(i, -0.55 + kemudi_perahu * 0.18, -0.55, 0.2 + kemudi_perahu * 0.15)
	_rayakan(dt)
	tubuh.genggam(0.5)
	tubuh.atur_rok(sudut_kaki, sudut_lutut)
	tubuh.atur_kain(dt, Vector2(kemudi_perahu * 0.3, 0.15 + dayung_gas * 0.6 + sin(fase_dayung * 0.5) * 0.12 * dayung_gas))
	wajah.bebas_toleh = dayung_gas < 0.1
	wajah.perbarui(dt, _pilih_ekspresi(dt, dayung_gas * 0.75, false), 0.0, 0.0)

func animasi_manual(dt: float, udara: bool) -> void:
	paksa_udara = udara
	_animasi(dt)
	paksa_udara = false

func titik_kaki(i: int, titik: Vector3) -> Vector3:
	var l := _letak_telapak(i, titik)
	return visual.global_transform * (Vector3(-tubuh.setengah_pinggul if i == 0 else tubuh.setengah_pinggul, l.x + tubuh.pinggul + turun_badan, l.y) * SKALA)

func _letak_telapak(i: int, titik: Vector3) -> Vector2:
	var m := _mata_kaki(i)
	var p := Vector2(titik.y - tubuh.pergelangan, titik.z).rotated(m) + Vector2(tubuh.pergelangan - tubuh.lutut, 0.0)
	return (p.rotated(sudut_lutut[i]) + Vector2(tubuh.lutut, 0.0)).rotated(sudut_kaki[i])

func _mata_kaki(i: int) -> float:
	return clampf(-(sudut_kaki[i] + sudut_lutut[i]) * 0.6, -0.35, 0.3)

func _tinggi_telapak(i: int) -> float:
	return minf(_letak_telapak(i, tubuh.tumit).x, _letak_telapak(i, tubuh.jari).x) + tubuh.pinggul

func _angkat_kaki(i: int, perlu: float) -> void:
	var pinggul := sudut_kaki[i]
	var lutut := sudut_lutut[i]
	var sasaran := _tinggi_telapak(i) + perlu
	var bawah := 0.0
	var atas := 1.35
	for _n in 6:
		var u := (bawah + atas) * 0.5
		sudut_kaki[i] = pinggul - u
		sudut_lutut[i] = lutut + u * 1.2
		if _tinggi_telapak(i) < sasaran:
			bawah = u
		else:
			atas = u
	sudut_kaki[i] = pinggul - atas
	sudut_lutut[i] = lutut + atas * 1.2

func _pijakkan(dt: float, r: float, lari: float, udara: bool) -> void:
	var tegak := absf(cos(fase))
	var bebas := -INF
	for i in 2:
		var ayun := maxf(-cos(fase + PI * float(i)), 0.0) * smoothstep(0.02, 0.18, r)
		bebas = maxf(bebas, _tinggi_telapak(i) - ayun)
	var langkah := -bebas
	if lari > 0.0:
		var melayang := lerpf(-0.03, -0.16, tegak * tegak)
		var halus := (langkah + melayang + sqrt((langkah - melayang) * (langkah - melayang) + 0.0004)) * 0.5
		langkah = lerpf(langkah, halus, lari)
	if udara:
		turun_tanah = lerpf(turun_tanah, 0.0, 1.0 - exp(-10.0 * dt))
		angkat_kaki = [0.0, 0.0]
		turun_badan = (langkah + turun_tanah) * (1.0 - baur_udara)
		return
	var pos := posisi_tampil() + geser_sikap
	var b := Basis(Vector3.UP, hadap_tampil())
	var sela: Array[float] = [0.0, 0.0]
	var beda := 0.0
	var bobot := 0.0
	var rendah := INF
	for i in 2:
		sela[i] = _sela_telapak(i, pos, b)
		var w := maxf(cos(fase + PI * float(i)), 0.0) + 0.001
		beda += w * (_tinggi_telapak(i) - sela[i])
		bobot += w
		rendah = minf(rendah, _tinggi_telapak(i) - sela[i])
	var diam_kaki := 1.0 - smoothstep(0.02, 0.18, r)
	var sasaran := lerpf(clampf(beda / bobot, -0.3, 0.06), clampf(rendah, -0.3, NAIK_DIAM), diam_kaki)
	turun_tanah = lerpf(turun_tanah, sasaran, 1.0 - exp(-14.0 * dt))
	turun_badan = (langkah + turun_tanah) * (1.0 - baur_udara)
	for i in 2:
		angkat_kaki[i] = maxf(-(sela[i] + turun_badan), angkat_kaki[i] - 2.6 * dt)
		if angkat_kaki[i] < 0.003:
			angkat_kaki[i] = 0.0
			continue
		_angkat_kaki(i, angkat_kaki[i])
		if diam_kaki > 0.5:
			continue
		var masih := -(_sela_telapak(i, pos, b) + turun_badan)
		if masih > 0.003:
			_angkat_kaki(i, masih)
			angkat_kaki[i] += masih

func _animasi(dt: float) -> void:
	if tubuh == null:
		return
	_majukan_gerak(dt)
	var kuat := kuat_gerak()
	var v := kecepatan_datar()
	var r := clampf(v / LARI, 0.0, 1.0)
	var lari := smoothstep(0.5, 0.95, r)
	var udara := not is_on_floor() and lama_udara > 0.06 or paksa_udara
	baur_udara = lerpf(baur_udara, 1.0 if udara else 0.0, 1.0 - exp(-(13.0 if udara else 18.0) * dt))
	var ayunan := lerpf(0.42, 0.92, r) * smoothstep(0.02, 0.18, r)
	if not udara:
		fase += dt * v / (lerpf(0.42, 0.92, r) * tubuh.pinggul * SKALA)
	lelah = clampf(lelah + (r * 0.09 - 0.05) * dt, 0.0, 1.0)
	napas_fase += dt * TAU * lerpf(0.27, 0.62, lelah)
	var napas := sin(napas_fase) * (1.0 - r * 0.7)
	laju_pegas += (-pegas_lompat * 210.0 - laju_pegas * 17.0) * dt
	pegas_lompat = clampf(pegas_lompat + laju_pegas * dt, -0.2, 0.1)
	var jongkok := maxf(-pegas_lompat, 0.0)
	var langkah := int(floor(fase / PI + 0.25))
	if r > 0.2 and not udara and langkah != langkah_terakhir:
		melangkah.emit()
	langkah_terakhir = langkah
	if r < 0.08 and not udara:
		diam += dt
	else:
		diam = 0.0
	var tetap := r < 0.08 and not udara and not terkunci
	var laju_putar := angle_difference(hadap_lalu, hadap_kini) * float(Engine.physics_ticks_per_second)
	miring_belok = lerpf(miring_belok, clampf(laju_putar * 0.05, -0.2, 0.2) * r, 1.0 - exp(-7.0 * dt))
	var naik_turun := clampf(velocity.y / LOMPAT, -1.0, 1.0) if not paksa_udara else 0.4
	var melipat := 1.0 - absf(naik_turun)
	for i in 2:
		var f := fase + (0.0 if i == 0 else PI)
		var tumpu := maxf(cos(f), 0.0)
		var ayun := maxf(-cos(f), 0.0)
		var pinggul := sin(f) * ayunan - 0.1 * r
		var lutut := ayun * lerpf(0.55, 1.35, r) * smoothstep(0.02, 0.18, r)
		var redam := tumpu * (0.24 * r + 0.66 * lari)
		pinggul -= lutut * 0.22 + redam * 0.48
		lutut += redam
		var tekukan := acos(clampf(1.0 - jongkok * 1.8, -1.0, 1.0))
		pinggul -= tekukan * 0.9
		lutut += tekukan * 1.8
		var up := (-0.95 if i == 0 else 0.15) - 0.35 * melipat
		var ul := (0.75 if i == 0 else 0.85) + 0.45 * melipat
		if naik_turun < 0.0:
			up = lerpf(up, -0.38 if i == 0 else -0.12, -naik_turun)
			ul = lerpf(ul, 0.4, -naik_turun)
		sudut_kaki[i] = lerpf(pinggul, up, baur_udara)
		sudut_lutut[i] = lerpf(lutut, ul, baur_udara)
	_pijakkan(dt, r, lari, udara)
	var condong := lerpf(0.17 * r, 0.1 * naik_turun, baur_udara) + jongkok * 1.1
	if gerak == "tersandung":
		condong += kuat * (0.5 + sin(waktu_gerak * 14.0) * 0.12)
	elif gerak == "salam":
		condong += kuat * 0.06
	var goyang := sin(napas_fase * 0.37) * 0.035 if tetap else 0.0
	var pinggang := sin(fase) * 0.09 * r * (1.0 - baur_udara)
	var ulur := pegas_lompat * 0.35
	visual.basis = visual.basis * Basis(Vector3.FORWARD, -miring_belok)
	tubuh.atur_batang(condong, pinggang, goyang, turun_badan, Vector3(1.0 + 0.012 * napas - ulur * 0.5, 1.0 + 0.02 * napas + ulur, 1.0 + 0.012 * napas - ulur * 0.5))
	for i in 2:
		tubuh.atur_kaki(i, sudut_kaki[i], sudut_lutut[i], _mata_kaki(i))
	for i in 2:
		var f := fase + (PI if i == 0 else 0.0)
		var tanda := 1.0 if i == TANGAN_KANAN else -1.0
		var sudut := sin(f) * ayunan * 0.85 + napas * 0.04 * (1.0 - r) - 0.12 * r
		var siku := -lerpf(0.0, 1.05, r) - maxf(-sin(f), 0.0) * 0.35 * r
		var buka := (-0.1 + napas * 0.025 * (1.0 - r) + 0.08 * r) * tanda
		var us := lerpf(-0.7, -1.5, maxf(naik_turun, 0.0)) if naik_turun >= 0.0 else lerpf(-0.7, -1.15, -naik_turun)
		var ub := (0.25 + 0.45 * maxf(-naik_turun, 0.0) + 0.15 * melipat) * tanda
		sudut_lengan[i] = lerpf(sudut, us, baur_udara)
		sudut_siku[i] = lerpf(siku, -0.6, baur_udara)
		buka_lengan[i] = lerpf(buka, ub, baur_udara)
		if kuat > 0.0:
			_gerak_lengan(i, kuat if gerak == "tersandung" else kuat * (1.0 - sesak))
		tubuh.atur_lengan(i, sudut_lengan[i], sudut_siku[i], buka_lengan[i])
	_rayakan(dt)
	tubuh.genggam(0.15 + 0.7 * r)
	tubuh.atur_rok(sudut_kaki, sudut_lutut, baur_udara * maxf(-naik_turun, 0.0) * 0.3)
	tubuh.atur_kain(dt, Vector2(laju_putar * 0.12, r * (0.5 + sin(fase * 2.0) * 0.35) - naik_turun * baur_udara * 0.8 - laju_pegas * 0.25))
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
