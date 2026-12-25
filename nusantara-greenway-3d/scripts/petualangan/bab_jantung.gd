class_name BabJantung
extends BabBawah

const MISI := [
	["Satukan Semua Petunjuk", "Ambil 4 benda petunjuk, lalu pasang di altar sesuai urutan perjalananmu."],
	["Buka Gerbang Terakhir", "Lompati batu bergerak dan injak 2 segel cahaya."],
	["Hadapi Ujian Penjaga", "Lompati gelombang dari hentakan arca, lalu jawab pertanyaannya."],
	["Ungkap Rahasia Peradaban", "Naiki altar besar dan sentuh Peninggalan Terakhir."],
	["Selesaikan Ekspedisi Nusantara", "Selamatkan diri dari Perut Bumi! Lari ke cahaya sebelum runtuhan menyusul."],
]
const RINCIAN := {
	0: ["Ambil 4 benda petunjuk, lalu pasang di altar sesuai urutan perjalananmu: Roda Kart, Stupa Kecil, Layar Kapal, lalu Kristal Gua.", "Empat benda, empat altar. Ingat perjalananmu dari awal."],
	1: ["Tunggu batu bergerak mendekat, lalu lompat ke tengahnya. Injak 2 segel cahaya di pulau batu.", "Nyalakan 2 segel cahaya."],
	2: ["Arca akan mengangkat tangan sebelum menghantam. Lompati gelombang yang datang, lalu jawab pertanyaannya.", "Amati gerakan arca, lalu buktikan kemampuanmu."],
	3: ["Naiki altar besar di arah panah, lalu tekan SENTUH INTI.", "Datangi tempat tertinggi di ruangan ini."],
	4: ["Ikuti panah kuning ke cahaya. Lompati lantai yang runtuh dan jangan berbalik.", "Cari jalan keluar sebelum gua runtuh!"],
}
const TEMA_UJIAN := ["Ketepatan", "Pemahaman", "Keberanian"]
const NAMA_LAMBANG := ["Roda Kart", "Stupa Kecil", "Layar Kapal", "Kristal Gua"]
const PETUNJUK_ALTAR := [
	"\"Semua berawal dari deru mesin.\"",
	"\"Di sana, relief batu bercerita.\"",
	"\"Angin mengantar kami menyeberangi laut.\"",
	"\"Cahaya tumbuh di dalam gelap.\"",
]
const PESAN_PRASASTI := "\"Banyak orang datang untuk mencari harta. Namun, hanya mereka yang memiliki keberanian, pengetahuan, dan kebijaksanaan yang mampu menemukan rahasia sesungguhnya.\""
const KATA_AKHIR := "\"Sekarang kita tahu mengapa semua petunjuk membawa kita ke tempat ini. Bukan harta yang paling berharga, melainkan pengetahuan dan kebijaksanaan selama perjalanan.\""
const JARAK_AMBIL := 2.3
const JARAK_ALTAR := 2.7
const LAJU_GELOMBANG := [7.0, 8.0, 9.0]
const JEDA_HANTAM := [2.7, 2.4, 2.1]
const LAMA_ANGKAT := 0.95
const TINGGI_GELOMBANG := 0.32
const JARI_GELOMBANG := 38.0
const PELAN_MIN := 0.7
const LAJU_RUNTUH := 4.2
const LAJU_RUNTUH_MIN := 3.0
const JARAK_RUNTUH := 24.0
const LONGGAR_RUNTUH := 5.0
const DEKAT_RUNTUH := 1.0

var jantung: JantungBumi
var bawa := -1
var salah_altar := 0
var altar_dekat := -1
var lengkap := false
var terbuka := false
var ujian_mulai := false
var ronde := 0
var lolos := 0
var jeda_hantam := 0.0
var angkat := 0.0
var pelan := 1.0
var tenang := false
var terungkap := false
var runtuh := 0.0
var runtuh_jalan := false
var laju_runtuh := LAJU_RUNTUH
var jeda_getar := 0.0
var putar := 0.0
var kuat_inti := 0.0

func kunci() -> String:
	return "jantung"

func misi_tegang() -> Array:
	return [1, 2, 4]

func daftar_misi() -> Array:
	return MISI

func rincian() -> Dictionary:
	return RINCIAN

func rekap() -> String:
	return "Kamu menyatukan semua petunjuk, membuka Gerbang Akhir, lulus Ujian Penjaga, mengungkap Rahasia Jantung Bumi, dan lolos dari reruntuhan."

func udara() -> Environment:
	return BahanGua.udara(Color(0.05, 0.028, 0.032), Color(0.17, 0.09, 0.075), 0.0055)

func _buat_ruang() -> void:
	jantung = JantungBumi.new()
	ruang = jantung
	ruang.visible = false
	add_child(jantung)
	jantung.cicil = cicil
	await jantung.bangun()
	_kotak_di(float(jantung.s["balai"]) + 5.0)
	_kotak_di(float(jantung.s["pulau3"]))

func _siapkan() -> void:
	bawa = -1
	salah_altar = 0
	altar_dekat = -1
	lengkap = misi > 0
	terbuka = misi > 1
	ujian_mulai = false
	ronde = 3 if misi > 2 else 0
	lolos = 0
	angkat = 0.0
	pelan = 1.0
	tenang = misi > 2
	terungkap = misi > 3
	runtuh_jalan = false
	laju_runtuh = LAJU_RUNTUH * JalurEkspedisi.angka("kejar")
	jeda_kena = 0.0
	for i in 4:
		var d := jantung.lambang[i]
		d["altar"] = i if lengkap else -1
		(d["rupa"] as Node3D).position = jantung.altar[i]["atas"] if lengkap else d["asal"]
		jantung.altar[i]["isi"] = i if lengkap else -1
		jantung.nyalakan_altar(i, lengkap)
	for i in 2:
		jantung.nyalakan_segel(i, terbuka)
	jantung.dada_menyala(ronde)
	_mata_penjaga()
	_bersihkan_gelombang()
	jantung.nyalakan_kristal(8 if terungkap else 0)
	kuat_inti = 1.0 if terungkap else 0.0
	jantung.nyalakan_inti(kuat_inti)
	jantung.buka_relief(1.0 if terungkap else 0.0)
	jantung.buka_pintu(0, 1.0 if lengkap else 0.0)
	jantung.buka_pintu(1, 1.0 if terbuka else 0.0)
	jantung.buka_pintu(2, 1.0 if tenang else 0.0)
	jantung.buka_pintu(3, 1.0 if terungkap else 0.0)
	jantung.ambruk.visible = false
	jantung.kepul.emitting = false
	for i in jantung.papan.size():
		_pulihkan_papan(i)
	for b in jantung.bongkah:
		_simpan_bongkah(b)
	lorong.s_min = 5.0

func _awal_misi(i: int) -> float:
	var s := jantung.s
	return [float(s["masuk"]), float(s["gerbang1"]) + 3.0, float(s["gerbang2"]) + 3.0, float(s["gerbang3"]) + 3.0, float(s["gerbang4"]) - 6.0][i]

func _atur_batas() -> void:
	lorong.s_maks = lorong.total - 3.0
	for i in 4:
		if float(jantung.pintu[i]["buka"]) < 0.9:
			lorong.s_maks = float(jantung.s["gerbang%d" % (i + 1)]) - 1.1
			return

func teks_bantuan() -> String:
	return "" if tamat or not aktif else "jantung.%d" % misi

func teks_tujuan() -> String:
	if tamat or not aktif:
		return ""
	var s := jantung.s
	match misi:
		0:
			return "1/5 Satukan petunjuk  ·  %d/4" % _terpasang() if not lengkap else "1/5 Lewati pintu balai  ·  %d m" % _jauh(float(s["gerbang1"]) + 2.0)
		1:
			return "2/5 Injak segel cahaya  ·  %d/2" % _segel_nyala() if not terbuka else "2/5 Lewati Gerbang Akhir  ·  %d m" % _jauh(float(s["gerbang2"]) + 2.0)
		2:
			if tenang:
				return "3/5 Lewati Gerbang Penjaga  ·  %d m" % _jauh(float(s["gerbang3"]) + 2.0)
			return "3/5 Ujian %d/3  ·  lompati %d gelombang" % [mini(ronde + 1, 3), maxi(int(JalurEkspedisi.nilai("gelombang")[mini(ronde, 2)]) - lolos, 0)] if ujian_mulai else "3/5 Dekati Penjaga Rahasia"
		3:
			return "4/5 Peninggalan Terakhir  ·  %d m" % _jauh(float(s["alas"]))
	return "Permukaan %d m  ·  runtuhan %d m" % [_jauh(float(s["akhir"])), maxi(int(letak.x - runtuh), 0)] if runtuh_jalan else "5/5 Lari ke pintu yang terbuka!"

func _terpasang() -> int:
	return jantung.lambang.filter(func(d: Dictionary) -> bool: return int(d["altar"]) >= 0).size()

func _segel_nyala() -> int:
	return jantung.segel.filter(func(d: Dictionary) -> bool: return d["nyala"]).size()

func _adegan_awal() -> void:
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	var m := lorong.maju(titik_cek)
	var altar := jantung.di("balai", Vector2(43.0, 0.0), 2.0)
	kamera.sorot(Transform3D(Basis(), jantung.di("balai", Vector2(18.0, 5.0), 7.0)).looking_at(altar, Vector3.UP), 0.05)
	var adegan := Adegan.mulai(self, "jantung.awal", petualangan, kamera)
	layar.umumkan("Rahasia Jantung Bumi", "Balai kuno ini menunggu semua petunjuk perjalananmu disatukan.", 4.5)
	pemain.ekspresi = "terkejut"
	pemain.lakukan("tunjuk", altar)
	await adegan.tunggu(0.6)
	if aktif:
		kamera.sorot(Transform3D(Basis(), jantung.di("balai", Vector2(30.0, -2.0), 4.0)).looking_at(altar, Vector3.UP), 3.2)
	await adegan.tunggu(3.4)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	pemain.ekspresi = "santai"
	pemain.terkunci = false
	kamera.ikuti(pemain, kamera.global_transform, atan2(-m.x, -m.z), 1.1)
	sibuk = false
	_umumkan_misi()

func _saat_ulang(sebab: String) -> void:
	if sebab == "runtuh":
		laju_runtuh = JalurEkspedisi.longgarkan(laju_runtuh, 0.88, LAJU_RUNTUH_MIN)
	if misi == 4:
		runtuh = _balik().x - _jarak_runtuh()
		for i in jantung.papan.size():
			_pulihkan_papan(i)
		layar.umumkan("Ayo coba lagi", "Terus berlari di papan rapuh, dan jauhi lingkaran merah di lantai.", 4.0)
	else:
		layar.umumkan("Ayo coba lagi", "Tunggu batu mendekat, lalu lari dan lompat ke tengahnya.", 4.0)

func _tampilkan(dt: float) -> void:
	jantung.tampilkan_landasan()
	putar += dt * lerpf(0.25, 1.1, kuat_inti)
	jantung.inti.rotation.y = putar * 0.6
	jantung.inti.position.y = lorong.titik(float(jantung.s["alas"])).y + JantungBumi.TINGGI_ALAS + 4.0 + sin(waktu * 1.1) * 0.16
	jantung.cincin[0].rotation = Vector3(0.5, putar, 0.0)
	jantung.cincin[1].rotation = Vector3(-0.35, -putar * 0.8, 0.5)
	for i in jantung.lambang.size():
		var d := jantung.lambang[i]
		var n := d["rupa"] as Node3D
		n.rotation.y = waktu * 0.9 + float(i)
		if i == bawa and pemain != null:
			n.position = n.position.lerp(pemain.posisi_tampil() + Vector3.UP * 2.75, 1.0 - exp(-14.0 * dt))
		elif int(d["altar"]) >= 0:
			n.position = n.position.lerp(jantung.altar[int(d["altar"])]["atas"], 1.0 - exp(-9.0 * dt))
		else:
			n.position.y = (d["asal"] as Vector3).y + sin(waktu * 1.8 + float(i)) * 0.08
	for i in jantung.segel.size():
		(jantung.segel[i]["kristal"] as Node3D).position.y = sin(waktu * 1.6 + float(i)) * 0.1
	for g in jantung.gelombang:
		var mi := g["rupa"] as MeshInstance3D
		if mi.visible:
			var r := maxf(float(g["r"]), 0.1)
			mi.transform = Transform3D(Basis.from_scale(Vector3(r, 1.0, r)), (jantung.penjaga["pusat"] as Vector3) + Vector3.UP * 0.3)
	var lengan: Array = jantung.penjaga["lengan"]
	for n: Node3D in lengan:
		n.basis = (jantung.penjaga["alas"] as Basis) * Basis(Vector3.RIGHT, -1.15 * angkat)
	if jantung.ambruk.visible:
		jantung.letakkan_ambruk(runtuh, waktu)

func _gerakkan(dt: float) -> void:
	jantung.gerakkan_landasan(waktu * JalurEkspedisi.angka("laju_bahaya"))
	jeda_kena = maxf(jeda_kena - dt, 0.0)
	_gerakkan_papan(dt)
	_gerakkan_bongkah(dt)
	_gerakkan_gelombang(dt)

func _jalankan(dt: float, pos: Vector3) -> void:
	var s := jantung.s
	match misi:
		0:
			_misi_petunjuk(pos)
			if lengkap and letak.x > float(s["gerbang1"]) + 2.0:
				_selesaikan_misi()
		1:
			_misi_segel(pos)
			if terbuka and letak.x > float(s["gerbang2"]) + 2.0:
				_selesaikan_misi()
		2:
			_misi_penjaga(dt)
			if tenang and letak.x > float(s["gerbang3"]) + 2.0:
				_selesaikan_misi()
		3:
			var v := pos - lorong.titik(float(s["alas"]))
			layar.atur_aksi("SENTUH INTI" if Vector2(v.x, v.z).length() < 4.4 else "")
			layar.penunjuk(jantung.inti.global_position)
		4:
			_misi_lari(dt)

func _altar_di(pos: Vector3) -> int:
	for i in 4:
		var v := (jantung.altar[i]["pos"] as Vector3) - pos
		if Vector2(v.x, v.z).length() < JARAK_ALTAR:
			return i
	return -1

func _lambang_di(pos: Vector3) -> int:
	for i in 4:
		var d := jantung.lambang[i]
		var v := (d["pos"] as Vector3) - pos
		if int(d["altar"]) < 0 and i != bawa and Vector2(v.x, v.z).length() < JARAK_AMBIL:
			return i
	return -1

func _misi_petunjuk(pos: Vector3) -> void:
	if lengkap:
		return
	var al := _altar_di(pos)
	if al != altar_dekat:
		altar_dekat = al
		if al >= 0 and int(jantung.altar[al]["isi"]) < 0:
			layar.umumkan("Altar %d" % (al + 1), PETUNJUK_ALTAR[al], 5.0)
	var bisa := ""
	if bawa < 0 and _lambang_di(pos) >= 0:
		bisa = "AMBIL"
	elif bawa >= 0 and al >= 0 and int(jantung.altar[al]["isi"]) < 0:
		bisa = "PASANG"
	layar.atur_aksi(bisa)
	if bawa >= 0:
		layar.penunjuk((jantung.altar[bawa]["atas"] as Vector3) + Vector3.UP * 0.9 if _altar_ditunjukkan() else jantung.di("balai", Vector2(44.0, 0.0), 3.0))
		return
	var dekat := INF
	for d in jantung.lambang:
		var jauh := (d["pos"] as Vector3).distance_to(pos)
		if int(d["altar"]) < 0 and jauh < dekat:
			dekat = jauh
			layar.penunjuk((d["pos"] as Vector3) + Vector3.UP * 2.4)

func _altar_ditunjukkan() -> bool:
	return layar.pemandu.tingkat >= PetunjukMisi.TINGKAT or (JalurEkspedisi.kini != JalurEkspedisi.PENAKLUK and salah_altar >= JalurEkspedisi.kini + 1)

func _ambil_lambang(i: int) -> void:
	bawa = i
	salah_altar = 0
	layar.atur_aksi("")
	pemain.reaksi("gembira", 1.0)
	if suara != null:
		suara.bunyi("benar", -8.0, 1.1)
	layar.umumkan(NAMA_LAMBANG[i], JalurEkspedisi.kata("Bawa ke altar %d, tempat ke-%d dalam perjalananmu." % [i + 1, i + 1], "Bawa ke altar yang petunjuknya cocok.", "Pilih altarnya."), 3.5)

func _pasang_lambang(al: int) -> void:
	if al != bawa:
		salah_altar += 1
		pemain.reaksi("kecewa", 1.0)
		if suara != null:
			suara.bunyi("salah", -8.0)
		layar.pemandu.gagal()
		layar.umumkan("Belum cocok", "Ikuti penunjuk kuning ke altar yang cocok untuk %s." % NAMA_LAMBANG[bawa] if _altar_ditunjukkan() else ("Altar %d: %s" + JalurEkspedisi.kata("", " Ingat urutan perjalananmu.", "")) % [al + 1, PETUNJUK_ALTAR[al]], 5.0)
		return
	jantung.lambang[bawa]["altar"] = al
	jantung.altar[al]["isi"] = bawa
	jantung.nyalakan_altar(al, true)
	bawa = -1
	layar.atur_aksi("")
	pemain.reaksi("gembira", 1.2)
	if suara != null:
		suara.bunyi("benar", -5.0)
	if _terpasang() == 4:
		lengkap = true
		layar.tanpa_penunjuk()
		layar.umumkan("Semua petunjuk bersatu!", "Jejak perjalanan, ilmu di candi, jalan laut, dan cahaya bumi: leluhur Nusantara menjaga alam dan pengetahuan bersama. Itulah kunci Jantung Bumi.", 7.0)
		_buka_gerbang(0)

func _saat_aksi() -> void:
	match layar.aksi_teks:
		"AMBIL":
			var i := _lambang_di(pemain.global_position)
			if i >= 0:
				_ambil_lambang(i)
		"PASANG":
			var al := _altar_di(pemain.global_position)
			if al >= 0 and bawa >= 0:
				_pasang_lambang(al)
		"SENTUH INTI":
			layar.atur_aksi("")
			layar.tanpa_penunjuk()
			_tanya("Peninggalan Terakhir", "jantung.inti", _ungkap)

func _misi_segel(pos: Vector3) -> void:
	var s := jantung.s
	if pemain.is_on_floor():
		for i in 3:
			var d: Vector3 = JantungBumi.PULAU_INTI[i]
			var v := pos - lorong.titik(float(s["pulau%d" % (i + 1)]), d.y)
			if Vector2(v.x, v.z).length() < d.z and v.y > -0.5 and titik_cek < float(s["pulau%d" % (i + 1)]) - 0.5:
				_titik_ulang(float(s["pulau%d" % (i + 1)]), d.y)
	for i in 2:
		var d := jantung.segel[i]
		var v := (d["pos"] as Vector3) - pos
		if not d["nyala"] and pemain.is_on_floor() and Vector2(v.x, v.z).length() < 1.5:
			jantung.nyalakan_segel(i, true)
			if suara != null:
				suara.bunyi("benar", -5.0, 1.1)
			pemain.reaksi("gembira", 1.0)
			if _segel_nyala() == 2:
				terbuka = true
				layar.tanpa_penunjuk()
				layar.umumkan("Gerbang Akhir terbuka!", "Kedua segel menyala. Seberangi sisa lautan inti.", 4.5)
				_buka_gerbang(1)
			else:
				layar.umumkan("Segel pertama menyala", "Satu segel lagi di pulau batu berikutnya.", 3.5)
	if not terbuka:
		for d in jantung.segel:
			if not d["nyala"]:
				layar.penunjuk((d["pos"] as Vector3) + Vector3.UP * 3.4)
				return
	elif titik_cek < float(s["pulau3"]) - 0.5:
		layar.penunjuk(lorong.titik(float(s["pulau3"]), JantungBumi.PULAU_INTI[2].y, 1.6))
	else:
		layar.penunjuk(lorong.titik(float(s["gerbang2"]) + 2.5, 0.0, 1.6))

func _bersihkan_gelombang() -> void:
	for g in jantung.gelombang:
		g["r"] = -1.0
		(g["rupa"] as Node3D).visible = false

func _mata_penjaga() -> void:
	((jantung.penjaga["mata"] as MeshInstance3D).material_override as StandardMaterial3D).albedo_color = BahanGua.HIJAU if tenang else JantungBumi.BARA

func _misi_penjaga(dt: float) -> void:
	var s := jantung.s
	if tenang:
		return
	if not ujian_mulai:
		layar.penunjuk(jantung.penjaga["wajah"])
		if letak.x > float(s["arena_a"]) + 8.0:
			ujian_mulai = true
			lorong.s_min = float(s["arena_a"]) - 1.0
			layar.tanpa_penunjuk()
			jeda_hantam = 2.2
			if suara != null:
				suara.bunyi("gesek", -2.0, 0.5)
			kamera.guncang(0.5)
			layar.umumkan("Penjaga Rahasia terbangun", "Ujian 1, %s: lompat tepat saat gelombang cahaya sampai di kakimu." % TEMA_UJIAN[0], 5.0)
		return
	if lolos >= int(JalurEkspedisi.nilai("gelombang")[ronde]):
		_bersihkan_gelombang()
		angkat = 0.0
		_tanya("Ujian Penjaga %d dari 3: %s" % [ronde + 1, TEMA_UJIAN[ronde]], "jantung.ujian%d" % (ronde + 1), _ujian_lulus)
		return
	jeda_hantam -= dt
	if jeda_hantam < LAMA_ANGKAT:
		angkat = sin(PI * 0.5 * clampf((LAMA_ANGKAT - jeda_hantam) / (LAMA_ANGKAT - 0.16), 0.0, 1.0)) if jeda_hantam > 0.14 else maxf(jeda_hantam / 0.14, 0.0)
	if jeda_hantam <= 0.0:
		jeda_hantam = float(JEDA_HANTAM[ronde]) / pelan
		angkat = 0.0
		_hantam()

func _hantam() -> void:
	kamera.guncang(0.45)
	if suara != null:
		suara.bunyi("benturan", -2.0, 0.55)
	for g in jantung.gelombang:
		if float(g["r"]) < 0.0:
			g["r"] = 2.5
			g["laju"] = float(LAJU_GELOMBANG[ronde]) * JalurEkspedisi.angka("laju_bahaya") * pelan
			g["lewat"] = false
			(g["rupa"] as Node3D).visible = true
			return

func _gerakkan_gelombang(dt: float) -> void:
	for g in jantung.gelombang:
		if float(g["r"]) < 0.0:
			continue
		var r := float(g["r"]) + float(g["laju"]) * dt
		g["r"] = r
		if r > JARI_GELOMBANG:
			g["r"] = -1.0
			(g["rupa"] as Node3D).visible = false
			continue
		if not aktif or pemain == null or sibuk or g["lewat"]:
			continue
		var v := pemain.global_position - (jantung.penjaga["pusat"] as Vector3)
		var jauh := Vector2(v.x, v.z).length()
		if r < jauh:
			continue
		g["lewat"] = true
		if pemain.global_position.y > lorong.titik(letak.x).y + TINGGI_GELOMBANG:
			lolos += 1
			if suara != null:
				suara.bunyi("benar", -12.0, 1.2 + 0.08 * float(lolos))
		elif jeda_kena <= 0.0:
			_kena_gelombang(Vector3(v.x, 0, v.z).normalized())

func _kena_gelombang(ke: Vector3) -> void:
	ulang["gelombang"] = int(ulang.get("gelombang", 0)) + 1
	pelan = maxf(pelan * 0.93, PELAN_MIN)
	jeda_kena = 1.0
	pemain.velocity = ke * 4.0 + Vector3.UP * 3.0
	pemain.reaksi("terkejut", 1.0)
	pemain.lakukan("tersandung")
	kamera.guncang(0.4)
	if suara != null:
		suara.bunyi("suara_aduh", -4.0, 1.0, "Suara")
	if int(ulang["gelombang"]) % 2 == 1:
		layar.umumkan("Lompat sedikit lebih awal", "Tekan LOMPAT saat gelombang hampir menyentuh kakimu.", 3.0)

func _ujian_lulus() -> void:
	ronde += 1
	lolos = 0
	jeda_hantam = 2.4
	jantung.dada_menyala(ronde)
	if ronde < 3:
		layar.umumkan("Ujian %s lulus" % TEMA_UJIAN[ronde - 1], "Berikutnya ujian %s. Gelombangnya lebih cepat, bersiap!" % TEMA_UJIAN[ronde], 3.5)
		return
	tenang = true
	lorong.s_min = 5.0
	_mata_penjaga()
	layar.umumkan("Ujian Penjaga selesai!", "Ketepatan, pemahaman, dan keberanianmu terbukti. Penjaga Rahasia membuka jalan.", 5.0)
	_buka_gerbang(2)

func _ungkap() -> void:
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "terkejut"
	var s := jantung.s
	var alas := float(s["alas"])
	var pusat := jantung.inti.global_position
	var m := lorong.maju(alas)
	pemain.tempatkan(lorong.titik(alas - 5.6, 0.0, 0.7), atan2(m.x, m.z))
	pemain.lakukan("tunjuk", pusat)
	kamera.sorot(Transform3D(Basis(), lorong.titik(alas - 13.0, 4.5, 3.6)).looking_at(pusat, Vector3.UP), 0.9)
	var adegan := Adegan.mulai(self, "jantung.inti", petualangan, kamera)
	if suara != null:
		suara.bunyi("gerbang", -3.0, 0.6)
	var tw := create_tween()
	tw.tween_method(_nyala_bertahap, 0.0, 1.0, 3.2)
	await adegan.tuntas(tw)
	if not aktif:
		adegan.batal()
		return
	var mural := lorong.titik(float(s["gerbang4"]) - 1.3, 0.0, 8.4)
	kamera.sorot(Transform3D(Basis(), lorong.titik(float(s["gerbang4"]) - 19.0, 0.0, 6.5)).looking_at(mural, Vector3.UP), 1.3)
	layar.umumkan("Relief kuno terbuka", "Seluruh perjalananmu terpahat di dinding ini.", 3.5)
	kamera.guncang(0.4)
	if suara != null:
		suara.bunyi("gesek", -3.0, 0.6)
	var tw2 := create_tween()
	tw2.tween_method(jantung.buka_relief, 0.0, 1.0, 2.6).set_trans(Tween.TRANS_SINE)
	await adegan.tuntas(tw2)
	await adegan.tunggu(1.0)
	if not aktif:
		adegan.batal()
		return
	jantung.buka_relief(1.0)
	layar.umumkan("Prasasti Jantung Bumi", PESAN_PRASASTI, 9.0)
	await adegan.tunggu(8.0)
	if not aktif:
		adegan.batal()
		return
	kamera.sorot(Transform3D(Basis(), lorong.titik(alas - 2.4, 1.1, 2.7)).looking_at(lorong.titik(alas - 5.6, 0.0, 2.45), Vector3.UP), 1.2)
	layar.umumkan(DaftarKarakter.nama(petualangan.karakter), KATA_AKHIR, 9.0)
	pemain.reaksi("gembira", 4.0)
	await adegan.tunggu(8.0)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	terungkap = true
	kuat_inti = 1.0
	jantung.nyalakan_kristal(8)
	jantung.nyalakan_inti(1.0)
	jantung.buka_relief(1.0)
	pemain.ekspresi = "santai"
	pemain.terkunci = false
	kamera.ikuti(pemain, kamera.global_transform, atan2(-m.x, -m.z), 0.9)
	sibuk = false
	_selesaikan_misi()
	kamera.guncang(0.8)
	if suara != null:
		suara.bunyi("benturan", -1.0, 0.45)
	_buka_gerbang(3)

func _nyala_bertahap(f: float) -> void:
	var n := int(f * 8.99)
	if suara != null and n > 0 and n <= 8 and not (jantung.kristal_inti[n - 1]["halo"] as Node3D).visible:
		suara.bunyi("benar", -9.0, 0.8 + 0.07 * float(n))
	jantung.nyalakan_kristal(n)
	kuat_inti = f
	jantung.nyalakan_inti(f)

func _jarak_runtuh() -> float:
	return JARAK_RUNTUH + LONGGAR_RUNTUH * JalurEkspedisi.angka("longgar") * float(ulang.get("runtuh", 0))

func _misi_lari(dt: float) -> void:
	var s := jantung.s
	if not runtuh_jalan:
		layar.penunjuk(lorong.titik(float(s["gerbang4"]), 0.0, 2.6))
		if letak.x > float(s["gerbang4"]) + 1.5:
			runtuh_jalan = true
			runtuh = letak.x - _jarak_runtuh()
			_tetapkan_cek(float(s["lari_a"]))
			jantung.ambruk.visible = true
			jantung.kepul.emitting = true
			layar.umumkan("Lari!", "Gua runtuh di belakangmu. Ikuti lorong menuju permukaan.", 3.5)
		return
	layar.penunjuk(lorong.titik(minf(letak.x + 7.0, float(s["akhir"])), 0.0, 1.8))
	runtuh = maxf(runtuh + laju_runtuh * dt, letak.x - _jarak_runtuh())
	for c: float in [float(s["runtuh1_b"]) + 2.0, float(s["runtuh2"]) - 5.0, float(s["runtuh2_b"]) + 2.0]:
		if letak.x > c and titik_cek < c and pemain.is_on_floor():
			_titik_ulang(c)
	jeda_getar -= dt
	if jeda_getar <= 0.0:
		jeda_getar = rng.randf_range(1.4, 2.4)
		var dekat := clampf(1.0 - (letak.x - runtuh) / 26.0, 0.0, 1.0)
		kamera.guncang(0.14 + 0.3 * dekat)
		if suara != null:
			suara.bunyi("benturan", -16.0 + 9.0 * dekat, rng.randf_range(0.45, 0.6))
	_jatuhkan_batu(dt, float(s["tanjak_a"]), float(s["tanjak_b"]), 1.9)
	if letak.x > float(s["akhir"]):
		_tamatkan()
	elif letak.x - runtuh < DEKAT_RUNTUH:
		_ulangi("runtuh")

func _tamatkan() -> void:
	sibuk = true
	runtuh_jalan = false
	petualangan.tambah_xp(0, kunci_misi("jantung", 4))
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "gembira"
	for b in jantung.bongkah:
		_simpan_bongkah(b)
	jantung.kepul.emitting = false
	jantung.ambruk.visible = false
	var sa := float(jantung.s["akhir"])
	var terang := lorong.titik(lorong.total - 1.0, 0.0, 3.5)
	pemain.lakukan("tunjuk", terang)
	kamera.sorot(Transform3D(Basis(), lorong.titik(sa - 5.5, 1.8, 2.6)).looking_at(terang, Vector3.UP), 0.9)
	var adegan := Adegan.mulai(self, "jantung.akhir", petualangan, kamera)
	kamera.guncang(0.7)
	if suara != null:
		suara.bunyi("selesai", -4.0)
		suara.bunyi("benturan", -4.0, 0.45)
	layar.umumkan("Kamu selamat!", "Lorong tertutup di belakangmu, dan cahaya matahari menyambut di depan.", 6.0)
	await adegan.tunggu(1.6)
	if aktif:
		kamera.sorot(Transform3D(Basis(), lorong.titik(sa + 2.0, 0.0, 3.2)).looking_at(terang, Vector3.UP), 2.6)
	await adegan.tunggu(3.0)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	_catat_tamat()
