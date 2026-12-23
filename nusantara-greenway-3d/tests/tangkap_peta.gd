extends SceneTree

var main: Node3D
var frame := 0
var jalan := false
var keluar := "user://"

func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size() > 0:
		keluar = a[0]
	var laut := a.has("laut")
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "sungai" if laut else "laut", "xp": 120, "koin": 0, "artefak": [], "karakter": "rutu"}))
	f.close()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _simpan(nama: String) -> void:
	await process_frame
	await process_frame
	root.get_viewport().get_texture().get_image().save_png("%s/layar_%s.png" % [keluar, nama])
	print("SIMPAN ", nama)

func _jeda(n: int) -> void:
	for i in n:
		await physics_frame

func _jalankan() -> void:
	jalan = true
	PengawasInput.alat = PengawasInput.Alat.SENTUH
	await _jeda(40)
	main.layar.spanduk.visible = false
	await _simpan("0_dermaga")
	var k: KarakterJalan = main.karakter
	var j: Array = main.lingkungan.pulau.jalan_setapak
	for n: Array in [["1_jalan", 14], ["2_hutan", 40]]:
		var p: Vector3 = j[n[1]]
		var d: Vector3 = j[int(n[1]) + 1] - p
		main.kamera_jalan.sorotan = false
		k.tempatkan(Vector3(p.x, main.lingkungan.pulau.tinggi(p.x, p.z) + 0.2, p.z), atan2(d.x, d.z))
		main.kamera_jalan.ikuti(k, main.kamera_jalan.global_transform, atan2(-d.x, -d.z), 0.05)
		await _jeda(50)
		main.layar.spanduk.visible = false
		await _simpan(n[0])
	var peta: PetaNavigasi = main.layar.peta
	peta.buka()
	await create_timer(0.6, true).timeout
	await _simpan("3_peta")
	peta._jawab(peta.tombol.find(peta.tombol.filter(func(b: Button) -> bool: return b.text != peta.kunci)[0]))
	await _simpan("4_salah")
	for n in 2:
		for b in peta.tombol:
			if b.text == peta.kunci:
				peta._jawab(peta.tombol.find(b))
				break
		await create_timer(0.4, true).timeout
		await _simpan("%d_benar" % (5 + n))
		await create_timer(1.9, true).timeout
	quit()

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.lanjutkan_petualangan()
	if not jalan and frame > 30 and main.karakter != null and main.jelajah_pulau.aktif and not main.karakter.terkunci:
		_jalankan()
	return false
