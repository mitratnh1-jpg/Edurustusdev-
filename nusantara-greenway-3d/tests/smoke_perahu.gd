extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var laju_maks := 0.0
var oleng_maks := 0.0
var jejak_pernah := false
var keluar_sungai := -INF
var y_simpang := 0.0
var posisi_hanyut := Vector3.ZERO
var pernah_aksi_naik := false

func _initialize() -> void:
	if FileAccess.file_exists(Petualangan.BERKAS):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _arahkan_jalan(sasaran: Vector3) -> void:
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

func _arahkan_perahu(sasaran: Vector3, laju := 7.5) -> void:
	var p: Perahu = main.babak_sungai.perahu
	main.layar.stik_arah = p.arah_ke(sasaran, laju)

func _pantau() -> void:
	var b: BabakSungai = main.babak_sungai
	var p := b.perahu
	laju_maks = maxf(laju_maks, p.kecepatan.length())
	oleng_maks = maxf(oleng_maks, absf(p.oleng))
	jejak_pernah = jejak_pernah or p.jejak.emitting
	var bs := p.bingkai_sungai(p.global_position)
	var kel := absf(float(bs["lintang"])) - float(bs["lebar"]) / 2.0
	if kel > keluar_sungai and OS.has_environment("DEBUG_TEPI"):
		print("TEPI kel=%.2f i=%d f=%.2f lebar=%.1f lintang=%.2f tahap=%d pos=%s" % [kel, bs["i"], bs["f"], bs["lebar"], bs["lintang"], tahap, p.global_position])
	keluar_sungai = maxf(keluar_sungai, kel)
	y_simpang = maxf(y_simpang, absf(p.posisi_tampil().y - p.air_y))

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.rintangan_aktif = false
		main.mulai_balapan("rutu")
		var b: BabakSungai = main.babak_sungai
		var r: Dictionary = b.dermaga.rancangan
		cek(int(r["idx"]) > b.perahu.idx_min + 4, "dermaga hulu berada di hulu jembatan lengkung (idx %d > %d)" % [r["idx"], b.perahu.idx_min])
		var bs: Dictionary = b.perahu.bingkai_sungai(r["tambat"])
		cek(absf(float(bs["lintang"])) < float(bs["lebar"]) / 2.0 - 1.5, "titik tambat perahu ada di air, bukan di tepi")
		var jarak_trek := INF
		for q: Vector3 in r["jalan"]:
			jarak_trek = minf(jarak_trek, main.trek.jarak_bebas(q.x, q.z))
		cek(jarak_trek > 6.0, "jalan ke dermaga tidak memotong sirkuit (jarak terdekat %.1f m)" % jarak_trek)
		var g: Vector3 = r["gerbang"]
		var masuk: Vector3 = r["masuk"]
		var sm := masuk.cross(Vector3.UP)
		var jarak_tugu := INF
		var jl: PackedVector3Array = r["jalan"]
		for i in jl.size() - 1:
			for f in 8:
				var q := jl[i].lerp(jl[i + 1], f / 8.0)
				for s_: float in [-1.0, 1.0]:
					var tugu := g + sm * s_ * (JalurCandi.LEBAR_JALAN / 2.0 + 0.4)
					jarak_tugu = minf(jarak_tugu, Vector2(q.x - tugu.x, q.z - tugu.z).length())
		cek(jarak_tugu > 4.5, "jalan ke dermaga tidak menembus tugu gerbang candi (jarak terdekat %.1f m)" % jarak_tugu)
		cek((jl[0] - g).dot(masuk) > 4.0, "jalan ke dermaga bercabang di dalam halaman candi, setelah gerbang")
		var dalam := g + masuk * 20.0
		var tunjuk := b.dermaga.titik_penunjuk(dalam)
		cek(tunjuk.distance_to(jl[0]) < 0.5, "dari halaman candi, panah layar menunjuk ke pertigaan jalan dermaga")
		cek(b.dermaga.titik_penunjuk(jl[jl.size() / 2]).distance_to(jl[jl.size() / 2 + 2]) < 0.5, "di jalan dermaga, panah layar menunjuk ke depan")
		cek(b.perahu.process_mode == Node.PROCESS_MODE_DISABLED, "perahu tidur selama balapan")
		cek(not b.pelampung[0].visible, "pelampung tersembunyi selama balapan")
	if frame == 30:
		main.mulai_petualangan()
	if tahap == 0 and main.karakter != null and main.karakter.is_physics_processing() and not main.karakter.terkunci:
		main.jalur.pemain = null
		main.jalur.sudah_sampai = true
		main.babak_sungai.mulai(main.karakter, main.kamera_jalan, main.layar, main.petualangan, main.suara, main.jelajah.batasi)
		var r: Dictionary = main.babak_sungai.dermaga.rancangan
		main.karakter.tempatkan((r["jalan"] as PackedVector3Array)[0] + Vector3.UP * 0.5, 0.0)
		tahap = 1
		waktu = 0.0
	if tahap == 1:
		waktu += dt
		var b: BabakSungai = main.babak_sungai
		var r: Dictionary = b.dermaga.rancangan
		var jalan: PackedVector3Array = r["jalan"]
		var k: KarakterJalan = main.karakter
		var sasaran := b.dermaga.titik_naik()
		var datar := Vector2(k.global_position.x, k.global_position.z)
		var d_darat := datar.distance_to(Vector2((r["darat"] as Vector3).x, (r["darat"] as Vector3).z))
		var d_ujung := datar.distance_to(Vector2(sasaran.x, sasaran.z))
		if d_ujung > d_darat + 2.0:
			var terdekat := 0
			var jm := INF
			for i in jalan.size():
				var dd := datar.distance_to(Vector2(jalan[i].x, jalan[i].z))
				if dd < jm:
					jm = dd
					terdekat = i
			_arahkan_jalan(jalan[mini(terdekat + 2, jalan.size() - 1)] if terdekat < jalan.size() - 2 else sasaran)
		else:
			_arahkan_jalan(sasaran)
		if b.dermaga.dekat_naik(k.global_position):
			main.layar.stik_arah = Vector2.ZERO
			pernah_aksi_naik = main.layar.aksi_teks == "NAIK PERAHU"
			if pernah_aksi_naik:
				cek(true, "sampai ujung dermaga dalam %.1f s dan tombol NAIK PERAHU muncul" % waktu)
				main.layar._tekan_aksi()
				tahap = 2
				waktu = 0.0
		if OS.has_environment("DEBUG_DERMAGA") and int(waktu * 60.0) % 60 == 0:
			var info := []
			for c in k.get_slide_collision_count():
				var kol := k.get_slide_collision(c)
				info.append("%s n=%s p=%s" % [(kol.get_collider() as Node).get_path() if kol.get_collider() is Node else "?", kol.get_normal(), kol.get_position()])
			print("DBG t=%.1f pos=%s lantai=%s batas=%s %s" % [waktu, k.global_position, k.is_on_floor(), b._batasi(k.global_position + Vector3(1, 0, 0)), info])
		if waktu > (20.0 if OS.has_environment("DEBUG_DERMAGA") else 40.0):
			cek(false, "berjalan sampai dermaga (posisi %s, sasaran %s)" % [k.global_position, sasaran])
			return _akhiri()
	if tahap == 2:
		waktu += dt
		var b: BabakSungai = main.babak_sungai
		if b.tahap == "dayung":
			cek(main.karakter.tumpangan == b.perahu.kursi, "karakter duduk di kursi perahu")
			cek(not main.karakter.is_physics_processing(), "fisika jalan karakter mati saat di perahu")
			cek(main.kamera_jalan.perahu == b.perahu, "kamera mengikuti perahu")
			cek(main.layar.tanpa_lompat, "tombol LOMPAT disembunyikan saat mendayung")
			cek(main.petualangan.xp >= BabakSungai.XP_NAIK, "XP naik perahu diberikan")
			tahap = 3
			waktu = 0.0
		elif waktu > 3.0:
			cek(false, "naik perahu selesai dalam 3 detik (tahap %s)" % b.tahap)
			return _akhiri()
	if tahap == 3:
		waktu += dt
		if waktu >= 0.2 and waktu - dt < 0.2:
			var v: float = main.karakter.visual.global_position.distance_to(main.babak_sungai.perahu.kursi.global_position)
			cek(v < 0.15, "model karakter menempel di kursi (selisih %.3f m)" % v)
		_pantau()
		var b: BabakSungai = main.babak_sungai
		if b.tamat:
			cek(true, "%d pelampung dilewati dalam %.1f s" % [BabakSungai.JUMLAH_PELAMPUNG, waktu])
			cek(main.petualangan.babak == "dermaga", "babak petualangan tercatat dermaga")
			cek(laju_maks > 4.5 and laju_maks < 12.5, "laju perahu wajar (maks %.2f m/s)" % laju_maks)
			cek(oleng_maks > 0.02, "perahu miring saat berbelok/bergelombang (maks %.3f rad)" % oleng_maks)
			cek(jejak_pernah, "jejak air muncul saat melaju")
			cek(keluar_sungai < 0.0, "perahu tidak pernah naik ke tepi sungai (paling dekat %.2f m dari tepi)" % -keluar_sungai)
			cek(y_simpang < 0.4, "perahu mengapung di permukaan air (simpang %.2f m)" % y_simpang)
			main.layar.stik_arah = Vector2.ZERO
			posisi_hanyut = b.perahu.global_position
			tahap = 4
			waktu = 0.0
		else:
			_arahkan_perahu(b.posisi_pelampung(b._pelampung_berikut()))
			if waktu > 90.0:
				cek(false, "melewati pelampung dalam 90 s (dapat %d)" % b.jumlah_diambil)
				return _akhiri()
	if tahap == 4:
		waktu += dt
		main.layar.stik_arah = Vector2.ZERO
		if waktu > 4.0:
			var b: BabakSungai = main.babak_sungai
			var p := b.perahu
			var bs := p.bingkai_sungai(posisi_hanyut)
			var hulu: Vector2 = bs["hulu"]
			var geser := p.global_position - posisi_hanyut
			var hanyut := -Vector2(geser.x, geser.z).dot(hulu)
			cek(hanyut > 0.5, "perahu hanyut terbawa arus ke hilir (%.2f m dalam 4 s)" % hanyut)
			tahap = 5
			waktu = 0.0
	if tahap == 5:
		waktu += dt
		_pantau()
		var b: BabakSungai = main.babak_sungai
		var p := b.perahu
		var dt_tambat := Vector2(p.global_position.x - p.tambat.x, p.global_position.z - p.tambat.z).length()
		if b.dekat_tambat():
			main.layar.stik_arah = Vector2.ZERO
			if main.layar.aksi_teks == "TURUN":
				cek(true, "kembali ke dermaga dalam %.1f s dan tombol TURUN muncul" % waktu)
				main.layar._tekan_aksi()
				tahap = 6
				waktu = 0.0
		else:
			_arahkan_perahu(p.tambat, clampf(dt_tambat * 0.5, 1.0, 7.5))
		if waktu > 90.0:
			cek(false, "kembali ke dermaga dalam 90 s (jarak %.1f m)" % dt_tambat)
			return _akhiri()
	if tahap == 6:
		waktu += dt
		var b: BabakSungai = main.babak_sungai
		if b.tahap == "jalan" and main.karakter.is_physics_processing():
			cek(main.karakter.tumpangan == null, "karakter turun dari perahu")
			cek(main.kamera_jalan.perahu == null and main.kamera_jalan.sasaran == main.karakter, "kamera kembali mengikuti karakter")
			cek(not main.layar.tanpa_lompat, "tombol LOMPAT muncul lagi")
			tahap = 7
			waktu = 0.0
		elif waktu > 3.0:
			cek(false, "turun dari perahu selesai dalam 3 detik")
			return _akhiri()
	if tahap == 7:
		waktu += dt
		if waktu > 1.5:
			var k: KarakterJalan = main.karakter
			var y_dek: float = main.babak_sungai.dermaga.titik_naik().y
			cek(absf(k.global_position.y - y_dek) < 0.5 and k.is_on_floor(), "karakter berdiri di dek dermaga (y %.2f, dek %.2f)" % [k.global_position.y, y_dek])
			return _akhiri()
	if frame > 60 * 400:
		cek(false, "tes selesai sebelum batas waktu")
		return _akhiri()
	return false

func _akhiri() -> bool:
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true
