extends SceneTree

var main: Node3D
var frame := 0
var tahap := 0
var tunggu := 0
var keluar := "/tmp/claude-0/s/584849897831/scratchpad/"
var kam: Camera3D
var foto := {}

func ada_foto(n: String) -> bool:
	return foto.has(n)

func _initialize() -> void:
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "laut", "xp": 10, "koin": 0, "artefak": [], "karakter": "rutu"}))
	f.close()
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

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 4:
		main.lanjutkan_petualangan()
	var k: KarakterJalan = main.karakter
	if k == null or frame < 60 or not main.jelajah_pulau.aktif:
		return false
	var p: PulauMisteri = main.lingkungan.pulau
	_jawab(main.jelajah_pulau.panel)
	_jawab(main.rintangan_pulau.panel)
	main.layar.stik_arah = Vector2.ZERO
	tunggu += 1
	match tahap:
		0:
			if tunggu == 2:
				_lihat(p.pusat + p.arah_dermaga * 230.0 + Vector3.UP * 70.0, p.pusat + Vector3.UP * 5.0, 50.0)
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
				tahap = 1
				tunggu = 0
		1:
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
				_lepas()
				var rp: RintanganPulau = main.rintangan_pulau
				var m := rp.arah(10.0)
				k.tempatkan(rp.titik(10.0) + Vector3.UP * 0.3, atan2(m.x, m.z))
				main.kamera_jalan.ikuti(k, main.kamera_jalan.global_transform, atan2(-m.x, -m.z), 0.1)
			if tunggu == 175:
				_simpan("kepiting")
				var rp: RintanganPulau = main.rintangan_pulau
				var s0 := 63.5
				var kn := rp.samping(s0)
				_lihat(rp.titik(s0) - rp.arah(s0) * 9.0 + kn * 3.0 + Vector3.UP * 3.0, rp.titik(s0) + Vector3.UP * 2.5, 62.0)
				for d in rp.kelapa:
					(d["bayang"] as Node3D).visible = true
			if tunggu == 185:
				_simpan("kelapa")
				var rp: RintanganPulau = main.rintangan_pulau
				var s1 := (RintanganPulau.LUMPUR.x + RintanganPulau.LUMPUR.y) / 2.0
				_lihat(rp.titik(RintanganPulau.LUMPUR.x - 6.0) + Vector3.UP * 4.0 + rp.samping(s1) * 2.0, rp.titik(s1), 60.0)
			if tunggu == 195:
				_simpan("lumpur")
			if tunggu > 195 and tunggu < 400 and not ada_foto("batu"):
				var rp: RintanganPulau = main.rintangan_pulau
				var b0: Dictionary = rp.batu[1]
				var q := rp.titik(float(b0["s"]))
				_lihat(q - rp.arah(float(b0["s"])) * 12.0 + Vector3.UP * 4.0, q + Vector3.UP, 60.0)
				var tb := fmod(rp.waktu + float(b0["fase"]), RintanganPulau.PERIODE_BATU)
				if tb > 0.9 and tb < 1.5:
					_simpan("batu")
					foto["batu"] = true
					tunggu = 400
			if tunggu == 402:
				var rh: RahasiaPulau = main.rahasia_pulau
				_lihat(rh.pos_peti + rh.hadap_peti * 3.2 + rh.hadap_peti.cross(Vector3.UP) * 1.5 + Vector3.UP * 1.9, rh.pos_peti + Vector3.UP * 0.4, 60.0)
			if tunggu == 412:
				_simpan("peti")
				var rh: RahasiaPulau = main.rahasia_pulau
				var q: Vector3 = rh.kerang[0]["pos"]
				var ke_pusat := (p.pusat - q)
				ke_pusat.y = 0.0
				ke_pusat = ke_pusat.normalized()
				_lihat(q - ke_pusat * 3.0 + Vector3.UP * 1.6, q + Vector3.UP * 0.5, 60.0)
			if tunggu == 422:
				_simpan("kerang")
				_lepas()
				var j: JelajahPulau = main.jelajah_pulau
				for i in 3:
					j.titik[i]["selesai"] = true
					j.penanda[i].visible = false
				p.buka_gua(1.0)
				j.gua_terbuka = true
				j.penanda[3].visible = true
				var g: Vector3 = j.titik[3]["pos"]
				var ag: Vector3 = p.titik["arah_gua"]
				k.tempatkan(g - ag * 6.0 + Vector3.UP * 0.3, atan2(ag.x, ag.z))
				main.kamera_jalan.ikuti(k, main.kamera_jalan.global_transform, atan2(-ag.x, -ag.z), 0.1)
			if tunggu == 440:
				_simpan("gua_depan_pemain")
				var g: Vector3 = main.jelajah_pulau.titik[3]["pos"]
				k.tempatkan(g + Vector3.UP * 0.3, k.hadap)
			if tunggu > 440 and main.jelajah_pulau.tamat and main.jelajah_pulau.sibuk and not ada_foto("masuk") and main.layar.layar_hitam.color.a < 0.05 and tunggu > 446:
				_simpan("masuk_gua")
				foto["masuk"] = true
			if main.layar.panel_akhir.visible and not ada_foto("rekap"):
				foto["rekap"] = true
				tunggu = 900
			if tunggu == 940:
				_simpan("rekap")
				quit()
	return false
