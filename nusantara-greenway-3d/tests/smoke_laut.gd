extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var kuis_dijawab := 0
var turbo_tercatat := false
var amp_maks := 0.0
var angguk_min := INF
var angguk_maks := -INF
var di_darat := false
var sudah_tenggelam := false
var waktu_karam := 0.0
var titik_tuju := 0
var lantai_min := INF
var waktu_jalan := 0.0
var jalan_i := -1
var langkah := 0
var t_langkah := 0.0
var catat := {}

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

func _cek_pulau() -> void:
	var p: PulauMisteri = main.lingkungan.pulau
	print("PULAU ", p.jumlah)
	var jarak := Jembatan.jarak_laut(p.pusat.x, p.pusat.z) - PulauMisteri.JARI
	cek(jarak > 1500.0, "pulau berada jauh di seberang pantai (%.0f m dari garis pantai)" % jarak)
	cek(int(p.jumlah.get("kelapa", 0)) >= 30 and int(p.jumlah.get("rindang", 0)) >= 40 and int(p.jumlah.get("semak", 0)) >= 40, "pulau punya kelapa, hutan, dan semak (%d/%d/%d)" % [p.jumlah.get("kelapa", 0), p.jumlah.get("rindang", 0), p.jumlah.get("semak", 0)])
	cek(p.karang.size() >= 10, "terumbu karang mengelilingi pulau (%d batu)" % p.karang.size())
	var h := p.tinggi(p.puncak.x, p.puncak.z) - p.y_laut
	cek(h > 30.0, "pulau punya gunung (%.1f m)" % h)
	for n in ["MedanPulau", "DermagaPulau", "MenaraSuar", "AirTerjunPulau", "KolamAirTerjun", "Reruntuhan", "MulutGua", "JalanSetapak"]:
		cek(p.get_node_or_null(n) != null, "pulau punya %s" % n)
	var jarak_tabrak := _sinar(Vector3(p.pusat.x, 120.0, p.pusat.z))
	cek(absf(jarak_tabrak - p.tinggi(p.pusat.x, p.pusat.z)) < 0.6, "medan pulau bisa diinjak (tabrakan %.2f, medan %.2f)" % [jarak_tabrak, p.tinggi(p.pusat.x, p.pusat.z)])
	var k := p.kutub(p.tambat.x, p.tambat.z)
	cek(k.z > 1.0, "titik tambat ada di air (%.2f)" % k.z)

func _sinar(dari: Vector3) -> float:
	var ruang := main.get_world_3d().direct_space_state
	var q := PhysicsRayQueryParameters3D.create(dari, dari + Vector3.DOWN * 300.0)
	q.collision_mask = 1 << 5
	var hasil := ruang.intersect_ray(q)
	return float((hasil["position"] as Vector3).y) if not hasil.is_empty() else -INF

func _jawab(panel: PanelKuis) -> void:
	if panel != null and panel.visible and panel.aktif:
		var s: Dictionary = panel.soal
		panel._pilih(int(s["benar"]))
		panel._lanjut()
		kuis_dijawab += 1

func _arahkan_jalan(sasaran: Vector3) -> void:
	var k: KarakterJalan = main.karakter
	var d := sasaran - k.global_position
	d.y = 0.0
	d = d.normalized()
	var yaw: float = k.yaw_kamera
	var depan := Vector3(-sin(yaw), 0, -cos(yaw))
	var kanan := Vector3(cos(yaw), 0, -sin(yaw))
	main.layar.stik_arah = Vector2(d.dot(kanan), -d.dot(depan))

func _indeks_dekat(js: PackedVector3Array, q: Vector3) -> int:
	var terbaik := 0
	var jarak := INF
	for i in js.size():
		var d := Vector2(js[i].x - q.x, js[i].z - q.z).length()
		if d < jarak:
			jarak = d
			terbaik = i
	return terbaik

func _lewat_jalan(p: PulauMisteri, pos: Vector3, tujuan: Vector3) -> Vector3:
	if Vector2(pos.x - tujuan.x, pos.z - tujuan.z).length() < 6.0:
		return tujuan
	var js := p.jalan_setapak
	var b := _indeks_dekat(js, tujuan)
	if jalan_i < 0:
		jalan_i = _indeks_dekat(js, pos)
	while jalan_i != b and Vector2(pos.x - js[jalan_i].x, pos.z - js[jalan_i].z).length() < 2.5:
		jalan_i += 1 if b > jalan_i else -1
	if jalan_i == b:
		return tujuan
	return js[jalan_i]

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.rintangan_aktif = false
		main.mulai_balapan("rutu")
		_cek_pulau()
	if frame == 30:
		main.mulai_petualangan()
	var b: BalapSungai = main.balap_sungai
	var l: BabakLaut = main.babak_laut
	var p: PulauMisteri = main.lingkungan.pulau
	if tahap == 0 and main.karakter != null and main.karakter.is_physics_processing() and not main.karakter.terkunci:
		main.jalur.pemain = null
		main.jalur.sudah_sampai = true
		main._mulai_balap_sungai()
		tahap = 1
		waktu = 0.0
		return false
	if tahap == 1:
		waktu += dt
		if b.tahap == "hitung" and waktu > 1.0:
			var h := b.alur.hilir(b.s_finis + 6.0)
			b.pemain.tempatkan(b.alur.posisi(b.s_finis + 6.0, 0.0), atan2(h.x, h.z))
			main.balap_sungai.berhenti()
			l.mulai(main.karakter, main.kamera_jalan as KameraPerahu, main.layar, main.petualangan, main.suara, b.pemain, b.perahu)
			l.selesai.connect(main._saat_laut_selesai)
			tahap = 2
			waktu = 0.0
			cek(l.tahap == "intro", "babak laut dimulai dengan sorotan ke pulau")
			cek(not b.pemain.visible and l.perahu.visible, "perahu balap diganti perahu laut")
			cek(main.karakter.tumpangan == l.perahu.kursi, "karakter duduk di perahu laut")
			cek(main.kamera_jalan.far >= 1400.0, "kamera bisa melihat pulau di kejauhan (far %.0f)" % main.kamera_jalan.far)
		return false
	if tahap == 2:
		waktu += dt
		_jawab(l.panel)
		var pr := l.perahu
		var pos := pr.global_position
		var tuju := l.awal_laut if l.tahap == "muara" else p.tambat
		var sisa := Vector2(pos.x - p.tambat.x, pos.z - p.tambat.z).length()
		var laju := clampf(sisa * 0.3, 2.0, 11.0) if l.tahap == "laut" else 11.0
		if l.tahap == "muara" or l.tahap == "laut":
			main.layar.stik_arah = pr.arah_ke(tuju, laju)
		amp_maks = maxf(amp_maks, l.amp)
		if pr.laut and l.amp > 0.7 and not pr.tenggelam and pr.waktu_turbo <= 0.0:
			angguk_min = minf(angguk_min, pr.angguk)
			angguk_maks = maxf(angguk_maks, pr.angguk)
		if pr.waktu_turbo > 0.0:
			turbo_tercatat = true
		if pr.laut:
			var k := p.kutub(pos.x, pos.z)
			if k.z < 1.0 or Jembatan.jarak_laut(pos.x, pos.z) < 2.0:
				di_darat = true
		if not sudah_tenggelam and l.simpan_tengah and l.tahap == "laut":
			sudah_tenggelam = true
			cek(pr.laut, "perahu sudah masuk mode laut")
			cek(l.ombak.visible, "ombak besar tampil di sekitar perahu")
			pr.tenggelamkan()
			waktu_karam = 0.0
		if sudah_tenggelam and waktu_karam >= 0.0 and l.tahap != "karam" and waktu_karam < 99.0 and pr.tenggelam == false and waktu_karam > 0.5:
			var c: Vector3 = l.cadangan["pos"]
			cek(Vector2(pos.x - c.x, pos.z - c.z).length() < 3.0, "setelah tenggelam di laut, perahu kembali ke titik ulang")
			waktu_karam = 100.0
		if sudah_tenggelam and waktu_karam < 99.0:
			waktu_karam += dt
		if l.bisa_merapat:
			main.layar.stik_arah = Vector2.ZERO
			main.layar.aksi_ditekan.emit()
		if main.jelajah_pulau.aktif:
			cek(waktu < 260.0, "sampai di dermaga pulau dalam %.1f s" % waktu)
			cek(amp_maks > 0.8, "ombak di tengah laut lebih besar (amplitudo %.2f m)" % amp_maks)
			cek(angguk_maks - angguk_min > 0.08, "perahu naik-turun dihantam ombak (angguk %.2f rad)" % (angguk_maks - angguk_min))
			cek(turbo_tercatat and kuis_dijawab >= 1, "kotak pertanyaan di laut memberi TURBO (%d kuis)" % kuis_dijawab)
			cek(l.lumba_muncul >= 1, "lumba-lumba melompat di samping perahu (%d kali)" % l.lumba_muncul)
			cek(not di_darat, "perahu tidak pernah naik ke darat")
			tahap = 3
			waktu = 0.0
		if waktu > 280.0:
			cek(false, "perahu sampai di pulau (tahap %s, sisa %.0f m)" % [l.tahap, sisa])
			_selesai()
		return false
	if tahap == 3:
		waktu += dt
		if waktu < 1.0:
			return false
		var k: KarakterJalan = main.karakter
		cek(k.tumpangan == null and k.is_physics_processing(), "karakter turun ke dermaga pulau")
		cek(absf(k.global_position.y - p.turun.y) < 0.8, "karakter berdiri di dek dermaga (%.2f vs %.2f)" % [k.global_position.y, p.turun.y])
		cek(main.petualangan.babak == "laut", "babak petualangan tercatat laut")
		cek(main.jelajah_pulau.aktif, "jelajah pulau dimulai")
		cek(main.layar.panel_akhir.visible == false, "tidak ada panel menghalangi")
		tahap = 30
		langkah = 0
		t_langkah = 0.0
		return false
	if tahap == 30:
		if _uji_rintangan(dt):
			tahap = 4
			var k2: KarakterJalan = main.karakter
			k2.tempatkan(p.turun, 0.0)
		waktu = 0.0
		waktu_jalan = 0.0
		return false
	if tahap == 4:
		var j: JelajahPulau = main.jelajah_pulau
		var k: KarakterJalan = main.karakter
		waktu += dt
		_jawab(j.panel)
		_jawab(main.rintangan_pulau.panel)
		if j.tamat:
			var g0: Vector3 = p.titik["gua_depan"]
			var ag: Vector3 = p.titik["arah_gua"]
			catat["masuk"] = maxf(float(catat.get("masuk", 0.0)), Vector2(k.global_position.x - g0.x, k.global_position.z - g0.z).dot(Vector2(ag.x, ag.z)))
		if main.rintangan_pulau.sibuk:
			main.layar.stik_arah = Vector2.ZERO
			return false
		var rp: RintanganPulau = main.rintangan_pulau
		var sj := rp.jarak_jalan(k.global_position)
		if sj.x > RintanganPulau.LUMPUR.x - 1.5 and sj.x < RintanganPulau.LUMPUR.y + 0.5 and absf(sj.y) < 5.0:
			k.tempatkan(rp.titik(RintanganPulau.LUMPUR.y + 1.5) + Vector3.UP * 0.3, k.hadap)
			jalan_i = -1
		lantai_min = minf(lantai_min, k.global_position.y - p.tinggi(k.global_position.x, k.global_position.z))
		if j.sibuk:
			main.layar.stik_arah = Vector2.ZERO
			return false
		if j.tamat:
			cek(j.jumlah_keping() == 3, "3 keping pengetahuan terkumpul")
			cek(main.petualangan.artefak.size() >= 5, "keping dan rahasia tersimpan sebagai artefak (%d)" % main.petualangan.artefak.size())
			cek(main.rintangan_pulau.kotak_dibuka >= 3, "kotak pertanyaan pulau dibuka di jalan (%d)" % main.rintangan_pulau.kotak_dibuka)
			cek(main.petualangan.babak == "pulau", "babak petualangan tercatat pulau")
			cek(lantai_min > -0.5, "karakter tidak menembus medan pulau (%.2f)" % lantai_min)
			var pt := p.pintu_gua.position
			cek(pt.y < (p.titik["gua"] as Vector3).y - 3.0, "pintu batu gua terbuka")
			tahap = 5
			waktu = 0.0
			return false
		var sasaran := -1
		for i in 4:
			if j.penanda[i].visible and not j.titik[i]["selesai"]:
				sasaran = i
				break
		if sasaran < 0:
			return false
		var tujuan: Vector3 = j.titik[sasaran]["pos"]
		if sasaran != titik_tuju:
			print("TITIK %d dicapai dalam %.1f s jalan" % [titik_tuju, waktu_jalan])
			titik_tuju = sasaran
			jalan_i = -1
			waktu_jalan = 0.0
		waktu_jalan += dt
		if fmod(waktu_jalan, 4.0) < dt and waktu_jalan > 30.0:
			var kk := p.kutub(k.global_position.x, k.global_position.z)
			print("JALAN ke %d pos %s jarak %.1f d %.2f laju %.2f kunci %s fis %s panel %s stik %s masuk %s lantai %s" % [sasaran, k.global_position, k.global_position.distance_to(tujuan), kk.z, k.velocity.length(), k.terkunci, k.is_physics_processing(), main.jelajah_pulau.panel.visible, main.layar.stik_arah, k.arah_masuk, k.is_on_floor()])
		if waktu_jalan < 40.0:
			_arahkan_jalan(_lewat_jalan(p, k.global_position, tujuan))
		else:
			main.layar.stik_arah = Vector2.ZERO
			k.tempatkan(tujuan + Vector3.UP * 0.3 - (tujuan - k.global_position).normalized() * 0.5, k.hadap)
		if waktu > 90.0:
			cek(false, "jelajah pulau selesai (titik %d)" % sasaran)
			_selesai()
		return false
	if tahap == 5:
		waktu += dt
		main.layar.stik_arah = Vector2.ZERO
		if waktu > 1.0 and waktu - dt <= 1.0:
			cek(float(catat.get("masuk", 0.0)) > 0.3, "karakter berjalan masuk ke mulut gua (%.2f m)" % float(catat.get("masuk", 0.0)))
			cek(main.layar.layar_hitam.color.a > 0.95, "layar menggelap saat masuk gua")
			cek(main.layar.panel_akhir.visible, "panel Pulau Misteri selesai tampil")
			var teks: String = main.layar.teks_akhir.text
			cek(teks.contains("Kerang emas: 5/5") and teks.contains("Peti kuno: ditemukan"), "rekap pulau mencatat kerang dan peti")
			cek(teks.contains("Berikutnya: " + Istilah.bab("gua")), "rekap menyebut petualangan gua berikutnya")
			main.layar.tombol_kedua.pressed.emit()
		if waktu > 3.0:
			var k: KarakterJalan = main.karakter
			var g: Vector3 = p.titik["gua_depan"]
			cek(not main.layar.panel_akhir.visible and main.layar.layar_hitam.color.a < 0.1, "setelah Jelajahi pulau, layar terang dan panel tertutup")
			cek(not k.terkunci and k.global_position.distance_to(g) < 3.5, "karakter kembali di depan gua dan bisa berjalan")
			_selesai()
	return false

func _uji_rintangan(dt: float) -> bool:
	var rp: RintanganPulau = main.rintangan_pulau
	var rh: RahasiaPulau = main.rahasia_pulau
	var p: PulauMisteri = main.lingkungan.pulau
	var k: KarakterJalan = main.karakter
	t_langkah += dt
	_jawab(rp.panel)
	match langkah:
		0:
			cek(rp.kepiting.size() == 3 and rp.kelapa.size() == 3 and rp.batu.size() == 3 and rp.kotak.size() == 4, "rintangan pulau: 3 kepiting, 3 kelapa, 3 batu bergulir, 4 kotak")
			cek(rp.get_node_or_null("RawaLumpur") != null and rp.visible, "rawa lumpur terbangun dan rintangan tampil")
			cek(p.kosong.size() > 20, "ruas rintangan dikosongkan dari pohon (%d titik)" % p.kosong.size())
			cek(rh.kerang.size() == 5 and rh.peti != null, "5 kerang emas dan peti kuno ada di pulau")
			var s := (RintanganPulau.LUMPUR.x + RintanganPulau.LUMPUR.y) / 2.0
			k.tempatkan(rp.titik(s) + rp.samping(s) * 2.0 + Vector3.UP * 0.2, 0.0)
			main.layar.stik_arah = Vector2.ZERO
			langkah = 1
			t_langkah = 0.0
		1:
			if t_langkah > 0.8 and t_langkah - dt <= 0.8:
				catat["lambat"] = k.pengali_laju
			if int(rp.kena["lumpur"]) >= 1 and not rp.sibuk and t_langkah > 1.0:
				var sj := rp.jarak_jalan(k.global_position)
				cek(float(catat.get("lambat", 1.0)) < 0.5, "lumpur memperlambat langkah (x%.2f)" % float(catat.get("lambat", 1.0)))
				cek(sj.x < RintanganPulau.LUMPUR.x, "terlalu lama di lumpur: kembali ke tepi rawa (s %.1f)" % sj.x)
				var d0: Array = RintanganPulau.TUNGGUL[0]
				var a := rp.di_tanah(rp.titik(float(d0[0])) + rp.samping(float(d0[0])) * float(d0[1]))
				k.tempatkan(a + Vector3.UP * (RintanganPulau.TINGGI_TUNGGUL + 0.15), 0.0)
				langkah = 2
				t_langkah = 0.0
			elif t_langkah > 5.0:
				cek(false, "lumpur menenggelamkan pemain")
				langkah = 2
				t_langkah = 0.0
		2:
			var d1: Array = RintanganPulau.TUNGGUL[1]
			var b := rp.di_tanah(rp.titik(float(d1[0])) + rp.samping(float(d1[0])) * float(d1[1]))
			if t_langkah > 0.4 and t_langkah < 0.45:
				k.minta_lompat = true
			if t_langkah > 0.4:
				var dd := Vector2(b.x - k.global_position.x, b.z - k.global_position.z)
				var arah3 := Vector3(dd.x, 0, dd.y).normalized()
				var yaw: float = k.yaw_kamera
				var depan := Vector3(-sin(yaw), 0, -cos(yaw))
				var kanan := Vector3(cos(yaw), 0, -sin(yaw))
				var kuat := clampf(dd.length() * 0.9, 0.0, 1.0) if dd.length() > 0.15 else 0.0
				main.layar.stik_arah = Vector2(arah3.dot(kanan), -arah3.dot(depan)) * kuat
			if t_langkah > 2.2:
				main.layar.stik_arah = Vector2.ZERO
				var dd2 := Vector2(b.x - k.global_position.x, b.z - k.global_position.z)
				cek(dd2.length() < 0.6 and k.global_position.y > b.y + RintanganPulau.TINGGI_TUNGGUL - 0.15, "bisa melompat dari tunggul ke tunggul (jarak %.2f, tinggi %.2f)" % [dd2.length(), k.global_position.y - b.y])
				langkah = 3
				t_langkah = 0.0
		3:
			var c: Dictionary = rp.kepiting[1]
			var node: Node3D = c["node"]
			if t_langkah < 0.1:
				k.tempatkan(node.global_position + Vector3.UP * 0.1, 0.0)
			if int(rp.kena["kepiting"]) >= 1:
				cek(true, "kepiting menjepit dan memantulkan pemain")
				langkah = 4
				t_langkah = 0.0
			elif t_langkah > 2.0:
				cek(false, "kepiting menjepit pemain")
				langkah = 4
				t_langkah = 0.0
		4:
			var b0: Dictionary = rp.batu[0]
			var tb := fmod(rp.waktu + float(b0["fase"]), RintanganPulau.PERIODE_BATU)
			if not catat.has("taruh_batu") and tb > 0.75 and tb < 0.85:
				catat["taruh_batu"] = true
				k.tempatkan(rp.titik(float(b0["s"])) + Vector3.UP * 0.2, 0.0)
			var nb: MeshInstance3D = b0["node"]
			if nb.visible:
				catat["jarak_batu"] = minf(float(catat.get("jarak_batu", INF)), Vector2(k.global_position.x - (b0["pos"] as Vector3).x, k.global_position.z - (b0["pos"] as Vector3).z).length())
			if int(rp.kena["batu"]) >= 1:
				cek(true, "batu bergulir menabrak pemain")
				langkah = 5
				t_langkah = 0.0
			elif t_langkah > 8.0:
				cek(false, "batu bergulir menabrak pemain (terdekat %.2f, jeda %.2f, sibuk %s)" % [float(catat.get("jarak_batu", INF)), rp.jeda_kena, rp.sibuk])
				langkah = 5
				t_langkah = 0.0
		5:
			var kl: Dictionary = rp.kelapa[0]
			if String(kl["tahap"]) == "tunggu" and not catat.has("dekat_kelapa"):
				catat["dekat_kelapa"] = true
				k.tempatkan((kl["bawah"] as Vector3) + Vector3(3.0, 0.3, 0), 0.0)
			if String(kl["tahap"]) == "goyang":
				catat["bayang"] = (kl["bayang"] as Node3D).visible
				k.tempatkan((kl["bawah"] as Vector3) + Vector3.UP * 0.2, k.hadap)
			if int(rp.kena["kelapa"]) >= 1:
				cek(bool(catat.get("bayang", false)), "bayangan muncul sebelum kelapa jatuh")
				cek(true, "kelapa jatuh mengenai pemain yang diam di bawahnya")
				langkah = 6
				t_langkah = 0.0
			elif t_langkah > 9.0:
				cek(false, "kelapa jatuh mengenai pemain")
				langkah = 6
				t_langkah = 0.0
		6:
			var i := int(t_langkah / 0.35)
			if i < rh.kerang.size():
				var q: Vector3 = rh.kerang[i]["pos"]
				k.tempatkan(q + Vector3.UP * 0.3, 0.0)
			elif t_langkah > 2.2:
				cek(rh.kerang_terkumpul() == 5 and main.petualangan.artefak.has("kalung_kerang"), "5 kerang emas terkumpul jadi Kalung Kerang (%d)" % rh.kerang_terkumpul())
				var tuju := rh.pos_peti + rh.hadap_peti * 1.3
				k.tempatkan(Vector3(tuju.x, p.tinggi(tuju.x, tuju.z) + 0.3, tuju.z), 0.0)
				langkah = 7
				t_langkah = 0.0
		7:
			if rh.dekat_peti and t_langkah > 0.5 and not catat.has("buka"):
				catat["buka"] = true
				cek(main.layar.aksi_teks == "BUKA PETI", "tombol BUKA PETI muncul di dekat peti")
				main.layar.aksi_ditekan.emit()
			if catat.has("buka") and not rh.sibuk:
				cek(rh.peti_terbuka and main.petualangan.artefak.has("kompas_kuno"), "peti kuno terbuka: Kompas Kuno didapat")
				cek(not k.terkunci, "pemain bisa berjalan lagi setelah membuka peti")
				return true
			if t_langkah > 8.0:
				cek(false, "peti kuno bisa dibuka (dekat %s)" % rh.dekat_peti)
				return true
	return false

func _selesai() -> void:
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
