class_name Rakit
extends RefCounted

const SIKU_HALUS := 0.72
const TERANG_TAJUK := Vector2(0.5, 1.12)
const URUT_SEGI := [0, 1, 2, 0, 2, 3]

static var ringan := false
static var siluet := false

static func selesai(st: SurfaceTool, mesh: ArrayMesh = null) -> ArrayMesh:
	st.index()
	return st.commit(mesh)

static func baru() -> SurfaceTool:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	return st

static func segi3(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, arah: Vector3, warna: Color, uv := [Vector2.ZERO, Vector2.ZERO, Vector2.ZERO]) -> void:
	var n := (b - a).cross(c - a)
	if n.length_squared() < 1e-10:
		return
	var urut := [a, b, c]
	var uvs: Array = uv
	if n.dot(arah) > 0.0:
		urut = [a, c, b]
		uvs = [uv[0], uv[2], uv[1]]
		n = -n
	n = -n.normalized()
	for k in 3:
		st.set_color(warna)
		st.set_normal(n)
		st.set_uv(uvs[k])
		st.add_vertex(urut[k])

static func segi3_halus(st: SurfaceTool, titik_warna: Array, normal: Array, uv := []) -> void:
	var a: Vector3 = titik_warna[0][0]
	var b: Vector3 = titik_warna[1][0]
	var c: Vector3 = titik_warna[2][0]
	var rata: Vector3 = (normal[0] + normal[1] + normal[2])
	var urut := [0, 1, 2]
	if (b - a).cross(c - a).dot(rata) > 0.0:
		urut = [0, 2, 1]
	for k in urut:
		st.set_color(titik_warna[k][1])
		st.set_normal(normal[k])
		st.set_uv(uv[k] if uv.size() == 3 else Vector2.ZERO)
		st.add_vertex(titik_warna[k][0])

const UV_KOSONG := [Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO]

static func segi4(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3, arah: Vector3, warna: Color, uv := UV_KOSONG) -> void:
	segi3(st, a, b, c, arah, warna, [uv[0], uv[1], uv[2]])
	segi3(st, a, c, d, arah, warna, [uv[0], uv[2], uv[3]])

static var _indeks_tumpul := PackedInt32Array()

static func _sudut_tumpul(h: Vector3, r: float) -> PackedVector3Array:
	var hasil := PackedVector3Array()
	for i in 8:
		var tanda := Vector3(1 if i & 1 else -1, 1 if i & 2 else -1, 1 if i & 4 else -1)
		for sumbu in 3:
			var q := h - Vector3.ONE * r
			q[sumbu] = h[sumbu]
			hasil.append(q * tanda)
	return hasil

static func _susun_tumpul() -> void:
	var titik := _sudut_tumpul(Vector3.ONE, 0.2)
	var segi := []
	for sumbu in 3:
		var a := 1 << ((sumbu + 1) % 3)
		var b := 1 << ((sumbu + 2) % 3)
		var c := 1 << sumbu
		for sisi in 2:
			var dasar := c * sisi
			segi.append([dasar * 3 + sumbu, (dasar | a) * 3 + sumbu, (dasar | a | b) * 3 + sumbu, (dasar | b) * 3 + sumbu])
		var s1 := (sumbu + 1) % 3
		var s2 := (sumbu + 2) % 3
		for k in 4:
			var i := (a if k & 1 else 0) | (b if k & 2 else 0)
			segi.append([i * 3 + s1, (i | c) * 3 + s1, (i | c) * 3 + s2, i * 3 + s2])
	for i in 8:
		segi.append([i * 3, i * 3 + 1, i * 3 + 2])
	for s: Array in segi:
		for k in s.size() - 2:
			var p0 := titik[s[0]]
			var p1 := titik[s[k + 1]]
			var p2 := titik[s[k + 2]]
			var balik := (p1 - p0).cross(p2 - p0).dot(p0 + p1 + p2) > 0.0
			_indeks_tumpul.append_array([s[0], s[k + 2], s[k + 1]] if balik else [s[0], s[k + 1], s[k + 2]])

static func kotak_tumpul(st: SurfaceTool, t: Transform3D, ukuran: Vector3, warna: Color, r: float) -> void:
	if _indeks_tumpul.is_empty():
		_susun_tumpul()
	var lokal := _sudut_tumpul(ukuran / 2.0, r)
	var titik := t * lokal
	var normal := PackedVector3Array()
	var serat := PackedVector2Array()
	var geser := _geser_serat(t.origin)
	for i in 8:
		for sumbu in 3:
			normal.append((t.basis[sumbu] * (1.0 if i & (1 << sumbu) else -1.0)).normalized())
			serat.append(_uv_serat(lokal[i * 3 + sumbu], ukuran, sumbu) + geser)
	var tukar := t.basis.determinant() < 0.0
	st.set_color(warna)
	for k in range(0, _indeks_tumpul.size(), 3):
		for j in 3:
			var i := _indeks_tumpul[k + ((3 - j) % 3 if tukar else j)]
			st.set_normal(normal[i])
			st.set_uv(serat[i])
			st.add_vertex(titik[i])

static func _geser_serat(p: Vector3) -> Vector2:
	return Vector2(fposmod(p.x * 3.17 + p.y * 1.31, 16.0), fposmod(p.z * 2.71 + p.y * 5.3 + p.x * 0.7, 3.2))

static func _uv_serat(p: Vector3, ukuran: Vector3, sumbu: int) -> Vector2:
	var u := (sumbu + 1) % 3
	var v := (sumbu + 2) % 3
	return Vector2(p[u], p[v]) if ukuran[u] >= ukuran[v] else Vector2(p[v], p[u])

static func kotak(st: SurfaceTool, t: Transform3D, ukuran: Vector3, warna: Color) -> void:
	var tipis := minf(ukuran.x, minf(ukuran.y, ukuran.z))
	var sedang := ukuran.x + ukuran.y + ukuran.z - tipis - maxf(ukuran.x, maxf(ukuran.y, ukuran.z))
	var lembaran := tipis < 0.35 and sedang >= 1.0
	if tipis >= 0.07 and warna.a >= 1.0 and not lembaran:
		kotak_tumpul(st, t, ukuran, warna, clampf(tipis * 0.2, 0.014, 0.09))
		return
	var h := ukuran / 2.0
	var lokal := PackedVector3Array()
	for i in 8:
		lokal.append(Vector3(h.x * (1 if i & 1 else -1), h.y * (1 if i & 2 else -1), h.z * (1 if i & 4 else -1)))
	var p := t * lokal
	var pusat := t.origin
	var geser := _geser_serat(pusat)
	var muka := [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]
	for k in 6:
		var f: Array = muka[k]
		var sumbu: int = [2, 2, 1, 1, 0, 0][k]
		var uv := []
		for i: int in f:
			uv.append(_uv_serat(lokal[i], ukuran, sumbu) + geser)
		var tengah := (p[f[0]] + p[f[1]] + p[f[2]] + p[f[3]]) / 4.0
		segi4(st, p[f[0]], p[f[1]], p[f[2]], p[f[3]], tengah - pusat, warna, uv)

static func kotak_halus(st: SurfaceTool, t: Transform3D, ukuran: Vector3, warna: Color, jari := -1.0, ruas := 1) -> void:
	var h := ukuran / 2.0
	var kecil := minf(h.x, minf(h.y, h.z))
	var r := minf(jari, kecil * 0.98) if jari >= 0.0 else minf(kecil * 0.45, 0.07)
	if r < 0.004:
		kotak(st, t, ukuran, warna)
		return
	var dalam := h - Vector3.ONE * r
	for sumbu in 3:
		var a1 := (sumbu + 1) % 3
		var a2 := (sumbu + 2) % 3
		var g1 := _garis_halus(dalam[a1], r, ruas)
		var g2 := _garis_halus(dalam[a2], r, ruas)
		for tanda: float in [-1.0, 1.0]:
			var titik := []
			var normal := []
			for u: float in g1:
				var bt := []
				var bn := []
				for v: float in g2:
					var q := Vector3.ZERO
					q[sumbu] = tanda * h[sumbu]
					q[a1] = u
					q[a2] = v
					var inti := q.clamp(-dalam, dalam)
					var n := (q - inti).normalized()
					bt.append(t * (inti + n * r))
					bn.append((t.basis * n).normalized())
				titik.append(bt)
				normal.append(bn)
			for i in g1.size() - 1:
				for j in g2.size() - 1:
					var p := [[titik[i][j], warna], [titik[i + 1][j], warna], [titik[i + 1][j + 1], warna], [titik[i][j + 1], warna]]
					var m := [normal[i][j], normal[i + 1][j], normal[i + 1][j + 1], normal[i][j + 1]]
					segi3_halus(st, [p[0], p[1], p[2]], [m[0], m[1], m[2]])
					segi3_halus(st, [p[0], p[2], p[3]], [m[0], m[2], m[3]])

static func _garis_halus(dalam: float, r: float, ruas: int) -> Array:
	var hasil := []
	for i in ruas + 1:
		hasil.append(-dalam - r * tan(PI / 4.0 * (1.0 - float(i) / float(ruas))))
	for i in ruas + 1:
		hasil.append(dalam + r * tan(PI / 4.0 * float(i) / float(ruas)))
	return hasil

static func balok(st: SurfaceTool, a: Vector3, b: Vector3, lebar: float, tebal: float, warna: Color, samping := Vector3.RIGHT) -> void:
	var y := b - a
	var panjang := y.length()
	y = y / panjang
	var x := (samping - y * samping.dot(y)).normalized()
	var z := x.cross(y).normalized()
	kotak(st, Transform3D(Basis(x, y, z), (a + b) / 2.0), Vector3(lebar, panjang, tebal), warna)

static func limas(st: SurfaceTool, t: Transform3D, bawah: Vector2, atas: Vector2, tinggi: float, warna: Color, alas := false) -> void:
	var b := [Vector3(-bawah.x, 0, -bawah.y), Vector3(bawah.x, 0, -bawah.y), Vector3(bawah.x, 0, bawah.y), Vector3(-bawah.x, 0, bawah.y)]
	var a := [Vector3(-atas.x, tinggi, -atas.y), Vector3(atas.x, tinggi, -atas.y), Vector3(atas.x, tinggi, atas.y), Vector3(-atas.x, tinggi, atas.y)]
	var pusat := t * Vector3(0, tinggi * 0.35, 0)
	for i in 4:
		var j := (i + 1) % 4
		var p0: Vector3 = t * b[i]
		var p1: Vector3 = t * b[j]
		var p2: Vector3 = t * a[j]
		var p3: Vector3 = t * a[i]
		var tengah := (p0 + p1 + p2 + p3) / 4.0
		var gelap := warna.darkened(0.08 * float(i % 2))
		segi3(st, p0, p1, p2, tengah - pusat, gelap)
		if p3.distance_to(p2) > 0.001:
			segi3(st, p0, p2, p3, tengah - pusat, gelap)
	if atas.x > 0.001 and atas.y > 0.001:
		segi4(st, t * a[0], t * a[1], t * a[2], t * a[3], t.basis.y, warna)
	if alas:
		segi4(st, t * b[0], t * b[1], t * b[2], t * b[3], -t.basis.y, warna.darkened(0.3))

static func putar(st: SurfaceTool, t: Transform3D, profil: Array, sisi: int, warna: Color, warna_atas := Color(-1, 0, 0)) -> void:
	var ruas := profil.size() - 1
	var datar := []
	for k in ruas:
		var d := (profil[k + 1] as Vector2) - (profil[k] as Vector2)
		var n := Vector2(d.y, -d.x).normalized()
		datar.append(-n if n.x < -0.001 else n)
	var bn := t.basis.inverse().transposed()
	var cermin := t.basis.determinant() < 0.0
	var tempuh := 0.0
	for k in ruas:
		var p0: Vector2 = profil[k]
		var p1: Vector2 = profil[k + 1]
		if p0.distance_squared_to(p1) < 1e-9:
			continue
		var w := warna
		if warna_atas.r >= 0.0:
			w = warna.lerp(warna_atas, float(k) / float(maxi(1, profil.size() - 2)))
		var n: Vector2 = datar[k]
		var n0 := n
		var n1 := n
		if k > 0 and n.dot(datar[k - 1]) > SIKU_HALUS:
			n0 = (n + (datar[k - 1] as Vector2)).normalized()
		if k < ruas - 1 and n.dot(datar[k + 1]) > SIKU_HALUS:
			n1 = (n + (datar[k + 1] as Vector2)).normalized()
		var balik := (p1.y - p0.y) * n.x - (p1.x - p0.x) * n.y < 0.0
		var urut := [0, 2, 1, 0, 3, 2] if balik != cermin else [0, 1, 2, 0, 2, 3]
		var keliling := maxf(p0.x, p1.x)
		var tempuh1 := tempuh + p0.distance_to(p1)
		st.set_color(w)
		for s in sisi:
			var u0 := TAU * float(s) / float(sisi)
			var u1 := TAU * float(s + 1) / float(sisi)
			var a0 := Vector3(cos(u0), 0, sin(u0))
			var a1 := Vector3(cos(u1), 0, sin(u1))
			var titik := [
				t * (a0 * p0.x + Vector3(0, p0.y, 0)), t * (a1 * p0.x + Vector3(0, p0.y, 0)),
				t * (a1 * p1.x + Vector3(0, p1.y, 0)), t * (a0 * p1.x + Vector3(0, p1.y, 0))]
			var normal := [
				(bn * (a0 * n0.x + Vector3(0, n0.y, 0))).normalized(), (bn * (a1 * n0.x + Vector3(0, n0.y, 0))).normalized(),
				(bn * (a1 * n1.x + Vector3(0, n1.y, 0))).normalized(), (bn * (a0 * n1.x + Vector3(0, n1.y, 0))).normalized()]
			var serat := [Vector2(tempuh, u0 * keliling), Vector2(tempuh, u1 * keliling), Vector2(tempuh1, u1 * keliling), Vector2(tempuh1, u0 * keliling)]
			if p0.x > 0.001:
				_tiga(st, urut, 0, titik, normal, serat)
			if p1.x > 0.001:
				_tiga(st, urut, 3, titik, normal, serat)
		tempuh = tempuh1

static func _tiga(st: SurfaceTool, urut: Array, dari: int, titik: Array, normal: Array, serat: Array) -> void:
	for m in 3:
		var i: int = urut[dari + m]
		st.set_normal(normal[i])
		st.set_uv(serat[i])
		st.add_vertex(titik[i])

static func dua_rinci(buat: Callable) -> Array:
	var rinci: Array = buat.call()
	ringan = true
	var jauh: Array = buat.call()
	ringan = false
	return [rinci, jauh]

static func siluet_dari(buat: Callable) -> Mesh:
	ringan = true
	siluet = true
	var mesh: Mesh = buat.call()
	ringan = false
	siluet = false
	return mesh

static func _lewati(rng: RandomNumberGenerator, n: int) -> RandomNumberGenerator:
	var salin := RandomNumberGenerator.new()
	salin.seed = rng.seed
	salin.state = rng.state
	for i in n:
		rng.randf()
	return salin

static func _jarangkan(isi: Array) -> Array:
	var hasil := []
	for i in range(0, isi.size() - 1, 2):
		hasil.append(isi[i])
	hasil.append(isi[isi.size() - 1])
	return hasil

static func tabung(st: SurfaceTool, jalur: Array, jari: Array, sisi: int, warna: Color, warna_ujung := Color(-1, 0, 0)) -> void:
	if ringan:
		sisi = maxi(3, ceili(sisi * 0.55))
		if jalur.size() > 3:
			jalur = _jarangkan(jalur)
			jari = _jarangkan(jari)
	if siluet:
		sisi = 3
		if maxf(jari[0], jari[jari.size() - 1]) < 0.06 and jalur.size() > 2:
			jalur = [jalur[0], jalur[jalur.size() - 1]]
			jari = [jari[0], jari[jari.size() - 1]]
	var geser := _geser_serat(jalur[0])
	for k in jalur.size() - 1:
		var a: Vector3 = jalur[k]
		var b: Vector3 = jalur[k + 1]
		var arah := (b - a).normalized()
		var geser_b := geser + Vector2(a.distance_to(b), 0.0)
		var x := arah.cross(Vector3.UP if absf(arah.y) < 0.95 else Vector3.RIGHT).normalized()
		var y := x.cross(arah).normalized()
		var arah2 := arah
		if k + 2 < jalur.size():
			arah2 = ((jalur[k + 2] as Vector3) - b).normalized()
		var x2 := arah2.cross(Vector3.UP if absf(arah2.y) < 0.95 else Vector3.RIGHT).normalized()
		var y2 := x2.cross(arah2).normalized()
		var ra: float = jari[k]
		var rb: float = jari[k + 1]
		var w := warna
		if warna_ujung.r >= 0.0:
			w = warna.lerp(warna_ujung, float(k) / float(jalur.size() - 1))
		var keliling := maxf(ra, rb)
		st.set_color(w)
		for s in sisi:
			var u0 := TAU * float(s) / float(sisi)
			var u1 := TAU * float(s + 1) / float(sisi)
			var normal := [x * cos(u0) + y * sin(u0), x * cos(u1) + y * sin(u1), x2 * cos(u1) + y2 * sin(u1), x2 * cos(u0) + y2 * sin(u0)]
			var titik := [a + normal[0] * ra, a + normal[1] * ra, b + normal[2] * rb, b + normal[3] * rb]
			var v0 := Vector2(0.0, u0 * keliling)
			var v1 := Vector2(0.0, u1 * keliling)
			var serat := [geser + v0, geser + v1, geser_b + v1, geser_b + v0]
			if ra > 0.0001:
				_tiga(st, URUT_SEGI, 0, titik, normal, serat)
			if rb > 0.0001:
				_tiga(st, URUT_SEGI, 3, titik, normal, serat)
		geser = geser_b

static func tutup_tabung(st: SurfaceTool, pusat: Vector3, arah: Vector3, jari: float, sisi: int, warna: Color) -> void:
	var x := arah.cross(Vector3.UP if absf(arah.y) < 0.95 else Vector3.RIGHT).normalized()
	var y := x.cross(arah).normalized()
	st.set_color(warna)
	st.set_normal(arah)
	for s in sisi:
		var u0 := TAU * float(s) / float(sisi)
		var u1 := TAU * float(s + 1) / float(sisi)
		for q in [Vector2.ZERO, Vector2(u0, jari), Vector2(u1, jari)]:
			st.set_uv(Vector2(q.x * 0.25, q.y))
			st.add_vertex(pusat + (x * cos(q.x) + y * sin(q.x)) * q.y)

static func gumpal(st: SurfaceTool, pusat: Vector3, jari: Vector3, warna: Color, rng: RandomNumberGenerator, cincin := 4, sisi := 6) -> void:
	if ringan:
		rng = _lewati(rng, 2 + (cincin + 1) * sisi)
		if jari.length() < 0.4:
			return
		cincin = maxi(2, cincin - 1)
		sisi = maxi(5, sisi - 2)
	if siluet and jari.length() < 0.8:
		return
	_bulatan(st, pusat, jari, warna, rng, cincin, sisi, 0.08, 1.0, Vector2(0.72, 1.02), 0.0)

static func rimbun(st: SurfaceTool, pusat: Vector3, jari: Vector3, warna: Color, rng: RandomNumberGenerator, petak: float, cincin := 5, sisi := 10, jumbai := 16) -> void:
	var lebar_jumbai := 1.0
	if ringan:
		rng = _lewati(rng, 2 + (cincin + 1) * sisi + jumbai * 7)
		cincin = 3
		sisi = 7
		jumbai = 6
		lebar_jumbai = 1.5
	if siluet:
		sisi = 6
		jumbai = 0
	_bulatan(st, pusat, jari, warna, rng, cincin, sisi, 0.06, 0.8, TERANG_TAJUK, petak)
	for k in jumbai:
		var u := TAU * (float(k) + rng.randf()) / float(jumbai)
		var y := rng.randf_range(-0.45, 0.6)
		var m := sqrt(1.0 - y * y)
		var arah := Vector3(m * cos(u), y, m * sin(u))
		var pangkal := pusat + arah * jari * Vector3(0.93, 0.93 if y >= 0.0 else 0.74, 0.93)
		var n := (arah / jari).normalized()
		var t := n.cross(Vector3.UP).rotated(n, rng.randf() * TAU).normalized()
		var b := n.cross(t)
		var panjang := jari.x * rng.randf_range(0.26, 0.42) * lebar_jumbai
		var tengah := pangkal + (t * 0.45 + n * 0.32) * panjang
		var titik := [pangkal, tengah + b * panjang * 0.3, pangkal + (t * 0.95 + n * 0.5) * panjang, tengah - b * panjang * 0.3]
		var serat := [Vector2.ZERO, Vector2(0.45, 0.3), Vector2(1.05, 0.0), Vector2(0.45, -0.3)]
		var geser := Vector2(rng.randf(), rng.randf())
		var terang := lerpf(TERANG_TAJUK.x, TERANG_TAJUK.y, smoothstep(-0.9, 0.85, arah.y)) * rng.randf_range(0.95, 1.2)
		var urut := [0, 1, 2, 0, 2, 3] if ((titik[1] as Vector3) - (titik[0] as Vector3)).cross((titik[2] as Vector3) - (titik[0] as Vector3)).dot(n) < 0.0 else [0, 2, 1, 0, 3, 2]
		st.set_color(Color(warna.r * terang, warna.g * terang, warna.b * terang, 0.0))
		st.set_normal(n)
		for i: int in urut:
			st.set_uv(geser + (serat[i] as Vector2) * panjang / petak)
			st.add_vertex(titik[i])

static func _bulatan(st: SurfaceTool, pusat: Vector3, jari: Vector3, warna: Color, rng: RandomNumberGenerator, cincin: int, sisi: int, acak: float, datar: float, terang: Vector2, petak: float) -> void:
	var f1 := rng.randf() * TAU
	var f2 := rng.randf() * TAU
	var alfa := 0.0 if petak > 0.0 else warna.a
	var titik := PackedVector3Array()
	var normal := PackedVector3Array()
	var rona := PackedColorArray()
	for r in cincin + 1:
		var v := PI * float(r) / float(cincin)
		var tepi := sin(v) if r < cincin else 0.0
		for s in sisi:
			var u := TAU * (float(s) + (0.5 if r % 2 == 1 else 0.0)) / float(sisi)
			var arah := Vector3(tepi * cos(u), cos(v), tepi * sin(u))
			var tonjol := 1.0 + tepi * (acak * 1.3 * sin(3.0 * u + f1) * cos(2.0 * v + f2) + rng.randf_range(-acak, acak))
			var p := arah * tonjol * jari
			if p.y < 0.0:
				p.y *= datar
			titik.append(pusat + p)
			normal.append((arah / jari).normalized())
			var t := lerpf(terang.x, terang.y, smoothstep(-0.9, 0.85, arah.y))
			rona.append(Color(warna.r * t, warna.g * t, warna.b * t, alfa))
	for r in cincin:
		for s in sisi:
			var a := r * sisi + s
			var b := r * sisi + (s + 1) % sisi
			var c := a + sisi
			var d := b + sisi
			var muka := [a, c, b, b, c, d] if r % 2 == 0 else [a, d, b, a, c, d]
			for m in [0, 3]:
				if (r == 0 and m == 0) or (r == cincin - 1 and m == 3):
					continue
				var sumbu := (titik[muka[m + 1]] - titik[muka[m]]).cross(titik[muka[m + 2]] - titik[muka[m]]).abs().max_axis_index()
				for n in 3:
					var i: int = muka[m + n]
					var q := titik[i]
					st.set_color(rona[i])
					st.set_normal(normal[i])
					if petak > 0.0:
						st.set_uv((Vector2(q.z, q.y) if sumbu == 0 else (Vector2(q.x, q.z) if sumbu == 1 else Vector2(q.x, q.y))) / petak)
					else:
						st.set_uv(Vector2.ZERO)
					st.add_vertex(q)

static func daun(st: SurfaceTool, pangkal: Vector3, arah: Vector3, panjang: float, lebar: float, lengkung: float, warna: Color, ruas := 8, lipat := 0.18) -> void:
	if ringan:
		ruas = 1 if siluet and ruas < 6 else maxi(2, roundi(ruas * 0.4))
	var datar := Vector3(arah.x, 0, arah.z).normalized()
	var samping := datar.cross(Vector3.UP).normalized()
	var naik := arah.y
	var tulang := []
	for i in ruas + 1:
		var s := float(i) / float(ruas)
		var p := pangkal + datar * panjang * s + Vector3.UP * panjang * (naik * s - lengkung * s * s)
		tulang.append(p)
	for i in ruas:
		var s0 := float(i) / float(ruas)
		var s1 := float(i + 1) / float(ruas)
		var w0 := lebar * pow(sin(PI * clampf(s0 * 0.92 + 0.08, 0.0, 1.0)), 0.7)
		var w1 := lebar * pow(sin(PI * clampf(s1 * 0.92 + 0.08, 0.0, 1.0)), 0.7)
		var a: Vector3 = tulang[i]
		var b: Vector3 = tulang[i + 1]
		var turun0 := Vector3.DOWN * w0 * lipat
		var turun1 := Vector3.DOWN * w1 * lipat
		for sisi: float in [-1.0, 1.0]:
			var a2: Vector3 = a + samping * sisi * w0 + turun0
			var b2: Vector3 = b + samping * sisi * w1 + turun1
			var u_tepi := 0.5 + 0.5 * sisi
			var normal := (b - a).cross(samping * sisi).normalized()
			if normal.y < 0.0:
				normal = -normal
			var cl := warna.lightened(0.06 * s0)
			_daun_tri(st, [a, b, b2], [Vector2(0.5, s0), Vector2(0.5, s1), Vector2(u_tepi, s1)], normal, cl)
			_daun_tri(st, [a, b2, a2], [Vector2(0.5, s0), Vector2(u_tepi, s1), Vector2(u_tepi, s0)], normal, cl)

static func _daun_tri(st: SurfaceTool, p: Array, uv: Array, normal: Vector3, warna: Color) -> void:
	for k in 3:
		st.set_color(warna)
		st.set_normal(normal)
		st.set_uv(uv[k])
		st.add_vertex(p[k])

static func suar_tuju(induk: Node3D, jari: float, tinggi: float, angkat: float, warna: Color) -> void:
	if jari > 0.0:
		var alas := MeshInstance3D.new()
		var bidang := PlaneMesh.new()
		bidang.size = Vector2.ONE * jari * 2.0
		alas.mesh = bidang
		alas.material_override = BahanAlam.lingkaran(Color(warna, 0.85))
		alas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		alas.position.y = angkat
		induk.add_child(alas)
	var tiang := MeshInstance3D.new()
	var tabung := CylinderMesh.new()
	tabung.top_radius = 0.42
	tabung.bottom_radius = 0.72
	tabung.height = tinggi
	tabung.radial_segments = 16
	tabung.rings = 1
	tabung.cap_top = false
	tabung.cap_bottom = false
	tiang.mesh = tabung
	tiang.material_override = BahanAlam.sinar(Color(warna, 0.5))
	tiang.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	tiang.position.y = tinggi / 2.0
	induk.add_child(tiang)

static func pita_air(jalur: Array, lebar: Array, samping: Vector3) -> ArrayMesh:
	var st := baru()
	var jauh := 0.0
	for i in jalur.size() - 1:
		var a: Vector3 = jalur[i]
		var b: Vector3 = jalur[i + 1]
		var sa := samping * float(lebar[i])
		var sb := samping * float(lebar[i + 1])
		var lanjut := jauh + a.distance_to(b)
		for v in [[a - sa, Vector2(0, jauh)], [b - sb, Vector2(0, lanjut)], [b + sb, Vector2(1, lanjut)], [a - sa, Vector2(0, jauh)], [b + sb, Vector2(1, lanjut)], [a + sa, Vector2(1, jauh)]]:
			st.set_uv(v[1])
			st.add_vertex(v[0])
		jauh = lanjut
	return selesai(st)

static func bahan_warna(kasar := 0.88, dua_sisi := false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	m.roughness = kasar
	if dua_sisi:
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

static func pasang(induk: Node, st: SurfaceTool, bahan: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = selesai(st)
	mi.material_override = bahan
	induk.add_child(mi)
	return mi

static var _kotak_lembut: ImageTexture
static var _bulat_lembut: GradientTexture2D

static func bahan_bayangan(pekat := 0.62) -> StandardMaterial3D:
	if _bulat_lembut == null:
		var g := Gradient.new()
		g.offsets = PackedFloat32Array([0.0, 0.35, 0.7, 1.0])
		g.colors = PackedColorArray([Color(0, 0, 0, 1.0), Color(0, 0, 0, 0.72), Color(0, 0, 0, 0.2), Color(0, 0, 0, 0.0)])
		_bulat_lembut = GradientTexture2D.new()
		_bulat_lembut.gradient = g
		_bulat_lembut.width = 64
		_bulat_lembut.height = 64
		_bulat_lembut.fill = GradientTexture2D.FILL_RADIAL
		_bulat_lembut.fill_from = Vector2(0.5, 0.5)
		_bulat_lembut.fill_to = Vector2(1.0, 0.5)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_texture = _bulat_lembut
	m.albedo_color = Color(0.05, 0.07, 0.12, pekat)
	return m

const UKURAN_BAYANGAN_KART := Vector2(3.2, 3.8)
const TAPAK_KART := [Vector3(0.745, -0.638, 0.14), Vector3(0.798, 0.617, 0.18)]

static func bahan_bayangan_kart(pekat: float) -> StandardMaterial3D:
	if _kotak_lembut == null:
		var gambar := Image.create(96, 114, false, Image.FORMAT_LA8)
		for y in 114:
			for x in 96:
				var p := Vector2((float(x) + 0.5) / 96.0 - 0.5, (float(y) + 0.5) / 114.0 - 0.5) * UKURAN_BAYANGAN_KART
				var luar := (Vector2(absf(p.x), absf(p.y)) - Vector2(0.62, 0.92)).max(Vector2.ZERO).length()
				var terang := 1.0 - 0.72 * pow(1.0 - smoothstep(0.0, 0.92, luar), 1.4)
				for r: Vector3 in TAPAK_KART:
					var d := (Vector2(absf(p.x) - r.x, p.y - r.y).abs() - Vector2(r.z, 0.1)).max(Vector2.ZERO).length()
					terang *= 1.0 - 0.9 * (1.0 - smoothstep(0.0, 0.26, d))
				gambar.set_pixel(x, y, Color(1, 1, 1, 1.0 - terang))
		_kotak_lembut = ImageTexture.create_from_image(gambar)
	var m := bahan_bayangan(pekat)
	m.albedo_texture = _kotak_lembut
	return m

static func samping_jalan(titik: PackedVector3Array, k: int) -> Vector3:
	var masuk := titik[k] - titik[maxi(k - 1, 0)]
	var keluar := titik[mini(k + 1, titik.size() - 1)] - titik[k]
	masuk.y = 0.0
	keluar.y = 0.0
	var m := masuk.normalized() if k > 0 else keluar.normalized()
	var arah := (m + keluar.normalized()).normalized() if k < titik.size() - 1 else m
	return arah.cross(Vector3.UP) / maxf(arah.dot(m), 0.6)
