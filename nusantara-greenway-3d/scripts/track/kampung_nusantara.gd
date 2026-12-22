class_name KampungNusantara
extends Node3D

const TAPAK := Vector2(2.55, 4.2)
const TURUN_JALAN := 2.35
const PINGGIR := 8.7
const AWAL := -36
const AKHIR := 118
const LANGKAH := 2
const LUNCUR := 14.0
const LINTANG_PAPAN := 9.5
const RUMAH := [
	{"rumah": "gadang", "pulau": "SUMATRA", "nama": "Rumah Gadang", "u": -9.0, "s": 21.0, "lirik": 24.0, "jari": 8.6, "besar": 1.0},
	{"rumah": "joglo", "pulau": "JAWA", "nama": "Joglo", "u": 7.5, "s": 19.5, "lirik": 24.0, "jari": 8.0, "besar": 1.0},
	{"rumah": "betang", "pulau": "KALIMANTAN", "nama": "Rumah Betang", "u": 24.5, "s": 22.5, "lirik": 24.0, "jari": 9.0, "besar": 1.0},
	{"rumah": "bali", "pulau": "BALI", "nama": "Gapura Candi Bentar", "u": 43.0, "s": 23.0, "lirik": 24.0, "jari": 8.4, "besar": 1.2},
	{"rumah": "tongkonan", "pulau": "SULAWESI", "nama": "Tongkonan", "u": 57.0, "s": 27.5, "lirik": 5.0, "jari": 8.0, "besar": 1.0},
	{"rumah": "niang", "pulau": "NUSA TENGGARA", "nama": "Mbaru Niang", "u": 70.0, "s": 29.0, "lirik": 24.0, "jari": 6.8, "besar": 1.0},
	{"rumah": "baileo", "pulau": "MALUKU", "nama": "Baileo", "u": 83.5, "s": 29.0, "lirik": 24.0, "jari": 7.6, "besar": 1.0},
	{"rumah": "honai", "pulau": "PAPUA", "nama": "Honai", "u": 98.0, "s": 27.5, "lirik": 24.0, "jari": 8.8, "besar": 1.2, "naik": 2.1},
]
const MASJID := Vector2(70.0, 52.0)
const GAPURA := -25
const LEBAR_GAPURA := 18.8

var trek: TrackBuilder
var dasar_y := 0.0
var pangkal := 0
var rumah: RumahAdat
var pusat := {}

func bangun(t: TrackBuilder, indeks: int, candi_bentar: Callable) -> void:
	trek = t
	dasar_y = t.tanah_y()
	pangkal = indeks
	name = "KampungNusantara"
	rumah = RumahAdat.new()
	_bangun_tanah()
	for r: Dictionary in RUMAH:
		var tempat := letak(r["u"], r["s"], r["lirik"], r["besar"])
		pusat[r["rumah"]] = tempat.origin
		if r["rumah"] == "bali":
			rumah.bali(tempat, candi_bentar)
		else:
			rumah.call(r["rumah"], tempat)
		_papan(r)
	rumah.masjid(letak(MASJID.x, MASJID.y, 30.0))
	_warung(letak(-23.0, 14.5, 14.0), "WARUNG KOPI", Color("2f6db5"))
	_warung(letak(107.0, 21.0, 20.0), "WARUNG MAKAN", Color("b9502a"))
	rumah.rangkiang(letak(-17.5, 21.0, 20.0))
	rumah.sumur(letak(14.5, 27.0, 10.0))
	rumah.perahu(letak(75.5, 26.5, -30.0))
	rumah.kayu_bakar(letak(88.5, 31.0, 10.0))
	_bangun_gapura()
	rumah.pasang(self)

func titik(u: float, s: float) -> Vector3:
	var x := float(pangkal) + u
	var i := floori(x)
	var n := trek.jumlah
	var a := trek.titik[posmod(i, n)] + trek.kanan(posmod(i, n)) * s
	var b := trek.titik[posmod(i + 1, n)] + trek.kanan(posmod(i + 1, n)) * s
	return a.lerp(b, x - float(i))

func garis(u: float) -> float:
	if u <= RUMAH[0]["u"]:
		return RUMAH[0]["s"]
	for i in RUMAH.size() - 1:
		var a: Dictionary = RUMAH[i]
		var b: Dictionary = RUMAH[i + 1]
		if u < b["u"]:
			return lerpf(a["s"], b["s"], smoothstep(a["u"], b["u"], u))
	return RUMAH[RUMAH.size() - 1]["s"]

func jalur(u: float) -> float:
	return maxf(11.6, garis(u) - 9.2)

func ujung_tapak(u: float) -> float:
	var masjid := MASJID.y + 9.0
	return lerpf(garis(u) + 9.5, masjid, 1.0 - smoothstep(8.0, 24.0, absf(u - MASJID.x)))

func tapak(u: float) -> float:
	return clampf(titik(u, 0.0).y - dasar_y - TURUN_JALAN, TAPAK.x, TAPAK.y)

func tinggi(u: float, s: float) -> float:
	var p := titik(u, s)
	var muka := tapak(u)
	for r: Dictionary in RUMAH:
		if absf(float(r["u"]) - u) < 16.0:
			var q: Vector3 = pusat[r["rumah"]]
			var d := Vector2(p.x - q.x, p.z - q.z).length() / float(r["jari"])
			muka = lerpf(muka, tapak(r["u"]) + float(r.get("naik", 0.0)), 1.0 - smoothstep(0.9, 1.5, d))
	var ujung := smoothstep(float(AWAL), float(AWAL) + 15.0, u) * (1.0 - smoothstep(float(AKHIR) - 15.0, float(AKHIR), u))
	var tepi := ujung_tapak(u)
	var rata := (1.0 - smoothstep(tepi, tepi + LUNCUR, s)) * ujung
	var y := lerpf(-0.14, muka, rata)
	var jalan := titik(u, 0.0).y - dasar_y - 0.55
	return dasar_y + minf(y, lerpf(jalan, maxf(jalan, muka), smoothstep(9.0, 17.0, s)))

func di_tanah(u: float, s: float) -> Vector3:
	var p := titik(u, s)
	return Vector3(p.x, tinggi(u, s), p.z)

func letak(u: float, s: float, lirik: float, besar := 1.0) -> Transform3D:
	var p := di_tanah(u, s)
	var v := titik(u - lirik, 0.0) - p
	return Transform3D(Basis(Vector3.UP, atan2(v.x, v.z)).scaled(Vector3.ONE * besar), p)

func di_tepi(indeks: int) -> bool:
	var u := indeks - pangkal
	return u > GAPURA - 6 and u < AKHIR - 6

func memuat(x: float, z: float) -> bool:
	var tengah := titik(41.0, 34.0)
	if Vector2(x - tengah.x, z - tengah.z).length() > 118.0:
		return false
	var terbaik := INF
	var u := 0
	for k in range(AWAL - 6, AKHIR + 7, 2):
		var p := trek.titik[posmod(pangkal + k, trek.jumlah)]
		var d := Vector2(x - p.x, z - p.z).length_squared()
		if d < terbaik:
			terbaik = d
			u = k
	var i := posmod(pangkal + u, trek.jumlah)
	var s := (Vector3(x, 0, z) - trek.titik[i]).dot(trek.kanan(i))
	return u > AWAL + 6 and u < AKHIR - 6 and s > 0.0 and s < ujung_tapak(float(u)) + 5.0

func tanaman() -> Dictionary:
	var hasil := {"kelapa": [], "pisang": [], "rindang": []}
	var susun := {
		"kelapa": [[-19.0, 30.0], [-1.0, 33.0], [2.5, 36.0], [15.0, 34.5], [33.0, 35.0], [36.0, 38.5], [48.0, 42.5], [59.0, 45.0], [88.0, 48.0], [104.0, 40.0], [-30.0, 22.0]],
		"pisang": [[-2.0, 24.5], [-0.5, 27.0], [15.0, 21.0], [17.0, 30.5], [33.0, 26.5], [34.5, 29.0], [47.5, 33.0], [60.5, 38.5], [75.0, 40.0], [88.5, 40.5], [103.5, 30.0], [-15.0, 28.0]],
		"rindang": [[-12.0, 48.0], [8.0, 47.0], [27.0, 50.0], [44.0, 56.0], [100.0, 55.0], [-24.0, 36.0]],
	}
	var acak := RandomNumberGenerator.new()
	acak.seed = 1945
	for jenis: String in susun:
		for q: Array in susun[jenis]:
			var s := acak.randf_range(0.9, 1.12)
			var p := di_tanah(q[0], q[1])
			hasil[jenis].append(Transform3D(Basis(Vector3.UP, acak.randf() * TAU).scaled(Vector3(s, s, s)), p + Vector3.DOWN * 0.15))
	return hasil

func _irisan(u: float) -> PackedFloat32Array:
	var j := jalur(u)
	var tepi := ujung_tapak(u)
	var hasil := PackedFloat32Array([PINGGIR, lerpf(PINGGIR, j - 1.9, 0.5), j - 1.9, j - 1.1, j + 1.1, j + 1.9])
	for k in range(1, 8):
		hasil.append(lerpf(j + 1.9, tepi, float(k) / 7.0))
	for k in range(1, 6):
		hasil.append(tepi + (LUNCUR + 0.4) * float(k) / 5.0)
	return hasil

func _kering(p: Vector3, u: float, s: float) -> float:
	var kuat := 1.0 - smoothstep(1.2, 1.8, absf(s - jalur(u)))
	kuat *= smoothstep(-30.0, -24.0, u) * (1.0 - smoothstep(106.0, 112.0, u))
	for r: Dictionary in RUMAH:
		var q: Vector3 = pusat[r["rumah"]]
		var d := Vector2(p.x - q.x, p.z - q.z).length() / float(r["jari"])
		kuat = maxf(kuat, 0.95 * (1.0 - smoothstep(0.62, 1.12, d)))
	return kuat

func _bangun_tanah() -> void:
	for r: Dictionary in RUMAH:
		pusat[r["rumah"]] = titik(r["u"], r["s"])
	var muka := PackedVector3Array()
	var warna := PackedColorArray()
	var kolom := (AKHIR - AWAL) / LANGKAH + 1
	var baris := 0
	for c in kolom:
		var u := float(AWAL + c * LANGKAH)
		var irisan := _irisan(u)
		baris = irisan.size()
		for s in irisan:
			var p := di_tanah(u, s)
			muka.append(p)
			warna.append(Color(1, 1, 1, 1.0 - _kering(p, u, s)))
	var normal := PackedVector3Array()
	var urut := PackedInt32Array()
	for c in kolom:
		for b in baris:
			var du := muka[mini(c + 1, kolom - 1) * baris + b] - muka[maxi(c - 1, 0) * baris + b]
			var ds := muka[c * baris + mini(b + 1, baris - 1)] - muka[c * baris + maxi(b - 1, 0)]
			normal.append(ds.cross(du).normalized())
			if c < kolom - 1 and b < baris - 1:
				var a := c * baris + b
				urut.append_array([a, a + baris, a + 1, a + 1, a + baris, a + baris + 1])
	var isi := []
	isi.resize(Mesh.ARRAY_MAX)
	isi[Mesh.ARRAY_VERTEX] = muka
	isi[Mesh.ARRAY_NORMAL] = normal
	isi[Mesh.ARRAY_COLOR] = warna
	isi[Mesh.ARRAY_INDEX] = urut
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, isi)
	var mi := MeshInstance3D.new()
	mi.name = "Tanah"
	mi.mesh = mesh
	mi.material_override = BahanAlam.rumput()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _papan(r: Dictionary) -> void:
	var u: float = r["u"] - (float(r["s"]) / LINTANG_PAPAN - 1.0) * 5.0
	var p := titik(u, LINTANG_PAPAN)
	var v := titik(u - 24.0, 0.0) - p
	var t := Transform3D(Basis(Vector3.UP, atan2(v.x, v.z)), p + Vector3.UP * TrackBuilder.TINGGI_DINDING)
	var lebar := clampf(JalurCandi.lebar_teks(r["pulau"], 72, 0.8 / 72.0) + 0.6, 3.6, 5.2)
	rumah.papan(t, lebar)
	_teks(r["pulau"], t * Transform3D(Basis(), Vector3(0, 0.98, 0.13)), 0.8, lebar - 0.45, Color("7a1f14"), 90.0)
	_teks(r["nama"], t * Transform3D(Basis(), Vector3(0, 0.42, 0.13)), 0.42, lebar - 0.45, Color("3b2412"), 55.0)

func _teks(teks: String, t: Transform3D, tinggi_huruf: float, lebar: float, warna: Color, jauh: float) -> void:
	var l := Label3D.new()
	l.text = teks
	l.font_size = 72
	l.pixel_size = tinggi_huruf / 72.0
	var panjang := JalurCandi.lebar_teks(teks, 72, l.pixel_size)
	if panjang > lebar:
		l.pixel_size *= lebar / panjang
	l.modulate = warna
	l.outline_size = 0
	l.double_sided = false
	l.shaded = false
	l.visibility_range_end = jauh
	l.transform = t
	add_child(l)

func _warung(t: Transform3D, nama: String, terpal: Color) -> void:
	rumah.warung(t, terpal)
	_teks(nama, t * Transform3D(Basis(), Vector3(0, 3.2, 2.05)), 0.62, 2.9, Color("b91c1c"), 70.0)

func _bangun_gapura() -> void:
	var i := posmod(pangkal + GAPURA, trek.jumlah)
	var k := trek.kanan(i)
	var t := Transform3D(Basis(k, Vector3.UP, k.cross(Vector3.UP)), trek.titik[i])
	rumah.gapura(t, LEBAR_GAPURA, 13.6)
	_teks("KAMPUNG NUSANTARA", t * Transform3D(Basis(), Vector3(0, 7.42, 0.3)), 1.5, 12.6, Color("7a1f14"), 170.0)
