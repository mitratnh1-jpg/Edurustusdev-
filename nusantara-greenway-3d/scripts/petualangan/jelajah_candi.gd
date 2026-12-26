class_name JelajahCandi
extends Node3D

signal selesai

const TINGGI_TEPI := 0.3
const JARI_BATUR := 33.0
const TINGGI_BATUR := 8.6
const TINGGI_TERAS := 2.6
const JUMLAH_TERAS := 6
const CINCIN := [[10.5, 16], [8.0, 12], [5.6, 8]]
const PROFIL_STUPA := [Vector2(0, 0), Vector2(1.1, 0), Vector2(1.25, 0.5), Vector2(1.2, 1.2), Vector2(0.9, 1.8), Vector2(0.5, 2.1), Vector2(0.2, 2.2), Vector2(0.14, 2.9), Vector2(0, 3.1)]
const JARI_AREA := 44.0
const LEBAR_JALAN := 3.0
const TEBAL_JALAN := Vector2(0.04, 0.08)
const TINGGI_ANAK := 0.26
const SUDUT_TANGGA_BAWAH := 32.0
const RADIUS_TITIK := 1.6
const BATU := Color("8e8679")
const BATU_GELAP := Color("5c564d")
const EMAS := Color("fbbf24")

var trek: TrackBuilder
var lingkungan: EnvironmentBuilder
var jalur: JalurCandi
var c := Vector3.ZERO
var depan := Vector3.FORWARD
var samping := Vector3.RIGHT
var tanah := 0.0
var y0 := 0.0
var y_atas := 0.0
var profil: Array[Vector2] = []
var jalan := PackedVector3Array()
var muka_dekat := PackedVector3Array()
var muka_jalan := PackedVector3Array()
const PETUNJUK := [
	"Relief menggambarkan kapal kayu bercadik. Ada yang berlayar jauh dari sini.",
	"Ukiran di lorong menunjuk ke bawah, mengikuti aliran air.",
	"Dari celah stupa terlihat sungai berkelok di kejauhan.",
	"Di puncak terpahat sebuah pulau di seberang laut.",
]
const KESIMPULAN := "Empat petunjuk bersatu: ikuti sungai sampai ke laut, lalu berlayar ke pulau di seberang."

var titik: Array[Dictionary] = []
var penanda: Array[Node3D] = []
var pemain: KarakterJalan
var kamera: KameraJalan
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var panel: PanelKuis
var bank: Dictionary = {}
var antrean: Array = []
var aktif := false
var sibuk := false
var tamat := false
var titik_aktif := -1
var waktu := 0.0

static func pusat() -> Vector3:
	return Vector3(cos(EnvironmentBuilder.SUDUT_CANDI), 0, sin(EnvironmentBuilder.SUDUT_CANDI)) * EnvironmentBuilder.RADIUS_CANDI

static func hadap() -> Basis:
	return Basis(Vector3.UP, -EnvironmentBuilder.SUDUT_CANDI + PI / 2.0)

static func setengah_teras(k: int) -> float:
	return 30.0 - 2.9 * float(k)

static func arah_sisi(sisi: int) -> Vector3:
	return hadap() * (Basis(Vector3.UP, PI / 2.0 * float(sisi)) * Vector3(0, 0, 1))

static func sisi_depan(t: TrackBuilder) -> int:
	var g: Vector3 = JalurCandi.rancang(t)["gerbang"]
	var ke := Vector3(g.x, 0, g.z) - pusat()
	ke = ke.normalized()
	var terbaik := 0
	var nilai := -INF
	for sisi in 4:
		var d := arah_sisi(sisi).dot(ke)
		if d > nilai:
			nilai = d
			terbaik = sisi
	return terbaik

static func jalur_datar(t: TrackBuilder) -> PackedVector3Array:
	var g: Vector3 = JalurCandi.rancang(t)["gerbang"]
	var f := arah_sisi(sisi_depan(t))
	var p := pusat()
	var belok := p + f * 62.0
	var kaki := p + f * 40.0
	var hasil := PackedVector3Array()
	var awal := Vector3(g.x, 0, g.z)
	var n := 24
	for k in n + 1:
		var u := float(k) / float(n)
		var q := awal.lerp(belok, u).lerp(belok.lerp(kaki, u), u)
		hasil.append(q)
	return hasil

static func zona_bebas(t: TrackBuilder) -> Array:
	var zona := []
	for q in jalur_datar(t):
		zona.append(Vector3(q.x, q.z, 6.0))
	return zona

func titik_sumbu(r: float, h: float, geser := 0.0) -> Vector3:
	return c + depan * r + samping * geser + Vector3.UP * h

func tinggi_bukit(x: float, z: float) -> float:
	var f := muka_dekat
	var asal := Vector3(x, 500.0, z)
	var terbaik := tanah
	var i := 0
	while i + 2 < f.size():
		var a := f[i]
		var b := f[i + 1]
		var d := f[i + 2]
		i += 3
		if minf(a.x, minf(b.x, d.x)) > x or maxf(a.x, maxf(b.x, d.x)) < x:
			continue
		if minf(a.z, minf(b.z, d.z)) > z or maxf(a.z, maxf(b.z, d.z)) < z:
			continue
		var kena = Geometry3D.ray_intersects_triangle(asal, Vector3.DOWN, a, b, d)
		if kena != null:
			terbaik = maxf(terbaik, (kena as Vector3).y)
	return terbaik

func _saring_bukit() -> void:
	var kotak := Rect2(c.x, c.z, 0.0, 0.0)
	for q in jalur_datar(trek):
		kotak = kotak.expand(Vector2(q.x, q.z))
	kotak = kotak.grow(LEBAR_JALAN + 2.0)
	var f := lingkungan.bukit_candi
	muka_dekat.clear()
	for i in range(0, f.size() - 2, 3):
		var a := Vector2(f[i].x, f[i].z)
		var segi := Rect2(a, Vector2.ZERO).expand(Vector2(f[i + 1].x, f[i + 1].z)).expand(Vector2(f[i + 2].x, f[i + 2].z))
		if kotak.intersects(segi, true):
			muka_dekat.append_array([f[i], f[i + 1], f[i + 2]])

func tinggi_tangga(r: float) -> float:
	for k in profil.size() - 1:
		var a := profil[k]
		var b := profil[k + 1]
		if r <= a.x and r >= b.x:
			return lerpf(a.y, b.y, (a.x - r) / maxf(a.x - b.x, 0.001))
	return profil[profil.size() - 1].y if r < profil[profil.size() - 1].x else profil[0].y

func bangun(t: TrackBuilder, ling: EnvironmentBuilder, jal: JalurCandi) -> void:
	trek = t
	lingkungan = ling
	jalur = jal
	c = pusat()
	depan = arah_sisi(sisi_depan(t))
	samping = depan.cross(Vector3.UP).normalized()
	tanah = t.tanah_y()
	y0 = tanah + TINGGI_BATUR
	y_atas = y0 + TINGGI_TERAS * float(JUMLAH_TERAS)
	_saring_bukit()
	_rancang_profil()
	_rancang_jalan()
	var st := Rakit.baru()
	_bangun_jalan(st)
	_bangun_tangga(st)
	MeshJauh.siapkan(Rakit.pasang(self, st, BahanAlam.batu(0.92, true)))
	_bangun_tabrakan()
	_rancang_titik()
	_bangun_penanda()

func _rancang_profil() -> void:
	var tepi := JARI_BATUR + 0.6
	var r_kaki := tepi + 6.0
	var h_kaki := tanah
	for _i in 6:
		var p := titik_sumbu(r_kaki, 0.0)
		h_kaki = tinggi_bukit(p.x, p.z)
		r_kaki = tepi + maxf(y0 - h_kaki, 0.5) / tan(deg_to_rad(SUDUT_TANGGA_BAWAH))
	profil.clear()
	profil.append(Vector2(r_kaki, h_kaki + 0.03))
	profil.append(Vector2(tepi, y0 + 0.03))
	for k in JUMLAH_TERAS:
		profil.append(Vector2(setengah_teras(k) + 0.3, y0 + TINGGI_TERAS * float(k + 1) + 0.03))
	profil.append(Vector2(7.0, y_atas + 3.03))

func _rancang_jalan() -> void:
	jalan.clear()
	var datar := jalur_datar(trek)
	var kaki := titik_sumbu(profil[0].x + 0.5, 0.0)
	datar.set(datar.size() - 1, Vector3(kaki.x, 0, kaki.z))
	for q in datar:
		jalan.append(Vector3(q.x, tinggi_bukit(q.x, q.z) + _tebal_jalan(float(jalan.size())), q.z))

func _tebal_jalan(ruas: float) -> float:
	return lerpf(TEBAL_JALAN.x, TEBAL_JALAN.y, smoothstep(0.0, 3.0, ruas))

func _bangun_jalan(st: SurfaceTool) -> void:
	var w := LEBAR_JALAN / 2.0
	var lintang := [-w - 0.1, -w, 0.0, w, w + 0.1]
	var baris := []
	for k in jalan.size() - 1:
		var sa := Rakit.samping_jalan(jalan, k)
		var sb := Rakit.samping_jalan(jalan, k + 1)
		var pecah := 3 if k < jalan.size() - 2 else 4
		for u in pecah:
			var f := float(u) / float(pecah if k < jalan.size() - 2 else pecah - 1)
			var p := jalan[k].lerp(jalan[k + 1], f)
			var sm := sa.lerp(sb, f)
			var isi := PackedVector3Array()
			for g: float in lintang:
				var q := p + sm * g
				isi.append(Vector3(q.x, tinggi_bukit(q.x, q.z) + _tebal_jalan(float(k) + f), q.z))
			isi.append(Vector3(k, 0, 0))
			baris.append(isi)
	for i in baris.size() - 1:
		var a: PackedVector3Array = baris[i]
		var b: PackedVector3Array = baris[i + 1]
		var warna := Color("8a8274") if int(a[5].x) % 2 == 0 else Color("837b6e")
		for j in [1, 2]:
			Rakit.segi4(st, a[j], a[j + 1], b[j + 1], b[j], Vector3.UP, warna)
			muka_jalan.append_array([a[j], a[j + 1], b[j + 1], a[j], b[j + 1], b[j]])
		for j: int in [0, 4]:
			Rakit.balok(st, a[j] + Vector3.UP * 0.05, b[j] + Vector3.UP * 0.05, 0.22, 0.16, BATU_GELAP)

func _lebar_ruas(k: int) -> float:
	return 2.2 if k == profil.size() - 2 else 3.0

func _bangun_tangga(st: SurfaceTool) -> void:
	var basis := Basis(samping, Vector3.UP, depan)
	for k in profil.size() - 1:
		var a := profil[k]
		var b := profil[k + 1]
		var naik := b.y - a.y
		var n := maxi(int(ceil(naik / TINGGI_ANAK)), 1)
		var pijak := (a.x - b.x) / float(n)
		var dasar := a.y - (1.2 if k == 0 else 0.45)
		var w := _lebar_ruas(k)
		for j in n:
			var r1 := a.x - pijak * float(j)
			var r2 := r1 - pijak
			var puncak := a.y + naik * float(j + 1) / float(n) - 0.03
			var tengah_r := (r1 + r2) / 2.0
			var tinggi := puncak - dasar
			var warna := BATU if j % 2 == 0 else BATU.darkened(0.06)
			Rakit.kotak(st, Transform3D(basis, titik_sumbu(tengah_r, dasar + tinggi / 2.0)), Vector3(w, tinggi, pijak + 0.02), warna)
			for s: float in [-1.0, 1.0]:
				Rakit.kotak(st, Transform3D(basis, titik_sumbu(tengah_r, dasar + (tinggi + TINGGI_TEPI) / 2.0, s * (w / 2.0 + 0.17))), Vector3(0.34, tinggi + TINGGI_TEPI, pijak + 0.02), BATU_GELAP)

func _bangun_tabrakan() -> void:
	var segi := PackedVector3Array()
	for k in profil.size() - 1:
		var a := profil[k]
		var b := profil[k + 1]
		var w := _lebar_ruas(k) / 2.0 + 0.34
		var dasar := a.y - (1.2 if k == 0 else 0.45)
		var a_k := titik_sumbu(a.x, a.y, -w)
		var a_n := titik_sumbu(a.x, a.y, w)
		var b_k := titik_sumbu(b.x, b.y, -w)
		var b_n := titik_sumbu(b.x, b.y, w)
		segi.append_array([a_k, b_k, a_n, a_n, b_k, b_n])
		for s: float in [-1.0, 1.0]:
			var p := titik_sumbu(a.x, a.y, s * w)
			var q := titik_sumbu(b.x, b.y, s * w)
			var p0 := titik_sumbu(a.x, dasar, s * w)
			var q0 := titik_sumbu(b.x, dasar, s * w)
			segi.append_array([p0, q0, p, p, q0, q])
			var d := s * _lebar_ruas(k) / 2.0
			var naik := Vector3.UP * TINGGI_TEPI
			var pd := titik_sumbu(a.x, a.y, d)
			var qd := titik_sumbu(b.x, b.y, d)
			for t: Array in [[pd, qd], [p, q], [pd, p], [qd, q]]:
				var m: Vector3 = t[0]
				var n: Vector3 = t[1]
				segi.append_array([m, n, n + naik, m, n + naik, m + naik])
			segi.append_array([pd + naik, qd + naik, q + naik, pd + naik, q + naik, p + naik])
	var badan := StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	var cs := CollisionShape3D.new()
	var bentuk := ConcavePolygonShape3D.new()
	bentuk.set_faces(segi)
	bentuk.backface_collision = true
	cs.shape = bentuk
	badan.add_child(cs)
	for muka: PackedVector3Array in [lingkungan.candi_muka, muka_jalan]:
		if muka.is_empty():
			continue
		var cs2 := CollisionShape3D.new()
		var bentuk2 := ConcavePolygonShape3D.new()
		bentuk2.set_faces(muka)
		bentuk2.backface_collision = true
		cs2.shape = bentuk2
		badan.add_child(cs2)
	add_child(badan)
	for k in profil.size() - 1:
		var a := profil[k]
		var b := profil[k + 1]
		var n := maxi(int(ceil((b.y - a.y) / TINGGI_ANAK)), 1)
		var turun := (b.y - a.y) / float(n)
		KarakterJalan.tandai_tangga(badan, Transform3D(Basis(Vector3.UP.cross(depan), Vector3.UP, depan), titik_sumbu(b.x, b.y)), _lebar_ruas(k), (a.x - b.x) / float(n), turun, n, turun - 0.03)

func _stupa_terdekat(cincin: int) -> Vector3:
	var data: Array = CINCIN[cincin]
	var r: float = data[0]
	var n: int = data[1]
	var terbaik := Vector3.ZERO
	var nilai := -INF
	for i in n:
		var a := TAU * (float(i) + 0.5) / float(n)
		var lokal := hadap() * Vector3(cos(a) * r, 0, sin(a) * r)
		var d := lokal.normalized().dot(depan)
		if d > nilai:
			nilai = d
			terbaik = c + lokal + Vector3.UP * (y_atas + float(cincin + 1))
	return terbaik

func _rancang_titik() -> void:
	titik.clear()
	var stupa := _stupa_terdekat(0)
	var g1 := HiasanCandi.panel_terdekat(0, 8.0)
	var g2 := HiasanCandi.panel_terdekat(3, -8.0)
	var r3 := 10.5
	var h3 := tinggi_tangga(r3)
	titik.append({
		"pos": titik_sumbu(31.9, y0, g1),
		"lihat": titik_sumbu(setengah_teras(0), y0 + 1.2, g1),
		"kamera": titik_sumbu(34.6, y0 + 1.9, g1 - 2.2),
		"judul": "Relief Cerita",
		"fakta": "Borobudur punya 2.672 panel relief: 1.460 panel cerita dan 1.212 panel hiasan. Relief cerita dibaca searah jarum jam.",
	})
	var h2 := y0 + TINGGI_TERAS * 3.0
	titik.append({
		"pos": titik_sumbu(22.8, h2, g2),
		"lihat": titik_sumbu(setengah_teras(3), h2 + 1.2, g2),
		"kamera": titik_sumbu(25.6, h2 + 1.9, g2 + 2.2),
		"judul": "Lorong Teras Bertingkat",
		"fakta": "Tingkatan candi melambangkan tiga ranah: Kamadhatu di kaki, Rupadhatu di teras persegi, dan Arupadhatu di teras melingkar.",
	})
	titik.append({
		"pos": titik_sumbu(r3, h3),
		"lihat": stupa + Vector3.UP * 1.5,
		"kamera": titik_sumbu(r3 + 4.5, h3 + 2.6, 2.5),
		"judul": "Stupa Berterawang",
		"fakta": "Teras melingkar dikelilingi 72 stupa berterawang. Di dalam tiap stupa ada arca Buddha.",
	})
	titik.append({
		"pos": titik_sumbu(6.6, y_atas + 3.0),
		"lihat": c + Vector3.UP * (y_atas + 3.0 + 5.0),
		"kamera": titik_sumbu(17.0, y_atas + 7.5, 6.0),
		"judul": "Stupa Induk",
		"fakta": "Stupa induk adalah puncak Borobudur, candi Buddha terbesar di dunia. Borobudur menjadi Warisan Dunia UNESCO sejak 1991.",
	})
	for d in titik:
		d["selesai"] = false

func _bangun_penanda() -> void:
	for i in titik.size():
		var akar := Node3D.new()
		akar.position = titik[i]["pos"]
		Rakit.suar_tuju(akar, RADIUS_TITIK, 7.0, 0.06, EMAS)
		var tanda := Label3D.new()
		tanda.text = str(i + 1)
		tanda.font_size = 96
		tanda.outline_size = 18
		tanda.modulate = Color("fde68a")
		tanda.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		tanda.no_depth_test = true
		tanda.position.y = 2.6
		tanda.name = "Tanda"
		akar.add_child(tanda)
		akar.visible = false
		add_child(akar)
		penanda.append(akar)

func batasi(pos: Vector3) -> Vector3:
	var datar := Vector2(pos.x - c.x, pos.z - c.z)
	if datar.length() <= JARI_AREA:
		return pos
	var calon: Array[Vector3] = []
	var di_area := c + Vector3(datar.x, 0, datar.y).normalized() * JARI_AREA
	calon.append(Vector3(di_area.x, pos.y, di_area.z))
	var dekat := _jepit_jalan(pos)
	if dekat == pos:
		return pos
	calon.append(dekat)
	if jalur != null:
		var j := jalur.batasi(pos)
		if j == pos:
			return pos
		calon.append(j)
	var terbaik := calon[0]
	for q in calon:
		if Vector2(q.x - pos.x, q.z - pos.z).length() < Vector2(terbaik.x - pos.x, terbaik.z - pos.z).length():
			terbaik = q
	return terbaik

func _jepit_jalan(pos: Vector3) -> Vector3:
	var datar := Vector2(pos.x, pos.z)
	var jarak_min := INF
	var terdekat := Vector2.ZERO
	for k in jalan.size() - 1:
		var a := Vector2(jalan[k].x, jalan[k].z)
		var b := Vector2(jalan[k + 1].x, jalan[k + 1].z)
		var ab := b - a
		var f := clampf((datar - a).dot(ab) / maxf(ab.length_squared(), 0.0001), 0.0, 1.0)
		var q := a + ab * f
		var d := datar.distance_to(q)
		if d < jarak_min:
			jarak_min = d
			terdekat = q
	var izin := LEBAR_JALAN / 2.0 - 0.3
	if jarak_min <= izin:
		return pos
	var arah := (datar - terdekat).normalized()
	return Vector3(terdekat.x + arah.x * izin, pos.y, terdekat.y + arah.y * izin)

func siapkan_panel() -> void:
	if panel != null:
		return
	panel = PanelKuis.new()
	panel.teks_lanjut = "Lanjut jelajah"
	add_child(panel)
	panel.hangatkan()
	panel.dijawab.connect(_saat_dijawab)

func mulai(k: KarakterJalan, kam: KameraJalan, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat("candi")
	antrean.clear()
	siapkan_panel()
	for i in titik.size():
		titik[i]["selesai"] = false
		penanda[i].visible = true
		JalurEkspedisi.atur_suar(penanda[i])
	aktif = true
	sibuk = false
	tamat = false
	titik_aktif = -1

func pulihkan() -> void:
	if petualangan == null or petualangan.babak != "candi":
		return
	for i in titik.size():
		if petualangan.xp_sumber.has("candi.titik%d" % i):
			titik[i]["selesai"] = true
			penanda[i].visible = false
	if jumlah_selesai() == titik.size():
		_tamatkan()

func berhenti() -> void:
	aktif = false
	sibuk = false
	pemain = null
	kamera = null
	layar = null
	for p in penanda:
		p.visible = false
	if panel != null and panel.visible:
		panel.visible = false

func jumlah_selesai() -> int:
	var n := 0
	for d in titik:
		if d["selesai"]:
			n += 1
	return n

func titik_berikut(pos: Vector3) -> int:
	for i in titik.size():
		if not titik[i]["selesai"]:
			return i
	return -1

func arah_tuju(pos: Vector3) -> Vector3:
	var i := titik_berikut(pos)
	if i < 0:
		return Vector3.INF
	var p: Vector3 = titik[i]["pos"]
	var d := pos - c
	if Vector2(d.x, d.z).length() > JARI_AREA:
		var dekat := 0
		for k in jalan.size():
			if jalan[k].distance_squared_to(pos) < jalan[dekat].distance_squared_to(pos):
				dekat = k
		return jalan[mini(dekat + 2, jalan.size() - 1)]
	if absf(p.y - pos.y) < 1.2:
		return p
	var lantai := 0
	for k in profil.size():
		if absf(profil[k].y - pos.y) < absf(profil[lantai].y - pos.y):
			lantai = k
	if absf(d.dot(samping)) > 1.5:
		return titik_sumbu(profil[lantai].x + 0.8, pos.y)
	var berikut := clampi(lantai + (1 if p.y > pos.y else -1), 0, profil.size() - 1)
	return titik_sumbu(profil[berikut].x, profil[berikut].y)

func teks_tujuan(pos: Vector3) -> String:
	if tamat:
		return "Candi selesai dijelajahi"
	var i := titik_berikut(pos)
	if i < 0:
		return ""
	var p: Vector3 = titik[i]["pos"]
	return "Jelajahi candi %d/%d: %s  ·  %d m" % [jumlah_selesai(), titik.size(), titik[i]["judul"], int(pos.distance_to(p))]

func _ambil_soal() -> Dictionary:
	return BankSoal.ambil(antrean, bank)

func _process(dt: float) -> void:
	waktu += dt
	for i in penanda.size():
		var p := penanda[i]
		if not p.visible:
			continue
		var tanda := p.get_node("Tanda") as Label3D
		tanda.position.y = 2.6 + sin(waktu * 2.4 + float(i)) * 0.18

func _physics_process(_dt: float) -> void:
	if not aktif or sibuk or pemain == null:
		return
	var pos := pemain.global_position
	for i in titik.size():
		if titik[i]["selesai"]:
			continue
		var p: Vector3 = titik[i]["pos"]
		if Vector2(pos.x - p.x, pos.z - p.z).length() < RADIUS_TITIK and absf(pos.y - p.y) < 1.8:
			periksa(i)
			return

func periksa(i: int) -> void:
	sibuk = true
	titik_aktif = i
	var d := titik[i]
	penanda[i].visible = false
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "terkejut"
	if kamera != null:
		var tujuan := Transform3D(Basis(), d["kamera"]).looking_at(d["lihat"], Vector3.UP)
		kamera.sorot(tujuan, 1.3)
	pemain.lakukan("tunjuk", d["lihat"])
	if suara != null:
		suara.bunyi("gerbang", -6.0, 1.1)
	if layar != null:
		layar.umumkan("%d. %s" % [i + 1, d["judul"]], d["fakta"], 6.5)
	var adegan := Adegan.mulai(self, "candi.titik%d" % i, petualangan, kamera)
	await adegan.tunggu(3.2)
	if not aktif or titik_aktif != i:
		adegan.batal()
		return
	adegan.selesai()
	if adegan.dilewati and layar != null:
		layar.waktu_spanduk = 0.0
	if pemain != null:
		pemain.ekspresi = "fokus"
	var s := _ambil_soal()
	if s.is_empty():
		_saat_dijawab(false)
		return
	panel.tampil(s, "Kuis Candi · Titik %d dari %d" % [i + 1, titik.size()])

func _saat_dijawab(benar: bool) -> void:
	if not aktif or titik_aktif < 0:
		return
	var i := titik_aktif
	titik_aktif = -1
	titik[i]["selesai"] = true
	penanda[i].visible = false
	if petualangan != null:
		petualangan.catat_panel(panel)
		petualangan.tambah_xp(Petualangan.XP_BENDA, "candi.titik%d" % i)
	if layar != null and petualangan != null:
		layar.xp(petualangan.xp)
	if pemain != null:
		pemain.ekspresi = "santai"
		pemain.reaksi("gembira", 2.2)
		pemain.terkunci = false
	if kamera != null and pemain != null:
		kamera.ikuti(pemain, kamera.global_transform, kamera.yaw, 1.0)
	sibuk = false
	if jumlah_selesai() == titik.size():
		_tamatkan()
	elif layar != null:
		layar.umumkan("Potongan petunjuk %d dari %d" % [jumlah_selesai(), titik.size()], PETUNJUK[i], 5.0)

func _tamatkan() -> void:
	tamat = true
	aktif = false
	var dapat := Petualangan.XP_MISI
	if petualangan != null:
		dapat = petualangan.tambah_xp(Petualangan.XP_MISI, "candi.selesai")
		petualangan.capai("dermaga")
	if suara != null:
		suara.bunyi("suara_yey", -4.0, 1.0, "Suara")
	if layar != null and petualangan != null:
		layar.xp(petualangan.xp)
		layar.umumkan("Candi selesai dijelajahi!", "%s %s" % [Istilah.pengalaman(dapat), KESIMPULAN], 6.0)
	selesai.emit()
