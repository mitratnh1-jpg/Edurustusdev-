extends SceneTree

const Alat := preload("res://tests/alat_soal.gd")

var gagal := 0
var kirim: Array = []
var panel: PanelKuis
var hasil_lanjut: Array = []
var main: Node3D
var frame := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _balas(isi: Dictionary) -> void:
	TugasGuru.hasil_uji = isi

func _initialize() -> void:
	TugasGuru.pengirim_uji = func(id: String, i: int, ulang: bool) -> void: kirim.append([id, i, ulang])
	TugasGuru.siapkan("bukan json")
	cek(not TugasGuru.aktif(), "catatan tugas rusak diabaikan")
	TugasGuru.siapkan(JSON.stringify({"judul": "Tugas IPA", "hasil": null, "mati": false, "soal": [
		{"id": "a", "tanya": "Soal A", "pilihan": ["1", "2", "3", "4"], "sudah": false},
		{"id": "b", "tanya": "Soal B", "pilihan": ["1", "2"], "sudah": false},
		{"id": "c", "tanya": "Soal C", "pilihan": ["1", "2", "3"], "sudah": true},
		{"tanya": "tanpa id", "pilihan": ["1", "2"]},
	]}))
	var bank := BankSoal.muat()
	cek(bank.get("tugas", false) and (bank["soal"] as Array).size() == 3 and TugasGuru.terjawab() == 1, "soal tugas dipakai di semua bab")
	cek(not (bank["soal"][0] as Dictionary).has("benar"), "kunci jawaban tidak ada di game sebelum dijawab")
	cek(TugasGuru.terbuka().has("benar"), "tugas tanpa kunci memakai soal contoh untuk peti kapal")
	BantuanBelajar.hapus()
	panel = PanelKuis.new()
	root.add_child(panel)
	panel.dijawab.connect(func(b: bool) -> void: hasil_lanjut.append(b))

func _langkah() -> void:
	var a: Dictionary = BankSoal.muat()["soal"][0]
	var b: Dictionary = BankSoal.muat()["soal"][1]
	var c: Dictionary = BankSoal.muat()["soal"][2]
	panel.tampil(c, "Uji")
	cek(panel.soal["id"] in ["a", "b"], "soal yang sudah dijawab diganti soal yang belum")
	panel.tampil(a, "Uji")
	panel._pilih(2)
	panel._pilih(1)
	cek(kirim == [["a", 2, false]] and panel.menunggu_server == 2, "satu ketukan mengirim satu permintaan")
	var sisa := panel.sisa
	panel._process(0.5)
	cek(panel.aktif and is_equal_approx(panel.sisa, sisa), "waktu soal berhenti selama jawaban diperiksa")
	_balas({"id": "a", "benar": -1, "tepat": false, "penjelasan": "", "bantuan": {"prasyarat": {"prompt": "Dasar A?", "options": ["x", "y"], "correctIndex": 1}, "penjelasan": "Konsep A."}})
	panel._process(0.1)
	cek(panel.aktif and panel.salah_kali == 1 and not a.has("benar") and a["konsep"] == "Konsep A.", "jawaban belum tepat membuka bantuan, kunci tetap di server")
	Alat.tuntaskan_bantuan(panel)
	cek(kirim.size() == 1, "soal bantuan diperiksa di perangkat tanpa permintaan")
	panel._pilih(1)
	cek(kirim.back() == ["a", 1, true] and panel.menunggu_server == 1, "coba lagi diperiksa server sebagai ulangan")
	_balas({"id": "a", "benar": 1, "tepat": true, "penjelasan": "Karena dua."})
	panel._process(0.1)
	cek(not panel.aktif and panel.tombol_lanjut.visible and panel.label_balikan.text.contains("Karena dua."), "pembahasan baru tampil setelah benar")
	panel._lanjut()
	cek(hasil_lanjut == [false], "hasil dilaporkan ke permainan")
	panel.tampil(a, "Uji")
	cek(panel.soal["id"] == "b", "soal berikutnya adalah soal tugas yang tersisa")
	panel._pilih(0)
	_balas({"id": "b", "gagal": true, "mati": false, "pesan": ""})
	panel._process(0.1)
	cek(panel.aktif and not panel.tombol[0].disabled and not panel.tombol_lanjut.visible and panel.label_balikan.text.contains("Internet"), "internet putus: murid bisa mengirim ulang")
	panel._pilih(0)
	_balas({"id": "b", "gagal": true, "mati": false, "pesan": ""})
	panel._process(0.1)
	cek(panel.tombol_lanjut.visible, "gagal dua kali: soal bisa dilewati, murid tidak tersangkut")
	panel._lanjut()
	cek(hasil_lanjut == [false, false] and not panel.visible and not paused and TugasGuru.terjawab() == 2, "soal yang dilewati tetap tersisa")
	panel.tampil(c, "Uji")
	panel._pilih(1)
	_balas({"id": "b", "benar": 1, "tepat": true, "penjelasan": "Ya.", "hasil": {"score": 100, "max_score": 300}})
	panel._process(0.1)
	cek(not panel.aktif and panel.label_balikan.text.contains("Skor 100 dari 300"), "jawaban terakhir menampilkan nilai yang tersimpan")
	panel._lanjut()
	cek(hasil_lanjut == [false, false, true] and TugasGuru.ringkasan().contains("selesai"), "tugas ditandai selesai")
	kirim.clear()
	panel.tampil(a, "Uji")
	panel._pilih(int(panel.soal["benar"]))
	cek(kirim.is_empty() and not panel.aktif, "soal ulangan setelah tugas selesai tidak menyentuh server")
	panel._lanjut()
	TugasGuru.siapkan(JSON.stringify({"judul": "T", "soal": [{"id": "z", "tanya": "Z", "pilihan": ["1", "2"], "sudah": false}]}))
	panel.tampil(BankSoal.muat()["soal"][0], "Uji")
	panel._pilih(0)
	_balas({"id": "z", "gagal": true, "mati": true, "pesan": "Guru sudah menutup tautan ini."})
	panel._process(0.1)
	cek(not panel.aktif and panel.tombol_lanjut.visible and TugasGuru.mati, "tautan ditutup guru: murid diberi tahu dan bisa lanjut")
	panel._lanjut()
	panel.tampil(BankSoal.muat()["soal"][0], "Uji")
	cek(panel.soal.has("benar") and not panel.soal.has("id"), "setelah ditutup, game memakai soal contoh")
	panel._pilih(int(panel.soal["benar"]))
	panel._lanjut()

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 5:
		_langkah()
		print("SELESAI gagal=%d" % gagal)
		TugasGuru.pengirim_uji = Callable()
		quit(1 if gagal > 0 else 0)
	return false
