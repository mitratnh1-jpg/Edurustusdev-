extends SceneTree

var main: Node3D
var frame := 0
var tahap := 0
var waktu := 0.0
var keluar := "/tmp/claude-0/s/584849897831/scratchpad/"
var kam_lain: Camera3D

func _initialize() -> void:
	if FileAccess.file_exists(Petualangan.BERKAS):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func _simpan(nama: String) -> void:
	root.get_viewport().get_texture().get_image().save_png(keluar + "jl_%s.png" % nama)
	print("SIMPAN ", nama)

func _ke(p: Vector3, hadap: Vector3) -> void:
	var k: KarakterJalan = main.karakter
	k.global_position = p + Vector3.UP * 0.3
	k.velocity = Vector3.ZERO
	main.kamera_jalan.ikuti(k, main.kamera_jalan.global_transform, atan2(-hadap.x, -hadap.z), 0.05)

func _jawab() -> void:
	var pn: PanelKuis = main.jelajah.panel
	if pn.aktif:
		pn._pilih(int(pn.soal["benar"]))
	pn._lanjut()

func _process(dt: float) -> bool:
	frame += 1
	waktu += dt
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
	if frame == 12:
		main.mulai_petualangan()
	var k: KarakterJalan = main.karakter
	if k == null or not k.is_physics_processing() or k.terkunci and tahap == 0:
		return false
	var j: JelajahCandi = main.jelajah
	match tahap:
		0:
			k.global_position = (main.jalur.rancangan["gerbang"] as Vector3) + Vector3.UP * 0.5
			tahap = 1
			waktu = 0.0
		1:
			if j.aktif and waktu > 0.5:
				kam_lain = Camera3D.new()
				main.add_child(kam_lain)
				kam_lain.far = 800.0
				var g: Vector3 = main.jalur.rancangan["gerbang"]
				var pos := g + (g - j.c).normalized() * 10.0 + Vector3.UP * 14.0
				kam_lain.global_transform = Transform3D(Basis(), pos).looking_at(j.c + Vector3.UP * (j.y0 + 4.0), Vector3.UP)
				kam_lain.current = true
				tahap = 2
				waktu = 0.0
		2:
			if waktu > 0.6:
				_simpan("ikhtisar")
				var pos := j.titik_sumbu(52.0, j.y0 + 6.0, 16.0)
				kam_lain.global_transform = Transform3D(Basis(), pos).looking_at(j.titik_sumbu(18.0, j.y0 + 8.0), Vector3.UP)
				tahap = 3
				waktu = 0.0
		3:
			if waktu > 0.6:
				_simpan("tangga_samping")
				kam_lain.current = false
				main.kamera_jalan.current = true
				var p: Vector2 = j.profil[3]
				_ke(j.titik_sumbu(p.x - 1.0, p.y), -j.depan)
				tahap = 4
				waktu = 0.0
		4:
			main.layar.stik_arah = Vector2(0, -1)
			if waktu > 1.0:
				_simpan("mendaki")
				main.layar.stik_arah = Vector2.ZERO
				_ke(j.titik[0]["pos"], j.samping)
				tahap = 5
				waktu = 0.0
		5:
			if j.sibuk and waktu > 2.0 and not j.panel.visible:
				_simpan("relief")
				tahap = 6
		6:
			if j.panel.visible:
				_simpan("kuis")
				_jawab()
				_ke(j.titik[2]["pos"] + j.depan * 2.5, -j.depan)
				tahap = 7
				waktu = 0.0
		7:
			main.layar.stik_arah = Vector2.ZERO if j.sibuk else Vector2(0, -1)
			if j.sibuk and waktu > 2.2 and not j.panel.visible:
				_simpan("stupa")
				tahap = 8
		8:
			if j.panel.visible:
				_jawab()
				_ke(j.titik[3]["pos"] + j.depan * 1.5, -j.depan)
				tahap = 9
				waktu = 0.0
		9:
			main.layar.stik_arah = Vector2.ZERO if j.sibuk else Vector2(0, -1)
			if j.sibuk and waktu > 2.2 and not j.panel.visible:
				_simpan("puncak")
				tahap = 10
		10:
			if j.panel.visible:
				_jawab()
				_ke(j.titik_sumbu(9.5, j.y_atas + 3.0, 6.5), j.depan)
				tahap = 11
				waktu = 0.0
		11:
			if waktu > 1.5:
				_simpan("pemandangan")
				quit(0)
	return false
