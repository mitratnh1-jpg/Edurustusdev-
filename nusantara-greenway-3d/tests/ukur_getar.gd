extends SceneTree

const BABAK := ["", "dermaga", "ulang_sungai", "sungai", "laut", "pulau", "ulang_gua", "gua", "perut", "jantung", "kampung"]

var main: Node3D
var f := 0
var tahap := "muat"
var di := 0
var awal := 0
var lama := int(OS.get_environment("LAMA")) if OS.get_environment("LAMA") != "" else 720
var acak := RandomNumberGenerator.new()
var benda := {}
var hasil := {}
var diperiksa := {}
var urutan: Array[String] = []

class Akhir:
	extends Node
	var saat := Callable()
	func _init() -> void:
		process_priority = 1000000
	func _process(_dt: float) -> void:
		saat.call()

func _initialize() -> void:
	acak.seed = 4
	KualitasAdaptif.paksa_sentuh = true
	Petualangan.new().simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	var akhir := Akhir.new()
	akhir.saat = _catat
	root.add_child(akhir)

func _ganti(nama: String) -> void:
	tahap = nama
	awal = f
	benda.clear()
	urutan.append(nama)

func _nama(n: Node) -> String:
	var p := n
	while p != null:
		if p.get_script() != null and p.get_script().resource_path != "":
			return p.get_script().resource_path.get_file().get_basename() + ("/" + String(n.name) if p != n and not String(n.name).begins_with("@") else ("" if p == n else "/" + n.get_class()))
		p = p.get_parent()
	return n.name

func _catat() -> void:
	if tahap in ["muat", "mulai"] or paused or f - awal < 100:
		return
	if (f - awal) % 60 == 40:
		for n: Node3D in main.find_children("*", "GeometryInstance3D", true, false) + main.find_children("*", "Camera3D", true, false):
			if n.is_visible_in_tree() and not benda.has(n):
				benda[n] = [n.global_position, 0, 0, 0, 0.0]
				diperiksa[tahap] = benda.size()
	for n: Variant in benda.keys():
		if not is_instance_valid(n):
			benda.erase(n)
			continue
		var b: Array = benda[n]
		var g: float = (n as Node3D).global_position.distance_to(b[0])
		b[0] = (n as Node3D).global_position
		if g < 0.00001:
			b[3] += 1
			continue
		if b[3] == 1 and b[4] > 0.004 and g > 0.004:
			b[2] += 1
		if b[3] <= 1:
			b[1] += 1
		b[3] = 0
		b[4] = g
		if b[2] >= 12 and b[2] > b[1] * 0.08:
			if not hasil.has(tahap):
				hasil[tahap] = {}
			hasil[tahap][_nama(n)] = "%d/%d" % [b[2], b[1]]

func _process(_dt: float) -> bool:
	f += 1
	match tahap:
		"muat":
			if f == 60:
				main.intro_aktif = false
				main.menu.kuis_aktif = false
				main.mulai_balapan("rutu")
				main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
				_ganti("mulai")
		"mulai":
			if main.race.tahap == RaceManager.Tahap.BERJALAN and main.race.waktu > 1.0:
				_ganti("balap")
		"balap":
			if main.race.waktu > 9.0:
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
				main.layar.panel_akhir.visible = false
			if f - awal > lama:
				di += 1
				if di >= BABAK.size():
					for t in urutan:
						print("GETAR %-14s benda %d %s" % [t, diperiksa.get(t, 0), hasil.get(t, "bersih")])
					quit()
					return true
				main._bersihkan_balapan()
				main.mulai_balapan("rutu")
				main.mulai_petualangan(BABAK[di])
				_ganti(BABAK[di])
	return false
