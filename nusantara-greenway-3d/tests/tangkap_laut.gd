extends SceneTree

var main: Node3D
var frame := 0
var tahap := 0
var tunggu := 0
var keluar := "/tmp/claude-0/s/584849897831/scratchpad/"
var kam: Camera3D

func _initialize() -> void:
	if FileAccess.file_exists(Petualangan.BERKAS):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _simpan(nama: String) -> void:
	root.get_viewport().get_texture().get_image().save_png(keluar + "lt_%s.png" % nama)
	print("SIMPAN ", nama)

func _lihat(dari: Vector3, ke: Vector3, fov := 60.0) -> void:
	if kam == null:
		kam = Camera3D.new()
		kam.far = 1600.0
		main.add_child(kam)
	kam.fov = fov
	kam.global_transform = Transform3D(Basis(), dari).looking_at(ke, Vector3.UP)
	kam.current = true

func _lepas() -> void:
	if kam != null:
		kam.current = false
	main.kamera_jalan.current = true

func _jawab(panel: PanelKuis) -> void:
	if panel != null and panel.visible and panel.aktif:
		panel._pilih(int(panel.soal["benar"]))
		panel._lanjut()

func _taruh(f: float) -> void:
	var l: BabakLaut = main.babak_laut
	var p: PulauMisteri = main.lingkungan.pulau
	var q := l.awal_laut.lerp(p.tambat, f)
	var arah := (p.tambat - l.awal_laut).normalized()
	l.perahu.tempatkan(Vector3(q.x, l.perahu.global_position.y, q.z), atan2(arah.x, arah.z))
	l.perahu.kecepatan = arah * 9.0

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.rintangan_aktif = false
		main.mulai_balapan("rutu")
	if frame == 12:
		main.mulai_petualangan()
	var k: KarakterJalan = main.karakter
	if k == null or frame < 60:
		return false
	var b: BalapSungai = main.balap_sungai
	var l: BabakLaut = main.babak_laut
	var p: PulauMisteri = main.lingkungan.pulau
	if tahap == 0:
		if not k.is_physics_processing():
			return false
		main.jalur.pemain = null
		main.jalur.sudah_sampai = true
		main._mulai_balap_sungai()
		tahap = 1
		return false
	if tahap == 1:
		if b.tahap == "hitung" or b.tahap == "balap":
			var h := b.alur.hilir(b.s_finis + 6.0)
			b.pemain.tempatkan(b.alur.posisi(b.s_finis + 6.0, 0.0), atan2(h.x, h.z))
			main._mulai_babak_laut()
			tahap = 2
			tunggu = 0
		return false
	_jawab(l.panel)
	_jawab(main.jelajah_pulau.panel)
	if l.perahu != null and (l.tahap == "muara" or l.tahap == "laut"):
		main.layar.stik_arah = l.perahu.arah_ke(l.awal_laut if l.tahap == "muara" else p.tambat, 10.0)
	else:
		main.layar.stik_arah = Vector2.ZERO
	tunggu += 1
	match tahap:
		2:
			if tunggu == 150:
				_simpan("intro")
			if tunggu == 420:
				_simpan("muara")
				_taruh(0.45)
				tahap = 3
				tunggu = 0
		3:
			if tunggu == 200:
				_simpan("ombak")
			if tunggu == 330:
				_simpan("ombak2")
				_taruh(0.88)
				tahap = 4
				tunggu = 0
		4:
			if tunggu == 150:
				_simpan("dekat")
				var pos := l.perahu.global_position
				_lihat(pos + Vector3(-20, 9, 18), pos + Vector3(0, 1.5, 0), 55.0)
			if tunggu == 160:
				_simpan("ombak_samping")
				_lepas()
				tahap = 5
				tunggu = 0
		5:
			if tunggu == 2:
				var a := (p.pusat - l.awal_laut).normalized()
				_lihat(p.pusat - a * 230.0 + Vector3.UP * 70.0, p.pusat + Vector3.UP * 5.0, 50.0)
			if tunggu == 12:
				_simpan("pulau_udara")
				_lihat(p.dermaga_ujung + p.arah_dermaga * 14.0 + p.samping_dermaga * 16.0 + Vector3.UP * 10.0, p.dermaga_awal + Vector3.UP * 4.0, 60.0)
			if tunggu == 22:
				_simpan("dermaga")
				var r: Vector3 = p.titik["reruntuhan"]
				var m: Vector3 = p.titik["arah_reruntuhan"]
				_lihat(r + m * 22.0 + m.cross(Vector3.UP) * 8.0 + Vector3.UP * 9.0, r + Vector3.UP * 2.0, 60.0)
			if tunggu == 32:
				_simpan("reruntuhan")
				var kl: Vector3 = p.titik["kolam"]
				var tp: Vector3 = p.titik["kolam_tepi"]
				var ar := (tp - kl).normalized()
				var c := tp + ar * 5.0
				_lihat(Vector3(c.x, p.tinggi(c.x, c.z) + 3.2, c.z), kl.lerp(p.titik["air_terjun_atas"], 0.45) + Vector3.UP, 60.0)
			if tunggu == 42:
				_simpan("air_terjun")
				var g: Vector3 = p.titik["gua_depan"]
				var ag: Vector3 = p.titik["arah_gua"]
				_lihat(g - ag * 9.0 + ag.cross(Vector3.UP) * 3.0 + Vector3.UP * 3.5, g + ag * 3.0 + Vector3.UP * 2.0, 60.0)
			if tunggu == 52:
				var g: Vector3 = p.titik["gua_depan"]
				var ag: Vector3 = p.titik["arah_gua"]
				_simpan("gua")
				p.buka_gua(1.0)
				_lihat(g - ag * 9.0 + ag.cross(Vector3.UP) * 3.0 + Vector3.UP * 3.5, g + ag * 3.0 + Vector3.UP * 2.0, 60.0)
			if tunggu == 62:
				_simpan("gua_buka")
				p.buka_gua(0.0)
				_lepas()
				_taruh(0.985)
				l.perahu.kecepatan = Vector3.ZERO
				tahap = 6
				tunggu = 0
		6:
			if l.bisa_merapat:
				main.layar.aksi_ditekan.emit()
			if main.jelajah_pulau.aktif and tunggu > 30:
				tahap = 7
				tunggu = 0
			if tunggu > 900:
				print("GAGAL merapat ", l.tahap, " ", l.sisa_jarak())
				quit()
		7:
			if tunggu == 120:
				_simpan("turun")
				var j: JelajahPulau = main.jelajah_pulau
				var d: Dictionary = j.titik[1]
				_lihat(d["kamera"], d["lihat"], 60.0)
			if tunggu == 135:
				_simpan("sorot_air")
				var d2: Dictionary = main.jelajah_pulau.titik[2]
				_lihat(d2["kamera"], d2["lihat"], 60.0)
			if tunggu == 150:
				_simpan("sorot_runtuh")
				quit()
	return false
