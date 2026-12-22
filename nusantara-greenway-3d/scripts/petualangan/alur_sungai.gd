class_name AlurSungai
extends RefCounted

var titik: PackedVector3Array = PackedVector3Array()
var lebar: PackedFloat32Array = PackedFloat32Array()
var s: PackedFloat32Array = PackedFloat32Array()
var y_air := 0.0

func _init(j: Jembatan, air_y: float) -> void:
	titik = PackedVector3Array(j.jalur_sungai)
	lebar = PackedFloat32Array(j.lebar_sungai)
	y_air = air_y
	var n := titik.size()
	s.resize(n)
	s[n - 1] = 0.0
	for i in range(n - 2, -1, -1):
		var a := titik[i + 1]
		var b := titik[i]
		s[i] = s[i + 1] + Vector2(a.x - b.x, a.z - b.z).length()

func s_idx(i: int) -> float:
	return s[clampi(i, 0, s.size() - 1)]

func _segmen(jarak: float) -> Array:
	var n := titik.size()
	var lo := 0
	var hi := n - 1
	jarak = clampf(jarak, 0.0, s[0])
	while hi - lo > 1:
		var m := (lo + hi) / 2
		if s[m] > jarak:
			lo = m
		else:
			hi = m
	var rentang := maxf(s[lo] - s[hi], 0.0001)
	return [hi, lo, (jarak - s[hi]) / rentang]

func _singgung(i: int) -> Vector3:
	var a := titik[mini(i + 1, titik.size() - 1)]
	var b := titik[maxi(i - 1, 0)]
	return Vector3(b.x - a.x, 0, b.z - a.z).normalized()

func hilir(jarak: float) -> Vector3:
	var g := _segmen(jarak)
	var d := _singgung(g[0]).lerp(_singgung(g[1]), g[2])
	return d.normalized() if d.length() > 0.001 else Vector3.FORWARD

func kanan(jarak: float) -> Vector3:
	return hilir(jarak).cross(Vector3.UP).normalized()

func pusat(jarak: float) -> Vector3:
	var g := _segmen(jarak)
	var hulu: int = g[0]
	var muara: int = g[1]
	var p := titik[hulu].lerp(titik[muara], g[2])
	return Vector3(p.x, y_air, p.z)

func lebar_di(jarak: float) -> float:
	var g := _segmen(jarak)
	var hulu: int = g[0]
	var muara: int = g[1]
	return lerpf(lebar[hulu], lebar[muara], g[2])

func tepi_air(jarak: float, sisi: float, luar := 0.0) -> Vector3:
	var g := _segmen(jarak)
	var hulu: int = g[0]
	var muara: int = g[1]
	var a := titik[hulu] + _singgung(hulu).cross(Vector3.UP) * sisi * (lebar[hulu] / 2.0 + luar)
	var b := titik[muara] + _singgung(muara).cross(Vector3.UP) * sisi * (lebar[muara] / 2.0 + luar)
	var p := a.lerp(b, g[2])
	return Vector3(p.x, y_air, p.z)

func posisi(jarak: float, lintang: float) -> Vector3:
	return pusat(jarak) + kanan(jarak) * lintang

func proyeksi(p: Vector3, petunjuk := -1) -> Dictionary:
	var n := titik.size()
	var awal := 0
	var akhir := n - 1
	if petunjuk >= 0:
		awal = maxi(petunjuk - 5, 0)
		akhir = mini(petunjuk + 5, n - 1)
	var terbaik := awal
	var jarak := INF
	for i in range(awal, akhir + 1):
		var d := Vector2(titik[i].x - p.x, titik[i].z - p.z).length_squared()
		if d < jarak:
			jarak = d
			terbaik = i
	var hasil := {}
	var dekat := INF
	for i in [terbaik - 1, terbaik]:
		if i < 0 or i >= n - 1:
			continue
		var a := Vector2(titik[i].x, titik[i].z)
		var b := Vector2(titik[i + 1].x, titik[i + 1].z)
		var ab := b - a
		var f := clampf((Vector2(p.x, p.z) - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var q := a + ab * f
		var d := q.distance_squared_to(Vector2(p.x, p.z))
		if d < dekat:
			dekat = d
			var turun := -ab.normalized()
			var kn := Vector2(-turun.y, turun.x)
			hasil = {"i": i, "s": lerpf(s[i], s[i + 1], f), "lintang": (Vector2(p.x, p.z) - q).dot(kn), "lebar": lerpf(lebar[i], lebar[i + 1], f)}
	if hasil.is_empty():
		hasil = {"i": terbaik, "s": s[terbaik], "lintang": 0.0, "lebar": lebar[terbaik]}
	return hasil
