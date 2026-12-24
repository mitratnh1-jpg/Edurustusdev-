class_name KemudiKapal
extends Node3D

const LAJU_LUNCUR := 5.0
const LAJU_GAS := 13.0
const LAJU_REM := 1.5
const LAJU_ANGIN := 17.0
const LAMA_ANGIN := 5.0
const LAJU_SAMPING := 8.0
const BATAS := 27.0
const SELANG := 95.0
const LAMBUNG_KAPAL := 4.6
const LAJU_PULIH := 2.0
const JARAK_MERAPAT := 130.0
const HEMBUS_JEDA := Vector2(6.0, 9.0)
const HEMBUS_LAMA := 1.5

var v: Pelayaran
var dipegang := false
var gerbang: Array[Dictionary] = []
var kayu: Array[Dictionary] = []
var lewat := 0
var beruntun := 0
var angin := 0.0
var haluan := 0.0
var haluan_kamera := 0.0
var fov_awal := 70.0
var hembus_tunggu := 6.0
var hembus_sisa := 0.0
var hembus_arah := 0.0
var _peti: MultiMeshInstance3D
var buih: CPUParticles3D

func siapkan(induk: Pelayaran) -> void:
	v = induk
	dipegang = false
	lewat = 0
	beruntun = 0
	angin = 0.0
	haluan = 0.0
	haluan_kamera = 0.0
	gerbang.clear()
	kayu.clear()
	for n in get_children():
		if n != buih:
			n.queue_free()
	var rng := RandomNumberGenerator.new()
	rng.seed = 77
	var badai := v.panjang * Pelayaran.MULAI_BADAI
	for ruas: Vector2 in [Vector2(120.0, badai - 60.0), Vector2(badai + Pelayaran.PANJANG_KEMUDI + 80.0, v.panjang - 130.0)]:
		var d := ruas.x
		var i := 0
		while d < ruas.y:
			var g := (1.0 if i % 2 == 0 else -1.0) * rng.randf_range(14.5, 18.0)
			gerbang.append({"d": d, "g": g, "soal": i % 3 == 1, "lalu": false})
			if d + SELANG < ruas.y:
				kayu.append({"d": d + SELANG * 0.5, "g": rng.randf_range(-6.0, 6.0), "lalu": false})
			d += SELANG
			i += 1
	_bangun()

static func setengah() -> float:
	return JalurEkspedisi.angka("gerbang_laut")

func _titik(d: float, g: float) -> Vector3:
	return v.awal + v.maju_rute * d + v.kanan_rute * g

func _kelompok(mesh: Mesh, bahan: Material, letak: Array) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = letak.size()
	for i in letak.size():
		mm.set_instance_transform(i, letak[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = bahan
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)
	return mmi

func _mesh_pelampung(warna: Color, runcing: bool) -> ArrayMesh:
	var st := Rakit.baru()
	Rakit.putar(st, Transform3D.IDENTITY, [Vector2(0.9, -0.8), Vector2(1.25, 0.1), Vector2(1.25, 0.6), Vector2(0.75, 0.95), Vector2(0.42, 1.0), Vector2(0.36, 3.6), Vector2(0, 3.65)], 12, warna)
	Rakit.putar(st, Transform3D.IDENTITY, [Vector2(1.27, 0.22), Vector2(1.27, 0.44)], 12, Color.WHITE)
	if runcing:
		Rakit.putar(st, Transform3D.IDENTITY, [Vector2(0.62, 3.7), Vector2(0.6, 3.78), Vector2(0, 4.9)], 10, warna)
	else:
		Rakit.putar(st, Transform3D.IDENTITY, [Vector2(0.52, 3.7), Vector2(0.52, 4.6), Vector2(0, 4.62)], 10, warna)
	return Rakit.selesai(st)

func _mesh_peti() -> ArrayMesh:
	var st := Rakit.baru()
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.55, 0)), Vector3(1.9, 1.3, 1.5), Color("b7793f"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 1.3, 0)), Vector3(2.0, 0.3, 1.6), Color("8a5a2b"))
	for s: float in [-0.6, 0.6]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s, 0.7, 0)), Vector3(0.16, 1.62, 1.66), Color("e0b13a"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.95, 0.82)), Vector3(0.4, 0.45, 0.12), Color("e0b13a"))
	return Rakit.selesai(st)

func _mesh_kayu() -> ArrayMesh:
	var st := Rakit.baru()
	Rakit.tabung(st, [Vector3(-3.4, 0.25, 0), Vector3(0, 0.32, 0.12), Vector3(3.4, 0.22, 0)], [0.5, 0.62, 0.48], 9, Color("5f4327"))
	Rakit.tabung(st, [Vector3(1.1, 0.5, 0), Vector3(1.9, 1.5, 0.3)], [0.2, 0.08], 6, Color("5f4327"))
	return Rakit.selesai(st)

func _bangun() -> void:
	var dasar := Basis.looking_at(-v.maju_rute, Vector3.UP)
	var merah := []
	var hijau := []
	var peti := []
	for g in gerbang:
		merah.append(Transform3D(dasar, _titik(g["d"], float(g["g"]) - setengah())))
		hijau.append(Transform3D(dasar, _titik(g["d"], float(g["g"]) + setengah())))
		peti.append(Transform3D(dasar if g["soal"] else Basis.from_scale(Vector3.ONE * 0.001), _titik(g["d"], g["g"])))
	var batang := []
	for k in kayu:
		batang.append(Transform3D(dasar * Basis(Vector3.UP, 0.5), _titik(k["d"], k["g"])))
	var cat := Rakit.bahan_warna(0.5)
	_kelompok(_mesh_pelampung(Color("dc2626"), false), cat, merah)
	_kelompok(_mesh_pelampung(Color("15803d"), true), cat, hijau)
	_peti = _kelompok(_mesh_peti(), BahanAlam.kayu(0.7), peti)
	_kelompok(_mesh_kayu(), BahanAlam.kayu(0.9), batang)
	if buih == null:
		buih = _buat_buih()

func _buat_buih() -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.amount = 130
	p.lifetime = 5.0
	p.local_coords = false
	p.emitting = false
	var datar := PlaneMesh.new()
	datar.size = Vector2(3.4, 3.4)
	var bahan := StandardMaterial3D.new()
	bahan.albedo_color = Color(1, 1, 1, 0.5)
	bahan.albedo_texture = Perahu.tekstur_buih()
	bahan.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bahan.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bahan.vertex_color_use_as_albedo = true
	datar.material = bahan
	p.mesh = datar
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	p.emission_box_extents = Vector3(3.6, 0.02, 1.2)
	p.direction = Vector3(0, 0, -1)
	p.spread = 70.0
	p.gravity = Vector3.ZERO
	p.initial_velocity_min = 0.3
	p.initial_velocity_max = 1.1
	p.angle_min = -180.0
	p.angle_max = 180.0
	var tumbuh := Curve.new()
	tumbuh.add_point(Vector2(0.0, 0.5))
	tumbuh.add_point(Vector2(1.0, 1.7))
	tumbuh.max_value = 2.0
	p.scale_amount_curve = tumbuh
	var pudar := Gradient.new()
	pudar.set_color(0, Color(1, 1, 1, 0.0))
	pudar.add_point(0.08, Color(1, 1, 1, 0.85))
	pudar.set_color(pudar.get_point_count() - 1, Color(1, 1, 1, 0.0))
	p.color_ramp = pudar
	add_child(p)
	return p

func boleh() -> bool:
	return not dipegang and v.tahap == "jelajah" and v.siap_berlayar() and not merapat()

func merapat() -> bool:
	return v.panjang - v.jarak <= JARAK_MERAPAT

func pegang() -> void:
	dipegang = true
	haluan_kamera = 0.0
	if v.kamera != null:
		fov_awal = v.kamera.fov
	v.pemain.terkunci = true
	v.pemain.velocity = Vector3.ZERO
	v.pemain.tempatkan(v.kapal.titik(KapalPinisi.KEMUDI + Vector3(0, 0.1, -0.85)), v.kapal.yaw())
	v.layar.nama_gas = "LAJU"
	v.layar.tanpa_lompat = true
	if v.suara != null:
		v.suara.bunyi("lonceng_kapal", -6.0)

func lepas() -> void:
	if not dipegang:
		return
	dipegang = false
	beruntun = 0
	angin = 0.0
	v.layar.tanpa_lompat = false
	v.layar.nama_gas = "GAS"
	v.pemain.terkunci = false
	if v.kamera != null:
		v.kamera.fov = fov_awal
		v.kamera.ikuti(v.pemain, v.kamera.global_transform, v.kapal.yaw(), 1.2)

func laju_bebas() -> float:
	var gas := -v.layar.arah_gerak().y
	var mau := lerpf(LAJU_LUNCUR, LAJU_GAS, gas) if gas >= 0.0 else lerpf(LAJU_LUNCUR, LAJU_REM, -gas)
	return LAJU_ANGIN if angin > 0.0 else mau

func laju_badai() -> float:
	var gas := -v.layar.arah_gerak().y
	return Pelayaran.LAJU_BADAI + 2.0 + (gas * 3.5 if gas > 0.0 else gas * 3.0)

func gerak(dt: float) -> void:
	if dipegang and v.tahap == "jelajah" and merapat():
		lepas()
		v.layar.umumkan("Kapten Daeng", "Pulau Rahasia sudah dekat! Kapten mengambil alih kemudi dan merapatkan kapal ke dermaga. Kamu bebas berjalan di dek.", 6.0)
	var batas := maxf(Pelayaran.BATAS_GESER if v.tahap == "kemudi" else BATAS, absf(v.geser) - 2.0 * dt)
	if dipegang and v.sedang == "":
		var kuat := 9.0 if v.tahap == "kemudi" else LAJU_SAMPING * clampf(v.laju / 6.0, 0.25, 1.0)
		v.laju_geser = move_toward(v.laju_geser, clampf(v.layar.arah_gerak().x, -1.0, 1.0) * kuat, (14.0 if v.tahap == "kemudi" else 9.0) * dt)
		if v.tahap == "kemudi":
			_hembus(dt)
		v.geser = clampf(v.geser + v.laju_geser * dt, -batas, batas)
		if absf(v.geser) >= batas:
			v.laju_geser = 0.0
	else:
		var pulih := 0.0 if dipegang else clampf(-v.geser * 0.35, -LAJU_PULIH, LAJU_PULIH) * (2.0 if merapat() else 1.0)
		v.laju_geser = move_toward(v.laju_geser, pulih, 12.0 * dt)
		if not dipegang:
			v.geser += v.laju_geser * dt
	haluan = lerpf(haluan, clampf(atan2(v.laju_geser, maxf(v.laju, 4.0)) * 0.62, -0.5, 0.5), 1.0 - exp(-2.4 * dt))
	angin = maxf(angin - dt, 0.0)
	buih.global_position = v.kapal.titik(Vector3(0, 0, KapalPinisi.BURITAN - 1.0)) + Vector3.UP * (0.16 + v.amp * 0.55)
	buih.emitting = v.laju > 1.5

func tenangkan(lama: float) -> void:
	hembus_sisa = 0.0
	hembus_tunggu = lama

func titik_tuju() -> Vector3:
	if v.tahap == "kemudi":
		for k in v.karang:
			if float(k["d"]) > v.jarak + 2.0:
				return _titik(k["d"], k["g"]) + Vector3.UP * 3.0
		return Vector3.INF
	var g := gerbang_depan()
	return _titik(g["d"], g["g"]) + Vector3.UP * 3.0 if not g.is_empty() else v.pulau.tambat

func _hembus(dt: float) -> void:
	if hembus_sisa > 0.0:
		hembus_sisa -= dt
		v.geser += hembus_arah * JalurEkspedisi.angka("hembus") * sin(PI * clampf(hembus_sisa / HEMBUS_LAMA, 0.0, 1.0)) * dt
		return
	hembus_tunggu -= dt
	if hembus_tunggu <= 0.0:
		hembus_tunggu = randf_range(HEMBUS_JEDA.x, HEMBUS_JEDA.y)
		hembus_sisa = HEMBUS_LAMA
		hembus_arah = -1.0 if randf() < 0.5 else 1.0
		v._guncang(0.35)
		if v.suara != null:
			v.suara.bunyi("ombak_hantam", -5.0, randf_range(0.9, 1.05))
		v.layar.peringatan("Angin dari %s!" % ("kiri" if hembus_arah > 0.0 else "kanan"), "Lawan dorongannya: arahkan kapal ke %s." % ("kiri" if hembus_arah > 0.0 else "kanan"), 1.8)

func periksa() -> void:
	for i in gerbang.size():
		var g := gerbang[i]
		if g["lalu"] or v.jarak + 8.0 < float(g["d"]):
			continue
		g["lalu"] = true
		if v.jarak - float(g["d"]) > 30.0 or not dipegang:
			continue
		if absf(v.geser - float(g["g"])) < setengah() - LAMBUNG_KAPAL * 0.5:
			_lolos(i)
		else:
			beruntun = 0
			if v.suara != null:
				v.suara.bunyi("lambat", -6.0, 0.9)
			v.layar.umumkan("Gerbang terlewat", pesan_terlewat(v.geser - float(g["g"])), 4.0)
	for k in kayu:
		if k["lalu"] or v.jarak + 12.0 < float(k["d"]):
			continue
		k["lalu"] = true
		if dipegang and v.jarak - float(k["d"]) < 30.0 and absf(v.geser - float(k["g"])) < LAMBUNG_KAPAL + 1.6:
			v.laju *= 0.4
			angin = 0.0
			beruntun = 0
			v._guncang(0.7)
			v.pemain.reaksi("terkejut", 1.0)
			if v.suara != null:
				v.suara.bunyi("benturan", -5.0, 0.6)
				v.suara.bunyi("suara_kaget", -8.0, 1.0, "Suara")
			v.layar.umumkan("Menabrak kayu hanyut", "Kapal melambat. Lihat jauh ke depan dan belok lebih awal.", 2.6)

static func pesan_terlewat(beda: float) -> String:
	return "Kapal terlalu ke %s, jadi tidak dapat angin buritan. Gerbang berikutnya: arahkan kapal ke tengah dari jauh, merah di kiri dan hijau di kanan." % ("kanan" if beda > 0.0 else "kiri")

func _lolos(i: int) -> void:
	lewat += 1
	beruntun += 1
	angin = LAMA_ANGIN
	v._guncang(0.12)
	v.pemain.reaksi("gembira", 1.0)
	if v.suara != null:
		v.suara.bunyi("lonceng_kapal", -7.0, 1.0 + 0.06 * float(mini(beruntun, 6)))
		v.suara.bunyi("kepak_layar", -8.0)
	v.layar.umumkan("Gerbang %d lolos" % lewat + ("  ·  %d beruntun!" % beruntun if beruntun > 1 else ""), "Merah di kiri, hijau di kanan. Angin buritan mendorong kapal!", 2.2)
	if gerbang[i]["soal"]:
		_peti.multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * 0.001), Vector3.ZERO))
		v.tanya_kapal("apung", "Peti pertanyaan terapung · Jawab tepat untuk angin lebih lama")

func atur_kamera(dt: float) -> void:
	if v.kamera == null:
		return
	haluan_kamera = lerpf(haluan_kamera, haluan * 0.55, 1.0 - exp(-2.0 * dt))
	var arah := v.maju_rute.rotated(Vector3.UP, -haluan_kamera)
	var pusat := v.kapal.dasar_tampil.origin
	var badai := v.tahap == "kemudi"
	var tuju := Transform3D(Basis(), pusat - arah * (30.0 if badai else 27.0) + Vector3.UP * (15.0 if badai else 12.5)).looking_at(pusat + arah * 26.0 + Vector3.UP * 3.5, Vector3.UP)
	v.kamera.sorotan = true
	v.kamera.baur = 1.0
	v.kamera.paku = v.kamera.global_transform.interpolate_with(tuju, 1.0 - exp(-(7.0 if badai else 5.0) * dt))
	v.kamera.fov = lerpf(v.kamera.fov, fov_awal + clampf(v.laju / LAJU_ANGIN, 0.0, 1.0) * 9.0, 1.0 - exp(-2.0 * dt))
	position.y = sin(v.waktu * 1.1) * 0.14

func rute_depan() -> PackedVector2Array:
	var titik := []
	if v.tahap == "kemudi":
		for k in v.karang:
			titik.append(Vector2(k["d"], k["g"]))
	elif dipegang:
		for g in gerbang:
			if not g["lalu"]:
				titik.append(Vector2(g["d"], g["g"]))
	var hasil := PackedVector2Array([PetaNavigasi.datar(v.kapal.titik(Vector3.ZERO))])
	for t: Vector2 in titik:
		if t.x > v.jarak + 2.0:
			hasil.append(PetaNavigasi.datar(_titik(t.x, t.y)))
	hasil.append(PetaNavigasi.datar(v.labuh))
	return hasil

func gerbang_depan() -> Dictionary:
	for g in gerbang:
		if not g["lalu"]:
			return g
	return {}
