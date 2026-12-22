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
	root.get_viewport().get_texture().get_image().save_png(keluar + "pp_%s.png" % nama)
	print("SIMPAN ", nama)

func _lihat(dari: Vector3, ke: Vector3) -> void:
	if kam == null:
		kam = Camera3D.new()
		kam.far = 800.0
		main.add_child(kam)
	kam.global_transform = Transform3D(Basis(), dari).looking_at(ke, Vector3.UP)
	kam.current = true

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
	if frame == 12:
		main.mulai_petualangan()
	if frame < 40:
		return false
	var r: Dictionary = main.jalur.rancangan
	var bawah: Vector3 = r["bawah"]
	var keluar_v: Vector3 = r["keluar"]
	var maju: Vector3 = r["maju"]
	var g: Vector3 = r["gerbang"]
	var arah: Vector3 = r["arah_gerbang"]
	tunggu += 1
	if tunggu < 8:
		return false
	tunggu = 0
	match tahap:
		0:
			_lihat(bawah + keluar_v * 9.0 + maju * 3.0 + Vector3.UP * 2.4, bawah + keluar_v * 2.0 + maju * 3.0 + Vector3.UP * 1.6)
		1:
			_simpan("papan")
			_lihat(bawah + keluar_v * 14.0 - maju * 5.0 + Vector3.UP * 5.0, bawah + Vector3.UP * 1.5)
		2:
			_simpan("papan_jauh")
			_lihat(g - arah * 12.0 + Vector3.UP * 3.0, g + Vector3.UP * 4.5)
		3:
			_simpan("gapura")
			_lihat(g + arah * 10.0 + Vector3.UP * 3.0, g + Vector3.UP * 4.5)
		4:
			_simpan("gapura_balik")
			return true
	tahap += 1
	return false
