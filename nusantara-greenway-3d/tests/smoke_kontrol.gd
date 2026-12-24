extends SceneTree

const Alat := preload("res://tests/alat_soal.gd")

const SANDINGAN := {
	"balap": ["umum"], "jalan": ["umum"], "perahu": ["jalan", "umum"], "adegan": ["umum"], "menu": ["umum"],
}
const BERBAGI := ["perahu_gas", "perahu_rem"]

var main: Node3D
var gagal := 0
var bingkai := 0

func jari(ly: LayarJalan, i: int, p: Vector2, tekan: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = i
	e.position = p
	e.pressed = tekan
	ly._input(e)

func geser_jari(ly: LayarJalan, i: int, p: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = i
	e.position = p
	ly._input(e)

func _initialize() -> void:
	Petualangan.mulai_baru()
	Petualangan.muat().catat_adegan("kendali.kart")
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	_jalankan()

func _process(_dt: float) -> bool:
	bingkai += 1
	if bingkai > 6000:
		print("GAGAL uji berhenti di tengah")
		quit(1)
	return false

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func jeda(n: int) -> void:
	for _i in n:
		await process_frame

func tombol(kode: JoyButton, tekan: bool) -> void:
	var e := InputEventJoypadButton.new()
	e.button_index = kode
	e.pressed = tekan
	e.pressure = 1.0 if tekan else 0.0
	Input.parse_input_event(e)

func sumbu(kode: JoyAxis, nilai: float) -> void:
	var e := InputEventJoypadMotion.new()
	e.axis = kode
	e.axis_value = nilai
	Input.parse_input_event(e)

func ketuk(kode: JoyButton) -> void:
	tombol(kode, true)
	await jeda(4)
	tombol(kode, false)
	await jeda(4)

func papan(kode: Key, tekan: bool) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = kode
	e.keycode = kode
	e.pressed = tekan
	Input.parse_input_event(e)

func sentuh() -> void:
	var e := InputEventScreenTouch.new()
	e.position = Vector2(4, 300)
	e.pressed = true
	Input.parse_input_event(e)
	await jeda(2)
	e = e.duplicate()
	e.pressed = false
	Input.parse_input_event(e)
	await jeda(2)

func fokus() -> Control:
	return root.gui_get_focus_owner()

func _audit() -> void:
	var masalah: Array[String] = []
	for konteks: String in PetaTombol.KONTEKS:
		for aksi: String in PetaTombol.KONTEKS[konteks]:
			var evs := InputMap.action_get_events(aksi)
			if not evs.any(func(e: InputEvent) -> bool: return e is InputEventKey):
				masalah.append(aksi + " tanpa papan ketik")
			if not evs.any(func(e: InputEvent) -> bool: return e is InputEventJoypadButton or e is InputEventJoypadMotion):
				masalah.append(aksi + " tanpa gamepad")
			for lain: String in PetaTombol.KONTEKS:
				if lain != konteks and not (SANDINGAN[konteks] as Array).has(lain) if SANDINGAN.has(konteks) else lain != konteks:
					continue
				for aksi2: String in PetaTombol.KONTEKS[lain]:
					if aksi2 == aksi or BERBAGI.has(aksi) or BERBAGI.has(aksi2):
						continue
					for a in evs:
						for b in InputMap.action_get_events(aksi2):
							if a.is_match(b, true):
								masalah.append("%s dan %s berbagi %s" % [aksi, aksi2, a.as_text()])
	cek(masalah.is_empty(), "setiap aksi punya papan ketik dan gamepad tanpa bentrok %s" % str(masalah))

func _jalankan() -> void:
	await jeda(5)
	_audit()
	var menu: MenuKarakter = main.menu
	cek(menu.kartu.size() == 6, "enam pilihan karakter")
	cek(PengawasInput.sibuk(), "menu memegang fokus kontrol")
	await jeda(30)
	await ketuk(JOY_BUTTON_DPAD_RIGHT)
	cek(PengawasInput.alat == PengawasInput.Alat.GAMEPAD, "gamepad dikenali")
	cek(fokus() == menu.kartu[0], "tekan arah pertama memberi fokus kartu pertama")
	await ketuk(JOY_BUTTON_DPAD_RIGHT)
	cek(fokus() == menu.kartu[1], "arah kanan pindah ke kartu kedua")
	await sentuh()
	cek(fokus() == null, "sentuhan menghilangkan bingkai fokus")
	menu.tombol_kerudung.button_pressed = true
	cek(menu.potret["tari"].texture == DaftarKarakter.potret("tari_k") and menu.potret["rutu"].texture == DaftarKarakter.potret("rutu"), "sakelar kerudung mengganti potret murid perempuan saja")
	menu.tombol_kerudung.button_pressed = false
	await ketuk(JOY_BUTTON_DPAD_LEFT)
	await ketuk(JOY_BUTTON_DPAD_LEFT)
	await jeda(30)
	await ketuk(JOY_BUTTON_A)
	await jeda(5)
	var pilihan := main.find_children("*", "PilihJalur", true, false)
	cek(pilihan.size() == 1 and main.menu != null, "tombol A memilih karakter lalu membuka pilihan jalur")
	await ketuk(JOY_BUTTON_DPAD_RIGHT)
	cek(fokus() == pilihan[0].kartu[2] or fokus() == pilihan[0].kartu[1], "kartu jalur bisa difokus dengan gamepad")
	while fokus() != pilihan[0].kartu[1]:
		await ketuk(JOY_BUTTON_DPAD_LEFT)
	await ketuk(JOY_BUTTON_A)
	await jeda(5)
	cek(JalurEkspedisi.kini == JalurEkspedisi.PENJELAJAH and Petualangan.muat().jalur == JalurEkspedisi.PENJELAJAH, "jalur yang dipilih tersimpan")
	cek(main.menu == null and main.kart != null, "memilih jalur memulai balapan")
	cek(not PengawasInput.sibuk(), "kontrol kembali ke permainan")
	cek(is_instance_valid(main.adegan_intro) and main.adegan_intro.tombol.visible, "adegan pembuka punya tombol Lewati")
	cek(main.adegan_intro.tombol.text.contains("(B)"), "tombol Lewati menyebut tombol gamepad: %s" % main.adegan_intro.tombol.text)
	await ketuk(JOY_BUTTON_B)
	await jeda(3)
	cek(not main.kamera.intro_berjalan() and not is_instance_valid(main.adegan_intro), "adegan pembuka dilewati dengan B")
	await jeda(230)
	sumbu(JOY_AXIS_TRIGGER_RIGHT, 1.0)
	sumbu(JOY_AXIS_LEFT_X, 0.6)
	await jeda(40)
	var k: KartController = main.kart
	cek(k.kontrol.throttle > 0.95, "RT menekan gas (%.2f)" % k.kontrol.throttle)
	cek(k.kontrol.steer > 0.2 and k.kontrol.steer < 0.6, "stik setengah membelok sebagian (%.2f)" % k.kontrol.steer)
	cek(k.kecepatan > 1.0, "kart maju dengan gamepad (%.1f)" % k.kecepatan)
	sumbu(JOY_AXIS_TRIGGER_RIGHT, 0.0)
	sumbu(JOY_AXIS_LEFT_X, 0.0)
	sumbu(JOY_AXIS_TRIGGER_LEFT, 1.0)
	await jeda(4)
	cek(k.kontrol.brake > 0.95 and k.kontrol.throttle == 0.0 and k.kontrol.steer == 0.0, "LT mengerem dan stik lepas kembali nol")
	sumbu(JOY_AXIS_TRIGGER_LEFT, 0.0)
	await ketuk(JOY_BUTTON_START)
	await jeda(3)
	cek(main.sentuh.panel.visible and fokus() == main.sentuh.tombol_jeda, "Start membuka pengaturan dengan fokus")
	await ketuk(JOY_BUTTON_DPAD_DOWN)
	cek(fokus() != null and fokus() == main.sentuh.tombol_grafik, "arah bawah pindah di pengaturan")
	await ketuk(JOY_BUTTON_B)
	await jeda(3)
	cek(not main.sentuh.panel.visible and not PengawasInput.sibuk(), "B menutup pengaturan")
	for cara in ["papan", "gamepad", "sentuh"]:
		await jeda(70)
		var tujuan := 120
		main.race.pemain().idx = tujuan
		k.global_position = main.trek.titik[tujuan] + main.trek.kanan(tujuan) * 5.0 + Vector3.UP
		k.heading += 2.0
		await jeda(3)
		if cara == "papan":
			papan(KEY_R, true)
			await jeda(2)
			papan(KEY_R, false)
			await jeda(2)
		elif cara == "gamepad":
			await ketuk(JOY_BUTTON_Y)
		else:
			main.sentuh._buka_atur()
			cek(main.sentuh.tombol_pulih.visible, "tombol kembali ke lintasan tampil saat balapan")
			main.sentuh.tombol_pulih.pressed.emit()
			await jeda(2)
		var maju: Vector3 = main.trek.teruskan(main.race.pemain().idx)
		var jauh: float = k.global_position.distance_to(main.trek.titik[main.race.pemain().idx])
		cek(absi(main.race.pemain().idx - tujuan) < 6 and jauh < 2.5 and Vector3(-sin(k.heading), 0, -cos(k.heading)).dot(maju) > 0.9, "kembali ke lintasan lewat %s (%.1f m dari tengah)" % [cara, jauh])
	await _uji_jeda("balapan")
	var kuis: KuisBalap = main.kuis
	kuis.panel.tampil({"tanya": "2 + 2 = ?", "pilihan": ["3", "4", "5", "6"], "benar": 3, "penjelasan": "Uji.", "petunjuk": "Hitung."}, "Uji")
	await jeda(4)
	cek(fokus() == kuis.panel.tombol[0], "soal membuka fokus ke pilihan pertama")
	tombol(JOY_BUTTON_A, true)
	await jeda(3)
	tombol(JOY_BUTTON_A, false)
	await jeda(3)
	cek(kuis.panel.aktif and kuis.panel.salah_kali == 0, "A yang masih tertahan saat soal muncul tidak langsung menjawab")
	await jeda(30)
	await ketuk(JOY_BUTTON_A)
	cek(kuis.panel.salah_kali == 1 and fokus() == kuis.panel.tombol_lanjut, "jawaban salah memindah fokus ke Periksa konsep dasar")
	await jeda(30)
	await ketuk(JOY_BUTTON_A)
	cek(kuis.panel.tahap == "prasyarat" and fokus() == kuis.panel.tombol[0], "A membuka soal prasyarat dengan fokus di pilihan pertama")
	Alat.tuntaskan_bantuan(kuis.panel)
	await jeda(4)
	var tujuan_benar := kuis.panel.urutan.find(3)
	if tujuan_benar % 2 == 1:
		await ketuk(JOY_BUTTON_DPAD_RIGHT)
	if tujuan_benar >= 2:
		await ketuk(JOY_BUTTON_DPAD_DOWN)
	cek(fokus() == kuis.panel.tombol[tujuan_benar], "D-pad mencapai pilihan benar setelah diacak")
	await ketuk(JOY_BUTTON_A)
	cek(not kuis.panel.aktif and fokus() == kuis.panel.tombol_lanjut, "jawaban benar memberi fokus tombol Lanjut")
	await jeda(30)
	await ketuk(JOY_BUTTON_A)
	cek(not kuis.panel.visible and not paused, "A menutup soal dan permainan lanjut")
	await _uji_jalan()
	await _uji_adegan()
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)

func _uji_jalan() -> void:
	main.rintangan_aktif = false
	main.mulai_petualangan()
	var tunggu := 0
	while (main.karakter == null or main.karakter.terkunci or not main.karakter.is_physics_processing()) and tunggu < 600:
		tunggu += 1
		await process_frame
	var p: KarakterJalan = main.karakter
	await jeda(40)
	var awal := p.global_position
	sumbu(JOY_AXIS_LEFT_Y, -1.0)
	await jeda(60)
	sumbu(JOY_AXIS_LEFT_Y, 0.0)
	cek(p.global_position.distance_to(awal) > 2.0, "stik kiri menjalankan karakter (%.1f m)" % p.global_position.distance_to(awal))
	await jeda(40)
	var y := p.global_position.y
	tombol(JOY_BUTTON_A, true)
	await jeda(12)
	cek(p.global_position.y > y + 0.4, "A melompat")
	tombol(JOY_BUTTON_A, false)
	await jeda(50)
	await _uji_jeda("jalan kaki")
	var yaw: float = main.kamera_jalan.yaw
	sumbu(JOY_AXIS_RIGHT_X, 1.0)
	await jeda(20)
	sumbu(JOY_AXIS_RIGHT_X, 0.0)
	cek(absf(angle_difference(yaw, main.kamera_jalan.yaw)) > 0.2, "stik kanan memutar kamera")
	var naik: float = main.kamera_jalan.pitch
	sumbu(JOY_AXIS_RIGHT_Y, 1.0)
	await jeda(20)
	sumbu(JOY_AXIS_RIGHT_Y, 0.0)
	cek(absf(naik - main.kamera_jalan.pitch) > 0.05, "stik kanan mengangkat atau menurunkan kamera (%.2f ke %.2f)" % [naik, main.kamera_jalan.pitch])
	var aksi := [0]
	main.layar.atur_aksi("UJI")
	main.layar.aksi_ditekan.connect(func() -> void: aksi[0] += 1)
	await jeda(2)
	main.layar.atur_aksi("UJI")
	tombol(JOY_BUTTON_X, true)
	await jeda(3)
	tombol(JOY_BUTTON_X, false)
	cek(aksi[0] == 1, "X menjalankan tombol aksi (%d)" % aksi[0])
	main.layar.tanpa_lompat = true
	sumbu(JOY_AXIS_TRIGGER_RIGHT, 1.0)
	await jeda(3)
	cek(main.layar.arah_tombol().y < -0.9, "RT menjadi gas perahu")
	sumbu(JOY_AXIS_TRIGGER_RIGHT, 0.0)
	papan(KEY_W, true)
	await jeda(3)
	cek(main.layar.arah_tombol().y < -0.9 and PengawasInput.alat == PengawasInput.Alat.PAPAN, "W tetap menjadi gas perahu")
	papan(KEY_W, false)
	await jeda(3)
	var ly: LayarJalan = main.layar
	jari(ly, 5, ly.posisi_lompat(), true)
	jari(ly, 6, Vector2(180.0, 420.0), true)
	geser_jari(ly, 6, Vector2(180.0 + ly.jari_stik(), 420.0 - ly.jari_stik()))
	cek(ly.arah_gerak().y < -0.9 and ly.arah_gerak().x > 0.6, "tombol GAS dan stik bisa bersamaan")
	jari(ly, 5, ly.posisi_lompat(), false)
	cek(absf(ly.arah_gerak().y) < 0.05, "tanpa tombol GAS perahu tidak melaju walau stik didorong ke atas")
	jari(ly, 5, ly.posisi_rem(), true)
	cek(ly.arah_gerak().y > 0.9, "tombol REM memperlambat perahu")
	jari(ly, 5, ly.posisi_rem(), false)
	jari(ly, 6, Vector2(180.0, 420.0), false)
	main.layar.tanpa_lompat = false
	p.lakukan("tersandung")
	await jeda(12)
	cek(p.kuat_gerak() > 0.8, "gerak tersandung berjalan")
	await jeda(60)
	cek(p.gerak == "" and p.kuat_gerak() == 0.0, "gerak tersandung selesai dan kembali biasa")
	main.layar.tampil_akhir("[center]Uji[/center]")
	await jeda(30)
	await ketuk(JOY_BUTTON_DPAD_DOWN)
	cek(PengawasInput.sibuk() and main.layar.panel_akhir.is_ancestor_of(fokus()), "panel akhir babak bisa dipakai dengan gamepad")
	main.layar.panel_akhir.visible = false
	await jeda(3)

func _uji_jeda(saat: String) -> void:
	var sn: TouchControls = main.sentuh
	var jalan_kaki := saat != "balapan"
	var tubuh: Node3D = main.karakter if jalan_kaki else main.kart
	for cara in ["sentuh", "B", "Start"]:
		sn.buka_lewat_tombol()
		await jeda(14)
		cek(sn.tombol_jeda.visible and sn.tombol_pulih.visible != jalan_kaki, "%s: tombol Jeda ada, tombol kembali ke lintasan hanya saat balapan" % saat)
		sn.tombol_jeda.pressed.emit()
		await jeda(3)
		if jalan_kaki:
			sumbu(JOY_AXIS_LEFT_Y, -1.0)
		var awal := tubuh.global_position
		await jeda(40)
		sumbu(JOY_AXIS_LEFT_Y, 0.0)
		cek(paused and Engine.time_scale == 0.0 and sn.layar_jeda.visible and not sn.panel.visible and tubuh.global_position.distance_to(awal) < 0.001, "%s: Jeda menghentikan permainan" % saat)
		if cara == "sentuh":
			sn.layar_jeda.tombol.pressed.emit()
		else:
			await ketuk(JOY_BUTTON_B if cara == "B" else JOY_BUTTON_START)
		await jeda(3)
		cek(not paused and Engine.time_scale == 1.0 and not sn.layar_jeda.visible and not PengawasInput.sibuk(), "%s: permainan lanjut lagi lewat %s" % [saat, cara])
		await jeda(30)

func _uji_adegan() -> void:
	var p: KarakterJalan = main.karakter
	var j: JelajahCandi = main.jelajah
	var pt: Petualangan = main.petualangan
	if not j.aktif:
		j.mulai(p, main.kamera_jalan, main.layar, pt, main.suara)
		await jeda(3)
	cek(not pt.pernah("candi.titik0"), "adegan titik pertama belum pernah ditonton")
	j.periksa(0)
	await jeda(5)
	var a := j.find_children("*", "Adegan", true, false)
	a = j.get_children().filter(func(n: Node) -> bool: return n is Adegan)
	cek(a.size() == 1 and (a[0] as Adegan).tombol == null, "tontonan pertama tanpa tombol Lewati")
	cek(p.gerak == "tunjuk", "murid menunjuk temuan")
	var n := 0
	while not j.panel.visible and n < 400:
		n += 1
		await process_frame
	cek(n > 150, "adegan pertama berjalan utuh (%d bingkai)" % n)
	cek(pt.pernah("candi.titik0") and Petualangan.muat().pernah("candi.titik0"), "adegan yang sudah ditonton tersimpan")
	j.panel._pilih(int(j.panel.soal["benar"]))
	j.panel._lanjut()
	await jeda(30)
	cek(not p.terkunci, "kontrol kembali setelah adegan")
	j.titik[0]["selesai"] = false
	j.periksa(0)
	await jeda(10)
	a = j.get_children().filter(func(x: Node) -> bool: return x is Adegan)
	cek(a.size() == 1 and (a[0] as Adegan).tombol != null and (a[0] as Adegan).tombol.visible, "tontonan kedua punya tombol Lewati")
	await ketuk(JOY_BUTTON_B)
	await jeda(3)
	cek(j.panel.visible, "Lewati langsung membuka soal")
	cek(main.kamera_jalan.global_transform.origin.distance_to(main.kamera_jalan.paku.origin) < 0.01, "kamera tepat di posisi akhir adegan")
	j.panel._pilih(int(j.panel.soal["benar"]))
	j.panel._lanjut()
	await jeda(30)
	cek(not p.terkunci and not PengawasInput.sibuk(), "kontrol kembali setelah adegan dilewati")
	var lama := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	lama.store_string(JSON.stringify({"babak": "candi", "xp": 5, "karakter": "kira"}))
	lama.close()
	var q := Petualangan.muat()
	cek(q.adegan.is_empty() and q.xp == 5 and q.karakter == "kira", "simpanan lama tanpa daftar adegan tetap terbaca")
