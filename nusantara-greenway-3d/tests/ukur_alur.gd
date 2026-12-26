extends SceneTree

const BABAK := ["", "dermaga", "sungai", "laut", "pulau", "ulang_gua", "gua", "perut", "jantung", "kampung"]

var main: Node3D
var f := 0
var lalu := 0
var tahap := "muat"
var di := 0
var awal := 0
var catatan := {}
var node_lalu := 0
var urutan: Array[String] = []
var lama := int(OS.get_environment("LAMA")) if OS.get_environment("LAMA") != "" else 900
var acak := RandomNumberGenerator.new()

func _initialize() -> void:
	acak.seed = 4
	KualitasAdaptif.paksa_sentuh = true
	Petualangan.new().simpan()
	if OS.get_environment("REKAM") == "1":
		PerekamPerforma.atur(true, root)
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _ganti(nama: String) -> void:
	tahap = nama
	awal = f
	urutan.append(nama)

func _process(_dt: float) -> bool:
	var kini := Time.get_ticks_usec()
	var ms := (kini - lalu) / 1000.0
	lalu = kini
	f += 1
	if not catatan.has(tahap):
		catatan[tahap] = []
	var node := int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT))
	catatan[tahap].append([ms, f - awal, node - node_lalu, float(main.layar.layar_hitam.color.a) if main.layar != null and is_instance_valid(main.layar) else 0.0])
	node_lalu = node
	match tahap:
		"muat":
			if f == 60:
				KualitasAdaptif.atur_mode(int(OS.get_environment("MODE")) if OS.get_environment("MODE") != "" else 1, root)
				main.intro_aktif = false
				main.menu.kuis_aktif = false
				main.mulai_balapan("rutu")
				main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
				_ganti("mulai")
		"mulai":
			if main.race.tahap == RaceManager.Tahap.BERJALAN and main.race.waktu > 1.0:
				_ganti("balap")
		"balap":
			if main.race.waktu > 14.0:
				for p in main.race.pembalap:
					p.putaran = main.race.jumlah_putaran - 1
				main.race.pemain().putaran = main.race.jumlah_putaran
				_ganti("sesudah finis")
		"sesudah finis":
			if main.hud.panel_hasil.visible:
				_ganti("papan hasil")
		"papan hasil":
			if main.mode_jalan:
				_ganti("turun kart")
		_:
			if f % 50 == 0 and main.layar != null:
				main.layar.stik_arah = Vector2.RIGHT.rotated(acak.randf() * TAU)
			if f - awal > lama:
				di += 1
				if di >= BABAK.size():
					_nilai()
					return true
				main._bersihkan_balapan()
				main.mulai_balapan("rutu")
				main.mulai_petualangan(BABAK[di])
				_ganti(BABAK[di])
	return false

func _nilai() -> void:
	for t in urutan:
		var isi: Array = catatan[t]
		var ms: Array = isi.map(func(x: Array) -> float: return x[0])
		ms.sort()
		var tengah: float = ms[ms.size() / 2]
		var berat: Array = isi.filter(func(x: Array) -> bool: return x[0] > tengah * 1.6 + 5.0)
		print("ALUR %-14s n %d tengah %.1f p99 %.1f maks %.1f berat %d" % [t, ms.size(), tengah, ms[int(ms.size() * 0.99)], ms[-1], berat.size()])
		berat.sort_custom(func(a: Array, b: Array) -> bool: return a[0] > b[0])
		for x: Array in berat.slice(0, 8):
			print("     gambar +%d: %.1f ms, node %+d, tirai %.2f" % [x[1], x[0], x[2], x[3]])
	quit()
