extends SceneTree

var main: Node3D
var f := 0
var lalu := 0
var tahap := "muat"
var awal := 0
var ke := 0
var lama := {}
var kata := PackedStringArray()

func _initialize() -> void:
	KualitasAdaptif.paksa_sentuh = true
	Petualangan.new().simpan()
	root.size = Vector2i(3200, 2136)
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _tulis(nama: String) -> void:
	var isi: Array = lama.get(nama, [])
	var urut := isi.duplicate()
	urut.sort()
	print("KARTU %-14s n %d tengah %.1f maks %.1f | awal %s" % [nama, isi.size(), urut[urut.size() / 2], urut[-1], ", ".join(isi.slice(0, 10).map(func(x: float) -> String: return "%.1f" % x))])

func _process(_dt: float) -> bool:
	var kini := Time.get_ticks_usec()
	var ms := (kini - lalu) / 1000.0
	lalu = kini
	f += 1
	if not lama.has(tahap):
		lama[tahap] = []
	lama[tahap].append(ms)
	match tahap:
		"muat":
			if f == 60:
				KualitasAdaptif.atur_mode(1, root)
				main.intro_aktif = false
				main.menu.kuis_aktif = true
				main.mulai_balapan("rutu")
				main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
				tahap = "mulai"
		"mulai":
			if main.race.tahap == RaceManager.Tahap.BERJALAN and main.race.waktu > 3.0:
				tahap = "balap"
				awal = f
		"balap":
			if f - awal > 200:
				ke += 1
				var t := Time.get_ticks_usec()
				main.kuis._tanya()
				var t2 := Time.get_ticks_usec()
				main.kuis.alih.tuntas()
				print("KARTU %d ambil soal %.1f ms, tampil %.1f ms" % [ke, (t2 - t) / 1000.0, (Time.get_ticks_usec() - t2) / 1000.0])
				tahap = "buka %d" % ke
				awal = f
		_:
			if tahap.begins_with("buka") and f - awal > 90:
				_tulis(tahap)
				var t := Time.get_ticks_usec()
				main.kuis.panel._pilih(int(main.kuis.panel.soal["benar"]))
				print("KARTU %d jawab %.1f ms" % [ke, (Time.get_ticks_usec() - t) / 1000.0])
				tahap = "jawab %d" % ke
				awal = f
			elif tahap.begins_with("jawab") and f - awal > 60:
				_tulis(tahap)
				var t := Time.get_ticks_usec()
				main.kuis.panel._lanjut()
				print("KARTU %d lanjut %.1f ms" % [ke, (Time.get_ticks_usec() - t) / 1000.0])
				tahap = "sesudah %d" % ke
				awal = f
			elif tahap.begins_with("sesudah") and f - awal > 120:
				_tulis(tahap)
				if ke == 4:
					_tulis("balap")
					quit()
					return true
				tahap = "balap"
				awal = f
	return false
