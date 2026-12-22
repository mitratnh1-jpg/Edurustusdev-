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

var trek: TrackBuilder
var rancangan: Dictionary = {}
var tengah: PackedVector3Array = PackedVector3Array()
var setengah: PackedFloat32Array = PackedFloat32Array()
var sudah_sampai := false
var pemain: Node3D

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
	var ruas := maxi(int(panjang / 3.0), 8)
	for k in ruas + 1:
		var f := float(k) / float(ruas)
		var q := awal_jalan.lerp(gerbang, f)
		q += samping * sin(f * TAU) * 7.0 * sin(f * PI)
		q.y = y_tanah + TEBAL_JALAN
		jalan.append(q)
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
		"gerbang": gerbang,
		"candi": candi,
	}

static func zona_bebas(t: TrackBuilder) -> Array:
	var r := rancang(t)
	var zona := []
	var jalan: PackedVector3Array = r["jalan"]
	for k in range(0, jalan.size(), 2):
		zona.append(Vector3(jalan[k].x, jalan[k].z, 7.0))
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
		setengah.append(LEBAR_JALAN / 2.0)
	var st := Rakit.baru()
	_bangun_pelataran(st)
	_bangun_tangga(st)
	_bangun_jalan(st)
	_bangun_pagar(st)
	_bangun_gerbang(st, lingkungan)
	Rakit.pasang(self, st, BahanAlam.batu(0.92, true))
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
	var w := LEBAR_JALAN / 2.0
	for k in titik.size() - 1:
		var a := titik[k]
		var c := titik[k + 1]
		var sa := Rakit.samping_jalan(titik, k)
		var sc := Rakit.samping_jalan(titik, k + 1)
		var warna := Color("8a8274") if k % 2 == 0 else Color("837b6e")
		Rakit.segi4(st, a - sa * w, a + sa * w, c + sc * w, c - sc * w, Vector3.UP, warna)
		for s: float in [-1.0, 1.0]:
			Rakit.balok(st, a + sa * s * (w + 0.1) + Vector3.UP * 0.05, c + sc * s * (w + 0.1) + Vector3.UP * 0.05, 0.22, 0.16, BATU_GELAP)

func _bangun_pagar(st: SurfaceTool) -> void:
	var jalan: PackedVector3Array = rancangan["jalan"]
	var jarak_tiang := 2.6
	var ofs := LEBAR_JALAN / 2.0 + 0.55
	var ruas := jalan.size() - 2
	for s: float in [-1.0, 1.0]:
		var sisa := 0.0
		for k in ruas:
			var a := jalan[k] + Rakit.samping_jalan(jalan, k) * s * ofs
			var c := jalan[k + 1] + Rakit.samping_jalan(jalan, k + 1) * s * ofs
			var arah := c - a
			arah.y = 0.0
			var pj := arah.length()
			arah = arah.normalized()
			var ujung := arah * 0.035
			for tinggi_palang: float in [0.45, 0.85]:
				Rakit.balok(st, a - ujung + Vector3.UP * tinggi_palang, c + ujung + Vector3.UP * tinggi_palang, 0.07, 0.07, BAMBU)
			var d := sisa
			while d < pj:
				var q := a + arah * d
				Rakit.balok(st, q, q + Vector3.UP * 1.05, 0.1, 0.1, BAMBU_GELAP)
				d += jarak_tiang
			sisa = d - pj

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

func _bangun_lentera() -> void:
	var jalan: PackedVector3Array = rancangan["jalan"]
	var bahan := StandardMaterial3D.new()
	bahan.albedo_color = Color("ffd58a")
	bahan.emission_enabled = true
	bahan.emission = Color("ffb84d")
	bahan.emission_energy_multiplier = 1.6
	var st := Rakit.baru()
	var cahaya := Rakit.baru()
	for k in range(2, jalan.size() - 2, 4):
		var a := jalan[k]
		var arah := jalan[k + 1] - a
		arah.y = 0.0
		var sm := arah.normalized().cross(Vector3.UP)
		var s := 1.0 if (k / 4) % 2 == 0 else -1.0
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
	add_child(badan)
	var basis_tangga := Basis(Vector3.UP.cross(keluar), Vector3.UP, keluar)
	var anak: int = rancangan["anak"]
	KarakterJalan.tandai_tangga(badan, Transform3D(basis_tangga, a1), w * 2.0, PIJAK, (y_jalan - y_tanah) / float(anak), anak, 0.045)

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

func titik_turun() -> Vector3:
	var awal: Vector3 = rancangan["awal"]
	return Vector3(awal.x, rancangan["jalan_y"], awal.z) + (rancangan["keluar"] as Vector3) * 0.3

func kemajuan(pos: Vector3) -> float:
	var g: Vector3 = rancangan["gerbang"]
	var b: Vector3 = rancangan["bawah"]
	var total := Vector2(g.x - b.x, g.z - b.z).length()
	return clampf(1.0 - Vector2(g.x - pos.x, g.z - pos.z).length() / maxf(total, 1.0), 0.0, 1.0)

func _physics_process(_dt: float) -> void:
	if sudah_sampai or pemain == null:
		return
	var g: Vector3 = rancangan["gerbang"]
	if Vector2(pemain.global_position.x - g.x, pemain.global_position.z - g.z).length() < 3.2:
		sudah_sampai = true
		sampai_gerbang.emit()
