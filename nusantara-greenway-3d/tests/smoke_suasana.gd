extends SceneTree

const MUSIK := ["balap", "jelajah", "tegang", "laut", "pulau", "gua", "badai", "kampung", "latar_hutan", "latar_gua"]
const NADA := ["dramatis", "misteri", "bahagia", "fanfare"]

var main: Node3D
var frame := 0
var gagal := 0
var lanjut := 0

func _initialize() -> void:
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 5:
		_berkas()
		_ucapan()
		cek(main._musik_babak() == "jelajah" and main._latar_babak() == "", "menu memakai musik jelajah tanpa suara latar")
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
	if frame == 60:
		cek(main._musik_babak() == "balap", "balapan memakai musik balap")
		_hasil()
	if frame == 70:
		_babak()
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
	return false

func _berkas() -> void:
	for nama: String in MUSIK:
		var lagu := load(PemutarMusik.FOLDER + nama + ".ogg") as AudioStreamOggVorbis
		cek(lagu != null and lagu.get_length() > 5.0, "berkas %s ada" % nama)
	for nama: String in NADA:
		cek(load(AudioManager.FOLDER + nama + ".ogg") != null, "nada %s ada" % nama)
	var kosong := 0
	for judul: Array in LayarJalan.NADA_ADEGAN.values():
		for teks: String in judul:
			if not _ada_di_kode(teks):
				kosong += 1
				print("INFO judul tidak dipakai: ", teks)
	cek(kosong == 0, "semua judul bernada masih dipakai di permainan")

func _ada_di_kode(teks: String) -> bool:
	for f in DirAccess.get_files_at("res://scripts/petualangan"):
		if f.ends_with(".gd") and f != "layar_jalan.gd":
			var isi := FileAccess.get_file_as_string("res://scripts/petualangan/" + f)
			if isi.contains("umumkan(\"" + teks) or isi.contains("_kabari_tugas(\"" + teks):
				return true
	return false

func _ucapan() -> void:
	var tanpa := PackedStringArray()
	for id: String in Warga.ORANG:
		if Ucapan.suara_untuk(Warga.nama(id)).is_empty():
			tanpa.append(id)
	var usang := PackedStringArray()
	for id: String in Warga.ORANG:
		var asal := (load(TubuhMurid.jalur(Warga.ORANG[id]["tubuh"])) as PackedScene).instantiate()
		var titik := ((asal.get_node("Rangka/Badan") as MeshInstance3D).mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
		asal.free()
		var warna: PackedByteArray = (load(Warga.jalur(id)) as Resource).get_meta("warna", PackedByteArray()) if ResourceLoader.exists(Warga.jalur(id)) else PackedByteArray()
		if warna.is_empty() or warna.size() != titik * 20:
			usang.append(id)
	cek(usang.is_empty(), "warna warga cocok dengan model tubuhnya %s" % str(usang))
	for id: String in DaftarKarakter.DATA:
		if Ucapan.suara_untuk(DaftarKarakter.nama(id)).is_empty():
			tanpa.append(id)
	for awak: Dictionary in Pelayaran.AWAK.values():
		if Ucapan.suara_untuk(awak["nama"]).is_empty():
			tanpa.append(awak["nama"])
	cek(tanpa.is_empty(), "semua tokoh punya suara %s" % str(tanpa))
	cek(Ucapan.suara_untuk("Awas buaya!").is_empty(), "judul biasa tidak dibacakan")
	AudioServer.set_bus_mute(0, false)
	Ucapan.nyala = true
	Ucapan.terakhir = {}
	Ucapan.ucapkan("Kapten Daeng", "\"Angkat sauh!\"")
	cek(Ucapan.terakhir.get("teks", "") == "Angkat sauh!" and Ucapan.terakhir["suara"][0] == "l", "ucapan kapten dirapikan dan bersuara laki-laki")
	Ucapan.terakhir = {}
	Ucapan.nyala = false
	Ucapan.ucapkan("Kapten Daeng", "Halo")
	Ucapan.nyala = true
	AudioServer.set_bus_mute(0, true)
	Ucapan.ucapkan("Kapten Daeng", "Halo")
	AudioServer.set_bus_mute(0, false)
	cek(Ucapan.terakhir.is_empty(), "suara tokoh ikut mati saat dimatikan atau dibisukan")

func _hasil() -> void:
	var hud: RaceHud = main.hud
	for c in hud.petualangan.get_connections():
		hud.petualangan.disconnect(c["callable"])
	hud.petualangan.connect(func() -> void: lanjut += 1)
	hud._tampil_hasil()
	cek(hud.panel_hasil.visible and hud.sisa_lanjut > 10.0, "panel hasil balapan menghitung mundur")
	cek(main._musik_babak() == "kampung", "panel hasil memakai musik gembira")
	hud._hitung_lanjut(6.0)
	cek(lanjut == 0 and hud.tombol_petualangan.text.contains("(6)"), "sisa waktu tertulis di tombol")
	hud._hitung_lanjut(7.0)
	hud._hitung_lanjut(7.0)
	hud.teks_lanjut = Istilah.PENUTUP
	hud._tampil_hasil()
	cek(hud.tombol_petualangan.text.begins_with(Istilah.PENUTUP + " ("), "balapan dari kampung menulis tujuan pulang ke kampung")
	hud.sisa_lanjut = 0.0
	cek(lanjut == 1, "hasil balapan lanjut sendiri satu kali (%d)" % lanjut)

func _babak() -> void:
	main.mode_jalan = true
	cek(main._musik_babak() == "jelajah" and main._latar_babak() == "latar_hutan", "jalan di candi: jelajah dan suara hutan")
	for t: Array in [["dek", "laut"], ["badai", "badai"], ["kemudi", "badai"]]:
		main.pelayaran.tahap = t[0]
		cek(main._musik_babak() == t[1] and main._latar_babak() == "", "kapal tahap %s memakai musik %s" % t)
	main.pelayaran.tahap = "mati"
	main.jelajah_pulau.aktif = true
	cek(main._musik_babak() == "pulau", "pulau memakai musik pulau")
	main.jelajah_pulau.aktif = false
	main.pusat.aktif = true
	cek(main._musik_babak() == "kampung", "kampung memakai musik kampung")
	main.pusat.aktif = false
	for babak: BabBawah in [BabGua.new(), BabPerut.new(), BabJantung.new()]:
		var ada := {}
		for i in babak.daftar_misi().size():
			babak.misi = i
			ada[babak.musik()] = true
		cek(ada.has("gua") and ada.has("tegang"), "%s berganti musik misteri dan tegang" % babak.kunci())
		babak.free()
	main.mode_jalan = false
