extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var puncak_y := -INF
var energi_maks := 0.0
var ke := 0
var sampai := false

func _initialize() -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _stik(arah: Vector3, kuat := 1.0) -> void:
	var k: KarakterJalan = main.karakter
	arah.y = 0.0
	if arah.length() < 0.001 or kuat <= 0.0:
		main.layar.stik_arah = Vector2.ZERO
		return
	arah = arah.normalized()
	var depan := Vector3(-sin(k.yaw_kamera), 0, -cos(k.yaw_kamera))
	var kanan := Vector3(cos(k.yaw_kamera), 0, -sin(k.yaw_kamera))
	main.layar.stik_arah = Vector2(arah.dot(kanan), -arah.dot(depan)) * kuat

func _pindah(p: Vector3, maju: Vector3) -> void:
	(main.karakter as KarakterJalan).velocity = Vector3.ZERO
	(main.karakter as KarakterJalan).tempatkan(p + Vector3.UP * 0.25, atan2(maju.x, maju.z))
	_stik(Vector3.ZERO, 0.0)

func _periksa_bentuk() -> void:
	var r: RintanganJalan = main.rintangan
	var t: TamanCandi = main.taman
	var tertinggi := -INF
	var terendah := INF
	for k in 100:
		var y := r.titik(r.total * float(k) / 99.0).y - r.y_tanah
		tertinggi = maxf(tertinggi, y)
		terendah = minf(terendah, y)
	cek(tertinggi > 2.4 and terendah < 0.05, "jalan menanjak dan menurun (%.2f sampai %.2f m)" % [terendah, tertinggi])
	var ruang := main.get_world_3d().direct_space_state
	var tembus := 0
	var curam := 0.0
	for k in 180:
		var s := r.total * (float(k) + 0.5) / 180.0
		curam = maxf(curam, absf(r.titik(s + 0.5).y - r.titik(s - 0.5).y))
		if s > r.parit.x - 0.5 and s < r.parit.y + 0.5:
			continue
		for l: float in [-1.5, 0.0, 1.5]:
			var p := t.dunia(s, l)
			if t.tinggi(p.x, p.z) > r.titik(s).y - r.y_tanah - 0.03:
				tembus += 1
	cek(tembus == 0, "tanah tidak menembus permukaan jalan (%d titik)" % tembus)
	cek(curam < 0.45, "tanjakan masih bisa didaki (%.0f persen)" % (curam * 100.0))
	var cabang: PackedVector3Array = main.jalur.cabang_tengah
	var tengah := cabang[cabang.size() / 2]
	cek(tengah.y > r.y_tanah + 1.0, "jembatan goyang berada di atas air")
	cek(tengah.distance_to(r.titik(r.jarak_jalan(tengah).x)) > 5.0, "cabang jalan terpisah dari jalan utama")
	var masuk := 0
	for nama: String in t.tanaman:
		for x: Transform3D in t.tanaman[nama]:
			var dalam: Vector3 = main.jalur._jepit(x.origin)
			var sela: float = Vector2(dalam.x - x.origin.x, dalam.z - x.origin.z).length()
			var butuh := 0.35 if nama in ["rumpun", "pakis", "bunga", "keladi", "gelagah"] else 0.9
			if sela < butuh and nama != "eceng":
				masuk += 1
				print("  dekat jalan: ", nama, " ", snappedf(sela, 0.01))
	cek(masuk == 0, "tidak ada tanaman, batu, atau pohon di dalam jalur (%d)" % masuk)
	cek(ruang != null and main.jalur.daun_pintu.size() == 2, "gerbang punya dua daun pintu")

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
		_periksa_bentuk()
	if frame == 40:
		main.mulai_petualangan()
	var k: KarakterJalan = main.karakter
	if k == null or not k.is_physics_processing():
		return false
	var r: RintanganJalan = main.rintangan
	var teka := r.teka
	waktu += dt
	match tahap:
		0:
			for kp in r.kotak:
				kp.aktif = false
			cek(teka.aktif and not main.jalur.terbuka, "gerbang tertutup saat perjalanan dimulai")
			_pindah(r.titik(r.guling[0]["s"]), r.arah(r.guling[0]["s"]))
			tahap = 1
			waktu = 0.0
		1:
			if r.kena_guling > 0 or waktu > 12.0:
				cek(r.kena_guling == 1, "kayu bergulir mendorong pemain yang berdiri di jalurnya")
				cek(not k.terkunci, "kontrol tetap di tangan pemain setelah terdorong")
				var c: PackedVector3Array = main.jalur.cabang_tengah
				_pindah(c[0], c[1] - c[0])
				tahap = 2
				ke = 1
				waktu = 0.0
		2:
			var c: PackedVector3Array = main.jalur.cabang_tengah
			var pos := k.global_position
			if Vector2(c[ke].x - pos.x, c[ke].z - pos.z).length() < 0.6 and ke < c.size() - 1:
				ke += 1
			_stik(c[ke] - pos)
			puncak_y = maxf(puncak_y, pos.y - r.y_tanah)
			energi_maks = maxf(energi_maks, main.jalur.jembatan.energi)
			if (ke == c.size() - 1 and Vector2(c[ke].x - pos.x, c[ke].z - pos.z).length() < 0.8) or waktu > 14.0:
				cek(ke == c.size() - 1 and waktu < 13.0, "jembatan bisa diseberangi (%.1f s)" % waktu)
				cek(puncak_y > 1.0, "pemain berjalan di atas papan jembatan (%.2f m)" % puncak_y)
				cek(energi_maks > 0.6, "jembatan bergoyang saat diseberangi (%.2f)" % energi_maks)
				cek(r.jatuh_air == 0, "menyeberang lewat jembatan tidak dihitung jatuh ke air")
				_pindah(r.titik(r.total - 6.0), r.arah(r.total - 3.0))
				main.jalur.sampai_gerbang.connect(func() -> void: sampai = true)
				tahap = 3
				waktu = 0.0
		3:
			_stik(r.titik(r.total) + r.arah(r.total - 1.0) * 4.0 - k.global_position)
			if waktu > 3.0:
				var g: Vector3 = main.jalur.rancangan["gerbang"]
				var arah: Vector3 = main.jalur.rancangan["arah_gerbang"]
				cek((k.global_position - g).dot(arah) < -0.3 and not sampai, "pintu yang tertutup tidak bisa ditembus")
				_pindah(teka.batu[1]["pos"], r.arah(r.total - 3.0))
				tahap = 4
				waktu = 0.0
		4:
			if waktu > 0.8:
				cek(teka.salah == 1 and teka.langkah == 0, "batu yang salah memberi petunjuk dan urutan diulang")
				cek(not main.jalur.terbuka, "gerbang tetap tertutup setelah urutan salah")
				_pindah(teka.pusat, r.arah(r.total - 3.0))
				ke = 0
				tahap = 5
				waktu = 0.0
		5:
			if waktu > 0.5 and ke < 3:
				_stik(Vector3.ZERO, 0.0)
				_pindah(teka.batu[ke]["pos"], r.arah(r.total - 3.0))
				ke += 1
				waktu = 0.0
			elif ke == 3 and waktu > 0.5:
				cek(teka.langkah == 3 and main.jalur.terbuka, "urutan Kamadhatu, Rupadhatu, Arupadhatu membuka gerbang")
				tahap = 6
				waktu = 0.0
		6:
			var lurus: Vector3 = k.global_position - r.titik(r.total)
			lurus -= r.arah(r.total - 1.0) * lurus.dot(r.arah(r.total - 1.0))
			_stik((r.titik(r.total - 5.0) if Vector2(lurus.x, lurus.z).length() > 0.8 else r.titik(r.total) + r.arah(r.total - 1.0) * 8.0) - k.global_position)
			if sampai or waktu > 9.0:
				cek(sampai and not teka.aktif, "pemain masuk kawasan candi lewat gerbang yang terbuka")
				print("SELESAI gagal=%d" % gagal)
				return true
	return false
