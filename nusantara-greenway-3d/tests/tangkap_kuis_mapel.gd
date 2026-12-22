extends SceneTree

const SAMPEL := [
	["matematika", {"tanya": "Diketahui √144 + 3² = x. Jika ∠ABC = 90° dan AB → BC, berapakah nilai x?", "pilihan": ["21", "15", "153", "12"], "benar": 0, "penjelasan": "√144 = 12 dan 3² = 9, jadi x = 21."}],
	["pai", {"tanya": "Arti dari lafaz بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ adalah...", "pilihan": ["Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang", "Segala puji bagi Allah", "Maha Suci Allah", "Allah Maha Besar"], "benar": 0, "penjelasan": "Basmalah dibaca sebelum memulai kegiatan."}],
	["bahasa_jawa", {"tanya": "Aksara Jawa ꦲꦤꦕꦫꦏ dibaca...", "pilihan": ["ha na ca ra ka", "da ta sa wa la", "pa dha ja ya nya", "ma ga ba tha nga"], "benar": 0, "penjelasan": "Baris pertama hanacaraka."}],
	["ips_panjang", {"tanya": "Bacalah teks berikut. Pada abad ke-15, pelabuhan Malaka menjadi pusat perdagangan rempah yang ramai dikunjungi pedagang dari Gujarat, Tiongkok, dan Arab. Letaknya di jalur Selat Malaka membuat kapal singgah untuk menunggu angin muson. Faktor utama yang membuat Malaka ramai adalah...", "pilihan": ["Letaknya strategis di jalur pelayaran internasional antara Samudra Hindia dan Laut Cina Selatan", "Tanahnya subur untuk pertanian padi", "Memiliki tambang emas terbesar", "Dikelilingi pegunungan tinggi"], "benar": 0, "penjelasan": "Selat Malaka adalah jalur pelayaran utama."}],
]

var panel: PanelKuis
var frame := 0
var indeks := 0
var gagal := 0

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _initialize() -> void:
	Huruf.pasang()
	Tema.pasang()
	var f := ThemeDB.fallback_font
	for c in ["√", "∠", "→", "ب", "ꦲ"]:
		var ada := f.has_char(c.unicode_at(0))
		for fb in f.fallbacks:
			ada = ada or fb.has_char(c.unicode_at(0))
		cek(ada, "huruf %s tersedia" % c)
	cek(PanelKuis.waktu_soal(SAMPEL[0][1]) == PanelKuis.WAKTU, "soal pendek tetap 15 detik")
	cek(PanelKuis.waktu_soal(SAMPEL[3][1]) > 30.0, "soal bacaan panjang dapat waktu lebih (%.0f detik)" % PanelKuis.waktu_soal(SAMPEL[3][1]))
	cek(PanelKuis.waktu_soal({"tanya": "a", "pilihan": ["1", "2"], "waktu": 40}) == 40.0, "guru bisa mengatur waktu per soal")
	cek(PanelKuis.ukuran_tanya(SAMPEL[3][1]["tanya"]) < 30, "huruf soal panjang diperkecil")
	var urai := BankSoal.urai(JSON.stringify({"judul": "Uji", "soal": [{"tanya": "x", "pilihan": ["a", "b"], "benar": 1, "waktu": 500}]}))
	cek(int(urai["soal"][0]["waktu"]) == 60, "waktu dari guru dibatasi 60 detik")
	panel = PanelKuis.new()
	root.add_child(panel)

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 2:
		panel.tampil(SAMPEL[indeks][1], "Kuis contoh · %s" % SAMPEL[indeks][0])
	if frame == 40:
		if not DisplayServer.get_name().contains("headless"):
			root.get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/584849897831/scratchpad/km_%s.png" % SAMPEL[indeks][0])
		var tinggi := panel.kotak.size.y
		cek(tinggi < 700.0, "panel %s muat di layar (tinggi %.0f)" % [SAMPEL[indeks][0], tinggi])
		indeks += 1
		frame = 0
		if indeks >= SAMPEL.size():
			print("SELESAI gagal=%d" % gagal)
			quit(1 if gagal > 0 else 0)
	return false
