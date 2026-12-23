extends SceneTree

const Alat := preload("res://tests/alat_soal.gd")
const LENGKAP := {"tanya": "Gas yang diserap tumbuhan saat fotosintesis?", "pilihan": ["Oksigen", "Karbon dioksida", "Nitrogen", "Hidrogen"], "benar": 1, "penjelasan": "Tumbuhan menyerap karbon dioksida lewat stomata.", "konsep": "Daun mengambil gas dari udara lewat stomata.", "prasyarat": {"tanya": "Di bagian mana tumbuhan membuat makanan?", "pilihan": ["Akar", "Daun"], "benar": 1}, "penguatan": {"tanya": "Lewat apa gas masuk ke daun?", "pilihan": ["Stomata", "Duri", "Bunga"], "benar": 0}}
const LAMA := {"tanya": "Energi yang terbarukan?", "pilihan": ["Batu bara", "Tenaga surya"], "benar": 1, "penjelasan": "Tenaga surya tidak habis dipakai."}

var gagal := 0
var frame := 0
var panel: PanelKuis
var hasil: Array = []

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _kuis(soal: Array, aturan: Variant = null) -> void:
	var f := FileAccess.open(BankSoal.BERKAS_UJI, FileAccess.WRITE)
	var isi := {"judul": "Uji", "soal": soal}
	if aturan != null:
		isi["aturan"] = aturan
	f.store_string(JSON.stringify(isi))
	f.close()

func _bersih() -> void:
	BantuanBelajar.hapus()
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN, Petualangan.BERKAS_TULIS]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))

func _initialize() -> void:
	_bersih()
	Tema.pasang()
	_kuis([LENGKAP, LAMA])
	panel = PanelKuis.new()
	root.add_child(panel)
	panel.dijawab.connect(func(b: bool) -> void: hasil.append(b))

func _bocor(teks: String) -> bool:
	return teks.to_lower().contains("karbon dioksida")

func _alur() -> void:
	var soal: Dictionary = BankSoal.muat()["soal"][0]
	cek(soal.has("prasyarat") and soal.has("penguatan") and soal["konsep"] != "", "soal guru membawa prasyarat, konsep, dan penguatan")
	panel.tampil(soal, "Uji")
	cek(panel.urutan == [0, 1, 2, 3] and panel.tahap == "utama", "soal utama tampil lebih dulu")
	panel._pilih(0)
	cek(panel.aktif and panel.salah_kali == 1 and panel.tahap_berikut == "prasyarat" and panel.tombol_lanjut.text == "Periksa konsep dasar", "salah: satu tombol menuju Periksa konsep dasar")
	cek(not _bocor(panel.label_balikan.text) and panel.tombol[1].theme_type_variation == "TombolJawab", "jawaban benar tidak ditandai setelah salah")
	panel._pilih(1)
	cek(panel.aktif, "soal utama terkunci sampai bantuan selesai")
	panel._lanjut()
	cek(panel.tahap == "prasyarat" and panel.label_tanya.text == LENGKAP["prasyarat"]["tanya"] and panel.label_judul.text.begins_with("Langkah 1 dari 3"), "langkah 1: soal prasyarat")
	panel._pilih(0)
	cek(panel.tahap == "prasyarat" and panel.tahap_berikut == "" and panel.label_balikan.text.contains("tumbuhan, membuat, makanan") and panel.salah_kali == 1, "salah di prasyarat memberi petunjuk dan tetap di langkah itu")
	panel._pilih(1)
	panel._lanjut()
	cek(panel.tahap == "penjelasan" and panel.label_tanya.text == LENGKAP["konsep"] and not panel.kisi.visible and panel.tombol_lanjut.visible, "langkah 2: penjelasan konsep")
	panel._lanjut()
	cek(panel.tahap == "penguatan" and panel.kisi.visible, "langkah 3: soal penguatan")
	panel._pilih(1)
	cek(panel.tahap == "penguatan" and panel.label_balikan.text.contains(LENGKAP["konsep"]), "salah di penguatan menampilkan penjelasan lagi")
	panel._pilih(0)
	panel._lanjut()
	cek(panel.tahap == "utama" and panel.urutan != [0, 1, 2, 3] and not panel.bilah_waktu.visible, "kembali ke soal utama dengan pilihan diacak, tanpa batas waktu")
	panel._tekan(panel.urutan.find(1))
	cek(not panel.aktif and panel.label_balikan.text.contains("Pemahaman diperkuat") and panel.label_balikan.text.contains("+75"), "benar setelah satu putaran: Pemahaman diperkuat, +75")
	var p := Petualangan.muat()
	cek(p.catat_panel(panel) == 75 and p.catat_panel(panel) == 0 and p.xp == 75, "75 diberikan sekali saja")
	panel._lanjut()
	cek(hasil == [false] and not paused and BantuanBelajar.baca().is_empty(), "permainan lanjut dan catatan bantuan dihapus")
	panel.tampil(soal, "Uji")
	panel._pilih(1)
	cek(p.catat_panel(panel) == 0 and p.xp == 75, "mengulang soal yang sudah benar tidak menambah poin")
	panel._lanjut()

func _lama() -> void:
	var soal: Dictionary = BankSoal.muat()["soal"][1]
	panel.tampil(soal, "Uji")
	for n in 2:
		panel._pilih(0)
		panel._lanjut()
		cek(panel.tahap == "prasyarat" and (panel._isi_langkah()["pilihan"] as Array).size() == 3, "soal lama tanpa prasyarat memakai pertanyaan cara berpikir")
		panel._pilih(0)
		panel._lanjut()
		cek(panel.label_tanya.text.contains(BantuanBelajar.SAMARAN) and not panel.label_tanya.text.to_lower().contains("tenaga surya"), "penjelasan soal lama menyamarkan jawaban")
		panel._lanjut()
		cek(panel.tahap == "utama", "tanpa penguatan langsung kembali ke soal utama")
	panel._pilih(1)
	cek(panel.label_balikan.text.contains("+50") and Petualangan.muat().catat_panel(panel) == 50, "dua putaran atau lebih: 50")
	panel._lanjut()
	panel.tampil(soal, "Uji")
	panel._process(PanelKuis.WAKTU_MAKS + 1.0)
	cek(panel.aktif and panel.salah_kali == 0 and not panel.bilah_waktu.visible, "waktu habis tidak dihitung salah")
	panel._pilih(1)
	panel._lanjut()
	cek(hasil.back() == true, "benar setelah waktu habis tetap benar langsung")

func _pulih() -> void:
	var soal: Dictionary = BankSoal.muat()["soal"][0]
	panel.tampil(soal, "Uji")
	panel._pilih(2)
	panel._lanjut()
	panel._pilih(1)
	panel.queue_free()
	paused = false
	panel = PanelKuis.new()
	root.add_child(panel)
	panel.tampil(BankSoal.muat()["soal"][1], "Uji")
	cek(panel.soal["tanya"] == LENGKAP["tanya"] and panel.tahap == "penjelasan" and panel.salah_kali == 1, "game tertutup di tengah bantuan: kembali ke langkah dan soal yang sama")
	Alat.tuntaskan_bantuan(panel)
	panel._pilih(1)
	panel._lanjut()
	panel.tampil(soal, "Uji")
	panel._pilih(2)
	panel._lanjut()
	paused = false
	_kuis([LAMA])
	panel.tampil(BankSoal.muat()["soal"][0], "Uji")
	cek(panel.soal["tanya"] == LAMA["tanya"] and panel.tahap == "utama" and panel.salah_kali == 0, "catatan soal yang sudah diganti guru diabaikan")
	panel._pilih(1)
	panel._lanjut()

func _angka() -> void:
	_bersih()
	var p := Petualangan.muat()
	cek(p.tambah_xp(Petualangan.XP_MISI, "candi.gerbang") == 150 and p.tambah_xp(Petualangan.XP_MISI, "candi.gerbang") == 0, "misi utama 150, sekali")
	cek(p.tambah_xp(0, "gua.misi1") == 0 and p.xp_sumber.has("gua.misi1"), "misi kecil tercatat tanpa poin")
	p.catat_soal(LAMA, 0)
	Petualangan.mulai_baru()
	var q := Petualangan.muat()
	cek(q.xp == 250 and q.babak == "balap" and q.xp_sumber.is_empty(), "Perjalanan Baru: bab diulang, poin tetap (%d)" % q.xp)
	cek(q.tambah_xp(150, "candi.gerbang") == 0 and q.catat_soal(LAMA, 0) == 0 and q.xp == 250 and q.xp_sumber.has("candi.gerbang"), "perjalanan kedua tidak menggandakan poin, misinya tetap tercatat")
	cek(Petualangan.muat().xp == 250, "poin sama setelah dimuat ulang")
	var batas := [0, 300, 800, 1500, 2500, 4000, 6000, 9000]
	cek(range(8).all(func(i: int) -> bool: return Petualangan.tingkat(batas[i]) == i + 1 and (i == 0 or Petualangan.tingkat(batas[i] - 1) == i)) and Petualangan.nama_tingkat(8) == "Legenda Pengetahuan", "delapan tingkat sesuai aturan")
	cek(BantuanBelajar.samarkan("Air mengalir. AIR itu cair.", ["air"]) == "konsep terkait mengalir. konsep terkait itu cair.", "penyamaran hanya kata utuh")

func _aturan() -> void:
	_bersih()
	_kuis([LENGKAP, LAMA], {"petunjuk": "intensif", "waktuSoal": 90, "waktuTambahan": true, "remedial": "singkat", "acakUlang": false, "teksBesar": true, "kurangiGerak": true, "pembahasan": "misi"})
	var bank: Array = BankSoal.muat()["soal"]
	panel.tampil(bank[0], "Uji")
	cek(panel.bilah_waktu.visible and is_equal_approx(panel.sisa, 135.0), "batas waktu guru 90 detik ditambah 50%%: %.0f" % panel.sisa)
	cek(panel.label_antar.visible and panel.label_antar.text.contains("kata kunci"), "petunjuk intensif langsung tampil")
	cek(panel.tombol[0].get_theme_font_size("font_size") == 30, "teks pilihan membesar")
	cek(KameraPerahu.tenang(), "guru bisa mengurangi guncangan")
	panel._pilih(2)
	panel._lanjut()
	cek(panel.tahap == "penjelasan" and not _bocor(panel.label_tanya.text), "bantuan singkat: penjelasan tanpa kunci jawaban")
	panel._lanjut()
	cek(panel.tahap == "utama" and panel.urutan == [0, 1, 2, 3], "langsung mencoba lagi, urutan pilihan tidak diacak")
	panel._pilih(1)
	cek(not panel.label_balikan.text.contains("stomata"), "pembahasan ditahan sampai semua soal selesai")
	panel._lanjut()
	panel.tampil(bank[1], "Uji")
	panel._pilih(1)
	cek(panel.label_balikan.text.contains("stomata") and panel.label_balikan.text.contains("tidak habis"), "pembahasan semua soal tampil di soal terakhir")
	panel._lanjut()
	_kuis([LENGKAP], {"petunjuk": "mati", "pembahasan": "remedial"})
	bank = BankSoal.muat()["soal"]
	panel.tampil(bank[0], "Uji")
	cek(not panel.bilah_waktu.visible and not panel.label_antar.visible, "batas waktu mati dan petunjuk mati")
	panel._pilih(1)
	cek(not panel.label_balikan.text.contains("stomata"), "pembahasan hanya setelah bantuan belajar")
	panel._lanjut()
	_kuis([LENGKAP], {"petunjuk": 5, "waktuSoal": "x", "acakUlang": "tidak", "remedial": "lainnya"})
	BankSoal.muat()
	cek(AturanGuru.pilih("petunjuk") == "standar" and AturanGuru.ya("acakUlang") and AturanGuru.pilih("remedial") == "wajib", "aturan rusak kembali ke bawaan")
	_kuis([LENGKAP, LAMA])
	BankSoal.muat()
	cek(not KameraPerahu.tenang() and not AturanGuru.ada, "tanpa aturan memakai bawaan")

func _process(_dt: float) -> bool:
	frame += 1
	if frame < 5:
		return false
	_alur()
	_lama()
	_pulih()
	_aturan()
	_angka()
	_bersih()
	DirAccess.remove_absolute(ProjectSettings.globalize_path(BankSoal.BERKAS_UJI))
	print("SELESAI gagal=%d" % gagal)
	return true
