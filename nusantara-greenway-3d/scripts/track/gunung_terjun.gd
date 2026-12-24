class_name GunungTerjun
extends Node3D

const BIBIR := 0.2
const KAKI := 0.27
const JARAK_RIMBA := 260.0
const TINGGI_KOLAM := 0.15
const TINGGI_BIBIR := 0.62
const LEBAR_CERUK := 0.062
const PADAT := 1.0
const JARANG := 0.6
const HIJAU_TAJUK := [Color("4d7a2c"), Color("5f8f35"), Color("78a340"), Color("93b04a"), Color("55803f")]
const TANAH := Color("7a5636")
const ANDESIT := Color("6d6860")

var jari := 85.0
var tinggi := 60.0
var benih := 0.0
var bertingkat := false
var keluar := Vector3.BACK
var samping := Vector3.RIGHT
var rng := RandomNumberGenerator.new()

func bangun(pusat: Vector3, arah: Vector3, o: Dictionary) -> void:
	position = pusat
	jari = o["jari"]
	tinggi = o["tinggi"]
	benih = o["benih"]
	bertingkat = o.get("bertingkat", false)
	keluar = arah
	samping = arah.cross(Vector3.UP).normalized()
	rng.seed = int(benih * 1000.0)
	var rapat: float = o.get("rapat", PADAT)
	_lereng(rapat)
	_pohon(int(170.0 * rapat))
	if not bertingkat:
		_pisang()
	_air(o.get("lebar_hulu", 5.0))

func titik(u: float, v: float, naik := 0.0) -> Vector3:
	return (samping * u + keluar * v) * jari + Vector3.UP * (ketinggian(u, v) * tinggi + naik)

static func _poros(v: float) -> float:
	return 0.075 * sin(v * 7.0 - 1.9) * smoothstep(KAKI, 0.5, v) * (1.0 - smoothstep(0.7, 1.0, v))

static func _dasar(v: float) -> float:
	if v >= KAKI:
		return TINGGI_KOLAM * pow(clampf((1.0 - v) / (1.0 - KAKI), 0.0, 1.0), 1.25)
	if v >= BIBIR:
		return lerpf(TINGGI_BIBIR, TINGGI_KOLAM, smoothstep(BIBIR, KAKI, v))
	return TINGGI_BIBIR + 0.42 * (BIBIR - v)

func ketinggian(u: float, v: float) -> float:
	var a := atan2(v, u)
	var r := Vector2(u, v).length() / (1.0 + 0.05 * sin(a * 3.0 + benih) + 0.035 * sin(a * 7.0 + benih * 2.0) * (1.0 - exp(-pow((v - 1.0) * 6.0, 2.0) - pow(u * 6.0, 2.0))))
	var punggung := Vector2(u * 0.8, v * 0.95 + 0.14).length()
	var h := pow(cos(minf(punggung, 1.0) * PI / 2.0), 1.35) + 0.12 * exp(-pow((u - 0.2) / 0.16, 2.0) - pow((v + 0.12) / 0.3, 2.0))
	h *= 1.0 + 0.09 * sin(u * 5.3 + benih) + 0.05 * sin(u * 12.0 + benih * 1.7) + 0.025 * sin(u * 23.0 + benih * 0.6)
	var tengah := smoothstep(0.12, 0.4, punggung) * (1.0 - smoothstep(0.7, 1.0, punggung))
	var alur := pow(absf(sin(a * 6.0 + benih + 0.35 * sin(r * 9.0 + a * 4.0))), 0.7)
	h -= (0.13 * (1.0 - alur) + 0.03 * sin(a * 17.0 + r * 11.0 + benih)) * tengah
	h *= 1.0 - smoothstep(0.8, 1.0, r)
	var d := maxf(absf(u - _poros(v)) - (LEBAR_CERUK if v < KAKI + 0.12 else lerpf(LEBAR_CERUK, 0.03, smoothstep(KAKI + 0.12, 0.6, v))), 0.0)
	var landai := lerpf(0.2, 0.66, smoothstep(KAKI, 0.9, v)) if v >= BIBIR else 0.4
	var lembah := _dasar(v) + 0.62 * pow(d / landai, 0.85 if v >= BIBIR else 1.1)
	var k := 0.05
	var campur := clampf(0.5 + 0.5 * (lembah - h) / k, 0.0, 1.0)
	return lerpf(lembah, h, campur) - k * campur * (1.0 - campur) - 0.05 * smoothstep(0.93, 1.02, r) * smoothstep(0.02, 0.06, absf(u - _poros(v)))

static func _bagi(patokan: Array) -> PackedFloat32Array:
	var hasil := PackedFloat32Array()
	for i in patokan.size() - 1:
		var n: int = patokan[i][1]
		for k in n:
			hasil.append(lerpf(patokan[i][0], patokan[i + 1][0], float(k) / float(n)))
	hasil.append(patokan[-1][0])
	return hasil

func _lereng(rapat: float) -> void:
	var n := func(x: int) -> int: return maxi(2, int(x * rapat))
	var kolom := _bagi([[-1.06, n.call(13)], [-0.32, n.call(10)], [-0.06, n.call(5)], [0.06, n.call(10)], [0.32, n.call(13)], [1.06, 0]])
	var baris := _bagi([[-0.75, n.call(9)], [0.05, n.call(5)], [BIBIR - 0.01, n.call(7)], [KAKI + 0.01, n.call(8)], [0.5, n.call(11)], [1.06, 0]])
	var pos := PackedVector3Array()
	var nor := PackedVector3Array()
	var war := PackedColorArray()
	var uv := PackedVector2Array()
	var uv2 := PackedVector2Array()
	var idx := PackedInt32Array()
	var lebar := kolom.size()
	for j in baris.size():
		for i in lebar:
			pos.append(titik(kolom[i], baris[j]))
	var cahaya := (Vector3(0.45, 0.67, 0.58).normalized() + samping * -0.25).normalized()
	for j in baris.size():
		for i in lebar:
			var p := pos[j * lebar + i]
			var dx := pos[j * lebar + mini(i + 1, lebar - 1)] - pos[j * lebar + maxi(i - 1, 0)]
			var dz := pos[mini(j + 1, baris.size() - 1) * lebar + i] - pos[maxi(j - 1, 0) * lebar + i]
			var nn := dz.cross(dx).normalized()
			if nn.y < 0.0:
				nn = -nn
			nor.append(nn)
			var u := kolom[i]
			var v := baris[j]
			var d := absf(u - _poros(v))
			var h := p.y / tinggi
			var ceruk := smoothstep(0.22, 0.03, d) * smoothstep(0.02, 0.2, v) * (1.0 - smoothstep(KAKI + 0.05, 0.62, v))
			var tebing := smoothstep(0.62, 0.36, nn.y)
			var kebun := smoothstep(0.34, 0.5, u) * smoothstep(0.0, 0.2, v) * smoothstep(0.62, 0.45, h)
			var basah := exp(-pow(d / 0.045, 2.0)) * smoothstep(BIBIR - 0.05, BIBIR, v) * (1.0 - smoothstep(KAKI + 0.03, KAKI + 0.12, v))
			war.append(Color(clampf(kebun, 0.0, 1.0), clampf(1.0 - 0.6 * ceruk, 0.0, 1.0), tebing, clampf(0.5 + 0.5 * nn.dot(cahaya), 0.0, 1.0)))
			uv.append(Vector2(p.dot(samping), p.dot(keluar) - p.y * 0.9))
			uv2.append(Vector2(basah, smoothstep(0.62, 0.95, h) * smoothstep(0.7, 0.86, nn.y)))
	for j in baris.size() - 1:
		for i in lebar - 1:
			var a := j * lebar + i
			var b := a + 1
			var c := a + lebar + 1
			var e := a + lebar
			if maxf(maxf(pos[a].y, pos[b].y), maxf(pos[c].y, pos[e].y)) < -1.2:
				continue
			if (nor[a] + nor[c]).normalized().dot(keluar) < -0.55:
				continue
			idx.append_array([a, b, c, a, c, e])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = pos
	arr[Mesh.ARRAY_NORMAL] = nor
	arr[Mesh.ARRAY_COLOR] = war
	arr[Mesh.ARRAY_TEX_UV] = uv
	arr[Mesh.ARRAY_TEX_UV2] = uv2
	arr[Mesh.ARRAY_INDEX] = idx
	var am := ArrayMesh.new()
	am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	_pasang(am, BahanAlam.lereng_rimba(), "LerengRimba")

func _pasang(mesh: Mesh, bahan: Material, nama: String) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = bahan
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = nama
	add_child(mi)
	return mi

func _tajuk(jauh: bool) -> ArrayMesh:
	var st := Rakit.baru()
	var r := RandomNumberGenerator.new()
	r.seed = 5
	for b: Array in [[Vector3(0, 0.6, 0), 0.78], [Vector3(0.62, 0.36, 0.2), 0.56], [Vector3(-0.45, 0.34, 0.3), 0.6]]:
		Rakit._bulatan(st, b[0], Vector3(b[1], float(b[1]) * 0.8, b[1]), Color.WHITE, r, 2 if jauh else 3, 5 if jauh else 6, 0.16, 0.9, Vector2(0.5, 1.15), 0.0)
	return Rakit.selesai(st)

func _pohon(jumlah: int) -> void:
	var isi: Array[Transform3D] = []
	var warna: Array[Color] = []
	var coba := 0
	while isi.size() < jumlah and coba < jumlah * 12:
		coba += 1
		var di_puncak := isi.size() < jumlah * 0.3
		var u := rng.randf_range(-0.86, 0.86)
		var v := rng.randf_range(-0.2, -0.04) if di_puncak else rng.randf_range(-0.05, 0.9)
		var d := absf(u - _poros(v))
		if d < (0.075 if v > BIBIR - 0.03 else 0.03) or (u > 0.4 and v > 0.1 and rng.randf() < 0.85):
			continue
		if not di_puncak and rng.randf() > exp(-d * 2.6) + 0.12:
			continue
		var p := titik(u, v)
		if p.y < 1.2:
			continue
		var besar := rng.randf_range(2.0, 4.6) * (0.7 if di_puncak else 1.0) * jari / 85.0
		var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(besar, besar * rng.randf_range(0.8, 1.45), besar))
		isi.append(Transform3D(b, p - Vector3.UP * besar * 0.3))
		var gelap := lerpf(1.0, 0.72, smoothstep(0.25, 0.08, d) * smoothstep(0.05, 0.2, v))
		warna.append((HIJAU_TAJUK[rng.randi() % HIJAU_TAJUK.size()] as Color).darkened(1.0 - gelap))
	for jauh: bool in [false, true]:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = _tajuk(jauh)
		mm.instance_count = isi.size()
		for i in isi.size():
			mm.set_instance_transform(i, isi[i])
			mm.set_instance_color(i, warna[i])
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.material_override = BahanAlam.tajuk_jauh()
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mmi.name = "RimbaTebingJauh" if jauh else "RimbaTebing"
		mmi.add_to_group(Vegetasi.GRUP_HEMAT)
		if jauh:
			mmi.visibility_range_begin = JARAK_RIMBA
			mmi.visibility_range_begin_margin = 10.0
		else:
			mmi.visibility_range_end = JARAK_RIMBA
			mmi.visibility_range_end_margin = 10.0
		add_child(mmi)

func _pisang() -> void:
	var st := Rakit.baru()
	for k in 16:
		var sisi := 1.0 if k % 2 == 0 else -1.0
		var v := rng.randf_range(KAKI + 0.12, 0.72)
		var p := titik(_poros(v) + sisi * rng.randf_range(0.07, 0.15), v)
		var tinggi_batang := rng.randf_range(2.0, 3.2)
		Rakit.tabung(st, [p, p + Vector3.UP * tinggi_batang], [0.28, 0.18], 5, Color("7a7a44"))
		for h in 7:
			var a := TAU * float(h) / 7.0 + rng.randf()
			Rakit.daun(st, p + Vector3.UP * tinggi_batang, Vector3(cos(a), rng.randf_range(0.7, 1.2), sin(a)), rng.randf_range(2.4, 3.4), 0.5, 1.3, Color("8fb552").lerp(Color("6f9d3e"), rng.randf()), 3, 0.1)
	_pasang(Rakit.selesai(st), BahanAlam.tajuk_jauh(), "PisangLembah")

func puncak_air() -> Vector3:
	return position + titik(0.0, BIBIR, 0.4)

func _air(lebar_hulu: float) -> void:
	var skala := jari / 85.0
	var atas := titik(0.0, BIBIR + 0.004, 0.35)
	var bawah := titik(0.0, KAKI + 0.03, 0.3)
	var jatuh: Array = [atas]
	var lebar: Array = [0.55 * skala]
	var ruas := 7
	for i in range(1, ruas + 1):
		var t := float(i) / float(ruas)
		var p := atas.lerp(bawah, pow(t, 0.55))
		p.y = lerpf(atas.y, bawah.y, t)
		p -= samping * 0.035 * jari * t * (0.0 if bertingkat else 1.0)
		jatuh.append(p)
		lebar.append(lerpf(0.8, 3.2, pow(t, 0.8)) * skala)
	if bertingkat:
		var geser := samping * 1.6 * skala
		_pasang(Rakit.pita_air(jatuh.slice(0, 4), lebar.slice(0, 4), samping), BahanAlam.air_terjun(), "AirTerjun")
		_pasang(Rakit.pita_air(jatuh.slice(4).map(func(q: Vector3) -> Vector3: return q + geser), lebar.slice(4), samping), BahanAlam.air_terjun(), "AirTerjunBawah")
	else:
		_pasang(Rakit.pita_air(jatuh, lebar, samping), BahanAlam.air_terjun(), "AirTerjun")
	var anak: Array = []
	var lebar_anak: Array = []
	for i in 5:
		var t := float(i) / 4.0
		anak.append((jatuh[2] as Vector3).lerp(jatuh[ruas], t) + samping * lerpf(0.8, 3.1, t) * skala - keluar * 0.5 * skala)
		lebar_anak.append(lerpf(0.12, 0.42, t) * skala)
	_pasang(Rakit.pita_air(anak, lebar_anak, samping), BahanAlam.air_terjun(), "AirTerjunAnak")
	var hulu: Array = []
	var lebar_hulu_atas: Array = []
	for i in 5:
		var v := lerpf(0.02, BIBIR + 0.004, float(i) / 4.0)
		hulu.append(titik(0.012 * sin(v * 40.0), v, 0.5))
		lebar_hulu_atas.append(lerpf(0.3, 0.6, float(i) / 4.0) * skala)
	_pasang(Rakit.pita_air(hulu, lebar_hulu_atas, samping), BahanAlam.jeram(), "AliranAtas")
	var kaki: Vector3 = jatuh[ruas]
	var kolam := SurfaceTool.new()
	kolam.begin(Mesh.PRIMITIVE_TRIANGLES)
	var pk := Vector3(kaki.x, bawah.y, kaki.z) + (keluar * 2.2 + samping * 0.8) * skala
	for i in 14:
		for s: float in [-1.0, float(i + 1), float(i)]:
			var th := TAU * s / 14.0
			var luar := Vector2.ZERO if s < 0.0 else Vector2(cos(th), sin(th))
			kolam.set_normal(Vector3.UP)
			kolam.set_uv(luar)
			kolam.add_vertex(pk + (samping * luar.x * 5.0 + keluar * luar.y * 3.6) * skala)
	_pasang(kolam.commit(), BahanAlam.kolam_terjun(), "KolamTerjun")
	var alir: Array = []
	var lebar_alir: Array = []
	var n := 22
	for i in n + 1:
		var t := float(i) / float(n)
		var v := lerpf(KAKI + 0.09, 1.0, t)
		var q := titik(_poros(v), v, 0.35)
		alir.append(Vector3(q.x, maxf(q.y, 0.45), q.z))
		lebar_alir.append(lerpf(1.1 * skala, lebar_hulu / 2.0, t * t))
	alir[n] = keluar * jari + Vector3.UP * 0.45
	_pasang(Rakit.pita_air(alir, lebar_alir, samping), BahanAlam.jeram(), "SungaiBatu")
	var batu := Rakit.baru()
	for i in 44:
		var t := rng.randf()
		var v := lerpf(KAKI + 0.05, 0.98, t)
		var sisi := 1.0 if rng.randf() < 0.5 else -1.0
		var besar := rng.randf_range(0.45, 1.3) * lerpf(1.25, 0.8, t) * skala
		var p := titik(_poros(v), v) + samping * sisi * (lerpf(1.3 * skala, lebar_hulu / 2.0, t * t) + rng.randf_range(-0.7, 1.6))
		p.y = maxf(p.y, maxf(titik(_poros(v), v).y, 0.1))
		Rakit.gumpal(batu, p, Vector3(besar, besar * 0.7, besar), ANDESIT.lerp(TANAH, rng.randf() * 0.5), rng, 3, 6)
	if not bertingkat:
		_gubuk(batu, Vector2(0.44, 0.52))
		_gubuk(batu, Vector2(-0.3, 0.72))
	_pasang(Rakit.selesai(batu), BahanAlam.batu(0.95), "BatuSungai")
	_kabut(kaki + Vector3.UP * 1.0 * skala, skala)

func _gubuk(st: SurfaceTool, uv: Vector2) -> void:
	var p := titik(uv.x, uv.y, 0.3)
	Rakit.kotak(st, Transform3D(Basis(Vector3.UP, uv.x * 5.0), p + Vector3.UP * 0.9), Vector3(3.0, 1.8, 2.4), Color("c9b58c"))
	Rakit.limas(st, Transform3D(Basis(Vector3.UP, uv.x * 5.0), p + Vector3.UP * 1.8), Vector2(2.1, 1.8), Vector2(1.2, 0.0), 1.2, Color("9a4a30"))

func _kabut(p: Vector3, skala: float) -> void:
	var k := CPUParticles3D.new()
	k.amount = 9
	k.lifetime = 3.2
	k.preprocess = 3.0
	k.position = p
	k.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	k.emission_sphere_radius = 1.8 * skala
	k.direction = Vector3.UP
	k.spread = 70.0
	k.gravity = Vector3(0, 0.25, 0)
	k.initial_velocity_min = 0.5
	k.initial_velocity_max = 1.3
	k.angle_min = -180.0
	k.angle_max = 180.0
	k.scale_amount_min = 4.0 * skala
	k.scale_amount_max = 7.0 * skala
	var g := Gradient.new()
	g.set_color(0, Color(0.93, 0.96, 0.97, 0.0))
	g.set_color(1, Color(0.95, 0.97, 0.98, 0.0))
	g.add_point(0.3, Color(0.93, 0.96, 0.97, 0.4))
	k.color_ramp = g
	var q := QuadMesh.new()
	q.size = Vector2.ONE
	k.mesh = q
	k.material_override = BahanAlam.asap_kawah()
	k.visibility_aabb = AABB(Vector3(-12, -4, -12), Vector3(24, 20, 24))
	k.name = "KabutTerjun"
	add_child(k)
