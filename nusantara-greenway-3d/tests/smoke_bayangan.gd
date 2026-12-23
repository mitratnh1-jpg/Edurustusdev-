extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var rekam_awal := 0

func _initialize() -> void:
	KualitasAdaptif.paksa_sentuh = true
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _matahari() -> DirectionalLight3D:
	return get_nodes_in_group(TouchControls.GRUP_MATAHARI)[0]

func _process(_dt: float) -> bool:
	frame += 1
	var p := PetaBayangan.aktif
	if frame == 3:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		KualitasAdaptif.aktif.set_process(false)
		KualitasAdaptif.atur_mode(KualitasAdaptif.Mode.TINGGI, root)
	if frame == 30:
		cek(p.nyala and not _matahari().shadow_enabled, "di HP, bayangan memakai rekaman dan bayangan tiap gambar mati")
		cek(p.benda.size() > 50, "benda diam terdaftar (%d)" % p.benda.size())
		var kart_ikut := false
		for b in p.benda:
			kart_ikut = kart_ikut or main.kart.is_ancestor_of(b["n"])
		cek(not kart_ikut, "kart yang bergerak tidak direkam")
		var q: Vector3 = p.letak * main.kart.global_position
		cek(q.x > 0.05 and q.x < 0.95 and q.y > 0.05 and q.y < 0.95 and q.z > 0.0 and q.z < 1.0, "kart berada di dalam daerah rekaman")
		cek(PetaBayangan.arah_jatuh().is_normalized(), "bayangan kart dan karakter jatuh menjauhi matahari")
		var kode := PetaBayangan.sisipkan("shader_type spatial;\nvoid fragment() {\n\tALBEDO = vec3(1.0);\n}\n")
		cek(kode.contains("void light()") and kode.contains("void vertex()"), "bahan alam menerima bayangan rekaman")
		cek(not PetaBayangan.terima("shader_type spatial;\nrender_mode unshaded;\n"), "bahan tanpa cahaya tidak diubah")
		rekam_awal = p.jumlah_rekam
	if frame == 90:
		cek(p.jumlah_rekam - rekam_awal <= 6, "tidak merekam terus-menerus saat kart diam (%d kali)" % (p.jumlah_rekam - rekam_awal))
		KualitasAdaptif.atur_mode(KualitasAdaptif.Mode.RENDAH, root)
		cek(not p.nyala and p.benda.is_empty() and p.layar == null, "grafik Rendah tidak memakai rekaman bayangan sama sekali")
		cek(root.msaa_3d == Viewport.MSAA_DISABLED, "grafik Rendah tanpa penghalus tepi")
		KualitasAdaptif.paksa_sentuh = false
		KualitasAdaptif.atur_mode(KualitasAdaptif.Mode.TINGGI, root)
		cek(_matahari().shadow_enabled and is_equal_approx(_matahari().light_energy, KualitasAdaptif.energi_dasar(_matahari())), "di komputer, bayangan dan cahaya asli tetap dipakai")
		cek(not p.nyala, "rekaman mati saat bayangan asli menyala")
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
	return false
