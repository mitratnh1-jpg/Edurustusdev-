extends SceneTree

var main: Node
var gagal := 0
var bingkai := 0
var tahap := 0
var isi := {}

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _hitung() -> Dictionary:
	var h := {"node": 0, "titik": 0}
	for n: Node3D in [main.lingkungan, main.jalur, main.taman, main.rintangan, main.jelajah, main.babak_sungai, main.balap_sungai, main.babak_laut, main.pelayaran, main.jelajah_pulau, main.rintangan_pulau, main.rahasia_pulau]:
		h["node"] += n.find_children("*", "", true, false).size()
		h["titik"] += roundi(n.global_position.length() * 100.0)
	return h

func _buka(bertahap: bool) -> void:
	if main != null:
		root.remove_child(main)
		main.free()
	var skrip: GDScript = load("res://scripts/core/main.gd")
	skrip.set("bertahap", bertahap)
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	bingkai = 0
	tahap += 1

func _process(_dt: float) -> bool:
	bingkai += 1
	match tahap:
		0:
			_buka(false)
		1:
			cek(main.dunia_siap and main.langkah_dunia.is_empty(), "di luar web dunia dibangun sekaligus")
			isi = _hitung()
			_buka(true)
			cek(main.menu != null and not main.dunia_siap and main.langkah_dunia.size() == 10, "di web menu siap sebelum babak petualangan dibangun")
		2:
			if main.dunia_siap:
				cek(bingkai >= 8, "babak dibangun satu per bingkai (%d bingkai)" % bingkai)
				cek(str(_hitung()) == str(isi), "isi dunia sama dengan pembangunan sekaligus %s" % str(isi))
				cek(not main.rintangan.visible and not main.pelayaran.kapal.visible and not main.jelajah_pulau.visible, "babak yang belum dimainkan tersembunyi")
				tahap = 3
				bingkai = 0
			elif bingkai > 60:
				cek(false, "babak selesai dibangun")
				return _akhiri()
		3:
			if bingkai == 12:
				cek(KualitasAdaptif.aktif.pernah_uji, "kemampuan perangkat diuji setelah semuanya siap")
				_buka(true)
		4:
			if bingkai == 1:
				main.mulai_balapan("rutu")
				cek(main.dunia_siap and main.langkah_dunia.is_empty() and main.kart != null, "murid yang langsung memilih karakter tetap mendapat dunia lengkap")
			elif bingkai == 30:
				cek(main.kart != null and main.menu == null and str(_hitung()) == str(isi), "balapan berjalan dengan dunia yang sama")
				cek(KualitasAdaptif.aktif.bayangan_diganti.is_connected(main._panaskan), "penggantian bayangan tetap dipantau")
				return _akhiri()
	return false

func _akhiri() -> bool:
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal else 0)
	return true
