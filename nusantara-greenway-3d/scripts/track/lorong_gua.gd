class_name LorongGua
extends Node3D

const JARAK := 0.9
const LANTAI := 9
const LENGKUNG := 19
const KELING := LANTAI + LENGKUNG
const POTONG := 26
const RUANG_JALAN := 0.72
const JENDELA := 14
const BATU_RENDAH := 0.35
const BATU_TINGGI := 2.4
const TINGGI_KAMERA := 5.2

var kendali: Array = []
var s_kendali := PackedFloat32Array()
var jurang: Array[Vector3] = []
var pos := PackedVector3Array()
var arah := PackedVector3Array()
var lebar := PackedFloat32Array()
var tinggi := PackedFloat32Array()
var dalam := PackedFloat32Array()
var panjang := PackedFloat32Array()
var badan_tipis: StaticBody3D
var badan_atas: StaticBody3D
var total := 0.0
var lampu: Array[Dictionary] = []
var remang := Color(0.075, 0.08, 0.11)
var kisi: Array[PackedVector3Array] = []
var normal: Array[PackedVector3Array] = []
var pendar: Array[Dictionary] = []
var s_min := 0.0
var s_maks := 0.0
var terakhir := 0
var badan: StaticBody3D
var derau := FastNoiseLite.new()
var rng := RandomNumberGenerator.new()

func rancang(titik: Array, benih := 7) -> void:
	kendali = titik
	rng.seed = benih
	derau.seed = benih
	derau.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	derau.frequency = 0.16
	derau.fractal_octaves = 2
	pos.clear()
	s_kendali.clear()
	var kasar := PackedVector3Array()
	var u := PackedFloat32Array()
	var n := titik.size()
	for i in n - 1:
		var p0: Vector3 = titik[maxi(i - 1, 0)][0]
		var p1: Vector3 = titik[i][0]
		var p2: Vector3 = titik[i + 1][0]
		var p3: Vector3 = titik[mini(i + 2, n - 1)][0]
		for k in 16:
			var f := float(k) / 16.0
			kasar.append(p1.cubic_interpolate(p2, p0, p3, f))
			u.append(float(i) + f)
	kasar.append(titik[n - 1][0])
	u.append(float(n - 1))
	var jauh := PackedFloat32Array([0.0])
	for k in range(1, kasar.size()):
		jauh.append(jauh[k - 1] + kasar[k].distance_to(kasar[k - 1]))
	total = jauh[jauh.size() - 1]
	for i in n:
		s_kendali.append(jauh[mini(i * 16, jauh.size() - 1)])
	var banyak := ceili(total / JARAK)
	var m := 1
	for k in banyak + 1:
		var s := total * float(k) / float(banyak)
		while m < jauh.size() - 1 and jauh[m] < s:
			m += 1
		var f := clampf((s - jauh[m - 1]) / maxf(jauh[m] - jauh[m - 1], 0.0001), 0.0, 1.0)
		pos.append(kasar[m - 1].lerp(kasar[m], f))
		var v := lerpf(u[m - 1], u[m], f)
		var i := mini(int(v), n - 2)
		var g := smoothstep(0.0, 1.0, v - float(i))
		lebar.append(lerpf(titik[i][1], titik[i + 1][1], g))
		tinggi.append(lerpf(titik[i][2], titik[i + 1][2], g))
		panjang.append(s)
		dalam.append(0.0)
	for k in pos.size():
		var d := pos[mini(k + 1, pos.size() - 1)] - pos[maxi(k - 1, 0)]
		d.y = 0.0
		arah.append(d.normalized())
	s_min = 0.0
	s_maks = total

func gali(a: float, b: float, turun: float) -> void:
	jurang.append(Vector3(a, b, turun))
	for k in pos.size():
		if panjang[k] > a and panjang[k] < b:
			dalam[k] = turun

func _indeks(s: float) -> int:
	return clampi(int(s / total * float(pos.size() - 1)), 0, pos.size() - 2)

func _antara(isi: PackedFloat32Array, s: float) -> float:
	var k := _indeks(s)
	return lerpf(isi[k], isi[k + 1], clampf((s - panjang[k]) / maxf(panjang[k + 1] - panjang[k], 0.0001), 0.0, 1.0))

func titik(s: float, x := 0.0, naik := 0.0) -> Vector3:
	var k := _indeks(s)
	var f := clampf((s - panjang[k]) / maxf(panjang[k + 1] - panjang[k], 0.0001), 0.0, 1.0)
	return pos[k].lerp(pos[k + 1], f) + kanan(s) * x + Vector3.UP * naik

func maju(s: float) -> Vector3:
	var k := _indeks(s)
	return arah[k].lerp(arah[k + 1], clampf((s - panjang[k]) / maxf(panjang[k + 1] - panjang[k], 0.0001), 0.0, 1.0)).normalized()

func kanan(s: float) -> Vector3:
	return maju(s).cross(Vector3.UP).normalized()

func lebar_di(s: float) -> float:
	return _antara(lebar, s)

func tinggi_di(s: float) -> float:
	return _antara(tinggi, s)

func proyeksi(q: Vector3) -> Vector2:
	var hasil := _cari(q, maxi(terakhir - JENDELA, 0), mini(terakhir + JENDELA, pos.size() - 2))
	if absf(hasil.y) > lebar[terakhir] + 5.0:
		hasil = _cari(q, 0, pos.size() - 2)
	return hasil

func _cari(q: Vector3, dari: int, ke: int) -> Vector2:
	var terbaik := INF
	var hasil := Vector2.ZERO
	var d := Vector2(q.x, q.z)
	for k in range(dari, ke + 1):
		var a := Vector2(pos[k].x, pos[k].z)
		var ab := Vector2(pos[k + 1].x, pos[k + 1].z) - a
		var f := clampf((d - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var beda := d - (a + ab * f)
		var jauh := beda.length_squared()
		if jauh < terbaik:
			terbaik = jauh
			terakhir = k
			var sisi := signf(beda.dot(Vector2(-ab.y, ab.x)))
			hasil = Vector2(lerpf(panjang[k], panjang[k + 1], f), sqrt(jauh) * (sisi if sisi != 0.0 else 1.0))
	return hasil

func batasi(q: Vector3) -> Vector3:
	var p := proyeksi(q)
	var s := clampf(p.x, s_min, s_maks)
	var maks := lebar_di(s) * RUANG_JALAN
	var x := clampf(p.y, -maks, maks)
	var di_ujung := s != p.x or (p.x <= 0.001 or p.x >= total - 0.001)
	if not di_ujung and x == p.y:
		return q
	var t := titik(s, x)
	return Vector3(t.x, q.y, t.z)

func tambah_lampu(p: Vector3, warna: Color, jari: float, kuat := 1.0) -> void:
	lampu.append({"p": p, "warna": warna, "jari": jari, "kuat": kuat})

func tambah_pendar(p: Vector3, warna: Color, besar: float) -> void:
	pendar.append({"p": p, "warna": warna, "besar": besar})

func cahaya(p: Vector3, n: Vector3, daftar: Array) -> Color:
	var c := remang * (0.8 + 0.4 * n.y)
	for l: Dictionary in daftar:
		var d: Vector3 = (l["p"] as Vector3) - p
		var jauh := d.length()
		var jari: float = l["jari"]
		if jauh >= jari:
			continue
		var f := 1.0 - jauh / jari
		var w: Color = l["warna"]
		c += w.srgb_to_linear() * (f * f * float(l["kuat"]) * (0.3 + 0.7 * maxf(n.dot(d) / maxf(jauh, 0.01), 0.0)))
	return Color(minf(c.r, 1.0), minf(c.g, 1.0), minf(c.b, 1.0))

func lampu_dekat(p: Vector3, jauh: float) -> Array:
	return lampu.filter(func(l: Dictionary) -> bool: return (l["p"] as Vector3).distance_to(p) < jauh + float(l["jari"]))

func _cincin(k: int) -> PackedVector3Array:
	var hasil := PackedVector3Array()
	var w := lebar[k]
	var h := tinggi[k]
	var t := dalam[k]
	var kn := arah[k].cross(Vector3.UP).normalized()
	var alas := pos[k]
	var kasar := clampf(minf(w, h) * 0.17, 0.3, 1.5)
	for j in LANTAI:
		var f := float(j) / float(LANTAI)
		var x := lerpf(-w, w, f)
		var tepi := pow(absf(x) / w, 6.0)
		var p := alas + kn * x
		var y := derau.get_noise_2d(p.x * 2.2, p.z * 2.2) * lerpf(0.07, 0.3, tepi) + tepi * 0.45 - t
		if t > 0.0:
			y += derau.get_noise_2d(p.x, p.z) * 1.4
		hasil.append(p + Vector3.UP * y)
	for j in LENGKUNG:
		var a := PI * float(j) / float(LENGKUNG)
		var keluar := (kn * cos(a) + Vector3.UP * sin(a)).normalized()
		var p := alas + kn * w * cos(a) + Vector3.UP * (pow(sin(a), 0.72) * (h + t) - t)
		var g := derau.get_noise_3dv(p) * kasar + absf(derau.get_noise_3dv(p * 2.7)) * kasar * 0.45
		hasil.append(p + keluar * g * smoothstep(0.0, 0.25, sin(a) + 0.06))
	return hasil

func bangun_dinding(tutup_akhir := true, tutup_awal := true) -> void:
	kisi.clear()
	normal.clear()
	for k in pos.size():
		kisi.append(_cincin(k))
	for k in pos.size():
		var tengah := pos[k] + Vector3.UP * (tinggi[k] * 0.45 - dalam[k] * 0.5)
		var isi := PackedVector3Array()
		var a := kisi[maxi(k - 1, 0)]
		var b := kisi[mini(k + 1, kisi.size() - 1)]
		var c := kisi[k]
		for j in KELING:
			var n := (b[j] - a[j]).cross(c[(j + 1) % KELING] - c[(j + KELING - 1) % KELING]).normalized()
			if n.dot(tengah - c[j]) < 0.0:
				n = -n
			isi.append(n)
		normal.append(isi)
	badan = StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	add_child(badan)
	var dinding := StaticBody3D.new()
	dinding.collision_layer = BahanGua.LAPIS_DINDING
	dinding.set_collision_layer_value(Penghalang.LAPIS, true)
	dinding.collision_mask = 0
	add_child(dinding)
	var k0 := 0
	while k0 < kisi.size() - 1:
		var k1 := mini(k0 + POTONG, kisi.size() - 1)
		_potongan(k0, k1, dinding)
		k0 = k1
	if tutup_awal:
		_tutup(0)
	if tutup_akhir:
		_tutup(kisi.size() - 1)

func _potongan(k0: int, k1: int, dinding: StaticBody3D) -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var ix := PackedInt32Array()
	var pusat := pos[(k0 + k1) / 2]
	var dekat := lampu_dekat(pusat, float(POTONG) * JARAK * 0.5 + 16.0)
	for k in range(k0, k1 + 1):
		for j in KELING:
			v.append(kisi[k][j])
			n.append(normal[k][j])
			c.append(cahaya(kisi[k][j], normal[k][j], dekat))
	var muka_lantai := PackedVector3Array()
	var muka_dinding := PackedVector3Array()
	for k in k1 - k0:
		for j in KELING:
			var a := k * KELING + j
			var b := k * KELING + (j + 1) % KELING
			var e := a + KELING
			var f := b + KELING
			var seg := [a, b, e, b, f, e]
			var rata := n[a] + n[b] + n[e] + n[f]
			if (v[b] - v[a]).cross(v[e] - v[a]).dot(rata) > 0.0:
				seg = [a, e, b, b, e, f]
			for i: int in seg:
				ix.append(i)
				if j < LANTAI or j == KELING - 1:
					muka_lantai.append(v[i])
				if j >= LANTAI - 1:
					muka_dinding.append(v[i])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = v
	arr[Mesh.ARRAY_NORMAL] = n
	arr[Mesh.ARRAY_COLOR] = c
	arr[Mesh.ARRAY_INDEX] = ix
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	mesh.surface_set_material(0, BahanGua.batu())
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	_bentuk(badan, muka_lantai)
	_bentuk(dinding, muka_dinding)

func _bentuk(ke: StaticBody3D, muka: PackedVector3Array) -> void:
	var cs := CollisionShape3D.new()
	var bentuk := ConcavePolygonShape3D.new()
	bentuk.backface_collision = true
	bentuk.set_faces(muka)
	cs.shape = bentuk
	ke.add_child(cs)

func _tutup(k: int) -> void:
	var st := Rakit.baru()
	var tengah := pos[k] + Vector3.UP * tinggi[k] * 0.45
	var ke := arah[k] * (1.0 if k == 0 else -1.0)
	var gelap := cahaya(tengah, ke, lampu_dekat(tengah, 8.0))
	for j in KELING:
		Rakit.segi3(st, kisi[k][j], kisi[k][(j + 1) % KELING], tengah - ke * 1.5, ke, gelap)
	Rakit.pasang(self, st, BahanGua.batu()).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func pasang_batu(st: SurfaceTool, pahat := false, induk: Node3D = null) -> MeshInstance3D:
	st.index()
	var arr := st.commit_to_arrays()
	if arr.is_empty() or arr[Mesh.ARRAY_VERTEX] == null:
		return null
	var v: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	if v.is_empty():
		return null
	var n: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]
	var c: PackedColorArray = arr[Mesh.ARRAY_COLOR]
	var kotak := st.get_aabb()
	var dekat := lampu_dekat(kotak.get_center(), kotak.size.length() * 0.5)
	for i in v.size():
		if not n[i].is_finite() or n[i].length_squared() < 0.25:
			n[i] = Vector3.UP
		c[i] = cahaya(v[i], n[i], dekat) * c[i].clamp()
	arr[Mesh.ARRAY_COLOR] = c
	arr[Mesh.ARRAY_NORMAL] = n
	arr[Mesh.ARRAY_TEX_UV] = null
	var baru := ArrayMesh.new()
	baru.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	baru.surface_set_material(0, BahanGua.batu(pahat))
	var mi := MeshInstance3D.new()
	mi.mesh = baru
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	(induk if induk != null else self as Node3D).add_child(mi)
	if induk == null:
		_padatkan(v, arr[Mesh.ARRAY_INDEX], kotak)
	return mi

func _padatkan(v: PackedVector3Array, ix: PackedInt32Array, kotak: AABB) -> void:
	var ingat := terakhir
	_cari(kotak.get_center(), 0, pos.size() - 2)
	var jangkau := int(kotak.size.length() * 0.5 / JARAK) + 3
	var dari := maxi(terakhir - jangkau, 0)
	var ke := mini(terakhir + jangkau, pos.size() - 2)
	var alas_bawah := INF
	var alas_atas := -INF
	for k in range(dari, ke + 1):
		alas_bawah = minf(alas_bawah, pos[k].y)
		alas_atas = maxf(alas_atas, pos[k].y)
	var rendah := PackedVector3Array()
	var tinggi_batu := PackedVector3Array()
	for i in range(0, ix.size() - 2, 3):
		var a := v[ix[i]]
		var b := v[ix[i + 1]]
		var c := v[ix[i + 2]]
		var puncak := maxf(a.y, maxf(b.y, c.y))
		var kaki := minf(a.y, minf(b.y, c.y))
		if puncak <= alas_bawah + BATU_RENDAH or kaki >= alas_atas + TINGGI_KAMERA:
			continue
		var alas := alas_bawah
		if _bergantung(puncak - BATU_RENDAH, alas_bawah, alas_atas) or _bergantung(puncak - BATU_TINGGI, alas_bawah, alas_atas) or _bergantung(kaki - BATU_TINGGI, alas_bawah, alas_atas) or _bergantung(kaki - TINGGI_KAMERA, alas_bawah, alas_atas):
			_cari((a + b + c) / 3.0, dari, ke)
			alas = pos[terakhir].y
		if puncak > alas + BATU_RENDAH and kaki < alas + BATU_TINGGI:
			rendah.append(a)
			rendah.append(b)
			rendah.append(c)
		if puncak > alas + BATU_TINGGI and kaki < alas + TINGGI_KAMERA:
			tinggi_batu.append(a)
			tinggi_batu.append(b)
			tinggi_batu.append(c)
	Penghalang.muka(_tipis(), rendah)
	if badan_atas == null:
		badan_atas = Penghalang.badan(self, Penghalang.LAPIS_KAMERA)
	Penghalang.muka(badan_atas, tinggi_batu)
	terakhir = ingat

func _bergantung(ambang: float, bawah: float, atas: float) -> bool:
	return ambang > bawah - 0.001 and ambang < atas + 0.001

func _tipis() -> StaticBody3D:
	if badan_tipis == null:
		badan_tipis = Penghalang.badan(self)
	return badan_tipis

func gundukan(st: SurfaceTool, p: Vector3, jari: Vector3, padat := false) -> void:
	Rakit.gumpal(st, p, jari, Color.WHITE, rng, 6, 10)
	if padat:
		var cs := CollisionShape3D.new()
		var bola := CylinderShape3D.new()
		bola.radius = maxf(jari.x, jari.z) * 0.92
		bola.height = jari.y * 2.0
		cs.shape = bola
		cs.position = p
		badan.add_child(cs)

func runcing(st: SurfaceTool, p: Vector3, jari: float, tinggi_r: float, turun: bool) -> void:
	var t := Transform3D(Basis(Vector3.RIGHT, PI) if turun else Basis(), p)
	t.basis = Basis(Vector3(rng.randf_range(-1, 1), 0, rng.randf_range(-1, 1)).normalized(), rng.randf_range(0.0, 0.07)) * t.basis
	var profil := [Vector2(jari * 1.35, 0.0), Vector2(jari, tinggi_r * 0.12), Vector2(jari * 0.72, tinggi_r * 0.34), Vector2(jari * 0.5, tinggi_r * 0.58), Vector2(jari * 0.24, tinggi_r * 0.82), Vector2(0.0, tinggi_r)]
	Rakit.putar(st, t, profil, 9, Color.WHITE)

func tumbuhkan(dari: float, ke: float, rapat: float, langit := true, lantai := true) -> void:
	var s := dari
	while s < ke:
		var awal := s
		var st := Rakit.baru()
		while s < minf(awal + 22.0, ke):
			var k := _indeks(s)
			var h := tinggi[k]
			if langit:
				for i in 2:
					var j := LANTAI + rng.randi_range(4, LENGKUNG - 5)
					var jr := rng.randf_range(0.12, 0.34) * clampf(h / 6.0, 0.8, 1.9)
					runcing(st, kisi[k][j] + Vector3.UP * 0.35, jr, minf(jr * rng.randf_range(4.0, 7.5), h * 0.42), true)
			if lantai and dalam[k] <= 0.0:
				var sisi := -1.0 if rng.randf() < 0.5 else 1.0
				var x := sisi * lebar[k] * rng.randf_range(0.86, 0.98)
				var jr := rng.randf_range(0.18, 0.42)
				runcing(st, titik(panjang[k], x, -0.12), jr, jr * rng.randf_range(2.6, 5.0), false)
				if rng.randf() < 0.55:
					gundukan(st, titik(panjang[k] + rng.randf_range(-0.6, 0.6), -sisi * lebar[k] * rng.randf_range(0.88, 1.0), 0.15), Vector3(rng.randf_range(0.35, 0.8), rng.randf_range(0.3, 0.7), rng.randf_range(0.35, 0.8)))
			s += rapat * rng.randf_range(0.7, 1.3)
		pasang_batu(st)

func kristal(p: Vector3, tegak: Vector3, besar: float, warna: Color, jari := 0.0, kuat := 1.0, batang := 6) -> void:
	var st := Rakit.baru()
	var b := Basis(Quaternion(Vector3.UP, tegak.normalized())) if tegak.normalized().dot(Vector3.UP) > -0.999 else Basis(Vector3.RIGHT, PI)
	for i in batang:
		var sudut := TAU * float(i) / float(batang) + rng.randf_range(-0.4, 0.4)
		var condong := 0.0 if i == 0 else rng.randf_range(0.25, 0.75)
		var t := (1.0 if i == 0 else rng.randf_range(0.4, 0.8)) * besar
		var r := t * rng.randf_range(0.11, 0.17)
		var miring := Basis(Vector3(cos(sudut), 0, sin(sudut)), condong)
		var geser := Vector3(sin(sudut), 0, -cos(sudut)) * (0.0 if i == 0 else -besar * 0.12)
		_prisma(st, Transform3D(b * miring, p + b * geser), r, t)
	var mi := Rakit.pasang(self, st, BahanGua.kristal(warna))
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if tegak.normalized().y > 0.5 and besar > 1.2:
		var batas := p.y + 2.4
		Penghalang.muka(_tipis(), Penghalang.saring(mi.mesh.get_faces(), func(a: Vector3, d: Vector3, e: Vector3) -> bool: return minf(a.y, minf(d.y, e.y)) < batas))
	tambah_pendar(p + tegak.normalized() * besar * 0.45, warna, besar * 3.4)
	if jari > 0.0:
		tambah_lampu(p + tegak.normalized() * besar * 0.7, warna, jari, kuat)

func _prisma(st: SurfaceTool, t: Transform3D, r: float, h: float) -> void:
	for i in 6:
		var a0 := TAU * float(i) / 6.0
		var a1 := TAU * float(i + 1) / 6.0
		var d0 := Vector3(cos(a0), 0, sin(a0)) * r
		var d1 := Vector3(cos(a1), 0, sin(a1)) * r
		var luar := t.basis * (d0 + d1)
		var y := h * 0.76
		Rakit.segi4(st, t * (d0 * 0.8), t * (d1 * 0.8), t * (d1 + Vector3.UP * y), t * (d0 + Vector3.UP * y), luar, Color.WHITE, [Vector2(0, 0), Vector2(0, 0), Vector2(0, 0.76), Vector2(0, 0.76)])
		Rakit.segi3(st, t * (d0 + Vector3.UP * y), t * (d1 + Vector3.UP * y), t * (Vector3.UP * h), luar + t.basis.y * r, Color.WHITE, [Vector2(0, 0.76), Vector2(0, 0.76), Vector2(0, 1.0)])

func pasang_pendar() -> void:
	if pendar.is_empty():
		return
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	var q := QuadMesh.new()
	q.size = Vector2.ONE
	mm.mesh = q
	mm.instance_count = pendar.size()
	var kotak := AABB(pendar[0]["p"], Vector3.ZERO)
	for i in pendar.size():
		var d := pendar[i]
		mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * float(d["besar"])), d["p"]))
		mm.set_instance_color(i, d["warna"])
		kotak = kotak.expand(d["p"])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = BahanGua.pendar()
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.custom_aabb = kotak.grow(6.0)
	add_child(mmi)

func berkas_cahaya(p: Vector3, tinggi_b: float, jari: float, warna := BahanGua.SIANG, kuat := 0.8) -> void:
	var mi := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = jari * 0.45
	c.bottom_radius = jari
	c.height = tinggi_b
	c.radial_segments = 20
	c.rings = 1
	c.cap_top = false
	c.cap_bottom = false
	mi.mesh = c
	mi.material_override = BahanAlam.sinar(Color(warna, 0.3))
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = p + Vector3.UP * tinggi_b * 0.5
	add_child(mi)
	tambah_lampu(p + Vector3.UP * tinggi_b * 0.62, warna, tinggi_b * 1.35, kuat)
