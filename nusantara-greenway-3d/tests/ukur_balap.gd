extends SceneTree

var main: Node3D
var frame := 0
var lalu := 0
var fisika := 0
var berkas: FileAccess
var baris := PackedStringArray()
var mulai := 0
var finis := -1
var rekam_lalu := 0

func _initialize() -> void:
	KualitasAdaptif.paksa_sentuh = true
	Petualangan.new().simpan()
	if OS.get_environment("REKAM") == "1":
		PerekamPerforma.atur(true, root)
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	baris.append("elapsed_s,frame_ms,x,y,z,speed,segment,quality,draw_calls,objects,cpu_ms,physics_ms,ram_mb,putaran,bayangan,segitiga")

func _process(_dt: float) -> bool:
	var kini := Time.get_ticks_usec()
	var ms := (kini - lalu) / 1000.0
	lalu = kini
	frame += 1
	if frame == 5:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
		KualitasAdaptif.atur_mode(int(OS.get_environment("MODE")) if OS.get_environment("MODE") != "" else 1, root)
		main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
	if frame < 10 or main.race.tahap < RaceManager.Tahap.BERJALAN:
		return false
	if mulai == 0:
		mulai = frame
	if main.race.pemain().selesai and finis < 0:
		finis = frame
	var k: KartController = main.kart
	var rekam: int = PetaBayangan.aktif.jumlah_rekam
	var sibuk := 2 if rekam != rekam_lalu else int(PetaBayangan.aktif.petak >= 0 or PetaBayangan.aktif.selaras >= 0)
	rekam_lalu = rekam
	baris.append("%.3f,%.3f,%.2f,%.2f,%.2f,%.2f,s%02d,%d,%d,%d,%.3f,,%.1f,%d,%d,%d" % [(frame - mulai) / 60.0, ms, k.global_position.x, k.global_position.y, k.global_position.z, k.kecepatan, main.trek.indeks_terdekat(k.global_position) * 48 / main.trek.jumlah, KualitasAdaptif.tingkat_efektif(), Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME), Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME), ms, OS.get_static_memory_usage() / 1048576.0, main.race.pemain().putaran, sibuk, Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)])
	var batas := int(OS.get_environment("BATAS"))
	if finis > 0 and frame > finis + 600 or batas > 0 and frame - mulai > batas:
		berkas = FileAccess.open(OS.get_environment("HASIL"), FileAccess.WRITE)
		berkas.store_string("\n".join(baris))
		berkas.close()
		if PerekamPerforma.aktif != null:
			PerekamPerforma.aktif.susun()
			WorkerThreadPool.wait_for_task_completion(PerekamPerforma.aktif.tugas)
			PerekamPerforma.aktif._cek_susunan()
			print(PerekamPerforma.aktif.teks_laporan)
		quit()
		return true
	return false
