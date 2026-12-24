extends SceneTree

const NAIK := ["laju_lawan", "tenaga_lawan", "laju_bahaya", "kejar", "titik_ulang", "rusak", "hembus", "arus"]
const TURUN := ["awas", "tahan", "longgar", "perbaikan", "gerbang_laut", "celah_karang", "rute"]

var main: Node3D
var f := 0
var gagal := 0
var tunda := 0
var bab: BabGua

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _tulis(d: Dictionary) -> void:
	DirAccess.remove_absolute(Petualangan.BERKAS_CADANGAN)
	var b := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	b.store_string(JSON.stringify(d))
	b.close()

func _profil() -> void:
	var kunci: Array = JalurEkspedisi.PROFIL[0].keys()
	cek(JalurEkspedisi.PROFIL.size() == 3 and JalurEkspedisi.PROFIL.all(func(p: Dictionary) -> bool: return p.keys() == kunci), "tiga jalur memakai daftar pengaturan yang sama (%d)" % kunci.size())
	cek(JalurEkspedisi.BAWAAN == JalurEkspedisi.PENJELAJAH, "Jalur Penjelajah menjadi bawaan")
	for k: String in NAIK + TURUN:
		var n := JalurEkspedisi.PROFIL.map(func(p: Dictionary) -> float: return float(p[k]))
		var urut: bool = (n[0] <= n[1] and n[1] <= n[2]) if NAIK.has(k) else (n[0] >= n[1] and n[1] >= n[2])
		cek(urut and n[0] != n[2], "%s berurutan dari mudah ke sulit %s" % [k, n])
	for k: String in PetunjukMisi.DATA:
		var isi: Array = PetunjukMisi.DATA[k]
		if isi.size() != 3 or isi[0] == isi[1] or isi[1] == isi[2] or isi.any(func(t: String) -> bool: return t.length() < 20):
			cek(false, "petunjuk %s lengkap tiga tingkat" % k)
	cek(PetunjukMisi.DATA.size() >= 30, "petunjuk tiga tingkat untuk %d misi" % PetunjukMisi.DATA.size())

func _simpanan() -> void:
	_tulis({"babak": "laut", "xp": 321, "artefak": ["keping_air"], "karakter": "kira"})
	JalurEkspedisi.atur(1)
	var p := Petualangan.muat()
	cek(p.xp == 321 and p.jalur == 1 and p.catatan.is_empty() and p.berjalan.is_empty(), "simpanan lama tanpa jalur terbaca sebagai Penjelajah")
	for buruk: Variant in [9, -1, "x", 1.5, null, [], {}]:
		_tulis({"babak": "laut", "xp": 5, "jalur": buruk, "catatan": buruk, "berjalan": buruk, "tertunda": buruk})
		var r := Petualangan.muat()
		if r.jalur != 1 or not r.catatan.is_empty() or not r.berjalan.is_empty():
			cek(false, "jalur rusak %s menjadi bawaan" % str(buruk))
	_tulis({"babak": "laut", "xp": 5, "jalur": 2, "catatan": {"gua": {"0": {"kali": 1, "utuh": 1, "waktu": -9, "tepat": 9, "soal": 3}, "7": {"kali": 1}}, "asing": {"0": {"kali": 1}}}})
	var q := Petualangan.muat()
	cek(q.jalur == 2 and q.catatan.keys() == ["gua"] and q.catatan["gua"].keys() == ["0"] and int(q.catatan["gua"]["0"]["waktu"]) == 0 and int(q.catatan["gua"]["0"]["tepat"]) == 3, "catatan rusak disaring")

func _main_bab(p: Petualangan, id: String, j: int, waktu: int, petunjuk := 0, ulang := 0) -> Dictionary:
	p.pilih_jalur(j)
	p.mulai_bab(id)
	p.berjalan["waktu"] = waktu
	for i in petunjuk:
		p.catat_bab("petunjuk")
	for i in ulang:
		p.catat_bab("ulang")
	return p.selesaikan_bab(id)

func _catatan() -> void:
	Petualangan.mulai_baru()
	_tulis({})
	var p := Petualangan.muat()
	var a := _main_bab(p, "gua", 0, 300, 2, 1)
	cek(HasilBab.teks(a).contains("Jalur Pemandu: waktu 5:00") and not HasilBab.teks(a).contains("terbaik"), "hasil pertama tanpa pembanding")
	var b := _main_bab(p, "gua", 0, 240)
	cek(HasilBab.teks(b).contains("Lebih cepat 1:00"), "hasil kedua dibandingkan dengan yang pertama")
	var c := _main_bab(p, "gua", 2, 500)
	cek((c["lama"] as Dictionary).is_empty() and p.bab_di_jalur(0) == 1 and p.bab_di_jalur(2) == 1, "tiap jalur punya catatan sendiri")
	var r := Petualangan.muat()
	cek(int(r.hasil_bab("gua", 0)["waktu"]) == 240 and int(r.hasil_bab("gua", 0)["kali"]) == 2 and int(r.hasil_bab("gua", 2)["waktu"]) == 500, "catatan jalur tersimpan")
	r.pilih_jalur(2)
	r.mulai_bab("perut")
	r.pilih_jalur(0)
	cek(int(r.berjalan["jalur"]) == 2, "ganti jalur tidak mengubah catatan bab yang sedang dimainkan")
	r.mulai_bab("gua")
	var s := Petualangan.muat()
	s.mulai_bab("perut", true)
	cek(s.jalur == 2 and JalurEkspedisi.kini == 2 and s.berjalan["bab"] == "perut", "bab yang tertunda dilanjutkan di jalurnya sendiri")
	var dapat: Array[int] = []
	for j in 3:
		Petualangan.mulai_baru()
		var t := Petualangan.new()
		t.pilih_jalur(j)
		dapat.append(t.tambah_xp(Petualangan.XP_MISI, "uji.misi") + t.tambah_xp(Petualangan.XP_BONUS, "uji.bonus") + t.sisa_soal({"id": "a", "tanya": "a"}, 0) + t.sisa_soal({"id": "a", "tanya": "a"}, 1) + t.sisa_soal({"id": "a", "tanya": "a"}, 2))
	cek(dapat[0] == dapat[1] and dapat[1] == dapat[2] and dapat[0] > 0, "poin belajar sama di semua jalur %s" % str(dapat))

func _lencana() -> void:
	var p := Petualangan.new()
	var dapat := func() -> Array: return Pencapaian.lencana(p).filter(func(l: Dictionary) -> bool: return l["punya"]).map(func(l: Dictionary) -> String: return l["nama"])
	cek(dapat.call().is_empty(), "belum ada lencana di awal")
	var xp := p.xp
	for i in JalurEkspedisi.BAB.size():
		_main_bab(p, JalurEkspedisi.BAB[i], 0, 100, 1 if i >= 4 else 0, 1 if i >= 3 else 0)
	var ada: Array = dapat.call()
	cek(ada.has("Lencana Pemandu") and not ada.has("Lencana Penakluk"), "delapan bab di Jalur Pemandu memberi lencananya")
	cek(ada.has("Lencana Mandiri") and not ada.has("Lencana Langkah Mantap"), "lencana mandiri dan langkah mantap dihitung terpisah")
	cek(p.xp == xp, "lencana tidak menambah poin")

func _titik() -> void:
	var t: Array[float] = [10.0, 20.0, 30.0]
	var h: Array[float] = []
	for j in 3:
		JalurEkspedisi.atur(j)
		h.append(JalurEkspedisi.titik_ulang(t, 35.0, 0.5))
	cek(h == [30.0, 30.0, 20.0] and JalurEkspedisi.titik_ulang(t, 5.0, 0.5) == 0.5, "titik ulang Penakluk mundur satu titik %s" % str(h))
	for j in 3:
		JalurEkspedisi.atur(j)
		var laju := 1.0
		for i in 30:
			laju = JalurEkspedisi.longgarkan(laju, 0.85, 0.5)
		cek(laju <= 0.5 * JalurEkspedisi.angka("kejar") + 0.001 and laju > 0.3, "kejaran selalu melonggar sampai batas bawah (%.2f)" % laju)

func _petunjuk() -> void:
	var pm: PemanduMisi = main.layar.pemandu
	var hasil := []
	for j in 3:
		main.petualangan.pilih_jalur(j)
		main.petualangan.mulai_bab("gua")
		pm.catat("", "")
		pm.catat("Misi uji %d" % j, "gua.0")
		var tampil: Array[float] = []
		var tingkat: Array[int] = []
		for i in 2400:
			main.layar.spanduk.visible = false
			main.layar.waktu_spanduk = 0.0
			var sebelum := pm.tampil
			pm._process(0.1)
			if pm.tampil != sebelum:
				tampil.append(i * 0.1)
				tingkat.append(pm.tingkat)
		hasil.append([tampil, tingkat, int(main.petualangan.berjalan["petunjuk"])])
	cek(hasil[0][1][0] == 3 and hasil[0][0][0] < 21.0, "Pemandu: petunjuk lengkap otomatis pada detik %.0f" % hasil[0][0][0])
	cek(hasil[1][1].slice(0, 3) == [1, 2, 3] and hasil[1][0][0] > 30.0, "Penjelajah: petunjuk otomatis bertahap %s" % str(hasil[1][0].slice(0, 3)))
	cek(hasil[2][0].is_empty() and hasil[2][2] == 0, "Penakluk: tidak ada petunjuk otomatis")
	cek(main.layar.kotak_kabar.visible and main.layar.teks_kabar.text.contains("tombol Petunjuk"), "Penakluk: tombol petunjuk ditawarkan saat lama tidak maju")
	for i in 3:
		main.layar.spanduk.visible = false
		cek(main._boleh_petunjuk(), "Penakluk: tombol petunjuk bisa dipakai (%d)" % (i + 1))
		main._minta_petunjuk()
		cek(pm.tingkat == i + 1 and main.layar.spanduk.visible, "Penakluk: petunjuk tingkat %d tampil saat diminta" % (i + 1))
		cek(pm.panah_tampak() == (i >= 1), "Penakluk: panah %s" % ("menyala sementara" if i >= 1 else "belum menyala"))
	cek(int(main.petualangan.berjalan["petunjuk"]) == 3, "petunjuk yang diminta tercatat")
	for i in 200:
		pm._process(0.1)
	cek(not pm.panah_tampak(), "Penakluk: panah padam lagi")
	JalurEkspedisi.atur(0)
	cek(pm.panah_tampak(), "Pemandu: panah selalu tampak")

func _cek_banjir() -> void:
	var s: Dictionary = bab.gua.s
	var tengah := lerpf(float(s["bah_a"]), float(s["bah_b"]), BabGua.TENGAH_BANJIR)
	var letak_lama := bab.letak
	var cek_lama := bab.titik_cek
	var air_lama := bab.air
	var hasil := []
	for j in 3:
		JalurEkspedisi.atur(j)
		bab.air_naik = true
		bab.air = -100.0
		bab.titik_cek = float(s["bah_a"])
		bab.letak.x = tengah + 1.0
		bab._misi_banjir(0.0, main.karakter.global_position)
		hasil.append(bab.titik_cek > tengah)
	cek(main.karakter.is_on_floor() and hasil == [true, false, false], "titik ulang di tengah banjir hanya untuk Jalur Pemandu %s" % str(hasil))
	bab.air_naik = false
	bab.air = air_lama
	bab.titik_cek = cek_lama
	bab.letak = letak_lama
	JalurEkspedisi.atur(2)

func _cek_mundur() -> void:
	var tujuan := []
	for j in 3:
		JalurEkspedisi.atur(j)
		bab._tetapkan_cek(10.0)
		bab._titik_ulang(20.0)
		tujuan.append(bab._balik().x)
	cek(tujuan == [20.0, 20.0, 10.0], "titik ulang bab bawah tanah %s" % str(tujuan))
	bab.gagal_cek = BabBawah.BATAS_MUNDUR
	cek(bab._balik().x == 20.0, "Penakluk kembali ke titik terdekat setelah %d kali gagal" % BabBawah.BATAS_MUNDUR)

func _initialize() -> void:
	_profil()
	_simpanan()
	_catatan()
	_lencana()
	_titik()
	JalurEkspedisi.atur(1)
	_tulis({"babak": "kampung", "artefak": ["keping_prasasti", "keping_air", "keping_kristal"], "karakter": "tari", "xp": 100})
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _process(_dt: float) -> bool:
	f += 1
	if f == 60 and main.pusat.ui == null and tunda < 3000:
		tunda += 1
		f -= 1
	if f == 20:
		main.mulai_balapan("tari")
		main.mulai_petualangan("kampung")
	elif f == 60:
		main.pusat._pergi("gua")
	elif f == 64:
		var pilih: Array[Node] = main.find_children("*", "PilihJalur", true, false) + main.get_children().filter(func(n: Node) -> bool: return n is PilihJalur)
		cek(not pilih.is_empty(), "mengulang bab menanyakan jalur dulu")
		if not pilih.is_empty():
			(pilih[0] as PilihJalur).pilih(2)
	elif f == 90:
		bab = main.bab_bawah as BabGua
		cek(bab != null and bab.aktif and bab.misi == 0, "bab yang diulang mulai dari misi pertama")
		cek(main.petualangan.jalur == 2 and main.petualangan.berjalan.get("bab") == "gua" and int(main.petualangan.berjalan["jalur"]) == 2, "jalur yang dipilih dicatat untuk bab ini")
		cek(main.sentuh.label_jalur.text == "Penakluk" and main.sentuh.lencana.visible, "lencana menunjukkan jalur sekarang")
		cek(bab.isi_misi(3).contains("perjalanan air") and not bab.isi_misi(3).contains("ladang"), "Penakluk: isi misi tanpa urutan jawaban")
		_cek_mundur()
	elif f == 700:
		_cek_banjir()
		_petunjuk()
		print("SELESAI gagal=%d" % gagal)
		quit(int(gagal > 0))
		return true
	return false
