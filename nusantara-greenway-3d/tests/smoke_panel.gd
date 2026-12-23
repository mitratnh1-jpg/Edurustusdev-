extends SceneTree

const Alat := preload("res://tests/alat_soal.gd")

const LAYAR := [Vector2i(640, 360), Vector2i(844, 390), Vector2i(1180, 820)]
const PANJANG := [["pendek", 30, 8, 40], ["sedang", 150, 40, 120], ["batas", 300, 120, 300]]
const TEKS := "Perahu bermesin melaju di sungai yang arusnya tetap dan murid diminta menghitung waktu tempuh dengan teliti memakai rumus jarak "

var gagal := 0
var hitung := 0
var ke := 0
var panel: PanelKuis

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _teks(n: int) -> String:
	return TEKS.repeat(4).left(n)

func _initialize() -> void:
	Tema.pasang()
	panel = PanelKuis.new()
	root.add_child(panel)

func _process(_dt: float) -> bool:
	hitung += 1
	var layar: Vector2i = LAYAR[ke / PANJANG.size()]
	var k: Array = PANJANG[ke % PANJANG.size()]
	if hitung == 1:
		root.size = layar
		Tema.sesuaikan_layar(root)
	if hitung == 4:
		var p := _teks(k[2])
		panel.tampil({"tanya": _teks(k[1]), "pilihan": [p, p, p, p], "benar": 0, "penjelasan": _teks(k[3])}, "Uji")
	if hitung == 34:
		panel._pilih(1)
		Alat.tuntaskan_bantuan(panel)
	if hitung == 50:
		panel._pilih(0)
	if hitung < 70:
		return false
	var luas := root.get_visible_rect()
	var balikan := panel.label_balikan.get_global_rect()
	var jendela := panel.gulir.get_global_rect()
	cek(luas.encloses(panel.kotak.get_global_rect()) and luas.encloses(panel.tombol_lanjut.get_global_rect()), "soal %s muat di layar %dx%d" % [k[0], layar.x, layar.y])
	cek(balikan.intersection(jendela).size.y >= minf(balikan.size.y, jendela.size.y) - 1.0, "penjelasan soal %s terlihat di layar %dx%d" % [k[0], layar.x, layar.y])
	panel._lanjut()
	hitung = 0
	ke += 1
	if ke < LAYAR.size() * PANJANG.size():
		return false
	print("SELESAI gagal=%d" % gagal)
	return true
