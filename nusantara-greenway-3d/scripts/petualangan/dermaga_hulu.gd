class_name DermagaHulu
extends Node3D

const LEBAR_JALAN := 3.2
const PANJANG_DERMAGA := 6.5
const LEBAR_DERMAGA := 2.6
const TINGGI_DEK := 0.67
const PANGKAL_PAPAN := 0.41
const BAGIAN_TANJAK := 0.25
const TEBAL_PAPAN := 0.08
const JARAK_NAIK := 2.4
const JANGKAU_IDX := 40
const JANGKAU_LATIHAN := 14
const KAYU := Color("8a6239")
const KAYU_GELAP := Color("5e3f22")
const KAYU_TERANG := Color("a77c4c")
const BATU := Color("7d766a")
const JARAK_CABANG := 6.0
const GESER_CABANG := 7.0
const KUNING := Color("f2c230")

var rancangan: Dictionary = {}
var tengah := PackedVector3Array()
var setengah := PackedFloat32Array()
var muka_jalan := PackedVector3Array()
var alur: AlurSungai
var suar: Node3D
var waktu := 0.0

static func rancang(t: TrackBuilder, j: Jembatan) -> Dictionary:
	var g: Vector3 = JalurCandi.rancang(t)["gerbang"]
	var pusat_lengkung: Vector3 = j.penanda.get("pusat", Vector3.ZERO)
	var y := t.tanah_y()
	var terbaik := -1
	var jarak_min := INF
	for i in range(j.idx_lengkung, j.idx_lengkung + JANGKAU_IDX):
		var q := j.jalur_sungai[i]
		if Vector2(q.x - pusat_lengkung.x, q.z - pusat_lengkung.z).length() < 70.0:
			continue
		if t.jarak_bebas(q.x, q.z) < 45.0:
			continue
		var d := Vector2(q.x - g.x, q.z - g.z).length()
		if d < jarak_min:
			jarak_min = d
			terbaik = i
	var q := j.jalur_sungai[terbaik]
	var hilir := j.jalur_sungai[terbaik - 1] - j.jalur_sungai[terbaik + 1]
	hilir = Vector3(hilir.x, 0, hilir.z).normalized()
	var samping := hilir.cross(Vector3.UP).normalized()
	if samping.dot(g - q) < 0.0:
		samping = -samping
	var w: float = j.lebar_sungai[terbaik]
	var air_y := y + Jembatan.AIR_Y
	var tepi := Vector3(q.x, y, q.z) + samping * (w / 2.0)
	var darat := tepi + samping * 3.5
	var ujung := tepi - samping * PANJANG_DERMAGA
	var tambat := ujung - samping * 2.7
	tambat.y = air_y
	var rj := JalurCandi.rancang(t)
	var jalan_candi: PackedVector3Array = rj["jalan"]
	var masuk := g - jalan_candi[jalan_candi.size() - 3]
	masuk.y = 0.0
	masuk = masuk.normalized()
	var sisi_g := masuk.cross(Vector3.UP)
	var ke_darat := darat - g
	var tanda := -1.0 if ke_darat.dot(sisi_g) < 0.0 else 1.0
	var cabang := g + masuk * JARAK_CABANG
	var lewat := cabang + sisi_g * tanda * GESER_CABANG
	var kendali := lewat + sisi_g * tanda * 10.0 - masuk * 2.0
	var jalan := PackedVector3Array()
	jalan.append(Vector3(cabang.x, y + JalurCandi.TEBAL_JALAN, cabang.z))
	var pj := lewat.distance_to(darat) + 10.0
	var ruas := maxi(int(pj / 3.0), 6)
	for k in ruas + 1:
		var f := float(k) / float(ruas)
		var u := 1.0 - f
		var p := lewat * u * u + kendali * 2.0 * u * f + darat * f * f
		p.y = y + JalurCandi.TEBAL_JALAN
		jalan.append(p)
	return {
		"idx": terbaik,
		"gerbang": g,
		"cabang": Vector3(cabang.x, y, cabang.z),
		"masuk": masuk,
		"sisi": sisi_g * tanda,
		"tepi": tepi,
		"darat": darat,
		"ujung": ujung,
		"tambat": tambat,
		"hilir": hilir,
		"samping": samping,
		"air_y": air_y,
		"tanah_y": y,
		"jalan": jalan,
		"lebar_sungai": w,
	}

static func zona_bebas(t: TrackBuilder, j: Jembatan) -> Array:
	var r := rancang(t, j)
	var zona := []
	for q: Vector3 in r["jalan"]:
		zona.append(Vector3(q.x, q.z, 6.0))
	var d: Vector3 = r["darat"]
	zona.append(Vector3(d.x, d.z, 9.0))
	return zona

func bangun(t: TrackBuilder, j: Jembatan) -> void:
	rancangan = rancang(t, j)
	alur = AlurSungai.new(j, rancangan["air_y"])
	var jalan: PackedVector3Array = rancangan["jalan"]
	for q in jalan:
		tengah.append(q)
		setengah.append(LEBAR_JALAN / 2.0)
	var tepi: Vector3 = rancangan["tepi"]
	var ujung: Vector3 = rancangan["ujung"]
	tengah.append(tepi)
	setengah.append(LEBAR_DERMAGA / 2.0)
	tengah.append(ujung + (rancangan["samping"] as Vector3) * 0.5)
	setengah.append(LEBAR_DERMAGA / 2.0)
	var ubin := Rakit.baru()
	_bangun_jalan(ubin)
	var st := Rakit.baru()
	_bangun_dermaga(st)
	_bangun_pendopo(st, ubin)
	Rakit.pasang(self, ubin, BahanAlam.batu(0.92))
	Rakit.pasang(self, st, BahanAlam.kayu(0.9))
	_bangun_tabrakan()
	_bangun_papan()
	_bangun_petunjuk()
	_bangun_suar()

func _tanggul(p: Vector3) -> float:
	var g := alur.proyeksi(p, rancangan["idx"])
	return TepianSungai.tinggi_tepi(absf(g["lintang"]) - float(g["lebar"]) / 2.0)

func _di_jalan(p: Vector3, naik := 0.0) -> Vector3:
	return Vector3(p.x, float(rancangan["tanah_y"]) + maxf(JalurCandi.TEBAL_JALAN, _tanggul(p) + 0.03) + naik, p.z)

func _bangun_jalan(st: SurfaceTool) -> void:
	var titik := PackedVector3Array(rancangan["jalan"])
	var darat: Vector3 = rancangan["darat"]
	var ujung_jalan := darat - (rancangan["samping"] as Vector3) * 1.6
	titik.append(Vector3(ujung_jalan.x, titik[0].y, ujung_jalan.z))
	var w := LEBAR_JALAN / 2.0
	var lintang := [-w - 0.1, -w, -w / 2.0, 0.0, w / 2.0, w, w + 0.1]
	for k in titik.size() - 1:
		var a := titik[k]
		var c := titik[k + 1]
		var sa := Rakit.samping_jalan(titik, k)
		var sc := Rakit.samping_jalan(titik, k + 1)
		var pecah := maxi(int(ceil(a.distance_to(c) / 0.75)), 1) if c.distance_to(darat) < 9.0 else 1
		var warna := Color("8d7a5c") if k % 2 == 0 else Color("86735a")
		var lalu := PackedVector3Array()
		for u in pecah + 1:
			var f := float(u) / float(pecah)
			var baris := PackedVector3Array()
			for g: float in lintang:
				baris.append(_di_jalan(a.lerp(c, f) + sa.lerp(sc, f) * g))
			if u > 0:
				for j in range(1, 5):
					Rakit.segi4(st, lalu[j], lalu[j + 1], baris[j + 1], baris[j], Vector3.UP, warna)
					muka_jalan.append_array([lalu[j], lalu[j + 1], baris[j + 1], lalu[j], baris[j + 1], baris[j]])
				if k < titik.size() - 2:
					for j: int in [0, 6]:
						Rakit.balok(st, lalu[j] + Vector3.UP * 0.06, baris[j] + Vector3.UP * 0.06, 0.22, 0.16, BATU)
			lalu = baris
		if k % 3 == 1 and k < titik.size() - 2:
			var q := a + sa * (1.0 if k % 2 == 0 else -1.0) * (w + 0.9)
			q.y = float(rancangan["tanah_y"]) + maxf(_tanggul(q), 0.0)
			Rakit.balok(st, q + Vector3.DOWN * 0.1, q + Vector3.UP * 1.3, 0.12, 0.12, Color("b59a52"))
			Rakit.limas(st, Transform3D(Basis(), q + Vector3.UP * 1.3), Vector2(0.28, 0.28), Vector2(0.04, 0.04), 0.3, Color("7a3520"), true)

func _di_papan(f: float, turun := 0.0) -> Vector3:
	var awal := (rancangan["darat"] as Vector3) - (rancangan["samping"] as Vector3) * 1.2
	var p := awal.lerp(rancangan["ujung"], f)
	p.y = float(rancangan["tanah_y"]) + lerpf(PANGKAL_PAPAN, TINGGI_DEK, clampf(f / BAGIAN_TANJAK, 0.0, 1.0)) - turun
	return p

func _bangun_dermaga(st: SurfaceTool) -> void:
	var samping: Vector3 = rancangan["samping"]
	var hilir: Vector3 = rancangan["hilir"]
	var y: float = rancangan["tanah_y"]
	var air: float = rancangan["air_y"]
	var ujung: Vector3 = rancangan["ujung"]
	var b := basis_dermaga()
	var tanjak := _di_papan(BAGIAN_TANJAK) - _di_papan(0.0)
	var total := Vector2(tanjak.x, tanjak.z).length() / BAGIAN_TANJAK
	var miring := b * Basis(Vector3.RIGHT, -atan2(tanjak.y, Vector2(tanjak.x, tanjak.z).length()))
	var papan := int(total / 0.42)
	for k in papan:
		var f := (float(k) + 0.5) / float(papan)
		var alas := miring if f < BAGIAN_TANJAK else b
		var w := Color(KAYU if k % 3 != 0 else KAYU_TERANG)
		Rakit.kotak(st, Transform3D(alas * Basis(Vector3.UP, (float(k % 2) - 0.5) * 0.03), _di_papan(f) - alas.y * TEBAL_PAPAN / 2.0), Vector3(LEBAR_DERMAGA, TEBAL_PAPAN, 0.38), w)
	var dek_y := y + TINGGI_DEK
	for s: float in [-1.0, 1.0]:
		var geser := hilir * s * (LEBAR_DERMAGA / 2.0 - 0.28)
		Rakit.balok(st, _di_papan(0.02, TEBAL_PAPAN + 0.075) + geser, _di_papan(BAGIAN_TANJAK, TEBAL_PAPAN + 0.075) + geser, 0.12, 0.14, KAYU_GELAP, hilir)
		Rakit.balok(st, _di_papan(BAGIAN_TANJAK, TEBAL_PAPAN + 0.075) + geser, _di_papan(0.99, TEBAL_PAPAN + 0.075) + geser, 0.12, 0.14, KAYU_GELAP, hilir)
	for k in 5:
		var f := 0.3 + float(k) / 4.0 * 0.7
		var p := _di_papan(minf(f, 0.985))
		for s: float in [-1.0, 1.0]:
			var tiang := p + hilir * s * (LEBAR_DERMAGA / 2.0 + 0.05)
			Rakit.balok(st, Vector3(tiang.x, air - 1.2, tiang.z), Vector3(tiang.x, dek_y + 0.9, tiang.z), 0.16, 0.16, KAYU_GELAP)
		var palang := p + Vector3.DOWN * (TEBAL_PAPAN + 0.14 + 0.05)
		Rakit.balok(st, palang - hilir * (LEBAR_DERMAGA / 2.0 + 0.12), palang + hilir * (LEBAR_DERMAGA / 2.0 + 0.12), 0.1, 0.12, KAYU_GELAP, Vector3.UP)
	for s: float in [-1.0, 1.0]:
		var a := _di_papan(0.3) + hilir * s * (LEBAR_DERMAGA / 2.0 + 0.05)
		var c := ujung + hilir * s * (LEBAR_DERMAGA / 2.0 + 0.05)
		a.y = dek_y + 0.85
		c.y = dek_y + 0.85
		Rakit.balok(st, a, c, 0.08, 0.08, KAYU_TERANG, Vector3.UP)
	var tambat: Vector3 = rancangan["tambat"]
	var patok := ujung - samping * 0.2 + hilir * 1.6
	Rakit.balok(st, Vector3(patok.x, air - 0.8, patok.z), Vector3(patok.x, dek_y + 0.5, patok.z), 0.22, 0.22, KAYU_GELAP)
	Rakit.balok(st, Vector3(patok.x, dek_y + 0.35, patok.z), Vector3(tambat.x, air + 0.55, tambat.z) + hilir * 1.4, 0.035, 0.035, Color("d6c49a"), hilir)

func _bangun_pendopo(st: SurfaceTool, batu: SurfaceTool) -> void:
	var samping: Vector3 = rancangan["samping"]
	var hilir: Vector3 = rancangan["hilir"]
	var darat: Vector3 = rancangan["darat"]
	var y: float = rancangan["tanah_y"]
	var p := darat + samping * 1.6 - hilir * 4.5
	p.y = y
	var b := basis_dermaga()
	Rakit.kotak(batu, Transform3D(b, p + Vector3.UP * 0.2), Vector3(3.6, 0.4, 3.0), BATU)
	for sx: float in [-1.0, 1.0]:
		for sz: float in [-1.0, 1.0]:
			var q := p + b.x * sx * 1.5 + b.z * sz * 1.2
			Rakit.balok(st, q + Vector3.UP * 0.4, q + Vector3.UP * 2.6, 0.16, 0.16, KAYU_GELAP)
	var genteng := Rakit.baru()
	var warna := Color("9c4a2c")
	for i in 4:
		var datar := i % 2 == 0
		var tanda := 1.0 if i < 2 else -1.0
		var keluar := (b.z if datar else b.x) * tanda
		var lebar := (b.x if datar else b.z)
		var l := Vector2(2.3 if datar else 2.0, 2.0 if datar else 2.3)
		var dasar := p + Vector3.UP * 2.6 + keluar * l.y
		var puncak := p + Vector3.UP * 4.0 + keluar * 0.1
		var naik := dasar.distance_to(puncak)
		Rakit.segi4(genteng, dasar - lebar * l.x, dasar + lebar * l.x, puncak + lebar * 0.12, puncak - lebar * 0.12, keluar + Vector3.UP, warna, [Vector2(0, -l.x), Vector2(0, l.x), Vector2(naik, 0.12), Vector2(naik, -0.12)])
		Rakit.segi4(genteng, dasar - lebar * l.x, dasar + lebar * l.x, dasar + lebar * l.x + Vector3.DOWN * 0.1, dasar - lebar * l.x + Vector3.DOWN * 0.1, keluar, Color(warna.darkened(0.3), 0.1))
		for s: float in [-1.0, 1.0]:
			if datar:
				Rakit.tabung(genteng, [dasar + lebar * l.x * s, puncak + lebar * 0.1 * s], [0.075, 0.075], 6, Color(warna.darkened(0.2), 0.1))
	Rakit.kotak(genteng, Transform3D(b, p + Vector3.UP * 4.02), Vector3(0.3, 0.16, 0.3), Color(warna.darkened(0.25), 0.1))
	Rakit.segi4(genteng, p + b.x * 2.3 + b.z * 2.0 + Vector3.UP * 2.5, p - b.x * 2.3 + b.z * 2.0 + Vector3.UP * 2.5, p - b.x * 2.3 - b.z * 2.0 + Vector3.UP * 2.5, p + b.x * 2.3 - b.z * 2.0 + Vector3.UP * 2.5, Vector3.DOWN, Color(KAYU, 0.1))
	Rakit.pasang(self, genteng, BahanAlam.atap())
	Rakit.kotak(st, Transform3D(b, p + Vector3.UP * 0.85), Vector3(2.4, 0.1, 0.6), KAYU)

func _bangun_tabrakan() -> void:
	var badan := StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	add_child(badan)
	var b := basis_dermaga()
	for bagian: Vector2 in [Vector2(0.0, BAGIAN_TANJAK), Vector2(BAGIAN_TANJAK, 1.02)]:
		var a := _di_papan(bagian.x)
		var c := _di_papan(bagian.y)
		var arah := (c - a).normalized()
		var atas := arah.cross(b.x).normalized()
		var lantai := CollisionShape3D.new()
		var kotak := BoxShape3D.new()
		kotak.size = Vector3(LEBAR_DERMAGA, 0.2, a.distance_to(c))
		lantai.shape = kotak
		lantai.transform = Transform3D(Basis(b.x, atas, arah), (a + c) / 2.0 - atas * 0.1)
		badan.add_child(lantai)
	var jalan := CollisionShape3D.new()
	var bentuk := ConcavePolygonShape3D.new()
	bentuk.set_faces(muka_jalan)
	bentuk.backface_collision = true
	jalan.shape = bentuk
	badan.add_child(jalan)

func _bangun_papan() -> void:
	var samping: Vector3 = rancangan["samping"]
	var hilir: Vector3 = rancangan["hilir"]
	var darat: Vector3 = rancangan["darat"]
	var y: float = rancangan["tanah_y"]
	var q := darat + samping * 1.0 + hilir * (LEBAR_DERMAGA / 2.0 + 1.6)
	q.y = y
	var b := Basis(-samping.cross(Vector3.UP), Vector3.UP, samping)
	var lebar := JalurCandi.lebar_teks("DERMAGA HULU", 34, 0.01) + 0.5
	var st := Rakit.baru()
	for s: float in [-1.0, 1.0]:
		var tiang := q + b.x * s * (lebar / 2.0 - 0.2)
		Rakit.balok(st, tiang, tiang + Vector3.UP * 2.4, 0.12, 0.12, KAYU_GELAP)
	Rakit.kotak(st, Transform3D(b, q + Vector3.UP * 1.95), Vector3(lebar, 0.62, 0.1), Color("2f5d50"))
	Rakit.pasang(self, st, BahanAlam.kayu(0.9))
	for balik in [false, true]:
		var l := Label3D.new()
		l.text = "DERMAGA HULU"
		l.font_size = 34
		l.pixel_size = 0.01
		l.modulate = Color("f5f0dc")
		l.shaded = false
		l.double_sided = false
		var bb := b if not balik else b * Basis(Vector3.UP, PI)
		l.transform = Transform3D(bb, q + Vector3.UP * 1.95 + bb.z * 0.065)
		add_child(l)

func _bangun_petunjuk() -> void:
	var masuk: Vector3 = rancangan["masuk"]
	var sisi: Vector3 = rancangan["sisi"]
	var cabang: Vector3 = rancangan["cabang"]
	var y: float = rancangan["tanah_y"]
	var st := Rakit.baru()
	var tiang := cabang + masuk * 2.2 - sisi * 2.7
	tiang.y = y
	Rakit.balok(st, tiang, tiang + Vector3.UP * 2.7, 0.14, 0.14, KAYU_GELAP)
	var tulisan := "DERMAGA HULU"
	var lebar := JalurCandi.lebar_teks(tulisan, 30, 0.01) + 0.5
	var b := Basis(Vector3.UP.cross(masuk), Vector3.UP, masuk)
	var pusat := tiang + Vector3.UP * 2.15 + sisi * (lebar / 2.0 - 0.1)
	Rakit.kotak(st, Transform3D(b, pusat), Vector3(lebar, 0.55, 0.08), KUNING)
	var ujung := pusat + sisi * (lebar / 2.0)
	for k: float in [-1.0, 1.0]:
		var dpn := b.z * 0.041 * k
		Rakit.segi3(st, ujung + Vector3.UP * 0.42 + dpn, ujung + Vector3.DOWN * 0.42 + dpn, ujung + sisi * 0.5 + dpn, b.z * k, KUNING)
	Rakit.kotak(st, Transform3D(b, pusat + Vector3.UP * 0.34), Vector3(lebar + 0.06, 0.06, 0.12), KAYU_GELAP)
	Rakit.kotak(st, Transform3D(b, pusat + Vector3.DOWN * 0.34), Vector3(lebar + 0.06, 0.06, 0.12), KAYU_GELAP)
	var jalan: PackedVector3Array = rancangan["jalan"]
	var d := 0.0
	var berikut := 4.0
	for k in jalan.size() - 1:
		var a := jalan[k]
		var c := jalan[k + 1]
		var arah := c - a
		arah.y = 0.0
		var pj := arah.length()
		arah = arah.normalized()
		var sm := arah.cross(Vector3.UP)
		while berikut <= d + pj:
			var q := a + arah * (berikut - d)
			_panah_tanah(st, q, arah, sm)
			berikut += 6.0
		d += pj
	Rakit.pasang(self, st, BahanAlam.kayu(0.85, true))
	for balik in [false, true]:
		var l := Label3D.new()
		l.text = tulisan
		l.font_size = 30
		l.pixel_size = 0.01
		l.modulate = Color("3a2412")
		l.outline_size = 0
		l.shaded = false
		l.double_sided = false
		var bb := b if not balik else b * Basis(Vector3.UP, PI)
		l.transform = Transform3D(bb, pusat - sisi * 0.05 + bb.z * 0.05)
		add_child(l)

func _panah_tanah(st: SurfaceTool, q: Vector3, arah: Vector3, sm: Vector3) -> void:
	for s: float in [-1.0, 1.0]:
		var luar := q - arah * 0.75 + sm * s * 0.85
		var dalam := q - arah * 0.25 + sm * s * 0.85
		Rakit.segi4(st, _di_jalan(luar, 0.015), _di_jalan(dalam, 0.015), _di_jalan(q + arah * 0.5, 0.015), _di_jalan(q, 0.015), Vector3.UP, KUNING)

func titik_penunjuk(pos: Vector3) -> Vector3:
	var jalan: PackedVector3Array = rancangan["jalan"]
	var datar := Vector2(pos.x, pos.z)
	var terbaik := -1
	var jarak_min := INF
	for k in jalan.size():
		var d := datar.distance_to(Vector2(jalan[k].x, jalan[k].z))
		if d < jarak_min:
			jarak_min = d
			terbaik = k
	if jarak_min > LEBAR_JALAN * 1.5 and terbaik <= 1:
		return jalan[0]
	if jarak_min > 8.0:
		return jalan[terbaik]
	if terbaik + 2 < jalan.size():
		return jalan[terbaik + 2]
	return titik_naik()

func _bangun_suar() -> void:
	suar = Node3D.new()
	add_child(suar)
	var ujung: Vector3 = rancangan["ujung"]
	suar.global_position = Vector3(ujung.x, rancangan["tanah_y"] + TINGGI_DEK, ujung.z) + (rancangan["samping"] as Vector3) * 0.9
	Rakit.suar_tuju(suar, 0.0, 9.0, 0.0, Color(1.0, 0.84, 0.3))
	suar.visible = false

func basis_dermaga() -> Basis:
	var z := -(rancangan["samping"] as Vector3)
	return Basis(Vector3.UP.cross(z).normalized(), Vector3.UP, z)

func titik_naik() -> Vector3:
	var ujung: Vector3 = rancangan["ujung"]
	return Vector3(ujung.x, rancangan["tanah_y"] + TINGGI_DEK, ujung.z) + (rancangan["samping"] as Vector3) * 0.9

func dekat_naik(pos: Vector3) -> bool:
	var p := titik_naik()
	return Vector2(pos.x - p.x, pos.z - p.z).length() < JARAK_NAIK and absf(pos.y - p.y) < 1.5

func batasi(pos: Vector3) -> Vector3:
	var terdekat := Vector3.ZERO
	var jarak_min := INF
	var lebar := 1.0
	var datar := Vector2(pos.x, pos.z)
	for k in tengah.size() - 1:
		var a := Vector2(tengah[k].x, tengah[k].z)
		var b := Vector2(tengah[k + 1].x, tengah[k + 1].z)
		var ab := b - a
		var f := clampf((datar - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var q := a + ab * f
		var d := datar.distance_to(q)
		if d < jarak_min:
			jarak_min = d
			terdekat = Vector3(q.x, 0, q.y)
			lebar = lerpf(setengah[k], setengah[k + 1], f)
	var izin := maxf(lebar - 0.4, 0.1)
	if jarak_min <= izin:
		return pos
	var arah := Vector2(pos.x - terdekat.x, pos.z - terdekat.z).normalized()
	return Vector3(terdekat.x + arah.x * izin, pos.y, terdekat.z + arah.y * izin)

func tampilkan_suar(ya: bool) -> void:
	suar.visible = ya

func _process(dt: float) -> void:
	if suar != null and suar.visible:
		waktu += dt
		suar.scale = Vector3.ONE * (1.0 + sin(waktu * 3.0) * 0.06)
