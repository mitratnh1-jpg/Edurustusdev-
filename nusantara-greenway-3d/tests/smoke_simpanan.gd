extends SceneTree

var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _tulis(jalur: String, teks: String) -> void:
	var f := FileAccess.open(jalur, FileAccess.WRITE)
	f.store_string(teks)
	f.close()

func _initialize() -> void:
	Petualangan.mulai_baru()
	cek(not Petualangan.muat().bisa_dilanjutkan(), "perjalanan baru mulai dari Bab 1")
	for teks: String in ["", "{", "null", "[]", "12", "{\"babak\":null,\"xp\":null,\"koin\":\"x\",\"artefak\":null,\"karakter\":null}", "{\"babak\":\"candi\",\"xp\":-5,\"artefak\":[null,3,\"a\",\"a\"],\"karakter\":\"zz\",\"xp_sumber\":{\"a\":null}}"]:
		_tulis(Petualangan.BERKAS, teks)
		var r := Petualangan.muat()
		cek(r != null and r.xp == 0 and Petualangan.NAMA_KARAKTER.has(r.karakter) and Petualangan.BABAK.has(r.babak), "simpanan rusak tetap aman: %s" % teks.left(24))
	Petualangan.mulai_baru()
	_tulis(Petualangan.BERKAS, "{\"babak\":\"laut\",\"xp\":321,\"koin\":2,\"artefak\":[\"keping_air\"],\"karakter\":\"kira\"}")
	var p := Petualangan.muat()
	cek(p.xp == 321 and p.babak == "laut" and p.artefak == ["keping_air"], "simpanan lama tetap terbaca")
	cek(p.tambah_xp(20, "uji") == 20 and p.tambah_xp(20, "uji") == 0 and p.tambah_xp(30, "uji") == 10, "main ulang tidak menggandakan Poin Pengalaman")
	cek(p.xp == 351, "jumlah Poin Pengalaman benar (%d)" % p.xp)
	p.catat_jawaban(true)
	p.catat_jawaban(false)
	var q := Petualangan.muat()
	cek(q.xp == 351 and q.pengetahuan() == Petualangan.PENGETAHUAN_TEPAT + Petualangan.PENGETAHUAN_DIBANTU, "Poin Pengalaman dan Poin Pengetahuan tersimpan terpisah")
	_tulis(Petualangan.BERKAS, "{rusak")
	var c := Petualangan.muat()
	cek(c.xp >= 321 and c.babak == "laut", "simpanan rusak dipulihkan dari cadangan (%d)" % c.xp)
	cek(Petualangan.bagian(25, 0) == 25 and Petualangan.bagian(25, 1) == 12 and Petualangan.bagian(25, 9) == 3 and Petualangan.bagian(2, 5) == 2, "poin setelah petunjuk tetap ada")
	Petualangan.mulai_baru()
	cek(Petualangan.muat().xp == 0 and not FileAccess.file_exists(Petualangan.BERKAS_CADANGAN), "Perjalanan Baru menghapus simpanan dan cadangan")
	print("SELESAI gagal=%d" % gagal)
	quit()
