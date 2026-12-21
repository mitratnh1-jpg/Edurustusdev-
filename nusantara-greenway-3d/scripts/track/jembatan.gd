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

func _buat_dek() -> void:
	var st := Rakit.baru()
	var a0 := trek.jembatan_awal
	var a1 := trek.jembatan_akhir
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
	var maju := _maju()
	for ujung in [[a0, -1.0], [a1, 1.0]]:
		var idx: int = ujung[0]
		var arah: float = ujung[1]
		var p := trek.titik[idx]
		var k := trek.kanan(idx)
		var b := Basis(k, Vector3.UP, k.cross(Vector3.UP))
		var tinggi := p.y - TEBAL_DEK - tanah + 1.0
		Rakit.kotak(st, Transform3D(b, p + maju * arah * 2.6 + Vector3.DOWN * (TEBAL_DEK + tinggi / 2.0 - 0.6)), Vector3(TEPI_DEK * 2.0 + 1.0, tinggi + 1.2, 5.2), BETON)
		for s: float in [-1.0, 1.0]:
			var kaki := p + k * s * LEBAR_KAKI
			var t_kaki := kaki.y - 1.0 - tanah + 1.0
			Rakit.kotak(st, Transform3D(b, Vector3(kaki.x, tanah - 1.0 + t_kaki / 2.0, kaki.z) + maju * arah * 0.6), Vector3(3.6, t_kaki, 5.0), BETON_GELAP.lightened(0.15))
	var mi := Rakit.pasang(self, st, Rakit.bahan_warna(0.85, true))
	mi.name = "Dek"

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
	var papan := _titik(0.0) - _maju() * 6.0 + _kanan(0.0) * -(TrackBuilder.LEBAR / 2.0 + 2.4)
	var st := Rakit.baru()
	var k := _kanan(0.0)
	var b := Basis(k, Vector3.UP, k.cross(Vector3.UP))
	for x in [-1.3, 1.3]:
		Rakit.kotak(st, Transform3D(b, papan + b * Vector3(x, 1.3, 0)), Vector3(0.12, 2.6, 0.12), Color("6b7280"))
	Rakit.kotak(st, Transform3D(b, papan + Vector3.UP * 2.9), Vector3(3.4, 1.1, 0.1), Color("1f5f3a"))
	Rakit.pasang(self, st, Rakit.bahan_warna(0.6, true))
	for balik in [false, true]:
		var l := Label3D.new()
		l.text = "JEMBATAN NUSANTARA"
		l.font_size = 34
		l.pixel_size = 0.01
		l.modulate = Color(1, 1, 1)
		l.double_sided = false
		var bb := b if not balik else b * Basis(Vector3.UP, PI)
		l.transform = Transform3D(bb, papan + Vector3.UP * 2.9 + bb.z * 0.07)
		add_child(l)

func _buat_sungai() -> void:
	var tengah_u := 0.5
	var pusat := _titik(tengah_u)
	var k := _kanan(tengah_u)
	var maju := _maju()
	var dalam := k if k.dot(-Vector3(pusat.x, 0, pusat.z)) > 0.0 else -k
	dalam = Vector3(dalam.x, 0, dalam.z).normalized()
	var y := trek.tanah_y()
	var danau := Vector3.ZERO
	for d in range(40, 140, 5):
		for geser in [0.0, -20.0, 20.0, -40.0, 40.0]:
			var c := Vector3(pusat.x, y, pusat.z) + dalam * float(d) + maju * float(geser)
			if trek.jarak_bebas(c.x, c.z) > 30.0 and _jauh_dari_zona(c, 36.0):
				danau = c
				break
		if danau != Vector3.ZERO:
			break
	if danau == Vector3.ZERO:
		danau = Vector3(pusat.x, y, pusat.z) + dalam * 45.0
	var jalur: Array[Vector3] = []
	var lebar: Array[float] = []
	var pusat_y := Vector3(pusat.x, y, pusat.z)
	var ke_danau := danau - pusat_y
	var jauh_dalam := ke_danau.dot(dalam)
	var geser_danau := ke_danau.dot(maju)
	var u := -jauh_dalam
	while u < -14.0:
		var f := clampf((-u - 14.0) / maxf(jauh_dalam - 14.0, 1.0), 0.0, 1.0)
		jalur.append(pusat_y - dalam * u + maju * geser_danau * f * f * (3.0 - 2.0 * f))
		lebar.append(LEBAR_SUNGAI)
		u += 6.0
	u = -14.0
	while u <= PANJANG_HULU:
		var liuk := sin(u * 0.018 + 0.6) * 26.0 * clampf((u - 40.0) / 90.0, 0.0, 1.0)
		var p := Vector3(pusat.x, y, pusat.z) - dalam * u + maju * liuk
		jalur.append(p)
		var g := clampf(u / PANJANG_HULU, 0.0, 1.0)
		lebar.append(lerpf(LEBAR_SUNGAI, LEBAR_HULU, g * g * (3.0 - 2.0 * g)))
		u += 6.0
	jalur_sungai = jalur
	lebar_sungai = lebar
	var air := Rakit.baru()
	var tepian := Rakit.baru()
	for i in jalur.size() - 1:
		var a := jalur[i]
		var b := jalur[i + 1]
		var arah := (b - a).normalized()
		var samping := arah.cross(Vector3.UP).normalized()
		var arah2 := arah
		if i + 2 < jalur.size():
			arah2 = (jalur[i + 2] - b).normalized()
		var samping2 := arah2.cross(Vector3.UP).normalized()
		var lw := lebar[i] / 2.0
		var lw2 := lebar[i + 1] / 2.0
		var lt := lw * LEBAR_TEPIAN / LEBAR_SUNGAI
		var lt2 := lw2 * LEBAR_TEPIAN / LEBAR_SUNGAI
		Rakit.segi4(air, a - samping * lw + Vector3.UP * 0.32, b - samping2 * lw2 + Vector3.UP * 0.32, b + samping2 * lw2 + Vector3.UP * 0.32, a + samping * lw + Vector3.UP * 0.32, Vector3.UP, Color.WHITE)
		Rakit.segi4(tepian, a - samping * lt + Vector3.UP * 0.18, b - samping2 * lt2 + Vector3.UP * 0.18, b + samping2 * lt2 + Vector3.UP * 0.18, a + samping * lt + Vector3.UP * 0.18, Vector3.UP, Color("6e5636"))
		if i % 2 == 0:
			hindari.append(Vector3(a.x, a.z, lt + 4.0))
	_cakram(air, danau + Vector3.UP * 0.32, 26.0, Color.WHITE)
	_cakram(tepian, danau + Vector3.UP * 0.18, 33.0, Color("6e5636"))
	hindari.append(Vector3(danau.x, danau.z, 38.0))
	var m_air := Rakit.pasang(self, air, BahanAlam.sungai())
	m_air.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m_air.name = "Sungai"
	var m_tepi := Rakit.pasang(self, tepian, BahanAlam.tanah_warna())
	m_tepi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	penanda["danau"] = danau
	penanda["pusat"] = pusat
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

func _jauh_dari_zona(c: Vector3, jarak: float) -> bool:
	for z in zona_lain:
		var z3: Vector3 = z
		if Vector2(c.x - z3.x, c.z - z3.y).length() < z3.z + jarak:
			return false
	return true

func _cakram(st: SurfaceTool, pusat: Vector3, jari: float, warna: Color) -> void:
	var sisi := 28
	for s in sisi:
		var a0 := TAU * float(s) / float(sisi)
		var a1 := TAU * float(s + 1) / float(sisi)
		var g0 := 1.0 + 0.08 * sin(a0 * 3.0)
		var g1 := 1.0 + 0.08 * sin(a1 * 3.0)
		Rakit.segi3(st, pusat, pusat + Vector3(cos(a0), 0, sin(a0)) * jari * g0, pusat + Vector3(cos(a1), 0, sin(a1)) * jari * g1, Vector3.UP, warna)
