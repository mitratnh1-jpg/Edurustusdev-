extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var jalan := false

func _initialize() -> void:
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "laut", "xp": 120, "koin": 0, "artefak": [], "karakter": "rutu"}))
	f.close()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _hitungan() -> void:
	var siku := PackedVector2Array([Vector2.ZERO, Vector2(0, -40), Vector2(40, -40)])
	var b := PetaNavigasi.belokan(siku, 9.0)
	cek(absf(float(b["jarak"]) - 40.0) < 8.0 and float(b["sudut"]) > 1.2, "belokan ke kanan ditemukan %.0f m di depan" % b["jarak"])
	var p := PetaNavigasi.susun_perintah(siku, Vector2(0, -1), 9.0)
	cek(p["utama"].contains("belok kanan ke Timur") and p["sisa"] == "Sisa 80 m", "petunjuk belok: " + p["utama"])
	p = PetaNavigasi.susun_perintah(siku, Vector2(0, 1), 9.0)
	cek(p["kode"] == "putar", "membelakangi rute diminta putar balik")
	p = PetaNavigasi.susun_perintah(siku, Vector2(1, 0), 9.0)
	cek(p["kode"] == "kiri", "menghadap timur, rute ke utara: belok kiri")
	p = PetaNavigasi.susun_perintah(PackedVector2Array([Vector2.ZERO, Vector2(-60, 0)]), Vector2(-1, 0), 9.0)
	cek(p["utama"] == "Lurus ke Barat", "rute lurus menyebut mata angin")
	cek(PetaNavigasi.bulat(1840.0) == "1,8 km" and PetaNavigasi.bulat(64.0) == "60 m", "jarak ditulis m dan km dengan koma")

func _jalankan() -> void:
	jalan = true
	_hitungan()
	var peta: PetaNavigasi = main.layar.peta
	for n in 60:
		await physics_frame
	cek(peta.aktif() and peta.rute.size() > 3, "peta pulau aktif dengan rute %d titik" % peta.rute.size())
	cek(peta.rute[peta.rute.size() - 1].distance_to(PetaNavigasi.datar(main.jelajah_pulau.titik[main.jelajah_pulau._tujuan_kini(main.karakter.global_position)]["pos"])) < 0.1, "rute berakhir di tujuan")
	cek(PetaNavigasi.panjang(peta.rute) >= peta.pos.distance_to(peta.tujuan) - 0.1, "rute jalan setapak tidak lebih pendek dari garis lurus")
	var langkah := 0.0
	for i in range(1, peta.rute.size() - 2):
		langkah = maxf(langkah, peta.rute[i].distance_to(peta.rute[i + 1]))
	cek(langkah < 6.0, "rute mengikuti jalan setapak tanpa lompatan (%.1f m)" % langkah)
	cek(peta.kartu.visible and peta.teks_utama.text != "", "kartu petunjuk tampil: %s, %s" % [peta.teks_utama.text, peta.teks_sisa.text])
	for u: Vector2i in [Vector2i(1280, 576), Vector2i(915, 412), Vector2i(720, 320), Vector2i(1280, 960)]:
		root.size = u
		for n in 3:
			await process_frame
		peta.segarkan()
		await process_frame
		peta.tata()
		var r := peta.daerah_mini()
		var k := Rect2(peta.kartu.position, peta.kartu.size)
		var layar_u := root.get_visible_rect().size
		var s: float = main.layar._skala()
		var stik := Rect2(Vector2(150.0 * s, layar_u.y - 130.0 * s) - Vector2.ONE * main.layar.jari_stik(), Vector2.ONE * main.layar.jari_stik() * 2.0)
		cek(not r.intersects(stik) and not k.intersects(stik) and not r.intersects(k) and r.end.x < layar_u.x * 0.5, "peta kecil, kartu, dan stik tidak bertumpuk di %s" % u)
	root.size = Vector2i(1280, 576)
	await process_frame
	var ev := InputEventScreenTouch.new()
	ev.position = peta.daerah_mini().get_center()
	ev.pressed = true
	main.layar._input(ev)
	await process_frame
	cek(peta.terbuka() and paused and main.layar.stik_jari == -1, "sentuh peta kecil membuka peta besar dan menjeda permainan")
	var xp0: int = main.petualangan.xp
	peta.tujuan = peta.pos + Vector2(60, 0)
	peta.rute = PackedVector2Array([peta.pos, peta.tujuan])
	peta._susun_latihan()
	cek(peta.jenis == "arah" and peta.kunci == "Timur", "tujuan di kanan peta berarti Timur")
	var salah := peta.tombol.filter(func(b: Button) -> bool: return b.text != peta.kunci)
	peta._jawab(peta.tombol.find(salah[0]))
	cek(peta.saran.text.contains("coba lagi") and main.petualangan.xp == xp0, "jawaban salah memberi petunjuk dan kesempatan lagi")
	for n in 3:
		for i in 4:
			if peta.tombol[i].text == peta.kunci:
				peta._jawab(i)
				break
		await create_timer(2.0, true).timeout
	cek(main.petualangan.xp == xp0 + 75, "tiga latihan memberi 25 XP masing-masing sekali")
	peta._susun_latihan()
	cek(not peta.kisi.visible, "latihan yang sudah selesai tidak memberi XP lagi")
	peta.tutup()
	cek(not paused and not peta.terbuka(), "menutup peta melanjutkan permainan")
	main.jelajah_pulau.berhenti()
	cek(not peta.aktif(), "peta hilang saat keluar dari pulau")
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.lanjutkan_petualangan()
	if not jalan and frame > 30 and main.jelajah_pulau.aktif and main.karakter != null and not main.karakter.terkunci:
		_jalankan()
	if frame > 6000:
		print("GAGAL waktu habis")
		quit(1)
	return false
