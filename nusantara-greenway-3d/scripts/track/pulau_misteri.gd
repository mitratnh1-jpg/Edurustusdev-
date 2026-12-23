class_name PulauMisteri
extends Node3D

const JARI := 95.0
const JARAK_PANTAI := 1800.0
const TINGGI_GUNUNG := 46.0
const CINCIN := 46
const SEKTOR := 128
const RUAS_BATAS := 1.25
const RUAS_KOSONG := [[10.0, 32.0, 4.0], [54.0, 74.0, 5.5], [170.0, 186.0, 7.0], [190.0, 220.0, 10.5]]
const LEBAR_DERMAGA := 3.2
const PANJANG_LAUT_DERMAGA := 26.0
const TINGGI_DEK := 1.0
const MUKA_TEBING := 6.4
const BATU := Color("8a8478")
const LUMUT := Color("5f6f45")
const SIAN := Color("5ee6e0")
const JALAN_TANAH := Color(0.62, 0.54, 0.41)
const JALAN_PASIR := Color(0.83, 0.77, 0.62)
const PETAK_TANAM := 80.0
const JARAK_RINCI := 100.0
const JARAK_UTUH := 320.0
const LINTANG_JALAN := [-1.55, -0.85, 0.0, 0.85, 1.55]
const TEBAL_JALAN := 0.06

var trek: TrackBuilder
var y_laut := 0.0
var pusat := Vector3.ZERO
var sudut_dermaga := 0.0
var arah_dermaga := Vector3.ZERO
var samping_dermaga := Vector3.ZERO
var puncak := Vector3.ZERO
var zona: Array[Dictionary] = []
var titik := {}
var jalan_setapak: Array[Vector3] = []
var karang: Array[Dictionary] = []
var dermaga_awal := Vector3.ZERO
var dermaga_ujung := Vector3.ZERO
var tambat := Vector3.ZERO
var tambat_yaw := 0.0
var turun := Vector3.ZERO
var pintu_gua: Node3D
var pandang: Array[Vector3] = []
var kosong: Array[Vector4] = []
var cahaya_gua: Node3D
var badan_tipis: StaticBody3D
var badan_tabrak: StaticBody3D
var jumlah := {}
var rng := RandomNumberGenerator.new()
var medan := PackedFloat32Array()
var sinar_medan := PackedVector3Array()

static func jari_pantai_dari(r: float, th: float) -> float:
	return r * (1.0 + 0.12 * sin(3.0 * th + 1.0) + 0.07 * sin(5.0 * th + 2.0))

func jari_pantai(th: float) -> float:
	return PulauMisteri.jari_pantai_dari(JARI, th)

func kutub(x: float, z: float) -> Vector3:
	var v := Vector2(x - pusat.x, z - pusat.z)
	var th := atan2(v.y, v.x)
	return Vector3(v.length(), th, v.length() / jari_pantai(th))

func arah_sudut(th: float) -> Vector3:
	return Vector3(cos(th), 0, sin(th))

func titik_kutub(th: float, d: float) -> Vector3:
	var p := pusat + arah_sudut(th) * jari_pantai(th) * d
	return Vector3(p.x, tinggi(p.x, p.z), p.z)

func _bukit(x: float, z: float) -> float:
	return 0.6 * (sin(x * 0.09 + 0.7) + sin(z * 0.075 + 1.9)) + 0.35 * sin((x + z) * 0.17)

func tinggi_dasar(x: float, z: float) -> float:
	var k := kutub(x, z)
	var d := k.z
	var h: float
	if d >= 1.0:
		h = -(d - 1.0) * JARI * 0.14
	elif d >= 0.86:
		h = 1.1 * smoothstep(1.0, 0.86, d)
	else:
		h = 1.1 + 3.4 * smoothstep(0.86, 0.55, d) + _bukit(x, z) * smoothstep(0.86, 0.62, d)
	var dp := Vector2(x - puncak.x, z - puncak.z)
	var sp := atan2(dp.y, dp.x)
	var jauh := dp.length() / (JARI * 0.3)
	var lereng := exp(-pow(maxf(jauh, 0.12), 1.35))
	var kawah := 0.09 * (1.0 - smoothstep(0.0, 0.14, jauh)) + 0.12 * exp(-pow(angle_difference(sp, sudut_dermaga + 0.35) / 0.4, 2.0)) * smoothstep(0.0, 0.1, jauh) * (1.0 - smoothstep(0.2, 0.6, jauh))
	var alur := 1.0 - absf(sin(sp * 6.0 + 0.4 + 0.5 * sin(jauh * 4.0 + sp * 2.0)))
	var g := TINGGI_GUNUNG * (lereng - kawah - 0.13 * alur * smoothstep(0.12, 0.45, jauh) * (1.0 - smoothstep(0.75, 1.35, jauh)))
	return h + g * smoothstep(1.02, 0.8, d)

func tinggi(x: float, z: float) -> float:
	if not medan.is_empty():
		var y := _tinggi_medan(x, z)
		if y > -INF:
			return y
	return _tinggi_rancangan(x, z)

func tinggi_jalan(x: float, z: float, lintang: float) -> float:
	return tinggi(x, z) + TEBAL_JALAN * smoothstep(LINTANG_JALAN[4], LINTANG_JALAN[3], absf(lintang))

func _tinggi_medan(x: float, z: float) -> float:
	var dx := x - pusat.x
	var dz := z - pusat.z
	var s := int(fposmod(atan2(dz, dx), TAU) / TAU * float(SEKTOR)) % SEKTOR
	var s2 := (s + 1) % SEKTOR
	var a := sinar_medan[s]
	var b := sinar_medan[s2]
	var det := a.x * b.z - a.z * b.x
	var fa := (dx * b.z - dz * b.x) / det
	var fb := (a.x * dz - a.z * dx) / det
	var langkah := RUAS_BATAS / float(CINCIN)
	var j := int((fa + fb) / langkah)
	if j >= CINCIN:
		return -INF
	var u0 := langkah * float(j)
	var u1 := langkah * float(j + 1)
	var luar_a := medan[1 + j * SEKTOR + s]
	var luar_b := medan[1 + j * SEKTOR + s2]
	if j == 0:
		return medan[0] * (1.0 - (fa + fb) / u1) + (luar_a * fa + luar_b * fb) / u1
	var dalam_a := medan[1 + (j - 1) * SEKTOR + s]
	var dalam_b := medan[1 + (j - 1) * SEKTOR + s2]
	if fa / u0 + fb / u1 > 1.0:
		var wb := fb / u1
		var wa := (fa - (1.0 - wb) * u0) / langkah
		return dalam_a * (1.0 - wa - wb) + luar_a * wa + luar_b * wb
	var va := fa / u0
	var vb := (fb - (1.0 - va) * u0) / langkah
	return dalam_a * va + luar_b * vb + dalam_b * (1.0 - va - vb)

func _tinggi_rancangan(x: float, z: float) -> float:
	var h := tinggi_dasar(x, z)
	for zn in zona:
		var c: Vector2 = zn["p"]
		var luar: float = zn["luar"]
		var j2 := (x - c.x) * (x - c.x) + (z - c.y) * (z - c.y)
		if j2 < luar * luar:
			h = lerpf(h, float(zn["h"]), smoothstep(luar, float(zn["dalam"]), sqrt(j2)))
	return y_laut + h

func _zona(p: Vector3, dalam: float, luar: float, geser: float) -> float:
	var h := tinggi_dasar(p.x, p.z) + geser
	zona.append({"p": Vector2(p.x, p.z), "dalam": dalam, "luar": luar, "h": h})
	return y_laut + h

func bangun(t: TrackBuilder, j: Jembatan, veg: Vegetasi, tepi: TepianSungai) -> void:
	trek = t
	rng.seed = 7171
	y_laut = t.tanah_y() + 0.28
	var a := Jembatan.arah_laut()
	var muara: Vector3 = j.penanda.get("muara", Jembatan.titik_pantai(0.0, 0.0))
	var m := Vector3(muara.x, 0, muara.z)
	pusat = m + a * (JARAK_PANTAI + JARI - Jembatan.jarak_laut(m.x, m.z))
	sudut_dermaga = atan2(-a.z, -a.x)
	arah_dermaga = arah_sudut(sudut_dermaga)
	samping_dermaga = arah_dermaga.cross(Vector3.UP).normalized()
	puncak = pusat + a * JARI * 0.28 + samping_dermaga * JARI * 0.1
	_rancang()
	badan_tabrak = StaticBody3D.new()
	badan_tabrak.collision_layer = 0
	badan_tabrak.set_collision_layer_value(6, true)
	badan_tabrak.collision_mask = 0
	add_child(badan_tabrak)
	_bangun_medan()
	_bangun_jalan()
	_bangun_dermaga()
	_bangun_menara()
	_bangun_prasasti()
	_bangun_air_terjun()
	_bangun_reruntuhan()
	_bangun_gua()
	_bangun_karang()
	var ke_tebing := Vector3(puncak.x - (titik["kolam"] as Vector3).x, 0, puncak.z - (titik["kolam"] as Vector3).z).normalized()
	for k in 3:
		var qt: Vector3 = titik["kolam"] + ke_tebing * (9.0 + float(k) * 6.0)
		kosong.append(Vector4(qt.x, 0, qt.z, 9.0))
	_tanam(veg, tepi)
	var laut := BahanAlam.laut()
	laut.set_shader_parameter("pulau", Vector2(pusat.x, pusat.z))
	laut.set_shader_parameter("jari_pulau", JARI)

func _rancang() -> void:
	var r0 := jari_pantai(sudut_dermaga)
	dermaga_awal = pusat + arah_dermaga * (r0 - 8.0)
	dermaga_ujung = pusat + arah_dermaga * (r0 + PANJANG_LAUT_DERMAGA)
	var pr := pusat + arah_sudut(sudut_dermaga + 0.42) * jari_pantai(sudut_dermaga + 0.42) * 0.8
	var kolam := pusat + arah_sudut(sudut_dermaga + 1.75) * jari_pantai(sudut_dermaga + 1.75) * 0.5
	var runtuh := pusat + arah_sudut(sudut_dermaga - 1.5) * jari_pantai(sudut_dermaga - 1.5) * 0.48
	var ke_puncak := Vector3(puncak.x - runtuh.x, 0, puncak.z - runtuh.z).normalized()
	var gua := runtuh + ke_puncak * 17.0
	var y_pr := _zona(pr, 3.5, 6.0, 0.1)
	var y_kolam := _zona(kolam, 6.5, 10.0, -0.9)
	var y_runtuh := _zona(runtuh, 12.0, 24.0, 0.0)
	var depan_gua := gua - ke_puncak * 3.5
	var y_gua := _zona(depan_gua, 3.0, 7.5, y_runtuh - y_laut - tinggi_dasar(depan_gua.x, depan_gua.z))
	var arah_kolam := Vector3(kolam.x - pusat.x, 0, kolam.z - pusat.z).normalized()
	var tepi_kolam := kolam + arah_kolam * 8.5
	zona.append({"p": Vector2(tepi_kolam.x, tepi_kolam.z), "dalam": 2.5, "luar": 7.0, "h": tinggi(tepi_kolam.x, tepi_kolam.z) - y_laut})
	titik["prasasti"] = Vector3(pr.x, y_pr, pr.z)
	titik["kolam"] = Vector3(kolam.x, y_kolam, kolam.z)
	titik["kolam_tepi"] = Vector3(tepi_kolam.x, tinggi(tepi_kolam.x, tepi_kolam.z), tepi_kolam.z)
	titik["reruntuhan"] = Vector3(runtuh.x, y_runtuh, runtuh.z)
	titik["gua"] = Vector3(gua.x, y_gua, gua.z)
	titik["gua_depan"] = Vector3(depan_gua.x, y_gua, depan_gua.z)
	titik["arah_gua"] = ke_puncak
	var ke_air := Vector3(puncak.x - kolam.x, 0, puncak.z - kolam.z).normalized()
	var sisi_air := ke_air.cross(Vector3.UP).normalized()
	var peti := kolam + (ke_air * 0.35 + sisi_air).normalized() * 10.5
	var y_peti := _zona(peti, 1.8, 4.0, 0.0)
	titik["peti"] = Vector3(peti.x, y_peti, peti.z)
	titik["arah_peti"] = (Vector3(kolam.x, 0, kolam.z) - Vector3(peti.x, 0, peti.z)).normalized()
	var ke_dermaga_pr := Vector3(dermaga_awal.x - pr.x, 0, dermaga_awal.z - pr.z).normalized()
	pandang = [tepi_kolam + arah_kolam * 5.0, pr + ke_dermaga_pr * 6.0, depan_gua - ke_puncak * 7.0, titik["peti"] + titik["arah_peti"] * 3.0]
	var tengah := pusat + (arah_dermaga + arah_sudut(sudut_dermaga - 0.8)).normalized() * JARI * 0.35
	var akar := dermaga_awal + arah_dermaga * 1.0
	var jalur: Array[Vector3] = [akar, pr + (pr - akar).normalized() * -2.0, tepi_kolam, pusat + arah_sudut(sudut_dermaga + 1.3) * jari_pantai(sudut_dermaga + 1.3) * 0.55, pusat + arah_dermaga * JARI * 0.2, tengah, runtuh + (tengah - runtuh).normalized() * 10.0, runtuh, depan_gua]
	jalan_setapak.clear()
	for i in jalur.size() - 1:
		var p0 := jalur[i]
		var p1 := jalur[i + 1]
		var n := maxi(int(p0.distance_to(p1) / 1.5), 1)
		for k in n:
			var q := p0.lerp(p1, float(k) / float(n))
			jalan_setapak.append(Vector3(q.x, 0, q.z))
	jalan_setapak.append(Vector3(depan_gua.x, 0, depan_gua.z))
	var halus: Array[Vector3] = []
	for i in jalan_setapak.size():
		var s := Vector3.ZERO
		var w := 0.0
		for k in range(-3, 4):
			var q := jalan_setapak[clampi(i + k, 0, jalan_setapak.size() - 1)]
			s += q
			w += 1.0
		halus.append(s / w if i > 2 and i < jalan_setapak.size() - 3 else jalan_setapak[i])
	jalan_setapak = halus
	kosong.clear()
	var s_jalan := 0.0
	for i in jalan_setapak.size():
		if i > 0:
			s_jalan += Vector2(jalan_setapak[i].x - jalan_setapak[i - 1].x, jalan_setapak[i].z - jalan_setapak[i - 1].z).length()
		for r: Array in RUAS_KOSONG:
			if s_jalan >= float(r[0]) and s_jalan <= float(r[1]):
				kosong.append(Vector4(jalan_setapak[i].x, 0, jalan_setapak[i].z, float(r[2])))
	var r0b := jari_pantai(sudut_dermaga)
	tambat = pusat + arah_dermaga * (r0b + PANJANG_LAUT_DERMAGA - 4.0) + samping_dermaga * 3.3
	tambat.y = y_laut
	tambat_yaw = atan2(-arah_dermaga.x, -arah_dermaga.z)
	turun = pusat + arah_dermaga * (r0b + PANJANG_LAUT_DERMAGA - 4.0)
	turun.y = y_laut + TINGGI_DEK + 0.05

func jarak_jalan(p: Vector3) -> float:
	var terbaik := INF
	for i in range(0, jalan_setapak.size(), 2):
		var q := jalan_setapak[i]
		terbaik = minf(terbaik, Vector2(p.x - q.x, p.z - q.z).length())
	return terbaik

func _warna(x: float, z: float, h: float, d: float, miring: float) -> Color:
	var pasir := Color(0.88, 0.82, 0.67)
	var basah := Color(0.78, 0.72, 0.58, 0.55)
	var rumput := Color(0.47, 0.6, 0.3).lerp(Color(0.37, 0.505, 0.235), 0.5 + 0.5 * sin(x * 0.13 + z * 0.07))
	var batu := Color(0.5, 0.49, 0.45)
	if d > 0.97:
		return basah.lerp(Color(0.62, 0.58, 0.48, 0.3), smoothstep(0.99, 1.06, d))
	var c := rumput.lerp(pasir, smoothstep(0.8, 0.875, d))
	c = c.lerp(batu, clampf(smoothstep(0.7, 1.1, miring) + smoothstep(24.0, 31.0, h), 0.0, 1.0))
	return c

func _bangun_medan() -> void:
	var pos := PackedVector3Array()
	var nor := PackedVector3Array()
	var war := PackedColorArray()
	var idx := PackedInt32Array()
	var tengah := Vector3(pusat.x, tinggi(pusat.x, pusat.z), pusat.z)
	pos.append(tengah)
	nor.append(Vector3.UP)
	war.append(_warna(pusat.x, pusat.z, tengah.y - y_laut, 0.0, 0.0))
	for jj in range(1, CINCIN + 1):
		var u := float(jj) / float(CINCIN) * RUAS_BATAS
		for s in SEKTOR:
			var th := TAU * float(s) / float(SEKTOR)
			var r := jari_pantai(th) * u
			var x := pusat.x + cos(th) * r
			var z := pusat.z + sin(th) * r
			var y := _tinggi_rancangan(x, z)
			var e := 0.8
			var hx := (_tinggi_rancangan(x + e, z) - y) / e
			var hz := (_tinggi_rancangan(x, z + e) - y) / e
			var n := Vector3(-hx, 1.0, -hz)
			pos.append(Vector3(x, y, z))
			nor.append(n.normalized())
			war.append(_warna(x, z, y - y_laut, u, Vector2(hx, hz).length()))
	for s in SEKTOR:
		var s2 := (s + 1) % SEKTOR
		idx.append_array([0, 1 + s, 1 + s2])
	for jj in range(1, CINCIN):
		var b0 := 1 + (jj - 1) * SEKTOR
		var b1 := 1 + jj * SEKTOR
		for s in SEKTOR:
			var s2 := (s + 1) % SEKTOR
			idx.append_array([b0 + s, b1 + s2, b0 + s2, b0 + s, b1 + s, b1 + s2])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = pos
	arr[Mesh.ARRAY_NORMAL] = nor
	arr[Mesh.ARRAY_COLOR] = war
	arr[Mesh.ARRAY_INDEX] = idx
	var am := ArrayMesh.new()
	am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	var mi := MeshInstance3D.new()
	mi.mesh = am
	mi.material_override = BahanAlam.tanah_warna()
	mi.name = "MedanPulau"
	add_child(mi)
	for s in SEKTOR:
		var th := TAU * float(s) / float(SEKTOR)
		sinar_medan.append(arah_sudut(th) * jari_pantai(th))
	medan.resize(pos.size())
	for i in pos.size():
		medan[i] = pos[i].y
	var faces := PackedVector3Array()
	var batas_cincin := int(float(CINCIN) * 1.08 / RUAS_BATAS)
	for k in range(0, idx.size(), 3):
		var a := pos[idx[k]]
		var b := pos[idx[k + 1]]
		var c := pos[idx[k + 2]]
		if maxi(maxi(idx[k], idx[k + 1]), idx[k + 2]) > 1 + batas_cincin * SEKTOR:
			continue
		faces.append_array([a, b, c])
	_tabrak_cekung(faces)

func _tabrak_cekung(faces: PackedVector3Array) -> void:
	var cs := CollisionShape3D.new()
	var bentuk := ConcavePolygonShape3D.new()
	bentuk.set_faces(faces)
	bentuk.backface_collision = true
	cs.shape = bentuk
	badan_tabrak.add_child(cs)

func _tabrak_kotak(t: Transform3D, ukuran: Vector3) -> void:
	var cs := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = ukuran
	cs.shape = b
	cs.transform = t
	badan_tabrak.add_child(cs)

func _tabrak_tabung(p: Vector3, jari: float, tinggi_t: float) -> void:
	var cs := CollisionShape3D.new()
	var b := CylinderShape3D.new()
	b.radius = jari
	b.height = tinggi_t
	cs.shape = b
	cs.position = p + Vector3.UP * tinggi_t / 2.0
	badan_tabrak.add_child(cs)

func _penghalang() -> StaticBody3D:
	if badan_tipis == null:
		badan_tipis = Penghalang.badan(self)
	return badan_tipis

func _halangi_tanaman(jenis: String, mesh: Mesh, t: Transform3D) -> void:
	if jenis == "pisang":
		Penghalang.tabung(_penghalang(), t.origin, 0.24, 2.2)
		return
	var kotak := mesh.get_aabb()
	var s := t.basis.get_scale().x
	var tengah := t * kotak.get_center()
	var jari := minf(kotak.size.x, kotak.size.z) * s * (0.42 if jenis == "batu" else 0.3)
	Penghalang.tabung(_penghalang(), Vector3(tengah.x, t.origin.y - 0.3, tengah.z), jari, kotak.end.y * s * 0.9 + 0.3)

func _bangun_jalan() -> void:
	var st := Rakit.baru()
	var jalur := PackedVector3Array()
	for i in jalan_setapak.size() - 1:
		jalur.append(jalan_setapak[i])
		jalur.append((jalan_setapak[i] + jalan_setapak[i + 1]) / 2.0)
	jalur.append(jalan_setapak[jalan_setapak.size() - 1])
	var baris := []
	for i in jalur.size():
		var kn := Rakit.samping_jalan(jalur, i)
		var isi := []
		var tanah := JALAN_TANAH if kutub(jalur[i].x, jalur[i].z).z < 0.82 else JALAN_PASIR
		for j in LINTANG_JALAN.size():
			var geser: float = LINTANG_JALAN[j] * (1.0 + 0.13 * sin(float(i) * 0.31 + float(j) * 2.1))
			var x := jalur[i].x + kn.x * geser
			var z := jalur[i].z + kn.z * geser
			var tepi := j == 0 or j == LINTANG_JALAN.size() - 1
			var y := tinggi(x, z)
			var c := _warna(x, z, y - y_laut, kutub(x, z).z, 0.0) if tepi else tanah.lightened(0.06 if j == 2 else 0.0)
			isi.append([Vector3(x, y + (0.02 if tepi else TEBAL_JALAN), z), Color(c.r, c.g, c.b, 1.0)])
		baris.append(isi)
	var atas := [Vector3.UP, Vector3.UP, Vector3.UP]
	var faces := PackedVector3Array()
	for i in jalur.size() - 1:
		var a: Array = baris[i]
		var b: Array = baris[i + 1]
		for j in LINTANG_JALAN.size() - 1:
			for segi in [[a[j], b[j], b[j + 1]], [a[j], b[j + 1], a[j + 1]]]:
				Rakit.segi3_halus(st, segi, atas)
				faces.append_array([segi[0][0], segi[1][0], segi[2][0]])
	var mi := Rakit.pasang(self, st, BahanAlam.tanah_warna())
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "JalanSetapak"
	_tabrak_cekung(faces)

func _bangun_dermaga() -> void:
	var st := Rakit.baru()
	var kayu := Color("8a5a32")
	var kayu_tua := Color("5e3b1f")
	var b := Basis(samping_dermaga, Vector3.UP, -arah_dermaga)
	var y_dek := y_laut + TINGGI_DEK
	var panjang := dermaga_awal.distance_to(dermaga_ujung)
	var faces := PackedVector3Array()
	var lewat := 0.0
	var langkah := 1.0
	while lewat < panjang - 0.01:
		var l1 := minf(lewat + langkah, panjang)
		var p0 := dermaga_awal + arah_dermaga * lewat
		var p1 := dermaga_awal + arah_dermaga * l1
		var y0 := lerpf(tinggi(p0.x, p0.z) + 0.04, y_dek, smoothstep(0.0, 5.0, lewat)) if lewat < 5.0 else y_dek
		var y1 := lerpf(tinggi(p1.x, p1.z) + 0.04, y_dek, smoothstep(0.0, 5.0, l1)) if l1 < 5.0 else y_dek
		y0 = maxf(y0, tinggi(p0.x, p0.z) + 0.04)
		y1 = maxf(y1, tinggi(p1.x, p1.z) + 0.04)
		var w := LEBAR_DERMAGA / 2.0
		var a0 := Vector3(p0.x, y0, p0.z) - samping_dermaga * w
		var a1 := Vector3(p1.x, y1, p1.z) - samping_dermaga * w
		var b1 := Vector3(p1.x, y1, p1.z) + samping_dermaga * w
		var b0 := Vector3(p0.x, y0, p0.z) + samping_dermaga * w
		Rakit.segi4(st, a0, a1, b1, b0, Vector3.UP, Color(kayu, 0.5), [Vector2(-w, lewat), Vector2(-w, l1), Vector2(w, l1), Vector2(w, lewat)])
		for s: float in [-1.0, 1.0]:
			var t0 := Vector3(p0.x, y0, p0.z) + samping_dermaga * s * w
			var t1 := Vector3(p1.x, y1, p1.z) + samping_dermaga * s * w
			Rakit.segi4(st, t0, t1, t1 + Vector3.DOWN * 0.25, t0 + Vector3.DOWN * 0.25, samping_dermaga * s, kayu_tua, [Vector2(lewat, 0), Vector2(l1, 0), Vector2(l1, 0.25), Vector2(lewat, 0.25)])
		faces.append_array([a0, a1, b1, a0, b1, b0])
		lewat = l1
	var tiang := 4.0
	while tiang <= panjang:
		var p := dermaga_awal + arah_dermaga * tiang
		for s: float in [-1.0, 1.0]:
			var q := p + samping_dermaga * s * (LEBAR_DERMAGA / 2.0 - 0.1)
			var dasar := tinggi(q.x, q.z) - 0.5
			Rakit.tabung(st, [Vector3(q.x, dasar, q.z), Vector3(q.x, y_dek + 0.5, q.z)], [0.17, 0.15], 6, kayu_tua)
		tiang += 3.0
	for s: float in [-1.0, 1.0]:
		var awal := 10.0
		var q0 := dermaga_awal + arah_dermaga * awal + samping_dermaga * s * (LEBAR_DERMAGA / 2.0 - 0.1)
		var q1 := dermaga_ujung + samping_dermaga * s * (LEBAR_DERMAGA / 2.0 - 0.1)
		Rakit.balok(st, Vector3(q0.x, y_dek + 0.95, q0.z), Vector3(q1.x, y_dek + 0.95, q1.z), 0.12, 0.1, kayu, Vector3.UP)
		_tabrak_kotak(Transform3D(b, (Vector3(q0.x, y_dek + 0.6, q0.z) + Vector3(q1.x, y_dek + 0.6, q1.z)) / 2.0), Vector3(0.2, 1.2, q0.distance_to(q1)))
	var ujung := dermaga_ujung - samping_dermaga * (LEBAR_DERMAGA / 2.0 - 0.1)
	Rakit.balok(st, Vector3(ujung.x, y_dek + 0.95, ujung.z), Vector3(ujung.x, y_dek + 0.95, ujung.z) + samping_dermaga * (LEBAR_DERMAGA - 0.2), 0.12, 0.1, kayu, Vector3.UP)
	_tabrak_kotak(Transform3D(b, Vector3(dermaga_ujung.x, y_dek + 0.6, dermaga_ujung.z)), Vector3(LEBAR_DERMAGA, 1.2, 0.2))
	Rakit.pasang(self, st, BahanAlam.kayu(0.85, true)).name = "DermagaPulau"
	_tabrak_cekung(faces)
	Jembatan.papan_nama(self, dermaga_awal + arah_dermaga * 2.0 + samping_dermaga * 3.4 + Vector3.UP * (tinggi(dermaga_awal.x, dermaga_awal.z) - dermaga_awal.y), samping_dermaga, Istilah.PULAU.to_upper())

func _bangun_menara() -> void:
	var st := Rakit.baru()
	var p := dermaga_awal - samping_dermaga * 6.5 + arah_dermaga * 1.0
	var dasar := tinggi(p.x, p.z) - 0.3
	var ruas := 6
	var tinggi_m := 11.0
	var kaki := Transform3D(Basis(), Vector3(p.x, dasar, p.z))
	Rakit.putar(st, kaki, [Vector2(0.0, 0.0), Vector2(1.95, 0.0), Vector2(1.95, 0.7), Vector2(1.72, 0.85), Vector2(1.5, 0.9)], 28, BATU)
	for i in ruas:
		var t0 := float(i) / float(ruas)
		var t1 := float(i + 1) / float(ruas)
		var profil: Array = []
		for k in 3:
			var t := lerpf(t0, t1, float(k) / 2.0)
			profil.append(Vector2(lerpf(1.5, 0.95, t), t * tinggi_m))
		Rakit.putar(st, kaki, profil, 28, Color("c93434") if i % 2 == 0 else Color("efece2"))
	var besi := Color("374151")
	Rakit.putar(st, kaki, [Vector2(0.95, tinggi_m - 0.35), Vector2(1.45, tinggi_m), Vector2(1.45, tinggi_m + 0.2), Vector2(0.0, tinggi_m + 0.22)], 28, besi)
	for i in 12:
		var a := TAU * float(i) / 12.0
		var a2 := TAU * float(i + 1) / 12.0
		var q := Vector3(p.x + cos(a) * 1.36, dasar + tinggi_m + 0.2, p.z + sin(a) * 1.36)
		var q2 := Vector3(p.x + cos(a2) * 1.36, dasar + tinggi_m + 0.2, p.z + sin(a2) * 1.36)
		Rakit.balok(st, q, q + Vector3.UP * 0.75, 0.05, 0.05, besi)
		for h: float in [0.4, 0.75]:
			Rakit.balok(st, q + Vector3.UP * h, q2 + Vector3.UP * h, 0.045, 0.045, besi, Vector3.UP)
		if i % 2 == 0:
			var d := Vector3(cos(a), 0, sin(a)) * 0.8 + Vector3(p.x, dasar + tinggi_m + 0.2, p.z)
			Rakit.balok(st, d, d + Vector3.UP * 2.0, 0.07, 0.07, besi)
	Rakit.putar(st, kaki, [Vector2(0.0, tinggi_m + 2.1), Vector2(1.08, tinggi_m + 2.1), Vector2(1.08, tinggi_m + 2.22), Vector2(0.86, tinggi_m + 2.6), Vector2(0.45, tinggi_m + 2.95), Vector2(0.1, tinggi_m + 3.1), Vector2(0.05, tinggi_m + 3.7), Vector2(0.0, tinggi_m + 3.75)], 24, Color("a82323"))
	var hadap := arah_dermaga
	var b_pintu := Basis(hadap.cross(Vector3.UP).normalized(), Vector3.UP, -hadap)
	Rakit.kotak(st, Transform3D(b_pintu, Vector3(p.x, dasar + 1.75, p.z) + hadap * 1.42), Vector3(1.05, 1.9, 0.24), BATU.darkened(0.15))
	Rakit.kotak(st, Transform3D(b_pintu, Vector3(p.x, dasar + 1.68, p.z) + hadap * 1.5), Vector3(0.8, 1.7, 0.2), Color("4a3524"))
	for i in 3:
		var t := 0.4 + 0.2 * float(i)
		var r := lerpf(1.5, 0.95, t)
		var q := Vector3(p.x, dasar + t * tinggi_m, p.z) + hadap * r
		Rakit.kotak(st, Transform3D(b_pintu, q), Vector3(0.5, 0.75, 0.16), BATU.darkened(0.1))
		Rakit.kotak(st, Transform3D(b_pintu, q + hadap * 0.03), Vector3(0.34, 0.58, 0.14), Color("22384a"))
	Rakit.pasang(self, st, BahanAlam.batu(0.6, false, 0.0)).name = "MenaraSuar"
	var lampu := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.75
	cm.bottom_radius = 0.75
	cm.height = 1.9
	cm.radial_segments = 20
	lampu.mesh = cm
	var bl := StandardMaterial3D.new()
	bl.albedo_color = Color("fff3b0")
	bl.emission_enabled = true
	bl.emission = Color("ffd54a")
	bl.emission_energy_multiplier = 2.4
	lampu.material_override = bl
	lampu.position = Vector3(p.x, dasar + tinggi_m + 1.2, p.z)
	lampu.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(lampu)
	_tabrak_tabung(Vector3(p.x, dasar, p.z), 1.5, tinggi_m)
	titik["menara"] = Vector3(p.x, dasar + tinggi_m + 1.2, p.z)

func _bahan_sian() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = SIAN
	m.emission_enabled = true
	m.emission = SIAN
	m.emission_energy_multiplier = 1.6
	return m

func _bangun_prasasti() -> void:
	var st := Rakit.baru()
	var p: Vector3 = titik["prasasti"]
	var hadap := Vector3(dermaga_awal.x - p.x, 0, dermaga_awal.z - p.z).normalized()
	var b := Basis(hadap.cross(Vector3.UP).normalized(), Vector3.UP, hadap)
	Rakit.kotak(st, Transform3D(b, p + Vector3.UP * 0.2), Vector3(3.0, 0.4, 2.0), BATU.darkened(0.1))
	Rakit.kotak(st, Transform3D(b * Basis(Vector3.RIGHT, -0.08), p + Vector3.UP * 1.6), Vector3(1.6, 2.6, 0.45), BATU)
	for k in 5:
		Rakit.gumpal(st, p + b * Vector3(rng.randf_range(-2.6, 2.6), 0.2, rng.randf_range(-2.0, 1.4)), Vector3.ONE * rng.randf_range(0.35, 0.6), LUMUT.lerp(BATU, 0.5), rng)
	Rakit.pasang(self, st, BahanAlam.batu(0.95))
	var ukir := MeshInstance3D.new()
	var qm := QuadMesh.new()
	qm.size = Vector2(1.1, 1.7)
	ukir.mesh = qm
	ukir.material_override = BahanAlam.aksara(SIAN, 3.0, 5.0)
	ukir.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ukir.transform = Transform3D(b * Basis(Vector3.RIGHT, -0.08), p + Vector3.UP * 1.65 + hadap * 0.245)
	add_child(ukir)
	_tabrak_kotak(Transform3D(b, p + Vector3.UP * 1.3), Vector3(1.6, 2.6, 0.5))

func _bangun_air_terjun() -> void:
	var kolam: Vector3 = titik["kolam"]
	var acak := RandomNumberGenerator.new()
	acak.seed = 7272
	var ke := Vector3(puncak.x - kolam.x, 0, puncak.z - kolam.z).normalized()
	var kn := ke.cross(Vector3.UP).normalized()
	var y_air := kolam.y + 0.45
	var bibir := kolam + ke * (MUKA_TEBING + 2.6)
	var y_bibir := _tebing_terjun(kolam, ke, kn, acak)
	var air := SurfaceTool.new()
	air.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 24:
		for s: float in [-1.0, float(i + 1), float(i)]:
			var th := TAU * s / 24.0
			var luar := Vector2.ZERO if s < 0.0 else Vector2(cos(th), sin(th))
			air.set_normal(Vector3.UP)
			air.set_uv(luar)
			air.add_vertex(Vector3(kolam.x, y_air, kolam.z) + (kn * luar.x - ke * luar.y) * 6.6)
	var mi := Rakit.pasang(self, air, BahanAlam.kolam_terjun())
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "KolamAirTerjun"
	var jatuh: Array[Vector3] = [Vector3(bibir.x, y_bibir + 0.12, bibir.z) + ke * 3.0, Vector3(bibir.x, y_bibir + 0.12, bibir.z)]
	var lebar := [0.6, 0.75]
	var kaki := kolam + ke * (MUKA_TEBING - 1.2)
	for i in range(1, 9):
		var t := float(i) / 8.0
		var q := bibir.lerp(kaki, pow(t, 0.5))
		jatuh.append(Vector3(q.x, lerpf(y_bibir, y_air + 0.05, t), q.z))
		lebar.append(lerpf(0.8, 2.1, pow(t, 0.8)))
	var untai: Array[Vector3] = []
	var lebar_untai := []
	for i in range(3, 10):
		var t := float(i - 3) / 6.0
		untai.append(jatuh[i] + kn * (lerpf(1.0, 2.3, pow(t, 0.6)) + 0.12 * sin(t * 9.0)) + ke * 0.3)
		lebar_untai.append(lerpf(0.1, 0.34, t))
	for a: Array in [[jatuh, lebar, "AirTerjunPulau"], [untai, lebar_untai, "UntaiAirTerjun"]]:
		var mt := MeshInstance3D.new()
		mt.mesh = Rakit.pita_air(a[0], a[1], kn)
		mt.material_override = BahanAlam.air_terjun()
		mt.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mt.name = a[2]
		add_child(mt)
	var st := Rakit.baru()
	for i in 20:
		var sudut := acak.randf() * TAU
		var q := kolam + Vector3(cos(sudut), 0, sin(sudut)) * acak.randf_range(6.3, 7.9)
		var besar := acak.randf_range(0.3, 1.0) * acak.randf_range(0.7, 1.2)
		Rakit.gumpal(st, Vector3(q.x, tinggi(q.x, q.z) + besar * 0.1, q.z), Vector3(besar * acak.randf_range(0.9, 1.5), besar * 0.7, besar), BATU.lerp(LUMUT, acak.randf() * 0.6), acak)
	Penghalang.muka(_penghalang(), Rakit.pasang(self, st, BahanAlam.batu(0.95)).mesh.get_faces())
	var kabut := CPUParticles3D.new()
	kabut.amount = 18
	kabut.lifetime = 1.6
	kabut.position = kaki + Vector3.UP * 0.7
	kabut.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	kabut.emission_sphere_radius = 1.4
	kabut.direction = Vector3.UP
	kabut.spread = 60.0
	kabut.gravity = Vector3(0, 0.3, 0)
	kabut.initial_velocity_min = 0.4
	kabut.initial_velocity_max = 1.1
	kabut.scale_amount_min = 0.8
	kabut.scale_amount_max = 1.6
	kabut.mesh = EfekBenturan.butiran(1.4, Color(1, 1, 1, 0.45))
	kabut.visibility_aabb = AABB(Vector3(-6, -2, -6), Vector3(12, 8, 12))
	add_child(kabut)
	titik["air_terjun_atas"] = jatuh[1]

func _tebing_terjun(kolam: Vector3, ke: Vector3, kn: Vector3, acak: RandomNumberGenerator) -> float:
	var kolom := 27
	var baris := 15
	var pos := PackedVector3Array()
	var war := PackedColorArray()
	var y_atas := 0.0
	var sulur := Rakit.baru()
	for j in baris:
		for i in kolom:
			var l := lerpf(-13.0, 13.0, float(i) / float(kolom - 1))
			var muka := MUKA_TEBING - 1.3 * exp(-pow((absf(l) - 4.6) / 1.8, 2.0)) + 5.0 * smoothstep(5.5, 11.0, absf(l)) + 0.35 * sin(l * 2.3 + 1.0)
			var s := muka + float(j) * 0.22 if j < 9 else muka + 1.76 + pow(float(j - 8) / 6.0, 1.3) * 16.0
			var q := kolam + ke * s + kn * l
			var dasar := tinggi(q.x, q.z)
			var ujung := kolam + ke * (MUKA_TEBING + 17.0) + kn * l
			var puncak_t := kolam.y + (tinggi(ujung.x, ujung.z) - kolam.y) * 0.82 + 0.5 * sin(l * 1.1 + 2.0) - 1.4 * exp(-pow(l / 1.3, 2.0))
			var naik := pow(clampf(float(j) / 8.0, 0.0, 1.0), 0.85)
			var bentuk := lerpf(kolam.y - 0.6, puncak_t, naik) + maxf(s - muka - 1.76, 0.0) * 0.12
			var y := lerpf(dasar - 0.5, maxf(bentuk, dasar - 0.5), 1.0 - smoothstep(6.0, 12.5, absf(l)))
			pos.append(Vector3(q.x, y, q.z) + ke * 0.3 * sin(float(j) * 1.9 + l * 1.3) * (1.0 if j < 8 else 0.0))
			var basah := exp(-pow(l / 3.4, 2.0))
			var hijau := smoothstep(0.72, 1.0, float(j) / 8.0) + 0.5 * smoothstep(4.0, 9.0, absf(l)) + 0.25 * sin(l * 1.7 + float(j) * 0.8)
			var w := Color("6b5a44").lerp(Color("8f6f49"), 0.5 + 0.5 * sin(l * 0.9 + float(j) * 0.5)).lerp(Color("4d6f33"), clampf(hijau, 0.0, 1.0)).lerp(Color("2b2c27"), basah * 0.85)
			war.append(w)
			if i == kolom / 2 and j == 9:
				y_atas = y
			if j >= 3 and j <= 11 and absf(l) > 2.8 and absf(l) < 9.0 and acak.randf() < 0.42:
				var besar := acak.randf_range(0.55, 1.25)
				Rakit.rimbun(sulur, pos[pos.size() - 1] - ke * 0.1, Vector3(besar, besar * acak.randf_range(0.7, 1.4), besar), Color("4a8433").lerp(Color("6fa544"), acak.randf()), acak, 1.6, 4, 7, 7)
	var faces := PackedVector3Array()
	var st := Rakit.baru()
	for j in baris - 1:
		for i in kolom - 1:
			var a := j * kolom + i
			for t: Array in [[a, a + 1, a + kolom + 1], [a, a + kolom + 1, a + kolom]]:
				for k: int in t:
					st.set_color(war[k])
					st.set_smooth_group(0)
					st.add_vertex(pos[k])
					faces.append(pos[k])
	st.generate_normals()
	var tebing := Rakit.pasang(self, st, BahanAlam.batu(0.9, true, 0.95))
	tebing.name = "TebingAirTerjun"
	Rakit.pasang(self, sulur, BahanAlam.vegetasi(false)).name = "SulurTebing"
	_tabrak_cekung(faces)
	return y_atas

func _bangun_reruntuhan() -> void:
	var st := Rakit.baru()
	var p: Vector3 = titik["reruntuhan"]
	var masuk := Vector3(pusat.x - p.x, 0, pusat.z - p.z).normalized()
	var b := Basis(masuk.cross(Vector3.UP).normalized(), Vector3.UP, masuk)
	titik["arah_reruntuhan"] = masuk
	var lantai := PackedVector3Array()
	for gx in range(-4, 5):
		for gz in range(-4, 5):
			if rng.randf() < 0.22 or Vector2(gx, gz).length() > 4.6:
				continue
			var q := p + b * Vector3(gx * 2.1, 0.0, gz * 2.1)
			var w := BATU.lerp(LUMUT, rng.randf() * 0.5)
			var ubin := Transform3D(b * Basis(Vector3.UP, rng.randf_range(-0.06, 0.06)), q)
			var tebal := 0.1 + rng.randf() * 0.025
			Rakit.kotak(st, ubin.translated(Vector3.UP * (tebal - 0.15)), Vector3(1.95, 0.3, 1.95), w)
			var atas: Array[Vector3] = []
			var kaki: Array[Vector3] = []
			for k in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
				atas.append(ubin * Vector3(k.x * 0.975, tebal, k.y * 0.975))
				kaki.append(ubin * Vector3(k.x * 1.12, -0.03, k.y * 1.12))
			lantai.append_array([atas[0], atas[1], atas[2], atas[0], atas[2], atas[3]])
			for k in 4:
				var k2 := (k + 1) % 4
				lantai.append_array([atas[k], atas[k2], kaki[k2], atas[k], kaki[k2], kaki[k]])
	_tabrak_cekung(lantai)
	var tinggi_tiang := [5.2, 3.1, 4.6, 1.8, 5.0, 2.4]
	for i in 6:
		var sudut := TAU * float(i) / 6.0 + 0.5
		var q := p + b * Vector3(cos(sudut) * 8.2, 0, sin(sudut) * 8.2)
		var ht: float = tinggi_tiang[i]
		Rakit.putar(st, Transform3D(Basis(), q), [Vector2(0.78, 0.4), Vector2(0.78, 0.52), Vector2(0.62, 0.66), Vector2(0.6, ht * 0.5), Vector2(0.54, ht - 0.12), Vector2(0.6, ht), Vector2(0.0, ht + 0.04)], 16, BATU.lerp(LUMUT, 0.25))
		Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 0.2), Vector3(1.5, 0.4, 1.5), BATU.darkened(0.15))
		if ht > 4.0:
			Rakit.kotak(st, Transform3D(b, q + Vector3.UP * (ht + 0.2)), Vector3(1.4, 0.4, 1.4), BATU)
		_tabrak_tabung(q, 0.72, ht)
		Penghalang.kotak(_penghalang(), Transform3D(b, q + Vector3.UP * 0.2), Vector3(1.5, 0.4, 1.5))
	var gerbang := p + masuk * 9.5
	for s: float in [-1.0, 1.0]:
		var q := gerbang + b.x * s * 2.6
		Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 2.6), Vector3(1.3, 5.2, 1.3), BATU)
		_tabrak_kotak(Transform3D(b, q + Vector3.UP * 2.6), Vector3(1.3, 5.2, 1.3))
	Rakit.kotak(st, Transform3D(b * Basis(Vector3(0, 0, 1), 0.07), gerbang + Vector3.UP * 5.7), Vector3(6.8, 1.0, 1.4), BATU.lerp(LUMUT, 0.2))
	for k in 3:
		var tinggi_t := 0.5 + float(k) * 0.45
		Rakit.kotak(st, Transform3D(b, p + Vector3.UP * (tinggi_t / 2.0)), Vector3(4.6 - k * 1.2, tinggi_t, 4.6 - k * 1.2), BATU.darkened(0.05 * k))
	_tabrak_kotak(Transform3D(b, p + Vector3.UP * 0.7), Vector3(4.6, 1.4, 4.6))
	for k in 7:
		var q := p + b * Vector3(rng.randf_range(-11.0, 11.0), 0.0, rng.randf_range(-11.0, 11.0))
		if Vector2(q.x - p.x, q.z - p.z).length() < 6.0:
			continue
		var r := Basis(Vector3(rng.randf(), rng.randf(), rng.randf()).normalized(), rng.randf_range(0.2, 1.2))
		var letak := Transform3D(r, Vector3(q.x, tinggi(q.x, q.z) + 0.35, q.z))
		Rakit.kotak(st, letak, Vector3(1.6, 0.7, 0.9), BATU.lerp(LUMUT, 0.4))
		Penghalang.kotak(_penghalang(), letak, Vector3(1.6, 0.7, 0.9))
	Rakit.pasang(self, st, BahanAlam.batu(0.95)).name = "Reruntuhan"
	var aksara := BahanAlam.aksara(SIAN, 1.0, 2.0)
	for i in 6:
		var sudut := TAU * float(i) / 6.0 + 0.5
		var q := p + b * Vector3(cos(sudut) * 8.2, 0, sin(sudut) * 8.2)
		var ke := Vector3(p.x - q.x, 0, p.z - q.z).normalized()
		var tanda := MeshInstance3D.new()
		var qm := QuadMesh.new()
		qm.size = Vector2(0.55, 0.9)
		tanda.mesh = qm
		tanda.material_override = aksara
		tanda.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		tanda.transform = Transform3D(Basis(ke.cross(Vector3.UP).normalized(), Vector3.UP, ke), q + Vector3.UP * 1.3 + ke * 0.64)
		add_child(tanda)
	var kristal := MeshInstance3D.new()
	kristal.mesh = _mesh_kristal()
	kristal.material_override = BahanAlam.kristal()
	kristal.position = p + Vector3.UP * 2.15
	kristal.name = "Kristal"
	add_child(kristal)
	titik["kristal"] = kristal.position
	var kunang := CPUParticles3D.new()
	kunang.amount = 26
	kunang.lifetime = 3.0
	kunang.position = p + Vector3.UP * 2.0
	kunang.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	kunang.emission_sphere_radius = 7.0
	kunang.gravity = Vector3(0, 0.15, 0)
	kunang.initial_velocity_min = 0.1
	kunang.initial_velocity_max = 0.4
	kunang.spread = 180.0
	kunang.scale_amount_min = 0.08
	kunang.scale_amount_max = 0.16
	kunang.mesh = EfekBenturan.butiran(1.8, Color(0.55, 1.0, 0.92, 0.9), true)
	kunang.visibility_aabb = AABB(Vector3(-9, -3, -9), Vector3(18, 10, 18))
	add_child(kunang)

func _mesh_kristal() -> ArrayMesh:
	var st := Rakit.baru()
	var pecahan := [[Vector3.ZERO, 0.34, 0.95, 0.0, 0.0], [Vector3(0.26, -0.3, 0.08), 0.15, 0.5, 0.5, 0.45], [Vector3(-0.24, -0.34, -0.1), 0.13, 0.42, 2.6, 0.5], [Vector3(0.02, -0.38, 0.26), 0.11, 0.36, 4.4, 0.55]]
	for k in pecahan:
		var miring := Basis(Vector3(cos(k[3]), 0, sin(k[3])).cross(Vector3.UP).normalized(), -float(k[4]))
		var t := Transform3D(miring, k[0])
		var r: float = k[1]
		var h: float = k[2]
		var cincin := [[0.0, -h * 0.75], [r * 0.8, -h * 0.35], [r, h * 0.3], [0.0, h]]
		for i in 6:
			var a0 := TAU * float(i) / 6.0
			var a1 := TAU * float(i + 1) / 6.0
			for j in 3:
				var p00: Vector3 = t * Vector3(cos(a0) * cincin[j][0], cincin[j][1], sin(a0) * cincin[j][0])
				var p01: Vector3 = t * Vector3(cos(a1) * cincin[j][0], cincin[j][1], sin(a1) * cincin[j][0])
				var p10: Vector3 = t * Vector3(cos(a0) * cincin[j + 1][0], cincin[j + 1][1], sin(a0) * cincin[j + 1][0])
				var p11: Vector3 = t * Vector3(cos(a1) * cincin[j + 1][0], cincin[j + 1][1], sin(a1) * cincin[j + 1][0])
				var keluar := t.basis * Vector3(cos((a0 + a1) / 2.0), 0, sin((a0 + a1) / 2.0))
				var v0 := Vector2(0, float(j) / 3.0)
				var v1 := Vector2(0, float(j + 1) / 3.0)
				if j > 0:
					Rakit.segi3(st, p00, p01, p11, keluar, Color.WHITE, [v0, v0, v1])
				if j < 2:
					Rakit.segi3(st, p00, p11, p10, keluar, Color.WHITE, [v0, v1, v1])
	return Rakit.selesai(st)

func _bangun_gua() -> void:
	var st := Rakit.baru()
	var g: Vector3 = titik["gua"]
	var ke: Vector3 = titik["arah_gua"]
	var keluar := -ke
	var kn := keluar.cross(Vector3.UP).normalized()
	var mulut := Vector3(g.x, g.y, g.z) - ke * 0.6
	for i in 13:
		var sudut := PI * float(i) / 12.0
		var q := mulut + kn * cos(sudut) * 3.2 + Vector3.UP * (sin(sudut) * 3.6 + 0.3)
		Rakit.gumpal(st, q, Vector3(rng.randf_range(0.9, 1.4), rng.randf_range(0.8, 1.2), rng.randf_range(1.0, 1.6)), BATU.darkened(0.2).lerp(LUMUT, rng.randf() * 0.4), rng)
	for i in 8:
		var q := mulut + ke * rng.randf_range(1.0, 4.0) + kn * rng.randf_range(-4.5, 4.5) + Vector3.UP * rng.randf_range(3.0, 5.5)
		Rakit.gumpal(st, q, Vector3.ONE * rng.randf_range(1.3, 2.2), BATU.darkened(0.15), rng)
	var mulut_gua := Rakit.pasang(self, st, BahanAlam.batu(0.95))
	mulut_gua.name = "MulutGua"
	_tabrak_cekung(mulut_gua.mesh.get_faces())
	var gelap := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 2.7
	sm.height = 6.4
	sm.radial_segments = 16
	sm.rings = 8
	gelap.mesh = sm
	var bg := StandardMaterial3D.new()
	bg.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bg.albedo_color = Color(0.02, 0.025, 0.03)
	gelap.material_override = bg
	gelap.transform = Transform3D(Basis(kn, Vector3.UP, keluar * 0.25), mulut + Vector3.UP * 1.6 + ke * 0.3)
	add_child(gelap)
	pintu_gua = Node3D.new()
	pintu_gua.transform = Transform3D(Basis(kn, Vector3.UP, keluar), mulut + keluar * 0.25)
	add_child(pintu_gua)
	var pst := Rakit.baru()
	Rakit.kotak(pst, Transform3D(Basis(), Vector3.UP * 1.7), Vector3(4.6, 3.6, 0.5), BATU)
	Rakit.pasang(pintu_gua, pst, BahanAlam.batu(0.95))
	var cincin := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.75
	tm.outer_radius = 0.95
	tm.rings = 24
	tm.ring_segments = 6
	cincin.mesh = tm
	cincin.material_override = _bahan_sian()
	cincin.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2.0), Vector3(0, 1.9, 0.28))
	pintu_gua.add_child(cincin)
	var tabrak_pintu := StaticBody3D.new()
	tabrak_pintu.collision_layer = 0
	tabrak_pintu.set_collision_layer_value(6, true)
	tabrak_pintu.collision_mask = 0
	var cs := CollisionShape3D.new()
	var bx := BoxShape3D.new()
	bx.size = Vector3(4.6, 3.6, 0.5)
	cs.shape = bx
	cs.position = Vector3.UP * 1.7
	tabrak_pintu.add_child(cs)
	tabrak_pintu.name = "TabrakPintu"
	pintu_gua.add_child(tabrak_pintu)
	cahaya_gua = MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 1.6
	cm.bottom_radius = 2.4
	cm.height = 9.0
	cm.cap_top = false
	cm.cap_bottom = false
	(cahaya_gua as MeshInstance3D).mesh = cm
	(cahaya_gua as MeshInstance3D).material_override = BahanAlam.sinar(Color(SIAN, 0.42))
	(cahaya_gua as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	cahaya_gua.position = mulut + keluar * 1.5 + Vector3.UP * 4.5
	cahaya_gua.visible = false
	add_child(cahaya_gua)

func buka_gua(f: float) -> void:
	if pintu_gua == null:
		return
	var g: Vector3 = titik["gua"]
	var ke: Vector3 = titik["arah_gua"]
	pintu_gua.position = g - ke * 0.6 - ke * 0.25 + Vector3.DOWN * 3.8 * f
	var tp := pintu_gua.get_node("TabrakPintu") as StaticBody3D
	tp.process_mode = Node.PROCESS_MODE_DISABLED if f >= 1.0 else Node.PROCESS_MODE_INHERIT
	cahaya_gua.visible = f > 0.0

func _bangun_karang() -> void:
	karang.clear()
	var st := Rakit.baru()
	var buih := Rakit.baru()
	var n := 0
	var coba := 0
	while n < 16 and coba < 200:
		coba += 1
		var th := rng.randf() * TAU
		if absf(wrapf(th - sudut_dermaga, -PI, PI)) < 0.55:
			continue
		var d := rng.randf_range(1.15, 1.42)
		var q := pusat + arah_sudut(th) * jari_pantai(th) * d
		var dekat := false
		for k in karang:
			if Vector2(q.x - (k["p"] as Vector3).x, q.z - (k["p"] as Vector3).z).length() < 14.0:
				dekat = true
				break
		if dekat:
			continue
		for m in rng.randi_range(2, 3):
			var r := rng.randf_range(1.1, 2.0)
			var o := q + Vector3(rng.randf_range(-2.5, 2.5), 0, rng.randf_range(-2.5, 2.5))
			o.y = y_laut
			Rakit.gumpal(st, o + Vector3.UP * 0.15, Vector3(r, r * rng.randf_range(0.55, 0.85), r * rng.randf_range(0.8, 1.1)), Color("6d6457").lerp(Color("8c6f5a"), rng.randf()), rng)
			for k in 8:
				var a0 := TAU * float(k) / 8.0
				var a1 := TAU * float(k + 1) / 8.0
				var ri := r * 0.9
				var ro := r * 1.55
				Rakit.segi4(buih, o + Vector3(cos(a0) * ri, 0, sin(a0) * ri) + Vector3.UP * 0.08, o + Vector3(cos(a0) * ro, 0, sin(a0) * ro) + Vector3.UP * 0.08, o + Vector3(cos(a1) * ro, 0, sin(a1) * ro) + Vector3.UP * 0.08, o + Vector3(cos(a1) * ri, 0, sin(a1) * ri) + Vector3.UP * 0.08, Vector3.UP, Color(1, 1, 1))
			karang.append({"p": o, "r": r})
		n += 1
	Rakit.pasang(self, st, BahanAlam.batu(0.9)).name = "Karang"
	var mb := MeshInstance3D.new()
	mb.mesh = Rakit.selesai(buih)
	var bb := StandardMaterial3D.new()
	bb.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bb.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bb.albedo_color = Color(1, 1, 1, 0.45)
	mb.material_override = bb
	mb.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mb)
	jumlah["karang"] = karang.size()

func _bebas(p: Vector3, jarak_jalan_min: float) -> bool:
	if jarak_jalan(p) < jarak_jalan_min:
		return false
	for zn in zona:
		var c: Vector2 = zn["p"]
		if Vector2(p.x - c.x, p.z - c.y).length() < float(zn["luar"]) + 1.0:
			return false
	var dd := Vector2(p.x - dermaga_awal.x, p.z - dermaga_awal.z).length()
	if dd < 10.0:
		return false
	var m: Vector3 = titik.get("menara", Vector3.INF)
	if Vector2(p.x - m.x, p.z - m.z).length() < 4.0:
		return false
	for q in pandang:
		if Vector2(p.x - q.x, p.z - q.z).length() < 7.0:
			return false
	for q in kosong:
		if Vector2(p.x - q.x, p.z - q.z).length() < q.w:
			return false
	var g: Vector3 = titik["gua"]
	return Vector2(p.x - g.x, p.z - g.z).length() > 8.0

func _tanam(veg: Vegetasi, tepi: TepianSungai) -> void:
	var meshes := {}
	if veg != null:
		var benih := veg.rng.randi()
		meshes["kelapa"] = Rakit.dua_rinci(func() -> Array: return [veg._mesh_kelapa(9.5, 0.9), veg._mesh_kelapa(11.0, 1.5)])
		meshes["rindang"] = Rakit.dua_rinci(func() -> Array: return [veg._mesh_rindang(false, benih), veg._mesh_rindang(true)])
		meshes["pisang"] = Rakit.dua_rinci(func() -> Array: return [veg._mesh_pisang(2.2)])
	if tepi != null:
		meshes["semak"] = Rakit.dua_rinci(func() -> Array: return [tepi._mesh_semak(0), tepi._mesh_semak(1)])
		meshes["batu"] = Rakit.dua_rinci(func() -> Array: return [tepi._mesh_batu(0), tepi._mesh_batu(1)])
	var per := {}
	for k in meshes:
		per[k] = []
		for m in meshes[k][0]:
			per[k].append([])
	var target := {"kelapa": 46, "rindang": 70, "pisang": 24, "semak": 90, "batu": 30}
	for k in meshes:
		var n := 0
		var coba := 0
		while n < int(target[k]) and coba < int(target[k]) * 40:
			coba += 1
			var th := rng.randf() * TAU
			var d: float
			match k:
				"kelapa":
					d = rng.randf_range(0.78, 0.9)
				"batu":
					d = rng.randf_range(0.3, 0.97)
				"semak":
					d = rng.randf_range(0.15, 0.86)
				_:
					d = rng.randf_range(0.12, 0.8)
			var q := titik_kutub(th, d)
			if q.y - y_laut > 26.0:
				continue
			if not _bebas(q, 2.8 if k == "semak" or k == "batu" else 4.0):
				continue
			var s := rng.randf_range(0.85, 1.2)
			var b := Basis(Vector3.UP, rng.randf() * TAU)
			if k == "kelapa":
				var luar := Vector3(q.x - pusat.x, 0, q.z - pusat.z).normalized()
				b = Basis(luar.cross(Vector3.UP).normalized(), -rng.randf_range(0.08, 0.22)) * b
			var daftar: Array = per[k]
			(daftar[n % daftar.size()] as Array).append(Transform3D(b.scaled(Vector3(s, s, s)), q + Vector3.DOWN * 0.15))
			if k == "kelapa" or k == "rindang":
				_tabrak_tabung(q, 0.35 if k == "kelapa" else 0.55, 3.0)
			else:
				_halangi_tanaman(k, meshes[k][0][n % daftar.size()], daftar[n % daftar.size()].back())
			n += 1
		jumlah[k] = n
	for k in meshes:
		var pohon: bool = k == "kelapa" or k == "rindang"
		for v in per[k].size():
			var isi: Array = per[k][v]
			if isi.is_empty():
				continue
			var utuh: GeometryInstance3D = null
			if pohon:
				utuh = Vegetasi.pasang_kelompok(self, meshes[k][1][v], isi, pusat, true)
				utuh.visibility_range_begin = JARAK_UTUH
				utuh.visibility_range_begin_margin = Vegetasi.SELA_RINCI
				utuh.visibility_range_end = 1400.0
			var petak := {}
			for t: Transform3D in isi:
				var kunci := Vector2i(roundi((t.origin.x - pusat.x) / PETAK_TANAM), roundi((t.origin.z - pusat.z) / PETAK_TANAM))
				if not petak.has(kunci):
					petak[kunci] = []
				petak[kunci].append(t)
			for kunci: Vector2i in petak:
				var tengah := pusat + Vector3(kunci.x * PETAK_TANAM, 0.0, kunci.y * PETAK_TANAM)
				Vegetasi.pasang_petak(self, [meshes[k][0][v], meshes[k][1][v]], petak[kunci], tengah, JARAK_RINCI, 1400.0 if pohon else 190.0, pohon, utuh)

func batasi(pos: Vector3) -> Vector3:
	var ke := Vector3(pos.x - dermaga_awal.x, 0, pos.z - dermaga_awal.z)
	var sepanjang := ke.dot(arah_dermaga)
	var lintang := ke.dot(samping_dermaga)
	var panjang := dermaga_awal.distance_to(dermaga_ujung)
	if sepanjang > -1.0 and sepanjang < panjang - 0.4 and absf(lintang) < LEBAR_DERMAGA / 2.0 + 0.4:
		var l := clampf(lintang, -(LEBAR_DERMAGA / 2.0 - 0.45), LEBAR_DERMAGA / 2.0 - 0.45)
		if sepanjang > 8.0:
			return Vector3(dermaga_awal.x, pos.y, dermaga_awal.z) + arah_dermaga * sepanjang + samping_dermaga * l
		return pos
	var k := kutub(pos.x, pos.z)
	var batas := 0.975
	if k.z <= batas:
		return pos
	var q := pusat + arah_sudut(k.y) * jari_pantai(k.y) * batas
	return Vector3(q.x, pos.y, q.z)

func batas_perahu(pos: Vector3) -> Vector3:
	var k := kutub(pos.x, pos.z)
	var min_r := jari_pantai(k.y) + 3.0
	if k.x < min_r:
		var q := pusat + arah_sudut(k.y) * min_r
		return Vector3(q.x, pos.y, q.z)
	return pos
