extends SceneTree

var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _skrip(folder: String) -> PackedStringArray:
	var hasil := PackedStringArray()
	for f in DirAccess.get_files_at(folder):
		if f.ends_with(".gd"):
			hasil.append(folder + "/" + f)
	for d in DirAccess.get_directories_at(folder):
		hasil.append_array(_skrip(folder + "/" + d))
	return hasil

func _initialize() -> void:
	var pelanggar := PackedStringArray()
	for f in _skrip("res://scripts"):
		if FileAccess.get_file_as_string(f).contains("JavaScriptBridge.eval"):
			pelanggar.append(f)
	cek(pelanggar.is_empty(), "tidak ada eval di web (diblokir CSP) %s" % ", ".join(pelanggar))
	cek(JedaWeb.simpanan("x") == "" and JedaWeb.tepi_aman().is_empty(), "di luar web, halaman tidak dipanggil")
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
