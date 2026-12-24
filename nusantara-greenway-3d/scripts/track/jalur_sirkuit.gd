class_name JalurSirkuit

const SAMBUNG := 345
const JARAK_TITIK := 1.32
const HALUS := 7
const PANJANG_SAMBUNG := 34
const BATAS_BAWAH := -5.51854467391968
const SUDUT := [
	[Vector2(-144.0, -148.0), 40.0],
	[Vector2(-64.0, -174.0), 30.0],
	[Vector2(-42.0, -86.0), 32.0],
	[Vector2(34.0, -62.0), 36.0],
	[Vector2(70.0, -160.0), 30.0],
	[Vector2(172.0, -103.0), 60.0],
	[Vector2(288.0, -92.0), 40.0],
	[Vector2(262.0, -22.0), 50.0],
	[Vector2(294.0, 48.0), 30.0],
	[Vector2(230.0, 56.0), 30.0],
	[Vector2(224.0, -56.0), 30.0],
	[Vector2(134.0, -60.0), 27.0],
]
const TINGGI := [
	[0, 0.4, 3.4],
	[1, 0.0, 11.0],
	[1, 0.6, 14.0],
	[2, 0.1, 14.5],
	[2, 0.8, 0.8],
	[3, 0.5, -1.5],
	[4, 0.3, -1.0],
	[5, 0.0, 9.0],
	[5, 0.48, 10.0],
	[5, 0.95, 0.0],
	[6, 0.7, -1.0],
	[7, 0.5, 1.5],
	[8, 0.5, -1.0],
	[9, 0.5, 0.5],
	[10, 0.5, 2.0],
	[11, 0.5, 3.0],
	[12, 0.4, 2.2],
]
const LOMPATAN := [
	{"nama": "Lompatan Sawah", "ruas": 3, "di": 0.4, "naik": 20.0, "tinggi": 3.4, "turun": 28.0},
	{"nama": "Lompatan Puncak", "ruas": 5, "di": 0.5, "naik": 22.0, "tinggi": 4.2, "turun": 38.0},
	{"nama": "Lompatan Pantai", "ruas": 10, "di": 0.42, "naik": 18.0, "tinggi": 2.8, "turun": 26.0},
]
const GELOMBANG := {"ruas": 6, "di": 0.22, "jumlah": 3, "panjang": 16.0, "tinggi": 1.25}
const PANGKAT := 1.6

static func susun(lama: PackedVector3Array) -> Dictionary:
	var hasil := lama.slice(0, SAMBUNG + 1)
	var awal := lama[SAMBUNG]
	var akhir := lama[0]
	var arah_awal := _datar(lama[SAMBUNG] - lama[SAMBUNG - 1])
	var arah_akhir := _datar(lama[1] - lama[0])
	var sudut: Array[Vector2] = [Vector2(awal.x, awal.z)]
	var jari: Array[float] = [0.0]
	for s: Array in SUDUT:
		sudut.append(s[0])
		jari.append(s[1])
	sudut.append(Vector2(akhir.x, akhir.z))
	jari.append(0.0)
	var kasar := _lengkungkan(sudut, jari)
	var datar := _bagi(_sambung(_haluskan(_bagi(kasar, 1.0), arah_awal, arah_akhir), arah_awal, arah_akhir), JARAK_TITIK)
	var jauh := PackedFloat32Array([0.0])
	for i in range(1, datar.size()):
		jauh.append(jauh[i - 1] + datar[i].distance_to(datar[i - 1]))
	var kunci: Array[Vector2] = [Vector2(0.0, awal.y)]
	for t: Array in TINGGI:
		kunci.append(Vector2(jauh[_dekat(datar, sudut[t[0]].lerp(sudut[t[0] + 1], t[1]))], t[2]))
	var panjang := jauh[jauh.size() - 1]
	kunci.append(Vector2(panjang, akhir.y))
	var landai0 := (lama[SAMBUNG].y - lama[SAMBUNG - 1].y) / maxf(Vector2(lama[SAMBUNG].x - lama[SAMBUNG - 1].x, lama[SAMBUNG].z - lama[SAMBUNG - 1].z).length(), 0.01)
	var landai1 := (lama[1].y - lama[0].y) / maxf(Vector2(lama[1].x - lama[0].x, lama[1].z - lama[0].z).length(), 0.01)
	var bibir: Array[Dictionary] = []
	for l: Dictionary in LOMPATAN:
		var i := _dekat(datar, sudut[l["ruas"]].lerp(sudut[l["ruas"] + 1], l["di"]))
		bibir.append({"nama": l["nama"], "idx": SAMBUNG + i, "s": jauh[i], "naik": l["naik"], "tinggi": l["tinggi"], "turun": l["turun"]})
	var ombak := _dekat(datar, sudut[GELOMBANG["ruas"]].lerp(sudut[GELOMBANG["ruas"] + 1], GELOMBANG["di"]))
	var kemiringan := _kemiringan(kunci, landai0, landai1)
	for i in range(1, datar.size() - 1):
		var y := _tinggi(kunci, kemiringan, jauh[i])
		for b in bibir:
			y += _bentuk_lompatan(jauh[i] - float(b["s"]), b)
		y += _bentuk_gelombang(jauh[i] - jauh[ombak])
		hasil.append(Vector3(datar[i].x, y, datar[i].y))
	hasil.append(akhir)
	return {"titik": hasil, "bibir": bibir, "gelombang": SAMBUNG + ombak}

static func _datar(v: Vector3) -> Vector2:
	return Vector2(v.x, v.z).normalized()

static func _bentuk_lompatan(d: float, b: Dictionary) -> float:
	if d <= -float(b["naik"]) or d >= float(b["turun"]):
		return 0.0
	if d <= 0.0:
		return float(b["tinggi"]) * pow(1.0 + d / float(b["naik"]), PANGKAT)
	return float(b["tinggi"]) * (0.5 + 0.5 * cos(PI * d / float(b["turun"])))

static func _bentuk_gelombang(d: float) -> float:
	var panjang: float = GELOMBANG["panjang"]
	if d <= 0.0 or d >= panjang * float(GELOMBANG["jumlah"]):
		return 0.0
	return float(GELOMBANG["tinggi"]) * (0.5 - 0.5 * cos(TAU * d / panjang))

static func _dekat(garis: PackedVector2Array, p: Vector2) -> int:
	var terbaik := 0
	for i in garis.size():
		if garis[i].distance_squared_to(p) < garis[terbaik].distance_squared_to(p):
			terbaik = i
	return terbaik

static func _lengkungkan(sudut: Array[Vector2], jari: Array[float]) -> PackedVector2Array:
	var hasil := PackedVector2Array([sudut[0]])
	for i in range(1, sudut.size() - 1):
		var masuk := (sudut[i] - sudut[i - 1]).normalized()
		var keluar := (sudut[i + 1] - sudut[i]).normalized()
		var belok := masuk.angle_to(keluar)
		var singgung := jari[i] * tan(absf(belok) / 2.0)
		var ruang := minf(sudut[i].distance_to(sudut[i - 1]) * (0.85 if i == 1 else 0.5), sudut[i].distance_to(sudut[i + 1]) * (0.85 if i == sudut.size() - 2 else 0.5))
		var r := jari[i] * minf(1.0, ruang / maxf(singgung, 0.001))
		singgung = minf(singgung, ruang)
		var a := sudut[i] - masuk * singgung
		var sisi := Vector2(-masuk.y, masuk.x) * signf(belok)
		var pusat := a + sisi * r
		var n := maxi(4, int(ceil(absf(belok) * r)))
		for k in n + 1:
			hasil.append(pusat + (a - pusat).rotated(belok * float(k) / float(n)))
	hasil.append(sudut[sudut.size() - 1])
	return hasil

static func _bagi(garis: PackedVector2Array, langkah: float) -> PackedVector2Array:
	var total := 0.0
	for i in range(1, garis.size()):
		total += garis[i].distance_to(garis[i - 1])
	var n := maxi(1, roundi(total / langkah))
	var tiap := total / float(n)
	var hasil := PackedVector2Array([garis[0]])
	var sisa := tiap
	for i in range(1, garis.size()):
		var a := garis[i - 1]
		var ruas := a.distance_to(garis[i])
		var lewat := 0.0
		while ruas - lewat >= sisa and hasil.size() < n:
			lewat += sisa
			hasil.append(a.lerp(garis[i], lewat / ruas))
			sisa = tiap
		sisa -= ruas - lewat
	hasil.append(garis[garis.size() - 1])
	return hasil

static func _haluskan(garis: PackedVector2Array, arah_awal: Vector2, arah_akhir: Vector2) -> PackedVector2Array:
	var n := garis.size()
	var hasil := garis.duplicate()
	for ulang in 3:
		var lama := hasil.duplicate()
		for i in range(1, n - 1):
			var jumlah := Vector2.ZERO
			for k in range(-HALUS, HALUS + 1):
				var j := i + k
				if j < 0:
					jumlah += lama[0] + arah_awal * float(j)
				elif j >= n:
					jumlah += lama[n - 1] + arah_akhir * float(j - n + 1)
				else:
					jumlah += lama[j]
			hasil[i] = jumlah / float(HALUS * 2 + 1)
	return hasil

static func _sambung(garis: PackedVector2Array, arah_awal: Vector2, arah_akhir: Vector2) -> PackedVector2Array:
	var hasil := garis.duplicate()
	var n := garis.size() - 1
	var arah_a := (garis[PANJANG_SAMBUNG + 1] - garis[PANJANG_SAMBUNG - 1]).normalized()
	var arah_b := (garis[n - PANJANG_SAMBUNG + 1] - garis[n - PANJANG_SAMBUNG - 1]).normalized()
	for i in range(1, PANJANG_SAMBUNG):
		var u := float(i) / PANJANG_SAMBUNG
		hasil[i] = _hermit(garis[0], garis[PANJANG_SAMBUNG], arah_awal, arah_a, u)
		hasil[n - PANJANG_SAMBUNG + i] = _hermit(garis[n - PANJANG_SAMBUNG], garis[n], arah_b, arah_akhir, u)
	return hasil

static func _hermit(a: Vector2, b: Vector2, arah_a: Vector2, arah_b: Vector2, u: float) -> Vector2:
	var l := a.distance_to(b)
	return a.bezier_interpolate(a + arah_a * l / 3.0, b - arah_b * l / 3.0, b, u)

static func _kemiringan(kunci: Array[Vector2], awal: float, akhir: float) -> Array[float]:
	var hasil: Array[float] = [awal]
	for i in range(1, kunci.size() - 1):
		var h0 := kunci[i].x - kunci[i - 1].x
		var h1 := kunci[i + 1].x - kunci[i].x
		var d0 := (kunci[i].y - kunci[i - 1].y) / h0
		var d1 := (kunci[i + 1].y - kunci[i].y) / h1
		if d0 * d1 <= 0.0:
			hasil.append(0.0)
		else:
			var w0 := 2.0 * h1 + h0
			var w1 := h1 + 2.0 * h0
			hasil.append((w0 + w1) / (w0 / d0 + w1 / d1))
	hasil.append(akhir)
	return hasil

static func _tinggi(kunci: Array[Vector2], miring: Array[float], s: float) -> float:
	var i := 0
	while i < kunci.size() - 2 and s > kunci[i + 1].x:
		i += 1
	var h := kunci[i + 1].x - kunci[i].x
	var t := clampf((s - kunci[i].x) / h, 0.0, 1.0)
	var t2 := t * t
	var t3 := t2 * t
	return (2.0 * t3 - 3.0 * t2 + 1.0) * kunci[i].y + (t3 - 2.0 * t2 + t) * h * miring[i] + (3.0 * t2 - 2.0 * t3) * kunci[i + 1].y + (t3 - t2) * h * miring[i + 1]
