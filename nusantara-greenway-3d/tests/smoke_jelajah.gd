extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var indeks := 0
var kuis_dijawab := 0
var y_maks := -INF
var sorot_terlihat := false
var keluar_maks := 0.0

func _initialize() -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _arahkan(sasaran: Vector3) -> void:
	var k: KarakterJalan = main.karakter
	var d := sasaran - k.global_position
	d.y = 0.0
	if d.length() < 0.05:
		main.layar.stik_arah = Vector2.ZERO
		return
	d = d.normalized()
	main.kamera_jalan.yaw = atan2(-d.x, -d.z)
	main.kamera_jalan.tunda_ikut = 1.0
	k.yaw_kamera = main.kamera_jalan.yaw
	main.layar.stik_arah = Vector2(0, -1)

func _jawab_kuis() -> void:
	var j: JelajahCandi = main.jelajah
	if j.panel != null and j.panel.visible:
		sorot_terlihat = sorot_terlihat or main.kamera_jalan.sorotan
		if j.panel.aktif:
			j.panel._pilih(int(j.panel.soal["benar"]))
		else:
			j.panel._lanjut()
			kuis_dijawab += 1

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
		var j: JelajahCandi = main.jelajah
		cek(j != null and j.profil.size() == JelajahCandi.JUMLAH_TERAS + 3, "tangga candi dirancang dari kaki bukit sampai puncak")
		cek(j.jalan.size() > 10, "jalan setapak gerbang ke tangga candi dibangun")
		cek(j.titik.size() == 4, "empat titik jelajah")
		var curam := 0.0
		for k in j.profil.size() - 1:
			var a: Vector2 = j.profil[k]
			var b: Vector2 = j.profil[k + 1]
			curam = maxf(curam, rad_to_deg(atan2(b.y - a.y, a.x - b.x)))
		cek(curam < 45.0, "kemiringan tangga paling curam %.1f derajat bisa didaki" % curam)
	if frame == 30:
		main.rintangan_aktif = false
		main.mulai_petualangan()
	if tahap == 0 and main.karakter != null and main.karakter.is_physics_processing() and not main.karakter.terkunci:
		var g: Vector3 = main.jalur.rancangan["gerbang"]
		main.karakter.global_position = g + Vector3.UP * 0.5
		tahap = 1
	if tahap == 1:
		if main.jelajah.aktif:
			cek(main.karakter.batas == main.jelajah.batasi, "batas gerak pindah ke kawasan candi")
			tahap = 2
			waktu = 0.0
			indeks = 0
	if tahap == 2:
		waktu += dt
		_jawab_kuis()
		var k: KarakterJalan = main.karakter
		var j: JelajahCandi = main.jelajah
		var rute: Array[Vector3] = []
		for q in j.jalan:
			rute.append(q)
		for p in j.profil:
			rute.append(j.titik_sumbu(p.x - 0.4, p.y))
		if indeks < rute.size() and Vector2(rute[indeks].x - k.global_position.x, rute[indeks].z - k.global_position.z).length() < 1.2:
			indeks += 1
		if indeks < rute.size():
			_arahkan(rute[indeks])
		else:
			main.layar.stik_arah = Vector2.ZERO
		y_maks = maxf(y_maks, k.global_position.y)
		keluar_maks = maxf(keluar_maks, Vector2(k.global_position.x - j.c.x, k.global_position.z - j.c.z).length() - JelajahCandi.JARI_AREA if j._jepit_jalan(k.global_position) != k.global_position else 0.0)
		if indeks >= rute.size() and j.jumlah_selesai() >= 2:
			cek(y_maks > j.y_atas + 2.5, "karakter mendaki tangga sampai teras puncak (y %.1f dari %.1f)" % [y_maks, j.y_atas + 3.0])
			cek(j.titik[2]["selesai"] and j.titik[3]["selesai"], "titik stupa berterawang dan stupa induk diperiksa saat mendaki")
			cek(sorot_terlihat, "kamera menyorot titik saat kuis")
			cek(kuis_dijawab >= 2, "kuis dari bank soal muncul di titik jelajah")
			cek(keluar_maks < 0.6, "pemain tetap di kawasan candi (lewat %.2f m)" % keluar_maks)
			cek(waktu < 90.0, "jalan dari gerbang ke puncak dalam %.1f detik" % waktu)
			tahap = 3
			waktu = 0.0
			indeks = 0
		if waktu > 140.0:
			cek(false, "mendaki candi (indeks %d dari %d, posisi %s)" % [indeks, rute.size(), k.global_position])
			tahap = 9
	if tahap == 3:
		waktu += dt
		_jawab_kuis()
		var j: JelajahCandi = main.jelajah
		var k: KarakterJalan = main.karakter
		if not j.sibuk and indeks < 2 and not j.titik[indeks]["selesai"]:
			k.global_position = (j.titik[indeks]["pos"] as Vector3) + Vector3.UP * 0.4
			k.velocity = Vector3.ZERO
		if indeks < 2 and j.titik[indeks]["selesai"]:
			cek(k.global_position.y > (j.titik[indeks]["pos"] as Vector3).y - 0.5, "titik %d berada di lantai teras yang bisa dipijak" % (indeks + 1))
			indeks += 1
		if j.tamat:
			var p := Petualangan.muat()
			cek(p.babak == "dermaga", "babak candi selesai dan progres maju ke dermaga")
			cek(p.xp >= Petualangan.XP_MISI + 4 * Petualangan.XP_BENDA + 100, "XP jelajah tersimpan (%d)" % p.xp)
			cek(not j.penanda[0].visible and not j.penanda[3].visible, "penanda hilang setelah diperiksa")
			tahap = 4
			waktu = 0.0
		if waktu > 40.0:
			cek(false, "titik relief diperiksa")
			tahap = 9
	if tahap == 4:
		waktu += dt
		if waktu > 4.5:
			cek(main.layar.panel_akhir.visible, "panel babak berikutnya tampil setelah candi selesai")
			tahap = 9
	if tahap == 9:
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
	return false
