extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var jalur_ditanya := 0
var langkah := 0
var waktu := 0.0
var total := 0.0
var tekan_lalu := 0.0
var tahap_lalu := ""
var lihat_jauh := 0.0
var macet := 0.0
var pos_lalu := Vector3.ZERO
var panel_ke := 0
var kart_kencang := 0.0
var sumber := {}
var di_dermaga := false
var terkirim := 0

func _tombol_kirim(ui: LayarPulang) -> Button:
	for b: Node in ui.badan.find_children("*", "Button", true, false):
		if (b as Button).text == Istilah.KIRIM_NILAI:
			return b
	return null

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _initialize() -> void:
	for b: String in ["gua", "perut", "jantung"]:
		for i in 5:
			sumber["%s.misi%d" % [b, i + 1]] = 20
	_tulis({"babak": "jantung", "karakter": "tari", "xp_dasar": 300, "xp_sumber": sumber, "artefak": ["keping_prasasti", "keping_air", "keping_kristal"], "tepat": 9, "dibantu": 3})
	_muat_ulang()

func _muat_ulang() -> void:
	if main != null:
		main.free()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	waktu = 0.0

func _tulis(d: Dictionary) -> void:
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify(d))
	f.close()

func _tuju(ke: Vector3) -> void:
	var k: KarakterJalan = main.karakter
	var d := ke - k.global_position
	d.y = 0.0
	if d.length() < 0.3:
		main.layar.stik_arah = Vector2.ZERO
		return
	main.kamera_jalan.yaw = atan2(-d.x, -d.z)
	main.kamera_jalan.tunda_ikut = 1.0
	k.yaw_kamera = main.kamera_jalan.yaw
	main.layar.stik_arah = Vector2(0, -1)
	if k.global_position.distance_to(pos_lalu) < 0.02:
		macet += 1.0 / 60.0
		if macet > 0.6:
			k.minta_lompat = true
			main.layar.stik_arah = Vector2(0.9 if fmod(total, 4.0) < 2.0 else -0.9, -0.5)
		if macet > 2.0:
			macet = 0.0
	else:
		macet = maxf(macet - 0.01, 0.0)
	pos_lalu = k.global_position

func _tekan() -> void:
	main.layar.stik_arah = Vector2.ZERO
	if total - tekan_lalu > 0.5:
		tekan_lalu = total
		main.layar._tekan_aksi()

func _akhiri() -> bool:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true

func _physics_process(dt: float) -> bool:
	frame += 1
	waktu += dt
	total += dt
	if total > 420.0:
		cek(false, "uji berhenti karena terlalu lama (langkah %d, tahap %s)" % [langkah, main.pulang.tahap])
		return _akhiri()
	if frame == 5:
		main.lanjutkan_petualangan()
	var pl: Kepulangan = main.pulang
	var ps: PusatKampung = main.pusat
	match langkah:
		0:
			if pl.aktif and pl.tahap == "pulau" and not pl.sibuk:
				cek(true, "simpanan Bab 8 selesai melanjutkan ke perjalanan pulang")
				langkah = 1
				waktu = 0.0
			elif waktu > 30.0:
				cek(false, "perjalanan pulang dimulai")
				return _akhiri()
		1:
			_mainkan(pl)
			if ps.aktif:
				cek(kart_kencang > 8.0, "kart dikemudikan melewati jembatan merah (%.0f m/dtk)" % kart_kencang)
				cek(not pl.aktif and main.kamera_jalan.current, "kamera kembali dan kendali kart dilepas")
				cek(ps.sibuk and is_instance_valid(ps.adegan) and ps.adegan.tombol == null, "penyambutan pertama diputar tanpa tombol lewati")
				langkah = 2
				waktu = 0.0
		2:
			if ps.ui.terbuka:
				var p := Petualangan.muat()
				cek(p.babak == "kampung", "tiba di kampung tersimpan")
				cek(p.xp_sumber.has("pulang.pulau") and p.xp_sumber.has("pulang.kapal") and p.xp_sumber.has("pulang.dermaga") and p.xp_sumber.has("pulang.selesai"), "setiap bagian perjalanan pulang tercatat")
				cek(Pencapaian.bab_selesai(p) == 8 and Pencapaian.peninggalan(p) == 4, "halaman penghargaan menghitung 8 bab dan 4 benda")
				cek(Pencapaian.gelar(p)[0] == "Penjelajah Tangguh", "gelar sesuai pencapaian")
				var q := Petualangan.new()
				q.tepat = 19
				q.dibantu = 1
				cek(Pencapaian.gelar(q)[0] == "Penjelajah Cerdas", "gelar berbeda untuk murid yang menguasai materi")
				cek(_tombol_kirim(ps.ui) == null and not p.bisa_kirim_nilai(), "tanpa halaman web tombol kirim nilai tidak tampil")
				ps.ui.tutup_panel()
				JedaWeb.kirim_uji = func() -> void: terkirim += 1
				for buka: Callable in [ps.penghargaan.bind(ps._bebas), ps._buka_balai]:
					buka.call()
					var b := _tombol_kirim(ps.ui)
					cek(b != null, "tombol kirim nilai tampil")
					if b != null:
						b.pressed.emit()
					ps.ui.tutup_panel()
				cek(terkirim == 2, "tombol kirim nilai membuka halaman kirim")
				cek(not Petualangan.new().bisa_kirim_nilai(), "tombol tidak tampil sebelum ada soal yang dijawab")
				JedaWeb.kirim_uji = Callable()
				cek(not ps.sibuk and not main.karakter.terkunci, "murid bisa berjalan lagi di kampung")
				langkah = 3
				waktu = 0.0
			elif waktu > 60.0:
				cek(false, "halaman penghargaan tampil")
				return _akhiri()
		3:
			if panel_ke >= PusatKampung.TEMPAT.size():
				langkah = 4
				waktu = 0.0
				return false
			var ke: Vector3 = ps.titik[panel_ke]
			_tuju(ke)
			if waktu > 45.0:
				cek(false, "berjalan ke %s (sisa %.1f m)" % [PusatKampung.TEMPAT[panel_ke]["nama"], main.karakter.global_position.distance_to(ke)])
				return _akhiri()
			if ps.dekat == panel_ke and Kepulangan._datar(main.karakter.global_position, ke) < 1.6:
				main.layar._tekan_aksi()
				cek(ps.ui.terbuka and ps.sibuk, "%s terbuka" % PusatKampung.TEMPAT[panel_ke]["nama"])
				ps.ui.tutup_panel()
				cek(not ps.ui.terbuka and not ps.sibuk, "%s bisa ditutup" % PusatKampung.TEMPAT[panel_ke]["nama"])
				panel_ke += 1
				waktu = 0.0
		4:
			if not ps.sibuk:
				cek(absf(main.karakter.global_position.y - ps.titik[6].y) < 1.5, "murid tetap berada di permukaan kampung")
				ps._lihat_peta()
				langkah = 5
				waktu = 0.0
		5:
			main.layar.stik_arah = Vector2.ZERO
			if not ps.sibuk:
				cek(Petualangan.muat().pernah("kampung.peta") and waktu > 15.0, "adegan peta tua dan penutup diputar sampai habis (%.0f detik)" % waktu)
				ps._lihat_peta()
				cek(ps.adegan.tombol != null, "adegan yang sudah ditonton bisa dilewati")
				ps.adegan.lewati()
				langkah = 6
				waktu = 0.0
			elif waktu > 60.0:
				cek(false, "adegan peta selesai")
				return _akhiri()
		6:
			if waktu > 1.0:
				cek(not ps.sibuk and main.layar.kanvas.visible, "kendali kembali setelah adegan dilewati")
				ps._pilih_karakter("arka")
				langkah = 7
				waktu = 0.0
		7:
			if waktu > 3.0:
				cek(ps.aktif and main.sheet_pemain == "arka" and Petualangan.muat().karakter == "arka", "bengkel mengganti penjelajah dan kembali ke kampung")
				ps._pergi("gua")
				langkah = 8
				waktu = 0.0
		8:
			for n in main.get_children():
				if n is PilihJalur and not n.is_queued_for_deletion():
					jalur_ditanya += 1
					(n as PilihJalur).pilih(JalurEkspedisi.kini)
			if waktu > 6.0:
				cek(jalur_ditanya == 1, "papan perjalanan menanyakan jalur sebelum mengulang bab")
				cek(not ps.aktif and not ps.visible and main.bab_gua.aktif and main.bab_gua.misi == 0, "papan perjalanan membuka Bab 6 dari awal")
				cek(Petualangan.muat().babak == "kampung", "mengulang bab tidak menurunkan simpanan")
				main._bersihkan_balapan()
				main.buka_bab("balap")
				cek(main.kamera.intro_berjalan() and main.hud.tombol_petualangan.text == Istilah.PENUTUP, "lapangan memulai balapan dan tombol akhirnya kembali ke kampung")
				main._bersihkan_balapan()
				main.buka_bab("ulang_sungai")
				langkah = 9
				waktu = 0.0
		9:
			if waktu > 4.0:
				cek(main.balap_sungai.tahap != "mati", "dermaga memulai balap perahu")
				main._bersihkan_balapan()
				main._tampil_menu()
				cek(main.menu.tombol_lanjut.text.contains(Istilah.KAMPUNG), "menu menawarkan kembali ke kampung")
				sumber["pulang.pulau"] = 20
				_tulis({"babak": "jantung", "karakter": "bayu", "xp_dasar": 0, "xp_sumber": sumber})
				_muat_ulang()
				langkah = 10
		10:
			if waktu > 0.2 and waktu < 0.2 + dt * 1.5:
				main.lanjutkan_petualangan()
			if waktu > 4.0:
				cek(main.pulang.tahap == "kapal", "simpanan melanjutkan perjalanan pulang dari kapal")
				main._bersihkan_balapan()
				main._tampil_menu()
				cek(not main.pulang.aktif and not main.pelayaran.ombak.visible and main.pelayaran.awak["kapten"]["node"].visible, "keluar ke menu memulihkan kapal")
				return _akhiri()
	return false

func _mainkan(pl: Kepulangan) -> void:
	if pl.tahap != tahap_lalu:
		print("TAHAP %s pada %.1f detik" % [pl.tahap, total])
		tahap_lalu = pl.tahap
		macet = 0.0
	if pl.sibuk or not pl.aktif:
		main.layar.stik_arah = Vector2.ZERO
		if pl.ui != null and pl.ui.terbuka:
			pl.ui.tutup_panel()
		return
	match pl.tahap:
		"pulau":
			if pl.diambil < pl.barang.size():
				_tuju(pl.barang[pl.diambil].global_position)
			elif main.layar.aksi_teks != "":
				_tekan()
			else:
				var pu: PulauMisteri = main.lingkungan.pulau
				if Kepulangan._datar(main.karakter.global_position, pu.dermaga_awal) < 2.0:
					di_dermaga = true
				_tuju(pu.turun if di_dermaga else pu.dermaga_awal)
		"kapal":
			cek_kapal(pl)
			if pl.catatan_dibaca:
				main.layar.stik_arah = Vector2.ZERO
			elif main.layar.aksi_teks != "":
				_tekan()
			else:
				_tuju(main.pelayaran.kapal.titik(Kepulangan.MEJA + Vector3(1.9, 0, 0.6)))
		"dermaga":
			if main.layar.aksi_teks != "":
				_tekan()
			else:
				_tuju(main.kart.global_position)
		"jalan":
			var k: KartController = main.kart
			var i: int = pl.idx_kart
			var ke: Vector3 = main.trek.titik[(i + 9) % main.trek.jumlah] - k.global_position
			var maju := Vector3(-sin(k.heading), 0, -cos(k.heading))
			k.kontrol.touch_throttle = 1.0
			k.kontrol.touch_steer = clampf(maju.cross(ke.normalized()).y * -3.0, -1.0, 1.0)
			kart_kencang = maxf(kart_kencang, k.kecepatan)

func cek_kapal(pl: Kepulangan) -> void:
	if not main.pelayaran.kapal.di_atas_kapal(main.karakter.global_position) and pl.waktu > 1.0:
		cek(false, "murid tetap di atas kapal")
