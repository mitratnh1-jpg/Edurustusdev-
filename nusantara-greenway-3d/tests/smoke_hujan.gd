extends SceneTree

const JAUH := 1.9
const PANDANG := 8
const LAMA := 4
const AMBANG := 0.02
const TEMPAT := [["kabin", Vector3(0.0, 5.7, -10.2), true], ["kabin kiri", Vector3(-1.4, 5.4, -10.2), true], ["palka belakang", Vector3(0.0, 2.3, -7.5), true], ["palka tengah", Vector3(0.0, 1.9, -1.8), true], ["palka depan", Vector3(0.0, 2.3, 2.0), true], ["dek", Vector3(0.0, 6.2, 5.0), false]]

var main: Node3D
var mata := Camera3D.new()
var f := 0
var ke := 0
var pandang := 0
var ada: Image
var titik := {}
var gagal := 0

func cek(benar: bool, pesan: String) -> void:
	print(("LULUS " if benar else "GAGAL ") + pesan)
	gagal += 0 if benar else 1

func _initialize() -> void:
	if DisplayServer.get_name() == "headless":
		print("LEWATI hujan: perlu layar, jalankan lewat xvfb-run")
		print("SELESAI gagal=0")
		quit()
		return
	var p := Petualangan.new()
	p.babak = "sungai"
	p.simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _process(_dt: float) -> bool:
	if main == null:
		return true
	f += 1
	if f == 5:
		main.lanjutkan_petualangan()
	if f == 120:
		main.pelayaran._mulai_badai()
	if f == 300:
		main.karakter.tempatkan(main.pelayaran.kapal.titik(Vector3(0.0, 4.3, -6.6)), 0.0)
		main.pelayaran.hujan.amount = 6000
	if f == 420:
		cek(main.pelayaran.hujan.emitting, "hujan turun saat badai")
		paused = true
		main.pelayaran.ombak.visible = false
		mata.far = JAUH
		mata.near = 0.02
		mata.fov = 58.0
		main.pelayaran.kapal.visual.add_child(mata)
		mata.make_current()
	if f < 425:
		return false
	var langkah := (f - 425) % LAMA
	var hujan: CPUParticles3D = main.pelayaran.hujan
	if langkah == 0:
		mata.position = TEMPAT[ke][1]
		mata.rotation = Vector3(0.0, TAU * pandang / PANDANG, 0.0)
		hujan.visible = true
	elif langkah == 1:
		ada = _gambar()
	elif langkah == 2:
		hujan.visible = false
	else:
		_banding(_gambar())
		pandang += 1
		if pandang == PANDANG:
			pandang = 0
			_nilai()
			ke += 1
	if ke >= TEMPAT.size():
		DirAccess.remove_absolute(Petualangan.BERKAS)
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
		return true
	return false

func _gambar() -> Image:
	RenderingServer.force_draw(false)
	return root.get_texture().get_image()

func _banding(tanpa: Image) -> void:
	var n := 0
	for y in range(0, tanpa.get_height(), 2):
		for x in range(0, tanpa.get_width(), 2):
			var a := ada.get_pixel(x, y)
			var b := tanpa.get_pixel(x, y)
			if absf(a.r - b.r) + absf(a.g - b.g) + absf(a.b - b.b) > AMBANG:
				n += 1
	titik[ke] = int(titik.get(ke, 0)) + n

func _nilai() -> void:
	var t: Array = TEMPAT[ke]
	if t[2]:
		cek(titik[ke] == 0, "%s kering: %d titik hujan dalam %.1f m" % [t[0], titik[ke], JAUH])
	else:
		cek(titik[ke] > 0, "%s tetap kena hujan: %d titik" % [t[0], titik[ke]])
