extends SceneTree

const KONTRAS := 4.5
const TEPI := 9.0

var gagal := 0
var main: Node3D
var bingkai := 0
var langkah := 0
var tunggu := 0

func cek(ya: bool, teks: String) -> void:
	print(("LULUS " if ya else "GAGAL ") + teks)
	if not ya:
		gagal += 1

func _initialize() -> void:
	Petualangan.new().simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _wadah(c: Control) -> Control:
	var p: Node = c.get_parent()
	while p is Control:
		var g: StyleBox = null
		if p is PanelContainer:
			g = (p as Control).get_theme_stylebox("panel")
		elif p is Button:
			g = (p as Control).get_theme_stylebox("normal")
		if g is StyleBoxTexture:
			return p
		if g is StyleBoxFlat and (g as StyleBoxFlat).bg_color.a > 0.85:
			return null
		p = p.get_parent()
	return null

func _periksa(nama: String, paling_sedikit: int) -> void:
	var jumlah := 0
	var pudar: Array[String] = []
	var luber: Array[String] = []
	for l: Label in root.find_children("*", "Label", true, false):
		if not l.is_visible_in_tree() or l.text == "":
			continue
		var w := _wadah(l)
		if w == null:
			continue
		jumlah += 1
		if Tema.kontras(l.get_theme_color("font_color"), Tema.KERTAS_GELAP) < KONTRAS:
			pudar.append(l.text)
		var k := w.get_global_rect().grow(-TEPI * w.get_global_transform().get_scale().x)
		var r := l.get_global_rect()
		var tergulir := false
		var p := l.get_parent()
		while p != w:
			tergulir = tergulir or p is ScrollContainer
			p = p.get_parent()
		if r.position.x < k.position.x or r.end.x > k.end.x or (not tergulir and (r.position.y < k.position.y or r.end.y > k.end.y)):
			luber.append(l.text)
	cek(jumlah >= paling_sedikit, "%s memakai kertas tua (%d tulisan)" % [nama, jumlah])
	cek(pudar.is_empty(), "%s: semua tulisan jelas di atas kertas %s" % [nama, pudar])
	cek(luber.is_empty(), "%s: tulisan tidak melewati bingkai %s" % [nama, luber])

func _process(_dt: float) -> bool:
	bingkai += 1
	if langkah == 0 and bingkai == 2:
		root.size = Vector2i(1280, 640)
	if bingkai < 25:
		return false
	if langkah == 5 and main.pusat.pemain == null and tunggu < 600:
		tunggu += 1
		return false
	bingkai = 0
	langkah += 1
	match langkah:
		1:
			var tinggi := Huruf.kuno().get_height(27)
			cek(not Huruf.kuno().fallbacks.is_empty() and tinggi < 45.0, "huruf judul punya cadangan dan tingginya wajar (%.0f)" % tinggi)
			_periksa("kartu penjelajah", 12)
			main.menu._tanya_baru()
		2:
			_periksa("konfirmasi perjalanan baru", 14)
			main.menu._tutup_konfirmasi()
			main._tanya_jalur(func() -> void: pass)
		3:
			_periksa("kartu jalur", 30)
			for n in main.find_children("*", "", true, false):
				if n is PilihJalur:
					n._batalkan()
			main.mulai_balapan("rutu")
			main.kamera.lewati_intro()
		4:
			main.sentuh._buka_atur()
		5:
			_periksa("pengaturan", 2)
			main.sentuh._buka_atur()
			main.intro_aktif = false
			main.mulai_petualangan("kampung")
			main.layar.umumkan("Pesan dari Kepala Kampung", main.PESAN_KAMPUNG, 9.0)
			main.layar.kabar(Istilah.TITIK_ULANG, 9.0)
		6:
			_periksa("pengumuman dan kabar", 3)
			main.pusat._buka_balai()
		7:
			_periksa("balai", 20)
			main.pusat.ui.tutup_panel()
			main.pusat._buka_galeri()
		8:
			_periksa("galeri", 10)
			print("SELESAI gagal=%d" % gagal)
			quit(gagal)
			return true
	return false
