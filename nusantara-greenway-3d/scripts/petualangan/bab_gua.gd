class_name BabGua
extends BabBawah

const MISI := [
	["Masuki Lorong Gelap", "Nyalakan 3 obor untuk membuka pintu batu."],
	["Hindari Bebatuan Runtuh", "Menyingkir dari lingkaran merah di lantai sebelum batu jatuh."],
	["Seberangi Jurang", "Papan jembatan rapuh, jangan berhenti. Lalu lompati batu yang bergerak."],
	["Pecahkan Sandi Kuno", "Injak empat batu sesuai urutan cerita: \"" + GuaTerlarang.CERITA + "\""],
	["Selamatkan Diri dari Banjir", "Lari ke atas menuju cahaya sebelum air menyusul!"],
]
const RINCIAN := {
	0: ["Nyalakan 3 obor untuk membuka pintu batu. Ikuti panah kuning ke tiap obor, lalu tekan NYALAKAN OBOR.", "Pintu batu terkunci. Terangi lorong ini."],
	1: ["Lingkaran merah di lantai menandai tempat batu jatuh. Menyingkirlah sebelum batunya jatuh.", "Perhatikan lantai sebelum melangkah."],
	2: ["Papan jembatan rapuh, jadi lari lurus tanpa berhenti. Lalu tunggu batu bergerak mendekat dan lompat ke tengahnya.", "Jembatan tua tidak kuat menahan beban lama."],
	3: ["Injak empat batu sesuai urutan cerita: \"" + GuaTerlarang.CERITA + "\" Mulai dari gambar gunung.", "Injak empat batu sesuai perjalanan air."],
	4: ["Lari ke atas menuju cahaya sebelum air menyusul! Lompati batu yang menghalangi.", "Keluar sebelum air menyusul!"],
}
const TENGAH_BANJIR := 0.5
const FAKTA := [
	"Stalaktit menggantung dari langit-langit gua, stalagmit tumbuh dari lantai. Keduanya terbentuk dari mineral yang dibawa tetesan air.",
	"Kelelawar mengenali jalan dalam gelap dengan mendengar pantulan suaranya sendiri. Kemampuan ini disebut ekolokasi.",
	"Banyak gua terbentuk karena air hujan yang sedikit asam melarutkan batu kapur sangat pelan, selama ribuan tahun.",
]
const KUTIP := "\"" + GuaTerlarang.CERITA + "\""
const JARAK_OBOR := 2.7
const LAJU_AIR := 0.55
const LAJU_AIR_MIN := 0.34
const JARAK_AIR := 3.8
const LONGGAR_AIR := 1.4
const DALAM_TERSUSUL := 0.8
const NAIK_PANGGUL := 0.25

var gua: GuaTerlarang
var langkah_sandi := 0
var salah_sandi := 0
var injak_sandi := -1
var sandi_pecah := false
var air := 0.0
var air_naik := false
var laju_air := LAJU_AIR

func kunci() -> String:
	return "gua"

func misi_tegang() -> Array:
	return [1, 2, 4]

func daftar_misi() -> Array:
	return MISI

func rincian() -> Dictionary:
	return RINCIAN

func rekap() -> String:
	return "Kamu menyalakan tiga obor, menghindari bebatuan runtuh, menyeberangi jurang, memecahkan sandi daur air, dan lolos dari banjir."

func _buat_ruang() -> void:
	gua = GuaTerlarang.new()
	ruang = gua
	ruang.visible = false
	add_child(gua)
	gua.cicil = cicil
	await gua.bangun()
	for sj: float in [float(gua.s["obor2"]) + 11.0, float(gua.s["tepi_a"]) - 3.0, float(gua.s["tiang"])]:
		_kotak_di(sj)

func _siapkan() -> void:
	air_naik = false
	laju_air = LAJU_AIR * JalurEkspedisi.angka("kejar")
	salah_sandi = 0
	injak_sandi = -1
	gua.bah.visible = false
	gua.mulut.position.y = 0.0
	gua.mulut.visible = true
	for i in gua.obor.size():
		gua.nyalakan(i, misi > 0, true)
	gua.buka_pintu(0, 1.0 if misi > 0 else 0.0)
	gua.buka_pintu(1, 1.0 if misi > 3 else 0.0)
	_reset_sandi(misi > 3)
	sandi_pecah = misi > 3
	_bersihkan_bahaya()
	lorong.s_min = float(gua.s["masuk"]) - 1.5

func _bersihkan_bahaya() -> void:
	for i in gua.papan.size():
		_pulihkan_papan(i)
	for b in gua.bongkah:
		_simpan_bongkah(b)

func _lepas() -> void:
	air_naik = false

func _awal_misi(i: int) -> float:
	var s := gua.s
	return [float(s["masuk"]) + 1.0, float(s["gerbang1"]) + 3.0, float(s["tepi_a"]) - 7.0, float(s["tepi_b"]) + 3.0, float(s["bah_a"]) - 5.0][i]

func _atur_batas() -> void:
	var s := gua.s
	lorong.s_maks = lorong.total - 6.0
	if float(gua.pintu[0]["buka"]) < 0.9:
		lorong.s_maks = float(s["gerbang1"]) - 1.1
	elif misi < 4 and float(gua.pintu[1]["buka"]) < 0.9:
		lorong.s_maks = float(s["gerbang2"]) - 1.1

func teks_bantuan() -> String:
	return "" if tamat or not aktif else "gua.%d" % misi

func teks_tujuan() -> String:
	if tamat or not aktif:
		return ""
	var s := gua.s
	var awal := _awalan()
	match misi:
		0:
			var n := _obor_menyala()
			if n < gua.obor.size():
				return "%s  ·  obor %d/3" % [awal, n]
			return "%s  ·  pintu %d m" % [awal, _jauh(float(s["gerbang1"]) + 2.0)]
		1:
			return "%s  ·  %d m" % [awal, _jauh(float(s["runtuh_b"]) + 2.0)]
		2:
			return "%s  ·  %d m" % [awal, _jauh(float(s["tepi_b"]) + 1.5)]
		3:
			if sandi_pecah:
				return "%s  ·  pintu %d m" % [awal, _jauh(float(s["gerbang2"]) + 2.5)]
			return "%s  ·  %d/4 batu" % [awal, langkah_sandi]
	if air_naik and pemain != null:
		return "Lari! %d m  ·  Air: %s m" % [_jauh(float(s["bah_b"])), ("%.1f" % maxf(pemain.global_position.y - air, 0.0)).replace(".", ",")]
	return "%s  ·  %d m" % [awal, _jauh(float(s["bah_b"]))]

func _obor_menyala() -> int:
	return gua.obor.filter(func(o: Dictionary) -> bool: return o["nyala"]).size()

func _adegan_awal() -> void:
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	gua.mulut.visible = false
	var s := titik_cek
	var m := lorong.maju(s)
	kamera.sorot(Transform3D(Basis(), lorong.titik(s + 8.0, 1.6, 2.5)).looking_at(lorong.titik(s - 3.5, 0.0, 1.9), Vector3.UP), 0.05)
	var adegan := Adegan.mulai(self, "gua.gempa", petualangan, kamera)
	layar.umumkan("Tanah bergetar...", "Gempa kecil mengguncang mulut gua!", 3.0)
	pemain.ekspresi = "terkejut"
	if suara != null:
		suara.bunyi("gerbang", 0.0, 0.5)
	for i in 4:
		if not aktif:
			break
		kamera.guncang(0.85)
		await adegan.tunggu(0.35)
	if not aktif:
		adegan.batal()
		return
	gua.mulut.visible = true
	gua.mulut.position.y = 7.0
	if suara != null:
		suara.bunyi("benturan", 0.0, 0.5)
	var tw := create_tween()
	tw.tween_property(gua.mulut, "position:y", 0.0, 0.9).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
	kamera.guncang(1.0)
	pemain.lakukan("tersandung")
	await adegan.tuntas(tw)
	await adegan.tunggu(1.3)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	pemain.ekspresi = "santai"
	pemain.terkunci = false
	kamera.ikuti(pemain, kamera.global_transform, atan2(-m.x, -m.z), 1.1)
	sibuk = false
	layar.umumkan("Pintu masuk tertutup!", "Cari jalan keluar lain. Misi 1 dari %d: %s. %s" % [MISI.size(), MISI[0][0], isi_misi(0)], 6.0)

func _tampilkan(_dt: float) -> void:
	gua.tampilkan_landasan()
	for b in gua.bongkah:
		if String(b["tahap"]) == "awas":
			var f := 1.0 - float(b["t"]) / lama_awas()
			(b["tanda"] as Node3D).scale = Vector3.ONE * lerpf(0.55, 1.0, f)
			(b["bayang"] as Node3D).scale = Vector3.ONE * lerpf(0.25, 1.0, f * f)

func _gerakkan(dt: float) -> void:
	gua.gerakkan_landasan(waktu * JalurEkspedisi.angka("laju_bahaya"))
	_gerakkan_papan(dt)
	_gerakkan_bongkah(dt)
	_gerakkan_sandi(dt)
	jeda_kena = maxf(jeda_kena - dt, 0.0)
	if air_naik and pemain != null:
		if not sibuk:
			air += laju_air * dt
			air = maxf(air, minf(pemain.global_position.y - JARAK_AIR - LONGGAR_AIR * JalurEkspedisi.angka("longgar") * float(ulang.get("banjir", 0)), air + 2.0 * dt))
		gua.bah.position.y = air

func _jalankan(dt: float, pos: Vector3) -> void:
	var s := gua.s
	match misi:
		0:
			_misi_obor(pos)
			if letak.x > float(s["gerbang1"]) + 2.0:
				_selesaikan_misi()
		1:
			layar.penunjuk(lorong.titik(minf(letak.x + 6.0, float(s["runtuh_b"]) + 2.0), 0.0, 1.6))
			_jatuhkan_batu(dt, float(s["runtuh_a"]), float(s["runtuh_b"]), 0.95)
			if letak.x > float(s["runtuh_b"]) + 2.0:
				_selesaikan_misi()
		2:
			layar.penunjuk(lorong.titik(float(s["tiang"]) if titik_cek < float(s["tiang"]) - 1.0 else float(s["tepi_b"]) + 2.0, 0.0, 1.6))
			if absf(letak.x - float(s["tiang"])) < 2.0 and pemain.is_on_floor() and titik_cek < float(s["tiang"]) - 1.0:
				_titik_ulang(float(s["tiang"]))
			if letak.x > float(s["tepi_b"]) + 1.5 and pemain.is_on_floor():
				_selesaikan_misi()
		3:
			_misi_sandi(pos)
			if sandi_pecah:
				layar.penunjuk(lorong.titik(float(s["gerbang2"]) + 3.0, 0.0, 1.6))
			else:
				layar.tanpa_penunjuk()
			if sandi_pecah and letak.x > float(s["gerbang2"]) + 2.5:
				_selesaikan_misi()
		4:
			_misi_banjir(dt, pos)

func _saat_misi_baru() -> void:
	if misi == 4:
		gua.buka_pintu(1, 0.0)
		lorong.s_min = float(gua.s["gerbang2"]) + 1.6
		_atur_batas()
		if suara != null:
			suara.bunyi("gerbang", -4.0, 0.8)

func _saat_ulang(sebab: String) -> void:
	_bersihkan_bahaya()
	if sebab == "banjir":
		air_naik = false
		gua.bah.visible = false
		laju_air = JalurEkspedisi.longgarkan(laju_air, 0.85, LAJU_AIR_MIN)
		layar.umumkan("Ayo coba lagi", "Air kini naik lebih pelan. Terus maju dan lompati batu yang menghalangi.", 4.0)
	elif titik_cek > float(gua.s["tepi_a"]):
		layar.umumkan("Ayo coba lagi", "Tunggu batu mendekat ke tengah, lalu lompat sambil berlari.", 4.0)
	else:
		layar.umumkan("Ayo coba lagi", "Papan runtuh sesaat setelah diinjak. Lari lurus tanpa berhenti sampai tiang batu.", 4.0)

func _misi_obor(pos: Vector3) -> void:
	var dekat := -1
	var jauh := INF
	var berikut := -1
	for i in gua.obor.size():
		var o := gua.obor[i]
		if o["nyala"]:
			continue
		var d := pos.distance_to(o["pos"])
		if berikut < 0:
			berikut = i
		if d < JARAK_OBOR and d < jauh:
			jauh = d
			dekat = i
	layar.atur_aksi("NYALAKAN OBOR" if dekat >= 0 else "")
	if berikut >= 0:
		layar.penunjuk((gua.obor[berikut]["pos"] as Vector3) + Vector3.UP * 1.8)
	else:
		layar.tanpa_penunjuk()

func _saat_aksi() -> void:
	if misi != 0:
		return
	for i in gua.obor.size():
		var o := gua.obor[i]
		if not o["nyala"] and pemain.global_position.distance_to(o["pos"]) < JARAK_OBOR:
			_nyalakan_obor(i)
			return

func _nyalakan_obor(i: int) -> void:
	gua.nyalakan(i)
	layar.atur_aksi("")
	pemain.lakukan("tunjuk", gua.obor[i]["pos"])
	if suara != null:
		suara.bunyi("api_turbo", -8.0, 1.2)
	var n := _obor_menyala()
	layar.umumkan("Obor %d dari 3 menyala" % n, FAKTA[i], 6.0)
	if n == gua.obor.size():
		_buka_gerbang(0)

func _reset_sandi(nyala: bool) -> void:
	langkah_sandi = 4 if nyala else 0
	for i in gua.batu_simbol.size():
		gua.simbol_nyala(i, nyala)

func _gerakkan_sandi(dt: float) -> void:
	for i in gua.batu_simbol.size():
		var b := gua.batu_simbol[i]
		var badan := b["badan"] as Node3D
		var turun := 0.09 if b["nyala"] or i == injak_sandi else 0.0
		badan.position.y = move_toward(badan.position.y, (b["pos"] as Vector3).y - turun, dt * 0.5)

func _misi_sandi(pos: Vector3) -> void:
	if sandi_pecah:
		return
	var kini := -1
	if pemain.is_on_floor():
		for i in gua.batu_simbol.size():
			var p: Vector3 = gua.batu_simbol[i]["pos"]
			if Vector2(pos.x - p.x, pos.z - p.z).length() < GuaTerlarang.JARI_BATU - 0.12:
				kini = i
	if kini == injak_sandi:
		return
	injak_sandi = kini
	if kini < 0 or gua.batu_simbol[kini]["nyala"]:
		return
	if kini == langkah_sandi:
		gua.simbol_nyala(kini, true)
		langkah_sandi += 1
		if suara != null:
			suara.bunyi("benar", -6.0, 0.8 + 0.12 * float(langkah_sandi))
		if langkah_sandi < 4:
			layar.umumkan("%s: tepat!" % GuaTerlarang.SIMBOL[kini], JalurEkspedisi.kata("Berikutnya: %s. " % GuaTerlarang.SIMBOL[langkah_sandi] + KUTIP, "Berikutnya? " + KUTIP, "Lanjutkan ke batu berikutnya."), 5.0)
			return
		_tanya("Pertanyaan Penjaga Sandi", "gua.sandi", _sandi_terjawab)
		return
	salah_sandi += 1
	_reset_sandi(false)
	if suara != null:
		suara.bunyi("salah", -8.0)
	layar.pemandu.gagal()
	if JalurEkspedisi.kini == JalurEkspedisi.PENAKLUK:
		layar.umumkan("Belum tepat, coba lagi", "Semua batu padam. Pikirkan perjalanan air dari awal sampai akhir.", 5.0)
	elif salah_sandi == 1 and JalurEkspedisi.kini == JalurEkspedisi.PENJELAJAH:
		layar.umumkan("Belum tepat, coba lagi", "Di mana hujan turun lebih dulu? " + KUTIP, 6.0)
	else:
		layar.umumkan("Petunjuk urutan", "Hujan turun di gunung, mengalir sebagai air, menghijaukan daun, lalu menghidupi rumah.", 5.5)

func _sandi_terjawab() -> void:
	sandi_pecah = true
	layar.umumkan("Sandi terpecahkan!", "Inilah daur air: gunung, air, daun, lalu rumah. Pintu batu terbuka.", 5.0)
	_buka_gerbang(1)

func _misi_banjir(dt: float, pos: Vector3) -> void:
	var s := gua.s
	layar.penunjuk(lorong.titik(minf(letak.x + 6.0, float(s["bah_b"]) + 1.0), 0.0, 1.6))
	if not air_naik:
		if letak.x > float(s["bah_a"]):
			_mulai_banjir()
		return
	_jatuhkan_batu(dt, float(s["bah_a"]) + 8.0, float(s["bah_b"]) - 6.0, 2.3)
	pemain.pengali_laju = 0.72 if air > pos.y + NAIK_PANGGUL else 1.0
	var tengah := lerpf(float(s["bah_a"]), float(s["bah_b"]), TENGAH_BANJIR)
	if int(JalurEkspedisi.nilai("titik_ulang")) == 0 and letak.x > tengah and titik_cek < tengah and pemain.is_on_floor():
		_titik_ulang(letak.x)
	if letak.x > float(s["bah_b"]):
		_tamatkan()
	elif air > pos.y + DALAM_TERSUSUL:
		_ulangi("banjir")

func _mulai_banjir() -> void:
	air_naik = true
	air = lorong.titik(float(gua.s["bah_a"])).y - 1.5
	gua.bah.visible = true
	gua.bah.position.y = air
	kamera.guncang(1.0)
	pemain.reaksi("terkejut", 1.5)
	if suara != null:
		suara.bunyi("cipratan", 0.0, 0.5)
		suara.bunyi("gerbang", -2.0, 0.6)
		suara.bunyi("suara_kaget", -4.0, 1.0, "Suara")
	layar.umumkan("Dinding jebol, air masuk!", "Lari ke atas menuju cahaya. Lompati batu di jalan.", 3.5)
	if int(ulang.get("banjir", 0)) == 0:
		_adegan_banjir()

func _adegan_banjir() -> void:
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	var s := letak.x
	kamera.sorot(Transform3D(Basis(), lorong.titik(s + 5.5, 1.1, 2.9)).looking_at(lorong.titik(s - 5.0, 0.0, -0.4), Vector3.UP), 0.35)
	var adegan := Adegan.mulai(self, "gua.banjir", petualangan, kamera)
	var tw := create_tween()
	tw.tween_property(self, "air", lorong.titik(s - 3.0).y - 0.1, 1.5).set_trans(Tween.TRANS_SINE)
	await adegan.tunggu(0.8)
	if aktif:
		kamera.guncang(0.8)
	await adegan.tuntas(tw)
	await adegan.tunggu(0.4)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	var m := lorong.maju(s)
	air = lorong.titik(s).y - 1.7
	pemain.terkunci = false
	kamera.ikuti(pemain, kamera.global_transform, atan2(-m.x, -m.z), 0.5)
	sibuk = false

func _tamatkan() -> void:
	sibuk = true
	air_naik = false
	petualangan.tambah_xp(0, kunci_misi("gua", 4))
	pemain.pengali_laju = 1.0
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "terkejut"
	for b in gua.bongkah:
		_simpan_bongkah(b)
	var adegan := Adegan.mulai(self, "gua.akhir", petualangan, kamera)
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.35)
	await adegan.tuntas(tw)
	if not aktif:
		adegan.batal()
		return
	gua.bah.visible = false
	var sa := float(gua.s["akhir"]) + 1.5
	var m := lorong.maju(sa)
	pemain.tempatkan(lorong.titik(sa, 0.0, 0.2), atan2(m.x, m.z))
	var mata := lorong.titik(sa - 6.5, 2.2, 3.2)
	var jauh := lorong.titik(sa, 0.0, 0.0) + m * 40.0
	kamera.sorot(Transform3D(Basis(), mata).looking_at(jauh + Vector3.DOWN * 4.0, Vector3.UP), 0.05)
	_kabut(0.0035)
	if suara != null:
		suara.bunyi("selesai", -4.0)
	layar.umumkan("Kamu lolos dari Gua Terlarang!", "Di balik cahaya itu terbentang dunia lain di perut bumi.", 6.0)
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.7)
	await adegan.tuntas(tw2)
	pemain.lakukan("tunjuk", jauh)
	kamera.sorot(Transform3D(Basis(), lorong.titik(sa + 3.0, 0.0, 5.5)).looking_at(jauh + m * 20.0 + Vector3.DOWN * 7.0, Vector3.UP), 4.0)
	await adegan.tunggu(4.6)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	_catat_tamat()

