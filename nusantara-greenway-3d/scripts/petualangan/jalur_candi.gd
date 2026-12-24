class_name JalurCandi
extends Node3D

signal sampai_gerbang

const JARAK_GERBANG := 96.0
const TEBAL_JALAN := 0.02
const LEBAR_JALAN := 3.4
const LEBAR_TANGGA := 2.8
const TINGGI_ANAK := 0.24
const PIJAK := 0.42
const BATU := Color("777064")
const BATU_GELAP := Color("5c564d")
const BATU_TERANG := Color("8e8679")
const BAMBU := Color("b59a52")
const BAMBU_GELAP := Color("8a7238")
const GESER_JALAN := 12.0
const BUKIT := [0.17, 0.33, 0.42, 0.555]
const TINGGI_BUKIT := 2.7
const CABANG := Vector2(0.545, 0.73)
const JEMBATAN := Vector2(0.27, 0.73)
const GESER_CABANG := 6.6
const TINGGI_JEMBATAN := 1.15
const HALAMAN := Vector2(0.885, 0.972)
const LEBAR_HALAMAN := 9.4
const JARAK_PINTU := 0.85
const LEBAR_CABANG := 2.5
const GULING := [0.225, 0.285]
const CELAH_GULING := 1.7
const PISAH_PAGAR := 4.4

var trek: TrackBuilder
var rancangan: Dictionary = {}
var tengah: PackedVector3Array = PackedVector3Array()
var setengah: PackedFloat32Array = PackedFloat32Array()
var sudah_sampai := false
var pemain: Node3D
var terbuka := true
var daun_pintu: Array[Node3D] = []
var cabang_tengah := PackedVector3Array()
var muka_jalan := PackedVector3Array()
var muka_pagar := PackedVector3Array()
var jembatan: JembatanGoyang

static func tinggi_bukit(f: float) -> float:
	return TINGGI_BUKIT * smoothstep(BUKIT[0], BUKIT[1], f) * (1.0 - smoothstep(BUKIT[2], BUKIT[3], f))

static func lebar_di(f: float) -> float:
	var masuk := smoothstep(HALAMAN.x - 0.012, HALAMAN.x, f) * (1.0 - smoothstep(HALAMAN.y, HALAMAN.y + 0.012, f))
	return lerpf(LEBAR_JALAN, LEBAR_HALAMAN, masuk)

static func panjang_garis(garis: PackedVector3Array) -> PackedFloat32Array:
	var hasil := PackedFloat32Array([0.0])
	for k in range(1, garis.size()):
		hasil.append(hasil[k - 1] + Vector2(garis[k].x - garis[k - 1].x, garis[k].z - garis[k - 1].z).length())
	return hasil

static func proyeksi(garis: PackedVector3Array, panjang: PackedFloat32Array, x: float, z: float) -> Vector3:
	var hasil := Vector3(0, INF, 0)
	var d := Vector2(x, z)
	for k in garis.size() - 1:
		var a := Vector2(garis[k].x, garis[k].z)
		var ab := Vector2(garis[k + 1].x, garis[k + 1].z) - a
		var f := clampf((d - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var beda := d - a - ab * f
		var jarak := beda.length()
		if jarak < hasil.y:
			hasil = Vector3(lerpf(panjang[k], panjang[k + 1], f), jarak, jarak * signf(ab.x * beda.y - ab.y * beda.x))
	return hasil

static func titik_garis(garis: PackedVector3Array, panjang: PackedFloat32Array, s: float) -> Vector3:
	for k in range(1, garis.size()):
		if panjang[k] >= s:
			return garis[k - 1].lerp(garis[k], clampf((s - panjang[k - 1]) / maxf(panjang[k] - panjang[k - 1], 0.001), 0.0, 1.0))
	return garis[garis.size() - 1]

static func rancang(t: TrackBuilder) -> Dictionary:
	var sudut := EnvironmentBuilder.SUDUT_CANDI
	var candi := Vector3(cos(sudut), 0, sin(sudut)) * EnvironmentBuilder.RADIUS_CANDI
	var terbaik := 0
	var selisih := INF
	for i in t.jumlah:
		if t.di_jembatan(i, 6):
			continue
		var d := absf(angle_difference(atan2(t.titik[i].z, t.titik[i].x), sudut))
		if d < selisih:
			selisih = d
			terbaik = i
	var p := t.titik[terbaik]
	var maju := t.teruskan(terbaik)
	maju = Vector3(maju.x, 0, maju.z).normalized()
	var kanan := t.kanan(terbaik)
	var radial := Vector3(p.x, 0, p.z).normalized()
	var sisi := 1.0 if kanan.dot(radial) > 0.0 else -1.0
	var keluar := kanan * sisi
	var tepi_dinding := TrackBuilder.LEBAR / 2.0 + 0.5
	var y_jalan := p.y
	var y_tanah := t.tanah_y()
	var turun := y_jalan - y_tanah
	var anak := maxi(int(ceil(turun / TINGGI_ANAK)), 2)
	var panjang_tangga := float(anak) * PIJAK
	var awal := p + keluar * (tepi_dinding + 0.95)
	var atas := p + keluar * (tepi_dinding + 3.0)
	var bawah := atas + keluar * panjang_tangga
	bawah.y = y_tanah
	var datar_bawah := Vector3(bawah.x, 0, bawah.z)
	var gerbang := candi + (datar_bawah - candi).normalized() * JARAK_GERBANG
	gerbang.y = y_tanah
	var jalan := PackedVector3Array()
	var arah := (gerbang - bawah)
	arah.y = 0.0
	var panjang := arah.length()
	arah = arah.normalized()
	var samping := arah.cross(Vector3.UP)
	var awal_jalan := bawah + keluar * 3.0
	awal_jalan.y = y_tanah
	var ruas := maxi(int(panjang / 1.6), 8)
	for k in ruas + 1:
		var f := float(k) / float(ruas)
		var q := awal_jalan.lerp(gerbang, f)
		q += samping * sin(f * TAU) * GESER_JALAN * sin(f * PI)
		jalan.append(q)
	var jauh := panjang_garis(jalan)
	var total := jauh[jauh.size() - 1]
	var lebar := PackedFloat32Array()
	for k in jalan.size():
		var f := jauh[k] / total
		jalan[k].y = y_tanah + TEBAL_JALAN + tinggi_bukit(f)
		lebar.append(lebar_di(f))
	var cabang := PackedVector3Array()
	for k in 25:
		var u := float(k) / 24.0
		var s := lerpf(CABANG.x, CABANG.y, u) * total
		var p0 := titik_garis(jalan, jauh, s)
		var maju_jalan := titik_garis(jalan, jauh, s + 1.0) - titik_garis(jalan, jauh, s - 1.0)
		maju_jalan.y = 0.0
		var naik := smoothstep(0.0, JEMBATAN.x, u) * (1.0 - smoothstep(JEMBATAN.y, 1.0, u))
		var q := p0 + maju_jalan.normalized().cross(Vector3.UP) * GESER_CABANG * naik
		q.y = maxf(p0.y, y_tanah + TEBAL_JALAN + TINGGI_JEMBATAN * naik) + 0.014
		cabang.append(q)
	return {
		"idx": terbaik,
		"jalan_y": y_jalan,
		"tanah_y": y_tanah,
		"keluar": keluar,
		"maju": maju,
		"parkir": p + keluar * 3.8,
		"awal": awal,
		"atas": atas,
		"bawah": bawah,
		"anak": anak,
		"jalan": jalan,
		"panjang": jauh,
		"total": total,
		"lebar": lebar,
		"cabang": cabang,
		"gerbang": gerbang,
		"candi": candi,
	}

static func zona_bebas(t: TrackBuilder) -> Array:
	var r := rancang(t)
	var zona := []
	var jalan: PackedVector3Array = r["jalan"]
	for k in range(0, jalan.size(), 5):
		zona.append(Vector3(jalan[k].x, jalan[k].z, 25.0))
	var b: Vector3 = r["bawah"]
	zona.append(Vector3(b.x, b.z, 6.0))
	var g: Vector3 = r["gerbang"]
	zona.append(Vector3(g.x, g.z, 10.0))
	return zona

func bangun(t: TrackBuilder, lingkungan: EnvironmentBuilder) -> void:
	trek = t
	rancangan = rancang(t)
	var awal: Vector3 = rancangan["awal"]
	var atas: Vector3 = rancangan["atas"]
	var bawah: Vector3 = rancangan["bawah"]
	var jalan: PackedVector3Array = rancangan["jalan"]
	tengah.append(awal)
	setengah.append(1.7)
	tengah.append(atas)
	setengah.append(LEBAR_TANGGA / 2.0)
	tengah.append(bawah)
	setengah.append(LEBAR_TANGGA / 2.0)
	for q in jalan:
		tengah.append(q)
		setengah.append(rancangan["lebar"][setengah.size() - 3] / 2.0)
	cabang_tengah = rancangan["cabang"]
	var st := Rakit.baru()
	_bangun_pelataran(st)
	_bangun_tangga(st)
	_bangun_jalan(st)
	_bangun_pagar(st)
	_bangun_gerbang(st, lingkungan)
	_bangun_pintu()
	MeshJauh.siapkan(Rakit.pasang(self, st, BahanAlam.batu(0.92, true)))
	_bangun_lentera()
	_bangun_papan()
	_bangun_tabrakan()

func _bangun_pelataran(st: SurfaceTool) -> void:
	var keluar: Vector3 = rancangan["keluar"]
	var maju: Vector3 = rancangan["maju"]
	var y_jalan: float = rancangan["jalan_y"]
	var y_tanah: float = rancangan["tanah_y"]
	var p: Vector3 = trek.titik[rancangan["idx"]]
	var b := Basis(maju, Vector3.UP, maju.cross(Vector3.UP))
	if b.determinant() < 0.0:
		b = Basis(-maju, Vector3.UP, -maju.cross(Vector3.UP))
	var dalam := TrackBuilder.LEBAR / 2.0 + 0.65
	var luar: float = (rancangan["atas"] as Vector3).distance_to(Vector3(p.x, (rancangan["atas"] as Vector3).y, p.z))
	var pusat := p + keluar * (dalam + luar) / 2.0
	var tinggi := y_jalan - y_tanah + 0.3
	Rakit.kotak(st, Transform3D(b, Vector3(pusat.x, y_tanah - 0.3 + tinggi / 2.0 - 0.04, pusat.z)), Vector3(3.8, tinggi, luar - dalam), BATU_GELAP)
	Rakit.kotak(st, Transform3D(b, Vector3(pusat.x, y_jalan - 0.02, pusat.z)), Vector3(4.0, 0.08, luar - dalam + 0.1), BATU_TERANG)
	for s: float in [-1.0, 1.0]:
		var tiang := pusat + maju * s * 1.95
		Rakit.kotak(st, Transform3D(b, Vector3(tiang.x, y_jalan + 0.45, tiang.z)), Vector3(0.18, 0.9, luar - dalam), BATU)

func _bangun_tangga(st: SurfaceTool) -> void:
	var keluar: Vector3 = rancangan["keluar"]
	var maju: Vector3 = rancangan["maju"]
	var atas: Vector3 = rancangan["atas"]
	var anak: int = rancangan["anak"]
	var y_jalan: float = rancangan["jalan_y"]
	var y_tanah: float = rancangan["tanah_y"]
	var b := Basis(maju, Vector3.UP, maju.cross(Vector3.UP))
	if b.determinant() < 0.0:
		b = Basis(-maju, Vector3.UP, -maju.cross(Vector3.UP))
	var turun := (y_jalan - y_tanah) / float(anak)
	for k in anak:
		var puncak := y_jalan - turun * float(k + 1)
		var c := atas + keluar * PIJAK * (float(k) + 0.5)
		var h := puncak - y_tanah + 0.3
		Rakit.kotak(st, Transform3D(b, Vector3(c.x, y_tanah - 0.3 + h / 2.0, c.z)), Vector3(LEBAR_TANGGA, h, PIJAK + 0.01), BATU if k % 2 == 0 else BATU_GELAP)
		Rakit.kotak(st, Transform3D(b, Vector3(c.x, puncak + 0.02, c.z - 0.0)), Vector3(LEBAR_TANGGA + 0.04, 0.05, PIJAK * 0.94), BATU_TERANG)
		for s: float in [-1.0, 1.0]:
			var tepi := c + maju * s * (LEBAR_TANGGA / 2.0 + 0.12)
			Rakit.kotak(st, Transform3D(b, Vector3(tepi.x, y_tanah - 0.3 + (h + 0.55) / 2.0, tepi.z)), Vector3(0.24, h + 0.55, PIJAK + 0.01), BATU_GELAP)

func _bangun_jalan(st: SurfaceTool) -> void:
	var jalan: PackedVector3Array = rancangan["jalan"]
	var bawah: Vector3 = rancangan["bawah"]
	var titik := PackedVector3Array([bawah + Vector3.UP * TEBAL_JALAN])
	titik.append_array(jalan)
	var lebar := PackedFloat32Array([LEBAR_JALAN])
	lebar.append_array(rancangan["lebar"])
	var panjang := PackedFloat32Array([0.0])
	panjang.append_array(rancangan["panjang"])
	for k in titik.size() - 1:
		var sela := float(panjang[k]) / float(rancangan["total"])
		var sisi_buka := 1.0 if sela > CABANG.x - 0.02 and sela < CABANG.y + 0.005 else 0.0
		_ruas_jalan(st, titik, lebar, k, sisi_buka)
	var lebar_cabang := PackedFloat32Array()
	lebar_cabang.resize(cabang_tengah.size())
	lebar_cabang.fill(LEBAR_CABANG)
	var titik_jembatan := PackedVector3Array()
	for k in cabang_tengah.size() - 1:
		var u := (float(k) + 0.5) / float(cabang_tengah.size() - 1)
		if u < JEMBATAN.x or u > JEMBATAN.y:
			_ruas_jalan(st, cabang_tengah, lebar_cabang, k, 0.0 if u > 0.13 and u < 0.87 else 2.0)
		else:
			if titik_jembatan.is_empty():
				titik_jembatan.append(cabang_tengah[k])
			titik_jembatan.append(cabang_tengah[k + 1])
	jembatan = JembatanGoyang.new()
	add_child(jembatan)
	jembatan.bangun(self, titik_jembatan)
	muka_jalan.append_array(jembatan.muka())

func _ruas_jalan(st: SurfaceTool, titik: PackedVector3Array, lebar: PackedFloat32Array, k: int, buka: float) -> void:
	var a := titik[k]
	var c := titik[k + 1]
	var sa := Rakit.samping_jalan(titik, k)
	var sc := Rakit.samping_jalan(titik, k + 1)
	var wa := lebar[k] / 2.0
	var wc := lebar[k + 1] / 2.0
	var naik := (c - a).cross(sa).normalized()
	if naik.y < 0.0:
		naik = -naik
	var warna := Color("8a8274") if (k / 2) % 2 == 0 else Color("837b6e")
	Rakit.segi4(st, a - sa * wa, a + sa * wa, c + sc * wc, c - sc * wc, naik, warna)
	muka_jalan.append_array([a - sa * (wa + 0.3), a + sa * (wa + 0.3), c + sc * (wc + 0.3), a - sa * (wa + 0.3), c + sc * (wc + 0.3), c - sc * (wc + 0.3)])
	if buka >= 2.0:
		return
	for s: float in [-1.0, 1.0]:
		if s == buka:
			continue
		var a_tepi := a + sa * s * (wa + 0.1)
		var c_tepi := c + sc * s * (wc + 0.1)
		Rakit.balok(st, a_tepi + Vector3.UP * 0.05, c_tepi + Vector3.UP * 0.05, 0.22, 0.16, BATU_GELAP)
		Rakit.segi4(st, a_tepi + Vector3.DOWN * 0.4, a_tepi, c_tepi, c_tepi + Vector3.DOWN * 0.4, sa * s, BATU_GELAP)

func _bangun_pagar(st: SurfaceTool) -> void:
	var jalan: PackedVector3Array = rancangan["jalan"]
	var lebar: PackedFloat32Array = rancangan["lebar"]
	var panjang: PackedFloat32Array = rancangan["panjang"]
	var total: float = rancangan["total"]
	for s: float in [-1.0, 1.0]:
		var sisa := 0.0
		var terpasang := false
		for k in jalan.size() - 2:
			var tengah_s := (panjang[k] + panjang[k + 1]) / 2.0
			var f := tengah_s / total
			var a := jalan[k] + Rakit.samping_jalan(jalan, k) * s * (lebar[k] / 2.0 + 0.55)
			var c := jalan[k + 1] + Rakit.samping_jalan(jalan, k + 1) * s * (lebar[k + 1] / 2.0 + 0.55)
			if f > HALAMAN.x - 0.014:
				_tembok_halaman(st, a, c, k)
				continue
			var buka := s > 0.0 and f > CABANG.x - 0.012 and f < CABANG.y + 0.012 and _pisah_cabang((f - CABANG.x) / (CABANG.y - CABANG.x)) < PISAH_PAGAR
			for g: float in GULING:
				buka = buka or absf(tengah_s - g * total) < CELAH_GULING
			if buka:
				if terpasang:
					_tiang_pagar(st, a)
				sisa = 0.0
				terpasang = false
				continue
			sisa = _pagar_bambu(st, a, c, sisa)
			terpasang = true
	var n := cabang_tengah.size() - 1
	for s: float in [-1.0, 1.0]:
		var sisa := 0.0
		var terpasang := false
		for k in n:
			var u := (float(k) + 0.5) / float(n)
			if u > JEMBATAN.x and u < JEMBATAN.y or _pisah_cabang(u) < (PISAH_PAGAR if s < 0.0 else 1.1):
				if terpasang:
					_tiang_pagar(st, cabang_tengah[k] + Rakit.samping_jalan(cabang_tengah, k) * s * (LEBAR_CABANG / 2.0 + 0.2))
				sisa = 0.0
				terpasang = false
				continue
			terpasang = true
			var geser := s * (LEBAR_CABANG / 2.0 + 0.2)
			sisa = _pagar_bambu(st, cabang_tengah[k] + Rakit.samping_jalan(cabang_tengah, k) * geser, cabang_tengah[k + 1] + Rakit.samping_jalan(cabang_tengah, k + 1) * geser, sisa)

static func _pisah_cabang(u: float) -> float:
	return GESER_CABANG * smoothstep(0.0, JEMBATAN.x, u) * (1.0 - smoothstep(JEMBATAN.y, 1.0, u))

func _pagar_bambu(st: SurfaceTool, a: Vector3, c: Vector3, sisa: float) -> float:
	var arah := c - a
	var pj := arah.length()
	arah = arah.normalized()
	var ujung := arah * 0.035
	Penghalang.dinding(muka_pagar, a, c, 0.1, 1.05)
	for tinggi_palang: float in [0.45, 0.85]:
		Rakit.balok(st, a - ujung + Vector3.UP * tinggi_palang, c + ujung + Vector3.UP * tinggi_palang, 0.07, 0.07, Color(BAMBU, 0.95))
	var d := sisa
	while d < pj:
		_tiang_pagar(st, a + arah * d)
		d += 2.6
	return d - pj

func _tiang_pagar(st: SurfaceTool, q: Vector3) -> void:
	Rakit.balok(st, q - Vector3.UP * 0.25, q + Vector3.UP * 1.05, 0.1, 0.1, Color(BAMBU_GELAP, 0.95))

func _tembok_halaman(st: SurfaceTool, a: Vector3, c: Vector3, k: int) -> void:
	var z := (c - a).normalized()
	var b := Basis(Vector3.UP.cross(z).normalized(), Vector3.UP, z)
	var tengah := (a + c) / 2.0
	var pj := a.distance_to(c) + 0.12
	Penghalang.dinding(muka_pagar, a, c, 0.6, 1.0)
	Rakit.kotak(st, Transform3D(b, tengah + Vector3.UP * 0.4), Vector3(0.42, 0.95, pj), Color(BATU, 0.5))
	Rakit.kotak(st, Transform3D(b, tengah + Vector3.UP * 0.93), Vector3(0.6, 0.14, pj), BATU_TERANG)
	if k % 3 == 0:
		Rakit.kotak(st, Transform3D(b, a + Vector3.UP * 0.58), Vector3(0.6, 1.3, 0.6), BATU_GELAP)
		Rakit.putar(st, Transform3D(b, a + Vector3.UP * 1.22), [Vector2(0.3, 0), Vector2(0.32, 0.08), Vector2(0.24, 0.14), Vector2(0.27, 0.3), Vector2(0.18, 0.46), Vector2(0.05, 0.52), Vector2(0.04, 0.72), Vector2(0, 0.75)], 10, BATU)

func _bangun_gerbang(st: SurfaceTool, lingkungan: EnvironmentBuilder) -> void:
	var g: Vector3 = rancangan["gerbang"]
	var jalan: PackedVector3Array = rancangan["jalan"]
	var arah := g - jalan[jalan.size() - 3]
	arah.y = 0.0
	arah = arah.normalized()
	var sm := arah.cross(Vector3.UP)
	var tepi := LEBAR_JALAN / 2.0 + 0.4
	for s: float in [-1.0, 1.0]:
		var x := sm * s
		var b := Basis(x, Vector3.UP, x.cross(Vector3.UP))
		if lingkungan != null:
			lingkungan._candi_bentar(st, Transform3D(b, g + x * tepi + Vector3.DOWN * 0.3))
	rancangan["arah_gerbang"] = arah

func _bangun_pintu() -> void:
	var g: Vector3 = rancangan["gerbang"]
	var arah: Vector3 = rancangan["arah_gerbang"]
	var samping := arah.cross(Vector3.UP)
	var lebar := LEBAR_JALAN / 2.0 + 0.36
	for s: float in [-1.0, 1.0]:
		var engsel := Node3D.new()
		engsel.transform = Transform3D(Basis(samping * -s, Vector3.UP, (samping * -s).cross(Vector3.UP)), g + samping * s * lebar)
		add_child(engsel)
		var kayu := Rakit.baru()
		Rakit.kotak(kayu, Transform3D(Basis(), Vector3(lebar / 2.0, 1.4, 0)), Vector3(lebar - 0.04, 2.7, 0.14), Color("6b3a22"))
		for y: float in [0.22, 1.4, 2.58]:
			Rakit.kotak(kayu, Transform3D(Basis(), Vector3(lebar / 2.0, y, 0)), Vector3(lebar - 0.02, 0.2, 0.22), Color("4a2616"))
		for x: float in [0.12, lebar - 0.14]:
			Rakit.kotak(kayu, Transform3D(Basis(), Vector3(x, 1.4, 0)), Vector3(0.2, 2.72, 0.22), Color("4a2616"))
		for y: float in [0.8, 2.0]:
			Rakit.kotak(kayu, Transform3D(Basis(Vector3.BACK, PI / 4.0), Vector3(lebar / 2.0, y, 0)), Vector3(0.52, 0.52, 0.2), Color("c9a24a"))
			Rakit.kotak(kayu, Transform3D(Basis(Vector3.BACK, PI / 4.0), Vector3(lebar / 2.0, y, 0)), Vector3(0.3, 0.3, 0.26), Color("8a2f1f"))
		Rakit.pasang(engsel, kayu, BahanAlam.kayu(0.8))
		Penghalang.kotak(Penghalang.badan(engsel), Transform3D(Basis(), Vector3(lebar / 2.0, 1.4, 0)), Vector3(lebar - 0.02, 2.7, 0.2))
		daun_pintu.append(engsel)
	rancangan["basis_pintu"] = [daun_pintu[0].basis, daun_pintu[1].basis]
	atur_pintu(true, 0.0)

func atur_pintu(buka: bool, lama := 1.8) -> void:
	terbuka = buka
	for i in daun_pintu.size():
		var tutup: Basis = rancangan["basis_pintu"][i]
		var sudut := 1.62 * (1.0 if i == 0 else -1.0)
		var tujuan := Quaternion(Basis(Vector3.UP, sudut) * tutup) if buka else Quaternion(tutup)
		if lama <= 0.0 or not is_inside_tree():
			daun_pintu[i].quaternion = tujuan
			continue
		create_tween().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT).tween_property(daun_pintu[i], "quaternion", tujuan, lama)

func _bangun_lentera() -> void:
	var jalan: PackedVector3Array = rancangan["jalan"]
	var bahan := StandardMaterial3D.new()
	bahan.albedo_color = Color("ffd58a")
	bahan.emission_enabled = true
	bahan.emission = Color("ffb84d")
	bahan.emission_energy_multiplier = 1.6
	var st := Rakit.baru()
	var cahaya := Rakit.baru()
	var urut := 0
	for k in range(4, jalan.size() - 2, 7):
		var f := float(rancangan["panjang"][k]) / float(rancangan["total"])
		if f > CABANG.x - 0.03 and f < CABANG.y + 0.02 or f > HALAMAN.x - 0.02:
			continue
		urut += 1
		var a := jalan[k]
		var arah := jalan[k + 1] - a
		arah.y = 0.0
		var sm := arah.normalized().cross(Vector3.UP)
		var s := 1.0 if urut % 2 == 0 else -1.0
		var q := a + sm * s * (LEBAR_JALAN / 2.0 + 1.15)
		var b := Basis()
		Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 0.3), Vector3(0.6, 0.6, 0.6), BATU_GELAP)
		Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 0.85), Vector3(0.26, 0.5, 0.26), BATU)
		Rakit.limas(st, Transform3D(b, q + Vector3.UP * 1.45), Vector2(0.42, 0.42), Vector2(0.05, 0.05), 0.4, BATU_GELAP, true)
		Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 1.25), Vector3(0.5, 0.06, 0.5), BATU)
		Rakit.kotak(cahaya, Transform3D(b, q + Vector3.UP * 1.36), Vector3(0.34, 0.16, 0.34), Color.WHITE)
	Rakit.pasang(self, st, BahanAlam.batu(0.9))
	var mi := Rakit.pasang(self, cahaya, bahan)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _bangun_papan() -> void:
	var bawah: Vector3 = rancangan["bawah"]
	var keluar: Vector3 = rancangan["keluar"]
	var maju: Vector3 = rancangan["maju"]
	var z := -keluar
	var b := Basis(Vector3.UP.cross(z), Vector3.UP, z)
	var lebar_papan := lebar_teks("CANDI BOROBUDUR", 34, 0.01) + 0.5
	var sisi := maju * (LEBAR_TANGGA / 2.0 + 0.9 + lebar_papan / 2.0)
	var q := bawah + keluar * 2.2 + sisi
	q.y = rancangan["tanah_y"]
	var st := Rakit.baru()
	for s: float in [-1.0, 1.0]:
		var tiang := q + b.x * s * (lebar_papan / 2.0 - 0.2)
		Rakit.balok(st, tiang, tiang + Vector3.UP * 2.5, 0.12, 0.12, Color("6b4a2b"))
	Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 2.05), Vector3(lebar_papan, 0.66, 0.1), Color("6e4a2b"))
	Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 2.42), Vector3(lebar_papan + 0.16, 0.08, 0.16), Color("4a3220"))
	Rakit.pasang(self, st, BahanAlam.kayu(0.9))
	_label_dua_muka("CANDI BOROBUDUR", 34, Color("fff3d6"), 0, b, q + Vector3.UP * 2.05, 0.065)
	var g: Vector3 = rancangan["gerbang"]
	var arah: Vector3 = rancangan.get("arah_gerbang", Vector3.FORWARD)
	var bg := Basis(arah.cross(Vector3.UP), Vector3.UP, -arah)
	var celah := (LEBAR_JALAN / 2.0 + 0.4) * 2.0
	var lebar_gapura := minf(lebar_teks("KAWASAN CANDI", 40, 0.01) + 0.4, celah - 0.3)
	var pg := Rakit.baru()
	var tinggi := 4.3
	for s: float in [-1.0, 1.0]:
		var ujung := g + bg.x * s * (lebar_gapura / 2.0 - 0.15)
		Rakit.balok(pg, ujung + Vector3.UP * (tinggi + 0.3), ujung + Vector3.UP * (tinggi + 1.4), 0.04, 0.04, Color("3b2a1a"))
	Rakit.kotak(pg, Transform3D(bg, g + Vector3.UP * tinggi), Vector3(lebar_gapura, 0.74, 0.1), Color("5a2e1c"))
	Rakit.kotak(pg, Transform3D(bg, g + Vector3.UP * (tinggi + 0.34)), Vector3(lebar_gapura + 0.1, 0.07, 0.14), Color("c9a24a"))
	Rakit.kotak(pg, Transform3D(bg, g + Vector3.UP * (tinggi - 0.34)), Vector3(lebar_gapura + 0.1, 0.07, 0.14), Color("c9a24a"))
	Rakit.balok(pg, g + bg.x * (-celah / 2.0) + Vector3.UP * (tinggi + 1.4), g + bg.x * (celah / 2.0) + Vector3.UP * (tinggi + 1.4), 0.07, 0.07, Color("3b2a1a"), Vector3.UP)
	Rakit.pasang(self, pg, BahanAlam.kayu(0.9))
	_label_dua_muka("KAWASAN CANDI", 40, Color("fde68a"), 6, bg, g + Vector3.UP * tinggi, 0.065)

static func lebar_teks(teks: String, ukuran: int, piksel: float) -> float:
	var f := ThemeDB.fallback_font
	if f == null:
		return teks.length() * ukuran * 0.62 * piksel
	return f.get_string_size(teks, HORIZONTAL_ALIGNMENT_LEFT, -1, ukuran).x * piksel

func _label_dua_muka(teks: String, ukuran: int, warna: Color, garis: int, b: Basis, pos: Vector3, maju_teks: float) -> void:
	for balik in [false, true]:
		var l := Label3D.new()
		l.text = teks
		l.font_size = ukuran
		l.pixel_size = 0.01
		l.modulate = warna
		l.outline_size = garis
		l.outline_modulate = Color("2a1a10")
		l.shaded = false
		l.double_sided = false
		l.name = "Papan" + ("B" if balik else "A")
		var bb := b if not balik else b * Basis(Vector3.UP, PI)
		l.transform = Transform3D(bb, pos + bb.z * maju_teks)
		add_child(l)

func _bangun_tabrakan() -> void:
	var keluar: Vector3 = rancangan["keluar"]
	var maju: Vector3 = rancangan["maju"]
	var awal: Vector3 = rancangan["awal"]
	var atas: Vector3 = rancangan["atas"]
	var bawah: Vector3 = rancangan["bawah"]
	var y_jalan: float = rancangan["jalan_y"]
	var y_tanah: float = rancangan["tanah_y"]
	var segi := PackedVector3Array()
	var w := 2.2
	var a0 := Vector3(awal.x, y_jalan, awal.z) - keluar * 0.6
	var a1 := Vector3(atas.x, y_jalan, atas.z)
	var b1 := Vector3(bawah.x, y_tanah + 0.05, bawah.z)
	for pasang in [[a0, a1], [a1, b1]]:
		var p: Vector3 = pasang[0]
		var q: Vector3 = pasang[1]
		segi.append_array([p - maju * w, q - maju * w, p + maju * w, p + maju * w, q - maju * w, q + maju * w])
	var bentuk := ConcavePolygonShape3D.new()
	bentuk.set_faces(segi)
	bentuk.backface_collision = true
	var badan := StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	var cs := CollisionShape3D.new()
	cs.shape = bentuk
	badan.add_child(cs)
	var lantai := CollisionShape3D.new()
	var bidang := WorldBoundaryShape3D.new()
	bidang.plane = Plane(Vector3.UP, y_tanah + 0.01)
	lantai.shape = bidang
	badan.add_child(lantai)
	var alas := CollisionShape3D.new()
	var bentuk_jalan := ConcavePolygonShape3D.new()
	bentuk_jalan.set_faces(muka_jalan)
	bentuk_jalan.backface_collision = true
	alas.shape = bentuk_jalan
	badan.add_child(alas)
	add_child(badan)
	_bangun_penghalang(badan)
	var basis_tangga := Basis(Vector3.UP.cross(keluar), Vector3.UP, keluar)
	var anak: int = rancangan["anak"]
	KarakterJalan.tandai_tangga(badan, Transform3D(basis_tangga, a1), w * 2.0, PIJAK, (y_jalan - y_tanah) / float(anak), anak, 0.045)

func _bangun_penghalang(badan: StaticBody3D) -> void:
	var tipis := Penghalang.badan(self)
	Penghalang.muka(tipis, muka_pagar)
	for p in jembatan.tiang():
		Penghalang.tabung(tipis, p, 0.15, 1.35)
	var g: Vector3 = rancangan["gerbang"]
	var sm: Vector3 = (rancangan["arah_gerbang"] as Vector3).cross(Vector3.UP)
	for s: float in [-1.0, 1.0]:
		var x := sm * s
		var t := Transform3D(Basis(x, Vector3.UP, x.cross(Vector3.UP)), g + x * (LEBAR_JALAN / 2.0 + 0.4) + Vector3.DOWN * 0.3)
		Penghalang.kotak(badan, t.translated_local(Vector3(2.3, 0.5, 0)), Vector3(4.6, 1.0, 4.0))
		Penghalang.kotak(badan, t.translated_local(Vector3(2.1, 4.0, 0)), Vector3(4.2, 6.0, 3.44))

func batasi(pos: Vector3) -> Vector3:
	var hasil := _jepit(pos)
	if not terbuka:
		var g: Vector3 = rancangan["gerbang"]
		var arah: Vector3 = rancangan["arah_gerbang"]
		var lewat := (hasil - g).dot(arah) + JARAK_PINTU
		if lewat > 0.0 and lewat < 8.0:
			hasil -= arah * lewat
	return hasil

func _jepit(pos: Vector3) -> Vector3:
	var datar := Vector2(pos.x, pos.z)
	var lebih := INF
	var hasil := pos
	for garis: PackedVector3Array in [tengah, cabang_tengah]:
		for k in garis.size() - 1:
			var a := Vector2(garis[k].x, garis[k].z)
			var b := Vector2(garis[k + 1].x, garis[k + 1].z)
			var ab := b - a
			var f := clampf((datar - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
			var q := a + ab * f
			var lebar := lerpf(setengah[k], setengah[k + 1], f) if garis == tengah else LEBAR_CABANG / 2.0
			var izin := maxf(lebar - 0.4, 0.1)
			var d := datar.distance_to(q)
			if d <= izin:
				return pos
			if d - izin < lebih:
				lebih = d - izin
				var arah := (datar - q) / d
				hasil = Vector3(q.x + arah.x * izin, pos.y, q.y + arah.y * izin)
	return hasil

func titik_turun() -> Vector3:
	var awal: Vector3 = rancangan["awal"]
	return Vector3(awal.x, rancangan["jalan_y"], awal.z) + (rancangan["keluar"] as Vector3) * 0.3

func kemajuan(pos: Vector3) -> float:
	var g: Vector3 = rancangan["gerbang"]
	var b: Vector3 = rancangan["bawah"]
	var total := Vector2(g.x - b.x, g.z - b.z).length()
	return clampf(1.0 - Vector2(g.x - pos.x, g.z - pos.z).length() / maxf(total, 1.0), 0.0, 1.0)

func _physics_process(_dt: float) -> void:
	if sudah_sampai or pemain == null or not terbuka:
		return
	var g: Vector3 = rancangan["gerbang"]
	if Vector2(pemain.global_position.x - g.x, pemain.global_position.z - g.z).length() < 3.2:
		sudah_sampai = true
		sampai_gerbang.emit()
