extends SceneTree

var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _initialize() -> void:
	for nama in ["Mesin", "SFX", "Suara"]:
		cek(AudioServer.get_bus_index(nama) != -1, "bus %s sudah ada sejak engine mulai (wajib untuk suara di web)" % nama)
	cek(JedaWeb.pasang(root) == null, "di luar web tidak dipasang")
	var j := JedaWeb.new()
	root.add_child(j)
	Engine.time_scale = 1.0
	AudioServer.set_bus_mute(0, true)
	j.atur(true)
	cek(Engine.time_scale == 0.0, "jeda membekukan waktu game")
	cek(paused, "jeda membekukan node game")
	j.atur(false)
	cek(Engine.time_scale == 1.0, "lanjut memulihkan waktu game")
	cek(not paused, "lanjut mencairkan node game")
	cek(AudioServer.is_bus_mute(0), "pilihan Suara: Mati milik pemain tidak diubah")
	AudioServer.set_bus_mute(0, false)
	paused = true
	j.atur(true)
	j.atur(false)
	cek(paused, "jeda saat kuis tetap membiarkan kuis terjeda")
	paused = false
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
