class_name Jembatan
extends Node3D

const TINGGI_PELENGKUNG := 22.0
const LEBAR_KAKI := 10.0
const LEBAR_PUNCAK := 6.2
const TEPI_DEK := 9.6
const TEBAL_DEK := 1.9
const LEBAR_SUNGAI := 20.0
const LEBAR_TEPIAN := 29.0
const PANJANG_HULU := 300.0
const LEBAR_HULU := 5.0
const JARI_SUMBER := 85.0
const TINGGI_SUMBER := 85.0
const MERAH := Color("d21f1f")
const BETON := Color("c4c1b8")
const BETON_GELAP := Color("8f8c85")
const LEBAR_MUARA := 34.0
const LEBAR_MULUT := 84.0
const SUDUT_LAUT := 0.5
const PANTAI := 330.0
const AIR_Y := 0.32

var trek: TrackBuilder
var hindari: Array = []
var penanda := {}
var jalur_sungai: Array[Vector3] = []

var zona_lain: Array = []
var lingkungan: EnvironmentBuilder
var lebar_sungai: Array[float] = []

func bangun(t: TrackBuilder, zona: Array = [], env: EnvironmentBuilder = null) -> void:
	trek = t
	zona_lain = zona
	lingkungan = env
	_buat_dek()
	_buat_pelengkung()
	_buat_sungai()

func _titik(u: float) -> Vector3:
	var f := lerpf(float(trek.jembatan_awal), float(trek.jembatan_akhir), u)
	var a := int(floor(f))
	return trek.titik[a].lerp(trek.titik[mini(a + 1, trek.jumlah - 1)], f - float(a))

func _kanan(u: float) -> Vector3:
	var f := lerpf(float(trek.jembatan_awal), float(trek.jembatan_akhir), u)
	var a := int(floor(f))
	return trek.kanan(a).lerp(trek.kanan(mini(a + 1, trek.jumlah - 1)), f - float(a)).normalized()

func _maju() -> Vector3:
	var m := trek.titik[trek.jembatan_akhir] - trek.titik[trek.jembatan_awal]
	return Vector3(m.x, 0, m.z).normalized()

static func arah_laut() -> Vector3:
	return Vector3(cos(SUDUT_LAUT), 0, sin(SUDUT_LAUT))

static func garis_pantai(t: float) -> float:
	return PANTAI + 18.0 * sin(t * 0.011 + 1.3) + 9.0 * sin(t * 0.027 + 0.4)

static func jarak_laut(x: float, z: float) -> float:
	var a := arah_laut()
	var t := -x * a.z + z * a.x
	return x * a.x + z * a.z - garis_pantai(t)

static func titik_pantai(t: float, y: float, geser := 0.0) -> Vector3:
	var a := arah_laut()
	var samping := Vector3(-a.z, 0, a.x)
	var p := a * (garis_pantai(t) + geser) + samping * t
	p.y = y
	return p

func _buat_dek() -> void:
	var st := Rakit.baru()
	Jembatan.dek(st, trek, trek.jembatan_awal, trek.jembatan_akhir, true)
	var mi := Rakit.pasang(self, st, Rakit.bahan_warna(0.85, true))
	mi.name = "Dek"

static func dek(st: SurfaceTool, trek: TrackBuilder, a0: int, a1: int, kaki_lengkung: bool) -> void:
	for i in range(a0, a1):
		var j := i + 1
		var pi := trek.titik[i]
		var pj := trek.titik[j]
		var ki := trek.kanan(i)
		var kj := trek.kanan(j)
		for s: float in [-1.0, 1.0]:
			var ti := pi + ki * s * TEPI_DEK
			var tj := pj + kj * s * TEPI_DEK
			Rakit.segi4(st, ti + Vector3.UP * 0.25, tj + Vector3.UP * 0.25, tj + Vector3.DOWN * 0.6, ti + Vector3.DOWN * 0.6, ki * s, BETON)
			Rakit.segi4(st, ti + Vector3.DOWN * 0.6, tj + Vector3.DOWN * 0.6, tj + Vector3.DOWN * TEBAL_DEK, ti + Vector3.DOWN * TEBAL_DEK, ki * s, Color("e2e1dc"))
			var dalam_i := pi + ki * s * (TrackBuilder.LEBAR / 2.0 + 0.45)
			var dalam_j := pj + kj * s * (TrackBuilder.LEBAR / 2.0 + 0.45)
			Rakit.segi4(st, dalam_i + Vector3.UP * 0.25, dalam_j + Vector3.UP * 0.25, tj + Vector3.UP * 0.25, ti + Vector3.UP * 0.25, Vector3.UP, Color("d8d5cd"))
		Rakit.segi4(st, pi - ki * TEPI_DEK + Vector3.DOWN * TEBAL_DEK, pj - kj * TEPI_DEK + Vector3.DOWN * TEBAL_DEK, pj + kj * TEPI_DEK + Vector3.DOWN * TEBAL_DEK, pi + ki * TEPI_DEK + Vector3.DOWN * TEBAL_DEK, Vector3.DOWN, BETON_GELAP)
		if (i - a0) % 2 == 0:
			var b := Basis(ki, Vector3.UP, ki.cross(Vector3.UP))
			Rakit.kotak(st, Transform3D(b, pi + Vector3.DOWN * (TEBAL_DEK + 0.35)), Vector3(TEPI_DEK * 2.0 - 0.6, 0.7, 0.4), Color("a7a59f"))
	var tanah := trek.tanah_y()
	var maju := trek.titik[a1] - trek.titik[a0]
	maju = Vector3(maju.x, 0, maju.z).normalized()
	for ujung in [[a0, -1.0], [a1, 1.0]]:
		var idx: int = ujung[0]
		var arah: float = ujung[1]
		var p := trek.titik[idx]
		var k := trek.kanan(idx)
		var b := Basis(k, Vector3.UP, k.cross(Vector3.UP))
		var tinggi := p.y - TEBAL_DEK - tanah + 1.0
		Rakit.kotak(st, Transform3D(b, p + maju * arah * 2.6 + Vector3.DOWN * (TEBAL_DEK + tinggi / 2.0 - 0.6)), Vector3(TEPI_DEK * 2.0 + 1.0, tinggi + 1.2, 5.2), BETON)
		if not kaki_lengkung:
			continue
		for s: float in [-1.0, 1.0]:
			var kaki := p + k * s * LEBAR_KAKI
			var t_kaki := kaki.y - 1.0 - tanah + 1.0
			Rakit.kotak(st, Transform3D(b, Vector3(kaki.x, tanah - 1.0 + t_kaki / 2.0, kaki.z) + maju * arah * 0.6), Vector3(3.6, t_kaki, 5.0), BETON_GELAP.lightened(0.15))

func _pelengkung(u: float, s: float) -> Vector3:
	var lengkung := pow(sin(PI * u), 0.75)
	var dasar := lerpf(trek.titik[trek.jembatan_awal].y, trek.titik[trek.jembatan_akhir].y, u)
	var lat := lerpf(LEBAR_KAKI, LEBAR_PUNCAK, sin(PI * u))
	var p := _titik(u) + _kanan(u) * s * lat
	p.y = dasar - 1.0 + TINGGI_PELENGKUNG * lengkung
	return p

func _buat_pelengkung() -> void:
	var baja := Rakit.baru()
	var kabel := Rakit.baru()
	var langkah := 30
	for s: float in [-1.0, 1.0]:
		var jalur := []
		var jari := []
		for n in langkah + 1:
			var u := float(n) / float(langkah)
			jalur.append(_pelengkung(u, s))
			jari.append(lerpf(0.95, 0.7, sin(PI * u)))
		Rakit.tabung(baja, jalur, jari, 8, MERAH)
	for u in [0.27, 0.39, 0.5, 0.61, 0.73]:
		Rakit.tabung(baja, [_pelengkung(u, -1.0), _pelengkung(u, 1.0)], [0.38, 0.38], 6, MERAH)
	for pasang in [[0.27, 0.39], [0.61, 0.73], [0.39, 0.5], [0.5, 0.61]]:
		var u0: float = pasang[0]
		var u1: float = pasang[1]
		Rakit.tabung(baja, [_pelengkung(u0, -1.0), _pelengkung(u1, 1.0)], [0.3, 0.3], 6, MERAH)
		Rakit.tabung(baja, [_pelengkung(u0, 1.0), _pelengkung(u1, -1.0)], [0.3, 0.3], 6, MERAH)
	var jumlah_kabel := 0
	for n in range(2, trek.jembatan_akhir - trek.jembatan_awal - 1):
		var u := float(n) / float(trek.jembatan_akhir - trek.jembatan_awal)
		for s: float in [-1.0, 1.0]:
			var atas := _pelengkung(u, s) + Vector3.DOWN * 0.6
			var bawah := _titik(u) + _kanan(u) * s * (TEPI_DEK - 0.4) + Vector3.UP * 0.25
			if atas.y - bawah.y < 1.5:
				continue
			Rakit.tabung(kabel, [bawah, atas], [0.06, 0.06], 4, Color("f4f4f2"))
			jumlah_kabel += 1
	var mb := Rakit.bahan_warna(0.36)
	mb.metallic = 0.2
	var m_baja := Rakit.pasang(self, baja, mb)
	m_baja.name = "Pelengkung"
	Rakit.pasang(self, kabel, Rakit.bahan_warna(0.5))
	penanda["kabel"] = jumlah_kabel
	penanda["puncak"] = _pelengkung(0.5, 0.0)
	Jembatan.papan_nama(self, _titik(0.0) - _maju() * 6.0 + _kanan(0.0) * -(TrackBuilder.LEBAR / 2.0 + 2.4), _kanan(0.0), "JEMBATAN NUSANTARA")

static func papan_nama(induk: Node3D, papan: Vector3, k: Vector3, teks: String) -> void:
	var st := Rakit.baru()
	var b := Basis(k, Vector3.UP, k.cross(Vector3.UP))
	for x in [-1.5, 1.5]:
		Rakit.kotak(st, Transform3D(b, papan + b * Vector3(x, 1.3, 0)), Vector3(0.12, 2.6, 0.12), Color("6b7280"))
	Rakit.kotak(st, Transform3D(b, papan + Vector3.UP * 2.9), Vector3(3.8, 1.1, 0.1), Color("1f5f3a"))
	Rakit.pasang(induk, st, Rakit.bahan_warna(0.6, true))
	for balik in [false, true]:
		var l := Label3D.new()
		l.text = teks
		l.font_size = 34
		l.pixel_size = 0.01
		l.modulate = Color(1, 1, 1)
		l.double_sided = false
		var bb := b if not balik else b * Basis(Vector3.UP, PI)
		l.transform = Transform3D(bb, papan + Vector3.UP * 2.9 + bb.z * 0.07)
		induk.add_child(l)

func _hilir(pusat: Vector3, dalam: Vector3, y: float) -> Array[Vector3]:
	var p1 := Vector3(pusat.x, y, pusat.z)
	var c2 := (trek.kabel_awal + trek.kabel_akhir) / 2
	var p2 := trek.titik[c2]
	p2.y = y
	var k2 := trek.kanan(c2)
	k2 = Vector3(k2.x, 0, k2.z).normalized()
	var keluar := k2 if k2.dot(Vector3(p2.x, 0, p2.z)) > 0.0 else -k2
	var a := p1 + dalam * 45.0
	var b := p2 - keluar * 45.0
	var tengah := (a + b) / 2.0
	tengah -= Vector3(tengah.x, 0, tengah.z).normalized() * 12.0
	var kontrol: Array[Vector3] = [p1 - dalam * 20.0, p1 + dalam * 14.0, a, tengah, b, p2, p2 + keluar * 50.0]
	var arah := keluar
	var q := p2 + keluar * 50.0
	var laut := Jembatan.arah_laut()
	while Jembatan.jarak_laut(q.x, q.z) < 30.0:
		arah = arah.lerp(laut, 0.35).normalized()
		q += arah * 40.0
		kontrol.append(q)
	kontrol.append(q + arah * 30.0)
	var hasil: Array[Vector3] = []
	for i in range(1, kontrol.size() - 2):
		var k0 := kontrol[i - 1]
		var k1 := kontrol[i]
		var k3 := kontrol[i + 1]
		var k4 := kontrol[i + 2]
		var n := maxi(2, int(ceil(k1.distance_to(k3) / 6.0)))
		for m in n:
			var t := float(m) / float(n)
			var t2 := t * t
			var t3 := t2 * t
			hasil.append(0.5 * ((2.0 * k1) + (-k0 + k3) * t + (2.0 * k0 - 5.0 * k1 + 4.0 * k3 - k4) * t2 + (-k0 + 3.0 * k1 - 3.0 * k3 + k4) * t3))
	penanda["pusat_kabel"] = p2
	return hasil

func _buat_sungai() -> void:
	var tengah_u := 0.5
	var pusat := _titik(tengah_u)
	var k := _kanan(tengah_u)
	var maju := _maju()
	var dalam := k if k.dot(-Vector3(pusat.x, 0, pusat.z)) > 0.0 else -k
	dalam = Vector3(dalam.x, 0, dalam.z).normalized()
	var y := trek.tanah_y()
	var hilir := _hilir(pusat, dalam, y)
	var pusat2: Vector3 = penanda["pusat_kabel"]
	var jalur: Array[Vector3] = []
	var lebar: Array[float] = []
	var warna: Array[float] = []
	var s_kabel := 0.0
	var s := 0.0
	var terdekat := INF
	for i in hilir.size():
		if i > 0:
			s += hilir[i].distance_to(hilir[i - 1])
		var d := hilir[i].distance_to(pusat2)
		if d < terdekat:
			terdekat = d
			s_kabel = s
	s = 0.0
	var lebar_hilir: Array[float] = []
	for i in hilir.size():
		if i > 0:
			s += hilir[i].distance_to(hilir[i - 1])
		var q := hilir[i]
		var w := lerpf(LEBAR_SUNGAI, LEBAR_MUARA, smoothstep(0.0, 1.0, s / maxf(s_kabel, 1.0)))
		if s > s_kabel:
			w = lerpf(LEBAR_MUARA, LEBAR_MULUT, smoothstep(-170.0, 10.0, Jembatan.jarak_laut(q.x, q.z)))
		lebar_hilir.append(w)
	for i in range(hilir.size() - 1, -1, -1):
		jalur.append(hilir[i])
		lebar.append(lebar_hilir[i])
		warna.append(1.0 - smoothstep(-40.0, 30.0, Jembatan.jarak_laut(hilir[i].x, hilir[i].z)))
	var u := -8.0
	while u <= PANJANG_HULU:
		var liuk := sin(u * 0.018 + 0.6) * 26.0 * clampf((u - 40.0) / 90.0, 0.0, 1.0)
		var p := Vector3(pusat.x, y, pusat.z) - dalam * u + maju * liuk
		jalur.append(p)
		var g := clampf(u / PANJANG_HULU, 0.0, 1.0)
		lebar.append(lerpf(LEBAR_SUNGAI, LEBAR_HULU, g * g * (3.0 - 2.0 * g)))
		warna.append(1.0)
		u += 6.0
	jalur_sungai = jalur
	lebar_sungai = lebar
	var air := Rakit.baru()
	var tepian := Rakit.baru()
	var naik := Vector3.UP * AIR_Y
	for i in jalur.size() - 1:
		var a := jalur[i]
		var b := jalur[i + 1]
		var arah := (b - a).normalized()
		var samping := arah.cross(Vector3.UP).normalized()
		if i > 0:
			samping = (jalur[i + 1] - jalur[i - 1]).normalized().cross(Vector3.UP).normalized()
		var samping2 := arah.cross(Vector3.UP).normalized()
		if i + 2 < jalur.size():
			samping2 = (jalur[i + 2] - a).normalized().cross(Vector3.UP).normalized()
		var lw := lebar[i] / 2.0
		var lw2 := lebar[i + 1] / 2.0
		var lt := lw + 4.5
		var lt2 := lw2 + 4.5
		var wa := Color(warna[i], 1, 1)
		var wb := Color(warna[i + 1], 1, 1)
		var p0 := a - samping * lw + naik
		var p1 := b - samping2 * lw2 + naik
		var p2 := b + samping2 * lw2 + naik
		var p3 := a + samping * lw + naik
		var n3 := [Vector3.UP, Vector3.UP, Vector3.UP]
		Rakit.segi3_halus(air, [[p0, wa], [p1, wb], [p2, wb]], n3, [Vector2(0, 0), Vector2(0, 1), Vector2(1, 1)])
		Rakit.segi3_halus(air, [[p0, wa], [p2, wb], [p3, wa]], n3, [Vector2(0, 0), Vector2(1, 1), Vector2(1, 0)])
		if Jembatan.jarak_laut(a.x, a.z) < -8.0:
			Rakit.segi4(tepian, a - samping * lt + Vector3.UP * 0.18, b - samping2 * lt2 + Vector3.UP * 0.18, b + samping2 * lt2 + Vector3.UP * 0.18, a + samping * lt + Vector3.UP * 0.18, Vector3.UP, Color("6e5636"))
		if i % 2 == 0:
			hindari.append(Vector3(a.x, a.z, lt + 4.0))
	var m_air := Rakit.pasang(self, air, BahanAlam.sungai())
	m_air.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m_air.name = "Sungai"
	var m_tepi := Rakit.pasang(self, tepian, BahanAlam.tanah_warna())
	m_tepi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	penanda["muara"] = hilir[hilir.size() - 1]
	penanda["pusat"] = pusat
	_buat_laut()
	_buat_hulu()

func _buat_hulu() -> void:
	var n := jalur_sungai.size()
	var ujung := jalur_sungai[n - 1]
	var arah := ujung - jalur_sungai[n - 2]
	arah = Vector3(arah.x, 0, arah.z).normalized()
	var pusat := Vector3(ujung.x, trek.tanah_y(), ujung.z) + arah * JARI_SUMBER
	var lembah := atan2(-arah.z, -arah.x)
	var keluar := Vector3(cos(lembah), 0, sin(lembah))
	penanda["gunung_sumber"] = pusat
	hindari.append(Vector3(pusat.x, pusat.z, JARI_SUMBER * 0.85))
	if lingkungan != null:
		var st := Rakit.baru()
		lingkungan._gunung(st, pusat, JARI_SUMBER, TINGGI_SUMBER, false, 4.4, 2.0, lembah)
		var mg := Rakit.pasang(self, st, BahanAlam.tanah_warna())
		mg.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mg.name = "GunungSumber"
	var anak := Rakit.baru()
	var cincin := 12
	var titik_alur: Array[Vector3] = []
	for j in range(cincin, 5, -1):
		var t := float(j) / float(cincin)
		titik_alur.append(pusat + keluar * JARI_SUMBER * t + Vector3.UP * (EnvironmentBuilder.tinggi_dasar_lembah(TINGGI_SUMBER, t) + 0.45))
	var samping := keluar.cross(Vector3.UP).normalized()
	for i in titik_alur.size() - 1:
		var a := titik_alur[i]
		var b := titik_alur[i + 1]
		var wa := lerpf(LEBAR_HULU, 3.0, float(i) / float(titik_alur.size() - 1)) / 2.0
		var wb := lerpf(LEBAR_HULU, 3.0, float(i + 1) / float(titik_alur.size() - 1)) / 2.0
		Rakit.segi4(anak, a - samping * wa, b - samping * wb, b + samping * wb, a + samping * wa, Vector3.UP, Color.WHITE)
	var m_anak := Rakit.pasang(self, anak, BahanAlam.sungai())
	m_anak.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var terjun := SurfaceTool.new()
	terjun.begin(Mesh.PRIMITIVE_TRIANGLES)
	var tingkat := [6, 5, 4, 3]
	var jalur_terjun: Array[Vector3] = []
	for j in tingkat:
		var t := float(j) / float(cincin)
		jalur_terjun.append(pusat + keluar * JARI_SUMBER * t + Vector3.UP * (EnvironmentBuilder.tinggi_dasar_lembah(TINGGI_SUMBER, t) + 0.7))
	for i in jalur_terjun.size() - 1:
		var a := jalur_terjun[i]
		var b := jalur_terjun[i + 1]
		var va := float(i) / float(jalur_terjun.size() - 1)
		var vb := float(i + 1) / float(jalur_terjun.size() - 1)
		var w := 1.6
		var susun := [[a - samping * w, Vector2(0, va)], [b - samping * w, Vector2(0, vb)], [b + samping * w, Vector2(1, vb)], [a - samping * w, Vector2(0, va)], [b + samping * w, Vector2(1, vb)], [a + samping * w, Vector2(1, va)]]
		for v in susun:
			terjun.set_uv(v[1])
			terjun.add_vertex(v[0])
	var m_terjun := MeshInstance3D.new()
	m_terjun.mesh = terjun.commit()
	m_terjun.material_override = BahanAlam.air_terjun()
	m_terjun.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m_terjun.name = "AirTerjunHulu"
	add_child(m_terjun)
	penanda["mata_air"] = jalur_terjun[jalur_terjun.size() - 1]

func _buat_laut() -> void:
	var y := trek.tanah_y()
	var laut := Rakit.baru()
	var pasir := Rakit.baru()
	var baris := [[-2.0, Color("2f8582")], [70.0, Color("1b5f6c")], [400.0, Color("143f58")], [2600.0, Color("143f58")]]
	var pita_pasir := [[-30.0, Color("c2b48e")], [-12.0, Color("cfc29d")], [-3.0, Color("ab9c7a")], [3.0, Color("948566")]]
	var ombak := SurfaceTool.new()
	ombak.begin(Mesh.PRIMITIVE_TRIANGLES)
	var langkah := 16.0
	var t := -1500.0
	while t < 1500.0:
		var t2 := t + langkah
		for r in baris.size() - 1:
			var a0: Array = baris[r]
			var a1: Array = baris[r + 1]
			if r == 2 and int(t / langkah) % 4 != 0:
				continue
			var tt := t2 if r < 2 else minf(t + langkah * 4.0, 1500.0)
			var p00 := Jembatan.titik_pantai(t, y + 0.28, a0[0])
			var p01 := Jembatan.titik_pantai(tt, y + 0.28, a0[0])
			var p10 := Jembatan.titik_pantai(t, y + 0.28, a1[0])
			var p11 := Jembatan.titik_pantai(tt, y + 0.28, a1[0])
			var n3 := [Vector3.UP, Vector3.UP, Vector3.UP]
			Rakit.segi3_halus(laut, [[p00, a0[1]], [p01, a0[1]], [p11, a1[1]]], n3)
			Rakit.segi3_halus(laut, [[p00, a0[1]], [p11, a1[1]], [p10, a1[1]]], n3)
		for r in pita_pasir.size() - 1:
			var b0: Array = pita_pasir[r]
			var b1: Array = pita_pasir[r + 1]
			var n3 := [Vector3.UP, Vector3.UP, Vector3.UP]
			var q00 := Jembatan.titik_pantai(t, y + 0.22, b0[0])
			var q01 := Jembatan.titik_pantai(t2, y + 0.22, b0[0])
			var q10 := Jembatan.titik_pantai(t, y + 0.22, b1[0])
			var q11 := Jembatan.titik_pantai(t2, y + 0.22, b1[0])
			Rakit.segi3_halus(pasir, [[q00, b0[1]], [q01, b0[1]], [q11, b1[1]]], n3)
			Rakit.segi3_halus(pasir, [[q00, b0[1]], [q11, b1[1]], [q10, b1[1]]], n3)
		if absf(t) < 700.0 and not _dekat_sungai(Jembatan.titik_pantai(t + langkah / 2.0, y, 4.0), 14.0):
			var o00 := Jembatan.titik_pantai(t, y + 0.33, -1.0)
			var o01 := Jembatan.titik_pantai(t2, y + 0.33, -1.0)
			var o10 := Jembatan.titik_pantai(t, y + 0.33, 16.0)
			var o11 := Jembatan.titik_pantai(t2, y + 0.33, 16.0)
			for v in [[o00, Vector2(0, 0)], [o01, Vector2(1, 0)], [o11, Vector2(1, 1)], [o00, Vector2(0, 0)], [o11, Vector2(1, 1)], [o10, Vector2(0, 1)]]:
				ombak.set_uv(v[1])
				ombak.add_vertex(v[0])
		t = t2
	var m_laut := Rakit.pasang(self, laut, BahanAlam.laut())
	m_laut.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m_laut.name = "Laut"
	var m_pasir := Rakit.pasang(self, pasir, BahanAlam.tanah_warna())
	m_pasir.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m_pasir.name = "Pantai"
	var m_ombak := MeshInstance3D.new()
	m_ombak.mesh = ombak.commit()
	m_ombak.material_override = BahanAlam.ombak()
	m_ombak.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m_ombak.name = "Ombak"
	add_child(m_ombak)
	_buat_perahu(y + 0.28)

func _dekat_sungai(p: Vector3, tambah: float) -> bool:
	for i in jalur_sungai.size():
		var q := jalur_sungai[i]
		if Vector2(p.x - q.x, p.z - q.z).length() < lebar_sungai[i] / 2.0 + tambah:
			return true
	return false

func _buat_perahu(air_y: float) -> void:
	var st := Rakit.baru()
	var layar := Rakit.baru()
	var rng := RandomNumberGenerator.new()
	rng.seed = 1945
	var warna := [Color("2f6db5"), Color("c81e1e"), Color("e0b020"), Color("1f8a5a")]
	var letak: Array[Transform3D] = []
	var a := Jembatan.arah_laut()
	for n in 7:
		var tt := rng.randf_range(-260.0, 260.0)
		var p := Jembatan.titik_pantai(tt, air_y, rng.randf_range(18.0, 140.0))
		var dekat_muara := false
		for q in jalur_sungai:
			if Vector2(p.x - q.x, p.z - q.z).length() < 70.0:
				dekat_muara = true
				break
		if dekat_muara and n % 2 == 0:
			p += a * 60.0
		letak.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU), p))
	var n_sungai := jalur_sungai.size()
	for f in [0.08, 0.15]:
		var i := int(float(n_sungai) * f)
		var q := jalur_sungai[i]
		var arah := (jalur_sungai[i + 1] - q).normalized()
		var samping := arah.cross(Vector3.UP).normalized()
		var lw := lebar_sungai[i] * 0.28
		letak.append(Transform3D(Basis(Vector3.UP, atan2(-arah.x, -arah.z) + PI / 2.0), Vector3(q.x, air_y + 0.04, q.z) + samping * lw * (1.0 if f < 0.1 else -1.0)))
	for k in letak.size():
		_perahu(st, layar, letak[k], warna[k % warna.size()], k % 2 == 0)
	var m := Rakit.pasang(self, st, Rakit.bahan_warna(0.7, true))
	m.name = "Perahu"
	Rakit.pasang(self, layar, Rakit.bahan_warna(0.9, true))
	penanda["perahu"] = letak.size()
	penanda["perahu_0"] = letak[0].origin

func _perahu(st: SurfaceTool, layar: SurfaceTool, t: Transform3D, warna: Color, berlayar: bool) -> void:
	var lambung := Transform3D(Basis(Vector3(0, 0, 1), Vector3(1, 0, 0), Vector3(0, 1, 0)).scaled(Vector3(1.0, 0.75, 1.0)), Vector3.ZERO)
	var profil := [Vector2(0, -3.4), Vector2(0.3, -2.7), Vector2(0.5, -1.4), Vector2(0.55, 0), Vector2(0.5, 1.4), Vector2(0.3, 2.7), Vector2(0, 3.4)]
	Rakit.putar(st, t * lambung, profil, 10, Color("f2efe6"))
	for s: float in [-1.0, 1.0]:
		Rakit.balok(st, t * Vector3(-2.4, 0.22, s * 0.5), t * Vector3(2.4, 0.22, s * 0.5), 0.12, 0.08, warna, t.basis * Vector3.UP)
	for u: float in [-1.0, 1.0]:
		Rakit.tabung(st, [t * Vector3(u * 3.2, 0.1, 0), t * Vector3(u * 3.7, 0.9, 0), t * Vector3(u * 3.6, 1.3, 0)], [0.07, 0.05, 0.03], 5, warna)
	for s: float in [-1.0, 1.0]:
		Rakit.tabung(st, [t * Vector3(-2.6, 0.05, s * 2.2), t * Vector3(2.6, 0.05, s * 2.2)], [0.07, 0.07], 5, Color("c9a65a"))
		for x: float in [-1.2, 1.2]:
			Rakit.tabung(st, [t * Vector3(x, 0.35, 0), t * Vector3(x, 0.55, s * 1.2), t * Vector3(x, 0.1, s * 2.2)], [0.05, 0.05, 0.05], 4, Color("8b6a3a"))
	if berlayar:
		var tiang_atas := t * Vector3(0.4, 5.2, 0)
		Rakit.tabung(st, [t * Vector3(0.4, 0.2, 0), tiang_atas], [0.06, 0.04], 5, Color("6b4a2a"))
		var w := Color("d93a2a") if warna.r < 0.5 else Color("f4f1e6")
		Rakit.segi3(layar, tiang_atas, t * Vector3(0.4, 0.9, 0), t * Vector3(-2.6, 1.0, 0), t.basis * Vector3(0, 0, 1), w)

