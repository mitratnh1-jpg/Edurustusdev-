class_name PulauMisteri
extends Node3D

const JARI := 95.0
const JARAK_PANTAI := 1800.0
const TINGGI_GUNUNG := 38.0
const CINCIN := 46
const SEKTOR := 128
const RUAS_BATAS := 1.25
const RUAS_KOSONG := [[10.0, 32.0, 4.0], [54.0, 74.0, 5.5], [170.0, 186.0, 7.0], [190.0, 220.0, 10.5]]
const LEBAR_DERMAGA := 3.2
const PANJANG_LAUT_DERMAGA := 26.0
const TINGGI_DEK := 1.0
const BATU := Color("8a8478")
const LUMUT := Color("5f6f45")
const SIAN := Color("5ee6e0")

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
var badan_tabrak: StaticBody3D
var jumlah := {}
var rng := RandomNumberGenerator.new()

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
	var g := TINGGI_GUNUNG * exp(-dp.length_squared() / pow(JARI * 0.3, 2.0)) * (1.0 + 0.09 * sin(sp * 5.0 + 0.4))
	return h + g * smoothstep(1.02, 0.8, d)

func tinggi(x: float, z: float) -> float:
	var h := tinggi_dasar(x, z)
	for zn in zona:
		var c: Vector2 = zn["p"]
		var f := smoothstep(float(zn["luar"]), float(zn["dalam"]), Vector2(x - c.x, z - c.y).length())
		if f > 0.0:
			h = lerpf(h, float(zn["h"]), f)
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
	var pasir := Color(0.93, 0.89, 0.76)
	var basah := Color(0.78, 0.72, 0.58, 0.55)
	var rumput := Color(0.36, 0.58, 0.24).lerp(Color(0.25, 0.45, 0.17), 0.5 + 0.5 * sin(x * 0.13 + z * 0.07))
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
			var y := tinggi(x, z)
			var e := 0.8
			var hx := tinggi(x + e, z) - tinggi(x - e, z)
			var hz := tinggi(x, z + e) - tinggi(x, z - e)
			var n := Vector3(-hx / (2.0 * e), 1.0, -hz / (2.0 * e))
			pos.append(Vector3(x, y, z))
			nor.append(n.normalized())
			war.append(_warna(x, z, y - y_laut, u, Vector2(hx, hz).length() / (2.0 * e)))
	for s in SEKTOR:
		var s2 := (s + 1) % SEKTOR
		idx.append_array([0, 1 + s2, 1 + s])
	for jj in range(1, CINCIN):
		var b0 := 1 + (jj - 1) * SEKTOR
		var b1 := 1 + jj * SEKTOR
		for s in SEKTOR:
			var s2 := (s + 1) % SEKTOR
			idx.append_array([b0 + s, b0 + s2, b1 + s2, b0 + s, b1 + s2, b1 + s])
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

func _bangun_jalan() -> void:
	var st := Rakit.baru()
	var n := jalan_setapak.size()
	for i in n - 1:
		var a := jalan_setapak[i]
		var b := jalan_setapak[i + 1]
		var maju := Vector3(b.x - a.x, 0, b.z - a.z).normalized()
		var kn := maju.cross(Vector3.UP).normalized()
		var w := 1.1
		var pa := [a - kn * w, a + kn * w]
		var pb := [b - kn * w, b + kn * w]
		var q := []
		for p: Vector3 in [pa[0], pb[0], pb[1], pa[1]]:
			q.append(Vector3(p.x, tinggi(p.x, p.z) + 0.07, p.z))
		var c := Color(0.69, 0.56, 0.38) if kutub(a.x, a.z).z < 0.82 else Color(0.84, 0.77, 0.6)
		Rakit.segi4(st, q[0], q[1], q[2], q[3], Vector3.UP, c)
	var mi := Rakit.pasang(self, st, BahanAlam.tanah_warna())
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "JalanSetapak"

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
		var warna := kayu if int(lewat) % 2 == 0 else kayu.darkened(0.1)
		Rakit.segi4(st, a0, a1, b1, b0, Vector3.UP, warna)
		for s: float in [-1.0, 1.0]:
			var t0 := Vector3(p0.x, y0, p0.z) + samping_dermaga * s * w
			var t1 := Vector3(p1.x, y1, p1.z) + samping_dermaga * s * w
			Rakit.segi4(st, t0, t1, t1 + Vector3.DOWN * 0.25, t0 + Vector3.DOWN * 0.25, samping_dermaga * s, kayu_tua)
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
	Rakit.pasang(self, st, Rakit.bahan_warna(0.85, true)).name = "DermagaPulau"
	_tabrak_cekung(faces)
	Jembatan.papan_nama(self, dermaga_awal + arah_dermaga * 2.0 + samping_dermaga * 3.4 + Vector3.UP * (tinggi(dermaga_awal.x, dermaga_awal.z) - dermaga_awal.y), samping_dermaga, "PULAU MISTERI")

func _bangun_menara() -> void:
	var st := Rakit.baru()
	var p := dermaga_awal - samping_dermaga * 6.5 + arah_dermaga * 1.0
	var dasar := tinggi(p.x, p.z) - 0.3
	var ruas := 6
	var tinggi_m := 11.0
	for i in ruas:
		var t0 := float(i) / float(ruas)
		var t1 := float(i + 1) / float(ruas)
		var r0 := lerpf(1.5, 0.95, t0)
		var r1 := lerpf(1.5, 0.95, t1)
		Rakit.tabung(st, [Vector3(p.x, dasar + t0 * tinggi_m, p.z), Vector3(p.x, dasar + t1 * tinggi_m, p.z)], [r0, r1], 12, Color("d32f2f") if i % 2 == 0 else Color("f5f5f0"))
	Rakit.tabung(st, [Vector3(p.x, dasar + tinggi_m, p.z), Vector3(p.x, dasar + tinggi_m + 0.25, p.z)], [1.35, 1.35], 12, Color("374151"))
	Rakit.tabung(st, [Vector3(p.x, dasar + tinggi_m + 2.2, p.z), Vector3(p.x, dasar + tinggi_m + 3.1, p.z)], [0.95, 0.05], 10, Color("b91c1c"))
	Rakit.pasang(self, st, Rakit.bahan_warna(0.6)).name = "MenaraSuar"
	var lampu := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.75
	cm.bottom_radius = 0.75
	cm.height = 1.9
	cm.radial_segments = 12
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
	Rakit.pasang(self, st, Rakit.bahan_warna(0.95))
	var ukir := MeshInstance3D.new()
	var qm := QuadMesh.new()
	qm.size = Vector2(1.1, 1.7)
	ukir.mesh = qm
	ukir.material_override = _bahan_sian()
	ukir.transform = Transform3D(b * Basis(Vector3.RIGHT, -0.08), p + Vector3.UP * 1.65 + hadap * 0.24)
	add_child(ukir)
	_tabrak_kotak(Transform3D(b, p + Vector3.UP * 1.3), Vector3(1.6, 2.6, 0.5))

func _bangun_air_terjun() -> void:
	var kolam: Vector3 = titik["kolam"]
	var ke := Vector3(puncak.x - kolam.x, 0, puncak.z - kolam.z).normalized()
	var atas := kolam + ke * 24.0
	var y_air := kolam.y + 0.45
	var air := Rakit.baru()
	var n := 24
	for i in n:
		var t0 := float(i) / float(n)
		var t1 := float(i + 1) / float(n)
		var a0 := Vector3(kolam.x + cos(TAU * t0) * 6.4, y_air, kolam.z + sin(TAU * t0) * 6.4)
		var a1 := Vector3(kolam.x + cos(TAU * t1) * 6.4, y_air, kolam.z + sin(TAU * t1) * 6.4)
		Rakit.segi3(air, Vector3(kolam.x, y_air, kolam.z), a1, a0, Vector3.UP, Color(0.25, 0.62, 0.6))
	var mi := Rakit.pasang(self, air, BahanAlam.laut())
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "KolamAirTerjun"
	var terjun := SurfaceTool.new()
	terjun.begin(Mesh.PRIMITIVE_TRIANGLES)
	var kn := ke.cross(Vector3.UP).normalized()
	var langkah := 12
	var jalur: Array[Vector3] = []
	for i in langkah + 1:
		var q := atas.lerp(kolam + ke * 4.5, float(i) / float(langkah))
		jalur.append(Vector3(q.x, maxf(tinggi(q.x, q.z) + 0.5, y_air + 0.05), q.z))
	for i in langkah:
		var a := jalur[i]
		var b := jalur[i + 1]
		var w := lerpf(1.3, 2.1, float(i) / float(langkah))
		var va := float(i) / float(langkah)
		var vb := float(i + 1) / float(langkah)
		for v in [[a - kn * w, Vector2(0, va)], [b - kn * w, Vector2(0, vb)], [b + kn * w, Vector2(1, vb)], [a - kn * w, Vector2(0, va)], [b + kn * w, Vector2(1, vb)], [a + kn * w, Vector2(1, va)]]:
			terjun.set_uv(v[1])
			terjun.add_vertex(v[0])
	var mt := MeshInstance3D.new()
	mt.mesh = terjun.commit()
	mt.material_override = BahanAlam.air_terjun()
	mt.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mt.name = "AirTerjunPulau"
	add_child(mt)
	var st := Rakit.baru()
	for i in 14:
		var sudut := TAU * float(i) / 14.0
		var q := kolam + Vector3(cos(sudut), 0, sin(sudut)) * rng.randf_range(6.6, 7.6)
		Rakit.gumpal(st, Vector3(q.x, tinggi(q.x, q.z) + 0.1, q.z), Vector3(rng.randf_range(0.6, 1.1), rng.randf_range(0.4, 0.8), rng.randf_range(0.6, 1.1)), BATU.lerp(LUMUT, rng.randf() * 0.6), rng)
	for i in jalur.size():
		if i % 2 == 1:
			continue
		for s: float in [-1.0, 1.0]:
			var q := jalur[i] + kn * s * rng.randf_range(2.4, 3.2)
			Rakit.gumpal(st, Vector3(q.x, tinggi(q.x, q.z) + 0.3, q.z), Vector3.ONE * rng.randf_range(0.9, 1.6), BATU.darkened(0.1).lerp(LUMUT, 0.3), rng)
	Rakit.pasang(self, st, Rakit.bahan_warna(0.95))
	var kabut := CPUParticles3D.new()
	kabut.amount = 18
	kabut.lifetime = 1.6
	kabut.position = kolam + ke * 4.8 + Vector3.UP * 0.6
	kabut.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	kabut.emission_sphere_radius = 1.4
	kabut.direction = Vector3.UP
	kabut.spread = 60.0
	kabut.gravity = Vector3(0, 0.3, 0)
	kabut.initial_velocity_min = 0.4
	kabut.initial_velocity_max = 1.1
	kabut.scale_amount_min = 0.8
	kabut.scale_amount_max = 1.6
	var qm := QuadMesh.new()
	qm.size = Vector2(1.4, 1.4)
	var bk := StandardMaterial3D.new()
	bk.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bk.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bk.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	bk.albedo_texture = Perahu.tekstur_buih()
	bk.albedo_color = Color(1, 1, 1, 0.45)
	qm.material = bk
	kabut.mesh = qm
	kabut.visibility_aabb = AABB(Vector3(-6, -2, -6), Vector3(12, 8, 12))
	add_child(kabut)
	titik["air_terjun_atas"] = jalur[0]

func _bangun_reruntuhan() -> void:
	var st := Rakit.baru()
	var p: Vector3 = titik["reruntuhan"]
	var masuk := Vector3(pusat.x - p.x, 0, pusat.z - p.z).normalized()
	var b := Basis(masuk.cross(Vector3.UP).normalized(), Vector3.UP, masuk)
	titik["arah_reruntuhan"] = masuk
	for gx in range(-4, 5):
		for gz in range(-4, 5):
			if rng.randf() < 0.22 or Vector2(gx, gz).length() > 4.6:
				continue
			var q := p + b * Vector3(gx * 2.1, 0.08, gz * 2.1)
			var w := BATU.lerp(LUMUT, rng.randf() * 0.5)
			Rakit.kotak(st, Transform3D(b * Basis(Vector3.UP, rng.randf_range(-0.06, 0.06)), q), Vector3(1.95, 0.16 + rng.randf() * 0.08, 1.95), w)
	var tinggi_tiang := [5.2, 3.1, 4.6, 1.8, 5.0, 2.4]
	for i in 6:
		var sudut := TAU * float(i) / 6.0 + 0.5
		var q := p + b * Vector3(cos(sudut) * 8.2, 0, sin(sudut) * 8.2)
		var ht: float = tinggi_tiang[i]
		Rakit.tabung(st, [q, q + Vector3.UP * ht], [0.62, 0.55], 8, BATU.lerp(LUMUT, 0.25))
		Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 0.2), Vector3(1.5, 0.4, 1.5), BATU.darkened(0.15))
		if ht > 4.0:
			Rakit.kotak(st, Transform3D(b, q + Vector3.UP * (ht + 0.2)), Vector3(1.4, 0.4, 1.4), BATU)
		_tabrak_tabung(q, 0.65, ht)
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
		Rakit.kotak(st, Transform3D(r, Vector3(q.x, tinggi(q.x, q.z) + 0.35, q.z)), Vector3(1.6, 0.7, 0.9), BATU.lerp(LUMUT, 0.4))
	Rakit.pasang(self, st, Rakit.bahan_warna(0.95)).name = "Reruntuhan"
	var sian := _bahan_sian()
	for i in 6:
		var sudut := TAU * float(i) / 6.0 + 0.5
		var q := p + b * Vector3(cos(sudut) * 8.2, 0, sin(sudut) * 8.2)
		var ke := Vector3(p.x - q.x, 0, p.z - q.z).normalized()
		var tanda := MeshInstance3D.new()
		var qm := QuadMesh.new()
		qm.size = Vector2(0.55, 0.9)
		tanda.mesh = qm
		tanda.material_override = sian
		tanda.transform = Transform3D(Basis(ke.cross(Vector3.UP).normalized(), Vector3.UP, ke), q + Vector3.UP * 1.3 + ke * 0.64)
		add_child(tanda)
	var kristal := MeshInstance3D.new()
	var pm := PrismMesh.new()
	pm.size = Vector3(0.7, 1.2, 0.7)
	kristal.mesh = pm
	kristal.material_override = sian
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
	var sm := SphereMesh.new()
	sm.radius = 0.5
	sm.height = 1.0
	sm.radial_segments = 6
	sm.rings = 3
	sm.material = sian
	kunang.mesh = sm
	kunang.visibility_aabb = AABB(Vector3(-9, -3, -9), Vector3(18, 10, 18))
	add_child(kunang)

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
	Rakit.pasang(self, st, Rakit.bahan_warna(0.95)).name = "MulutGua"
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
	gelap.transform = Transform3D(Basis(kn, Vector3.UP, keluar).scaled(Vector3(1.0, 1.0, 0.25)), mulut + Vector3.UP * 1.6 + ke * 0.3)
	add_child(gelap)
	pintu_gua = Node3D.new()
	pintu_gua.transform = Transform3D(Basis(kn, Vector3.UP, keluar), mulut + keluar * 0.25)
	add_child(pintu_gua)
	var pst := Rakit.baru()
	Rakit.kotak(pst, Transform3D(Basis(), Vector3.UP * 1.7), Vector3(4.6, 3.6, 0.5), BATU)
	Rakit.pasang(pintu_gua, pst, Rakit.bahan_warna(0.95))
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
	var bc := StandardMaterial3D.new()
	bc.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bc.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bc.cull_mode = BaseMaterial3D.CULL_DISABLED
	bc.albedo_color = Color(SIAN, 0.18)
	(cahaya_gua as MeshInstance3D).material_override = bc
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
	Rakit.pasang(self, st, Rakit.bahan_warna(0.9)).name = "Karang"
	var mb := MeshInstance3D.new()
	mb.mesh = buih.commit()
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
		meshes["kelapa"] = [veg._mesh_kelapa(9.5, 0.9), veg._mesh_kelapa(11.0, 1.5)]
		meshes["rindang"] = [veg._mesh_rindang(false), veg._mesh_rindang(true)]
		meshes["pisang"] = [veg._mesh_pisang(2.2)]
	if tepi != null:
		meshes["semak"] = [tepi._mesh_semak(0), tepi._mesh_semak(1)]
		meshes["batu"] = [tepi._mesh_batu(0), tepi._mesh_batu(1)]
	var per := {}
	for k in meshes:
		per[k] = []
		for m in meshes[k]:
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
			n += 1
		jumlah[k] = n
	for k in meshes:
		var daftar: Array = per[k]
		for v in daftar.size():
			var isi: Array = daftar[v]
			if isi.is_empty():
				continue
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = meshes[k][v]
			mm.instance_count = isi.size()
			for i in isi.size():
				var t: Transform3D = isi[i]
				mm.set_instance_transform(i, Transform3D(t.basis, t.origin - pusat))
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = mm
			mmi.position = pusat
			mmi.visibility_range_end = 1400.0 if k == "kelapa" or k == "rindang" else 220.0
			mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if k == "kelapa" or k == "rindang" else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			add_child(mmi)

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
