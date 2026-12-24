extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var b: BabGua
var soal := 0
var uji_awal := false
var uji_salah := false
var uji_jatuh := false
var uji_banjir := false
var luar_maks := -INF
var total := 0.0
var misi_lalu := -1

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _initialize() -> void:
	_tulis({"babak": "pulau", "artefak": ["keping_prasasti", "keping_air", "keping_kristal"], "karakter": "tari", "xp": 100})
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _tulis(d: Dictionary) -> void:
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify(d))
	f.close()

func _tuju(ke: Vector3, kuat := 1.0) -> void:
	var k: KarakterJalan = main.karakter
	var d := ke - k.global_position
	d.y = 0.0
	if d.length() < 0.08:
		main.layar.stik_arah = Vector2.ZERO
		return
	main.kamera_jalan.yaw = atan2(-d.x, -d.z)
	main.kamera_jalan.tunda_ikut = 1.0
	k.yaw_kamera = main.kamera_jalan.yaw
	main.layar.stik_arah = Vector2(0, -kuat)

func _jawab(panel: PanelKuis) -> bool:
	if panel == null or not panel.visible:
		return false
	main.layar.stik_arah = Vector2.ZERO
	if panel.aktif:
		panel._pilih(int(panel.soal["benar"]))
	else:
		panel._lanjut()
		soal += 1
	return true

func _physics_process(dt: float) -> bool:
	frame += 1
	waktu += dt
	total += dt
	if total > 420.0:
		cek(false, "uji berhenti karena terlalu lama (tahap %d misi %d s %.1f)" % [tahap, b.misi if b != null else -1, b.letak.x if b != null else 0.0])
		return _akhiri()
	if frame == 5:
		main.lanjutkan_petualangan()
	match tahap:
		0:
			if frame > 60 and main.jelajah_pulau.aktif and not main.jelajah_pulau.sibuk and main.jelajah_pulau.gua_terbuka and not main.karakter.terkunci:
				if not uji_awal:
					uji_awal = true
					cek(main.bab_gua.gua == null, "gua baru dibangun saat dimasuki, tidak menambah beban awal")
				_tuju(main.jelajah_pulau.titik[3]["pos"])
			if main.layar != null and main.layar.panel_akhir.visible:
				cek(main.layar.tombol_lanjut.text.begins_with("Masuki gua") and main.layar.tombol_kedua.visible, "akhir pulau menawarkan masuk gua atau kembali menjelajah")
				main.layar.stik_arah = Vector2.ZERO
				main.layar.tombol_lanjut.pressed.emit()
				tahap = 1
				waktu = 0.0
		1:
			b = main.bab_gua
			if b.aktif and waktu > 0.6 and waktu < 0.6 + dt * 1.5:
				cek(b.sibuk and main.karakter.terkunci, "gempa menutup mulut gua dengan adegan")
				cek(not main.trek.visible and not main.lingkungan.visible and not main.matahari.visible, "dunia luar disembunyikan selama di gua")
			if b.aktif and not b.sibuk and not main.karakter.terkunci:
				cek(b.misi == 0 and b.gua.mulut.position.y < 0.05, "pintu masuk tertutup reruntuhan")
				tahap = 2
				waktu = 0.0
			if waktu > 15.0:
				cek(false, "masuk gua")
				return _akhiri()
		2:
			_main(dt)
			if b.tamat:
				tahap = 3
				waktu = 0.0
		3:
			main.layar.stik_arah = Vector2.ZERO
			if main.layar.panel_akhir.visible:
				var p := Petualangan.muat()
				cek(p.babak == "gua", "babak gua tersimpan")
				cek(p.xp >= 100 + Petualangan.XP_MISI + 100, "pengalaman gua tersimpan (%d)" % p.xp)
				cek(BabGua.misi_tersimpan(p, "gua") == 5, "kelima misi tercatat")
				cek(soal >= 4, "empat pertanyaan dijawab (%d)" % soal)
				cek(luar_maks < 0.4, "pemain tidak menembus dinding (%.2f m)" % luar_maks)
				cek(uji_banjir and b.laju_air < BabGua.LAJU_AIR * JalurEkspedisi.angka("kejar"), "tersusul air mengulang misi dengan air lebih pelan")
				cek(uji_jatuh, "jatuh ke jurang mengulang dari titik lanjut")
				cek(main.layar.tombol_lanjut.text.begins_with("Lanjutkan (") and main.layar.tombol_kedua.visible, "akhir gua menawarkan Bab 7 atau kembali ke pulau")
				main.layar.tombol_kedua.pressed.emit()
				tahap = 4
				waktu = 0.0
			elif waktu > 10.0:
				cek(false, "panel akhir gua tampil")
				return _akhiri()
		4:
			if waktu > 2.0 and main.jelajah_pulau.aktif and not main.jelajah_pulau.sibuk:
				cek(main.trek.visible and main.matahari.visible and not b.gua.visible and main.udara.environment == main.udara_luar, "kembali ke pulau memulihkan dunia luar")
				cek(main.karakter.batas == main.lingkungan.pulau.batasi and main.karakter.global_position.y < 200.0, "pemain berdiri lagi di pulau")
				_tulis({"babak": "pulau", "artefak": ["keping_prasasti", "keping_air", "keping_kristal"], "karakter": "bayu", "xp_dasar": 100, "xp_sumber": {"gua.misi1": 20, "gua.misi2": 20}})
				main.queue_free()
				main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
				root.add_child(main)
				tahap = 5
				waktu = 0.0
			elif waktu > 14.0:
				cek(false, "kembali ke pulau")
				return _akhiri()
		5:
			if waktu > 0.2 and waktu < 0.2 + dt * 1.5:
				main.lanjutkan_petualangan()
			if waktu > 4.0:
				b = main.bab_gua
				cek(b.aktif and b.misi == 2 and not main.karakter.terkunci, "simpanan melanjutkan dari misi 3 di dalam gua (misi %d)" % (b.misi + 1))
				main._bersihkan_balapan()
				main._tampil_menu()
				cek(main.trek.visible and main.matahari.visible and not b.gua.visible, "keluar ke menu memulihkan dunia luar")
				return _akhiri()
	return false

func _akhiri() -> bool:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true

func _main(_dt: float) -> void:
	var k: KarakterJalan = main.karakter
	var l := b.lorong
	var s := b.gua.s
	if _jawab(b.panel) or b.sibuk or k.terkunci:
		main.layar.stik_arah = Vector2.ZERO
		return
	var sx := b.letak.x
	luar_maks = maxf(luar_maks, absf(b.letak.y) - l.lebar_di(sx) * LorongGua.RUANG_JALAN)
	if misi_lalu != b.misi:
		print("MISI %d mulai %.1f s, s=%.1f" % [b.misi + 1, total, sx])
		misi_lalu = b.misi
	match b.misi:
		0:
			for o in b.gua.obor:
				if not o["nyala"]:
					if k.global_position.distance_to(o["pos"]) < 2.3:
						cek(main.layar.aksi_teks == "NYALAKAN OBOR", "tombol obor muncul di dekat obor")
						main.layar._tekan_aksi()
					elif (o["pos"] as Vector3).distance_to(k.global_position) < 5.0:
						_tuju(o["pos"])
					else:
						_belah(sx, 3.0)
					return
			if float(b.gua.pintu[0]["buka"]) > 0.95:
				_tuju(l.titik(sx + 3.0))
			else:
				_tuju(l.titik(minf(sx + 3.0, float(s["gerbang1"]) - 2.0)))
		1:
			_tuju(l.titik(sx + 3.0, sin(total * 1.7) * 3.0))
		2:
			_jurang(k, sx, s)
		3:
			_sandi(k, sx, s)
		4:
			if not b.air_naik:
				_tuju(l.titik(sx + 3.0))
				return
			if not uji_banjir:
				main.layar.stik_arah = Vector2.ZERO
				if int(b.ulang.get("banjir", 0)) > 0:
					uji_banjir = true
				return
			_tuju(l.titik(sx + 2.5))
			if k.is_on_wall() and k.is_on_floor():
				k.minta_lompat = true

func _belah(sx: float, maju: float) -> void:
	var tengah := float(b.gua.s["obor2"])
	var x := 3.6 if absf(sx - tengah) < 7.5 else 0.0
	_tuju(b.lorong.titik(sx + maju, x))

func _jurang(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	var l := b.lorong
	if not uji_jatuh:
		if sx < float(s["tepi_a"]) + 5.0:
			_tuju(l.titik(sx + 2.0))
		else:
			main.layar.stik_arah = Vector2.ZERO
		if int(b.ulang.get("jatuh", 0)) > 0:
			cek(l.proyeksi(k.global_position).x < float(s["tepi_a"]), "papan jembatan runtuh kalau diam")
			uji_jatuh = true
		return
	if sx < float(s["tiang"]) + 1.0 or sx > float(s["tepi_b"]):
		_tuju(l.titik(sx + 2.0))
		return
	var urut: Array = [[float(s["tiang"]), 3.0]]
	for d in b.gua.landasan:
		urut.append([float(d["s"]), 1.7])
	urut.append([float(s["tiang2"]), 2.6])
	urut.append([float(s["tepi_b"]) + 2.0, 2.0])
	var di := 0
	for i in urut.size():
		if sx > float(urut[i][0]) - float(urut[i][1]) - 0.7:
			di = i
	if di >= urut.size() - 1:
		_tuju(l.titik(sx + 2.0))
		return
	var ke := di + 1
	var x_ke := 0.0
	if ke >= 1 and ke <= 3:
		x_ke = l.proyeksi(b.gua.landasan[ke - 1]["kini"]).y
	var x_di := 0.0
	if di >= 1 and di <= 3:
		x_di = l.proyeksi(b.gua.landasan[di - 1]["kini"]).y
	var tepi := float(urut[di][0]) + float(urut[di][1])
	if not k.is_on_floor():
		_tuju(l.titik(maxf(float(urut[ke][0]), sx + 0.3), x_ke))
		return
	if sx < tepi - 0.9:
		_tuju(l.titik(tepi - 0.5, x_di))
	elif absf(x_ke - b.letak.y) < 1.3:
		_tuju(l.titik(float(urut[ke][0]), x_ke))
		if sx > tepi - 0.45:
			k.minta_lompat = true
	else:
		_tuju(l.titik(tepi - 0.7, x_di), 0.6)

func _sandi(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	if b.sandi_pecah:
		_tuju(b.lorong.titik(sx + 2.5) if float(b.gua.pintu[1]["buka"]) > 0.95 else b.lorong.titik(float(s["gerbang2"]) - 2.5))
		return
	if sx < float(s["sandi"]) - 5.0:
		_tuju(b.lorong.titik(sx + 2.0))
		return
	if not uji_salah:
		_tuju(b.gua.batu_simbol[2]["pos"])
		if b.salah_sandi > 0:
			cek(b.langkah_sandi == 0, "urutan salah memberi petunjuk dan boleh diulang")
			uji_salah = true
		return
	_tuju(b.gua.batu_simbol[mini(b.langkah_sandi, 3)]["pos"])
