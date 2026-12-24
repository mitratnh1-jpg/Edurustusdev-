extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var total := 0.0
var b: BabPerut
var soal := 0
var misi_lalu := -1
var luar_maks := -INF
var uji_tenggelam := false
var uji_penjaga := false
var uji_bandul := false
var uji_putar := false
var simpul: Array = []
var ke_simpul := 0
var macet := 0.0
var s_lalu := 0.0
var putar_lalu := 0.0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _initialize() -> void:
	_tulis({"babak": "gua", "karakter": "tari", "xp_dasar": 300, "xp_sumber": {}})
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
			b = main.bab_perut
			if b != null and b.aktif and not b.sibuk and not main.karakter.terkunci:
				cek(b.misi == 0, "simpanan Bab 6 selesai melanjutkan ke Bab 7")
				cek(main.bab_gua.ruang == null and not main.trek.visible, "hanya ruang Bab 7 yang dibangun, dunia luar disembunyikan")
				tahap = 1
			elif waktu > 25.0:
				cek(false, "masuk Bab 7")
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
				cek(p.babak == "perut", "babak perut bumi tersimpan")
				cek(BabPerut.misi_tersimpan(p, "perut") == 5, "kelima misi tercatat")
				cek(p.xp >= 300 + Petualangan.XP_MISI + 100, "pengalaman tersimpan (%d)" % p.xp)
				cek(soal >= 4, "empat pertanyaan dijawab (%d)" % soal)
				cek(luar_maks < 0.4, "pemain tidak menembus dinding (%.2f m)" % luar_maks)
				cek(uji_tenggelam, "batu bercincin tenggelam kalau diinjak terlalu lama")
				cek(uji_putar, "kristal yang belum tepat tidak membuka pintu")
				cek(uji_penjaga and b.laju_penjaga < BabPerut.LAJU_PENJAGA * JalurEkspedisi.angka("kejar"), "terlihat penjaga mengulang dari awal kota dengan penjaga lebih pelan")
				_tulis({"babak": "gua", "karakter": "bayu", "xp_dasar": 300, "xp_sumber": {"perut.misi1": 20, "perut.misi2": 20, "perut.misi3": 20}})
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
				b = main.bab_perut
				cek(b.aktif and b.misi == 3 and not main.karakter.terkunci and float(b.perut.pintu[0]["buka"]) > 0.9, "simpanan melanjutkan dari misi 4 dengan pintu cahaya terbuka (misi %d)" % (b.misi + 1))
				main._bersihkan_balapan()
				main._tampil_menu()
				cek(main.trek.visible and main.matahari.visible and not b.perut.visible, "keluar ke menu memulihkan dunia luar")
				return _akhiri()
	return false

func _akhiri() -> bool:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true

func _main(dt: float) -> void:
	var k: KarakterJalan = main.karakter
	var l := b.lorong
	var s := b.perut.s
	if _jawab(b.panel) or b.sibuk or (k.terkunci and not b.di_rakit):
		main.layar.stik_arah = Vector2.ZERO
		return
	var sx := b.letak.x
	if not b.di_rakit:
		luar_maks = maxf(luar_maks, absf(b.letak.y) - l.lebar_di(sx) * LorongGua.RUANG_JALAN)
	if misi_lalu != b.misi:
		print("MISI %d mulai %.1f s, s=%.1f" % [b.misi + 1, total, sx])
		misi_lalu = b.misi
		simpul = []
		ke_simpul = 0
	match b.misi:
		0:
			_sungai(k, sx)
		1:
			_danau(k, sx, s)
		2:
			_kristal(k, sx, s)
		3:
			_kota(k, sx, s, dt)
		4:
			_jembatan(k, sx, s)

func _sungai(k: KarakterJalan, sx: float) -> void:
	var l := b.lorong
	var a := float(b.perut.s["sungai_a"])
	var urut: Array = []
	for d: Array in PerutBumi.BATU_SUNGAI:
		urut.append([a + float(d[0]), d[1], d[2]])
	var di := -1
	for i in urut.size():
		var v := k.global_position - l.titik(urut[i][0], urut[i][1])
		if Vector2(v.x, v.z).length() < float(urut[i][2]) + 0.35:
			di = i
	if not uji_tenggelam and di == 1 and k.is_on_floor():
		main.layar.stik_arah = Vector2.ZERO
	elif sx < a - 1.0:
		_tuju(l.titik(sx + 2.0, 0.0))
	else:
		_lompati(k, sx, urut, di, float(b.perut.s["sungai_b"]) + 2.5, a)
	if int(b.ulang.get("jatuh", 0)) > 0:
		uji_tenggelam = true

func _lompati(k: KarakterJalan, sx: float, urut: Array, di: int, seberang: float, _a: float) -> void:
	var l := b.lorong
	if di < 0 and k.is_on_floor():
		if sx > float(urut[-1][0]):
			_tuju(l.titik(sx + 2.0, 0.0))
			return
		_tuju(l.titik(float(urut[0][0]), float(urut[0][1])))
		k.minta_lompat = true
		return
	if di >= 0 and k.is_on_floor():
		ke_simpul = di + 1
	var ke := ke_simpul
	var tuju := l.titik(seberang, 0.0) if ke >= urut.size() else l.titik(urut[ke][0], urut[ke][1])
	_tuju(tuju)
	if di >= 0 and k.is_on_floor():
		var c := l.titik(urut[di][0], urut[di][1])
		var v := k.global_position - c
		v.y = 0.0
		var arah := (tuju - c)
		arah.y = 0.0
		if v.dot(arah.normalized()) > float(urut[di][2]) - 0.5:
			k.minta_lompat = true

func _danau(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	if not b.di_rakit:
		if main.layar.aksi_teks == "NAIK RAKIT":
			main.layar.stik_arah = Vector2.ZERO
			main.layar._tekan_aksi()
		else:
			_tuju(b.lorong.titik(minf(sx + 2.5, float(s["danau_a"]) + 3.0)))
		return
	var tuju := b.lorong.titik(float(s["danau_b"]) - 2.0)
	for d in b.perut.teratai:
		if not d["nyala"]:
			tuju = d["pos"]
			break
	var p := b.rakit_kini
	var ke := tuju - p
	ke.y = 0.0
	var arah := ke.normalized()
	for c in b.perut.karang:
		var v := Vector3(c.x - p.x, 0, c.z - p.z)
		var maju := v.dot(arah)
		var samping := (v - arah * maju).length()
		if maju > 0.0 and maju < minf(9.0, ke.length()) and samping < c.y + 2.4:
			var sisi := arah.cross(Vector3.UP)
			arah = (arah - sisi * signf(v.dot(sisi) if absf(v.dot(sisi)) > 0.01 else 1.0) * 1.1).normalized()
	_tuju(p + arah * 5.0)

func _kristal(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	if b.terang:
		_tuju(b.lorong.titik(sx + 2.5) if float(b.perut.pintu[0]["buka"]) > 0.95 else b.lorong.titik(float(s["gerbang1"]) - 3.0))
		return
	if sx < float(s["hutan"]) + 0.5 and b.kotak[1].aktif:
		_tuju(b.lorong.titik(minf(sx + 2.0, float(s["hutan"]) + 1.0)))
		return
	var i := mini(b._kristal_tepat(), 2)
	var c := b.perut.cermin[i]
	var v := (c["pos"] as Vector3) - k.global_position
	if Vector2(v.x, v.z).length() < 2.2:
		main.layar.stik_arah = Vector2.ZERO
		if total - putar_lalu > 0.4:
			putar_lalu = total
			main.layar._tekan_aksi()
			if int(c["putar"]) != 0:
				uji_putar = uji_putar or not b.terang
		return
	_tuju(c["pos"])

func _kota(k: KarakterJalan, sx: float, s: Dictionary, _dt: float) -> void:
	var a := float(s["kota"])
	if not uji_penjaga:
		if sx < a + 14.5:
			_tuju(b.lorong.titik(sx + 2.0))
		else:
			_tuju(b.perut.penjaga[0]["kini"])
		if int(b.ulang.get("penjaga", 0)) > 0:
			uji_penjaga = true
			cek(b.titik_cek < a, "titik lanjut ada sebelum kota")
			simpul = [Vector2(3, 0), Vector2(12.6, -1.0), Vector2(12.6, -10.5), Vector2(12.6, -4.0), Vector2(17.0, -4.5), Vector2(24.5, 2.0), Vector2(31, 4.0), Vector2(31, 11.5), Vector2(31, 4.0), Vector2(37.5, 4.0), Vector2(42.0, -2.5), Vector2(47, -4.0), Vector2(47, -10.5), Vector2(51, -1.0), Vector2(56, 0)]
			ke_simpul = 0
		return
	if ke_simpul >= simpul.size():
		_tuju(b.lorong.titik(sx + 2.5) if float(b.perut.pintu[1]["buka"]) > 0.95 else b.lorong.titik(float(s["gerbang2"]) - 2.5))
		return
	var tuju: Vector3 = b.perut.letak_kota(simpul[ke_simpul])
	var v := tuju - k.global_position
	if Vector2(v.x, v.z).length() < 1.0:
		ke_simpul += 1
		return
	if sx < a - 1.0:
		ke_simpul = 0
	var berikut := k.global_position + Vector3(v.x, 0, v.z).normalized() * 1.6
	var bahaya := false
	for d in b.perut.penjaga:
		if b.terlihat(d, berikut) or b.terlihat(d, k.global_position):
			bahaya = true
	if bahaya and b._terkumpul() < 3:
		var mundur := b.perut.letak_kota(simpul[maxi(ke_simpul - 1, 0)])
		_tuju(mundur)
	else:
		_tuju(tuju)

func _jembatan(k: KarakterJalan, sx: float, s: Dictionary) -> void:
	var l := b.lorong
	var a := float(s["jembatan_a"])
	if not uji_bandul and b.jeda_bandul > 0.0:
		uji_bandul = true
	if main.layar.aksi_teks == "PASANG PENINGGALAN":
		main.layar.stik_arah = Vector2.ZERO
		main.layar._tekan_aksi()
		return
	_tuju(l.titik(sx + 2.0))
	for d in b.perut.bandul:
		var jauh := float(d["s"]) - sx
		if jauh > 0.8 and jauh < 2.6 and (absf(float(d["x"])) < 3.0 or sin(b.waktu * 1.55 + float(d["fase"])) * cos(b.waktu * 1.55 + float(d["fase"])) < 0.0):
			main.layar.stik_arah = Vector2.ZERO
	for i in PerutBumi.RUAS_JEMBATAN.size() - 1:
		var tepi := a + float(PerutBumi.RUAS_JEMBATAN[i].y)
		if sx > tepi - 0.5 and sx < tepi + 0.3 and k.is_on_floor():
			k.minta_lompat = true
