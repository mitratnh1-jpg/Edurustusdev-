class_name DermagaHulu
extends Node3D

const LEBAR_JALAN := 3.2
const PANJANG_DERMAGA := 6.5
const LEBAR_DERMAGA := 2.6
const TINGGI_DEK := 0.55
const JARAK_NAIK := 2.4
const KAYU := Color("8a6239")
const KAYU_GELAP := Color("5e3f22")
const KAYU_TERANG := Color("a77c4c")
const BATU := Color("7d766a")
const JARAK_CABANG := 6.0
const GESER_CABANG := 7.0
const KUNING := Color("f2c230")

var rancangan: Dictionary = {}
var tengah := PackedVector3Array()
var setengah := PackedFloat32Array()
var suar: Node3D
var waktu := 0.0

static func rancang(t: TrackBuilder, j: Jembatan) -> Dictionary:
	var g: Vector3 = JalurCandi.rancang(t)["gerbang"]
	var pusat_lengkung: Vector3 = j.penanda.get("pusat", Vector3.ZERO)
	var y := t.tanah_y()
	var terbaik := -1
	var jarak_min := INF
	var n := j.jalur_sungai.size()
	for i in range(2, n - 3):
		var q := j.jalur_sungai[i]
		if Vector2(q.x - pusat_lengkung.x, q.z - pusat_lengkung.z).length() < 70.0:
			continue
		if t.jarak_bebas(q.x, q.z) < 45.0:
			continue
		if i < n / 2:
			continue
		var d := Vector2(q.x - g.x, q.z - g.z).length()
		if d < jarak_min:
			jarak_min = d
			terbaik = i
	var q := j.jalur_sungai[terbaik]
	var hilir := j.jalur_sungai[terbaik - 1] - j.jalur_sungai[terbaik + 1]
	hilir = Vector3(hilir.x, 0, hilir.z).normalized()
	var samping := hilir.cross(Vector3.UP).normalized()
	if samping.dot(g - q) < 0.0:
		samping = -samping
	var w: float = j.lebar_sungai[terbaik]
	var air_y := y + Jembatan.AIR_Y
	var tepi := Vector3(q.x, y, q.z) + samping * (w / 2.0)
	var darat := tepi + samping * 3.5
	var ujung := tepi - samping * PANJANG_DERMAGA
	var tambat := ujung - samping * 2.7
	tambat.y = air_y
	var rj := JalurCandi.rancang(t)
	var jalan_candi: PackedVector3Array = rj["jalan"]
	var masuk := g - jalan_candi[jalan_candi.size() - 3]
	masuk.y = 0.0
	masuk = masuk.normalized()
	var sisi_g := masuk.cross(Vector3.UP)
	var ke_darat := darat - g
	var tanda := -1.0 if ke_darat.dot(sisi_g) < 0.0 else 1.0
	var cabang := g + masuk * JARAK_CABANG
	var lewat := cabang + sisi_g * tanda * GESER_CABANG
	var kendali := lewat + sisi_g * tanda * 10.0 - masuk * 2.0
	var jalan := PackedVector3Array()
	jalan.append(Vector3(cabang.x, y + 0.06, cabang.z))
	var pj := lewat.distance_to(darat) + 10.0
	var ruas := maxi(int(pj / 3.0), 6)
	for k in ruas + 1:
		var f := float(k) / float(ruas)
		var u := 1.0 - f
		var p := lewat * u * u + kendali * 2.0 * u * f + darat * f * f
		p.y = y + 0.06
		jalan.append(p)
	return {
		"idx": terbaik,
		"gerbang": g,
		"cabang": Vector3(cabang.x, y, cabang.z),
		"masuk": masuk,
		"sisi": sisi_g * tanda,
		"tepi": tepi,
		"darat": darat,
		"ujung": ujung,
		"tambat": tambat,
		"hilir": hilir,
		"samping": samping,
		"air_y": air_y,
		"tanah_y": y,
		"jalan": jalan,
		"lebar_sungai": w,
	}

static func zona_bebas(t: TrackBuilder, j: Jembatan) -> Array:
	var r := rancang(t, j)
	var zona := []
	for q: Vector3 in r["jalan"]:
		zona.append(Vector3(q.x, q.z, 6.0))
	var d: Vector3 = r["darat"]
	zona.append(Vector3(d.x, d.z, 9.0))
	return zona

func bangun(t: TrackBuilder, j: Jembatan) -> void:
	rancangan = rancang(t, j)
	var jalan: PackedVector3Array = rancangan["jalan"]
	for q in jalan:
		tengah.append(q)
		setengah.append(LEBAR_JALAN / 2.0)
	var tepi: Vector3 = rancangan["tepi"]
	var ujung: Vector3 = rancangan["ujung"]
	tengah.append(tepi)
	setengah.append(LEBAR_DERMAGA / 2.0)
	tengah.append(ujung + (rancangan["samping"] as Vector3) * 0.5)
	setengah.append(LEBAR_DERMAGA / 2.0)
	var st := Rakit.baru()
	_bangun_jalan(st)
	_bangun_dermaga(st)
	_bangun_pendopo(st)
	Rakit.pasang(self, st, Rakit.bahan_warna(0.9))
	_bangun_tabrakan()
	_bangun_papan()
	_bangun_petunjuk()
	_bangun_suar()

func _bangun_jalan(st: SurfaceTool) -> void:
	var jalan: PackedVector3Array = rancangan["jalan"]
	var titik := PackedVector3Array(jalan)
	var d: Vector3 = rancangan["tepi"]
	titik.append(Vector3(d.x, jalan[0].y, d.z))
	for k in titik.size() - 1:
		var a := titik[k]
		var c := titik[k + 1]
		var arah := c - a
		arah.y = 0.0
		var sm := arah.normalized().cross(Vector3.UP)
		var w := LEBAR_JALAN / 2.0
		Rakit.segi4(st, a - sm * w, a + sm * w, c + sm * w, c - sm * w, Vector3.UP, Color("8d7a5c") if k % 2 == 0 else Color("86735a"))
		if k < titik.size() - 2:
			for s: float in [-1.0, 1.0]:
				Rakit.balok(st, a + sm * s * (w + 0.1) + Vector3.UP * 0.05, c + sm * s * (w + 0.1) + Vector3.UP * 0.05, 0.22, 0.16, BATU)
		if k % 3 == 1 and k < titik.size() - 2:
			var q := a + sm * (1.0 if k % 2 == 0 else -1.0) * (w + 0.9)
			Rakit.balok(st, q, q + Vector3.UP * 1.3, 0.12, 0.12, Color("b59a52"))
			Rakit.limas(st, Transform3D(Basis(), q + Vector3.UP * 1.3), Vector2(0.28, 0.28), Vector2(0.04, 0.04), 0.3, Color("7a3520"), true)

func _bangun_dermaga(st: SurfaceTool) -> void:
	var samping: Vector3 = rancangan["samping"]
	var hilir: Vector3 = rancangan["hilir"]
	var y: float = rancangan["tanah_y"]
	var air: float = rancangan["air_y"]
	var darat: Vector3 = rancangan["darat"]
	var ujung: Vector3 = rancangan["ujung"]
	var b := basis_dermaga()
	var awal := darat - samping * 1.2
	var total := Vector2(awal.x - ujung.x, awal.z - ujung.z).length()
	var papan := int(total / 0.42)
	for k in papan:
		var f := (float(k) + 0.5) / float(papan)
		var p := awal.lerp(ujung, f)
		var naik := smoothstep(0.0, 0.25, f) * TINGGI_DEK
		p.y = y + 0.08 + naik
		var w := Color(KAYU if k % 3 != 0 else KAYU_TERANG)
		Rakit.kotak(st, Transform3D(b * Basis(Vector3.UP, (float(k % 2) - 0.5) * 0.03), p), Vector3(LEBAR_DERMAGA, 0.08, 0.38), w)
	var dek_y := y + 0.08 + TINGGI_DEK
	for k in 5:
		var f := 0.3 + float(k) / 4.0 * 0.7
		var p := awal.lerp(ujung, f)
		for s: float in [-1.0, 1.0]:
			var tiang := p + hilir * s * (LEBAR_DERMAGA / 2.0 + 0.05)
			Rakit.balok(st, Vector3(tiang.x, air - 1.2, tiang.z), Vector3(tiang.x, dek_y + 0.9, tiang.z), 0.16, 0.16, KAYU_GELAP)
		for s: float in [-1.0, 1.0]:
			var a := p + hilir * s * (LEBAR_DERMAGA / 2.0 + 0.05)
			Rakit.balok(st, Vector3(a.x, dek_y - 0.12, a.z) - samping * 0.0, Vector3(a.x, dek_y - 0.12, a.z) + samping * 0.01, 0.1, 0.1, KAYU_GELAP)
	for s: float in [-1.0, 1.0]:
		var a := awal.lerp(ujung, 0.3) + hilir * s * (LEBAR_DERMAGA / 2.0 + 0.05)
		var c := ujung + hilir * s * (LEBAR_DERMAGA / 2.0 + 0.05)
		a.y = dek_y + 0.85
		c.y = dek_y + 0.85
		Rakit.balok(st, a, c, 0.08, 0.08, KAYU_TERANG, Vector3.UP)
	var tambat: Vector3 = rancangan["tambat"]
	var patok := ujung - samping * 0.2 + hilir * 1.6
	Rakit.balok(st, Vector3(patok.x, air - 0.8, patok.z), Vector3(patok.x, dek_y + 0.5, patok.z), 0.22, 0.22, KAYU_GELAP)
	Rakit.balok(st, Vector3(patok.x, dek_y + 0.35, patok.z), Vector3(tambat.x, air + 0.55, tambat.z) + hilir * 1.4, 0.035, 0.035, Color("d6c49a"), hilir)

func _bangun_pendopo(st: SurfaceTool) -> void:
	var samping: Vector3 = rancangan["samping"]
	var hilir: Vector3 = rancangan["hilir"]
	var darat: Vector3 = rancangan["darat"]
	var y: float = rancangan["tanah_y"]
	var p := darat + samping * 1.6 - hilir * 4.2
	p.y = y
	var b := basis_dermaga()
	Rakit.kotak(st, Transform3D(b, p + Vector3.UP * 0.2), Vector3(3.6, 0.4, 3.0), BATU)
	for sx: float in [-1.0, 1.0]:
		for sz: float in [-1.0, 1.0]:
			var q := p + b.x * sx * 1.5 + b.z * sz * 1.2
			Rakit.balok(st, q + Vector3.UP * 0.4, q + Vector3.UP * 2.6, 0.16, 0.16, KAYU_GELAP)
	Rakit.limas(st, Transform3D(b, p + Vector3.UP * 2.6), Vector2(2.3, 2.0), Vector2(0.15, 0.15), 1.5, Color("6b3a1e"), true)
	Rakit.kotak(st, Transform3D(b, p + Vector3.UP * 0.85), Vector3(2.4, 0.1, 0.6), KAYU)

func _bangun_tabrakan() -> void:
	var badan := StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	add_child(badan)
	var samping: Vector3 = rancangan["samping"]
	var hilir: Vector3 = rancangan["hilir"]
	var y: float = rancangan["tanah_y"]
	var darat: Vector3 = rancangan["darat"]
	var ujung: Vector3 = rancangan["ujung"]
	var awal := darat - samping * 1.2
	var b := basis_dermaga()
	var panjang := Vector2(awal.x - ujung.x, awal.z - ujung.z).length()
	var naik_akhir := awal.lerp(ujung, 0.25)
	var dek_atas := y + 0.08 + TINGGI_DEK + 0.1
	var a := awal + samping * 0.9
	a.y = y - 0.12
	var c := naik_akhir + samping * 0.1
	c.y = dek_atas + 0.005
	var sumbu_z := (c - a).normalized()
	var sumbu_y := sumbu_z.cross(b.x).normalized()
	if sumbu_y.y < 0.0:
		sumbu_y = -sumbu_y
	var sumbu_x := sumbu_y.cross(sumbu_z)
	var ramp := CollisionShape3D.new()
	var kr := BoxShape3D.new()
	kr.size = Vector3(LEBAR_DERMAGA, 0.2, a.distance_to(c))
	ramp.shape = kr
	ramp.transform = Transform3D(Basis(sumbu_x, sumbu_y, sumbu_z), (a + c) / 2.0 - sumbu_y * 0.1)
	badan.add_child(ramp)
	var dek := CollisionShape3D.new()
	var kd := BoxShape3D.new()
	kd.size = Vector3(LEBAR_DERMAGA, 0.2, panjang * 0.75 + 0.2)
	dek.shape = kd
	var tengah_dek := (naik_akhir + ujung) / 2.0
	tengah_dek.y = y + 0.08 + TINGGI_DEK
	dek.transform = Transform3D(b, tengah_dek)
	badan.add_child(dek)

func _bangun_papan() -> void:
	var samping: Vector3 = rancangan["samping"]
	var hilir: Vector3 = rancangan["hilir"]
	var darat: Vector3 = rancangan["darat"]
	var y: float = rancangan["tanah_y"]
	var q := darat + samping * 1.0 + hilir * (LEBAR_DERMAGA / 2.0 + 1.6)
	q.y = y
	var b := Basis(-samping.cross(Vector3.UP), Vector3.UP, samping)
	var lebar := JalurCandi.lebar_teks("DERMAGA HULU", 34, 0.01) + 0.5
	var st := Rakit.baru()
	for s: float in [-1.0, 1.0]:
		var tiang := q + b.x * s * (lebar / 2.0 - 0.2)
		Rakit.balok(st, tiang, tiang + Vector3.UP * 2.4, 0.12, 0.12, KAYU_GELAP)
	Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 1.95), Vector3(lebar, 0.62, 0.1), Color("2f5d50"))
	Rakit.pasang(self, st, Rakit.bahan_warna(0.9))
	for balik in [false, true]:
		var l := Label3D.new()
		l.text = "DERMAGA HULU"
		l.font_size = 34
		l.pixel_size = 0.01
		l.modulate = Color("f5f0dc")
		l.shaded = false
		l.double_sided = false
		var bb := b if not balik else b * Basis(Vector3.UP, PI)
		l.transform = Transform3D(bb, q + Vector3.UP * 1.95 + bb.z * 0.065)
		add_child(l)

func _bangun_petunjuk() -> void:
	var masuk: Vector3 = rancangan["masuk"]
	var sisi: Vector3 = rancangan["sisi"]
	var cabang: Vector3 = rancangan["cabang"]
	var y: float = rancangan["tanah_y"]
	var st := Rakit.baru()
	var tiang := cabang + masuk * 2.2 - sisi * 2.7
	tiang.y = y
	Rakit.balok(st, tiang, tiang + Vector3.UP * 2.7, 0.14, 0.14, KAYU_GELAP)
	var tulisan := "DERMAGA HULU"
	var lebar := JalurCandi.lebar_teks(tulisan, 30, 0.01) + 0.5
	var b := Basis(Vector3.UP.cross(masuk), Vector3.UP, masuk)
	var pusat := tiang + Vector3.UP * 2.15 + sisi * (lebar / 2.0 - 0.1)
	Rakit.kotak(st, Transform3D(b, pusat), Vector3(lebar, 0.55, 0.08), KUNING)
	var ujung := pusat + sisi * (lebar / 2.0)
	for k: float in [-1.0, 1.0]:
		var dpn := b.z * 0.041 * k
		Rakit.segi3(st, ujung + Vector3.UP * 0.42 + dpn, ujung + Vector3.DOWN * 0.42 + dpn, ujung + sisi * 0.5 + dpn, b.z * k, KUNING)
	Rakit.kotak(st, Transform3D(b, pusat + Vector3.UP * 0.34), Vector3(lebar + 0.06, 0.06, 0.12), KAYU_GELAP)
	Rakit.kotak(st, Transform3D(b, pusat + Vector3.DOWN * 0.34), Vector3(lebar + 0.06, 0.06, 0.12), KAYU_GELAP)
	var jalan: PackedVector3Array = rancangan["jalan"]
	var d := 0.0
	var berikut := 4.0
	for k in jalan.size() - 1:
		var a := jalan[k]
		var c := jalan[k + 1]
		var arah := c - a
		arah.y = 0.0
		var pj := arah.length()
		arah = arah.normalized()
		var sm := arah.cross(Vector3.UP)
		while berikut <= d + pj:
			var q := a + arah * (berikut - d)
			q.y = jalan[0].y + 0.03
			_panah_tanah(st, q, arah, sm)
			berikut += 6.0
		d += pj
	Rakit.pasang(self, st, Rakit.bahan_warna(0.85, true))
	for balik in [false, true]:
		var l := Label3D.new()
		l.text = tulisan
		l.font_size = 30
		l.pixel_size = 0.01
		l.modulate = Color("3a2412")
		l.outline_size = 0
		l.shaded = false
		l.double_sided = false
		var bb := b if not balik else b * Basis(Vector3.UP, PI)
		l.transform = Transform3D(bb, pusat - sisi * 0.05 + bb.z * 0.05)
		add_child(l)

func _panah_tanah(st: SurfaceTool, q: Vector3, arah: Vector3, sm: Vector3) -> void:
	for s: float in [-1.0, 1.0]:
		var luar := q - arah * 0.75 + sm * s * 0.95
		var dalam := q - arah * 0.3 + sm * s * 0.95
		var puncak := q + arah * 0.45
		var puncak_dalam := q
		if s > 0.0:
			Rakit.segi4(st, luar, dalam, puncak_dalam, puncak, Vector3.UP, KUNING)
		else:
			Rakit.segi4(st, luar, puncak, puncak_dalam, dalam, Vector3.UP, KUNING)

func titik_penunjuk(pos: Vector3) -> Vector3:
	var jalan: PackedVector3Array = rancangan["jalan"]
	var datar := Vector2(pos.x, pos.z)
	var terbaik := -1
	var jarak_min := INF
	for k in jalan.size():
		var d := datar.distance_to(Vector2(jalan[k].x, jalan[k].z))
		if d < jarak_min:
			jarak_min = d
			terbaik = k
	if jarak_min > LEBAR_JALAN * 1.5 and terbaik <= 1:
		return jalan[0]
	if jarak_min > 8.0:
		return jalan[terbaik]
	if terbaik + 2 < jalan.size():
		return jalan[terbaik + 2]
	return titik_naik()

func _bangun_suar() -> void:
	suar = Node3D.new()
	add_child(suar)
	var ujung: Vector3 = rancangan["ujung"]
	suar.global_position = Vector3(ujung.x, rancangan["tanah_y"] + 0.08 + TINGGI_DEK, ujung.z) + (rancangan["samping"] as Vector3) * 0.9
	var bahan := StandardMaterial3D.new()
	bahan.albedo_color = Color(1.0, 0.84, 0.3, 0.32)
	bahan.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bahan.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bahan.cull_mode = BaseMaterial3D.CULL_DISABLED
	var sinar := MeshInstance3D.new()
	var tabung := CylinderMesh.new()
	tabung.top_radius = 0.5
	tabung.bottom_radius = 0.8
	tabung.height = 9.0
	tabung.radial_segments = 12
	tabung.cap_top = false
	tabung.cap_bottom = false
	sinar.mesh = tabung
	sinar.material_override = bahan
	sinar.position = Vector3.UP * 4.5
	sinar.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	suar.add_child(sinar)
	suar.visible = false

func basis_dermaga() -> Basis:
	var z := -(rancangan["samping"] as Vector3)
	return Basis(Vector3.UP.cross(z).normalized(), Vector3.UP, z)

func titik_naik() -> Vector3:
	var ujung: Vector3 = rancangan["ujung"]
	return Vector3(ujung.x, rancangan["tanah_y"] + 0.08 + TINGGI_DEK, ujung.z) + (rancangan["samping"] as Vector3) * 0.9

func dekat_naik(pos: Vector3) -> bool:
	var p := titik_naik()
	return Vector2(pos.x - p.x, pos.z - p.z).length() < JARAK_NAIK and absf(pos.y - p.y) < 1.5

func batasi(pos: Vector3) -> Vector3:
	var terdekat := Vector3.ZERO
	var jarak_min := INF
	var lebar := 1.0
	var datar := Vector2(pos.x, pos.z)
	for k in tengah.size() - 1:
		var a := Vector2(tengah[k].x, tengah[k].z)
		var b := Vector2(tengah[k + 1].x, tengah[k + 1].z)
		var ab := b - a
		var f := clampf((datar - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var q := a + ab * f
		var d := datar.distance_to(q)
		if d < jarak_min:
			jarak_min = d
			terdekat = Vector3(q.x, 0, q.y)
			lebar = lerpf(setengah[k], setengah[k + 1], f)
	var izin := maxf(lebar - 0.4, 0.1)
	if jarak_min <= izin:
		return pos
	var arah := Vector2(pos.x - terdekat.x, pos.z - terdekat.z).normalized()
	return Vector3(terdekat.x + arah.x * izin, pos.y, terdekat.z + arah.y * izin)

func tampilkan_suar(ya: bool) -> void:
	suar.visible = ya

func _process(dt: float) -> void:
	if suar != null and suar.visible:
		waktu += dt
		suar.scale = Vector3.ONE * (1.0 + sin(waktu * 3.0) * 0.06)
