extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var jeda := 0
var kecepatan_sebelum := 0.0

func _initialize() -> void:
	var f := FileAccess.open(BankSoal.BERKAS_UJI, FileAccess.WRITE)
	f.store_string(JSON.stringify({"judul": "Uji IPA", "soal": [
		{"tanya": "2 + 2 = ?", "pilihan": ["3", "4"], "benar": 1, "penjelasan": "Dua tambah dua empat."},
		{"tanya": "Ibu kota Indonesia?", "pilihan": ["Jakarta", "Medan", "Bandung"], "benar": 0},
		{"tanya": "rusak", "pilihan": ["a"], "benar": 0},
	]}))
	f.close()
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _dekat_kotak(i: int) -> void:
	var j: int = posmod(main.kuis.indeks_deret[i] - 6, main.trek.jumlah)
	var k: KartController = main.kart
	var maju: Vector3 = main.trek.teruskan(j)
	k.tempatkan(Transform3D(Basis(), main.trek.titik[j] + Vector3.UP * 1.2), atan2(-maju.x, -maju.z))
	k.kecepatan = 18.0
	var p: RaceManager.Pembalap = main.race.pemain()
	p.idx = j

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		var kosong := BankSoal.urai("{\"soal\": [{\"tanya\": \"x\", \"pilihan\": [\"a\"], \"benar\": 3}]}")
		cek(kosong.is_empty(), "soal rusak ditolak")
		var data := BankSoal.muat()
		cek(data.get("dari_guru", false) and (data["soal"] as Array).size() == 2, "kuis guru dimuat, soal rusak dibuang (%d)" % (data["soal"] as Array).size())
	if frame == 5:
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		cek(main.kuis != null and main.kuis.deret.size() == 3 and main.kuis.jumlah_kotak() == 9, "3 deret kotak pertanyaan dibangun")
	if frame == 260 and tahap == 0:
		main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
		_dekat_kotak(0)
		tahap = 1
	if tahap == 1 and main.kuis.panel.visible:
		cek(paused, "balapan dijeda saat soal muncul")
		var s: Dictionary = main.kuis.panel.soal
		main.kuis.panel._pilih(int(s["benar"]))
		main.kuis.panel._lanjut()
		cek(not paused, "balapan lanjut setelah menjawab")
		cek(main.kuis.benar == 1, "jawaban benar dihitung")
		cek(main.kart.waktu_boost > 0.0, "jawaban benar memberi turbo")
		var kosong := 0
		for k: KotakPertanyaan in main.kuis.deret[0]:
			if not k.aktif:
				kosong += 1
		cek(kosong >= 1, "kotak yang ditabrak pecah")
		cek(int(main.suara.jumlah_bunyi.get("kotak_pecah", 0)) >= 1, "bunyi kotak pecah diputar")
		tahap = 2
		jeda = frame
	if tahap == 2 and frame > jeda + 20:
		_dekat_kotak(1)
		tahap = 3
	if tahap == 3 and main.kuis.panel.visible:
		var s2: Dictionary = main.kuis.panel.soal
		kecepatan_sebelum = main.kart.kecepatan
		main.kuis.panel._pilih((int(s2["benar"]) + 1) % (s2["pilihan"] as Array).size())
		cek(main.kuis.panel.tombol_lanjut.visible, "jawaban benar ditunjukkan dan tombol lanjut muncul")
		main.kuis.panel._lanjut()
		cek(main.kuis.salah == 1, "jawaban salah dihitung")
		cek(main.kart.kecepatan < kecepatan_sebelum, "jawaban salah memperlambat kart")
		cek(int(main.suara.jumlah_bunyi.get("lambat", 0)) >= 1, "bunyi melambat diputar")
		tahap = 4
	if tahap == 4 or frame > 1500:
		cek(tahap == 4, "alur dua kotak pertanyaan selesai")
		DirAccess.remove_absolute(ProjectSettings.globalize_path(BankSoal.BERKAS_UJI))
		print("SELESAI gagal=%d" % gagal)
		quit()
	return false
