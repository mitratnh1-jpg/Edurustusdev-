extends SceneTree

const K := LaporanPerforma.K

var gagal := 0

func _initialize() -> void:
	Petualangan.new().simpan()
	_uji.call_deferred()

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _halus() -> void:
	var n := Node3D.new()
	root.add_child(n)
	var h := GerakHalus.new()
	h.daftar(n)
	for i in 3:
		h.pulih()
		n.position.x += 1.0
		h.rekam()
	h.tampil(0.25)
	cek(is_equal_approx(n.position.x, 2.25), "benda digambar di antara dua langkah fisika (%.2f)" % n.position.x)
	h.pulih()
	cek(is_equal_approx(n.position.x, 3.0), "hitungan fisika tetap memakai letak asli")
	n.position.x += 50.0
	h.rekam()
	h.tampil(0.25)
	cek(is_equal_approx(n.position.x, 53.0), "pindah jauh tidak tampak meluncur")
	h.pulih()
	n.visible = false
	h.rekam()
	h.pulih()
	n.visible = true
	n.position.x += 1.0
	h.rekam()
	h.tampil(0.25)
	cek(is_equal_approx(n.position.x, 54.0), "benda yang baru muncul langsung di tempatnya")
	n.free()

func _kanvas() -> void:
	cek(Perangkat.susutkan(Rect2i(110, 0, 3090, 1440), 1.0) == Rect2i(110, 0, 3090, 1440), "kanvas penuh: area aman tidak berubah")
	var aman := Perangkat.susutkan(Rect2i(110, 0, 3090, 1440), 0.5)
	cek(Perangkat.hitung_tepi(aman, Vector2i(1600, 720)) == Vector4(55, 0, 55, 0), "kanvas diperkecil: ruang lubang kamera ikut diperkecil")

func _kartu(main: Node3D) -> void:
	var q: KuisBalap = main.kuis
	cek(q.panel_lain.soal_siap == q.soal_lain and not q.soal_lain.is_empty() and not q.panel_lain.visible and not paused, "kartu berikutnya tersusun sebelum kotak ditabrak")
	var berikut := q.soal_lain
	q._tanya()
	cek(not paused and not q.panel.visible and q.alih.sedang_melambat(), "permainan melambat dulu, kartu belum tampil")
	var terendah := 1.0
	while q.alih.sedang_melambat():
		terendah = minf(terendah, Engine.time_scale)
		await process_frame
	cek(terendah < 0.5 and Engine.time_scale == 1.0 and paused and q.panel.visible and q.panel.aktif and q.panel.label_tanya.text == str(berikut["tanya"]), "kartu tampil sesudah permainan melambat (paling pelan %.2f)" % terendah)
	var k := KualitasAdaptif.aktif
	await process_frame
	cek(k.laju_layar() != KualitasAdaptif.Laju.TENANG, "selama bilah waktu berjalan, laju gambar tidak diturunkan")
	var t := Time.get_ticks_msec()
	while q.soal_lain.is_empty() and Time.get_ticks_msec() - t < 5000:
		await process_frame
	cek(not q.soal_lain.is_empty() and not q.panel_lain.visible and q.panel.visible and q.panel.aktif, "kartu sesudahnya disusun saat kartu ini terbuka")
	q.panel._pilih(int(q.panel.soal["benar"]))
	q.panel._lanjut()
	cek(not paused and Engine.time_scale < 0.5, "permainan mulai lagi dengan pelan")
	while q.alih.arah != AlihWaktu.Arah.DIAM:
		await process_frame
	cek(Engine.time_scale == 1.0 and q.nomor == 1 and q.benar == 1, "laju permainan pulih penuh")
	q._tanya()
	q.alih.batal()
	cek(Engine.time_scale == 1.0 and not q.panel.visible, "keluar saat melambat memulihkan waktu")

func _uji() -> void:
	_halus()
	_kanvas()
	PerekamPerforma.atur(true, root)
	var r := PerekamPerforma.aktif
	for i in LaporanPerforma.NAMA_KOLOM.size():
		var k := PackedFloat32Array()
		k.resize(PerekamPerforma.KAPASITAS)
		r.data.append(k)
	r.isi = 13000
	for i in r.isi:
		r.data[K.WAKTU][i] = i / 60.0
		r.data[K.MS][i] = 50.0 if i == 12000 else 1000.0 / 60.0
		r.data[K.PUTARAN][i] = i / 3000 if i < 11000 else LaporanPerforma.AWAL_BAB + 4
		r.data[K.SEGMEN][i] = i % 48 if i < 11000 else 52
	var t := Time.get_ticks_usec()
	r.buka()
	var lama := float(Time.get_ticks_usec() - t) / 1000.0
	cek(lama < 40.0 and paused and r.layar_laporan.visible, "membuka laporan tidak membekukan gambar (%.1f ms untuk %d gambar)" % [lama, r.isi])
	while r.tugas >= 0 and Time.get_ticks_usec() - t < 60000000:
		await process_frame
	cek(r.teks_laporan.contains("pulau 1 lambat") and r.teks_laporan.contains("sesudah finis"), "laporan memisahkan tiap putaran, sesudah finis, dan tiap bab")
	cek(r.isi_laporan.text == r.teks_laporan and FileAccess.file_exists(PerekamPerforma.BERKAS_CSV), "laporan dan CSV selesai di latar")
	r.tutup()
	cek(not paused, "permainan berlanjut sesudah laporan ditutup")
	PerekamPerforma.atur(false, root)
	var main: Node3D = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	await process_frame
	var k := KualitasAdaptif.aktif
	paused = true
	k.jeda_lalu = false
	k.laju_penuh_sampai = 0
	cek(k._tahan_laju(KualitasAdaptif.Laju.TENANG, 1000) == KualitasAdaptif.Laju.MAIN, "kartu soal membuka dengan laju penuh")
	cek(k._tahan_laju(KualitasAdaptif.Laju.TENANG, 1000 + KualitasAdaptif.TAHAN_LAJU) == KualitasAdaptif.Laju.TENANG, "saat membaca, laju turun supaya tidak panas")
	paused = false
	main.intro_aktif = false
	main.menu.kuis_aktif = true
	main.mulai_balapan("rutu")
	cek(main.keadaan_babak().is_empty(), "perekam tahu permainan masih di balapan")
	await _kartu(main)
	main.mulai_petualangan("candi")
	while main.karakter == null:
		await process_frame
	cek(main.keadaan_babak()[0] == "candi" and main.keadaan_babak()[2], "bab candi disiapkan di balik layar hitam")
	var belum := PackedStringArray()
	for n: Node in [main.rintangan, main.jelajah, main.balap_sungai, main.pelayaran, main.jelajah_pulau, main.rintangan_pulau]:
		if n.get("panel") == null or n.get("panel").visible:
			belum.append(n.get_script().resource_path.get_file())
	cek(belum.is_empty(), "panel soal semua bab sudah siap sebelum layar terang %s" % ", ".join(belum))
	DirAccess.remove_absolute(Petualangan.BERKAS)
	DirAccess.remove_absolute(PerekamPerforma.BERKAS_CSV)
	DirAccess.remove_absolute(PerekamPerforma.BERKAS_TEKS)
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
