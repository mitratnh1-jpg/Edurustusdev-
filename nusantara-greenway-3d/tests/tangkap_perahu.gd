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
	root.get_viewport().get_texture().get_image().save_png(keluar + "ph_%s.png" % nama)
	print("SIMPAN ", nama)

func _lihat(dari: Vector3, ke: Vector3, fov := 60.0) -> void:
	if kam == null:
		kam = Camera3D.new()
		kam.far = 800.0
		main.add_child(kam)
	kam.fov = fov
	kam.global_transform = Transform3D(Basis(), dari).looking_at(ke, Vector3.UP)
	kam.current = true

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
	if k == null or not k.is_physics_processing() and tahap == 0 or frame < 60:
		return false
	var b: BabakSungai = main.babak_sungai
	var r: Dictionary = b.dermaga.rancangan
	var samping: Vector3 = r["samping"]
	var hilir: Vector3 = r["hilir"]
	if tahap == 0:
		main.jalur.pemain = null
		main.jalur.sudah_sampai = true
		b.mulai(k, main.kamera_jalan, main.layar, main.petualangan, main.suara, main.jelajah.batasi)
		k.tempatkan(b.dermaga.titik_naik() + samping * 1.5, atan2(-samping.x, -samping.z))
		tahap = 1
		return false
	tunggu += 1
	if tunggu < 40:
		return false
	tunggu = 0
	var tambat: Vector3 = r["tambat"]
	match tahap:
		1:
			_lihat(tambat + hilir * 9.0 + samping * 6.0 + Vector3.UP * 5.0, (r["ujung"] as Vector3) + samping * 2.0)
		2:
			_simpan("dermaga")
			kam.current = false
			main.kamera_jalan.current = true
			b._saat_aksi()
		3:
			pass
		4:
			_simpan("naik")
			main.layar.stik_arah = Vector2(0, -1)
			main.kamera_jalan.yaw = b.perahu.yaw + PI
		5:
			pass
		6:
			main.layar.stik_arah = Vector2(0.9, -0.5)
		7:
			_simpan("belok")
			main.layar.stik_arah = Vector2(0, -1)
		8:
			main.layar.stik_arah = Vector2(0.15, -0.35)
			var p := b.perahu.posisi_tampil() + b.perahu.kecepatan * 0.66
			var f := b.perahu.maju()
			_lihat(p + f * 6.0 + f.cross(Vector3.UP) * 3.5 + Vector3.UP * 1.6, p + Vector3.UP * 0.6, 55.0)
		9:
			_simpan("samping")
			kam.current = false
			main.kamera_jalan.current = true
			var q := b.posisi_pelampung(0)
			_lihat(q + hilir * -8.0 + samping * 3.0 + Vector3.UP * 3.0, q + Vector3.UP * 0.8, 55.0)
		10:
			_simpan("pelampung")
			print("SELESAI")
			quit()
			return true
	tahap += 1
	return false
