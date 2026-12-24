extends SceneTree

const HP_CEPAT := [0.0167, 0.0167, 0.0167, 0.0167, 0.0333]
const HP_SEDANG := [0.024, 0.0168, 0.0167, 0.0167, 0.0333]
const HP_LAMBAT := [0.05, 0.044, 0.031, 0.0185, 0.0333]
const HP_SANGAT_LAMBAT := [0.36, 0.3, 0.2, 0.14, 0.09]
const HP_DIBATASI := [0.0333, 0.0333, 0.0333, 0.0333, 0.0333]

var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _hapus() -> void:
	for b in [KualitasAdaptif.BERKAS, KualitasAdaptif.BERKAS_PENGATURAN]:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(b))

func _baru() -> KualitasAdaptif:
	if KualitasAdaptif.aktif != null:
		KualitasAdaptif.aktif.free()
	KualitasAdaptif.mode = KualitasAdaptif.Mode.OTOMATIS
	KualitasAdaptif.beban = 1.0
	var k := KualitasAdaptif.pasang(root)
	k.set_process(false)
	return k

func _jalan(k: KualitasAdaptif, hp: Array, detik: float) -> float:
	var t := 0.0
	while t < detik:
		var dt: float = hp[KualitasAdaptif.tingkat]
		k.catat(dt)
		t += dt
		if not k.menguji and k.pernah_uji and k.jeda > KualitasAdaptif.JAGA_JEDA - 0.05:
			return t
	return t

func _initialize() -> void:
	cek(int(ProjectSettings.get_setting("rendering/limits/spatial_indexer/threaded_cull_minimum_instances", 1000)) >= 100000, "web tanpa thread tidak mengosongkan layar saat objek lebih dari 1.000")
	_hapus()
	var k := _baru()
	cek(KualitasAdaptif.tingkat == 0, "pertama kali main mulai dari gambar terbaik")
	k.catat(0.05)
	cek(k.contoh.is_empty(), "belum menilai sebelum dunia siap")

	KualitasAdaptif.uji(root)
	cek(k.menguji and is_equal_approx(KualitasAdaptif.beban, KualitasAdaptif.UJI_BEBAN), "uji awal memakai beban lebih berat dari balapan")
	var lama := _jalan(k, HP_CEPAT, 20.0)
	cek(KualitasAdaptif.tingkat == 0 and not k.menguji, "HP cepat tetap gambar terbaik (selesai %.1f dtk)" % lama)
	cek(is_equal_approx(KualitasAdaptif.beban, 1.0), "beban uji dilepas setelah selesai")
	KualitasAdaptif.uji(root)
	cek(not k.menguji, "uji awal hanya sekali tiap game dibuka")

	_hapus()
	k = _baru()
	KualitasAdaptif.uji(root)
	lama = _jalan(k, HP_SEDANG, 20.0)
	cek(KualitasAdaptif.tingkat == 1 and lama < 5.0, "HP sedang turun satu tingkat (%.1f dtk)" % lama)

	_hapus()
	k = _baru()
	KualitasAdaptif.uji(root)
	lama = _jalan(k, HP_LAMBAT, 20.0)
	cek(KualitasAdaptif.tingkat == 3 and lama < 6.0, "HP lambat langsung ke tingkat ringan sebelum balapan (%.1f dtk)" % lama)
	k = _baru()
	cek(KualitasAdaptif.tingkat == 2, "buka lagi: mulai setingkat lebih baik dari simpanan")

	_hapus()
	k = _baru()
	KualitasAdaptif.uji(root)
	lama = _jalan(k, HP_SANGAT_LAMBAT, 30.0)
	cek(KualitasAdaptif.tingkat == 4 and not k.menguji, "HP sangat lambat turun ke grafik Rendah (%.1f dtk)" % lama)

	_hapus()
	k = _baru()
	KualitasAdaptif.uji(root)
	_jalan(k, HP_DIBATASI, 20.0)
	cek(KualitasAdaptif.tingkat == KualitasAdaptif.TINGKAT_TERBATAS and k.batas > 0.0333, "browser membatasi 30 fps: gambar tidak dijatuhkan percuma")
	KualitasAdaptif.mulai_jaga(0.0)
	for i in 400:
		k.catat(0.0333)
	cek(KualitasAdaptif.tingkat == KualitasAdaptif.TINGKAT_TERBATAS, "30 fps yang tetap tidak dianggap lambat")
	for i in 200:
		k.catat(0.055)
	cek(KualitasAdaptif.tingkat >= 3, "lebih lambat dari batas browser tetap ditangani")

	_hapus()
	k = _baru()
	KualitasAdaptif.uji(root)
	_jalan(k, HP_CEPAT, 20.0)
	KualitasAdaptif.mulai_jaga(0.0)
	for i in 1200:
		k.catat(0.09 if i % 20 == 0 else 0.0167)
	cek(KualitasAdaptif.tingkat == 0, "sentakan sesekali tidak menurunkan gambar")
	k.catat(3.0)
	for i in 100:
		k.catat(0.0167)
	cek(KualitasAdaptif.tingkat == 0, "pindah aplikasi sebentar tidak menurunkan gambar")
	for i in 90:
		k.catat(0.024)
	cek(KualitasAdaptif.tingkat == 0, "lambat sesaat belum cukup")
	for i in 90:
		k.catat(0.024)
	cek(KualitasAdaptif.tingkat == 1, "lambat beruntun menurunkan satu tingkat")
	var cfg := ConfigFile.new()
	cek(cfg.load(KualitasAdaptif.BERKAS) == OK and int(cfg.get_value("otomatis", "tingkat", -1)) == 1, "tingkat terakhir disimpan")

	_hapus()
	k = _baru()
	KualitasAdaptif.uji(root)
	_jalan(k, HP_CEPAT, 20.0)
	KualitasAdaptif.mulai_jaga(0.0)
	for i in 400:
		k.catat(0.055 if i % 9 == 0 else 0.0167)
	cek(KualitasAdaptif.tingkat >= 1, "sendatan yang terus berulang menurunkan mutu walau rata-ratanya cepat")
	for i in 400:
		k._catat_kelancaran(0.05 if i == 5 else 0.0167)
	KualitasAdaptif.dunia_siap = true
	k.menguji = false
	for i in 400:
		k._catat_kelancaran(0.05 if i == 5 else 0.0167)
	cek(absf(k.kelancaran.x - 59.0) < 2.0 and absf(k.kelancaran.y - 50.0) < 1.0, "Pengaturan menampilkan angka kelancaran yang benar (%s)" % KualitasAdaptif.teks_kelancaran())
	KualitasAdaptif.dunia_siap = false

	_hapus()
	k = _baru()
	KualitasAdaptif.uji(root)
	k.catat(1.0)
	KualitasAdaptif.ke_balapan(root)
	cek(k.menguji and is_equal_approx(KualitasAdaptif.beban, 1.0), "mulai balapan saat uji: uji diteruskan selama intro tanpa beban tambahan")
	_jalan(k, HP_LAMBAT, 7.0)
	cek(KualitasAdaptif.tingkat == 3, "uji selama intro selesai sebelum lampu hijau")
	KualitasAdaptif.mulai_jaga()
	cek(not k.menguji and is_equal_approx(k.jeda, KualitasAdaptif.JAGA_AWAL), "setelah start hanya menjaga")

	KualitasAdaptif.paksa_sentuh = true
	KualitasAdaptif.tingkat = 0
	cek(KualitasAdaptif.beban_uji() >= 1.4, "di HP, grafik terbaik hanya dipakai kalau tenaganya masih longgar")
	KualitasAdaptif.tingkat = 3
	cek(KualitasAdaptif.beban_uji() < 1.3, "HP lemah tidak dijatuhkan ke Rendah karena uji terlalu berat")
	KualitasAdaptif.paksa_sentuh = false
	KualitasAdaptif.atur_mode(KualitasAdaptif.Mode.TINGGI, root)
	cek(KualitasAdaptif.tingkat_efektif() == 0, "mode Tinggi mengikuti pilihan pemain")
	KualitasAdaptif.atur_mode(KualitasAdaptif.Mode.HEMAT, root)
	cek(KualitasAdaptif.tingkat_efektif() == 3, "mode Hemat mengikuti pilihan pemain")
	KualitasAdaptif.atur_mode(KualitasAdaptif.Mode.RENDAH, root)
	cek(KualitasAdaptif.tingkat_efektif() == 4 and BahanAlam.ringan, "mode Rendah mengikuti pilihan pemain dan memakai bahan ringan")
	KualitasAdaptif.atur_mode(KualitasAdaptif.Mode.HEMAT, root)
	cek(not BahanAlam.ringan, "keluar dari mode Rendah mengembalikan bahan penuh")
	for t in 5:
		var hp := KualitasAdaptif.skala_gambar(t, Vector2i(2556, 1179), true)
		var tablet := KualitasAdaptif.skala_gambar(t, Vector2i(2732, 2048), true)
		cek(hp <= 1.0 and hp >= 0.35 and tablet <= hp, "skala tingkat %d: HP %.2f, tablet %.2f" % [t, hp, tablet])
	_hapus()
	k = _baru()
	cek(k.laju_layar() == KualitasAdaptif.Laju.MAIN, "laju penuh selama dunia dibangun")
	KualitasAdaptif.dunia_siap = true
	JedaWeb.dijeda = true
	cek(k.laju_layar() == KualitasAdaptif.Laju.DIAM, "di balik gerbang layar penuh, gambar hampir berhenti")
	KualitasAdaptif.uji(root)
	cek(k.laju_layar() == KualitasAdaptif.Laju.MAIN, "saat menguji HP, laju tidak dibatasi")
	k.menguji = false
	JedaWeb.dijeda = false
	paused = true
	cek(k.laju_layar() == KualitasAdaptif.Laju.TENANG, "saat membaca soal atau peta, laju diturunkan")
	paused = false
	cek(k.laju_layar() == KualitasAdaptif.Laju.PENUH, "HP cepat bermain dengan laju penuh")
	KualitasAdaptif.paksa_sentuh = true
	cek(k.laju_layar() == KualitasAdaptif.Laju.MAIN, "di HP, mode Otomatis dibatasi 60 gambar per detik supaya tidak cepat panas")
	KualitasAdaptif.mode = KualitasAdaptif.Mode.TINGGI
	cek(k.laju_layar() == KualitasAdaptif.Laju.PENUH, "di HP, laju penuh hanya bila pemain memilih Tinggi")
	KualitasAdaptif.mode = KualitasAdaptif.Mode.OTOMATIS
	KualitasAdaptif.paksa_sentuh = false
	KualitasAdaptif.tingkat = 1
	cek(k.laju_layar() == KualitasAdaptif.Laju.MAIN, "HP menengah bermain 60 gambar per detik")
	KualitasAdaptif.tingkat = 4
	cek(k.laju_layar() == KualitasAdaptif.Laju.RENDAH, "grafik Rendah memakai 30 gambar per detik yang tetap")
	KualitasAdaptif.tingkat = 0
	KualitasAdaptif.mode = KualitasAdaptif.Mode.HEMAT
	cek(k.laju_layar() == KualitasAdaptif.Laju.IRIT, "mode Hemat memakai laju irit")
	var fungsi := RegEx.create_from_string("(?:float|vec2|vec3) (\\w+)\\(")
	var hilang := fungsi.search_all(BahanAlam.DERAU).filter(func(m: RegExMatch) -> bool: return not BahanAlam.DERAU_RINGAN.contains(m.get_string(0)))
	cek(hilang.is_empty(), "grafik Rendah punya semua fungsi bahan yang dipakai grafik biasa")
	_hapus()
	KualitasAdaptif.mode = KualitasAdaptif.Mode.OTOMATIS
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
