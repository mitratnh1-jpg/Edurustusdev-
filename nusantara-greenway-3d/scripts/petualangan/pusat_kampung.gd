class_name PusatKampung
extends Node3D

signal buka_bab(id: String)
signal ganti_karakter(id: String)

const JARAK_AKSI := 2.8
const U_MIN := -29
const U_MAKS := 100
const U_AWAL := -5.0
const U_SAMBUT := -11.0
const S_MIN := 9.8
const S_MAKS := 34.0
const TINGGI_PADAT := 5.0
const PETAK := 8.0
const WARNA_SORE := Color("ffdfae")
const TEMPAT := [
	{"id": "lapangan", "nama": "Lapangan Kampung", "aksi": "LAPANGAN", "u": -16.0, "warna": Color("f87171")},
	{"id": "galeri", "nama": "Galeri Peninggalan", "aksi": "LIHAT GALERI", "u": -8.0, "warna": Color("fbbf24")},
	{"id": "papan", "nama": "Papan Perjalanan", "aksi": "BACA PAPAN", "u": -0.5, "warna": Color("60a5fa")},
	{"id": "balai", "nama": "Balai Kampung", "aksi": "MASUK BALAI", "u": 7.5, "warna": Color("facc15")},
	{"id": "bengkel", "nama": "Bengkel", "aksi": "BUKA BENGKEL", "u": 24.5, "warna": Color("fb923c")},
	{"id": "pemandu", "nama": "Rumah Pemandu", "aksi": "TEMUI PEMANDU", "u": 43.0, "ds": 0.6, "warna": Color("4ade80")},
	{"id": "dermaga", "nama": "Dermaga", "aksi": "KE DERMAGA", "u": 72.0, "warna": Color("38bdf8")},
]
const PENGHUNI := [
	["ibu_ratna", -13.0, 3.0, "diam"], ["budi", -18.5, 2.6, "sorak"], ["wulan", -10.5, 2.9, "lambai"], ["pak_made", 2.0, 2.6, "bicara"],
	["ibu_sinta", 3.4, 2.7, "diam"], ["pak_tulus", 27.4, 2.6, "bicara"], ["yosef", 40.0, 2.7, "lambai"], ["laras", 69.0, 2.6, "lambai"],
]
const KATA_SAMBUT := "Selamat datang kembali, anak-anak! Akhirnya kalian pulang juga. Kami sudah menunggu kabar dari perjalanan kalian."
const KATA_PEMANDU := "Kami berhasil menemukan rahasia yang selama ini tersembunyi. Namun, yang paling berharga bukanlah peninggalan yang kami bawa, melainkan pengalaman dan pengetahuan yang kami dapatkan."
const KATA_BUKTI := "Kalian telah membuktikan bahwa keberanian, kerja sama, dan semangat belajar dapat membawa kita melewati tantangan yang paling sulit sekalipun."
const KATA_PETA := "Ada satu hal yang belum kita pahami. Peta ini ternyata menunjukkan tempat lain yang belum pernah dijelajahi siapa pun."
const KATA_LANJUT := "Sepertinya perjalanan kita belum benar-benar berakhir."
const KATA_PENUTUP := "Setiap perjalanan meninggalkan jejak.\nSetiap pengetahuan membuka jalan menuju petualangan baru."
const KATA_GALERI := "Dari relief kapal di candi sampai kristal di dalam bumi, semuanya bercerita hal yang sama: leluhur Nusantara berani berlayar, tekun belajar, dan menjaga alam bersama."
const KATA_TAMAT := "EKSPEDISI NUSANTARA\n\nPerjalanan Berhasil Diselesaikan!\nTerima kasih telah menjadi bagian dari perjalanan ini.\n\nTamat — Petualangan Utama"
const BAB_ULANG := ["balap", "candi", "sungai", "laut", "pulau", "gua", "perut", "jantung"]
const CERITA := [
	["Bab 1: Berpacu dulu", "Ekspedisi dibuka dengan lomba kart keliling sawah, kampung, dan pantai.", "Lepas gas sebelum tikungan tajam, lalu gas penuh saat keluar tikungan. Gerbang pengetahuan memberi tenaga tambahan."],
	["Bab 2: Cerita di batu", "Candi Borobudur dibangun pada abad ke-8 sampai ke-9. Dindingnya penuh relief yang bercerita.", "Baca relief searah jarum jam, mulai dari sisi timur."],
	["Bab 3: Arus sungai", "Perahu bermesin menyusuri sungai sampai muara.", "Kurangi gas sebelum batu dan kayu hanyut. Perahu butuh jarak untuk berbelok."],
	["Bab 4: Kapal pinisi", "Pinisi adalah kapal layar dari Sulawesi Selatan. Seni membuatnya diakui UNESCO pada 2017.", "Temui awak yang punya tanda seru. Tiga angka sandi tersembunyi di kapal."],
	["Bab 5: Pulau Rahasia", "Tiga keping pengetahuan membuka pintu batu di pulau.", "Cari lima kerang emas di pantai dan peti di balik air terjun."],
	["Bab 6: Dalam gua", "Stalaktit menggantung di atap gua, stalagmit tumbuh dari lantai.", "Tunggu batu jatuh lewat dulu, baru berlari."],
	["Bab 7: Perut bumi", "Di bawah tanah ada danau, kristal, dan cahaya.", "Naiki batu bergerak saat sudah dekat, lalu lompat ke tengahnya."],
	["Bab 8: Jantung Bumi", "Semua petunjuk disatukan di balai kuno.", "Urutan altar mengikuti urutan perjalananmu. Lompat tepat saat gelombang sampai di kaki."],
]

var dunia: Node3D
var kampung: KampungNusantara
var trek: TrackBuilder
var pemain: KarakterJalan
var kamera: KameraPerahu
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var ui: LayarPulang
var aktif := false
var sibuk := false
var sesi := 0
var waktu := 0.0
var idx_u := 0
var dekat := -1
var titik: Array[Vector3] = []
var tanda: Array[Node3D] = []
var warga := {}
var badan: StaticBody3D
var badan_tipis: StaticBody3D
var tabrak_kart: StaticBody3D
var peta: Node3D
var adegan: Adegan
var warna_asli := Color.WHITE
var halaman := 0

func siapkan(d: Node3D) -> void:
	dunia = d
	visible = false
	set_process(false)

func _bangun() -> void:
	if badan != null:
		return
	kampung = dunia.lingkungan.find_child("KampungNusantara", true, false)
	trek = dunia.trek
	badan = StaticBody3D.new()
	add_child(badan)
	badan_tipis = Penghalang.badan(self)
	var tanah := CollisionShape3D.new()
	tanah.shape = (kampung.get_node("Tanah") as MeshInstance3D).mesh.create_trimesh_shape()
	badan.add_child(tanah)
	tanah.global_transform = (kampung.get_node("Tanah") as Node3D).global_transform
	for r: Dictionary in KampungNusantara.RUMAH:
		_silinder(kampung.pusat[r["rumah"]], float(r["jari"]) * 0.6)
	for q: Array in [[-23.0, 14.5, 2.6], [-17.5, 21.0, 2.2], [14.5, 27.0, 1.5], [75.5, 26.5, 2.6]]:
		_silinder(kampung.di_tanah(q[0], q[1]), q[2])
	var st := Rakit.baru()
	for i in TEMPAT.size():
		var t: Dictionary = TEMPAT[i]
		var u: float = t["u"]
		var p := kampung.di_tanah(u, kampung.jalur(u) + float(t.get("ds", 2.2)))
		titik.append(p)
		var akar := Node3D.new()
		add_child(akar)
		akar.global_position = p
		Rakit.suar_tuju(akar, 1.5, 0.0 if t["id"] == "papan" else 3.0, 0.12, t["warna"])
		var nama := Label3D.new()
		nama.text = t["nama"]
		nama.font = Huruf.tebal()
		nama.font_size = 48
		nama.pixel_size = 0.0075
		nama.outline_size = 14
		nama.outline_modulate = Color(0.04, 0.07, 0.15)
		nama.modulate = (t["warna"] as Color).lightened(0.35)
		nama.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		nama.position.y = 3.4
		nama.visibility_range_begin = 5.0
		nama.visibility_range_end = 28.0
		nama.no_depth_test = true
		akar.add_child(nama)
		tanda.append(akar)
		if t["id"] == "papan":
			_buat_papan(st, u)
	var papan := Rakit.pasang(self, st, Rakit.bahan_warna(0.85))
	Penghalang.muka(badan_tipis, papan.global_transform * papan.mesh.get_faces())
	_padatkan_kampung()

func _padatkan_kampung() -> void:
	var pusat := kampung.titik((U_MIN + U_MAKS) / 2.0, 20.0)
	var jauh := 0.0
	for u: float in [U_MIN, U_MAKS]:
		for s: float in [S_MIN, S_MAKS]:
			jauh = maxf(jauh, kampung.titik(u, s).distance_squared_to(pusat))
	jauh = maxf(jauh, 8100.0)
	var tinggi := {}
	var tengah := Vector2(pusat.x, pusat.z)
	for mi: MeshInstance3D in [trek.lereng, kampung.get_node("Kayu"), kampung.get_node("Batu"), kampung.get_node("Ukiran"), kampung.get_node("Atap")]:
		var segi: PackedVector3Array = mi.global_transform * mi.mesh.get_faces()
		var padat := PackedVector3Array()
		for i in range(0, segi.size() - 2, 3):
			var p := segi[i]
			var datar := Vector2(p.x, p.z)
			if datar.distance_squared_to(tengah) >= jauh:
				continue
			var petak := Vector2i((datar / PETAK).floor())
			if not tinggi.has(petak):
				tinggi[petak] = trek.titik[trek.indeks_terdekat(p)].y + TINGGI_PADAT
			var q := segi[i + 1]
			var r := segi[i + 2]
			if minf(p.y, minf(q.y, r.y)) < tinggi[petak]:
				padat.append(p)
				padat.append(q)
				padat.append(r)
		Penghalang.muka(badan_tipis, padat)
	var pohon := kampung.tanaman()
	for jenis: String in pohon:
		for t: Transform3D in pohon[jenis]:
			Penghalang.tabung(badan_tipis, t.origin, {"kelapa": 0.3, "pisang": 0.24, "rindang": 0.5}[jenis], 2.6)

func _silinder(p: Vector3, jari: float) -> void:
	var c := CollisionShape3D.new()
	var b := CylinderShape3D.new()
	b.radius = jari
	b.height = 9.0
	c.shape = b
	badan.add_child(c)
	c.global_position = p + Vector3.UP * 3.0

func _buat_papan(st: SurfaceTool, u: float) -> void:
	var p := kampung.di_tanah(u, kampung.jalur(u) + 4.0)
	var ke := kampung.di_tanah(u, kampung.jalur(u)) - p
	var t := Transform3D(Basis(Vector3.UP, atan2(ke.x, ke.z)), p)
	for x: float in [-1.35, 1.35]:
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(x, 1.2, 0)), Vector3(0.14, 2.6, 0.14), Color("5e3d24"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.55, 0)), Vector3(2.7, 1.5, 0.1), Color("7a4a26"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 1.55, 0.04)), Vector3(2.5, 1.3, 0.08), Color("ead9b0"))
	Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, 2.5, 0.05)), Vector3(3.2, 0.1, 0.7), Color("8a3f24"))
	var lalu := Vector3.ZERO
	for i in 8:
		var q := Vector3(-1.05 + 0.3 * float(i), 1.55 + (0.3 if i % 2 == 0 else -0.22), 0.09)
		if i > 0:
			Rakit.balok(st, t * lalu, t * q, 0.03, 0.02, Color("b72729"), t.basis.y)
		Rakit.kotak(st, t * Transform3D(Basis(Vector3.BACK, 0.78), q), Vector3(0.13, 0.13, 0.04), Color("2f6db5") if i < 7 else Color("d4a017"))
		lalu = q

func mulai(k: KarakterJalan, kam: KameraPerahu, ly: LayarJalan, pt: Petualangan, sr: AudioManager, sambutan := false) -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	_bangun()
	sesi += 1
	aktif = true
	sibuk = true
	visible = true
	badan.collision_layer = 1 | (1 << 5)
	badan_tipis.set_collision_layer_value(Penghalang.LAPIS, true)
	ui = LayarPulang.new()
	add_child(ui)
	for d: Array in PENGHUNI:
		_warga(d[0])
	_warga("kepala", true)
	_warga("daeng", true)
	dunia._atur_tampak("candi")
	dunia.rintangan.visible = false
	warna_asli = dunia.matahari.light_color
	dunia.matahari.light_color = warna_asli * WARNA_SORE
	kamera.far = 600.0
	pemain.visible = true
	pemain.ekspresi = "gembira"
	pemain.set_physics_process(true)
	pemain.lantai_y = kampung.dasar_y - 6.0
	pemain.batas = batasi
	var u := U_SAMBUT if sambutan else U_AWAL
	var maju := _maju(u)
	idx_u = int(u)
	pemain.tempatkan(_jalan(u) + Vector3.UP * 0.2, atan2(maju.x, maju.z))
	var kart: KartController = dunia.kart
	var pt_kart := kampung.di_tanah(-29.0, kampung.jalur(-29.0) + 0.6)
	kart.tempatkan(Transform3D(Basis(), pt_kart + Vector3.UP * 0.4), atan2(-maju.x, -maju.z))
	kart.terkunci = true
	tabrak_kart = Penghalang.badan(kart)
	Penghalang.kotak(tabrak_kart, Transform3D(Basis(), Vector3.UP * 0.6), Vector3(1.6, 1.3, 2.6))
	if not layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.connect(_saat_aksi)
	set_process(true)
	Pemanasan.jalankan(self, kamera)
	if sambutan:
		_sambutan()
	else:
		_susun_penghuni()
		kamera.ikuti(pemain, Kepulangan.pandang(pemain.global_position - maju * 7.0 + Vector3.UP * 4.0, pemain.global_position + Vector3.UP * 1.5), atan2(-maju.x, -maju.z), 0.4)
		_bebas()
		layar.umumkan(Istilah.KAMPUNG, "Selamat datang kembali! Datangi tempat yang bercahaya untuk membukanya.", 5.0)
	_terang()

func _terang() -> void:
	var tw := create_tween()
	tw.tween_interval(0.15)
	tw.tween_method(func(f: float) -> void:
		if is_instance_valid(layar):
			layar.gelap(f), 1.0, 0.0, 0.7)

func berhenti() -> void:
	if not aktif:
		return
	sesi += 1
	aktif = false
	visible = false
	set_process(false)
	_tampil_tanda(true)
	badan.collision_layer = 0
	badan_tipis.collision_layer = 0
	tabrak_kart.queue_free()
	dunia.matahari.light_color = warna_asli
	if is_instance_valid(adegan):
		adegan.batal()
	for id: String in warga:
		(warga[id] as Node).queue_free()
	warga.clear()
	_buang_peta()
	ui.queue_free()
	ui = null
	if is_instance_valid(layar) and layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.disconnect(_saat_aksi)

func _buang_peta() -> void:
	if peta != null:
		peta.queue_free()
		peta = null

func _jalan(u: float, ds := 0.0) -> Vector3:
	return kampung.di_tanah(u, kampung.jalur(u) + ds)

func _maju(u: float) -> Vector3:
	var d := _jalan(u + 1.0) - _jalan(u - 1.0)
	return Vector3(d.x, 0, d.z).normalized()

func batasi(p: Vector3) -> Vector3:
	var terbaik := INF
	var u := idx_u
	for k in range(maxi(idx_u - 8, U_MIN), mini(idx_u + 9, U_MAKS + 1)):
		var q := trek.titik[posmod(kampung.pangkal + k, trek.jumlah)]
		var d := Vector2(p.x - q.x, p.z - q.z).length_squared()
		if d < terbaik:
			terbaik = d
			u = k
	idx_u = u
	var i := posmod(kampung.pangkal + u, trek.jumlah)
	var kanan := trek.kanan(i)
	var pusat := trek.titik[i]
	var hasil := p
	var s := (p - pusat).dot(kanan)
	var maks := minf(kampung.ujung_tapak(float(u)) - 2.0, S_MAKS)
	hasil += kanan * (clampf(s, S_MIN, maks) - s)
	var maju := kanan.cross(Vector3.UP) * -1.0
	var f := (hasil - pusat).dot(maju)
	if (u == U_MIN and f < 0.0) or (u == U_MAKS and f > 0.0):
		hasil -= maju * f
	return hasil

func _warga(id: String, bernama := false) -> Warga:
	if not warga.has(id):
		var w := Warga.buat(id, bernama).padatkan()
		add_child(w)
		w.visible = false
		warga[id] = w
	return warga[id]

func _taruh(id: String, u: float, ds: float, gaya: String, ke := Vector3.INF) -> void:
	var w: Warga = warga[id]
	var p := _jalan(u, ds)
	w.taruh(p, 0.0)
	var q := ke if ke.is_finite() else _jalan(u, -2.0)
	w.menghadap(q)
	w.rotation.y = w.hadap
	w.gaya = gaya
	w.lihat = pemain

func _tampil_tanda(ya: bool) -> void:
	for t in tanda:
		t.visible = ya

func _susun_penghuni() -> void:
	for d: Array in PENGHUNI:
		_taruh(d[0], d[1], d[2], d[3])
	_taruh("kepala", 10.7, 1.9, "diam")
	_taruh("daeng", 45.0, 2.7, "diam")

func _bebas() -> void:
	sibuk = false
	pemain.terkunci = false
	layar.kanvas.visible = true
	layar.set_process_input(true)
	layar.xp(petualangan.xp)

func _kunci() -> void:
	sibuk = true
	pemain.terkunci = true
	layar.lepas_sentuhan()
	layar.atur_aksi("")
	layar.tanpa_penunjuk()

func _sambutan() -> void:
	var s := sesi
	_kunci()
	layar.kanvas.visible = false
	layar.tujuan("")
	var asal := _jalan(U_SAMBUT)
	var depan := _jalan(U_SAMBUT + 5.0)
	var maju := (depan - asal).normalized()
	var sisi := maju.cross(Vector3.UP)
	_tampil_tanda(false)
	_taruh("kepala", U_SAMBUT + 4.6, 0.0, "lambai", asal)
	_taruh("daeng", U_SAMBUT, 1.5, "diam", depan)
	var busur := [[5.6, 1.6], [6.0, -1.4], [6.8, 0.4], [7.4, 2.2], [7.9, -0.9], [8.6, 1.1], [9.2, 2.8], [4.6, 3.0]]
	for i in PENGHUNI.size():
		_taruh(PENGHUNI[i][0], U_SAMBUT + busur[i][0], busur[i][1], "lambai" if i % 2 == 0 else "sorak", asal)
	adegan = Adegan.mulai(self, "kampung.sambutan", petualangan, kamera)
	var a := adegan
	kamera.sorot(Kepulangan.pandang(asal - maju * 1.5 - sisi * 11.0 + Vector3.UP * 8.5, depan + Vector3.UP * 2.4), 0.01)
	kamera.tuntaskan()
	if suara != null:
		suara.bunyi("tepuk", -7.0)
	pemain.lakukan("salam")
	layar.umumkan("Kembali ke %s" % Istilah.KAMPUNG, "Seluruh warga berkumpul menyambut kalian.", 4.0)
	kamera.sorot(Kepulangan.pandang(asal + maju * 0.5 - sisi * 6.6 + Vector3.UP * 5.6, depan - maju * 1.2 + Vector3.UP * 1.7), 4.2)
	await a.tunggu(4.4)
	if s != sesi:
		return
	var kepala: Warga = warga["kepala"]
	var muka := kepala.global_position + Vector3.UP * 1.5
	kepala.gaya = "bicara"
	kamera.sorot(Kepulangan.pandang(muka - maju * 2.7 - sisi * 2.3 + Vector3.UP * 0.3, muka + Vector3.UP * 0.55), 1.0)
	layar.umumkan(Warga.nama("kepala"), KATA_SAMBUT, 7.5)
	await a.tunggu(7.5)
	if s != sesi:
		return
	kepala.gaya = "diam"
	var daeng: Warga = warga["daeng"]
	daeng.gaya = "bicara"
	var kita := (daeng.global_position + pemain.global_position) * 0.5 + Vector3.UP * 1.3
	kamera.sorot(Kepulangan.pandang(kita + maju * 3.3 - sisi * 2.4 + Vector3.UP * 0.4, kita + Vector3.UP * 0.8), 1.0)
	layar.umumkan(Warga.nama("daeng"), KATA_PEMANDU, 10.0)
	await a.tunggu(10.0)
	if s != sesi:
		return
	daeng.gaya = "diam"
	kepala.gaya = "bicara"
	kamera.sorot(Kepulangan.pandang(muka - maju * 2.0 - sisi * 2.8 + Vector3.UP * 0.2, muka + Vector3.UP * 0.55), 1.0)
	layar.umumkan(Warga.nama("kepala"), KATA_BUKTI, 9.0)
	await a.tunggu(9.0)
	if s != sesi:
		return
	for id: String in warga:
		(warga[id] as Warga).gaya = "sorak"
	pemain.reaksi("gembira", 4.0)
	if suara != null:
		suara.bunyi("tepuk", -3.0)
		suara.bunyi("suara_yey", -5.0, 1.0, "Suara")
	kamera.sorot(Kepulangan.pandang(depan - maju * 1.0 - sisi * 6.4 + Vector3.UP * 5.4, depan - maju * 0.8 + Vector3.UP * 1.7), 2.2)
	layar.umumkan("Selamat datang di rumah!", "Warga bertepuk tangan untuk kalian.", 3.6)
	await a.tunggu(4.0)
	if s != sesi:
		return
	a.selesai()
	layar.waktu_spanduk = minf(layar.waktu_spanduk, 0.1)
	petualangan.tambah_xp(Petualangan.XP_MISI, "pulang.selesai")
	petualangan.capai("kampung")
	penghargaan(_setelah_penghargaan)

func _setelah_penghargaan() -> void:
	_susun_penghuni()
	_tampil_tanda(true)
	var maju := _maju(U_SAMBUT)
	kamera.ikuti(pemain, kamera.global_transform, atan2(-maju.x, -maju.z), 1.4)
	_bebas()
	layar.umumkan("Temui Kepala Kampung", "Ia menunggu di Balai Kampung dengan sebuah peta tua.", 5.5)

func penghargaan(tutup: Callable) -> void:
	var gelar := Pencapaian.gelar(petualangan)
	_panel("Ekspedisi Nusantara Berhasil Diselesaikan!", tutup)
	ui.teks("Gelarmu: %s" % gelar[0], 28, Tema.TINTA_JUDUL).add_theme_font_override("font", Huruf.kuno())
	if gelar.size() > 1:
		ui.teks("Gelar lain yang didapat: %s" % ", ".join(gelar.slice(1)))
	var lencana := Pencapaian.lencana(petualangan).filter(func(l: Dictionary) -> bool: return l["punya"])
	if not lencana.is_empty():
		ui.teks("Lencana: %s" % ", ".join(lencana.map(func(l: Dictionary) -> String: return l["nama"])))
	for r: Array in Pencapaian.rapor(petualangan):
		ui.baris(r[0], r[1])
	ui.teks(JalurEkspedisi.kata("Penguasaan materi dihitung dari soal yang langsung tepat. Gelar, lencana, dan benda peninggalan bisa dilengkapi kapan saja lewat Papan Perjalanan.", "Lengkapi gelar dan lencana lewat Papan Perjalanan.", "Masih ingat urutan perjalananmu? Buktikan lagi lewat Papan Perjalanan."))
	if petualangan.bisa_kirim_nilai():
		ui.tombol(Istilah.KIRIM_NILAI, JedaWeb.kirim_nilai, "TombolEmas")
	ui.tombol("Jelajahi kampung", ui.tutup_panel, "TombolUtama")
	ui.tampil()

func _panel(judul: String, tutup := Callable()) -> void:
	_kunci()
	layar.set_process_input(false)
	ui.buka(judul, tutup if tutup.is_valid() else _bebas)

func _pergi(id: String) -> void:
	ui._bersihkan()
	buka_bab.emit.call_deferred(id)

func batal_pergi() -> void:
	if aktif:
		_bebas()

func _saat_aksi() -> void:
	if not aktif or sibuk or dekat < 0:
		return
	call("_buka_" + String(TEMPAT[dekat]["id"]))

func _buka_balai() -> void:
	_panel("Balai Kampung")
	ui.teks("Gelarmu: %s" % Pencapaian.gelar(petualangan)[0], 23, Tema.TINTA_JUDUL)
	ui.tombol("Lihat peta tua", _lihat_peta, "TombolEmas")
	if petualangan.bisa_kirim_nilai():
		ui.tombol(Istilah.KIRIM_NILAI, JedaWeb.kirim_nilai)
	for r: Array in Pencapaian.rapor(petualangan):
		ui.baris(r[0], r[1])
	ui.teks("Lencana ekspedisi", 22, Tema.TINTA_JUDUL)
	for l: Dictionary in Pencapaian.lencana(petualangan):
		ui.baris(l["nama"], ("✔  " if l["punya"] else "") + String(l["isi"]))
	var gelar_sisa := Pencapaian.gelar_sisa(petualangan)
	if not gelar_sisa.is_empty():
		ui.teks("Gelar yang bisa kamu raih", 22, Tema.TINTA_JUDUL)
		ui.teks("\n".join(gelar_sisa.map(func(n: String) -> String: return "•  " + n)))
	var sisa := Pencapaian.tantangan_sisa(petualangan)
	ui.teks("Misi baru dari Kepala Kampung", 22, Tema.TINTA_JUDUL)
	ui.teks("Semua tantangan sudah selesai. Coba naikkan penguasaan materi dengan mengulang bab." if sisa.is_empty() else "\n".join(sisa.map(func(n: String) -> String: return "•  " + n)))
	ui.tampil()

func _buka_galeri() -> void:
	_panel("Galeri Peninggalan  ·  %d/%d" % [Pencapaian.peninggalan(petualangan), Pencapaian.PENINGGALAN.size()])
	ui.teks(KATA_GALERI + JalurEkspedisi.kata(" Kartu berwarna adalah benda yang sudah kamu temukan. Kartu lain memberi tahu tempat mencarinya.", "", " Masih ingat di mana kamu menemukan tiap benda?"))
	var kisi := ui.kisi(2)
	for d: Dictionary in Pencapaian.PENINGGALAN:
		var ada := Pencapaian.punya(petualangan, d["id"])
		ui.kartu(d["nama"], "%s. %s" % [d["asal"], d["cerita"]] if ada else JalurEkspedisi.kata("Belum ditemukan. Cari di: %s." % d["asal"], "Belum ditemukan. Cari di: %s." % d["asal"], "Belum ditemukan. Ingat lagi perjalananmu."), (d["warna"] as Color).lightened(0.25) if ada else Color(0.72, 0.77, 0.86), kisi)
	ui.tampil()

func _buka_papan() -> void:
	_panel("Papan Perjalanan")
	ui.teks("Pilih bab, lalu pilih jalurnya. Poin dan benda yang sudah didapat tetap tersimpan, dan hasil barumu dibandingkan dengan hasil terbaikmu.")
	var kisi := ui.kisi(2)
	for id: String in BAB_ULANG:
		ui.tombol(Istilah.bab(id), _pergi.bind(id), "", kisi)
	ui.tampil()

func _buka_bengkel(kerudung := DaftarKarakter.berkerudung(petualangan.karakter)) -> void:
	_panel("Bengkel")
	ui.teks("Pilih penjelajah dan kart yang akan dipakai.")
	ui.badan.add_child(Tema.sakelar_kerudung(kerudung, func(ya: bool) -> void: _buka_bengkel.call_deferred(ya)))
	var kisi := ui.kisi(3)
	for j: Dictionary in DaftarKarakter.JENJANG:
		for p: String in j["isi"]:
			var id := DaftarKarakter.dengan_kerudung(p, kerudung)
			var st := KartStats.dari_berkas("res://data/kart_stats/%s.json" % DaftarKarakter.dasar(id))
			var b := ui.tombol("%s%s\nKecepatan %d  ·  Tarikan %d\nBelok %d" % [DaftarKarakter.nama(id), " (dipakai)" if id == petualangan.karakter else "", roundi(st.kecepatan_maks * 3.6), roundi(st.akselerasi), roundi(st.belok_maks * 10.0)], _pilih_karakter.bind(id), "TombolUtama" if id == petualangan.karakter else "", kisi)
			b.icon = DaftarKarakter.potret(id)
			b.custom_minimum_size = Vector2(0, 104)
			b.add_theme_font_size_override("font_size", 18)
			b.add_theme_constant_override("icon_max_width", 76)
	ui.tampil()

func _pilih_karakter(id: String) -> void:
	if id == petualangan.karakter:
		ui.tutup_panel()
		return
	ui._bersihkan()
	ganti_karakter.emit.call_deferred(id)

func _buka_lapangan() -> void:
	_panel("Lapangan Kampung")
	ui.teks("Balapan kart 3 putaran melawan 3 pembalap. Tiap putaran ada gerbang pengetahuan.")
	ui.tombol("Mulai balapan kart", _pergi.bind("balap"), "TombolUtama")
	ui.tampil()

func _buka_dermaga() -> void:
	_panel("Dermaga")
	ui.teks("Pacu perahu bermesin menyusuri sungai sampai muara, atau berlatih melewati pelampung dulu.")
	ui.tombol("Balap perahu", _pergi.bind("ulang_sungai"), "TombolUtama")
	ui.tombol("Latihan mengemudi perahu", _pergi.bind("sungai"))
	ui.tampil()

func _buka_pemandu() -> void:
	_cerita(0)

func _cerita(n: int) -> void:
	halaman = posmod(n, CERITA.size())
	var c: Array = CERITA[halaman]
	_panel("Rumah Pemandu  ·  %d/%d" % [halaman + 1, CERITA.size()])
	ui.teks(c[0], 24, Tema.TINTA_JUDUL)
	ui.teks(c[1])
	ui.teks("Petunjuk: %s" % c[2], 22, Tema.TINTA_HIJAU)
	var deret := HBoxContainer.new()
	deret.add_theme_constant_override("separation", 12)
	ui.badan.add_child(deret)
	ui.tombol("Cerita sebelumnya", _cerita.bind(halaman - 1), "", deret)
	ui.fokus = ui.tombol("Cerita berikutnya", _cerita.bind(halaman + 1), "TombolUtama", deret)
	ui.tampil()

func _lihat_peta() -> void:
	ui._bersihkan()
	var s := sesi
	_kunci()
	layar.kanvas.visible = false
	layar.tujuan("")
	_tampil_tanda(false)
	var meja := _jalan(7.5, 1.0)
	var ke_jalan := (_jalan(7.5, -1.5) - meja).normalized()
	var maju := _maju(7.5)
	_buat_peta(meja, atan2(ke_jalan.x, ke_jalan.z))
	var kiri := meja - ke_jalan * 0.9
	(warga["kepala"] as Warga).lihat = null
	(warga["daeng"] as Warga).lihat = null
	(warga["kepala"] as Warga).taruh(kiri + maju * 1.0, atan2(ke_jalan.x, ke_jalan.z))
	(warga["daeng"] as Warga).taruh(kiri - maju * 1.0, atan2(ke_jalan.x, ke_jalan.z))
	pemain.tempatkan(meja + ke_jalan * 0.3 - maju * 2.7 + Vector3.UP * 0.2, atan2(maju.x, maju.z))
	adegan = Adegan.mulai(self, "kampung.peta", petualangan, kamera)
	var a := adegan
	(warga["kepala"] as Warga).gaya = "bicara"
	kamera.sorot(Kepulangan.pandang(meja + ke_jalan * 5.0 + maju * 1.4 + Vector3.UP * 2.9, meja + Vector3.UP * 1.7), 0.9)
	layar.umumkan(Warga.nama("kepala"), KATA_PETA, 8.0)
	await a.tunggu(8.0)
	if s != sesi:
		return
	(warga["kepala"] as Warga).gaya = "diam"
	(warga["daeng"] as Warga).gaya = "bicara"
	kamera.sorot(Kepulangan.pandang(meja + ke_jalan * 1.6 + maju * 0.8 + Vector3.UP * 2.8, meja + Vector3.UP * 1.0), 5.0)
	layar.umumkan(Warga.nama("daeng"), KATA_LANJUT, 5.0)
	await a.tunggu(5.2)
	if s != sesi:
		return
	layar.waktu_spanduk = minf(layar.waktu_spanduk, 0.1)
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 1.0)
	await a.tuntas(tw)
	if s != sesi:
		return
	ui.kata(KATA_PENUTUP)
	await a.tunggu(5.5)
	if s != sesi:
		return
	ui.kata(KATA_TAMAT, 30)
	if suara != null:
		suara.bunyi("tepuk", -8.0)
	await a.tunggu(7.0)
	if s != sesi:
		return
	a.selesai()
	ui.kata("")
	_buang_peta()
	_tampil_tanda(true)
	_susun_penghuni()
	pemain.tempatkan(_jalan(5.0) + Vector3.UP * 0.2, atan2(maju.x, maju.z))
	idx_u = 5
	kamera.ikuti(pemain, Kepulangan.pandang(_jalan(-2.0) + Vector3.UP * 4.0, _jalan(6.0) + Vector3.UP), atan2(-maju.x, -maju.z), 0.6)
	_bebas()
	_terang()

func _buat_peta(p: Vector3, arah: float) -> void:
	_buang_peta()
	peta = Node3D.new()
	add_child(peta)
	peta.global_transform = Transform3D(Basis(Vector3.UP, arah), p)
	var st := Rakit.baru()
	for x: float in [-0.8, 0.8]:
		for z: float in [-0.35, 0.35]:
			Rakit.kotak(st, Transform3D(Basis(), Vector3(x, 0.36, z)), Vector3(0.1, 0.72, 0.1), Color("5b3a22"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.76, 0)), Vector3(1.9, 0.08, 0.96), Color("8b5a2b"))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.81, 0)), Vector3(1.5, 0.02, 0.8), Color("e3cc98"))
	for q: Array in [[-0.45, 0.12, 0.2, 0.12], [-0.12, -0.1, 0.16, 0.2], [0.18, 0.14, 0.18, 0.1], [0.48, -0.16, 0.14, 0.16]]:
		Rakit.kotak(st, Transform3D(Basis(Vector3.UP, 0.5), Vector3(q[0], 0.825, q[1])), Vector3(q[2], 0.012, q[3]), Color("8a9a5b"))
	var lalu := Vector3(-0.45, 0.835, 0.12)
	for q: Vector3 in [Vector3(-0.12, 0.835, -0.1), Vector3(0.18, 0.835, 0.14), Vector3(0.48, 0.835, -0.16)]:
		Rakit.balok(st, lalu, q, 0.025, 0.01, Color("b72729"), Vector3.UP.cross(q - lalu).normalized())
		lalu = q
	for r: float in [0.785, -0.785]:
		Rakit.kotak(st, Transform3D(Basis(Vector3.UP, r), Vector3(0.62, 0.84, -0.28)), Vector3(0.16, 0.012, 0.04), Color("b72729"))
	Rakit.pasang(peta, st, Rakit.bahan_warna(0.8))

func _process(dt: float) -> void:
	waktu += dt
	if not aktif or sibuk:
		return
	var p := pemain.global_position
	var lama := dekat
	dekat = -1
	var jarak := JARAK_AKSI
	for i in titik.size():
		var d := Kepulangan._datar(p, titik[i])
		if d < jarak:
			jarak = d
			dekat = i
	if dekat != lama or layar.aksi_teks == "":
		layar.atur_aksi(TEMPAT[dekat]["aksi"] if dekat >= 0 else "")
	if not petualangan.pernah("kampung.peta"):
		var balai := titik[3]
		layar.penunjuk(balai)
		layar.tujuan("Temui Kepala Kampung di Balai  ·  %d m" % int(Kepulangan._datar(p, balai)), "kampung.balai")
	else:
		layar.tanpa_penunjuk()
		layar.tujuan(TEMPAT[dekat]["nama"] if dekat >= 0 else Istilah.KAMPUNG, "kampung")
