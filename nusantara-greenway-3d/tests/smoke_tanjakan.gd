extends SceneTree

const DASAR := Vector3(0, 900, 0)
const SUDUT := [15.0, 26.0, 36.0, 44.0]

var main: Node3D
var k: KarakterJalan
var frame := 0
var gagal := 0
var ke := -1
var lama := 0
var awal := Vector3.ZERO
var naik := {}

func _initialize() -> void:
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "candi", "xp": 0, "koin": 0, "artefak": [], "karakter": "rutu"}))
	f.close()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _kotak(p: Vector3, u: Vector3, miring := 0.0) -> void:
	var b := StaticBody3D.new()
	var c := CollisionShape3D.new()
	var s := BoxShape3D.new()
	s.size = u
	c.shape = s
	b.add_child(c)
	main.add_child(b)
	b.global_transform = Transform3D(Basis(Vector3.RIGHT, miring), p)

func _bangun() -> void:
	for i in SUDUT.size():
		var x := float(i) * 20.0
		var a := deg_to_rad(SUDUT[i])
		_kotak(DASAR + Vector3(x, -0.5, 5.0), Vector3(6, 1, 10))
		_kotak(DASAR + Vector3(x, 0, 0) + Vector3(0, sin(a) * 10.0 - cos(a) * 0.5, -cos(a) * 10.0 - sin(a) * 0.5), Vector3(6, 1, 20), a)
	_kotak(DASAR + Vector3(80, -0.5, 5.0), Vector3(6, 1, 10))
	_kotak(DASAR + Vector3(80, -0.28, -6.0), Vector3(6, 1, 12))
	_kotak(DASAR + Vector3(100, -0.5, 0.0), Vector3(12, 1, 30))
	_kotak(DASAR + Vector3(100, 1.0, -1.0), Vector3(0.5, 2, 0.5))

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.lanjutkan_petualangan()
	if frame < 60 or main.karakter == null:
		return false
	if ke == -1:
		k = main.karakter
		main.layar.set_process(false)
		main.layar.set_physics_process(false)
		k.batas = Callable()
		k.lantai_y = 100.0
		_bangun()
		_siap(0)
		return false
	lama += 1
	k.terkunci = false
	k.yaw_kamera = 0.0
	k.arah_masuk = Vector2(0, -1) if lama > 20 else Vector2.ZERO
	if ke < SUDUT.size():
		if lama == 90:
			awal = k.global_position
		if lama == 150:
			var d := k.global_position - awal
			naik[SUDUT[ke]] = Vector2(d.x, d.z).length()
			cek(naik[SUDUT[ke]] > KarakterJalan.LARI * 0.85 and naik[SUDUT[ke]] < KarakterJalan.LARI * 1.15, "menanjak %d derajat hampir secepat di tanah rata (%.1f dari %.1f m/s)" % [SUDUT[ke], naik[SUDUT[ke]], KarakterJalan.LARI])
			_siap(ke + 1)
		return false
	if ke == SUDUT.size():
		if lama == 170:
			cek(k.global_position.z < awal.z - 6.0, "bibir lantai 22 cm bisa dilewati tanpa melompat (%.1f m)" % (awal.z - k.global_position.z))
			_siap(ke + 1)
		return false
	if lama == 170:
		cek(k.global_position.z < awal.z - 6.0, "berjalan lurus ke tiang, karakter mengelak sendiri (%.1f m)" % (awal.z - k.global_position.z))
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
		return true
	return false

func _siap(i: int) -> void:
	ke = i
	lama = 0
	awal = DASAR + Vector3(float(i) * 20.0, 0.1, 3.0)
	k.arah_masuk = Vector2.ZERO
	k.velocity = Vector3.ZERO
	k.tempatkan(awal, PI)
