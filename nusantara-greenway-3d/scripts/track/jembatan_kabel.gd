class_name JembatanKabel
extends Node3D

const TINGGI_PYLON := 40.0
const JARAK_PYLON := 16
const LEBAR_KAKI_BAWAH := 8.4
const LEBAR_KAKI_DEK := 11.8
const LEBAR_KAKI_ATAS := 8.6
const TINGGI_LENGKUNG := 4.6
const KABEL_PER_SISI := 9
const MERAH := Color("c8352b")
const BETON := Color("b4b1a9")
const BETON_GELAP := Color("8f8c85")

var trek: TrackBuilder
var penanda := {}
var a0 := 0
var a1 := 0
var pylon: Array[int] = []

func bangun(t: TrackBuilder) -> void:
	trek = t
	a0 = t.kabel_awal
	a1 = t.kabel_akhir
	pylon = [a0 + JARAK_PYLON, a1 - JARAK_PYLON]
	var st := Rakit.baru()
	Jembatan.dek(st, trek, a0, a1, false)
	_buat_pilar(st)
	var lampu := Rakit.baru()
	for i in pylon:
		_buat_pylon(st, lampu, i)
	_buat_lampu_jalan(st)
	var mi := Rakit.pasang(self, st, BahanAlam.batu(0.85, false, 0.0))
	mi.name = "JembatanKabel"
	MeshJauh.siapkan(mi)
	var m_lampu := StandardMaterial3D.new()
	m_lampu.albedo_color = Color("ff3020")
	m_lampu.emission_enabled = true
	m_lampu.emission = Color("ff2a1a")
	m_lampu.emission_energy_multiplier = 3.0
	Rakit.pasang(self, lampu, m_lampu)
	_buat_kabel()
	var maju := _maju()
	var k := trek.kanan(a0)
	Jembatan.papan_nama(self, trek.titik[a0] - maju * 6.0 - k * (TrackBuilder.LEBAR / 2.0 + 2.4), k, "JEMBATAN SAMUDRA")

func _maju() -> Vector3:
	var m := trek.titik[a1] - trek.titik[a0]
	return Vector3(m.x, 0, m.z).normalized()

func _titik(f: float) -> Vector3:
	var a := int(floor(f))
	return trek.titik[a].lerp(trek.titik[a + 1], f - float(a))

func _kanan(f: float) -> Vector3:
	var a := int(floor(f))
	return trek.kanan(a).lerp(trek.kanan(a + 1), f - float(a)).normalized()

func _datar(v: Vector3) -> Vector3:
	return Vector3(v.x, 0, v.z).normalized()

func _kaki(i: int, s: float, y: float) -> Vector3:
	var p := trek.titik[i]
	var k := _datar(trek.kanan(i))
	var dasar := trek.tanah_y() + 2.0
	var tekuk := p.y - 3.0
	var atas := p.y + TINGGI_PYLON
	var lat := 0.0
	if y < tekuk:
		lat = lerpf(LEBAR_KAKI_BAWAH, LEBAR_KAKI_DEK, clampf((y - dasar) / (tekuk - dasar), 0.0, 1.0))
	else:
		lat = lerpf(LEBAR_KAKI_DEK, LEBAR_KAKI_ATAS, clampf((y - tekuk) / (atas - tekuk), 0.0, 1.0))
	var q := p + k * s * lat
	q.y = y
	return q

func _buat_pylon(st: SurfaceTool, lampu: SurfaceTool, i: int) -> void:
	var p := trek.titik[i]
	var k := _datar(trek.kanan(i))
	var f := _datar(trek.teruskan(i))
	var b := Basis(k, Vector3.UP, k.cross(Vector3.UP))
	var tanah := trek.tanah_y()
	var dasar := tanah + 2.0
	var tekuk := p.y - 3.0
	var atas := p.y + TINGGI_PYLON
	Rakit.kotak(st, Transform3D(b, Vector3(p.x, tanah - 0.4, p.z)), Vector3(LEBAR_KAKI_BAWAH * 2.0 + 11.0, 2.2, 11.0), BETON_GELAP)
	for s: float in [-1.0, 1.0]:
		var bawah := _kaki(i, s, dasar)
		Rakit.limas(st, Transform3D(b, Vector3(bawah.x, tanah + 0.6, bawah.z)), Vector2(3.6, 4.2), Vector2(1.6, 2.0), 1.6, BETON_GELAP.lightened(0.1))
		Rakit.balok(st, bawah, _kaki(i, s, tekuk), 2.4, 3.2, BETON, k)
		Rakit.balok(st, _kaki(i, s, tekuk), _kaki(i, s, atas), 2.2, 3.0, BETON, k)
		var puncak := _kaki(i, s, atas)
		Rakit.kotak(st, Transform3D(b, puncak + Vector3.UP * 0.5), Vector3(2.8, 1.0, 3.6), BETON_GELAP.lightened(0.2))
		for m: float in [-0.8, 0.8]:
			Rakit.tabung(st, [puncak + f * m + Vector3.UP * 1.0, puncak + f * m + Vector3.UP * 4.2], [0.08, 0.04], 4, Color("6b7280"))
		Rakit.gumpal(lampu, puncak + Vector3.UP * 4.4, Vector3(0.3, 0.3, 0.3), Color.WHITE, RandomNumberGenerator.new(), 3, 5)
	for silang in [[p.y - 2.6, 1.8], [p.y + 17.0, 2.0], [atas - 1.2, 2.4]]:
		var y: float = silang[0]
		var a := _kaki(i, -1.0, y)
		var c := _kaki(i, 1.0, y)
		Rakit.balok(st, a, c, float(silang[1]), 2.6, BETON_GELAP.lightened(0.15), Vector3.UP)
	penanda["pylon_%d" % pylon.find(i)] = Vector3(p.x, atas, p.z)

func _buat_pilar(st: SurfaceTool) -> void:
	var tanah := trek.tanah_y()
	var deret := [[float(a0), float(a0) + 5.0, float(a0) + 10.0, float(pylon[0])], [float(pylon[1]), float(a1) - 10.0, float(a1) - 5.0, float(a1)]]
	var pilar := 0
	for d in deret:
		for n in d.size():
			var f: float = d[n]
			if n > 0 and n < d.size() - 1:
				var p := _titik(f)
				var k := _datar(_kanan(f))
				var b := Basis(k, Vector3.UP, k.cross(Vector3.UP))
				var atas := p.y - Jembatan.TEBAL_DEK
				var tinggi := atas - (tanah - 1.0)
				Rakit.kotak(st, Transform3D(b, Vector3(p.x, tanah - 1.0 + tinggi / 2.0, p.z)), Vector3(Jembatan.TEPI_DEK * 2.0 - 1.6, tinggi, 2.2), BETON)
				Rakit.kotak(st, Transform3D(b, Vector3(p.x, tanah + 0.4, p.z)), Vector3(Jembatan.TEPI_DEK * 2.0, 1.4, 3.4), BETON_GELAP)
				pilar += 1
			if n < d.size() - 1:
				_lengkung(st, f, float(d[n + 1]))
	for n in 2:
		_tutup_lengkung(st, float(pylon[n]), 1.0 if n == 0 else -1.0)
	penanda["pilar"] = pilar

func _tutup_lengkung(st: SurfaceTool, f: float, arah: float) -> void:
	var k := _datar(_kanan(f))
	var tepi := k * (Jembatan.TEPI_DEK - 0.3)
	var atas := _titik(f) + Vector3.DOWN * Jembatan.TEBAL_DEK
	var bawah := atas + Vector3.DOWN * (0.5 + TINGGI_LENGKUNG)
	Rakit.segi4(st, atas - tepi, atas + tepi, bawah + tepi, bawah - tepi, _datar(trek.teruskan(int(f))) * arah, BETON)

func _lengkung(st: SurfaceTool, ia: float, ib: float) -> void:
	var langkah := 10
	var sisi := Jembatan.TEPI_DEK - 0.3
	for m in langkah:
		var u0 := float(m) / float(langkah)
		var u1 := float(m + 1) / float(langkah)
		var f0 := lerpf(ia, ib, u0)
		var f1 := lerpf(ia, ib, u1)
		var p0 := _titik(f0)
		var p1 := _titik(f1)
		var k0 := _datar(_kanan(f0))
		var k1 := _datar(_kanan(f1))
		var d0 := p0.y - Jembatan.TEBAL_DEK
		var d1 := p1.y - Jembatan.TEBAL_DEK
		var l0 := d0 - 0.5 - TINGGI_LENGKUNG * (1.0 - sqrt(maxf(0.0, 1.0 - pow(2.0 * u0 - 1.0, 2.0))))
		var l1 := d1 - 0.5 - TINGGI_LENGKUNG * (1.0 - sqrt(maxf(0.0, 1.0 - pow(2.0 * u1 - 1.0, 2.0))))
		for s: float in [-1.0, 1.0]:
			var a := p0 + k0 * s * sisi
			var b := p1 + k1 * s * sisi
			Rakit.segi4(st, Vector3(a.x, d0, a.z), Vector3(b.x, d1, b.z), Vector3(b.x, l1, b.z), Vector3(a.x, l0, a.z), k0 * s, BETON)
		var kiri0 := p0 - k0 * sisi
		var kanan0 := p0 + k0 * sisi
		var kiri1 := p1 - k1 * sisi
		var kanan1 := p1 + k1 * sisi
		Rakit.segi4(st, Vector3(kiri0.x, l0, kiri0.z), Vector3(kiri1.x, l1, kiri1.z), Vector3(kanan1.x, l1, kanan1.z), Vector3(kanan0.x, l0, kanan0.z), Vector3.DOWN, BETON_GELAP.lightened(0.05))

func _buat_kabel() -> void:
	var st := Rakit.baru()
	var jumlah := 0
	for i in pylon:
		var atas := trek.titik[i].y + TINGGI_PYLON
		for s: float in [-1.0, 1.0]:
			for d: float in [-1.0, 1.0]:
				for n in KABEL_PER_SISI:
					var y := atas - 3.0 - float(n) * 1.7
					var jangkar := _kaki(i, s, y)
					var f := float(i) + d * (2.0 + float(KABEL_PER_SISI - n) * 1.5)
					var dek := _titik(f) + _kanan(f) * s * (Jembatan.TEPI_DEK - 0.4) + Vector3.UP * 0.3
					Rakit.tabung(st, [dek, jangkar], [0.07, 0.07], 4, MERAH)
					jumlah += 1
	var mb := Rakit.bahan_warna(0.45)
	mb.metallic = 0.25
	var mi := Rakit.pasang(self, st, mb)
	mi.name = "KabelMerah"
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	penanda["kabel"] = jumlah

func _buat_lampu_jalan(st: SurfaceTool) -> void:
	var n := 0
	for i in range(a0 + 3, a1 - 2, 5):
		if absi(i - pylon[0]) < 2 or absi(i - pylon[1]) < 2:
			continue
		var p := trek.titik[i]
		var k := _datar(trek.kanan(i))
		for s: float in [-1.0, 1.0]:
			var kaki := p + k * s * (Jembatan.TEPI_DEK - 0.6)
			var puncak := kaki + Vector3.UP * 8.5
			var ujung := puncak - k * s * 1.8 + Vector3.DOWN * 0.3
			Rakit.tabung(st, [kaki, puncak, ujung], [0.11, 0.08, 0.06], 5, Color("b8bcc2"))
			Rakit.kotak(st, Transform3D(Basis(k, Vector3.UP, k.cross(Vector3.UP)), ujung + Vector3.DOWN * 0.1), Vector3(0.7, 0.18, 0.35), Color("e8ecef"))
			n += 1
	penanda["lampu_jalan"] = n
