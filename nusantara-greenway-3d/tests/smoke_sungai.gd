extends SceneTree

const MAJU_LAWAN := 6.0
const BATAS_DIAM := 25.0

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var waktu_balap := 0.0
var supir: BotPerahu
var keluar_sungai := -INF
var laju_maks := 0.0
var laju_turbo := 0.0
var kuis_dijawab := 0
var turbo_tercatat := false
var sudah_tenggelam := false
var lambung_awal := 0.0
var cek_bot := false
var rpm_maks := 0.0
var s_lawan := [0.0, 0.0, 0.0]
var t_lawan := [0.0, 0.0, 0.0]
var diam_lawan := 0.0
var tabrak_bot := 0
var hitung_awal := false

func _initialize() -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _cek_hiasan() -> void:
	var tp: TepianSungai = main.lingkungan.tepian
	var j: Dictionary = tp.jumlah
	print("HIASAN ", j)
	cek(int(j.get("batu", 0)) > 40 and int(j.get("semak", 0)) > 40 and int(j.get("gelagah", 0)) > 40, "tepian sungai punya batu kali, semak, dan gelagah (%d/%d/%d)" % [j.get("batu", 0), j.get("semak", 0), j.get("gelagah", 0)])
	cek(int(j.get("nipah", 0)) > 3 and int(j.get("bakau", 0)) > 3 and int(j.get("eceng", 0)) > 5, "dekat muara ada nipah dan bakau, di tepi air ada eceng gondok (%d/%d/%d)" % [j.get("nipah", 0), j.get("bakau", 0), j.get("eceng", 0)])
	var dekat := INF
	var n := tp.posisi_tanam.size()
	for p in tp.posisi_tanam:
		dekat = minf(dekat, main.trek.jarak_bebas(p.x, p.z))
	cek(dekat > TepianSungai.SEPI_TREK - 0.05, "hiasan tepian tidak menutupi sirkuit (%d benda, terdekat %.1f m)" % [n, dekat])
	cek(tp.get_node_or_null("TanggulSungai") != null, "garis tepi berliku dari lumpur basah dan rumput")
	var r: RintanganSungai = main.balap_sungai.rintangan
	cek(r.batu.size() >= 8 and r.kayu.size() >= 2 and r.buaya.size() >= 2 and r.toman.size() >= 1, "rintangan sungai: batu %d, kayu hanyut %d, buaya %d, toman %d" % [r.batu.size(), r.kayu.size(), r.buaya.size(), r.toman.size()])
	cek(r.kotak.size() == 15, "tiap tahap punya satu deret kotak pertanyaan (%d kotak)" % r.kotak.size())
	var b: BalapSungai = main.balap_sungai
	cek(b.s_finis - b.s_start > 1100.0, "balapan panjang (%.0f m)" % (b.s_finis - b.s_start))
	var sempit := INF
	var mulus := 0.0
	var s := b.s_start
	while s < b.s_finis:
		sempit = minf(sempit, b.alur.lebar_di(s))
		mulus = maxf(mulus, b.alur.hilir(s).angle_to(b.alur.hilir(s + 6.0)))
		s += 6.0
	cek(sempit > 15.0 and mulus < 0.45, "sungai cukup lebar (%.1f m) dan tikungannya halus (%.0f derajat per 6 m)" % [sempit, rad_to_deg(mulus)])
	var awal := {}
	for jenis in ["batu", "kayu", "buaya", "toman"]:
		awal[jenis] = INF
		for d in r.get(jenis):
			awal[jenis] = minf(awal[jenis], float(d["s"]))
	cek(awal["batu"] < b.s_tahap[1] and awal["buaya"] >= b.s_tahap[1] and awal["toman"] >= b.s_tahap[2], "rintangan dikenalkan bertahap (batu %.0f, buaya %.0f, toman %.0f)" % [awal["batu"], awal["buaya"], awal["toman"]])
	var lorong := INF
	for d in r.batu:
		var w := b.alur.lebar_di(d["s"]) / 2.0
		var isi := [-w, w]
		for e in r.batu:
			if absf(float(e["s"]) - float(d["s"])) < 8.0:
				isi.append(float(e["l"]) - float(e["r"]))
				isi.append(float(e["l"]) + float(e["r"]))
		isi.sort()
		var lega := 0.0
		for k in range(0, isi.size() - 1, 2):
			lega = maxf(lega, float(isi[k + 1]) - float(isi[k]))
		lorong = minf(lorong, lega)
	cek(lorong >= Perahu.JARI_TABRAK * 3.0, "tiap deret batu punya lorong yang bisa dilewati (tersempit %.1f m)" % lorong)
	var tengah_aman := true
	for c in r.buaya:
		if absf(float(c["l"])) <= float(c["jangkau"]):
			tengah_aman = false
	cek(tengah_aman, "di tengah sungai buaya yang mengintai tidak menjangkau perahu")
	var benar_arah := true
	for p in b.panah_belok:
		var belok := b.alur.hilir(p["s"]).cross(b.alur.hilir(float(p["s"]) + BalapSungai.JARAK_BELOK)).y
		if (belok < 0.0) != bool(p["kanan"]):
			benar_arah = false
	cek(b.panah_belok.size() >= 3 and benar_arah, "papan panah menunjuk arah tikungan (%d tikungan)" % b.panah_belok.size())

func _pantau(b: BalapSungai) -> void:
	for p in b.perahu:
		if p.tenggelam:
			continue
		var pr := b.alur.proyeksi(p.global_position)
		keluar_sungai = maxf(keluar_sungai, absf(float(pr["lintang"])) - float(pr["lebar"]) / 2.0)
	laju_maks = maxf(laju_maks, b.pemain.kecepatan.length())
	if b.pemain.waktu_turbo > 0.0:
		laju_turbo = maxf(laju_turbo, b.pemain.laju_maju())

func _jawab(b: BalapSungai) -> void:
	if b.panel != null and b.panel.visible and b.panel.aktif:
		var s: Dictionary = b.panel.soal
		b.panel._pilih(int(s["benar"]))
		b.panel._lanjut()
		kuis_dijawab += 1

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.rintangan_aktif = false
		main.mulai_balapan("rutu")
		_cek_hiasan()
	if frame == 30:
		main.mulai_petualangan()
	var b: BalapSungai = main.balap_sungai
	if tahap == 0 and main.karakter != null and main.karakter.is_physics_processing() and not main.karakter.terkunci:
		main.jalur.pemain = null
		main.jalur.sudah_sampai = true
		main._mulai_balap_sungai()
		tahap = 1
		waktu = 0.0
	if tahap == 1:
		waktu += dt
		if b.tahap == "hitung" and not hitung_awal:
			hitung_awal = true
			cek(b.pemain.kunci and b.perahu.size() == 4, "4 perahu di garis start dan terkunci saat hitung mundur")
			cek(main.karakter.tumpangan == b.pemain.kursi, "karakter duduk di perahu ketinting")
			cek(b.pengemudi.size() == 3 and b.pengemudi[0].tumpangan != null, "3 pesaing punya pengemudi")
			cek(main.kamera_jalan.perahu == b.pemain, "kamera mengikuti perahu pemain")
			cek(b.hud.visible, "HUD balapan tampil")
		if b.tahap == "balap":
			cek(waktu < 6.0, "hitung mundur selesai (%.1f s)" % waktu)
			cek(not b.pemain.kunci, "perahu bisa digas setelah MULAI")
			supir = BotPerahu.new(b.pemain, b.alur, "uji", 0.0, 0.98, 0.9)
			var jalur_uji := JalurEkspedisi.kini
			var disimpan := []
			for j in 3:
				JalurEkspedisi.atur(j)
				b.tengah_disimpan = -1
				b._periksa_etape(b.titik_tengah[0] + BalapSungai.LEWAT_KOTAK + 0.5)
				disimpan.append(b.tengah_disimpan)
			cek(disimpan == [0, -1, -1], "titik ulang di tengah tahap hanya untuk Jalur Pemandu %s" % str(disimpan))
			JalurEkspedisi.atur(jalur_uji)
			b.tengah_disimpan = -1
			tahap = 2
			waktu = 0.0
		elif waktu > 10.0:
			cek(false, "balapan dimulai")
			return _akhiri()
	if tahap == 2:
		waktu += dt
		waktu_balap += dt
		_jawab(b)
		_pantau(b)
		if b.tahap == "balap":
			main.layar.stik_arah = supir.kendali(dt, b.bahaya_kini, supir.s, b.s_finis + 80.0)
			if b.pemain.waktu_turbo > 0.0:
				main.layar.stik_arah = Vector2(main.layar.stik_arah.x, -1.0)
		else:
			main.layar.stik_arah = Vector2.ZERO
		if not turbo_tercatat and b.pemain.waktu_turbo > 0.0 and kuis_dijawab > 0:
			turbo_tercatat = true
			cek(true, "jawaban benar di kotak pertanyaan memberi TURBO")
		for n in b.bot.size():
			if b.tahap != "balap" or b.bot[n].selesai or b.bot[n].perahu.tenggelam or absf(b.bot[n].s - s_lawan[n]) > MAJU_LAWAN:
				s_lawan[n] = b.bot[n].s
				t_lawan[n] = waktu_balap
			diam_lawan = maxf(diam_lawan, waktu_balap - t_lawan[n])
		if b.pemain.suara_mesin.playing:
			rpm_maks = maxf(rpm_maks, b.pemain.rpm)
		if not cek_bot and waktu_balap > 35.0:
			cek_bot = true
			var maju := 0
			for bt in b.bot:
				if bt.s > b.s_start + 100.0:
					maju += 1
			cek(maju == 3, "ketiga lawan melaju di sungai (%d/3 sudah lewat 100 m)" % maju)
			cek(rpm_maks > 0.5 and b.pemain.suara_mesin.playing, "mesin perahu menyala dan berbunyi (rpm tertinggi %.2f)" % rpm_maks)
		if not sudah_tenggelam and b.etape == 1 and b.tahap == "balap":
			sudah_tenggelam = true
			b.pemain.tenggelamkan()
			tahap = 3
			waktu = 0.0
		if b.tahap == "selesai":
			tahap = 5
			waktu = 0.0
		if waktu_balap > 300.0:
			cek(false, "pemain finis dalam 300 s (s %.0f dari %.0f)" % [supir.s, b.s_finis])
			return _akhiri()
	if tahap == 3:
		waktu += dt
		main.layar.stik_arah = Vector2.ZERO
		if waktu < dt * 1.5:
			cek(b.tahap == "karam", "perahu pemain tenggelam")
		if b.tahap == "hitung":
			var c: Vector3 = b.cadangan[0]["pos"]
			var d := Vector2(b.pemain.global_position.x - c.x, b.pemain.global_position.z - c.z).length()
			cek(d < 0.5 and not b.pemain.tenggelam, "setelah tenggelam, perahu kembali ke awal etape (selisih %.2f m)" % d)
			cek(b.etape == 1 and b.pemain.lambung >= 60.0, "etape tetap sama dan lambung dipulihkan (%.0f)" % b.pemain.lambung)
			tahap = 4
			waktu = 0.0
		elif waktu > 8.0:
			cek(false, "mengulang etape setelah tenggelam (tahap %s)" % b.tahap)
			return _akhiri()
	if tahap == 4:
		waktu += dt
		if b.tahap == "balap":
			cek(true, "balapan berlanjut setelah hitung mundur ulang")
			tahap = 2
			waktu = 0.0
		elif waktu > 8.0:
			cek(false, "balapan berlanjut setelah hitung mundur ulang")
			return _akhiri()
	if tahap == 5:
		waktu += dt
		main.layar.stik_arah = Vector2.ZERO
		if waktu < dt * 1.5:
			cek(true, "pemain finis dalam %.1f s di posisi %d" % [waktu_balap, b.peringkat_pemain])
			cek(b.peringkat_pemain >= 1 and b.peringkat_pemain <= 4, "peringkat sah")
			cek(main.petualangan.babak == "sungai", "babak petualangan tercatat sungai")
			cek(keluar_sungai < 0.0, "semua perahu tetap di air (terdekat %.2f m dari tepi)" % -keluar_sungai)
			cek(laju_maks > 8.0 and laju_maks < 18.0, "laju perahu wajar (maks %.1f m/s)" % laju_maks)
			cek(diam_lawan < BATAS_DIAM, "tidak ada lawan yang tersangkut lama (terlama %.0f detik tanpa maju %.0f m)" % [diam_lawan, MAJU_LAWAN])
			cek(waktu_balap > 80.0, "balapan tidak selesai terlalu cepat (%.0f detik)" % waktu_balap)
			cek(kuis_dijawab >= 1, "kotak pertanyaan dilewati dan dijawab (%d)" % kuis_dijawab)
			cek(laju_turbo > Perahu.laju_maks() * 1.05, "TURBO membuat perahu lebih cepat (%.1f > %.1f m/s)" % [laju_turbo, Perahu.laju_maks()])
		if waktu > 5.0 and waktu - dt <= 5.0:
			cek(main.layar.panel_akhir.visible and main.layar.teks_akhir.text.contains(Istilah.nama_bab("sungai")), "panel hasil balap sungai tampil")
			_uji_batu(b)
			tahap = 6
			waktu = 0.0
	if tahap == 6:
		waktu += dt
		if waktu < 1.5 and b.pemain.lambung >= lambung_awal:
			b.pemain.kecepatan = b.pemain.maju() * 9.0
		if waktu > 2.0:
			cek(b.pemain.lambung < lambung_awal - 5.0 and b.pemain.lambung > 40.0, "menabrak batu merusak lambung (%.0f -> %.0f)" % [lambung_awal, b.pemain.lambung])
			_uji_buaya(b)
			tahap = 7
			waktu = 0.0
	if tahap == 7:
		waktu += dt
		if b.pemain.lambung <= lambung_awal - RintanganSungai.RUSAK_BUAYA * JalurEkspedisi.angka("rusak") + 0.5:
			cek(true, "buaya menyerbu dan menggigit perahu (%.0f -> %.0f) dalam %.1f s" % [lambung_awal, b.pemain.lambung, waktu])
			_uji_toman(b)
			tahap = 8
			waktu = 0.0
		elif waktu > 5.0:
			cek(false, "buaya menyerbu dan menggigit perahu (lambung %.0f)" % b.pemain.lambung)
			return _akhiri()
	if tahap == 8:
		waktu += dt
		if b.pemain.lambung <= lambung_awal - RintanganSungai.RUSAK_TOMAN * JalurEkspedisi.angka("rusak") + 0.5:
			cek(true, "ikan toman melompat dan menghantam perahu (%.0f -> %.0f)" % [lambung_awal, b.pemain.lambung])
			_uji_antar(b)
			return _akhiri()
		elif waktu > 4.0:
			cek(false, "ikan toman melompat dan menghantam perahu (lambung %.0f)" % b.pemain.lambung)
			return _akhiri()
	if frame > 60 * 500:
		cek(false, "tes selesai sebelum batas waktu")
		return _akhiri()
	return false

func _siapkan_uji(b: BalapSungai, pos: Vector3, yaw: float) -> void:
	b.pemain.pulihkan(pos, yaw)
	b.pemain.kebal = 0.0
	lambung_awal = b.pemain.lambung

func _uji_batu(b: BalapSungai) -> void:
	var batu: Dictionary = b.rintangan.batu[3]
	var s: float = batu["s"]
	var l: float = batu["l"]
	var pos := b.alur.posisi(s - 9.0, l)
	var h := (Vector3(batu["p"]) - pos)
	_siapkan_uji(b, pos, atan2(h.x, h.z))

func _uji_buaya(b: BalapSungai) -> void:
	var c: Dictionary = b.rintangan.buaya[0]
	c["tahap"] = "intai"
	c["jeda"] = 0.0
	c["p"] = c["rumah"]
	var rumah: Vector3 = c["rumah"]
	var pr := b.alur.proyeksi(rumah)
	var pos := b.alur.posisi(float(pr["s"]), float(pr["lintang"]) * 0.6)
	_siapkan_uji(b, pos, b.pemain.yaw)

func _uji_toman(b: BalapSungai) -> void:
	var t: Dictionary = b.rintangan.toman[0]
	var s: float = t["s"]
	var pos := b.alur.posisi(s, lerpf(float(t["dari"]), float(t["ke"]), 0.15))
	_siapkan_uji(b, pos, b.pemain.yaw)
	t["tahap"] = "lompat"
	t["waktu"] = 0.0
	t["kena"] = []
	(t["node"] as Node3D).visible = true

func _uji_antar(b: BalapSungai) -> void:
	var a := b.perahu[1]
	var c := b.perahu[2]
	var p := b.alur.posisi(b.s_finis + 20.0, 0.0)
	a.pulihkan(p, 0.0)
	c.pulihkan(p + Vector3(2.0, 0, 0), 0.0)
	a.kecepatan = Vector3(6, 0, 0)
	c.kecepatan = Vector3.ZERO
	var rel := Perahu.tabrak_antar(a, c)
	var jarak := Vector2(c.global_position.x - a.global_position.x, c.global_position.z - a.global_position.z).length()
	cek(rel > 1.0 and jarak >= Perahu.JARI_ANTAR * 2.0 - 0.01 and c.kecepatan.x > 1.0, "tabrakan antar perahu saling mendorong (rel %.1f, jarak %.2f)" % [rel, jarak])

func _akhiri() -> bool:
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true
