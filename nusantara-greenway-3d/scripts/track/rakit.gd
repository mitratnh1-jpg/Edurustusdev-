class_name Rakit
extends RefCounted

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

static func segi4(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3, arah: Vector3, warna: Color) -> void:
	segi3(st, a, b, c, arah, warna)
	segi3(st, a, c, d, arah, warna)

static func kotak(st: SurfaceTool, t: Transform3D, ukuran: Vector3, warna: Color) -> void:
	var h := ukuran / 2.0
	var p := []
	for i in 8:
		p.append(t * Vector3(h.x * (1 if i & 1 else -1), h.y * (1 if i & 2 else -1), h.z * (1 if i & 4 else -1)))
	var pusat := t.origin
	var muka := [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]
	for f in muka:
		var a: Vector3 = p[f[0]]
		var b: Vector3 = p[f[1]]
		var c: Vector3 = p[f[2]]
		var d: Vector3 = p[f[3]]
		var tengah := (a + b + c + d) / 4.0
		segi4(st, a, b, c, d, tengah - pusat, warna)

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
	var pusat := t.origin
	for k in profil.size() - 1:
		var p0: Vector2 = profil[k]
		var p1: Vector2 = profil[k + 1]
		var w := warna
		if warna_atas.r >= 0.0:
			w = warna.lerp(warna_atas, float(k) / float(maxi(1, profil.size() - 2)))
		for s in sisi:
			var u0 := TAU * float(s) / float(sisi)
			var u1 := TAU * float(s + 1) / float(sisi)
			var a := t * Vector3(cos(u0) * p0.x, p0.y, sin(u0) * p0.x)
			var b := t * Vector3(cos(u1) * p0.x, p0.y, sin(u1) * p0.x)
			var c := t * Vector3(cos(u1) * p1.x, p1.y, sin(u1) * p1.x)
			var d := t * Vector3(cos(u0) * p1.x, p1.y, sin(u0) * p1.x)
			var poros := t * Vector3(0, (p0.y + p1.y) / 2.0, 0)
			var tengah := (a + b + c + d) / 4.0
			var arah := tengah - poros
			if arah.length_squared() < 1e-6:
				arah = tengah - pusat
			if p0.x > 0.001:
				segi3(st, a, b, c, arah, w)
			if p1.x > 0.001:
				segi3(st, a, c, d, arah, w)

static func tabung(st: SurfaceTool, jalur: Array, jari: Array, sisi: int, warna: Color, warna_ujung := Color(-1, 0, 0)) -> void:
	for k in jalur.size() - 1:
		var a: Vector3 = jalur[k]
		var b: Vector3 = jalur[k + 1]
		var arah := (b - a).normalized()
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
		for s in sisi:
			var u0 := TAU * float(s) / float(sisi)
			var u1 := TAU * float(s + 1) / float(sisi)
			var p0 := a + (x * cos(u0) + y * sin(u0)) * ra
			var p1 := a + (x * cos(u1) + y * sin(u1)) * ra
			var p2 := b + (x2 * cos(u1) + y2 * sin(u1)) * rb
			var p3 := b + (x2 * cos(u0) + y2 * sin(u0)) * rb
			var tengah := (p0 + p1 + p2 + p3) / 4.0
			segi4(st, p0, p1, p2, p3, tengah - (a + b) / 2.0, w)

static func gumpal(st: SurfaceTool, pusat: Vector3, jari: Vector3, warna: Color, rng: RandomNumberGenerator, cincin := 4, sisi := 6) -> void:
	var titik_bola := []
	for r in cincin + 1:
		var v := PI * float(r) / float(cincin)
		var baris := []
		for s in sisi:
			var u := TAU * float(s) / float(sisi) + (0.5 if r % 2 == 1 else 0.0)
			var acak := 1.0 + rng.randf_range(-0.1, 0.1) if r > 0 and r < cincin else 1.0
			baris.append(pusat + Vector3(sin(v) * cos(u) * jari.x, cos(v) * jari.y, sin(v) * sin(u) * jari.z) * acak)
		titik_bola.append(baris)
	for r in cincin:
		for s in sisi:
			var s2 := (s + 1) % sisi
			var a: Vector3 = titik_bola[r][s]
			var b: Vector3 = titik_bola[r][s2]
			var c: Vector3 = titik_bola[r + 1][s2]
			var d: Vector3 = titik_bola[r + 1][s]
			var tengah := (a + b + c + d) / 4.0
			var terang := 1.0 - 0.28 * float(r) / float(cincin)
			var w := Color(warna.r * terang, warna.g * terang, warna.b * terang)
			var tri := [[a, b, c], [a, c, d]]
			for t3 in tri:
				var p0: Vector3 = t3[0]
				var p1: Vector3 = t3[1]
				var p2: Vector3 = t3[2]
				segi3_halus(st, [[p0, w], [p1, w], [p2, w]], [((p0 - pusat) / jari).normalized(), ((p1 - pusat) / jari).normalized(), ((p2 - pusat) / jari).normalized()])

static func daun(st: SurfaceTool, pangkal: Vector3, arah: Vector3, panjang: float, lebar: float, lengkung: float, warna: Color, ruas := 8, lipat := 0.18) -> void:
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
	mi.mesh = st.commit()
	mi.material_override = bahan
	induk.add_child(mi)
	return mi
