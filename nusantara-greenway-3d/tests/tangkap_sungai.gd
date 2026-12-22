extends SceneTree

var main: Node3D
var frame := 0
var tahap := 0
var tunggu := 0
var keluar := "/tmp/claude-0/s/584849897831/scratchpad/"
var kam: Camera3D
var supir: BotPerahu

func _initialize() -> void:
	if FileAccess.file_exists(Petualangan.BERKAS):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _simpan(nama: String) -> void:
	root.get_viewport().get_texture().get_image().save_png(keluar + "sg_%s.png" % nama)
	print("SIMPAN ", nama)

func _lihat(dari: Vector3, ke: Vector3, fov := 60.0) -> void:
	if kam == null:
		kam = Camera3D.new()
		kam.far = 800.0
		main.add_child(kam)
	kam.fov = fov
	kam.global_transform = Transform3D(Basis(), dari).looking_at(ke, Vector3.UP)
	kam.current = true

func _lepas() -> void:
	if kam != null:
		kam.current = false
	main.kamera_jalan.current = true

func _process(dt: float) -> bool:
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
	if tahap == 0:
		if not k.is_physics_processing():
			return false
		main.jalur.pemain = null
		main.jalur.sudah_sampai = true
		main._mulai_balap_sungai()
		tahap = 1
		return false
	if b.panel != null and b.panel.visible and b.panel.aktif:
		b.panel._pilih(int(b.panel.soal["benar"]))
		b.panel._lanjut()
	if b.tahap == "balap" and supir == null:
		supir = BotPerahu.new(b.pemain, b.alur, "uji", 0.0, 0.8, 0.9)
	if supir != null and b.tahap == "balap":
		main.layar.stik_arah = supir.kendali(dt, b.bahaya_kini, supir.s, b.s_finis + 80.0)
	tunggu += 1
	match tahap:
		1:
			if (b.tahap == "hitung" and b.waktu_hitung < 2.4) or b.tahap == "balap":
				_simpan("start")
				tahap = 2
				tunggu = 0
		2:
			if tunggu == 120:
				_simpan("balap")
			if tunggu == 260:
				_simpan("balap2")
				tahap = 3
				tunggu = 0
		3:
			if tunggu == 2:
				var c: Dictionary = b.rintangan.buaya[0]
				var p: Vector3 = c["p"]
				var pr := b.alur.proyeksi(p)
				var s: float = pr["s"]
				_lihat(b.alur.posisi(s - 9.0, float(pr["lintang"]) * 0.4) + Vector3.UP * 3.0, p + Vector3.UP * 0.2, 50.0)
			if tunggu == 30:
				_simpan("buaya")
				var t: Dictionary = b.rintangan.toman[0]
				var s2: float = t["s"]
				t["tahap"] = "lompat"
				t["waktu"] = 0.0
				t["kena"] = []
				(t["node"] as Node3D).visible = true
				_lihat(b.alur.posisi(s2 - 16.0, 0.0) + Vector3.UP * 4.0, b.alur.posisi(s2, 0.0) + Vector3.UP * 1.5, 55.0)
			if tunggu == 37:
				_simpan("toman")
				var s3 := b.alur.s_idx(30)
				var w := b.alur.lebar_di(s3)
				_lihat(b.alur.posisi(s3, -w * 0.2) + Vector3.UP * 6.0, b.alur.posisi(s3 + 25.0, w * 0.5) + Vector3.UP * 1.0, 60.0)
			if tunggu == 100:
				_simpan("tepi_muara")
				var s4 := b.alur.s_idx(60)
				var w4 := b.alur.lebar_di(s4)
				_lihat(b.alur.posisi(s4, w4 * 0.1) + Vector3.UP * 5.0, b.alur.posisi(s4 + 22.0, -w4 * 0.5) + Vector3.UP * 1.0, 60.0)
			if tunggu == 130:
				_simpan("tepi_tengah")
				var s5 := b.alur.s_idx(84)
				_lihat(b.alur.posisi(s5, 0.0) + Vector3.UP * 4.0, b.alur.posisi(s5 + 30.0, 0.0) + Vector3.UP * 1.0, 65.0)
			if tunggu == 160:
				_simpan("tepi_hulu")
				_lepas()
				var p := b.pemain
				var c: Dictionary = b.cadangan[0]
				p.pulihkan(c["pos"], c["yaw"])
				tahap = 4
				tunggu = 0
		4:
			if tunggu == 40:
				var pp := b.perahu[1].posisi_tampil()
				var kn := b.perahu[1].maju().cross(Vector3.UP)
				_lihat(pp + kn * 4.5 + b.perahu[1].maju() * 2.5 + Vector3.UP * 1.8, pp + Vector3.UP * 0.5, 50.0)
			if tunggu == 42:
				_simpan("perahu_dekat")
				_lepas()
			if tunggu == 60:
				_simpan("dekat")
				b.pemain.tenggelamkan()
			if tunggu == 140:
				_simpan("tenggelam")
				print("SELESAI")
				quit()
	return false
