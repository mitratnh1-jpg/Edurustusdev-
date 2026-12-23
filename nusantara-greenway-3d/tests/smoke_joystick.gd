extends SceneTree

const KIRI := Vector2(200, 480)

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var macet := 0.0
var macet_terlama := 0.0
var arah := 1.0
var titik_dek := Vector3.ZERO
var geser_awal := 0.0
var diberi_tahu := false

func _initialize() -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	var p := Petualangan.new()
	p.babak = "sungai"
	p.karakter = "rutu"
	p.artefak = ["kapal_navigasi", "kapal_layar", "kapal_muatan"]
	for t: String in ["laut.badai", "laut.palka", "laut.gulung", "laut.kemudi"]:
		p.catat_adegan(t)
	p.simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func sentuh(indeks: int, p: Vector2, tekan: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = indeks
	e.position = p
	e.pressed = tekan
	root.push_input(e, true)

func seret(indeks: int, p: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = indeks
	e.position = p
	root.push_input(e, true)

func _berikut() -> void:
	tahap += 1
	waktu = 0.0

func _physics_process(dt: float) -> bool:
	frame += 1
	waktu += dt
	if frame == 5:
		root.size = Vector2i(1280, 720)
		main.lanjutkan_petualangan()
	var v: Pelayaran = main.pelayaran
	var l: LayarJalan = main.layar
	if frame > 6000:
		cek(false, "uji selesai tepat waktu (tahap %d)" % tahap)
		return true
	match tahap:
		0:
			if v != null and v.tahap == "jelajah" and l != null and main.karakter != null and waktu > 1.0:
				_berikut()
		1:
			sentuh(0, KIRI, true)
			seret(0, KIRI + Vector2(0, -l.jari_stik()))
			cek(l.stik_arah.y < -0.9, "stik jalan aktif")
			v._tanya("apung", "Uji")
			cek(paused, "soal menjeda permainan")
			cek(l.stik_jari == -1 and l.stik_arah == Vector2.ZERO, "stik dilepas saat permainan dijeda")
			sentuh(0, KIRI + Vector2(0, -l.jari_stik()), false)
			_berikut()
		2:
			if waktu > 0.3 or not paused:
				v.panel._pilih(int(v.panel.soal["benar"]))
				v.panel._lanjut()
				paused = false
				_berikut()
		3:
			if waktu > 0.2:
				cek(l.arah_gerak() == Vector2.ZERO, "setelah soal, murid tidak berjalan sendiri")
				sentuh(0, KIRI, true)
				seret(0, KIRI + Vector2(l.jari_stik(), 0))
				cek(l.stik_jari == 0 and l.stik_arah.x > 0.9, "stik langsung bisa dipakai lagi setelah soal")
				l.panel_akhir.visible = true
				sentuh(0, KIRI, false)
				cek(l.stik_jari == -1 and l.stik_arah == Vector2.ZERO, "jari yang diangkat saat panel hasil terbuka tetap tercatat")
				l.panel_akhir.visible = false
				_berikut()
		4:
			sentuh(0, KIRI, true)
			seret(0, KIRI + Vector2(l.jari_stik(), 0))
			l.lepas_sentuhan()
			sentuh(0, KIRI, true)
			seret(0, KIRI + Vector2(-l.jari_stik(), 0))
			cek(l.stik_arah.x < -0.9, "sentuhan baru memakai titik pusat baru")
			sentuh(0, KIRI, false)
			sentuh(0, KIRI, true)
			seret(0, KIRI + Vector2(l.jari_stik(), 0))
			l.notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
			cek(l.stik_jari == -1 and l.stik_arah == Vector2.ZERO, "stik dilepas saat pindah aplikasi")
			_berikut()
		5:
			v.pemain.tempatkan(v.kapal.titik(KapalPinisi.KEMUDI + Vector3(0, 0.15, -0.85)), v.kapal.yaw())
			v.jarak = v.panjang - 330.0
			_berikut()
		6:
			if waktu > 0.3:
				v.kemudi.pegang()
				sentuh(0, KIRI, true)
				_berikut()
		7:
			if v.tahap != "jelajah":
				cek(false, "kapal sempat merapat sebelum tiba (terlama melawan stik %.1f detik)" % macet_terlama)
				return true
			if not v.kemudi.dipegang:
				cek(v.panjang - v.jarak > 60.0, "kapten mengambil alih kemudi sebelum batas geser menyempit (sisa %d m)" % int(v.panjang - v.jarak))
				cek(macet_terlama < 0.6, "selama memegang kemudi, kapal selalu mengikuti stik (terlama melawan %.1f detik)" % macet_terlama)
				cek(not l.tanpa_lompat and not v.pemain.terkunci, "kontrol jalan kaki kembali normal")
				cek(l.teks_spanduk.text == "Kapten Daeng", "murid diberi tahu bahwa kapten merapatkan kapal")
				cek(l.stik_jari == -1, "stik kemudi tidak terbawa menjadi stik jalan")
				cek(not v.kemudi.boleh(), "kemudi tidak bisa dipegang lagi saat merapat")
				geser_awal = absf(v.geser)
				_berikut()
				return false
			if int(waktu / 3.0) % 2 == 0:
				arah = 1.0
			else:
				arah = -1.0
			seret(0, KIRI + Vector2(l.jari_stik() * arah, 0))
			var salah := v.laju_geser * arah < 0.3 and absf(v.geser) < KemudiKapal.BATAS - 0.5
			macet = macet + dt if salah and fmod(waktu, 3.0) > 1.2 else 0.0
			macet_terlama = maxf(macet_terlama, macet)
		8:
			if waktu > 1.0 and waktu < 1.0 + dt * 1.5:
				sentuh(1, KIRI, true)
				seret(1, KIRI + Vector2(0, 90))
				titik_dek = v.kapal.badan.global_transform.affine_inverse() * main.karakter.global_position
			if waktu > 2.6 and waktu < 2.6 + dt * 1.5:
				var kini: Vector3 = v.kapal.badan.global_transform.affine_inverse() * main.karakter.global_position
				var pindah := Vector2(kini.x - titik_dek.x, kini.z - titik_dek.z).length()
				cek(pindah > 1.2, "murid bisa berjalan di dek saat kapal merapat, tidak tertahan tiang kemudi (%.1f m)" % pindah)
				sentuh(1, KIRI, false)
			if v.tahap == "tiba":
				cek(absf(v.geser) < 1.0, "kapal lurus ke dermaga saat tiba (geser %.1f dari %.1f)" % [v.geser, geser_awal])
				cek(waktu < 45.0, "merapat tidak lama (%.0f detik)" % waktu)
				print("SELESAI gagal=%d" % gagal)
				return true
	return false
