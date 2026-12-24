extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var total := 0.0
var b: BabJantung
var soal := 0
var misi_lalu := -1
var luar_maks := -INF
var uji_altar := false
var uji_jatuh := false
var uji_gelombang := false
var uji_runtuh := false
var tekan_lalu := 0.0
var simpul := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _initialize() -> void:
	_tulis({"babak": "perut", "karakter": "tari", "xp_dasar": 300, "xp_sumber": {}})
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
	if total > 480.0:
		cek(false, "uji berhenti karena terlalu lama (tahap %d misi %d s %.1f)" % [tahap, b.misi if b != null else -1, b.letak.x if b != null else 0.0])
		return _akhiri()
	if frame == 5:
		main.lanjutkan_petualangan()
	match tahap:
		0:
			b = main.bab_jantung
			if b != null and b.aktif and not b.sibuk and not main.karakter.terkunci:
				cek(b.misi == 0, "simpanan Bab 7 selesai melanjutkan ke Bab 8")
				cek(main.bab_perut.ruang == null and not main.trek.visible, "hanya ruang Bab 8 yang dibangun, dunia luar disembunyikan")
				tahap = 1
			elif waktu > 25.0:
				cek(false, "masuk Bab 8")
				return _akhiri()
		1:
			_main(dt)
			if b.tamat:
				tahap = 2
				waktu = 0.0
		2:
			main.layar.stik_arah = Vector2.ZERO
			if main.layar.panel_akhir.visible:
				var p := Petualangan.muat()
				cek(p.babak == "jantung", "babak jantung bumi tersimpan")
				cek(BabJantung.misi_tersimpan(p, "jantung") == 5, "kelima misi tercatat")
				cek(p.xp >= 300 + Petualangan.XP_MISI + 100, "pengalaman tersimpan (%d)" % p.xp)
				cek(soal >= 6, "enam pertanyaan dijawab (%d)" % soal)
				cek(luar_maks < 0.4, "pemain tidak menembus dinding (%.2f m)" % luar_maks)
				cek(uji_altar, "altar yang salah memberi petunjuk dan benda tetap dibawa")
				cek(uji_jatuh, "jatuh ke lautan inti mengulang dari pulau batu terakhir")
				cek(uji_gelombang and b.pelan < 1.0, "kena gelombang mendorong mundur, tidak mengulang, dan gelombang melambat")
				cek(uji_runtuh and b.laju_runtuh < BabJantung.LAJU_RUNTUH * JalurEkspedisi.angka("kejar"), "tersusul runtuhan mengulang dengan runtuhan lebih pelan")
				_tulis({"babak": "perut", "karakter": "bayu", "xp_dasar": 300, "xp_sumber": {"jantung.misi1": 20, "jantung.misi2": 20, "jantung.misi3": 20}})
				main.queue_free()
				main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
				root.add_child(main)
				tahap = 3
				waktu = 0.0
			elif waktu > 10.0:
				cek(false, "panel akhir tampil")
				return _akhiri()
		3:
			if waktu > 0.2 and waktu < 0.2 + dt * 1.5:
				main.lanjutkan_petualangan()
			if waktu > 5.0:
				b = main.bab_jantung
				cek(b.aktif and b.misi == 3 and not main.karakter.terkunci and float(b.jantung.pintu[2]["buka"]) > 0.9 and b.tenang, "simpanan melanjutkan dari misi 4 dengan ujian penjaga sudah lulus (misi %d)" % (b.misi + 1))
				main._bersihkan_balapan()
				main._tampil_menu()
				cek(main.trek.visible and main.matahari.visible and not b.jantung.visible, "keluar ke menu memulihkan dunia luar")
				return _akhiri()
	return false

func _akhiri() -> bool:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true

func _tekan() -> void:
	main.layar.stik_arah = Vector2.ZERO
	if total - tekan_lalu > 0.4:
		tekan_lalu = total
		main.layar._tekan_aksi()

func _main(_dt: float) -> void:
	var k: KarakterJalan = main.karakter
	var l := b.lorong
	var s := b.jantung.s
	if _jawab(b.panel) or b.sibuk or k.terkunci:
		main.layar.stik_arah = Vector2.ZERO
		return
	var sx := b.letak.x
	luar_maks = maxf(luar_maks, absf(b.letak.y) - l.lebar_di(sx) * LorongGua.RUANG_JALAN)
	if misi_lalu != b.misi:
		print("MISI %d mulai %.1f s, s=%.1f" % [b.misi + 1, total, sx])
		misi_lalu = b.misi
		simpul = 0
	match b.misi:
		0:
			_petunjuk(k, sx, s)
		1:
			_segel(k, sx, s)
		2:
			_penjaga(k, sx, s)
		3:
			if main.layar.aksi_teks == "SENTUH INTI":
				_tekan()
			else:
				_tuju(l.titik(sx + 2.0))
		4:
			_lari(k, sx, s)

func _lewat_pintu(i: int, sx: float) -> void:
	var al := float(b.jantung.s["alas"])
	if i == 3 and sx < al + 3.0:
		_tuju(b.lorong.titik(sx + 1.4, 3.4))
		return
	var sg := float(b.jantung.s["gerbang%d" % (i + 1)])
	_tuju(b.lorong.titik(sx + 2.5) if float(b.jantung.pintu[i]["buka"]) > 0.95 and absf(b.letak.y) < 1.4 else b.lorong.titik(sg - 3.0))

func _petunjuk(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	if b.lengkap:
		_lewat_pintu(0, sx)
		return
	if sx < float(s["balai"]) + 4.5:
		_tuju(b.lorong.titik(sx + 2.0))
		return
	if main.layar.aksi_teks == "AMBIL":
		_tekan()
		return
	if b.bawa < 0:
		for d in b.jantung.lambang:
			if int(d["altar"]) < 0:
				_tuju(d["pos"])
				return
		return
	var tuju := b.bawa if uji_altar else (b.bawa + 1) % 4
	if main.layar.aksi_teks == "PASANG" and b._altar_di(k.global_position) == tuju:
		_tekan()
		if not uji_altar and b.salah_altar > 0:
			uji_altar = b.bawa >= 0
		return
	var a: Vector2 = JantungBumi.LETAK_ALTAR[tuju]
	_tuju(b.jantung.di("balai", a - Vector2(2.0, 0.0)))

func _segel(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	var l := b.lorong
	var a := float(s["inti_a"])
	var urut: Array = [[l.titik(a - 2.0, -1.5), 2.0]]
	for i in 3:
		urut.append([b.jantung.landasan[i]["kini"], 1.65])
		var d: Vector3 = JantungBumi.PULAU_INTI[i]
		urut.append([l.titik(a + d.x, d.y), d.z])
	urut.append([l.titik(float(s["inti_b"]) + 2.0), 2.0])
	if sx > float(s["inti_b"]) + 0.3:
		_lewat_pintu(1, sx)
		return
	if sx < a - 4.0:
		_tuju(l.titik(sx + 2.0))
		return
	var p := k.global_position
	if k.is_on_floor():
		for i in urut.size():
			var v: Vector3 = p - (urut[i][0] as Vector3)
			if Vector2(v.x, v.z).length() < float(urut[i][1]) + 0.9:
				simpul = i
	if not uji_jatuh and simpul == 2 and b._segel_nyala() == 1:
		_tuju(l.titik(sx, b.letak.y - 4.0))
		if b.titik_cek > a:
			uji_jatuh = int(b.ulang.get("jatuh", 0)) > 0
		return
	uji_jatuh = uji_jatuh or int(b.ulang.get("jatuh", 0)) > 0 and b.titik_cek > a
	if simpul in [2, 4]:
		var sg := b.jantung.segel[simpul / 2 - 1]
		if not sg["nyala"]:
			_tuju(sg["pos"])
			return
	if simpul >= urut.size() - 1:
		_tuju(l.titik(sx + 2.0))
		return
	var ke: Vector3 = urut[simpul + 1][0]
	if not k.is_on_floor():
		_tuju(ke)
		return
	var c: Vector3 = urut[simpul][0]
	var arah := ke - c
	arah.y = 0.0
	var celah := arah.length() - float(urut[simpul][1]) - float(urut[simpul + 1][1])
	arah = arah.normalized()
	var v := p - c
	v.y = 0.0
	if celah < 2.9:
		_tuju(ke)
		if v.dot(arah) > float(urut[simpul][1]) - 0.45:
			k.minta_lompat = true
	else:
		_tuju(c + arah * (float(urut[simpul][1]) - 0.9), 0.6)

func _penjaga(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	var l := b.lorong
	if b.tenang:
		var sp := float(s["penjaga"])
		if sx < sp + 5.0:
			_tuju(l.titik(sx + 1.6, 8.6 if sx > sp - 9.0 else 5.0))
		else:
			_lewat_pintu(2, sx)
		return
	if not b.ujian_mulai or sx < float(s["arena_a"]) + 9.0:
		_tuju(l.titik(sx + 2.0))
		return
	main.layar.stik_arah = Vector2.ZERO
	if int(b.ulang.get("gelombang", 0)) == 0:
		return
	uji_gelombang = true
	var v := k.global_position - (b.jantung.penjaga["pusat"] as Vector3)
	var jauh := Vector2(v.x, v.z).length()
	for g in b.jantung.gelombang:
		if float(g["r"]) > 0.0 and not g["lewat"] and jauh - float(g["r"]) < float(g["laju"]) * 0.3 and k.is_on_floor():
			k.minta_lompat = true

func _lari(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	if not b.runtuh_jalan:
		_lewat_pintu(3, sx)
		return
	if not uji_runtuh and sx > float(s["tanjak_a"]) - 3.0:
		main.layar.stik_arah = Vector2.ZERO
		if int(b.ulang.get("runtuh", 0)) > 0:
			uji_runtuh = true
			cek(b.titik_cek > float(s["runtuh1"]), "titik lanjut ada setelah jembatan pertama")
		return
	uji_runtuh = uji_runtuh or int(b.ulang.get("runtuh", 0)) > 0
	var x := 0.0
	for d in b.jantung.bongkah:
		if String(d["tahap"]) != "diam":
			var q := b.lorong.proyeksi(d["bawah"])
			if q.x - sx > -1.5 and q.x - sx < 7.0:
				x = -2.4 if q.y > 0.0 else 2.4
	b.lorong.proyeksi(k.global_position)
	_tuju(b.lorong.titik(sx + 2.2, x))
