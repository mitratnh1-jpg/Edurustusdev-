extends SceneTree

const URUT := ["balap", "candi", "sungai", "laut", "pulau", "gua", "perut", "jantung"]
var main: Node3D
var gagal := 0
var kirim: Array = []

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _hapus() -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN] + Petualangan.BERKAS_MISI:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	BantuanBelajar.hapus()

func _bingkai(n: int) -> void:
	for i in n:
		await physics_frame

func _buka(misi: Array, kunci: String) -> void:
	MisiGuru.siapkan(JSON.stringify({"m": misi, "k": kunci}))
	if main == null:
		main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
		root.add_child(main)
	else:
		if main.menu != null:
			main.menu.free()
		main._bersihkan_balapan()
		main._tampil_menu()
	await _bingkai(6)

func _tugas(sudah: Array) -> void:
	var soal: Array = []
	for n in 3:
		soal.append({"id": "s%d" % n, "tanya": "Soal %d" % n, "pilihan": ["a", "b"], "sudah": sudah.has(n)})
	TugasGuru.siapkan(JSON.stringify({"judul": "Tugas", "soal": soal, "mati": false, "hasil": null}))

func _aktif(bab: String) -> bool:
	match bab:
		"balap":
			return not main.mode_jalan and main.race != null
		"candi":
			return main.mode_jalan and not main.jalur.sudah_sampai and main.petualangan.berjalan.get("bab") == "candi"
		"sungai":
			return main.babak_sungai.tahap != "mati"
		"laut":
			return main.pelayaran.tahap != "mati"
		"pulau":
			return main.jelajah_pulau.aktif and main.bab_bawah == null
	return main.bab_bawah != null and main.bab_bawah.kunci() == bab

func _tamatkan(bab: String) -> void:
	match bab:
		"balap":
			main.catatan_balap = Petualangan.catatan_kosong("balap", 1, true)
			main.race.urutan_selesai.append(main.race.pemain())
			main._catat_balapan()
			main.hud._tampil_hasil()
		"candi":
			main._saat_candi_selesai()
		"sungai":
			main._saat_balap_sungai_selesai(1)
		"laut":
			main._saat_laut_tamat("Kapal selesai%s\n\nBerikutnya: Pulau")
		"pulau":
			main._saat_pulau_selesai()
		_:
			main._saat_bab_bawah_selesai()

func _initialize() -> void:
	_jalan.call_deferred()

func _jalan() -> void:
	_hapus()
	MisiGuru.siapkan("bukan json")
	cek(not MisiGuru.aktif(), "catatan misi rusak diabaikan")
	MisiGuru.siapkan(JSON.stringify({"m": ["laut", "x", "balap", 5]}))
	cek(MisiGuru.daftar == ["balap", "laut"], "misi asing dibuang dan urutan mengikuti cerita")
	MisiGuru.siapkan("")
	var cerita := Petualangan.muat()
	cerita.babak = "pulau"
	cerita.artefak.append("kompas_kuno")
	cerita.tambah_xp(100, "soal.lama")
	cerita.tepat = 7
	cerita.simpan()
	var awal := FileAccess.get_file_as_string(Petualangan.BERKAS)
	for bab: String in URUT:
		TugasGuru.siapkan("")
		await _buka([bab], "uji-" + bab)
		cek(main.menu.tombol_lanjut == null, "%s: menu tidak menawarkan lanjutan cerita" % bab)
		main.mulai_misi("rutu")
		await _bingkai(75)
		cek(_aktif(bab), "%s: misi langsung terbuka" % bab)
		_tamatkan(bab)
		await _bingkai(260 if bab in ["candi", "sungai"] else 3)
		var p := Petualangan.muat()
		cek(p.misi_tamat == [bab], "%s: misi tercatat selesai" % bab)
		if bab == "balap":
			cek(main.hud.tombol_petualangan.text.begins_with("Selesai") and main.hud.teks_hasil.text.contains("Semua misi selesai"), "balap: tombol akhir menutup misi")
			main.hud.petualangan.emit()
		else:
			var teks: String = main.layar.teks_akhir.text
			cek(main.layar.panel_akhir.visible and teks.contains("Semua misi selesai") and not teks.contains("Berikutnya") and not main.layar.tombol_kedua.visible, "%s: akhir misi tidak mengajak ke bab lain" % bab)
			main.layar.lanjut_ditekan.emit()
		await _bingkai(30)
		cek(main.layar_misi != null and main.layar_misi.tombol_selesai != null, "%s: layar penutup tampil" % bab)
		if main.layar_misi != null and main.layar_misi.tombol_selesai != null:
			main.layar_misi.tombol_selesai.pressed.emit()
			await _bingkai(5)
			cek(main.menu != null and main.layar_misi == null and main.menu.tombol_lanjut != null and main.menu.tombol_lanjut.text.contains("latihan"), "%s: kembali ke menu, bisa latihan lagi" % bab)
	cek(FileAccess.get_file_as_string(Petualangan.BERKAS) == awal, "simpanan cerita murid tidak berubah")
	await _beberapa()
	await _penutup()
	_hapus()
	MisiGuru.siapkan("")
	print("SELESAI gagal=%d" % gagal)
	quit(gagal)

func _beberapa() -> void:
	TugasGuru.siapkan("")
	await _buka(["balap", "gua"], "uji-dua")
	main.mulai_misi("rutu")
	await _bingkai(20)
	_tamatkan("balap")
	cek(main.hud.teks_lanjut == "Misi berikutnya", "dua misi: tombol menawarkan misi berikutnya")
	main.hud.petualangan.emit()
	await _bingkai(80)
	cek(_aktif("gua"), "dua misi: dari balap langsung ke gua")
	Petualangan.muat().tambah_xp(100, "soal.baru")
	cek(Petualangan.muat_cerita().xp == 200 and Petualangan.muat_cerita().babak == "pulau" and Petualangan.muat_cerita().tepat == 7, "XP misi ikut ke profil murid tanpa mengubah cerita")
	await _buka(["balap", "gua"], "uji-dua")
	cek(main.menu.tombol_lanjut != null and main.menu.tombol_lanjut.text.contains("Gua"), "keluar di tengah: menu melanjutkan misi gua")
	await _buka(["balap", "gua"], "tautan-lain")
	cek(main.menu.tombol_lanjut == null, "tautan lain mulai dari awal")

func _penutup() -> void:
	TugasGuru.pengirim_uji = func(id: String, i: int, ulang: bool) -> void: kirim.append([id, i, ulang])
	await _buka(["pulau"], "uji-soal")
	_tugas([0])
	main.mulai_misi("rutu")
	await _bingkai(75)
	_tamatkan("pulau")
	cek(main.layar.teks_akhir.text.contains("Tinggal 2 soal penutup"), "sisa soal guru disebut di akhir misi")
	main.layar.lanjut_ditekan.emit()
	await process_frame
	await process_frame
	var l: LayarMisi = main.layar_misi
	for id in ["s1", "s2"]:
		cek(l.panel.visible and l.panel.soal["id"] == id, "soal penutup %s ditanyakan" % id)
		l.panel._pilih(0)
		TugasGuru.hasil_uji = {"id": id, "benar": 0, "tepat": true, "penjelasan": "Ya."}
		l.panel._process(0.1)
		l.panel._lanjut()
		await process_frame
		await process_frame
	cek(kirim.size() == 2 and TugasGuru.belum().is_empty() and l.tombol_selesai != null and not paused, "semua soal guru sempat dijawab, layar penutup tampil")
	TugasGuru.siapkan("")
	TugasGuru.pengirim_uji = Callable()
