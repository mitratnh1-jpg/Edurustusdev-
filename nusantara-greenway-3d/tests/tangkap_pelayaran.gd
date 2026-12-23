extends SceneTree

const DAFTAR := ["dek", "kapten", "kuis", "kompas", "luar", "palka", "peti", "sandi", "nakhoda", "gerbang", "badai", "kemudi", "gelombang", "tiba"]

var main: Node3D
var frame := 0
var mulai := -1
var i := 0
var tunggu := 0
var keluar := "user://"
var bidik: Array = []

func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size() > 0:
		keluar = a[0]
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "sungai", "xp": 120, "koin": 0, "artefak": [], "karakter": "rutu"}))
	f.close()
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _ke(v: Pelayaran, l: Vector3, hadap_ke_buritan := true) -> void:
	main.karakter.tempatkan(v.kapal.titik(l + Vector3.UP * 0.1), v.kapal.yaw() + (PI if hadap_ke_buritan else 0.0))
	main.kamera_jalan.ikuti(main.karakter, main.kamera_jalan.global_transform, v.kapal.yaw() + (0.0 if hadap_ke_buritan else PI), 0.05)

func _ke2(v: Pelayaran) -> void:
	main.karakter.tempatkan(v.kapal.titik(Vector3(0.0, KapalPinisi.PALKA_Y + 0.1, -5.0)), v.kapal.yaw() + PI)

func _siapkan(nama: String, v: Pelayaran) -> void:
	tunggu = 45
	bidik = []
	main.kamera_jalan.sorotan = false
	match nama:
		"dek":
			_ke(v, Vector3(1.2, KapalPinisi.DEK_Y, 9.5))
		"kapten":
			v.awak["kapten"]["node"].rotation.y = 0.0
			bidik = [Vector3(0.8, 5.4, -8.2), Vector3(-1.0, 4.9, -11.2)]
			tunggu = 420
		"kuis":
			_ke(v, KapalPinisi.MEJA_PETA + Vector3(0, 0, 1.2))
			tunggu = 12
		"kompas":
			v.panel._pilih(int(v.panel.soal["benar"]))
			v.panel._lanjut()
		"luar":
			v._pilih_arah(v.arah_pulau())
			for k in 3:
				v._saat_dijawab_kode("tali_%d" % k)
			bidik = [Vector3(26, 9, 30), Vector3(0, 7, 0)]
			tunggu = 90
		"palka":
			bidik = [Vector3(-2.2, 2.7, -3.6), Vector3(0.9, 1.4, -6.6)]
			_ke2(v)
			tunggu = 300
		"peti":
			main.karakter.tempatkan(v.kapal.titik(Vector3(1.9, KapalPinisi.PALKA_Y + 0.1, 1.2)), v.kapal.yaw())
			bidik = [Vector3(2.2, 2.7, -1.5), Vector3(0.6, 1.7, 3.2)]
		"sandi":
			_ke(v, Pelayaran.PETI_RAHASIA + Vector3(-0.6, 0, 1.0))
			v._buka_sandi()
		"nakhoda":
			v.panel_sandi.visible = false
			v.tugas["muatan"] = 3
			v.kemudi.pegang()
			v.jarak = float(v.kemudi.gerbang[1]["d"]) - 70.0
			v.geser = 4.0
			PengawasInput.alat = PengawasInput.Alat.SENTUH
			tunggu = 200
		"gerbang":
			v.jarak = float(v.kemudi.gerbang[2]["d"]) - 60.0
			v.geser = float(v.kemudi.gerbang[2]["g"])
			v.laju = 12.0
			tunggu = 235
		"gelombang":
			v.jarak = float(v.karang[1]["d"]) + 13.0
			v.geser = float(v.karang[1]["g"])
			tunggu = 60
		"badai":
			v.kemudi.lepas()
			v.panel_sandi.visible = false
			main.karakter.terkunci = false
			v.tugas["muatan"] = 3
			v.jarak = v.panjang * Pelayaran.MULAI_BADAI
			_ke(v, Vector3(-1.8, KapalPinisi.DEK_Y, 3.5))
			tunggu = 260
		"kemudi":
			v.tugas["palka"] = true
			v.tugas["gulung"] = true
			v._mulai_kemudi()
			tunggu = 200
		"tiba":
			v._selesai_kemudi()
			v.panel.visible = false
			paused = false
			v.sedang = ""
			v.kemudi.lepas()
			v.jarak = v.panjang - 60.0
			_ke(v, Vector3(-1.6, KapalPinisi.DEK_Y, 7.5), false)
			tunggu = 240

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.lanjutkan_petualangan()
	var v: Pelayaran = main.pelayaran
	if v == null or v.tahap == "mati" or frame < 60:
		return false
	if bidik.size() == 2:
		main.kamera_jalan.sorot(Transform3D(Basis(), v.kapal.titik(bidik[0])).looking_at(v.kapal.titik(bidik[1]), Vector3.UP), 0.001)
	if tunggu > 0:
		tunggu -= 1
		if tunggu == 8 and DAFTAR[i] == "kuis":
			main.layar.aksi_ditekan.emit()
		return false
	if mulai >= 0:
		root.get_viewport().get_texture().get_image().save_png("%s/layar_%d_%s.png" % [keluar, i, DAFTAR[i]])
		i += 1
		if i >= DAFTAR.size():
			DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
			quit()
			return false
	mulai = 0
	_siapkan(DAFTAR[i], v)
	return false
