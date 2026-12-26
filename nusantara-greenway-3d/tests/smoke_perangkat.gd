extends SceneTree

var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _initialize() -> void:
	_uji.call_deferred()

func _uji() -> void:
	var main := KualitasAdaptif.Laju.MAIN
	cek(Perangkat.laju_gambar(main, 60.0) == 60, "layar 60 Hz bermain di 60 gambar per detik")
	cek(Perangkat.laju_gambar(main, 120.0) == 60, "layar 120 Hz dibatasi 60 gambar per detik supaya tidak panas")
	cek(Perangkat.laju_gambar(KualitasAdaptif.Laju.IRIT, 90.0) == 45, "mode hemat di layar 90 Hz memakai 45 gambar per detik")
	cek(Perangkat.laju_gambar(KualitasAdaptif.Laju.TENANG, 120.0) == 30, "saat kuis atau jeda turun ke 30 gambar per detik")
	cek(Perangkat.laju_gambar(KualitasAdaptif.Laju.PENUH, 90.0) == 90, "HP kuat di layar 90 Hz memakai 90 gambar per detik")
	cek(Perangkat.laju_gambar(KualitasAdaptif.Laju.RENDAH, 60.0) == 30, "grafik Rendah memakai 30 gambar per detik")
	cek(Perangkat.laju_gambar(main, 90.0) == 90, "layar 90 Hz bermain di 90 karena 60 tidak terbagi rata")
	cek(Perangkat.laju_gambar(main, 144.0, 1) == 48 and Perangkat.laju_gambar(main, 90.0, 1) == 45, "layar cepat yang tidak kuat turun ke irama rata 48 atau 45")
	cek(Perangkat.laju_gambar(main, 60.0, 1) == 60 and Perangkat.laju_gambar(main, 120.0, 1) == 60, "layar 60 dan 120 Hz tidak diperlambat")
	cek(Perangkat.laju_gambar(main, 144.0) == 72, "layar 144 Hz bermain di 72 karena 60 tidak terbagi rata")
	cek(Perangkat.laju_gambar(KualitasAdaptif.Laju.IRIT, 144.0) == 48, "mode hemat di layar 144 Hz memakai 48 gambar per detik")
	cek(Perangkat.batas_gambar(60, 60.3) == 66 and Perangkat.batas_gambar(60, 59.94) == 66, "di layar 60 Hz irama diatur layar, bukan pembatas laju")
	cek(Perangkat.batas_gambar(60, 120.0) == 60 and Perangkat.batas_gambar(30, 60.0) == 30, "pembatas laju tetap dipakai bila game lebih lambat dari layar")
	for hz: float in [60.0, 75.0, 90.0, 120.0, 144.0, 165.0]:
		for kelas in Perangkat.JARAK_GAMBAR.size():
			var laju := Perangkat.laju_gambar(kelas, hz)
			var bagi := roundi(hz / laju)
			cek(absf(hz / bagi - laju) <= 0.51 and laju <= 90, "layar %d Hz kelas %d: %d gambar per detik tampil dengan jarak sama rata" % [hz, kelas, laju])
	cek(Perangkat.laju_gambar(main, -1.0) == 60, "laju segar tidak diketahui dianggap 60 Hz")
	cek(Perangkat.hitung_tepi(Rect2i(110, 0, 3090, 1440), Vector2i(3200, 1440)) == Vector4(110, 0, 110, 0), "lubang kamera kiri memberi ruang di dua sisi")
	cek(Perangkat.hitung_tepi(Rect2i(0, 0, 3090, 1440), Vector2i(3200, 1440)) == Vector4(110, 0, 110, 0), "HP diputar balik memakai ruang yang sama")
	cek(Perangkat.hitung_tepi(Rect2i(), Vector2i(3200, 1440)) == Vector4.ZERO, "area aman kosong tidak menggeser tombol")
	Tema.pasang()
	Perangkat.tepi_uji = Vector4(64, 0, 64, 0)
	Tema.sesuaikan_layar(root)
	cek(Tema.aman().x > 0.0 and is_equal_approx(Tema.aman().x, Tema.aman().z), "tema memakai area aman perangkat")
	Perangkat.tepi_uji = Vector4.ZERO
	Tema.sesuaikan_layar(root)
	cek(Perangkat.pasang(root) == null, "di komputer tidak dipasang")
	var p := Perangkat.pasang(root, true)
	await process_frame
	cek(not p.tekan_kembali(10000) and p.pesan.visible, "tombol kembali pertama hanya memberi pesan")
	await process_frame
	cek(p.pesan.position.x >= 0.0 and p.pesan.get_rect().end.x <= root.get_visible_rect().size.x, "pesan muat di layar")
	cek(p.tekan_kembali(11000), "tombol kembali kedua menutup game")
	cek(not p.tekan_kembali(20000), "terlambat menekan dihitung dari awal lagi")
	cek(not bool(ProjectSettings.get_setting("application/config/quit_on_go_back", true)), "tombol kembali tidak langsung menutup game")
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
