class_name RintanganSungai
extends Node3D

signal kotak_kena(p: Perahu, kotak: KotakPertanyaan)
signal diserang(p: Perahu, jenis: String)

const RUSAK_BUAYA := 30.0
const RUSAK_TOMAN := 25.0
const JARI_PERAHU := 1.35
const JANGKAU_BUAYA := 13.0
const BAGIAN_JANGKAU := 0.4
const LAJU_BUAYA := 6.8
const LAMA_SERBU := 2.2
const JARAK_TOMAN := 30.0
const LAMA_TANDA := 1.1
const LAMA_LOMPAT := 1.35
const TINGGI_LOMPAT := 2.6
const ZONA_SEPI := 9.0
const BELAKANG_TIDUR := 45.0
const DEPAN_TIDUR := 165.0
const JAUH_BUIH := 150.0
const POLA_TAHAP := [
	{"urut": ["batu", "kayu", "batu"], "jarak": [28.0, 35.0], "lorong": 5.0},
	{"urut": ["buaya", "batu", "kayu", "buaya", "batu"], "jarak": [25.0, 31.0], "lorong": 4.6},
	{"urut": ["toman", "batu", "kayu", "toman", "buaya"], "jarak": [22.0, 28.0], "lorong": 4.4},
	{"urut": ["batu", "buaya", "toman", "kayu", "batu"], "jarak": [19.0, 25.0], "lorong": 4.2},
	{"urut": ["toman", "batu", "buaya", "kayu", "batu", "toman"], "jarak": [16.0, 21.0], "lorong": 4.0},
]

var alur: AlurSungai
var perahu: Array[Perahu] = []
var suara: AudioManager
var batu: Array[Dictionary] = []
var celah_sempit: Array[Dictionary] = []
var kayu: Array[Dictionary] = []
var buaya: Array[Dictionary] = []
var toman: Array[Dictionary] = []
var kotak: Array[KotakPertanyaan] = []
var deret_kotak: Array[float] = []
var aktif := false
var tetap: Array[Dictionary] = []
var jaga_awal := -INF
var jaga_akhir := INF
var rng := RandomNumberGenerator.new()
var waktu := 0.0
var halus: GerakHalus
var bahan_buih: StandardMaterial3D

func bangun(a: AlurSungai, s_tahap: Array[float], s_akhir: float, s_kotak: Array[float], s_sepi: Array[float]) -> void:
	alur = a
	rng.seed = 7_17_45
	deret_kotak = s_kotak
	bahan_buih = StandardMaterial3D.new()
	bahan_buih.albedo_texture = Perahu.tekstur_buih()
	bahan_buih.albedo_color = Color(1, 1, 1, 0.55)
	bahan_buih.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bahan_buih.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bahan_buih.cull_mode = BaseMaterial3D.CULL_DISABLED
	var st_batu := Rakit.baru()
	for n in s_tahap.size():
		var pola: Dictionary = POLA_TAHAP[mini(n, POLA_TAHAP.size() - 1)]
		var urutan: Array = pola["urut"]
		var selang: Array = pola["jarak"]
		var batas: float = s_tahap[n + 1] if n + 1 < s_tahap.size() else s_akhir - 26.0
		var s := s_tahap[n] + (50.0 if n == 0 else 18.0)
		var k := 0
		while s < batas - 6.0:
			var sepi := false
			for q in s_kotak + s_sepi:
				if absf(s - float(q)) < ZONA_SEPI:
					sepi = true
			if sepi:
				s += ZONA_SEPI
				continue
			match urutan[k % urutan.size()]:
				"batu":
					_tanam_batu(st_batu, s, pola["lorong"])
				"kayu":
					_tanam_kayu(s)
				"buaya":
					_tanam_buaya(s)
				"toman":
					_tanam_toman(s)
			k += 1
			s += rng.randf_range(selang[0], selang[1])
	var mi := Rakit.pasang(self, st_batu, BahanAlam.batu(0.95))
	mi.name = "BatuSungai"
	for sk in s_kotak:
		var w := alur.lebar_di(sk)
		for f: float in [-0.24, 0.0, 0.24]:
			var kp := KotakPertanyaan.new()
			add_child(kp)
			kp.global_position = alur.posisi(sk, f * w) + Vector3.DOWN * 0.3
			kotak.append(kp)

func pakai(daftar: Array[Perahu], sr: AudioManager) -> void:
	perahu = daftar
	suara = sr
	for p in perahu:
		for b in batu:
			p.tambah_rintangan(b["p"], b["p"], b["r"], 1.0)
		for c in celah_sempit:
			p.tambah_rintangan(c["a"], c["b"], c["w"], 1.0)
		for b in tetap:
			p.tambah_rintangan(b["a"], b["b"], b["w"], 0.4)
	aktif = true

func pulihkan() -> void:
	for c in buaya:
		c["tahap"] = "intai"
		c["jeda"] = 2.0
		c["p"] = c["rumah"]
	for t in toman:
		t["tahap"] = "tunggu"
		t["jeda"] = 2.0
		(t["node"] as Node3D).visible = false
	for kp in kotak:
		kp.aktif = true
		kp.inti.visible = true

func _buih(induk: Node3D, ukuran: float) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var bidang := PlaneMesh.new()
	bidang.size = Vector2(ukuran, ukuran)
	bidang.material = bahan_buih
	m.mesh = bidang
	m.visibility_range_end = JAUH_BUIH
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	induk.add_child(m)
	return m

func _tanam_batu(st: SurfaceTool, s: float, lorong: float) -> void:
	var w := alur.lebar_di(s)
	var batas := w / 2.0 - 3.0
	var tengah := rng.randf_range(-0.28, 0.28) * w
	for n in 3:
		var r := rng.randf_range(0.8, 1.5)
		var sisi := -1.0 if n == 0 else 1.0
		if n == 2:
			sisi = -signf(tengah)
		var lintang := tengah + sisi * (lorong + r + rng.randf_range(0.0, 1.4) + (3.6 if n == 2 else 0.0))
		if absf(lintang) > batas:
			continue
		var sb := s + rng.randf_range(-3.0, 3.0)
		var p := alur.posisi(sb, lintang)
		for lain in batu:
			if p.distance_to(lain["p"]) < r + float(lain["r"]) + Perahu.JARI_TABRAK + 0.4:
				celah_sempit.append({"a": lain["p"], "b": p, "w": minf(r, lain["r"])})
		batu.append({"p": p, "r": r, "s": sb, "l": lintang})
		var warna := Color("7d776c").lerp(Color("5f5a52"), rng.randf())
		Rakit.gumpal(st, p + Vector3.UP * 0.05, Vector3(r * 1.05, r * 0.75, r), warna, rng, 4, 7)
		Rakit.gumpal(st, p + Vector3(r * 0.35, r * 0.45, -r * 0.2), Vector3(r * 0.55, r * 0.35, r * 0.5), Color("5b7a3a"), rng, 3, 6)
		if rng.randf() < 0.6:
			var kecil := p + Vector3(rng.randf_range(-1.6, 1.6), 0, rng.randf_range(-1.6, 1.6)) * r
			Rakit.gumpal(st, kecil, Vector3(0.45, 0.32, 0.4) * r, warna.lightened(0.08), rng, 3, 6)
		var b := _buih(self, r * 3.6)
		b.global_position = Vector3(p.x, alur.y_air + 0.04, p.z)

func _tanam_kayu(s: float) -> void:
	var w := alur.lebar_di(s)
	var node := Node3D.new()
	add_child(node)
	var st := Rakit.baru()
	var panjang := rng.randf_range(3.6, 5.0)
	Rakit.tabung(st, [Vector3(0, 0, -panjang / 2.0), Vector3(0, 0.03, 0), Vector3(0, 0, panjang / 2.0)], [0.32, 0.36, 0.3], 7, Color("5d4128"), Color("6e4e30"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0, panjang / 2.0 + 0.01)), Vector3(0.5, 0.5, 0.02), Color("b88a55"))
	Rakit.tabung(st, [Vector3(0, 0.1, 0.6), Vector3(0.45, 0.5, 0.9), Vector3(0.7, 0.75, 1.0)], [0.09, 0.06, 0.03], 5, Color("5d4128"))
	Rakit.daun(st, Vector3(0.7, 0.75, 1.0), Vector3(0.4, 0.2, 0.3), 0.8, 0.22, 0.2, Color("587a2c"), 4, 0.0)
	Rakit.pasang(node, st, BahanAlam.kayu(0.9, true))
	var buih := _buih(node, panjang + 1.2)
	buih.position = Vector3(0, 0.12, 0)
	buih.scale = Vector3(0.45, 1.0, 1.0)
	var lintang := rng.randf_range(-0.3, 0.3) * w
	kayu.append({"node": node, "s0": s - 10.0, "s1": s + 22.0, "s": s, "lintang": lintang, "panjang": panjang, "sudut": rng.randf_range(0.6, 1.4) * (1.0 if rng.randf() < 0.5 else -1.0), "putar": rng.randf_range(-0.12, 0.12)})

func _model_buaya() -> Node3D:
	var akar := Node3D.new()
	var st := Rakit.baru()
	var hijau := Color("4b5a2c")
	var perut := Color("a29a63")
	Rakit.tabung(st, [Vector3(0, 0, -1.9), Vector3(0, 0.02, -1.1), Vector3(0, 0.04, -0.2), Vector3(0, 0.05, 0.6), Vector3(0, 0.02, 1.1)], [0.05, 0.16, 0.3, 0.34, 0.24], 7, hijau)
	for i in 9:
		var z := lerpf(-1.6, 0.8, float(i) / 8.0)
		var t := lerpf(0.05, 0.12, sin(PI * float(i) / 8.0))
		for sx: float in [-0.09, 0.09]:
			Rakit.kotak(st, Transform3D(Basis(Vector3.UP, 0.4), Vector3(sx, lerpf(0.1, 0.33, sin(PI * float(i) / 8.0)) + 0.02, z)), Vector3(0.06, t, 0.08), Color("3a4722"))
	for sx: float in [-1.0, 1.0]:
		for z: float in [-0.25, 0.65]:
			Rakit.tabung(st, [Vector3(sx * 0.25, -0.05, z), Vector3(sx * 0.5, -0.18, z + 0.1), Vector3(sx * 0.58, -0.28, z + 0.25)], [0.08, 0.06, 0.05], 5, hijau)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, -0.12, 0.2)), Vector3(0.46, 0.08, 1.3), perut)
	var kepala := Node3D.new()
	kepala.name = "Kepala"
	kepala.position = Vector3(0, 0.04, 1.1)
	akar.add_child(kepala)
	var sk := Rakit.baru()
	Rakit.tabung(sk, [Vector3(0, 0.02, 0), Vector3(0, 0.0, 0.5), Vector3(0, -0.02, 1.05)], [0.2, 0.14, 0.09], 7, hijau)
	for sx: float in [-0.11, 0.11]:
		Rakit.gumpal(sk, Vector3(sx, 0.17, 0.12), Vector3(0.07, 0.07, 0.08), Color("d6b62a"), rng, 3, 6)
		Rakit.kotak(sk, Transform3D(Basis(), Vector3(sx, 0.18, 0.19)), Vector3(0.02, 0.06, 0.01), Color("111111"))
	for i in 7:
		var z := lerpf(0.25, 0.95, float(i) / 6.0)
		for sx: float in [-1.0, 1.0]:
			Rakit.kotak(sk, Transform3D(Basis(), Vector3(sx * lerpf(0.14, 0.08, float(i) / 6.0), -0.06, z)), Vector3(0.02, 0.05, 0.02), Color("f1ead0"))
	Rakit.pasang(kepala, sk, Rakit.bahan_warna(0.8))
	var rahang := Node3D.new()
	rahang.name = "Rahang"
	rahang.position = Vector3(0, -0.06, 0.05)
	kepala.add_child(rahang)
	var sr := Rakit.baru()
	Rakit.tabung(sr, [Vector3(0, 0, 0), Vector3(0, -0.02, 0.5), Vector3(0, -0.02, 0.95)], [0.13, 0.1, 0.06], 6, perut, hijau)
	Rakit.pasang(rahang, sr, Rakit.bahan_warna(0.8))
	Rakit.pasang(akar, st, Rakit.bahan_warna(0.8))
	return akar

func _tanam_buaya(s: float) -> void:
	var w := alur.lebar_di(s)
	var sisi := -1.0 if rng.randf() < 0.5 else 1.0
	var lintang := sisi * (w / 2.0 - 1.4)
	var rumah := alur.posisi(s, lintang)
	var node := _model_buaya()
	node.scale = Vector3.ONE * 1.3
	add_child(node)
	var riak := _buih(node, 3.2)
	riak.position = Vector3(0, 0.12, 0.3)
	riak.scale = Vector3(0.5, 1.0, 1.0)
	var hadap := atan2(-alur.kanan(s).x * sisi, -alur.kanan(s).z * sisi)
	buaya.append({"node": node, "rumah": rumah, "p": rumah, "yaw": hadap, "yaw_rumah": hadap, "tahap": "intai", "jeda": 0.0, "waktu": 0.0, "sasaran": null, "s": s, "naik": -0.22, "gigit": 0.0, "i": alur.proyeksi(rumah)["i"], "l": lintang, "jangkau": minf(JANGKAU_BUAYA, w * BAGIAN_JANGKAU)})
	node.global_position = rumah

func _model_toman() -> Node3D:
	var akar := Node3D.new()
	var st := Rakit.baru()
	var gelap := Color("2f3a33")
	var sisi := Color("c4682a")
	Rakit.gumpal(st, Vector3(0, 0, 0), Vector3(0.32, 0.36, 1.0), gelap, rng, 4, 8)
	Rakit.gumpal(st, Vector3(0, -0.06, 0.15), Vector3(0.3, 0.25, 0.7), sisi, rng, 3, 7)
	Rakit.gumpal(st, Vector3(0, 0.02, 0.95), Vector3(0.24, 0.24, 0.32), gelap, rng, 3, 7)
	Rakit.segi3(st, Vector3(0, 0.05, -0.9), Vector3(0, 0.55, -1.45), Vector3(0, -0.45, -1.45), Vector3.RIGHT, gelap)
	Rakit.segi3(st, Vector3(0, 0.05, -0.9), Vector3(0, -0.45, -1.45), Vector3(0, 0.55, -1.45), Vector3.LEFT, gelap)
	Rakit.segi3(st, Vector3(0, 0.3, 0.4), Vector3(0, 0.42, -0.7), Vector3(0, 0.3, -0.8), Vector3.RIGHT, gelap)
	Rakit.segi3(st, Vector3(0, 0.3, 0.4), Vector3(0, 0.3, -0.8), Vector3(0, 0.42, -0.7), Vector3.LEFT, gelap)
	for sx: float in [-0.17, 0.17]:
		Rakit.gumpal(st, Vector3(sx, 0.08, 1.1), Vector3(0.05, 0.05, 0.05), Color("e8c030"), rng, 3, 5)
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, -0.08, 1.2)), Vector3(0.28, 0.04, 0.1), Color("7a1f1f"))
	Rakit.pasang(akar, st, Rakit.bahan_warna(0.6, true))
	return akar

func _tanam_toman(s: float) -> void:
	var w := alur.lebar_di(s)
	var arah := -1.0 if rng.randf() < 0.5 else 1.0
	var node := _model_toman()
	node.visible = false
	add_child(node)
	var tanda := _buih(self, 3.5)
	tanda.visible = false
	var semprot := CPUParticles3D.new()
	semprot.amount = 30
	semprot.lifetime = 0.9
	semprot.one_shot = true
	semprot.explosiveness = 0.9
	semprot.emitting = false
	semprot.direction = Vector3.UP
	semprot.spread = 35.0
	semprot.gravity = Vector3(0, -12, 0)
	semprot.initial_velocity_min = 3.0
	semprot.initial_velocity_max = 6.0
	semprot.scale_amount_min = 0.1
	semprot.scale_amount_max = 0.22
	semprot.mesh = EfekBenturan.butiran(1.5, Color(0.9, 0.97, 1.0, 0.95))
	add_child(semprot)
	toman.append({"node": node, "tanda": tanda, "semprot": semprot, "s": s, "dari": -arah * w * 0.38, "ke": arah * w * 0.38, "tahap": "tunggu", "waktu": 0.0, "jeda": 0.0, "kena": []})

func _process(_dt: float) -> void:
	if aktif and halus != null:
		halus.tampil(Engine.get_physics_interpolation_fraction())

func _physics_process(dt: float) -> void:
	if not aktif or alur == null:
		return
	waktu += dt
	if halus == null:
		halus = GerakHalus.new()
		for d: Dictionary in kayu + buaya + toman:
			halus.daftar(d["node"])
	halus.pulih()
	_atur_jaga()
	_proses_kayu(dt)
	_proses_buaya(dt)
	_proses_toman(dt)
	halus.rekam()
	for i in kotak.size():
		var kp := kotak[i]
		kp.visible = _jaga(deret_kotak[i / 3])
		if not kp.aktif or not kp.visible:
			continue
		for p in perahu:
			if not p.tenggelam and kp.kena(p.global_position + Vector3.UP * 1.2):
				kp.ambil()
				if suara != null:
					suara.bunyi_3d("kotak_pecah", kp.global_position + Vector3.UP, -4.0)
				kotak_kena.emit(p, kp)
				break

func _atur_jaga() -> void:
	jaga_awal = INF
	jaga_akhir = -INF
	for p in perahu:
		var s := alur.s_idx(p.idx_kini)
		jaga_awal = minf(jaga_awal, s - BELAKANG_TIDUR)
		jaga_akhir = maxf(jaga_akhir, s + DEPAN_TIDUR)

func _jaga(s: float) -> bool:
	return s > jaga_awal and s < jaga_akhir

func _proses_kayu(dt: float) -> void:
	for k in kayu:
		(k["node"] as Node3D).visible = _jaga(k["s"])
		if not (k["node"] as Node3D).visible:
			continue
		var s: float = k["s"] + Perahu.laju_arus() * dt
		if s > float(k["s1"]):
			s = k["s0"]
		k["s"] = s
		k["sudut"] = float(k["sudut"]) + float(k["putar"]) * dt
		var pusat := alur.posisi(s, k["lintang"])
		var turun := alur.hilir(s)
		var yaw := atan2(turun.x, turun.z) + float(k["sudut"])
		var node: Node3D = k["node"]
		node.global_position = pusat + Vector3.UP * (0.02 + sin(waktu * 1.7 + s) * 0.04)
		node.global_rotation = Vector3(sin(waktu * 1.3 + s) * 0.05, yaw, 0)
		var sumbu := Vector3(sin(yaw), 0, cos(yaw))
		var a := pusat - sumbu * float(k["panjang"]) / 2.0
		var b := pusat + sumbu * float(k["panjang"]) / 2.0
		for p in perahu:
			if p.tenggelam:
				continue
			var q := Geometry3D.get_closest_point_to_segment(Vector3(p.global_position.x, pusat.y, p.global_position.z), a, b)
			var d := Vector3(p.global_position.x - q.x, 0, p.global_position.z - q.z)
			var batas := 0.36 + JARI_PERAHU
			if d.length() < batas and d.length() > 0.001:
				var n := d.normalized()
				var masuk := maxf(-p.kecepatan.dot(n), 0.0)
				p.global_position += n * (batas - d.length())
				if masuk > 0.4:
					p.hantam(n * masuk * 1.3, clampf((masuk - 1.5) * 3.0, 0.0, 18.0), masuk * 0.35)
					p.percik(clampf(masuk / 6.0, 0.25, 1.0), q)
					p.menabrak.emit(clampf(masuk / 6.0, 0.0, 1.0))
					if suara != null:
						suara.bunyi_3d("benturan", q, -6.0, randf_range(0.7, 0.85))

func _proses_buaya(dt: float) -> void:
	for c in buaya:
		var node: Node3D = c["node"]
		node.visible = _jaga(c["s"])
		if not node.visible:
			continue
		var p: Vector3 = c["p"]
		c["jeda"] = maxf(float(c["jeda"]) - dt, 0.0)
		var naik_mau := -0.1
		var buka := 0.05
		match String(c["tahap"]):
			"intai":
				c["yaw"] = lerp_angle(float(c["yaw"]), float(c["yaw_rumah"]), 1.0 - exp(-1.5 * dt))
				p = p.lerp(c["rumah"], 1.0 - exp(-0.8 * dt))
				if float(c["jeda"]) <= 0.0:
					var terdekat: Perahu = null
					var jarak: float = c["jangkau"]
					for b in perahu:
						if b.tenggelam:
							continue
						var d := Vector2(b.global_position.x - p.x, b.global_position.z - p.z).length()
						if d < jarak:
							jarak = d
							terdekat = b
					if terdekat != null:
						c["tahap"] = "serbu"
						c["waktu"] = 0.0
						c["sasaran"] = terdekat
						if suara != null:
							suara.bunyi_3d("cipratan", p, -8.0, 0.7)
			"serbu":
				c["waktu"] = float(c["waktu"]) + dt
				naik_mau = 0.02
				buka = 0.55
				var b: Perahu = c["sasaran"]
				var tuju := b.global_position + b.kecepatan * 0.25
				var d := Vector3(tuju.x - p.x, 0, tuju.z - p.z)
				if d.length() > 0.01:
					c["yaw"] = lerp_angle(float(c["yaw"]), atan2(d.x, d.z), 1.0 - exp(-6.0 * dt))
				var maju := Vector3(sin(float(c["yaw"])), 0, cos(float(c["yaw"])))
				p += maju * LAJU_BUAYA * JalurEkspedisi.angka("laju_bahaya") * dt
				var jarak := Vector2(b.global_position.x - p.x, b.global_position.z - p.z).length()
				if jarak < 2.1 and not b.tenggelam:
					b.hantam(maju * 2.5, RUSAK_BUAYA * JalurEkspedisi.angka("rusak"), 1.2 * (1.0 if randf() < 0.5 else -1.0))
					b.percik(1.0, p)
					b.menabrak.emit(0.9)
					diserang.emit(b, "buaya")
					if suara != null:
						suara.bunyi_3d("gigit", p + Vector3.UP * 0.4, -2.0, randf_range(0.9, 1.05))
					c["tahap"] = "mundur"
					c["gigit"] = 0.35
					c["jeda"] = 7.0
				elif float(c["waktu"]) > LAMA_SERBU:
					c["tahap"] = "mundur"
					c["jeda"] = 3.0
			"mundur":
				var rumah: Vector3 = c["rumah"]
				var d := Vector3(rumah.x - p.x, 0, rumah.z - p.z)
				if d.length() < 0.6:
					c["tahap"] = "intai"
				else:
					c["yaw"] = lerp_angle(float(c["yaw"]), atan2(d.x, d.z), 1.0 - exp(-3.0 * dt))
					p += d.normalized() * minf(3.2 * dt, d.length())
				naik_mau = -0.26
		var pr := alur.proyeksi(p, int(c["i"]))
		c["i"] = int(pr["i"])
		c["l"] = float(pr["lintang"])
		var batas := float(pr["lebar"]) / 2.0 - 0.8
		if absf(float(pr["lintang"])) > batas:
			p -= alur.kanan(float(pr["s"])) * (absf(float(pr["lintang"])) - batas) * signf(float(pr["lintang"]))
		c["p"] = p
		c["gigit"] = maxf(float(c["gigit"]) - dt, 0.0)
		if float(c["gigit"]) > 0.0:
			buka = 0.0
		c["naik"] = lerpf(float(c["naik"]), naik_mau, 1.0 - exp(-4.0 * dt))
		node.global_position = Vector3(p.x, alur.y_air + float(c["naik"]) + sin(waktu * 1.4 + float(c["s"])) * 0.03, p.z)
		node.global_rotation = Vector3(0, float(c["yaw"]), 0)
		var kepala := node.get_node("Kepala") as Node3D
		var rahang := kepala.get_node("Rahang") as Node3D
		kepala.rotation.x = lerpf(kepala.rotation.x, -buka * 0.45, 1.0 - exp(-14.0 * dt))
		rahang.rotation.x = lerpf(rahang.rotation.x, buka * 0.6, 1.0 - exp(-14.0 * dt))

func _proses_toman(dt: float) -> void:
	for t in toman:
		if not _jaga(t["s"]):
			continue
		t["jeda"] = maxf(float(t["jeda"]) - dt, 0.0)
		var s: float = t["s"]
		var node: Node3D = t["node"]
		var tanda: MeshInstance3D = t["tanda"]
		match String(t["tahap"]):
			"tunggu":
				if float(t["jeda"]) > 0.0:
					continue
				for b in perahu:
					if b.tenggelam:
						continue
					var pr := alur.proyeksi(b.global_position, b.idx_kini)
					var di_depan := s - float(pr["s"])
					if di_depan > 6.0 and di_depan < JARAK_TOMAN:
						t["tahap"] = "tanda"
						t["waktu"] = 0.0
						t["kena"] = []
						tanda.visible = true
						tanda.global_position = alur.posisi(s, t["dari"]) + Vector3.UP * 0.05
						break
			"tanda":
				t["waktu"] = float(t["waktu"]) + dt
				var f := float(t["waktu"]) / (LAMA_TANDA * JalurEkspedisi.angka("awas"))
				tanda.scale = Vector3.ONE * (0.6 + 0.6 * fmod(f * 3.0, 1.0))
				if f >= 1.0:
					t["tahap"] = "lompat"
					t["waktu"] = 0.0
					node.visible = true
					tanda.visible = false
					_cipratan(t, alur.posisi(s, t["dari"]))
			"lompat":
				t["waktu"] = float(t["waktu"]) + dt
				var f := clampf(float(t["waktu"]) / LAMA_LOMPAT, 0.0, 1.0)
				var lintang := lerpf(float(t["dari"]), float(t["ke"]), f)
				var tinggi := TINGGI_LOMPAT * sin(PI * f)
				var pos := alur.posisi(s, lintang) + Vector3.UP * (tinggi - 0.2)
				var arah := alur.kanan(s) * signf(float(t["ke"]) - float(t["dari"]))
				node.global_position = pos
				var condong := -atan2(TINGGI_LOMPAT * PI * cos(PI * f), absf(float(t["ke"]) - float(t["dari"])))
				node.global_basis = Basis(Vector3.UP, atan2(arah.x, arah.z)) * Basis(Vector3.RIGHT, condong) * Basis(Vector3(0, 0, 1), sin(waktu * 18.0) * 0.08)
				if tinggi < 1.8:
					for b in perahu:
						if b.tenggelam or (t["kena"] as Array).has(b):
							continue
						var d := Vector2(b.global_position.x - pos.x, b.global_position.z - pos.z).length()
						if d < 1.9:
							(t["kena"] as Array).append(b)
							b.hantam(arah * 3.5, RUSAK_TOMAN * JalurEkspedisi.angka("rusak"), 2.2 * signf(arah.dot(b.maju().cross(Vector3.UP)) + 0.001))
							b.percik(1.0, pos)
							b.menabrak.emit(1.0)
							diserang.emit(b, "toman")
							if suara != null:
								suara.bunyi_3d("benturan", pos, -2.0, 0.65)
				if f >= 1.0:
					node.visible = false
					_cipratan(t, alur.posisi(s, t["ke"]))
					t["tahap"] = "tunggu"
					t["jeda"] = 4.5
					var tukar: float = t["dari"]
					t["dari"] = t["ke"]
					t["ke"] = tukar

func _cipratan(t: Dictionary, p: Vector3) -> void:
	var sp: CPUParticles3D = t["semprot"]
	sp.global_position = p + Vector3.UP * 0.1
	sp.restart()
	sp.emitting = true
	if suara != null:
		suara.bunyi_3d("cipratan", p, -4.0, randf_range(0.8, 0.95))

func bahaya() -> Array[Dictionary]:
	var hasil: Array[Dictionary] = []
	for b in tetap:
		if _jaga(b["s"]):
			hasil.append(b)
	for b in batu:
		if _jaga(b["s"]):
			hasil.append({"s": b["s"], "l": b["l"], "r": float(b["r"]) + 0.6})
	for k in kayu:
		if not _jaga(k["s"]):
			continue
		hasil.append({"s": k["s"], "l": k["lintang"], "r": float(k["panjang"]) / 2.0 + 0.4})
	for c in buaya:
		if String(c["tahap"]) != "mundur" and _jaga(c["s"]):
			hasil.append({"s": c["s"], "l": c["l"], "r": 3.5})
	for t in toman:
		if String(t["tahap"]) != "tunggu" and _jaga(t["s"]):
			var s: float = t["s"]
			for f: float in [0.0, 0.5, 1.0]:
				hasil.append({"s": s, "l": lerpf(float(t["dari"]), float(t["ke"]), f), "r": 2.4})
	return hasil
