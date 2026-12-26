extends SceneTree

const LAMA := 520
const DESA := Vector2i(180, 250)
const BATAS_SUDUT := 0.12
const BATAS_GESER := 0.02

var main: Node3D
var frame := 0
var gagal := 0
var finis := -1
var arah := PackedVector3Array()
var letak := PackedVector3Array()
var fov := PackedFloat32Array()
var tinggi := PackedFloat32Array()
var beda := 0.0

func _initialize() -> void:
	Petualangan.new().simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	process_frame.connect(_catat)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
	if frame < 10 or main.race == null or main.race.tahap != RaceManager.Tahap.BERJALAN:
		return false
	if finis < 0 and main.race.waktu > 6.0:
		main.race.pemain().putaran = main.race.jumlah_putaran
		finis = frame
	if finis < 0:
		return false
	var k: KartController = main.kart
	var titik: int = main.trek.indeks_terdekat(k.global_position)
	if titik >= DESA.x and titik < DESA.y:
		tinggi.append(k.pos_kini.y)
		beda = maxf(beda, absf(k.pos_kini.y - k.global_position.y))
	if frame < finis + LAMA or titik < DESA.y:
		return false
	_nilai()
	DirAccess.remove_absolute(Petualangan.BERKAS)
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true

func _catat() -> void:
	if arah.size() > LAMA + 60 or main.kart == null or main.race == null or main.race.tahap != RaceManager.Tahap.BERJALAN or main.race.waktu < 5.0:
		return
	var kam := root.get_camera_3d()
	arah.append(-kam.global_basis.z)
	letak.append(kam.global_position - main.kart.visual.global_position)
	fov.append(kam.fov)

func _nilai() -> void:
	cek(arah.size() > LAMA and main.race.pemain().selesai, "%d gambar terukur sebelum dan sesudah finis" % arah.size())
	var sudut := 0.0
	var geser := 0.0
	var lebar := 0.0
	var di := 0
	var di_letak := 0
	for i in range(1, arah.size() - 1):
		var s := rad_to_deg((arah[i + 1] - 2.0 * arah[i] + arah[i - 1]).length())
		if s > sudut:
			sudut = s
			di = i
		var g := (letak[i + 1] - 2.0 * letak[i] + letak[i - 1]).length()
		if g > geser:
			geser = g
			di_letak = i
		lebar = maxf(lebar, absf(fov[i + 1] - 2.0 * fov[i] + fov[i - 1]))
	cek(sudut < BATAS_SUDUT, "arah kamera tidak meloncat saat finis dan saat sorotan juara berakhir (%.2f derajat di gambar %d)" % [sudut, di])
	cek(geser < BATAS_GESER, "letak kamera tidak meloncat (%.3f m di gambar %d)" % [geser, di_letak])
	cek(lebar < 0.15, "bukaan kamera tidak meloncat (%.2f)" % lebar)
	var getar := 0.0
	for i in range(1, tinggi.size() - 1):
		getar += pow(tinggi[i + 1] - 2.0 * tinggi[i] + tinggi[i - 1], 2.0)
	getar = 1000.0 * sqrt(getar / maxf(tinggi.size() - 2, 1))
	cek(tinggi.size() > 200 and getar < 2.5, "kart tidak bergetar naik-turun di jalan menurun Kampung Nusantara (%.1f mm, %d langkah)" % [getar, tinggi.size()])
	cek(beda <= KartController.SELISIH_TINGGI + 0.001, "badan yang tampil tetap menempel di jalan (paling jauh %.0f mm)" % (beda * 1000.0))
