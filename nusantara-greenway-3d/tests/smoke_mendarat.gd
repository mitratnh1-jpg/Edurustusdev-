extends SceneTree

const SETELAH := 45
const LAMA := 4300

var main: Node3D
var frame := 0
var gagal := 0
var lalu := {}
var lalu2 := {}
var udara := 0
var sisa := 0
var mendarat := 0
var laju_jatuh := 1.0
var angguk := 0.0
var sentak := 0.0
var tinggi_kamera := 0.0
var sudut_kamera := 0.0
var tekan := 0.0
var rasio_min := INF
var rasio_maks := 0.0
var letak: Array[int] = []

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
	if frame < LAMA:
		return false
	cek(mendarat >= 4, "%d pendaratan terukur di titik %s" % [mendarat, letak])
	cek(rasio_min > 0.85 and rasio_maks < 1.1, "laju asli di aspal sama dengan penghitung (%.2f sampai %.2f kali)" % [rasio_min, rasio_maks])
	cek(laju_jatuh > 0.85, "laju tidak anjlok sesudah mendarat (sisa paling kecil %.0f%%)" % (laju_jatuh * 100.0))
	cek(angguk < 2.2 and sentak < 0.9, "badan mengikuti jalan tanpa menyentak (%.2f derajat per bingkai, perubahan %.2f)" % [angguk, sentak])
	cek(tinggi_kamera < 0.03 and sudut_kamera < 0.25, "kamera tidak menyentak (naik-turun %.3f m, sudut %.2f derajat)" % [tinggi_kamera, sudut_kamera])
	cek(tekan < -0.02 and tekan > -0.088, "suspensi menekan lembut tanpa mentok (%.0f mm)" % (tekan * 1000.0))
	DirAccess.remove_absolute(Petualangan.BERKAS)
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true

func _catat() -> void:
	if frame < 60 or main.kart == null:
		return
	var k: KartController = main.kart
	var rig := k.visual as KartRig
	var kam := root.get_camera_3d()
	var kini := {
		"angguk": rad_to_deg(asin(clampf(-rig.akar.global_basis.z.y, -1.0, 1.0))),
		"tinggi": kam.global_position.y,
		"sudut": rad_to_deg(asin(clampf(-kam.global_basis.z.y, -1.0, 1.0))),
	}
	var datar := Vector2(k.velocity.x, k.velocity.z).length()
	if k.is_on_floor():
		if udara >= 8:
			sisa = SETELAH
			mendarat += 1
			letak.append(main.trek.indeks_terdekat(k.global_position))
		udara = 0
	else:
		udara += 1
	if k.is_on_floor() and k.kecepatan > 12.0 and k.waktu_benturan <= 0.0 and k.dorongan == Vector3.ZERO:
		var miring := maxf(k.get_floor_normal().y, 0.5)
		rasio_min = minf(rasio_min, datar / (k.kecepatan * miring))
		rasio_maks = maxf(rasio_maks, datar / (k.kecepatan * miring))
	if (sisa > 0 or udara > 0) and not lalu2.is_empty():
		sisa -= 1
		tekan = minf(tekan, rig.turun_badan)
		if k.is_on_floor() and k.waktu_benturan <= 0.0:
			laju_jatuh = minf(laju_jatuh, datar / maxf(k.kecepatan, 1.0))
		angguk = maxf(angguk, absf(kini["angguk"] - lalu["angguk"]))
		sentak = maxf(sentak, absf(kini["angguk"] - 2.0 * lalu["angguk"] + lalu2["angguk"]))
		tinggi_kamera = maxf(tinggi_kamera, absf(kini["tinggi"] - 2.0 * lalu["tinggi"] + lalu2["tinggi"]))
		sudut_kamera = maxf(sudut_kamera, absf(kini["sudut"] - 2.0 * lalu["sudut"] + lalu2["sudut"]))
	lalu2 = lalu
	lalu = kini
