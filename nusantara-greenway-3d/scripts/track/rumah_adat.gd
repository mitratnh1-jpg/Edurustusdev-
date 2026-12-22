class_name RumahAdat
extends RefCounted

const KAYU_TUA := Color("5b3a22")
const KAYU_MUDA := Color("9a6a3c")
const MERAH := Color("7c2217")
const EMAS := Color("c4963a")
const BATU := Color("837d71")
const BATA := Color("8a4430")
const GELAP := Color("211812")
const GENTENG := 1.0
const SIRAP := 0.75
const IJUK := 0.45
const POLOS := 0.2
const PAPAN := 0.5
const SIKU := 0.99
const MINANG := 1.0
const TORAJA := 0.7
const DAYAK := 0.4

var kayu := Rakit.baru()
var atap := Rakit.baru()
var ukir := Rakit.baru()
var batu := Rakit.baru()
var rng := RandomNumberGenerator.new()

class Pelana:
	var panjang := 10.0
	var lebar := 6.0
	var puncak := 3.0
	var angkat := 0.0
	var pangkat := 2.3
	var jepit := 0.0
	var pangkat_jepit := 3.0
	var angkat_tepi := 0.9
	var julur := 0.0
	var cekung := 0.1

	func punggung(k: float) -> Vector3:
		return Vector3(k * (panjang * 0.5 + julur * absf(k)), puncak + angkat * pow(absf(k), pangkat), 0.0)

	func tepi(k: float, sisi: float) -> Vector3:
		return Vector3(k * panjang * 0.5, angkat * angkat_tepi * pow(absf(k), pangkat), sisi * lebar * 0.5 * (1.0 - jepit * pow(absf(k), pangkat_jepit)))

	func titik(k: float, sisi: float, f: float) -> Vector3:
		var p := tepi(k, sisi).lerp(punggung(k), f)
		p.y -= cekung * (puncak + angkat * (1.0 - angkat_tepi) * pow(absf(k), pangkat)) * sin(PI * f)
		return p

	func bawah(x: float, z: float) -> float:
		var k := clampf(x / (panjang * 0.5), -1.0, 1.0)
		var a := tepi(k, 1.0)
		return titik(k, 1.0, clampf(1.0 - absf(z) / a.z, 0.0, 1.0)).y

func _init() -> void:
	rng.seed = 17081945

func pasang(induk: Node3D) -> Array[MeshInstance3D]:
	var hasil: Array[MeshInstance3D] = []
	var susunan := [[kayu, BahanAlam.kayu(0.85, true), "Kayu"], [atap, BahanAlam.atap(), "Atap"], [ukir, BahanAlam.ukiran(), "Ukiran"], [batu, BahanAlam.batu(0.9, true), "Batu"]]
	for s: Array in susunan:
		var mi := Rakit.pasang(induk, s[0], s[1])
		mi.name = s[2]
		hasil.append(mi)
	hasil[2].cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return hasil

func _k(t: Transform3D, p: Vector3, ukuran: Vector3, warna: Color, putar := Basis()) -> void:
	Rakit.kotak(kayu, t * Transform3D(putar, p), ukuran, Color(warna, minf(warna.a, SIKU)))

func _b(t: Transform3D, p: Vector3, ukuran: Vector3, warna: Color) -> void:
	Rakit.kotak(batu, t * Transform3D(Basis(), p), ukuran, Color(warna, minf(warna.a, SIKU)))

func _tiang(t: Transform3D, x: float, z: float, y0: float, y1: float, jari: float, warna: Color, sisi := 7) -> void:
	Rakit.tabung(kayu, [t * Vector3(x, y0, z), t * Vector3(x, y1, z)], [jari, jari * 0.92], sisi, warna)

func _muka(st: SurfaceTool, t: Transform3D, pusat: Vector3, kanan: Vector3, atas: Vector3, lebar: float, tinggi: float, warna: Color, tegak := false) -> void:
	var r := kanan * lebar * 0.5
	var u := atas * tinggi * 0.5
	var uv := [Vector2(-lebar, -tinggi) * 0.5, Vector2(lebar, -tinggi) * 0.5, Vector2(lebar, tinggi) * 0.5, Vector2(-lebar, tinggi) * 0.5]
	if tegak:
		for i in 4:
			uv[i] = Vector2(uv[i].y, uv[i].x)
	Rakit.segi4(st, t * (pusat - r - u), t * (pusat + r - u), t * (pusat + r + u), t * (pusat - r + u), t.basis * kanan.cross(atas), warna, uv)

func _bidang(st: SurfaceTool, t: Transform3D, titik: Array, luar: Vector3, warna: Color, sumbu_u: Vector3, sumbu_v: Vector3) -> void:
	for i in range(1, titik.size() - 1):
		var a: Vector3 = titik[0]
		var b: Vector3 = titik[i]
		var c: Vector3 = titik[i + 1]
		Rakit.segi3(st, t * a, t * b, t * c, t.basis * luar, warna, [Vector2(a.dot(sumbu_u), a.dot(sumbu_v)), Vector2(b.dot(sumbu_u), b.dot(sumbu_v)), Vector2(c.dot(sumbu_u), c.dot(sumbu_v))])

func _lembar(t: Transform3D, kisi: Array, warna: Color, luar: Vector3) -> void:
	var n := kisi.size()
	var m: int = (kisi[0] as PackedVector3Array).size()
	var titik := PackedVector3Array()
	var normal := PackedVector3Array()
	var serat := PackedVector2Array()
	var datar := 0.0
	for i in n:
		var baris: PackedVector3Array = kisi[i]
		if i > 0:
			datar += baris[0].distance_to((kisi[i - 1] as PackedVector3Array)[0])
		var naik := 0.0
		for j in m:
			if j > 0:
				naik += baris[j].distance_to(baris[j - 1])
			var du := (kisi[mini(i + 1, n - 1)] as PackedVector3Array)[j] - (kisi[maxi(i - 1, 0)] as PackedVector3Array)[j]
			var dv := baris[mini(j + 1, m - 1)] - baris[maxi(j - 1, 0)]
			var nn := du.cross(dv)
			titik.append(t * baris[j])
			normal.append(nn.normalized() if nn.length_squared() > 1e-9 else normal[normal.size() - 1] if not normal.is_empty() else luar)
			serat.append(Vector2(naik, datar))
	var tanda := 1.0 if normal[(n / 2) * m + m / 2].dot(luar) > 0.0 else -1.0
	for i in normal.size():
		normal[i] = (t.basis * normal[i]).normalized() * tanda
	atap.set_color(warna)
	for i in n - 1:
		for j in m - 1:
			var a := i * m + j
			var urut := [a, a + 1, a + m + 1, a, a + m + 1, a + m] if tanda > 0.0 else [a, a + m + 1, a + 1, a, a + m, a + m + 1]
			for v: int in urut:
				atap.set_normal(normal[v])
				atap.set_uv(serat[v])
				atap.add_vertex(titik[v])

func _tepi(t: Transform3D, titik: PackedVector3Array, luar: Vector3, tebal: float, warna: Color, jumbai := 0.0) -> void:
	var tempuh := 0.0
	var gelap := Color(warna.darkened(0.12), warna.a)
	for i in titik.size() - 1:
		var a := titik[i]
		var b := titik[i + 1]
		var d := a.distance_to(b)
		var arah := luar if luar != Vector3.ZERO else (b - a).cross(Vector3.UP)
		var turun := Vector3.DOWN * tebal
		Rakit.segi4(atap, t * a, t * b, t * (b + turun), t * (a + turun), t.basis * arah, gelap, [Vector2(0, tempuh), Vector2(0, tempuh + d), Vector2(-tebal, tempuh + d), Vector2(-tebal, tempuh)])
		if jumbai > 0.0:
			var ruas := maxi(1, roundi(d / 0.34))
			for k in ruas:
				var p := a.lerp(b, float(k) / float(ruas)) + turun * 0.9
				var q := a.lerp(b, float(k + 1) / float(ruas)) + turun * 0.9
				var ujung := (p + q) * 0.5 + Vector3.DOWN * jumbai * rng.randf_range(0.55, 1.1) + (q - p) * rng.randf_range(-0.3, 0.3)
				var y0 := tempuh + d * float(k) / float(ruas)
				Rakit.segi3(atap, t * p, t * q, t * ujung, t.basis * arah, gelap, [Vector2(-tebal, y0), Vector2(-tebal, y0 + d / float(ruas)), Vector2(-tebal - jumbai, y0 + d / float(ruas) * 0.5)])
		tempuh += d

func _pelana(t: Transform3D, p: Pelana, warna: Color, ruas: int, baris: int, tebal: float, jumbai := 0.0, bubungan := 0.14) -> void:
	var punggung := []
	for sisi: float in [-1.0, 1.0]:
		var kisi := []
		var bawah := PackedVector3Array()
		for i in ruas + 1:
			var k := lerpf(-1.0, 1.0, float(i) / float(ruas))
			var kolom := PackedVector3Array()
			for j in baris + 1:
				kolom.append(p.titik(k, sisi, float(j) / float(baris)))
			kisi.append(kolom)
			bawah.append(kolom[0])
			if sisi > 0.0:
				punggung.append(t * (p.punggung(k) + Vector3.UP * bubungan * 0.3))
		_lembar(t, kisi, warna, Vector3(0, 1, sisi))
		_tepi(t, bawah, Vector3(0, 0, sisi), tebal, warna, jumbai)
		for ujung in [0, ruas]:
			_tepi(t, kisi[ujung], Vector3(1.0 if ujung > 0 else -1.0, 0, 0), tebal, warna)
	var jari := []
	for i in punggung.size():
		jari.append(bubungan)
	Rakit.tabung(atap, punggung, jari, 6, Color(warna.darkened(0.18), POLOS))

func _tutup_pelana(t: Transform3D, p: Pelana, k: float, warna: Color, turun := 0.1, baris := 4) -> void:
	var tepi := [Vector3(p.tepi(k, 1.0).x, p.tepi(k, 1.0).y - turun, 0.0)]
	for j in baris + 1:
		tepi.append(p.titik(k, 1.0, float(j) / float(baris)) + Vector3.DOWN * turun)
	for j in range(baris - 1, -1, -1):
		tepi.append(p.titik(k, -1.0, float(j) / float(baris)) + Vector3.DOWN * turun)
	_bidang(ukir, t, tepi, Vector3(signf(k), 0, 0), warna, Vector3.BACK, Vector3.UP)

func _perisai(t: Transform3D, tingkat: Array, warna: Color, tebal: float, jumbai := 0.0, nok := 0.1, warna_nok := Color(-1, 0, 0)) -> void:
	var naik := 0.0
	var rona := warna_nok if warna_nok.r >= 0.0 else warna.darkened(0.12)
	rona.a = POLOS
	for k in tingkat.size() - 1:
		var b: Vector3 = tingkat[k]
		var a: Vector3 = tingkat[k + 1]
		var lereng := 0.0
		for s in 4:
			var datar := s % 2 == 0
			var tanda := 1.0 if s < 2 else -1.0
			var l0 := b.x if datar else b.y
			var l1 := a.x if datar else a.y
			var j0 := (b.y if datar else b.x) * tanda
			var j1 := (a.y if datar else a.x) * tanda
			var p := []
			for q: Array in [[-l0, j0, b.z], [l0, j0, b.z], [l1, j1, a.z], [-l1, j1, a.z]]:
				p.append(t * (Vector3(q[0], q[2], q[1]) if datar else Vector3(q[1], q[2], q[0])))
			var panjang := Vector2(j0 - j1, b.z - a.z).length()
			lereng = maxf(lereng, panjang)
			var arah := t.basis * (Vector3(0, 1, tanda) if datar else Vector3(tanda, 1, 0))
			var w := Color(warna.darkened(0.05 if not datar else 0.0), warna.a)
			Rakit.segi4(atap, p[0], p[1], p[2], p[3], arah, w, [Vector2(naik, -l0), Vector2(naik, l0), Vector2(naik + panjang, l1), Vector2(naik + panjang, -l1)])
		naik += lereng
		if nok > 0.0:
			for x: float in [-1.0, 1.0]:
				for z: float in [-1.0, 1.0]:
					Rakit.tabung(atap, [t * Vector3(b.x * x, b.z, b.y * z), t * Vector3(a.x * x, a.z, a.y * z)], [nok, nok], 5, rona)
	var dasar: Vector3 = tingkat[0]
	var sudut := [Vector3(-dasar.x, dasar.z, dasar.y), Vector3(dasar.x, dasar.z, dasar.y), Vector3(dasar.x, dasar.z, -dasar.y), Vector3(-dasar.x, dasar.z, -dasar.y)]
	for s in 4:
		_tepi(t, PackedVector3Array([sudut[s], sudut[(s + 1) % 4]]), [Vector3(0, 0, 1), Vector3(1, 0, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0)][s], tebal, warna, jumbai)
	var atas: Vector3 = tingkat[tingkat.size() - 1]
	if atas.x > 0.05 and nok > 0.0:
		Rakit.tabung(atap, [t * Vector3(-atas.x - nok, atas.z + nok * 0.4, 0), t * Vector3(atas.x + nok, atas.z + nok * 0.4, 0)], [nok * 1.35, nok * 1.35], 6, rona)

func _kerucut(t: Transform3D, profil: Array, sisi: int, warna: Color, acak: float, jumbai: float) -> void:
	var kisi := []
	var bawah := PackedVector3Array()
	var f1 := rng.randf() * TAU
	var f2 := rng.randf() * TAU
	for i in sisi + 1:
		var u := TAU * float(i % sisi) / float(sisi)
		var arah := Vector3(cos(u), 0, sin(u))
		var kolom := PackedVector3Array()
		for j in profil.size():
			var q: Vector2 = profil[j]
			var gelombang := 1.0 + acak * (sin(3.0 * u + f1 + float(j) * 0.5) * 0.6 + sin(7.0 * u + f2 - float(j)) * 0.4)
			kolom.append(arah * q.x * gelombang + Vector3.UP * (q.y + acak * 0.9 * sin(5.0 * u + f2) * (1.0 if j < 2 else 0.0)))
		kisi.append(kolom)
		bawah.append(kolom[0])
	var tengah := TAU * float(sisi / 2) / float(sisi)
	_lembar(t, kisi, warna, Vector3(cos(tengah), 0.2, sin(tengah)))
	if jumbai > 0.0:
		for i in sisi:
			var a := bawah[i]
			var b := bawah[i + 1]
			_tepi(t, PackedVector3Array([a, b]), a + b, 0.12, warna, jumbai)

func _jendela(t: Transform3D, x: float, y: float, z: float, lebar: float, tinggi: float, bingkai: Color, daun := Color(-1, 0, 0)) -> void:
	_k(t, Vector3(x, y, z), Vector3(lebar + 0.24, tinggi + 0.24, 0.08), bingkai)
	_k(t, Vector3(x, y, z + 0.03), Vector3(lebar, tinggi, 0.06), GELAP)
	if daun.r >= 0.0:
		for s: float in [-1.0, 1.0]:
			_k(t, Vector3(x + s * (lebar * 0.5 + lebar * 0.2), y, z + lebar * 0.17), Vector3(lebar * 0.48, tinggi, 0.04), daun, Basis(Vector3.UP, -s * 0.72))
	else:
		_k(t, Vector3(x, y, z + 0.07), Vector3(0.05, tinggi, 0.04), bingkai)
		_k(t, Vector3(x, y, z + 0.07), Vector3(lebar, 0.05, 0.04), bingkai)

func _tangga(t: Transform3D, z0: float, y0: float, anak: int, lebar: float, maju: float, warna: Color) -> void:
	for i in anak:
		var f := float(i) / float(anak)
		_k(t, Vector3(0, y0 * (1.0 - f) - 0.06, z0 + maju * (f + 0.5 / float(anak))), Vector3(lebar, 0.1, maju / float(anak) * 1.12), warna)
	for s: float in [-1.0, 1.0]:
		Rakit.balok(kayu, t * Vector3(s * (lebar * 0.5 + 0.06), y0 - 0.12, z0), t * Vector3(s * (lebar * 0.5 + 0.06), 0.02, z0 + maju), 0.1, 0.26, warna.darkened(0.2), t.basis.x)

func _pagar(t: Transform3D, a: Vector3, b: Vector3, tinggi: float, jarak: float, warna: Color) -> void:
	var arah := (b - a).normalized()
	var samping := t.basis * arah.cross(Vector3.UP)
	for y: float in [tinggi, tinggi * 0.16]:
		Rakit.balok(kayu, t * (a + Vector3.UP * y), t * (b + Vector3.UP * y), 0.09, 0.09, warna, samping)
	var ruas := maxi(1, roundi(a.distance_to(b) / jarak))
	for i in ruas + 1:
		var p := a.lerp(b, float(i) / float(ruas))
		Rakit.balok(kayu, t * p, t * (p + Vector3.UP * tinggi), 0.06, 0.06, warna.darkened(0.1), samping)

func gadang(t: Transform3D) -> void:
	var lantai := 1.95
	var dinding := 4.5
	var ijuk := Color(Color("37302a"), IJUK)
	for i in 7:
		var x := lerpf(-5.0, 5.0, float(i) / 6.0)
		for z: float in [-2.2, 0.0, 2.2]:
			_tiang(t, x, z, 0.0, lantai, 0.16, Color("4a3020"))
			if z > 0.0:
				_b(t, Vector3(x, 0.08, z), Vector3(0.56, 0.2, 0.56), BATU)
	_k(t, Vector3(0, lantai + 0.1, 0), Vector3(11.2, 0.24, 5.6), KAYU_TUA)
	var utama := Pelana.new()
	utama.panjang = 15.4
	utama.lebar = 8.0
	utama.puncak = 2.5
	utama.angkat = 3.6
	utama.pangkat = 2.6
	utama.jepit = 0.86
	utama.pangkat_jepit = 4.5
	utama.angkat_tepi = 0.86
	utama.cekung = 0.14
	var t_atap := t * Transform3D(Basis(), Vector3(0, dinding - 0.1, 0))
	_pelana(t_atap, utama, ijuk, 26, 4, 0.2, 0.0, 0.13)
	for s: float in [-1.0, 1.0]:
		var dasar := lantai + 0.2
		var kolom := 10
		for i in kolom:
			var titik := []
			for q: Array in [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]]:
				var g := lerpf(-1.0, 1.0, float(q[0]) / float(kolom))
				var x := g * lerpf(5.45, 5.75, float(q[1]))
				var y := dasar if q[1] == 0 else dinding + utama.tepi(x / (utama.panjang * 0.5), 1.0).y - 0.1
				titik.append(Vector3(x, y, s * lerpf(2.7, 2.98, float(q[1]))))
			_bidang(ukir, t, titik, Vector3(0, 0, s), Color(MERAH, MINANG), Vector3.RIGHT, Vector3.UP)
		var tepi_atas := dinding + utama.tepi(5.75 / (utama.panjang * 0.5), 1.0).y - 0.1
		_bidang(ukir, t, [Vector3(s * 5.45, dasar, -2.7), Vector3(s * 5.45, dasar, 2.7), Vector3(s * 5.75, tepi_atas, 2.98), Vector3(s * 5.75, tepi_atas, -2.98)], Vector3(s, 0, 0), Color(MERAH, MINANG), Vector3.BACK, Vector3.UP)
		_tutup_pelana(t_atap, utama, s * 5.75 / (utama.panjang * 0.5), Color(MERAH, MINANG))
	var miring := atan(0.32 / (dinding - lantai - 0.2))
	for s: float in [1.0, -1.0]:
		var td := t * Transform3D(Basis(Vector3.UP, 0.0 if s > 0.0 else PI), Vector3.ZERO) * Transform3D(Basis(Vector3.RIGHT, miring), Vector3(0, lantai + 0.2, 2.7))
		for y: float in [0.1, 0.62, 2.2]:
			_k(td, Vector3(0, y, 0.03), Vector3(10.98 + 0.11 * y, 0.12, 0.1), EMAS)
		for x: float in [-4.75, -3.6, -2.45, 2.45, 3.6, 4.75]:
			_jendela(td, x, 1.38, 0.04, 0.62, 1.1, EMAS, Color("7a2418") if s > 0.0 else Color(-1, 0, 0))
	var teras := t * Transform3D(Basis(), Vector3(0, 0, 2.7))
	_k(teras, Vector3(0, lantai + 0.02, 1.0), Vector3(2.9, 0.2, 2.1), KAYU_TUA)
	for x: float in [-1.3, 1.3]:
		_k(teras, Vector3(x, (lantai + 0.0) * 0.5, 1.9), Vector3(0.22, lantai, 0.22), Color("4a3020"))
		_k(teras, Vector3(x, lantai + 1.35, 1.9), Vector3(0.18, 2.5, 0.18), Color("8e2a1c"))
		_pagar(teras, Vector3(x, lantai + 0.12, 0.2), Vector3(x, lantai + 0.12, 1.9), 0.75, 0.3, EMAS)
	_k(teras, Vector3(0, lantai + 1.25, 0.08), Vector3(1.25, 2.1, 0.1), EMAS)
	_k(teras, Vector3(0, lantai + 1.2, 0.12), Vector3(1.0, 1.95, 0.08), GELAP)
	_tangga(teras, 2.05, lantai + 0.1, 7, 1.7, 2.1, KAYU_MUDA)
	var kecil := Pelana.new()
	kecil.panjang = 9.4
	kecil.lebar = 5.4
	kecil.puncak = 2.2
	kecil.angkat = 3.3
	kecil.pangkat = 2.6
	kecil.jepit = 0.86
	kecil.angkat_tepi = 0.86
	kecil.cekung = 0.14
	_pelana(t * Transform3D(Basis(), Vector3(0, dinding + 1.35, 0)), kecil, ijuk, 22, 4, 0.18, 0.0, 0.12)
	var muka := Pelana.new()
	muka.panjang = 7.4
	muka.lebar = 3.9
	muka.puncak = 1.75
	muka.angkat = 2.2
	muka.pangkat = 2.4
	muka.jepit = 0.84
	muka.angkat_tepi = 0.84
	muka.cekung = 0.14
	_pelana(t * Transform3D(Basis(Vector3.UP, -PI / 2.0), Vector3(0, dinding - 0.1, 2.0)), muka, ijuk, 18, 3, 0.16, 0.0, 0.1)
	_tutup_pelana(t * Transform3D(Basis(Vector3.UP, -PI / 2.0), Vector3(0, dinding - 0.1, 2.0)), muka, 0.72, Color(MERAH, MINANG))
	for p: Array in [[t_atap, utama, 0], [t * Transform3D(Basis(), Vector3(0, dinding + 1.35, 0)), kecil, 0], [t * Transform3D(Basis(Vector3.UP, -PI / 2.0), Vector3(0, dinding - 0.1, 2.0)), muka, 1]]:
		for s: float in [-1.0, 1.0]:
			if p[2] == 1 and s < 0.0:
				continue
			var u: Pelana = p[1]
			var ujung := u.punggung(s)
			var arah := (ujung - u.punggung(s * 0.94)).normalized()
			var tt: Transform3D = p[0]
			Rakit.tabung(kayu, [tt * ujung, tt * (ujung + arah * 0.35), tt * (ujung + arah * 0.5 + Vector3.UP * 0.35), tt * (ujung + arah * 0.55 + Vector3.UP * 0.95)], [0.13, 0.17, 0.08, 0.015], 6, Color(Color("8f959b"), POLOS))

func joglo(t: Transform3D) -> void:
	var jati := Color("7a4a28")
	var genteng := Color(Color("844731"), GENTENG)
	_b(t, Vector3(0, 0.22, 0), Vector3(12.0, 0.5, 9.8), Color("8f887b"))
	_b(t, Vector3(0, 0.12, 5.2), Vector3(4.2, 0.26, 0.8), Color("7f796d"))
	_k(t, Vector3(0, 0.49, 0), Vector3(11.6, 0.06, 9.4), Color(Color("a35a3c"), POLOS))
	for x: float in [-1.85, 1.85]:
		for z: float in [-1.1, 1.5]:
			_k(t, Vector3(x, 2.65, z), Vector3(0.36, 4.3, 0.36), jati.darkened(0.15))
			_b(t, Vector3(x, 0.62, z), Vector3(0.62, 0.3, 0.62), Color("6f6a60"))
	for x: float in [-3.9, 3.9]:
		for z: float in [-1.1, 1.5, 4.3]:
			var atas := 3.2 if z > 4.0 else 3.5
			_k(t, Vector3(x, (atas + 0.5) * 0.5, z), Vector3(0.24, atas - 0.5, 0.24), jati)
			_b(t, Vector3(x, 0.6, z), Vector3(0.42, 0.22, 0.42), Color("6f6a60"))
	for x: float in [-5.6, -1.3, 1.3, 5.6]:
		_k(t, Vector3(x, 1.75, 4.3), Vector3(0.18, 2.5, 0.18), jati)
		_b(t, Vector3(x, 0.6, 4.3), Vector3(0.36, 0.2, 0.36), Color("6f6a60"))
	for x: float in [-5.6, 5.6]:
		for z: float in [-4.2, -1.4, 1.4]:
			_k(t, Vector3(x, 1.75, z), Vector3(0.18, 2.5, 0.18), jati)
	for z: float in [-1.1, 1.5]:
		_k(t, Vector3(0, 4.5, z), Vector3(4.3, 0.26, 0.2), jati.darkened(0.1))
	for x: float in [-1.85, 1.85]:
		_k(t, Vector3(x, 4.5, 0.2), Vector3(0.2, 0.26, 2.8), jati.darkened(0.1))
	_k(t, Vector3(0, 2.96, 4.3), Vector3(11.6, 0.2, 0.22), jati.darkened(0.1))
	_muka(kayu, t, Vector3(0, 1.95, -1.35), Vector3.RIGHT, Vector3.UP, 8.2, 2.9, Color(jati.lightened(0.06), PAPAN), true)
	for s: float in [-1.0, 1.0]:
		_muka(kayu, t, Vector3(s * 4.1, 1.95, -2.82), Vector3(0, 0, -s), Vector3.UP, 2.95, 2.9, Color(jati, PAPAN), true)
	_muka(kayu, t, Vector3(0, 1.95, -4.3), Vector3.LEFT, Vector3.UP, 8.2, 2.9, Color(jati, PAPAN), true)
	_muka(ukir, t, Vector3(0, 3.02, -1.31), Vector3.RIGHT, Vector3.UP, 8.2, 0.58, Color(Color("6a3a1c"), MINANG))
	_k(t, Vector3(0, 1.6, -1.31), Vector3(1.9, 2.3, 0.12), jati.darkened(0.25))
	for x: float in [-0.43, 0.43]:
		_k(t, Vector3(x, 1.55, -1.25), Vector3(0.78, 2.05, 0.08), jati.lightened(0.1))
	for x: float in [-2.6, 2.6]:
		_jendela(t, x, 1.85, -1.31, 1.1, 1.25, jati.darkened(0.25), jati.lightened(0.12))
	Rakit.putar(kayu, t * Transform3D(Basis(), Vector3(0, 3.3, 0.6)), [Vector2(0.0, 0.0), Vector2(0.24, 0.08), Vector2(0.28, 0.3), Vector2(0.12, 0.42), Vector2(0.0, 0.46)], 8, Color(Color("ffd98a"), 0.02))
	Rakit.balok(kayu, t * Vector3(0, 3.74, 0.6), t * Vector3(0, 4.6, 0.6), 0.03, 0.03, GELAP)
	var tt := t * Transform3D(Basis(), Vector3(0, 0, 0.2))
	_perisai(tt, [Vector3(6.55, 5.35, 2.82), Vector3(4.15, 3.1, 3.72), Vector3(2.35, 1.5, 4.95), Vector3(1.65, 0.0, 8.05)], genteng, 0.14, 0.0, 0.1, Color("b5a68f"))
	for s: float in [-1.0, 1.0]:
		Rakit.putar(atap, tt * Transform3D(Basis(), Vector3(s * 1.7, 8.1, 0)), [Vector2(0.18, 0), Vector2(0.24, 0.16), Vector2(0.1, 0.34), Vector2(0.14, 0.5), Vector2(0.0, 0.85)], 7, Color(Color("a8977d"), POLOS))
	Rakit.putar(atap, tt * Transform3D(Basis(), Vector3(0, 8.1, 0)), [Vector2(0.26, 0), Vector2(0.36, 0.2), Vector2(0.16, 0.46), Vector2(0.2, 0.62), Vector2(0.0, 1.15)], 8, Color(Color("a8977d"), POLOS))

func betang(t: Transform3D) -> void:
	var ulin := Color("5f4632")
	var lantai := 2.6
	var dinding := 4.75
	for i in 8:
		var x := lerpf(-7.2, 7.2, float(i) / 7.0)
		for z: float in [-2.5, -0.6, 1.3, 2.9]:
			_tiang(t, x, z, 0.0, dinding if z > 2.0 or z < -2.0 else lantai, 0.17, ulin.darkened(0.15))
	_k(t, Vector3(0, lantai + 0.02, 0.2), Vector3(15.4, 0.24, 6.1), ulin)
	_muka(kayu, t, Vector3(0, (lantai + dinding) * 0.5 + 0.1, 1.3), Vector3.RIGHT, Vector3.UP, 14.8, dinding - lantai, Color(Color("8a6646"), PAPAN), true)
	_muka(kayu, t, Vector3(0, (lantai + dinding) * 0.5 + 0.1, -2.6), Vector3.LEFT, Vector3.UP, 14.8, dinding - lantai, Color(Color("8a6646"), PAPAN), true)
	var bentuk := Pelana.new()
	bentuk.panjang = 16.6
	bentuk.lebar = 7.9
	bentuk.puncak = 2.75
	bentuk.cekung = 0.07
	bentuk.julur = 0.35
	bentuk.angkat = 0.22
	bentuk.pangkat = 2.0
	bentuk.angkat_tepi = 0.2
	var ta := t * Transform3D(Basis(), Vector3(0, dinding - 0.05, 0.2))
	_pelana(ta, bentuk, Color(Color("6a5d50"), SIRAP), 8, 3, 0.16, 0.0, 0.16)
	for s: float in [-1.0, 1.0]:
		_bidang(kayu, t, [Vector3(s * 7.4, lantai, -2.6), Vector3(s * 7.4, lantai, 1.3), Vector3(s * 7.4, dinding + 1.35, 1.75), Vector3(s * 7.4, dinding + 2.5, 0.2), Vector3(s * 7.4, dinding + 0.85, -2.6)], Vector3(s, 0, 0), Color(Color("7d5b3d"), PAPAN), Vector3.UP, Vector3.BACK)
		var pangkal := Vector3(s * 8.55, dinding + 2.75, 0.2)
		for z: float in [-1.0, 1.0]:
			Rakit.tabung(kayu, [t * (pangkal + Vector3(0, -0.7, z * 0.75)), t * (pangkal + Vector3(0, 0.25, -z * 0.12)), t * (pangkal + Vector3(0, 0.85, -z * 0.62)), t * (pangkal + Vector3(0, 1.35, -z * 0.7)), t * (pangkal + Vector3(0, 1.45, -z * 0.35)), t * (pangkal + Vector3(0, 1.2, -z * 0.28))], [0.1, 0.1, 0.09, 0.075, 0.06, 0.02], 5, Color("3d2b1e"))
	for x: float in [-6.4, -4.2, 4.2, 6.4]:
		_jendela(t, x, lantai + 1.2, 1.34, 0.72, 0.95, Color("4d3725"), Color("6f4f34"))
	for x: float in [-5.3, -2.7, 2.7, 5.3]:
		_perisai_talawang(t, Vector3(x, lantai + 1.25, 1.42))
	_k(t, Vector3(0, lantai + 1.1, 1.36), Vector3(1.5, 2.0, 0.12), Color("4d3725"))
	_k(t, Vector3(0, lantai + 1.06, 1.42), Vector3(1.2, 1.84, 0.08), GELAP)
	_muka(ukir, t, Vector3(0, dinding - 0.12, 1.38), Vector3.RIGHT, Vector3.UP, 14.8, 0.5, Color(Color("241a14"), DAYAK))
	_pagar(t, Vector3(-7.5, lantai + 0.14, 3.05), Vector3(-1.2, lantai + 0.14, 3.05), 0.8, 0.42, ulin.lightened(0.12))
	_pagar(t, Vector3(1.2, lantai + 0.14, 3.05), Vector3(7.5, lantai + 0.14, 3.05), 0.8, 0.42, ulin.lightened(0.12))
	var teras := t * Transform3D(Basis(), Vector3(0, 0, 3.05))
	_k(teras, Vector3(0, lantai + 0.02, 0.75), Vector3(2.9, 0.2, 1.6), ulin)
	for x: float in [-1.3, 1.3]:
		_tiang(teras, x, 1.4, 0.0, dinding - 0.1, 0.13, ulin.darkened(0.1))
	var serambi := Pelana.new()
	serambi.panjang = 4.6
	serambi.lebar = 3.7
	serambi.puncak = 1.55
	serambi.cekung = 0.06
	serambi.julur = 0.25
	serambi.angkat = 0.0
	_pelana(t * Transform3D(Basis(Vector3.UP, -PI / 2.0), Vector3(0, dinding - 0.12, 2.75)), serambi, Color(Color("6a5d50"), SIRAP), 3, 3, 0.14, 0.0, 0.13)
	_bidang(ukir, teras, [Vector3(-1.5, dinding - 0.05, 1.5), Vector3(1.5, dinding - 0.05, 1.5), Vector3(0, dinding + 1.25, 1.5)], Vector3(0, 0, 1), Color(Color("241a14"), DAYAK), Vector3.RIGHT, Vector3.UP)
	Rakit.balok(kayu, teras * Vector3(0, lantai + 0.1, 1.5), teras * Vector3(0, 0.0, 3.4), 0.5, 0.2, ulin.lightened(0.1), t.basis.x)
	for i in 9:
		var f := (float(i) + 0.5) / 9.0
		_k(teras, Vector3(0, lerpf(0.0, lantai, f) + 0.14, lerpf(3.4, 1.5, f)), Vector3(1.0, 0.09, 0.2), ulin.lightened(0.22))

func _perisai_talawang(t: Transform3D, p: Vector3) -> void:
	var tepi := [Vector3(0, -0.82, 0.02), Vector3(0.27, -0.5, 0.02), Vector3(0.27, 0.5, 0.02), Vector3(0, 0.82, 0.02), Vector3(-0.27, 0.5, 0.02), Vector3(-0.27, -0.5, 0.02)]
	var t2 := t * Transform3D(Basis(), p)
	_bidang(kayu, t2, tepi, Vector3(0, 0, 1), Color("b3261e"), Vector3.UP, Vector3.RIGHT)
	var dalam := []
	for q: Vector3 in tepi:
		dalam.append(Vector3(q.x * 0.72, q.y * 0.82, 0.05))
	_bidang(ukir, t2, dalam, Vector3(0, 0, 1), Color(Color("1d1713"), DAYAK), Vector3.RIGHT, Vector3.UP)

func tongkonan(t: Transform3D) -> void:
	var gelap := Color("3a2a20")
	var lantai := 2.05
	var dinding := 4.15
	var u := t * Transform3D(Basis(Vector3.UP, -PI / 2.0), Vector3.ZERO)
	for x: float in [-3.5, -1.75, 0.0, 1.75, 3.5]:
		for z: float in [-1.65, 0.0, 1.65]:
			_k(u, Vector3(x, lantai * 0.5, z), Vector3(0.3, lantai, 0.3), gelap)
			_b(u, Vector3(x, 0.08, z), Vector3(0.55, 0.2, 0.55), BATU)
	for z: float in [-1.65, 0.0, 1.65]:
		_k(u, Vector3(0, 0.95, z), Vector3(8.0, 0.2, 0.14), gelap.lightened(0.08))
		_k(u, Vector3(0, lantai, z), Vector3(8.4, 0.28, 0.24), gelap)
	for x: float in [-3.5, 0.0, 3.5]:
		_k(u, Vector3(x, 1.25, 0), Vector3(0.14, 0.2, 4.2), gelap.lightened(0.08))
	var bentuk := Pelana.new()
	bentuk.panjang = 13.0
	bentuk.lebar = 6.4
	bentuk.puncak = 3.35
	bentuk.angkat = 3.5
	bentuk.pangkat = 2.0
	bentuk.jepit = 0.3
	bentuk.angkat_tepi = 0.6
	bentuk.julur = 1.0
	bentuk.cekung = 0.11
	var ta := u * Transform3D(Basis(), Vector3(0, dinding - 0.35, 0))
	_pelana(ta, bentuk, Color(Color("4b4036"), IJUK), 22, 4, 0.42, 0.12, 0.2)
	var hitam := Color(Color("1d1612"), TORAJA)
	for s: float in [-1.0, 1.0]:
		var kolom := 8
		for i in kolom:
			var titik := []
			for q: Array in [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]]:
				var g := lerpf(-1.0, 1.0, float(q[0]) / float(kolom))
				var x := g * 3.8
				var y := lantai + 0.1 if q[1] == 0 else dinding - 0.35 + bentuk.bawah(x, 2.25) - 0.3
				titik.append(Vector3(x, y, s * lerpf(1.95, 2.25, float(q[1]))))
			_bidang(ukir, u, titik, Vector3(0, 0, s), hitam, Vector3.RIGHT, Vector3.UP)
		var y_sisi := dinding - 0.35 + bentuk.bawah(3.8, 2.25) - 0.3
		var y_atas := dinding - 0.35 + bentuk.bawah(3.8, 0.0) - 0.25
		_bidang(ukir, u, [Vector3(s * 3.8, lantai + 0.1, -1.95), Vector3(s * 3.8, lantai + 0.1, 1.95), Vector3(s * 3.8, y_sisi, 2.25), Vector3(s * 3.8, y_atas, 0), Vector3(s * 3.8, y_sisi, -2.25)], Vector3(s, 0, 0), hitam, Vector3.BACK, Vector3.UP)
		for y: float in [lantai + 0.16, lantai + 1.1, dinding - 0.05]:
			_k(u, Vector3(s * 3.86, y, 0), Vector3(0.12, 0.14, 4.3), Color("a33a22"))
		_k(u, Vector3(s * 3.86, lantai + 0.62, 0), Vector3(0.1, 0.82, 0.86), Color("a33a22"))
		_k(u, Vector3(s * 3.89, lantai + 0.62, 0), Vector3(0.1, 0.66, 0.68), GELAP)
		var depan := 4.75
		var y0 := y_sisi + 0.35
		var puncak := dinding - 0.35 + bentuk.bawah(depan, 0.0) - 0.2
		_bidang(ukir, u, [Vector3(s * depan, y0, -1.75), Vector3(s * depan, y0, 1.75), Vector3(s * depan, puncak, 0)], Vector3(s, 0, 0), hitam, Vector3.BACK, Vector3.UP)
		_k(u, Vector3(s * depan, y0, 0), Vector3(0.14, 0.16, 3.7), Color("d9b04a"))
		for z: float in [-1.7, 1.7]:
			Rakit.balok(kayu, u * Vector3(s * 3.8, y_sisi - 0.7, z), u * Vector3(s * depan, y0, z), 0.12, 0.12, gelap, u.basis.z)
		var x_tiang := 5.75
		var y_tiang := dinding - 0.35 + bentuk.bawah(x_tiang, 0.0) - 0.05
		_tiang(u, s * x_tiang, 0.0, 0.0, y_tiang, 0.19, gelap.lightened(0.05), 8)
		if s > 0.0:
			for i in 9:
				_tanduk(u * Transform3D(Basis(), Vector3(x_tiang + 0.18, 2.2 + float(i) * 0.46, 0)), 0.86 - 0.03 * float(i))
	Rakit.kotak(kayu, u * Transform3D(Basis(Vector3.BACK, 0.35), Vector3(4.12, dinding + 0.5, 0)), Vector3(0.34, 0.8, 0.36), Color("2a211c"))
	Rakit.kotak(kayu, u * Transform3D(Basis(Vector3.BACK, 0.35), Vector3(4.3, dinding + 0.2, 0)), Vector3(0.32, 0.26, 0.3), Color("6a5850"))
	_tanduk(u * Transform3D(Basis(), Vector3(4.12, dinding + 0.86, 0)), 1.15)
	var sisi := u * Transform3D(Basis(Vector3.UP, 0.0), Vector3(-1.6, 0, 1.95))
	_tangga(sisi, 0.1, lantai, 7, 0.95, 1.7, KAYU_MUDA)

func _tanduk(t: Transform3D, lebar: float) -> void:
	for s: float in [-1.0, 1.0]:
		var p := []
		for q: Vector2 in [Vector2(0.0, 0.0), Vector2(0.42, -0.06), Vector2(0.8, 0.12), Vector2(1.0, 0.5)]:
			p.append(t * Vector3(0.0, q.y * lebar, s * q.x * lebar))
		Rakit.tabung(kayu, p, [0.085, 0.075, 0.05, 0.012], 5, Color("4a4039"), Color("cfc4ae"))

func bali(t: Transform3D, gapura: Callable) -> void:
	var bata := Color(BATA, 0.3)
	var paras := Color("7f7a70")
	var alang := Color(Color("85704a"), IJUK)
	var tb := t * Transform3D(Basis(), Vector3(-0.7, 0, -1.6))
	_b(tb, Vector3(0, 0.2, 0), Vector3(6.6, 0.4, 5.6), paras)
	_b(tb, Vector3(0, 0.62, 0), Vector3(6.1, 0.5, 5.1), bata)
	_b(tb, Vector3(0, 0.95, 0), Vector3(6.4, 0.18, 5.4), paras)
	for i in 3:
		_b(tb, Vector3(0, 0.16 + float(i) * 0.3, 3.35 - float(i) * 0.3), Vector3(2.0, 0.32 + float(i) * 0.02, 0.36), paras.darkened(0.06 * float(i % 2)))
	for x: float in [-2.6, 0.0, 2.6]:
		for z: float in [-2.0, 2.0]:
			_b(tb, Vector3(x, 1.16, z), Vector3(0.46, 0.3, 0.46), paras)
			_k(tb, Vector3(x, 2.3, z), Vector3(0.22, 2.2, 0.22), Color("8a2f1e"))
			_k(tb, Vector3(x, 3.2, z), Vector3(0.36, 0.2, 0.36), EMAS)
	_b(tb, Vector3(0, 2.1, -2.0), Vector3(5.2, 2.2, 0.26), bata)
	_b(tb, Vector3(-2.6, 2.1, -1.0), Vector3(0.26, 2.2, 2.0), bata)
	_muka(ukir, tb, Vector3(0.0, 2.2, -1.84), Vector3.RIGHT, Vector3.UP, 1.9, 1.7, Color(Color("8a2f1e"), MINANG))
	_k(tb, Vector3(0.9, 1.35, -0.7), Vector3(3.0, 0.5, 1.9), Color("8a5a30"))
	_k(tb, Vector3(0.9, 1.64, -0.7), Vector3(2.9, 0.1, 1.8), Color(Color("f1e6c8"), 1.0))
	_k(tb, Vector3(0, 3.38, 2.0), Vector3(5.7, 0.2, 0.27), Color("7a3a20"))
	_k(tb, Vector3(0, 3.38, -2.0), Vector3(5.7, 0.2, 0.27), Color("7a3a20"))
	_perisai(tb, [Vector3(3.75, 3.2, 3.2), Vector3(2.3, 1.75, 4.45), Vector3(0.55, 0.0, 6.0)], alang, 0.3, 0.14, 0.13, Color("6b5a3b"))
	Rakit.putar(batu, tb * Transform3D(Basis(), Vector3(0, 5.95, 0)), [Vector2(0.34, 0), Vector2(0.4, 0.14), Vector2(0.18, 0.3), Vector2(0.24, 0.5), Vector2(0.1, 0.72), Vector2(0.0, 1.15)], 7, BATA)
	for x: float in [-1.0, 1.0]:
		for z: float in [-1.0, 1.0]:
			Rakit.tabung(batu, [tb * Vector3(x * 3.7, 3.22, z * 3.15), tb * Vector3(x * 3.95, 3.3, z * 3.36), tb * Vector3(x * 4.0, 3.62, z * 3.4)], [0.12, 0.09, 0.02], 5, BATA)
	var muka := t * Transform3D(Basis(), Vector3(0, 0, 4.1))
	for s: float in [-1.0, 1.0]:
		var g := muka * Transform3D(Basis(Vector3(s, 0, 0), Vector3.UP, Vector3(0, 0, s)).scaled(Vector3.ONE * 0.4), Vector3(s * 0.85, 0, 0))
		gapura.call(batu, g)
		_b(muka, Vector3(s * 3.7, 0.18, 0), Vector3(2.2, 0.36, 0.5), paras)
		_b(muka, Vector3(s * 3.7, 0.8, 0), Vector3(2.1, 0.95, 0.34), bata)
		_b(muka, Vector3(s * 3.7, 1.35, 0), Vector3(2.3, 0.18, 0.56), paras)
		_b(muka, Vector3(s * 4.95, 0.95, 0), Vector3(0.6, 1.9, 0.6), bata)
		_b(muka, Vector3(s * 4.95, 1.98, 0), Vector3(0.8, 0.2, 0.8), paras)
		Rakit.limas(batu, muka * Transform3D(Basis(), Vector3(s * 4.95, 2.08, 0)), Vector2(0.32, 0.32), Vector2(0.05, 0.05), 0.5, paras)
		_b(t, Vector3(s * 4.95, 0.7, 1.4), Vector3(0.34, 1.2, 4.9), bata)
		_b(t, Vector3(s * 4.95, 1.35, 1.4), Vector3(0.52, 0.16, 5.0), paras)
		_tedung(muka * Transform3D(Basis(), Vector3(s * 2.35, 0, 0.75)), Color("f3efe2") if s < 0.0 else Color("e8b923"))
	var tm := t * Transform3D(Basis(), Vector3(3.55, 0, -2.6))
	_b(tm, Vector3(0, 0.55, 0), Vector3(1.7, 1.1, 1.7), bata)
	_b(tm, Vector3(0, 1.16, 0), Vector3(1.95, 0.16, 1.95), paras)
	_b(tm, Vector3(0, 1.75, 0), Vector3(1.1, 1.1, 1.1), bata)
	var ijuk := Color(Color("2c2723"), IJUK)
	for i in 3:
		var s := 1.42 - 0.3 * float(i)
		var y := 2.3 + 1.05 * float(i)
		_perisai(tm, [Vector3(s, s, y), Vector3(s * 0.34, s * 0.34, y + 0.78)], ijuk, 0.16, 0.0, 0.05)
		_k(tm, Vector3(0, y + 0.9, 0), Vector3(s * 0.62, 0.42, s * 0.62), Color("7a2f1e"))
	_perisai(tm, [Vector3(0.62, 0.62, 5.42), Vector3(0.0, 0.0, 6.35)], ijuk, 0.14, 0.0, 0.05)
	Rakit.putar(kayu, tm * Transform3D(Basis(), Vector3(0, 6.3, 0)), [Vector2(0.07, 0), Vector2(0.12, 0.12), Vector2(0.03, 0.3), Vector2(0.0, 0.55)], 6, Color(EMAS, POLOS))

func _tedung(t: Transform3D, warna: Color) -> void:
	_tiang(t, 0, 0, 0.0, 3.1, 0.045, Color("e6dcc0"), 5)
	Rakit.putar(kayu, t * Transform3D(Basis(), Vector3(0, 2.72, 0)), [Vector2(0.86, -0.22), Vector2(0.88, 0.0), Vector2(0.55, 0.22), Vector2(0.0, 0.42)], 12, Color(warna, 1.0))
	Rakit.putar(kayu, t * Transform3D(Basis(), Vector3(0, 2.72, 0)), [Vector2(0.885, -0.2), Vector2(0.895, -0.12)], 12, Color("c9972c"))

func niang(t: Transform3D) -> void:
	var lontar := Color(Color("6b5d4a"), IJUK)
	Rakit.putar(batu, t, [Vector2(5.5, -0.3), Vector2(5.5, 0.3), Vector2(5.35, 0.42), Vector2(0.0, 0.42)], 22, Color(Color("8c877b"), 0.55))
	Rakit.putar(kayu, t * Transform3D(Basis(), Vector3(0, 0.4, 0)), [Vector2(4.35, 0.0), Vector2(4.35, 1.0)], 20, Color(Color("5a4128"), PAPAN))
	var profil := [Vector2(4.75, 0.72), Vector2(4.6, 1.25), Vector2(4.12, 2.4), Vector2(3.42, 4.0), Vector2(2.66, 5.7), Vector2(1.88, 7.4), Vector2(1.12, 9.0), Vector2(0.52, 10.2), Vector2(0.34, 10.75)]
	_kerucut(t, profil, 28, lontar, 0.012, 0.34)
	Rakit.putar(atap, t * Transform3D(Basis(), Vector3(0, 10.6, 0)), [Vector2(0.36, 0.0), Vector2(0.46, 0.22), Vector2(0.4, 0.44), Vector2(0.2, 0.6), Vector2(0.1, 1.1), Vector2(0.0, 1.25)], 9, Color(Color("4a4036"), IJUK))
	for s: float in [-1.0, 1.0]:
		Rakit.tabung(kayu, [t * Vector3(0, 11.45, 0), t * Vector3(s * 0.4, 11.45, 0), t * Vector3(s * 0.72, 11.65, 0), t * Vector3(s * 0.82, 12.05, 0)], [0.07, 0.065, 0.05, 0.015], 5, Color("6a5a48"), Color("cfc4ae"))
	for x: float in [-0.85, 0.85]:
		_tiang(t, x, 5.0, 0.3, 2.35, 0.1, Color("5a4128"), 6)
	_k(t, Vector3(0, 1.4, 4.55), Vector3(1.5, 2.0, 0.6), GELAP)
	_k(t, Vector3(0, 0.5, 5.2), Vector3(2.0, 0.16, 0.9), Color("7a5a38"))
	var tudung := Pelana.new()
	tudung.panjang = 3.6
	tudung.lebar = 2.9
	tudung.puncak = 1.25
	tudung.cekung = 0.04
	_pelana(t * Transform3D(Basis(Vector3.UP, -PI / 2.0), Vector3(0, 2.25, 4.0)), tudung, Color(lontar.darkened(0.08), IJUK), 3, 3, 0.18, 0.16, 0.1)

func baileo(t: Transform3D) -> void:
	var kayu_laut := Color("7b5d3e")
	var lantai := 1.35
	var rumbia := Color(Color("7a6645"), IJUK)
	for i in 5:
		var x := lerpf(-4.4, 4.4, float(i) / 4.0)
		for z: float in [-3.2, 0.0, 3.2]:
			if z == 0.0 and i > 0 and i < 4:
				_tiang(t, x, z, 0.0, lantai, 0.15, kayu_laut.darkened(0.2))
				continue
			_tiang(t, x, z, 0.0, 4.15, 0.16, kayu_laut.darkened(0.12))
			_b(t, Vector3(x, 0.08, z), Vector3(0.56, 0.22, 0.56), BATU)
	_k(t, Vector3(0, lantai + 0.02, 0), Vector3(9.5, 0.24, 7.1), kayu_laut.darkened(0.15))
	_muka(kayu, t, Vector3(0, lantai + 0.16, 0), Vector3.RIGHT, Vector3.FORWARD, 9.4, 7.0, Color(kayu_laut.lightened(0.05), PAPAN))
	for z: float in [-3.2, 3.2]:
		_k(t, Vector3(0, 4.1, z), Vector3(9.4, 0.24, 0.22), kayu_laut.darkened(0.1))
	for x: float in [-4.4, 4.4]:
		_k(t, Vector3(x, 4.1, 0), Vector3(0.22, 0.24, 6.8), kayu_laut.darkened(0.1))
	for s: float in [-1.0, 1.0]:
		_pagar(t, Vector3(s * 4.4, lantai + 0.14, 3.2), Vector3(s * 1.2, lantai + 0.14, 3.2), 0.85, 0.36, kayu_laut.lightened(0.1))
		_pagar(t, Vector3(s * 4.4, lantai + 0.14, -3.2), Vector3(s * 4.4, lantai + 0.14, 3.2), 0.85, 0.42, kayu_laut.lightened(0.1))
		_tiang(t, s * 1.2, 3.2, lantai, 4.1, 0.12, kayu_laut.darkened(0.12))
	_pagar(t, Vector3(-4.4, lantai + 0.14, -3.2), Vector3(4.4, lantai + 0.14, -3.2), 0.85, 0.42, kayu_laut.lightened(0.1))
	_tangga(t * Transform3D(Basis(), Vector3(0, 0, 3.4)), 0.15, lantai + 0.1, 5, 2.0, 1.5, kayu_laut)
	_perisai(t, [Vector3(5.75, 4.55, 3.85), Vector3(3.65, 2.35, 5.3), Vector3(2.55, 0.0, 8.2)], rumbia, 0.26, 0.2, 0.13, Color("5d4c33"))
	for s: float in [-1.0, 1.0]:
		Rakit.tabung(kayu, [t * Vector3(s * 2.5, 8.15, 0), t * Vector3(s * 3.1, 8.45, 0), t * Vector3(s * 3.35, 9.0, 0)], [0.13, 0.1, 0.02], 5, kayu_laut.darkened(0.25))
	_b(t, Vector3(2.6, 0.2, 5.0), Vector3(0.34, 0.4, 0.34), BATU.darkened(0.15))
	_b(t, Vector3(3.6, 0.2, 5.1), Vector3(0.34, 0.4, 0.34), BATU.darkened(0.15))
	_b(t, Vector3(3.1, 0.5, 5.05), Vector3(1.9, 0.26, 1.05), BATU)
	var tifa := t * Transform3D(Basis(), Vector3(-2.6, lantai + 0.2, 0.6))
	Rakit.putar(kayu, tifa, [Vector2(0.24, 0.0), Vector2(0.3, 0.12), Vector2(0.24, 0.55), Vector2(0.36, 1.05), Vector2(0.36, 1.12)], 10, Color("a3522c"))
	Rakit.putar(kayu, tifa, [Vector2(0.35, 1.12), Vector2(0.0, 1.16)], 10, Color("e8dcc0"))

func honai(t: Transform3D) -> void:
	var susun := [[Vector3(-2.1, 0, 0.0), 2.7, 1.0], [Vector3(3.7, 0, -1.4), 2.25, 0.92], [Vector3(2.7, 0, 3.0), 1.55, 0.78]]
	for h: Array in susun:
		var arah := Basis(Vector3.UP, 0.25 if h[1] > 2.5 else -0.3)
		_satu_honai(t * Transform3D(arah, h[0]), h[1], h[2])
	var sudut := [Vector3(-5.6, 0, 0.6), Vector3(-5.2, 0, 3.0), Vector3(-3.6, 0, 4.6), Vector3(-1.4, 0, 5.2)]
	for i in 3:
		_pagar_kayu(t, sudut[i], sudut[i + 1])

func _pagar_kayu(t: Transform3D, a: Vector3, b: Vector3) -> void:
	var n := maxi(2, roundi(a.distance_to(b) / 0.2))
	for i in n + 1:
		var p := a.lerp(b, float(i) / float(n))
		var tinggi := rng.randf_range(0.85, 1.1)
		Rakit.tabung(kayu, [t * p, t * (p + Vector3(rng.randf_range(-0.03, 0.03), tinggi, 0))], [0.055, 0.04], 5, Color("7d6040").darkened(rng.randf() * 0.2))
	Rakit.balok(kayu, t * (a + Vector3.UP * 0.6), t * (b + Vector3.UP * 0.6), 0.06, 0.06, Color("5e452c"), Vector3.UP)

func _satu_honai(t: Transform3D, r: float, s: float) -> void:
	var jerami := Color(Color("7a6846").darkened(rng.randf() * 0.12), IJUK)
	var tembok := 1.35 * s
	Rakit.putar(batu, t, [Vector2(r * 0.98, -0.25), Vector2(r * 0.98, 0.1), Vector2(0.0, 0.12)], 16, BATU.darkened(0.12))
	Rakit.putar(kayu, t, [Vector2(r * 0.9, 0.05), Vector2(r * 0.9, tembok + 0.25)], 18, Color(Color("6b4c30"), PAPAN))
	for y: float in [0.45 * s, 1.05 * s]:
		Rakit.putar(kayu, t * Transform3D(Basis(), Vector3(0, y, 0)), [Vector2(r * 0.93, -0.05), Vector2(r * 0.95, 0.0), Vector2(r * 0.93, 0.05)], 18, Color("4a3420"))
	var profil := []
	for q: Vector2 in [Vector2(1.16, 0.0), Vector2(1.15, 0.16), Vector2(1.03, 0.42), Vector2(0.84, 0.68), Vector2(0.6, 0.9), Vector2(0.33, 1.05), Vector2(0.0, 1.12)]:
		profil.append(Vector2(q.x * r, tembok + q.y * r * 0.86))
	_kerucut(t, profil, 20, jerami, 0.02, 0.36 * s)
	_k(t, Vector3(0, 0.62 * s, r * 0.9), Vector3(0.95, 1.2, 0.26) * s, Color("4a3420"))
	_k(t, Vector3(0, 0.58 * s, r * 0.9 + 0.05), Vector3(0.68, 1.02, 0.26) * s, GELAP)

func masjid(t: Transform3D) -> void:
	var sirap := Color(Color("5b4a40"), SIRAP)
	var putih := Color("d8d3c5")
	var hijau := Color("2e7d4f")
	_b(t, Vector3(0, 0.3, 0), Vector3(11.6, 0.6, 11.6), Color("97917f"))
	_b(t, Vector3(0, 0.15, 6.1), Vector3(4.0, 0.3, 0.9), Color("878171"))
	for s in 4:
		var ts := t * Transform3D(Basis(Vector3.UP, PI / 2.0 * float(s)), Vector3.ZERO)
		_muka(kayu, ts, Vector3(0, 2.3, 4.3), Vector3.RIGHT, Vector3.UP, 8.6, 3.5, Color(putih, POLOS))
		_k(ts, Vector3(0, 0.85, 4.32), Vector3(8.7, 0.6, 0.1), hijau)
		_k(ts, Vector3(0, 3.9, 4.32), Vector3(8.7, 0.24, 0.1), hijau)
		for x: float in [-2.8, 2.8]:
			_jendela(ts, x, 2.35, 4.32, 1.0, 1.5, hijau)
		for x: float in [-5.2, -1.75, 1.75]:
			_k(ts, Vector3(x, 2.1, 5.2), Vector3(0.26, 3.1, 0.26), putih)
	_k(t, Vector3(0, 1.85, 4.36), Vector3(2.0, 2.6, 0.12), hijau.darkened(0.2))
	for x: float in [-0.45, 0.45]:
		_k(t, Vector3(x, 1.8, 4.42), Vector3(0.82, 2.35, 0.08), Color("8a5a30"))
	_perisai(t, [Vector3(6.2, 6.2, 3.65), Vector3(2.9, 2.9, 5.7)], sirap, 0.18, 0.0, 0.11, Color("8c7a68"))
	_perisai(t, [Vector3(3.8, 3.8, 6.35), Vector3(1.65, 1.65, 7.95)], sirap, 0.16, 0.0, 0.1, Color("8c7a68"))
	_perisai(t, [Vector3(2.3, 2.3, 8.6), Vector3(0.0, 0.0, 11.1)], sirap, 0.14, 0.0, 0.09, Color("8c7a68"))
	for q: Array in [[2.75, 5.95, 0.9], [1.55, 8.2, 0.85]]:
		_k(t, Vector3(0, q[1], 0), Vector3(q[0] * 2.0, q[2], q[0] * 2.0), Color(putih, 1.0))
	Rakit.putar(kayu, t * Transform3D(Basis(), Vector3(0, 10.95, 0)), [Vector2(0.0, 0.0), Vector2(0.35, 0.15), Vector2(0.4, 0.45), Vector2(0.18, 0.8), Vector2(0.05, 1.3), Vector2(0.0, 1.4)], 9, Color(EMAS, POLOS))

func warung(t: Transform3D, terpal: Color) -> void:
	var bambu := Color("b8a060")
	for x: float in [-2.3, 2.3]:
		_tiang(t, x, 1.7, 0.0, 2.75, 0.07, bambu, 6)
		_tiang(t, x, -1.7, 0.0, 2.25, 0.07, bambu, 6)
	_k(t, Vector3(0, 2.52, 0.1), Vector3(5.4, 0.07, 4.4), terpal, Basis(Vector3.RIGHT, -0.14))
	_k(t, Vector3(0, 2.62, 2.28), Vector3(5.4, 0.34, 0.04), terpal.lightened(0.16))
	_muka(kayu, t, Vector3(0, 0.56, 1.26), Vector3.RIGHT, Vector3.UP, 4.2, 1.1, Color(Color("8b5a2b"), PAPAN), true)
	_k(t, Vector3(0, 0.55, 0.9), Vector3(4.16, 1.08, 0.7), Color("8b5a2b"))
	_k(t, Vector3(0, 1.13, 0.9), Vector3(4.4, 0.08, 0.9), Color("c89a5a"))
	var jajan := [Color("e8c23a"), Color("d6453b"), Color("3aa0d6"), Color("f08a2c"), Color("7ac043")]
	for i in 6:
		var p := t * Transform3D(Basis(), Vector3(-1.8 + float(i) * 0.72, 1.17, 0.85))
		Rakit.putar(kayu, p, [Vector2(0.17, 0.0), Vector2(0.19, 0.3), Vector2(0.12, 0.38), Vector2(0.12, 0.46), Vector2(0.0, 0.46)], 8, Color(jajan[i % 5], POLOS))
		_k(t, Vector3(-1.9 + float(i) * 0.75, 1.95, 1.62), Vector3(0.22, 0.85, 0.02), jajan[(i + 2) % 5])
	_k(t, Vector3(0, 0.48, 2.5), Vector3(3.0, 0.08, 0.45), Color("8b5a2b"))
	for x: float in [-1.3, 1.3]:
		_k(t, Vector3(x, 0.22, 2.5), Vector3(0.08, 0.46, 0.4), Color("6a3e1e"))
	_k(t, Vector3(0, 3.2, 2.0), Vector3(3.2, 0.75, 0.08), Color("f2c230"))

func papan(t: Transform3D, lebar: float) -> void:
	for x: float in [-1.0, 1.0]:
		_k(t, Vector3(x * (lebar * 0.5 - 0.12), -1.1, 0), Vector3(0.18, 5.2, 0.18), Color("5e3d24"))
	_k(t, Vector3(0, 0.74, 0.02), Vector3(lebar, 1.34, 0.12), Color("4c2f1b"))
	_k(t, Vector3(0, 0.74, 0.06), Vector3(lebar - 0.18, 1.18, 0.1), Color(Color("ead9b0"), POLOS))
	_perisai(t, [Vector3(lebar * 0.5 + 0.3, 0.36, 1.5), Vector3(lebar * 0.5 + 0.05, 0.0, 1.82)], Color(Color("7a4530"), SIRAP), 0.07, 0.0, 0.05)

func gapura(t: Transform3D, lebar: float, lebar_papan: float) -> void:
	var jati := Color("6b4226")
	var h := lebar * 0.5
	for s: float in [-1.0, 1.0]:
		_b(t, Vector3(s * h, -0.7, 0), Vector3(1.7, 5.6, 1.7), Color(BATU, 0.55))
		_b(t, Vector3(s * h, 2.2, 0), Vector3(2.05, 0.26, 2.05), BATU.lightened(0.12))
		for x: float in [-0.5, 0.5]:
			for z: float in [-0.5, 0.5]:
				_k(t, Vector3(s * h + x, 5.4, z), Vector3(0.26, 6.2, 0.26), jati)
		_k(t, Vector3(s * h, 3.6, 0), Vector3(1.5, 0.22, 1.5), jati.lightened(0.08))
		for z: float in [-0.5, 0.5]:
			Rakit.balok(kayu, t * Vector3(s * (h - 0.5), 4.7, z), t * Vector3(s * (h - 2.2), 6.3, z), 0.2, 0.2, Color(jati, SIKU), t.basis.z)
	for z: float in [-0.5, 0.5]:
		_k(t, Vector3(0, 6.4, z), Vector3(lebar + 1.6, 0.3, 0.32), jati)
		_k(t, Vector3(0, 8.45, z), Vector3(lebar + 1.6, 0.3, 0.32), jati)
	for s: float in [-1.0, 1.0]:
		var sisa := h - 0.65 - lebar_papan * 0.5
		var ruas := maxi(2, roundi(sisa / 0.42))
		for i in range(1, ruas):
			_k(t, Vector3(s * (lebar_papan * 0.5 + sisa * float(i) / float(ruas)), 7.42, 0), Vector3(0.12, 1.8, 0.12), jati.lightened(0.12))
	_k(t, Vector3(0, 7.42, 0), Vector3(lebar_papan, 1.78, 0.44), Color("4c2f1b"))
	for z: float in [-1.0, 1.0]:
		_k(t, Vector3(0, 7.42, z * 0.24), Vector3(lebar_papan - 0.26, 1.5, 0.06), Color(Color("ead9b0"), POLOS))
	_perisai(t, [Vector3(h + 1.7, 1.75, 8.6), Vector3(h + 0.1, 0.7, 9.35), Vector3(h - 0.9, 0.0, 10.3)], Color(Color("844731"), GENTENG), 0.13, 0.0, 0.11, Color("b5a68f"))
	for s: float in [-1.0, 1.0]:
		Rakit.putar(atap, t * Transform3D(Basis(), Vector3(s * (h - 0.85), 10.35, 0)), [Vector2(0.2, 0), Vector2(0.26, 0.18), Vector2(0.11, 0.38), Vector2(0.15, 0.55), Vector2(0.0, 0.95)], 7, Color(Color("a8977d"), POLOS))

func rangkiang(t: Transform3D) -> void:
	for x: float in [-0.85, 0.85]:
		for z: float in [-0.65, 0.65]:
			_k(t, Vector3(x, 0.7, z), Vector3(0.16, 1.5, 0.16), Color("4a3020"))
			_b(t, Vector3(x, 0.06, z), Vector3(0.36, 0.16, 0.36), BATU)
	var bawah := [Vector3(-1.0, 1.4, -0.8), Vector3(1.0, 1.4, -0.8), Vector3(1.0, 1.4, 0.8), Vector3(-1.0, 1.4, 0.8)]
	var atas := [Vector3(-1.4, 3.3, -1.15), Vector3(1.4, 3.3, -1.15), Vector3(1.4, 3.3, 1.15), Vector3(-1.4, 3.3, 1.15)]
	for i in 4:
		var j := (i + 1) % 4
		var luar: Vector3 = [Vector3(0, 0, -1), Vector3(1, 0, 0), Vector3(0, 0, 1), Vector3(-1, 0, 0)][i]
		_bidang(ukir, t, [bawah[i], bawah[j], atas[j], atas[i]], luar, Color(MERAH, MINANG), Vector3.RIGHT if i % 2 == 0 else Vector3.BACK, Vector3.UP)
	_k(t, Vector3(0, 1.42, 0), Vector3(2.2, 0.14, 1.8), KAYU_TUA)
	_k(t, Vector3(0, 2.6, 0.98), Vector3(0.62, 0.7, 0.12), GELAP)
	var p := Pelana.new()
	p.panjang = 4.4
	p.lebar = 3.1
	p.puncak = 1.1
	p.angkat = 1.5
	p.jepit = 0.86
	p.pangkat_jepit = 4.0
	p.angkat_tepi = 0.84
	p.cekung = 0.13
	_pelana(t * Transform3D(Basis(), Vector3(0, 3.25, 0)), p, Color(Color("37302a"), IJUK), 12, 2, 0.12, 0.0, 0.07)

func sumur(t: Transform3D) -> void:
	Rakit.putar(batu, t, [Vector2(0.95, -0.2), Vector2(0.95, 0.75), Vector2(0.72, 0.75), Vector2(0.72, 0.2)], 14, Color(BATU, 0.38))
	for x: float in [-1.05, 1.05]:
		_tiang(t, x, 0.0, 0.0, 2.3, 0.07, Color("7a5a38"), 6)
	Rakit.tabung(kayu, [t * Vector3(-1.05, 2.0, 0), t * Vector3(1.05, 2.0, 0)], [0.06, 0.06], 6, Color("8a6a44"))
	Rakit.balok(kayu, t * Vector3(0.2, 2.0, 0), t * Vector3(0.2, 1.05, 0), 0.025, 0.025, Color("c8b58c"))
	Rakit.putar(kayu, t * Transform3D(Basis(), Vector3(0.2, 0.75, 0)), [Vector2(0.13, 0), Vector2(0.18, 0.32), Vector2(0.15, 0.32), Vector2(0.11, 0.05)], 8, Color("6d5638"))
	_perisai(t, [Vector3(1.6, 1.05, 2.25), Vector3(1.1, 0.0, 2.95)], Color(Color("844731"), GENTENG), 0.07, 0.0, 0.05)

func perahu(t: Transform3D) -> void:
	var isi := []
	for i in 9:
		var k := lerpf(-1.0, 1.0, float(i) / 8.0)
		var lebar := 0.52 * (1.0 - pow(absf(k), 2.6))
		var naik := 0.75 * pow(absf(k), 3.0)
		isi.append([Vector3(k * 3.1, 0.52 + naik, lebar), Vector3(k * 2.9, 0.1 + naik * 0.8, lebar * 0.55), Vector3(k * 2.8, naik * 0.7, 0.0), Vector3(k * 2.9, 0.1 + naik * 0.8, -lebar * 0.55), Vector3(k * 3.1, 0.52 + naik, -lebar)])
	for i in 8:
		for j in 4:
			var a: Vector3 = isi[i][j]
			var b: Vector3 = isi[i + 1][j]
			var c: Vector3 = isi[i + 1][j + 1]
			var d: Vector3 = isi[i][j + 1]
			var luar := (a + b + c + d) * 0.25 - Vector3(0, 0.75, 0)
			Rakit.segi4(kayu, t * a, t * b, t * c, t * d, t.basis * Vector3(0, luar.y, luar.z), Color("2f6f8a") if j == 0 or j == 3 else Color("e0d6c0"), [Vector2(a.x, 0), Vector2(b.x, 0), Vector2(c.x, 0.3), Vector2(d.x, 0.3)])
	for x: float in [-1.1, 1.1]:
		Rakit.tabung(kayu, [t * Vector3(x, 0.6, -1.9), t * Vector3(x, 0.78, 0), t * Vector3(x, 0.6, 1.9)], [0.045, 0.05, 0.045], 5, Color("a8894f"))
	for z: float in [-1.9, 1.9]:
		Rakit.tabung(kayu, [t * Vector3(-2.2, 0.62, z), t * Vector3(-1.9, 0.52, z), t * Vector3(1.9, 0.52, z), t * Vector3(2.2, 0.62, z)], [0.03, 0.08, 0.08, 0.03], 6, Color("c2a668"))

func kayu_bakar(t: Transform3D) -> void:
	for y in 3:
		for x in 5 - y:
			var q := Vector3((float(x) - float(4 - y) * 0.5) * 0.3, 0.14 + 0.25 * float(y), rng.randf_range(-0.08, 0.08))
			var a := q + Vector3(0, 0, -0.55)
			var b := q + Vector3(0, 0, 0.55)
			var w := Color("6a4a2e").darkened(rng.randf() * 0.2)
			Rakit.tabung(kayu, [t * a, t * b], [0.14, 0.14], 6, w)
			Rakit.tutup_tabung(kayu, t * b, t.basis.z, 0.14, 6, Color("b08c5c"))
