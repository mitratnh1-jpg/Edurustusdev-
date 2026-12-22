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

func _cek_pulau() -> void:
	var p: PulauMisteri = main.lingkungan.pulau
	print("PULAU ", p.jumlah)
	var jarak := Jembatan.jarak_laut(p.pusat.x, p.pusat.z) - PulauMisteri.JARI
	cek(jarak > 500.0, "pulau berada jauh di seberang pantai (%.0f m dari garis pantai)" % jarak)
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
			main._mulai_babak_laut()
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
			cek(waktu < 150.0, "sampai di dermaga pulau dalam %.1f s" % waktu)
			cek(amp_maks > 0.8, "ombak di tengah laut lebih besar (amplitudo %.2f m)" % amp_maks)
			cek(angguk_maks - angguk_min > 0.08, "perahu naik-turun dihantam ombak (angguk %.2f rad)" % (angguk_maks - angguk_min))
			cek(turbo_tercatat and kuis_dijawab >= 1, "kotak pertanyaan di laut memberi TURBO (%d kuis)" % kuis_dijawab)
			cek(l.lumba_muncul >= 1, "lumba-lumba melompat di samping perahu (%d kali)" % l.lumba_muncul)
			cek(not di_darat, "perahu tidak pernah naik ke darat")
			tahap = 3
			waktu = 0.0
		if waktu > 170.0:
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
		tahap = 4
		waktu = 0.0
		waktu_jalan = 0.0
		return false
	if tahap == 4:
		var j: JelajahPulau = main.jelajah_pulau
		var k: KarakterJalan = main.karakter
		waktu += dt
		_jawab(j.panel)
		lantai_min = minf(lantai_min, k.global_position.y - p.tinggi(k.global_position.x, k.global_position.z))
		if j.sibuk:
			main.layar.stik_arah = Vector2.ZERO
			return false
		if j.tamat:
			cek(j.jumlah_keping() == 3, "3 keping pengetahuan terkumpul")
			cek(main.petualangan.artefak.size() >= 3, "keping tersimpan sebagai artefak (%d)" % main.petualangan.artefak.size())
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
		if waktu > 5.0:
			cek(main.layar.panel_akhir.visible, "panel Mystery Island tampil")
			_selesai()
	return false

func _selesai() -> void:
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
