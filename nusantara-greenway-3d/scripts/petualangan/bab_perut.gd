class_name BabPerut
extends BabBawah

const MISI := [
	["Susuri Sungai Bawah Tanah", "Lompati batu di sungai. Batu bercincin biru tenggelam kalau diinjak terlalu lama."],
	["Temukan Danau Bercahaya", "Naik rakit, nyalakan 3 teratai, lalu merapat di dermaga seberang."],
	["Jelajahi Hutan Kristal", "Putar 3 kristal sampai cahaya mengenai batu di atas pintu."],
	["Cari Peninggalan Tersembunyi", "Temukan 3 peninggalan. Jangan masuk ke cahaya pandangan penjaga."],
	["Temukan Gerbang Jantung Bumi", "Seberangi jembatan batu kuno dan hindari kristal yang berayun."],
]
const RINCIAN := {
	0: ["Lompati batu di sungai. Batu bercincin biru tenggelam, jadi langsung lompat lagi. Batu tanpa cincin aman.", "Tidak semua batu di sungai kuat menahanmu."],
	1: ["Naik rakit di dermaga, ikuti panah ke 3 teratai, lalu merapat di dermaga seberang.", "Nyalakan danau ini, lalu sampai ke seberang."],
	2: ["Tekan PUTAR KRISTAL sampai cahaya mengenai kristal berikutnya. Kristal ketiga harus menyinari batu di atas pintu.", "Bawa cahaya sampai ke batu di atas pintu."],
	3: ["Ikuti panah ke 3 peninggalan. Jangan masuk ke cahaya pandangan penjaga. Tunggu sampai penjaga berbalik.", "Temukan 3 peninggalan tanpa terlihat penjaga."],
	4: ["Tunggu kristal berayun menjauh, lalu maju. Lompati celah jembatan, lalu tekan PASANG PENINGGALAN di dekat pintu.", "Seberangi jembatan dan buka gerbangnya."],
}
const FAKTA_DANAU := [
	"Kunang-kunang dan beberapa jenis jamur memancarkan cahayanya sendiri. Kemampuan ini disebut bioluminesensi.",
	"Sungai bawah tanah banyak terbentuk di daerah batu kapur. Air meresap lewat celah, lalu mengalir di dalam gua.",
	"Beberapa hewan gua tidak punya mata yang berfungsi. Mereka mengandalkan peraba, penciuman, dan getaran.",
]
const NAMA_PENINGGALAN := ["Cakram Batu", "Kendi Tembikar", "Lempeng Aksara"]
const FAKTA_KOTA := [
	"Arkeolog mencatat letak setiap temuan sebelum memindahkannya, karena letak itu bagian dari ceritanya.",
	"Bentuk dan bahan gerabah membantu arkeolog memperkirakan usia dan asal suatu temuan.",
	"Aksara kuno dipelajari dengan membandingkannya dengan prasasti lain yang sudah bisa dibaca.",
]
const JAUH_PANDANG := 7.5
const SUDUT_PANDANG := 0.6
const LAMA_CURIGA := 0.6
const LAJU_PENJAGA := 1.7
const LAJU_PENJAGA_MIN := 1.1
const LAJU_RAKIT := 6.0
const JARAK_TERATAI := 3.2
const JARAK_CERMIN := 2.6
const JARI_BANDUL := 1.15
const DORONG_BANDUL := 8.5
const TAHAN_BATU := 0.45
const LAJU_TENGGELAM := 0.95
const DALAM_TENGGELAM := 2.0

var perut: PerutBumi
var di_rakit := false
var laju_rakit := Vector3.ZERO
var rakit_lalu := Vector3.ZERO
var rakit_kini := Vector3.ZERO
var arah_rakit := 0.0
var terang := false
var laju_penjaga := LAJU_PENJAGA
var jeda_bandul := 0.0
var dijelaskan_danau := false

func kunci() -> String:
	return "perut"

func misi_tegang() -> Array:
	return [4]

func daftar_misi() -> Array:
	return MISI

func rincian() -> Dictionary:
	return RINCIAN

func rekap() -> String:
	return "Kamu menyusuri sungai bawah tanah, menyalakan teratai di danau bercahaya, membelokkan cahaya di hutan kristal, dan menemukan tiga peninggalan kota yang hilang."

func udara() -> Environment:
	return BahanGua.udara(Color(0.02, 0.035, 0.06), Color(0.05, 0.1, 0.15), 0.006)

func _buat_ruang() -> void:
	perut = PerutBumi.new()
	ruang = perut
	ruang.visible = false
	add_child(perut)
	perut.cicil = cicil
	await perut.bangun()
	_kotak_di(float(perut.s["pulau"]) + 0.8)
	_kotak_di(float(perut.s["hutan"]) + 1.0)
	_kotak_di(float(perut.s["jembatan_a"]) - 3.5)

func _siapkan() -> void:
	di_rakit = false
	laju_rakit = Vector3.ZERO
	laju_penjaga = LAJU_PENJAGA * JalurEkspedisi.angka("kejar")
	for d in perut.penjaga:
		(d["kerucut"] as GeometryInstance3D).visibility_range_end = JalurEkspedisi.angka("pandangan")
	dijelaskan_danau = false
	perut.tambat_rakit(misi > 1)
	for i in perut.teratai.size():
		perut.nyalakan_teratai(i, misi > 1)
	terang = misi > 2
	for i in perut.cermin.size():
		var c := perut.cermin[i]
		c["putar"] = 0 if terang else PerutBumi.PUTAR_AWAL[i]
		c["sudut"] = _sudut_cermin(c)
	perut.arahkan_sinar()
	for d in perut.peninggalan:
		d["ambil"] = misi > 3
		(d["rupa"] as Node3D).visible = misi <= 3
	perut.buka_pintu(0, 1.0 if misi > 2 else 0.0)
	perut.buka_pintu(1, 1.0 if misi > 3 else 0.0)
	perut.buka_pintu(2, 0.0)
	perut.nyalakan_gerbang(false)
	for d in perut.batu_sungai:
		d["turun"] = 0.0
		d["laju"] = 0.0
	lorong.s_min = 5.0

func _lepas() -> void:
	if di_rakit and pemain != null:
		pemain.set_physics_process(true)
	di_rakit = false

func _awal_misi(i: int) -> float:
	var s := perut.s
	return [float(s["masuk"]), float(s["danau_a"]) - 6.0, float(s["hutan"]) - 4.0, float(s["kota"]) - 3.5, float(s["jembatan_a"]) - 5.0][i]

func _atur_batas() -> void:
	var s := perut.s
	lorong.s_maks = lorong.total - 5.0
	for i in 3:
		if float(perut.pintu[i]["buka"]) < 0.9:
			lorong.s_maks = float(s["gerbang%d" % (i + 1)]) - 1.1
			return

func teks_bantuan() -> String:
	return "" if tamat or not aktif else "perut.%d" % misi

func teks_tujuan() -> String:
	if tamat or not aktif:
		return ""
	var s := perut.s
	var awal := _awalan()
	match misi:
		0:
			return "%s  ·  %d m" % [awal, _jauh(float(s["sungai_b"]) + 3.0)]
		1:
			return "2/5 Nyalakan teratai  ·  %d/3" % _teratai_menyala() if _teratai_menyala() < 3 else "Merapat di dermaga seberang  ·  %d m" % _jauh(float(s["danau_b"]))
		2:
			return (awal if JalurEkspedisi.kini == JalurEkspedisi.PENAKLUK else "%s  ·  kristal %d/3" % [awal, _kristal_tepat()]) if not terang else "%s  ·  pintu %d m" % [awal, _jauh(float(s["gerbang1"]) + 2.0)]
		3:
			return "%s  ·  %d/3" % [awal, _terkumpul()] if _terkumpul() < 3 else "4/5 Lewati pintu kota  ·  %d m" % [_jauh(float(s["gerbang2"]) + 2.0)]
	return "5/5 Gerbang Jantung Bumi  ·  %d m" % _jauh(float(s["gerbang3"]) - 2.0)

func _teratai_menyala() -> int:
	return perut.teratai.filter(func(d: Dictionary) -> bool: return d["nyala"]).size()

func _terkumpul() -> int:
	return perut.peninggalan.filter(func(d: Dictionary) -> bool: return d["ambil"]).size()

func _kristal_tepat() -> int:
	var n := 0
	for c in perut.cermin:
		if int(c["putar"]) != 0:
			break
		n += 1
	return n

func _adegan_awal() -> void:
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	var m := lorong.maju(titik_cek)
	var sungai := lorong.titik(float(perut.s["sungai_a"]) + 26.0, 0.0, 2.0)
	kamera.sorot(Transform3D(Basis(), lorong.titik(titik_cek + 4.0, -4.0, 6.5)).looking_at(sungai, Vector3.UP), 0.05)
	var adegan := Adegan.mulai(self, "perut.awal", petualangan, kamera)
	layar.umumkan("Dunia di Perut Bumi", "Sungai, jamur raksasa, dan kristal bercahaya terbentang di bawah tanah.", 4.5)
	pemain.ekspresi = "terkejut"
	pemain.lakukan("tunjuk", sungai)
	await adegan.tunggu(0.6)
	if aktif:
		kamera.sorot(Transform3D(Basis(), lorong.titik(titik_cek + 12.0, 1.5, 4.2)).looking_at(sungai, Vector3.UP), 3.2)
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
	if sebab == "penjaga":
		laju_penjaga = JalurEkspedisi.longgarkan(laju_penjaga, 0.88, LAJU_PENJAGA_MIN)
		for d in perut.penjaga:
			d["curiga"] = 0.0
		layar.umumkan("Ayo coba lagi", "Bersembunyi di balik tembok. Lewat saat penjaga menoleh ke arah lain.", 4.0)
	elif misi == 0:
		for d in perut.batu_sungai:
			d["turun"] = 0.0
		layar.umumkan("Ayo coba lagi", "Jangan diam di batu bercincin biru. Lompat lagi sebelum tenggelam.", 4.0)
	elif misi == 4:
		layar.umumkan("Ayo coba lagi", "Tunggu kristal berayun menjauh, lalu lari dan lompati celah jembatan.", 4.0)
	else:
		layar.umumkan("Ayo coba lagi", "Dekati dermaga, lalu tekan NAIK RAKIT.", 4.0)

func lama_curiga() -> float:
	return LAMA_CURIGA * JalurEkspedisi.angka("awas")

func _sudut_cermin(c: Dictionary) -> float:
	return float(c["arah"]) + PI * 0.5 * float(c["putar"])

func _tampilkan(dt: float) -> void:
	var f := Engine.get_physics_interpolation_fraction()
	perut.ayun_bandul((waktu - (1.0 - f) / float(Engine.physics_ticks_per_second)) * JalurEkspedisi.angka("laju_bahaya"))
	for c in perut.cermin:
		c["sudut"] = lerp_angle(float(c["sudut"]), _sudut_cermin(c), 1.0 - exp(-12.0 * dt))
		(c["rupa"] as Node3D).rotation.y = float(c["sudut"])
	for i in perut.peninggalan.size():
		var n := perut.peninggalan[i]["rupa"] as Node3D
		if n.visible:
			n.rotation.y = waktu * 0.9 + float(i)
			n.position.y = (perut.peninggalan[i]["pos"] as Vector3).y + 1.1 + sin(waktu * 1.8 + float(i)) * 0.08
	for d in perut.penjaga:
		var n := d["rupa"] as Node3D
		n.position = (d["lalu"] as Vector3).lerp(d["kini"], f)
		n.rotation.y = lerp_angle(float(d["hadap_lalu"]), float(d["hadap"]), f)
		var kaki: Array = d["kaki"]
		for i in 4:
			(kaki[i] as Node3D).rotation.x = sin(float(d["langkah"]) + (0.0 if i == 0 or i == 3 else PI)) * 0.42
		var curiga := clampf(float(d["curiga"]) / lama_curiga(), 0.0, 1.0)
		(d["pandang"] as StandardMaterial3D).albedo_color = Color(0.55, 1.0, 0.7, 0.55).lerp(Color(1.0, 0.45, 0.3, 0.8), curiga)
		(d["seru"] as Node3D).visible = curiga > 0.05
	if di_rakit and pemain != null:
		var p := rakit_lalu.lerp(rakit_kini, f)
		perut.rakit.position = p + Vector3.UP * sin(waktu * 1.7) * 0.05
		perut.rakit.rotation = Vector3(sin(waktu * 1.3) * 0.02, arah_rakit, sin(waktu * 1.1) * 0.025)
		pemain.global_position = perut.rakit.global_transform * Vector3(0, 0.22, 0.1)
		pemain.hadap = arah_rakit + PI
		pemain.velocity = Vector3.ZERO
		pemain.lama_udara = 0.0
		pemain.animasi_manual(dt, false)
		pemain.velocity = laju_rakit

func _gerakkan(dt: float) -> void:
	jeda_bandul = maxf(jeda_bandul - dt, 0.0)
	perut.ayun_bandul(waktu * JalurEkspedisi.angka("laju_bahaya"))
	_gerakkan_batu(dt)
	_gerakkan_penjaga(dt)
	if di_rakit and not sibuk:
		_gerakkan_rakit(dt)

func _gerakkan_batu(dt: float) -> void:
	for d in perut.batu_sungai:
		if d["badan"] == null:
			continue
		var p: Vector3 = d["pos"]
		var injak := false
		if pemain != null and pemain.is_on_floor():
			var v := pemain.global_position - p
			injak = Vector2(v.x, v.z).length() < float(d["r"]) + 0.3 and absf(v.y + float(d["turun"])) < 0.6
		d["laju"] = float(d["laju"]) + dt if injak else 0.0
		if injak and float(d["laju"]) > TAHAN_BATU * JalurEkspedisi.angka("tahan"):
			d["turun"] = minf(float(d["turun"]) + LAJU_TENGGELAM * dt, DALAM_TENGGELAM)
		elif not injak:
			d["turun"] = maxf(float(d["turun"]) - 1.3 * dt, 0.0)
		(d["badan"] as Node3D).position = p + Vector3.DOWN * (float(d["turun"]) + sin(waktu * 1.4 + p.z) * 0.03)

func _jalankan(dt: float, pos: Vector3) -> void:
	var s := perut.s
	match misi:
		0:
			if letak.x < float(s["sungai_b"]) and pos.y < lorong.titik(letak.x).y - PerutBumi.MUKA_AIR - 0.35:
				_ulangi("jatuh")
				return
			if absf(letak.x - float(s["pulau"])) < 3.0 and pemain.is_on_floor() and titik_cek < float(s["pulau"]) - 2.5:
				_titik_ulang(float(s["pulau"]) - 1.0)
			if letak.x > float(s["sungai_b"]) + 3.0:
				_selesaikan_misi()
		1:
			_misi_danau(pos)
		2:
			_misi_cahaya(pos)
			if terang and letak.x > float(s["gerbang1"]) + 2.0:
				_selesaikan_misi()
		3:
			_misi_kota(dt, pos)
			if _terkumpul() == 3 and letak.x > float(s["gerbang2"]) + 2.0:
				_selesaikan_misi()
		4:
			_misi_jembatan(pos)

func _misi_danau(pos: Vector3) -> void:
	var s := perut.s
	if di_rakit:
		for i in perut.teratai.size():
			var d := perut.teratai[i]
			var v := (d["pos"] as Vector3) - rakit_kini
			if not d["nyala"] and Vector2(v.x, v.z).length() < JARAK_TERATAI:
				perut.nyalakan_teratai(i)
				pemain.reaksi("gembira", 1.2)
				if suara != null:
					suara.bunyi("benar", -6.0, 1.1)
				layar.umumkan("Teratai %d dari 3 menyala" % _teratai_menyala(), FAKTA_DANAU[i], 6.0)
		var berikut := Vector3.INF
		for d in perut.teratai:
			if not d["nyala"]:
				berikut = d["pos"]
				break
		layar.penunjuk((berikut if berikut.is_finite() else lorong.titik(float(s["danau_b"]) - 2.0)) + Vector3.UP * 2.0)
		if lorong.proyeksi(rakit_kini).x > float(s["danau_b"]) - 6.4 and absf(letak.y) < 5.0:
			if berikut.is_finite():
				if not dijelaskan_danau:
					dijelaskan_danau = true
					layar.umumkan("Teratai belum lengkap", "Nyalakan ketiga teratai dulu. Ikuti penunjuk kuning.", 4.0)
			else:
				_turun_rakit()
		return
	var v := perut.rakit.position - pos
	var dekat := Vector2(v.x, v.z).length() < 4.6
	layar.atur_aksi("NAIK RAKIT" if dekat else "")
	layar.penunjuk(perut.rakit.position + Vector3.UP * 1.6)

func _naik_rakit() -> void:
	sibuk = true
	layar.atur_aksi("")
	pemain.velocity = Vector3.ZERO
	pemain.terkunci = true
	pemain.set_physics_process(false)
	rakit_kini = perut.rakit.position
	rakit_lalu = rakit_kini
	arah_rakit = perut.rakit.rotation.y
	laju_rakit = Vector3.ZERO
	pemain.hadap = arah_rakit + PI
	if suara != null:
		suara.bunyi("mendarat", -4.0)
	var tw := create_tween()
	tw.tween_property(pemain, "global_position", perut.rakit.global_transform * Vector3(0, 0.22, 0.1), 0.5).set_trans(Tween.TRANS_SINE)
	await tw.finished
	if not aktif:
		return
	di_rakit = true
	sibuk = false
	layar.umumkan("Rakit siap", "Dorong joystick ke arah yang dituju. Hindari karang.", 4.0)

func _turun_rakit() -> void:
	sibuk = true
	di_rakit = false
	laju_rakit = Vector3.ZERO
	pemain.velocity = Vector3.ZERO
	layar.tanpa_penunjuk()
	var sj := float(perut.s["danau_b"]) + 1.2
	var m := lorong.maju(sj)
	var tw := create_tween()
	tw.tween_property(pemain, "global_position", lorong.titik(sj, 0.0, 0.12), 0.7).set_trans(Tween.TRANS_SINE)
	await tw.finished
	if not aktif:
		return
	pemain.set_physics_process(true)
	pemain.terkunci = false
	pemain.tempatkan(lorong.titik(sj, 0.0, 0.12), atan2(m.x, m.z))
	sibuk = false
	_selesaikan_misi()

func _gerakkan_rakit(dt: float) -> void:
	var masuk := pemain.arah_masuk.limit_length(1.0)
	var depan := Vector3(-sin(pemain.yaw_kamera), 0, -cos(pemain.yaw_kamera))
	var kanan := Vector3(cos(pemain.yaw_kamera), 0, -sin(pemain.yaw_kamera))
	var ingin := (depan * -masuk.y + kanan * masuk.x) * LAJU_RAKIT
	laju_rakit = laju_rakit.lerp(ingin, 1.0 - exp(-(1.7 if ingin.length() > 0.3 else 0.8) * dt))
	rakit_lalu = rakit_kini
	var p := rakit_kini + laju_rakit * dt
	for c in perut.karang:
		var d := Vector2(p.x - c.x, p.z - c.z)
		var jarak := c.y + 1.7
		if d.length() < jarak:
			var n := d.normalized()
			var ke_dalam := -(laju_rakit.x * n.x + laju_rakit.z * n.y)
			p.x = c.x + n.x * jarak
			p.z = c.z + n.y * jarak
			if ke_dalam > 0.0:
				laju_rakit += Vector3(n.x, 0, n.y) * ke_dalam * 1.35
				if ke_dalam > 1.5:
					kamera.guncang(0.3)
					if suara != null:
						suara.bunyi("benturan", -8.0, 0.8)
	var t := lorong.proyeksi(p)
	var sj := clampf(t.x, float(perut.s["danau_a"]) + 5.8, float(perut.s["danau_b"]) - 5.8)
	var maks := lorong.lebar_di(sj) * 0.8 - 2.0
	var x := clampf(t.y, -maks, maks)
	if sj != t.x or x != t.y:
		var q := lorong.titik(sj, x)
		p = Vector3(q.x, p.y, q.z)
	rakit_kini = p
	laju_rakit = (rakit_kini - rakit_lalu) / dt if (rakit_kini - rakit_lalu).length() / dt < laju_rakit.length() else laju_rakit
	laju_rakit.y = 0.0
	if laju_rakit.length() > 0.6:
		arah_rakit = lerp_angle(arah_rakit, atan2(-laju_rakit.x, -laju_rakit.z), 1.0 - exp(-2.2 * dt))

func _cermin_dekat(pos: Vector3) -> int:
	for i in perut.cermin.size():
		var v := (perut.cermin[i]["pos"] as Vector3) - pos
		if Vector2(v.x, v.z).length() < JARAK_CERMIN:
			return i
	return -1

func _misi_cahaya(pos: Vector3) -> void:
	if terang:
		return
	layar.atur_aksi("PUTAR KRISTAL" if _cermin_dekat(pos) >= 0 else "")
	layar.penunjuk((perut.cermin[mini(_kristal_tepat(), 2)]["pos"] as Vector3) + Vector3.UP * 1.2)

func _putar_cermin(i: int) -> void:
	var c := perut.cermin[i]
	var tepat := _kristal_tepat()
	c["putar"] = (int(c["putar"]) + 3) % 4
	pemain.lakukan("tunjuk", c["pos"])
	if suara != null:
		suara.bunyi("gesek", -8.0, 1.3)
	if perut.arahkan_sinar():
		terang = true
		layar.atur_aksi("")
		layar.tanpa_penunjuk()
		if suara != null:
			suara.bunyi("selesai", -6.0)
		layar.umumkan("Pintu cahaya terbuka!", "Cahaya merambat lurus. Di permukaan licin, sudut datang sama dengan sudut pantul.", 6.0)
		_buka_gerbang(0)
	elif _kristal_tepat() > tepat and suara != null:
		suara.bunyi("benar", -8.0, 1.1)

func _saat_aksi() -> void:
	if misi == 1 and not di_rakit and layar.aksi_teks == "NAIK RAKIT":
		_naik_rakit()
	elif misi == 2 and not terang:
		var i := _cermin_dekat(pemain.global_position)
		if i >= 0:
			_putar_cermin(i)
	elif misi == 4 and layar.aksi_teks == "PASANG PENINGGALAN":
		layar.atur_aksi("")
		layar.tanpa_penunjuk()
		_tanya("Gerbang Jantung Bumi", "perut.gerbang", _tamatkan)

func _gerakkan_penjaga(dt: float) -> void:
	for d in perut.penjaga:
		d["lalu"] = d["kini"]
		d["hadap_lalu"] = d["hadap"]
		var tuju: Vector3 = d["b"] if d["ke_b"] else d["a"]
		var v := tuju - (d["kini"] as Vector3)
		v.y = 0.0
		var ke := atan2(-v.x, -v.z)
		if float(d["jeda"]) > 0.0:
			d["jeda"] = float(d["jeda"]) - dt
			continue
		var beda := angle_difference(float(d["hadap"]), ke)
		if absf(beda) > 0.05:
			d["hadap"] = float(d["hadap"]) + clampf(beda, -1.5 * dt, 1.5 * dt)
			d["langkah"] = float(d["langkah"]) + dt * 4.0
			continue
		if v.length() < 0.15:
			d["ke_b"] = not d["ke_b"]
			d["jeda"] = 1.1
			continue
		if float(d["curiga"]) <= 0.0:
			d["kini"] = (d["kini"] as Vector3) + v.normalized() * minf(laju_penjaga * dt, v.length())
			d["langkah"] = float(d["langkah"]) + dt * 5.0

func terlihat(d: Dictionary, pos: Vector3) -> bool:
	var dari := (d["kini"] as Vector3) + Vector3.UP * 0.9
	var v := pos - (d["kini"] as Vector3)
	v.y = 0.0
	var jauh := v.length()
	if jauh > JAUH_PANDANG:
		return false
	if jauh > 1.7 and absf(angle_difference(float(d["hadap"]), atan2(-v.x, -v.z))) > SUDUT_PANDANG:
		return false
	var q := PhysicsRayQueryParameters3D.create(dari, pos + Vector3.UP * 1.0, 1 << 5)
	return get_world_3d().direct_space_state.intersect_ray(q).is_empty()

func _misi_kota(dt: float, pos: Vector3) -> void:
	for d in perut.penjaga:
		if _terkumpul() < 3 and terlihat(d, pos):
			if float(d["curiga"]) <= 0.0 and suara != null:
				suara.bunyi("suara_kaget", -8.0, 1.0, "Suara")
			d["curiga"] = float(d["curiga"]) + dt
			if float(d["curiga"]) > lama_curiga():
				pemain.reaksi("terkejut", 1.0)
				_ulangi("penjaga")
				return
		else:
			d["curiga"] = maxf(float(d["curiga"]) - dt * 0.8, 0.0)
	var berikut := Vector3.INF
	for i in perut.peninggalan.size():
		var d := perut.peninggalan[i]
		if d["ambil"]:
			continue
		var v := (d["pos"] as Vector3) - pos
		if Vector2(v.x, v.z).length() < 1.6:
			d["ambil"] = true
			(d["rupa"] as Node3D).visible = false
			pemain.reaksi("gembira", 1.4)
			if suara != null:
				suara.bunyi("kotak_pecah", -6.0)
				suara.bunyi("benar", -7.0)
			layar.umumkan("%s ditemukan (%d/3)" % [NAMA_PENINGGALAN[i], _terkumpul()], FAKTA_KOTA[i], 6.0)
			if _terkumpul() == 3:
				_buka_gerbang(1)
				layar.tanpa_penunjuk()
				return
		elif not berikut.is_finite():
			berikut = d["pos"]
	if berikut.is_finite():
		layar.penunjuk(berikut + Vector3.UP * 2.6)

func _misi_jembatan(pos: Vector3) -> void:
	var s := perut.s
	if letak.x > float(s["jembatan_cek"]) - 0.8 and titik_cek < float(s["jembatan_cek"]) - 1.0 and pemain.is_on_floor():
		_titik_ulang(float(s["jembatan_cek"]))
	for d in perut.bandul:
		if jeda_bandul > 0.0 or absf(letak.x - float(d["s"])) > JARI_BANDUL:
			continue
		var beda := letak.y - float(d["x"])
		if absf(beda) < JARI_BANDUL and pos.y > lorong.titik(letak.x).y - 1.0:
			jeda_bandul = 0.9
			var arah := lorong.kanan(letak.x) * (signf(beda) if beda != 0.0 else 1.0)
			pemain.velocity = arah * DORONG_BANDUL + Vector3.UP * 3.0
			pemain.reaksi("terkejut", 1.0)
			kamera.guncang(0.6)
			if suara != null:
				suara.bunyi("benturan", -3.0)
	var dekat := letak.x > float(s["gerbang3"]) - 5.5
	layar.atur_aksi("PASANG PENINGGALAN" if dekat else "")
	if letak.x > float(s["jembatan_b"]):
		layar.penunjuk(s["soket"])
	else:
		layar.penunjuk(lorong.titik(minf(letak.x + 6.0, float(s["jembatan_b"]) + 0.5), 0.0, 1.6))

func _tamatkan() -> void:
	sibuk = true
	petualangan.tambah_xp(0, kunci_misi("perut", 4))
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "terkejut"
	var sg := float(perut.s["gerbang3"])
	var tengah: Vector3 = perut.s["soket"]
	pemain.lakukan("tunjuk", tengah)
	kamera.sorot(Transform3D(Basis(), lorong.titik(sg - 10.5, 1.8, 3.0)).looking_at(tengah, Vector3.UP), 0.9)
	var adegan := Adegan.mulai(self, "perut.akhir", petualangan, kamera)
	await adegan.tunggu(0.9)
	if not aktif:
		adegan.batal()
		return
	perut.nyalakan_gerbang(true)
	kamera.guncang(0.7)
	if suara != null:
		suara.bunyi("selesai", -4.0)
		suara.bunyi("gerbang", -1.0, 0.7)
	layar.umumkan("Gerbang Jantung Bumi terbuka!", "Tiga peninggalan itu adalah kuncinya. Di baliknya tersimpan rahasia terbesar peradaban ini.", 6.0)
	var tw := create_tween()
	tw.tween_method(func(f: float) -> void: perut.buka_pintu(2, f), 0.0, 1.0, 2.2).set_trans(Tween.TRANS_SINE)
	await adegan.tuntas(tw)
	if not aktif:
		adegan.batal()
		return
	kamera.sorot(Transform3D(Basis(), lorong.titik(sg - 3.5, 0.0, 2.2)).looking_at(lorong.titik(sg + 9.0, 0.0, 2.0), Vector3.UP), 2.6)
	await adegan.tunggu(3.0)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	_catat_tamat()
