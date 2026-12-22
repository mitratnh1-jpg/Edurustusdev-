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
	root.get_viewport().get_texture().get_image().save_png(keluar + "rt_%s.png" % nama)
	print("SIMPAN ", nama)

func _lihat(dari: Vector3, ke: Vector3, fov := 60.0) -> void:
	if kam == null:
		kam = Camera3D.new()
		kam.far = 800.0
		main.add_child(kam)
	kam.fov = fov
	kam.global_transform = Transform3D(Basis(), dari).looking_at(ke, Vector3.UP)
	kam.current = true

func _taruh(r: RintanganJalan, s: float, menghadap_kamera := false) -> void:
	var k: KarakterJalan = main.karakter
	var p := r.titik(s)
	p.y = r.y_tanah + 0.2
	var maju := r.arah(s)
	var a := atan2(maju.x, maju.z)
	k.tempatkan(p, a + (PI if menghadap_kamera else 0.0))

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
	if frame == 12:
		main.mulai_petualangan()
	var k: KarakterJalan = main.karakter
	if k == null or not k.is_physics_processing() or frame < 60:
		return false
	var r: RintanganJalan = main.rintangan
	r.aktif = false
	tunggu += 1
	if tunggu < 10:
		return false
	tunggu = 0
	var rc := RintanganJalan.rencana()
	var s_kayu: float = rc["kayu"][0] * r.total
	var s_pal: float = rc["palang"][0][0] * r.total
	var s_kotak: float = rc["kotak"][0] * r.total
	var mid_parit := (r.parit.x + r.parit.y) / 2.0
	match tahap:
		0:
			_taruh(r, s_kayu - 2.2)
			var m := r.arah(s_kayu)
			_lihat(r.titik(s_kayu - 7.0) + m.cross(Vector3.UP) * 2.5 + Vector3.UP * 3.0, r.titik(s_kayu) + Vector3.UP * 0.6)
		1:
			_simpan("kayu")
			_taruh(r, s_pal - 2.6)
			var m := r.arah(s_pal)
			_lihat(r.titik(s_pal - 7.0) + m.cross(Vector3.UP) * -2.5 + Vector3.UP * 3.2, r.titik(s_pal) + Vector3.UP * 0.5)
		2:
			_simpan("palang")
			_taruh(r, r.parit.x - 1.0)
			var m := r.arah(mid_parit)
			_lihat(r.titik(r.parit.x - 6.0) + m.cross(Vector3.UP) * 3.0 + Vector3.UP * 4.0, r.titik(mid_parit) + Vector3.UP * 0.3)
		3:
			_simpan("parit")
			_taruh(r, s_kotak - 3.0)
			var m := r.arah(s_kotak)
			_lihat(r.titik(s_kotak - 8.0) + m.cross(Vector3.UP) * 2.0 + Vector3.UP * 2.6, r.titik(s_kotak) + Vector3.UP * 1.4)
		4:
			_simpan("kotak")
			_taruh(r, 6.0, true)
			var m := r.arah(6.0)
			var muka := k.global_position + Vector3.UP * 1.25
			_lihat(muka - m * 2.6 + Vector3.UP * 0.25, muka, 40.0)
		5, 6, 7, 8:
			_simpan("wajah_%d" % (tahap - 4))
			if tahap == 6:
				k.reaksi("gembira", 3.0)
			if tahap == 7:
				k.reaksi("terkejut", 3.0)
			if tahap == 8:
				return true
	tahap += 1
	return false
