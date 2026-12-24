extends SceneTree

const TUNGGU_BALAP := 420

var main: Node3D
var gagal := 0
var frame := 0
var tahap := 0

func _initialize() -> void:
	Petualangan.new().simpan()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _perahu_hidup() -> Array[Perahu]:
	var hasil: Array[Perahu] = []
	for n in root.find_children("*", "Node3D", true, false):
		if n is Perahu and n != main.babak_sungai.perahu and n.can_process():
			hasil.append(n)
	return hasil

func _ke_menu() -> void:
	main._bersihkan_balapan()
	main._tampil_menu()
	main.menu.queue_free()
	main.menu = null

func _physics_process(_dt: float) -> bool:
	frame += 1
	match tahap:
		0:
			if frame == 40:
				main.mulai_balapan("rutu")
				main.mulai_petualangan("ulang_sungai")
				tahap = 1
				frame = 0
		1:
			if frame == TUNGGU_BALAP:
				cek(main.balap_sungai.perahu.size() == 4, "balapan berjalan dengan empat perahu")
				_ke_menu()
				tahap = 2
				frame = 0
		2:
			if frame == 10:
				var sisa := _perahu_hidup()
				cek(sisa.is_empty(), "tidak ada perahu balapan lama yang masih bergerak setelah ke menu (%d)" % sisa.size())
				if not sisa.is_empty():
					return _akhiri()
				main.mulai_balapan("kira")
				main.mulai_petualangan("sungai")
				tahap = 3
				frame = 0
		3:
			if frame == 60:
				cek(_perahu_hidup().is_empty(), "babak latihan hanya memakai satu perahu")
				main.babak_sungai.perahu.menabrak.emit(0.9)
				cek(main.layar != null, "benturan saat latihan aman setelah balapan pertama")
				_ke_menu()
				main.mulai_balapan("laras")
				main.mulai_petualangan("ulang_sungai")
				tahap = 4
				frame = 0
		4:
			if frame == TUNGGU_BALAP:
				cek(main.balap_sungai.perahu.size() == 4, "balapan kedua berjalan dengan empat perahu")
				main.balap_sungai.pemain.menabrak.emit(0.9)
				cek(is_instance_valid(main.balap_sungai.suara), "benturan balapan kedua memakai suara sesi ini")
				return _akhiri()
	return false

func _akhiri() -> bool:
	print("SELESAI gagal=%d" % gagal)
	quit(1 if gagal > 0 else 0)
	return true
