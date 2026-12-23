extends SceneTree

const BABAK := ["balap", "jalan", "candi", "sungai", "kapal", "pulau", "gua", "perut", "jantung"]
const MIN_SOAL := 15

var frame := 0
var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _bersih() -> void:
	for b: String in [BankSoal.BERKAS_TERPAKAI, BankSoal.BERKAS_UJI]:
		if FileAccess.file_exists(b):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(b))
	BankSoal.terpakai = {}
	BankSoal.terpakai_termuat = false
	BantuanBelajar.hapus()

func _langkah() -> void:
	_bersih()
	TugasGuru.siapkan("")
	var isi := BankSoal.nusantara()
	cek(isi.keys().size() == BABAK.size() and isi.has_all(BABAK), "sembilan babak punya kelompok soal sendiri")
	var tanya := {}
	var judul := {}
	var salah_bentuk: Array[String] = []
	var bocor: Array[String] = []
	var kunci_letak := [0, 0, 0, 0]
	var jumlah := 0
	for b: String in BABAK:
		var data := BankSoal.muat(b)
		judul[data["judul"]] = true
		cek((data["soal"] as Array).size() >= MIN_SOAL and not data["dari_guru"], "%s: %d soal \"%s\"" % [b, (data["soal"] as Array).size(), data["judul"]])
		for s: Dictionary in data["soal"]:
			jumlah += 1
			tanya[s["tanya"]] = true
			var opsi: Array = s["pilihan"]
			var unik := {}
			for o: String in opsi:
				unik[o] = true
			if not (opsi.size() == 2 or opsi.size() == 4) or unik.size() != opsi.size() or int(s["benar"]) < 0 or int(s["benar"]) >= opsi.size() or str(s["penjelasan"]).length() < 20 or str(s["konsep"]).length() < 15 or str(s["tanya"]).length() > 130:
				salah_bentuk.append(s["tanya"])
			else:
				kunci_letak[int(s["benar"])] += 1
				if BantuanBelajar.samarkan(s["konsep"], [opsi[int(s["benar"])]]) != s["konsep"]:
					bocor.append(s["tanya"])
	cek(salah_bentuk.is_empty(), "semua soal punya pilihan, kunci, penjelasan, dan petunjuk %s" % [salah_bentuk])
	cek(bocor.is_empty(), "petunjuk tidak menyebut jawabannya %s" % [bocor])
	cek(tanya.size() == jumlah and jumlah == BankSoal.jumlah_bawaan() and judul.size() == BABAK.size(), "tidak ada soal atau judul yang sama antar babak (%d soal)" % jumlah)
	cek(kunci_letak.min() > jumlah / 8, "letak jawaban benar tersebar di A sampai D %s" % [kunci_letak])

	var candi := BankSoal.muat("candi")
	var n: int = (candi["soal"] as Array).size()
	var keluar := {}
	for i in n:
		if i == n / 2:
			BankSoal.terpakai = {}
			BankSoal.terpakai_termuat = false
		keluar[BankSoal.ambil([], BankSoal.muat("candi"))["tanya"]] = true
	cek(keluar.size() == n, "soal tidak berulang sampai habis, juga setelah game dibuka lagi (%d dari %d)" % [keluar.size(), n])
	var akhir := ""
	var beruntun := false
	for i in n * 3:
		var t: String = BankSoal.ambil([], candi)["tanya"]
		beruntun = beruntun or t == akhir
		akhir = t
	cek(not beruntun, "setelah habis soal diputar lagi tanpa soal kembar beruntun")
	var antre: Array = [{"tanya": "titipan"}]
	cek(BankSoal.ambil(antre, candi)["tanya"] == "titipan" and antre.is_empty(), "antrean yang sudah diisi dipakai dulu")

	BankSoal.muat("gua")
	cek(BankSoal.muat()["judul"] == isi["gua"]["judul"], "babak terakhir diingat")
	var soal: Dictionary = BankSoal.ambil([], BankSoal.muat("sungai"))
	BantuanBelajar.simpan(soal, "penjelasan", 1, [0])
	BankSoal.muat("balap")
	var lanjut := BantuanBelajar.baca()
	cek(not lanjut.is_empty() and lanjut["soal"]["tanya"] == soal["tanya"], "bantuan belajar yang tertunda ditemukan walau babaknya berbeda")
	BantuanBelajar.hapus()
	cek(BantuanBelajar.penjelasan(soal, 1) == soal["konsep"], "petunjuk khusus tampil di langkah penjelasan")

	var f := FileAccess.open(BankSoal.BERKAS_TERPAKAI, FileAccess.WRITE)
	f.store_string("{rusak")
	f.close()
	BankSoal.terpakai = {}
	BankSoal.terpakai_termuat = false
	cek(not BankSoal.ambil([], candi).is_empty(), "catatan soal yang rusak tidak menghentikan kuis")

	f = FileAccess.open(BankSoal.BERKAS_UJI, FileAccess.WRITE)
	f.store_string(JSON.stringify({"judul": "Guru", "soal": [{"tanya": "1 + 1 = ?", "pilihan": ["2", "3"], "benar": 0}]}))
	f.close()
	var sama := true
	for b: String in BABAK:
		var data := BankSoal.muat(b)
		sama = sama and data["dari_guru"] and BankSoal.ambil([], data)["tanya"] == "1 + 1 = ?"
	cek(sama and BankSoal.semua_soal().size() == 1, "soal guru tetap dipakai di semua babak")
	TugasGuru.siapkan(JSON.stringify({"judul": "T", "soal": [{"id": "z", "tanya": "Z", "pilihan": ["1", "2"]}]}))
	BankSoal.sesi = "perut"
	var cad := TugasGuru.terbuka()
	cek((isi["perut"]["soal"] as Array).any(func(s: Dictionary) -> bool: return s["tanya"] == cad["tanya"]), "cadangan tugas guru memakai soal babak itu")
	TugasGuru.siapkan("")
	_bersih()

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 5:
		_langkah()
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
	return false
