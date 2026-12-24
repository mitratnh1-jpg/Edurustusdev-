extends SceneTree

var main: Node3D
var gagal := 0
var langkah := 0
var tunggu := 0
var lama := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _tulis(d: Dictionary) -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	JalurEkspedisi.atur(JalurEkspedisi.PENJELAJAH)
	f.store_string(JSON.stringify(d))
	f.close()

func _baru(d: Dictionary) -> void:
	if main != null:
		main.free()
	_tulis(d)
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	tunggu = 5

func _initialize() -> void:
	_baru({"babak": "balap", "karakter": "rutu"})

func _dalam_layar(k: Control) -> bool:
	return main.get_viewport().get_visible_rect().encloses(k.get_global_rect())

func _physics_process(_dt: float) -> bool:
	lama += 1
	if lama > 60 * 240:
		cek(false, "uji terlalu lama di langkah %d" % langkah)
		return _akhiri()
	if tunggu > 0:
		tunggu -= 1
		return false
	match langkah:
		0:
			cek(not Petualangan.muat().bisa_dilanjutkan(), "simpanan baru belum bisa dilanjutkan")
			main.mulai_balapan("rutu")
			langkah = 1
			tunggu = 10
		1:
			main.kamera.lewati_intro()
			langkah = 2
			tunggu = 30
		2:
			var h: RaceHud = main.hud
			cek(h.kotak_kendali.visible and h.label_kendali.text.replace("\n", " ").contains("Tujuan: selesaikan %d putaran" % main.race.jumlah_putaran), "tujuan dan cara mengemudi tampil sebelum hitung mundur (%s)" % h.label_kendali.text.replace("\n", " / "))
			cek(_dalam_layar(h.kotak_kendali), "petunjuk kendali kart tidak keluar layar")
			cek(main.race.tahap == RaceManager.Tahap.MENUNGGU, "hitung mundur menunggu murid membaca")
			cek(Petualangan.muat().pernah("kendali.kart") and not Petualangan.muat().bisa_dilanjutkan(), "petunjuk kart dicatat tanpa mengubah kemajuan")
			langkah = 3
			lama = 0
		3:
			if main.race.tahap == RaceManager.Tahap.HITUNG_MUNDUR:
				cek(lama < 60 * 9, "hitung mundur mulai sendiri, murid tidak tertahan (%.1f detik)" % (float(lama) / 60.0))
				main.mulai_balapan("rutu")
				langkah = 4
				tunggu = 10
		4:
			main.kamera.lewati_intro()
			langkah = 5
			tunggu = 5
		5:
			cek(main.race.tahap == RaceManager.Tahap.HITUNG_MUNDUR and not main.hud.kotak_kendali.visible, "petunjuk kart hanya sekali")
			main.intro_aktif = false
			main.mulai_balapan("rutu")
			langkah = 20
			lama = 0
		20:
			if main.race.tahap == RaceManager.Tahap.BERJALAN:
				main.kart.set_physics_process(true)
				main.sentuh.laju_kart = func() -> float: return 0.0
				main.sentuh.kontrol.touch_throttle = 1.0
				langkah = 21
				tunggu = 150
		21:
			cek(not main.sentuh.tombol_macet.visible, "belum ditawari kembali ke lintasan sebelum 3 detik")
			langkah = 22
			tunggu = 50
		22:
			var t: TouchControls = main.sentuh
			cek(t.tombol_macet.visible and _dalam_layar(t.tombol_macet) and TouchControls.di_pengaturan(t.tombol_macet.get_global_rect().get_center()), "kart macet 3 detik: tombol kembali ke lintasan muncul")
			t.kontrol.touch_throttle = 0.0
			t.laju_kart = func() -> float: return main.kart.kecepatan
			main.kart.jeda_pulih = 0.0
			t.tombol_macet.pressed.emit()
			cek(not t.tombol_macet.visible and main.kart.jeda_pulih > 0.0 and TouchControls.daerah_macet == Rect2(), "tombol memulihkan kart lalu hilang")
			langkah = 6
			_baru({"babak": "candi", "karakter": "rutu"})
		6:
			main.lanjutkan_petualangan()
			langkah = 7
			tunggu = 130
		7:
			var l: LayarJalan = main.layar
			cek(l.kotak_kabar.visible and l.teks_kabar.text.replace("\n", " ") == PengawasInput.cara_jalan() and _dalam_layar(l.kotak_kabar), "cara berjalan tampil sekali saat pertama jalan kaki")
			cek(Petualangan.muat().pernah("kendali.jalan"), "petunjuk jalan dicatat")
			_periksa_cabang()
			_periksa_rekap(l)
			_periksa_pemandu(l)
			langkah = 8
			_baru({"babak": "candi", "karakter": "rutu", "adegan": ["kendali.jalan"], "xp_dasar": 0, "xp_sumber": {"candi.gerbang": 25, "candi.titik0": 25, "candi.titik1": 25}})
		8:
			main.lanjutkan_petualangan()
			langkah = 9
			tunggu = 130
		9:
			var j: JelajahCandi = main.jelajah
			var k: KarakterJalan = main.karakter
			var g: Vector3 = main.jalur.rancangan["gerbang"]
			cek(j.aktif and j.jumlah_selesai() == 2 and j.titik_berikut(k.global_position) == 2, "dua titik candi yang sudah selesai dipulihkan")
			cek(Vector2(k.global_position.x - g.x, k.global_position.z - g.z).length() < 6.0 and k.is_on_floor(), "murid mulai lagi di gerbang candi, bukan di awal jalan (%.1f m)" % Vector2(k.global_position.x - g.x, k.global_position.z - g.z).length())
			cek(not j.penanda[0].visible and j.penanda[2].visible, "penanda titik selesai tidak menyala lagi")
			cek(not main.layar.kotak_kabar.visible, "petunjuk jalan tidak muncul kedua kali")
			cek(main.petualangan.xp == 75, "XP tidak berubah saat dipulihkan (%d)" % main.petualangan.xp)
			langkah = 10
			_baru({"babak": "candi", "karakter": "rutu", "xp_sumber": {"candi.gerbang": 25, "candi.titik0": 25, "candi.titik1": 25, "candi.titik2": 25, "candi.titik3": 25}})
		10:
			main.lanjutkan_petualangan()
			langkah = 11
			tunggu = 30
		11:
			cek(main.jelajah.tamat and Petualangan.muat().babak == "dermaga", "empat titik selesai: langsung lanjut ke dermaga")
			langkah = 12
			_baru({"babak": "sungai", "karakter": "rutu"})
		12:
			main.lanjutkan_petualangan()
			langkah = 13
			tunggu = 200
		13:
			_periksa_kapal()
			_periksa_gelar()
			main.mulai_balapan("rutu")
			main.mulai_petualangan("ulang_sungai")
			langkah = 14
			tunggu = 30
		14:
			if main.balap_sungai.layar == null:
				return false
			_periksa_sungai()
			return _akhiri()
	return false

func _periksa_cabang() -> void:
	var r: RintanganJalan = main.rintangan
	var total := float(main.jalur.rancangan["total"])
	var cabang := JalurCandi.CABANG.x * total
	var ada := false
	for i in r.petunjuk.size():
		var p := r.petunjuk[i]
		if p["judul"] == "Ada dua jalan di depan":
			ada = true
			cek(cabang - float(p["s"]) >= 10.0, "petunjuk dua jalan muncul %.1f m sebelum percabangan" % (cabang - float(p["s"])))
			cek(r.titik_cek[i] > float(p["s"]), "titik ulang di parit tidak ikut maju")
	cek(ada, "petunjuk percabangan ada")
	var mulai: Array = r.petunjuk.map(func(p: Dictionary) -> float: return p["s"])
	mulai.sort()
	var rapat := INF
	for i in range(1, mulai.size()):
		rapat = minf(rapat, float(mulai[i]) - float(mulai[i - 1]))
	cek(rapat >= 5.0, "petunjuk jalan tidak saling menimpa (paling rapat %.1f m)" % rapat)

func _periksa_rekap(l: LayarJalan) -> void:
	var teks := "[b]Judul[/b]\n" + "kata ".repeat(50)
	l.tampil_akhir(teks)
	var huruf := l.teks_akhir.get_parsed_text().length()
	cek(l.sisa_lanjut >= float(huruf) / 13.0 and l.sisa_lanjut <= LayarJalan.LANJUT_MAKS, "rekap memberi waktu baca (%d huruf, %.1f detik)" % [huruf, l.sisa_lanjut])
	l.panel_akhir.visible = false
	l.sisa_lanjut = 0.0
	paused = false

func _periksa_pemandu(l: LayarJalan) -> void:
	var p := l.pemandu
	l.waktu_spanduk = 0.0
	l.spanduk.visible = false
	l.karakter.terkunci = false
	p.catat("Tujuan: Uji  ·  50 m", "Ikuti panah.")
	for n in 34:
		p._process(1.0)
	cek(not l.spanduk.visible, "bantuan belum muncul sebelum 35 detik")
	p.catat("Tujuan: Uji  ·  40 m", "Ikuti panah.")
	for n in 34:
		p._process(1.0)
	cek(not l.spanduk.visible, "mendekati tujuan dihitung maju, bantuan ditunda")
	p.catat("Tujuan: Uji  ·  41 m", "Ikuti panah.")
	p._process(1.0)
	cek(l.spanduk.visible and l.teks_spanduk.text == PemanduMisi.JUDUL and l.sub_spanduk.text == "Ikuti panah.", "macet 35 detik memunculkan satu petunjuk")
	l.spanduk.visible = false
	for n in 54:
		p._process(1.0)
	cek(not l.spanduk.visible, "petunjuk kedua menunggu lebih lama")
	l.karakter.terkunci = true
	for n in 200:
		p._process(1.0)
	cek(not l.spanduk.visible, "tidak ada petunjuk saat adegan atau soal")
	l.karakter.terkunci = false

func _periksa_kapal() -> void:
	var v: Pelayaran = main.pelayaran
	var teks := v.label_misi.text
	cek(teks.contains("MISI WAJIB") and teks.contains("MISI TAMBAHAN") and teks.contains("Terkunci: Hadapi badai") and teks.contains("› Tentukan arah kapal"), "papan misi membedakan wajib, tambahan, terkunci, dan yang sedang dikerjakan (%s)" % teks.replace("\n", " | "))
	cek(_dalam_layar(v.kotak_misi), "papan misi tidak keluar layar")
	cek(KemudiKapal.pesan_terlewat(3.0).contains("terlalu ke kanan") and KemudiKapal.pesan_terlewat(-3.0).contains("terlalu ke kiri"), "gerbang terlewat menjelaskan sebabnya")
	v.tugas["navigasi"] = true
	v._segarkan_misi()
	cek(v.label_misi.text.contains("✔ Tentukan arah kapal") and v.label_misi.text.contains("› Kembangkan layar"), "papan misi pindah ke tugas berikutnya")

func _periksa_sungai() -> void:
	var b: BalapSungai = main.balap_sungai
	for jenis: String in BalapSungai.PERINGATAN:
		var isi: Array[Dictionary] = b.rintangan.get(jenis)
		var awal := INF
		for d in isi:
			awal = minf(awal, float(d["s"]))
		b.sudah_ingat.assign(BalapSungai.PERINGATAN.keys().filter(func(k: String) -> bool: return k != jenis))
		b.layar.spanduk.visible = false
		b._peringatkan(awal - 70.0)
		var dini := b.layar.spanduk.visible
		b._peringatkan(awal - 50.0)
		cek(not dini and b.layar.spanduk.visible and b.layar.teks_spanduk.text == BalapSungai.PERINGATAN[jenis][0], "%s pertama diperingatkan 50 m sebelumnya" % jenis)
		b.layar.spanduk.visible = false
		b._peringatkan(awal - 40.0)
		cek(not b.layar.spanduk.visible, "peringatan %s hanya sekali" % jenis)

func _periksa_gelar() -> void:
	var p := Petualangan.new()
	cek(Pencapaian.gelar(p) == ["Penjelajah Tangguh"] and Pencapaian.gelar_sisa(p).size() == 4, "gelar yang belum didapat ditulis dengan syaratnya")
	p.tepat = 9
	p.dibantu = 1
	p.artefak.assign(["petunjuk_pulau", "kapal_navigasi"])
	p.xp_sumber["jantung.misi1"] = 150
	cek(Pencapaian.gelar(p).has("Penjelajah Cerdas") and Pencapaian.gelar(p).has("Pemecah Teka-teki") and Pencapaian.gelar_sisa(p).size() == 2, "gelar yang sudah didapat hilang dari daftar")

func _akhiri() -> bool:
	print("SELESAI gagal=%d" % gagal)
	quit(gagal)
	return true
