extends SceneTree

const URUT := ["candi", "dermaga", "sungai", "pulau"]

var main: Node3D
var frame := 0
var gagal := 0
var ke := 0
var awal := Vector3.ZERO
var macet := 0
var pin := Vector3.ZERO

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _tulis(babak: String) -> void:
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": babak, "xp": 321, "koin": 0, "artefak": ["keping_prasasti", "keping_air"], "karakter": "kira"}))
	f.close()

func _initialize() -> void:
	_baru()

func _baru() -> void:
	_tulis(URUT[ke])
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	frame = 0

func _physics_process(_dt: float) -> bool:
	frame += 1
	var babak: String = URUT[ke]
	if frame == 5:
		var p := Petualangan.muat()
		cek(p.bisa_dilanjutkan() and p.babak == babak, "simpanan babak %s terbaca dan bisa dilanjutkan" % babak)
		main.rintangan_aktif = false
		main.lanjutkan_petualangan()
	if frame == 200:
		var k: KarakterJalan = main.karakter
		cek(k != null and main.mode_jalan, "[%s] langsung masuk petualangan tanpa balapan ulang" % babak)
		cek(main.sheet_pemain == "kira", "[%s] karakter tersimpan dipakai" % babak)
		cek(main.petualangan.xp == 321, "[%s] XP tersimpan dipulihkan" % babak)
		match babak:
			"candi":
				cek(main.jalur.pemain == k and not k.terkunci, "[candi] pemain berjalan di jalan setapak ke gerbang")
			"dermaga":
				cek(main.babak_sungai.tahap == "jalan", "[dermaga] babak dermaga aktif (%s)" % main.babak_sungai.tahap)
			"sungai":
				cek(main.babak_laut.tahap in ["intro", "muara", "laut"], "[sungai] lanjut ke babak laut (%s)" % main.babak_laut.tahap)
			"pulau":
				cek(main.jelajah_pulau.aktif and main.jelajah_pulau.jumlah_keping() == 2, "[pulau] keping tersimpan dipulihkan (%d/3)" % main.jelajah_pulau.jumlah_keping())
		awal = main.babak_laut.perahu.global_position if babak == "sungai" else k.global_position
	if frame > 200 and frame < 420:
		main.layar.stik_arah = Vector2(0, -1)
	if babak == "sungai" and frame == 430:
		var l: BabakLaut = main.babak_laut
		l.perahu.tersangkut.connect(func() -> void: macet += 1)
		pin = l.perahu.global_position
		l.perahu.batas_laut = func(_p: Vector3) -> Vector3: return pin
	if babak == "sungai" and frame > 430 and frame < 900:
		main.layar.stik_arah = Vector2(0, -1)
		if macet > 0 and frame < 899:
			var l2: BabakLaut = main.babak_laut
			l2.perahu.batas_laut = l2._batas
	if babak == "sungai" and frame == 900:
		var l3: BabakLaut = main.babak_laut
		cek(macet >= 1, "[sungai] perahu yang tertahan saat gas ditekan terdeteksi tersangkut (%d)" % macet)
		var d := Vector2(l3.perahu.global_position.x - pin.x, l3.perahu.global_position.z - pin.z).length()
		cek(d > 2.0 and l3.tahap in ["muara", "laut"], "[sungai] perahu dipindah ke jalur aman dan bisa lanjut (%.1f m, %s)" % [d, l3.tahap])
	if frame == 420 and babak == "sungai":
		var kini0: Vector3 = main.babak_laut.perahu.global_position
		cek(Vector2(kini0.x - awal.x, kini0.z - awal.z).length() > 4.0, "[sungai] perahu bisa bergerak setelah dilanjutkan")
	if frame == (900 if babak == "sungai" else 420):
		if babak != "sungai":
			var kini: Vector3 = main.karakter.global_position
			cek(Vector2(kini.x - awal.x, kini.z - awal.z).length() > 4.0, "[%s] pemain bisa bergerak setelah dilanjutkan (%.1f m)" % [babak, Vector2(kini.x - awal.x, kini.z - awal.z).length()])
		main.queue_free()
		ke += 1
		if ke >= URUT.size():
			DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
			print("SELESAI gagal=%d" % gagal)
			quit()
		else:
			_baru()
	return false
