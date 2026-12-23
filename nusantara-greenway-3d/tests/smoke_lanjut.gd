extends SceneTree

const URUT := ["candi", "dermaga", "sungai", "badai", "kemudi", "pulau"]

var main: Node3D
var frame := 0
var gagal := 0
var ke := 0
var awal := Vector3.ZERO

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _tulis(babak: String) -> void:
	var kapal := ["kapal_navigasi", "kapal_layar", "kapal_muatan"] if babak in ["badai", "kemudi"] else []
	var adegan := {"badai": ["laut.badai", "laut.palka"], "kemudi": ["laut.badai", "laut.palka", "laut.gulung", "laut.kemudi"]}.get(babak, []) as Array
	var f := FileAccess.open(Petualangan.BERKAS, FileAccess.WRITE)
	f.store_string(JSON.stringify({"babak": "sungai" if babak in ["badai", "kemudi"] else babak, "xp": 321, "koin": 0, "adegan": adegan, "artefak": ["keping_prasasti", "keping_air"] + kapal, "karakter": "kira"}))
	f.close()

func _initialize() -> void:
	_baru()

func _baru() -> void:
	_tulis(URUT[ke])
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	frame = 0

func _physics_process(_dt: float) -> bool:
	frame += 1
	var babak: String = URUT[ke]
	var di_kapal := babak in ["sungai", "badai", "kemudi"]
	if frame == 5:
		var p := Petualangan.muat()
		cek(p.bisa_dilanjutkan() and p.babak == ("sungai" if di_kapal else babak), "simpanan babak %s terbaca dan bisa dilanjutkan" % babak)
		main.rintangan_aktif = false
		main.lanjutkan_petualangan()
	if frame == 200:
		var k: KarakterJalan = main.karakter
		cek(k != null and main.mode_jalan, "[%s] langsung masuk petualangan tanpa balapan ulang" % babak)
		cek(main.sheet_pemain == "kira", "[%s] karakter tersimpan dipakai" % babak)
		cek(main.petualangan.xp == 321, "[%s] XP tersimpan dipulihkan" % babak)
		match babak:
			"candi":
				cek(main.jalur.pemain == k and not k.terkunci, "[candi] pemain berjalan di jalan setapak ke gerbang")
			"dermaga":
				cek(main.babak_sungai.tahap == "jalan", "[dermaga] babak dermaga aktif (%s)" % main.babak_sungai.tahap)
			"sungai":
				cek(main.pelayaran.tahap == "jelajah" and main.pelayaran.kapal.di_atas_kapal(k.global_position), "[sungai] lanjut ke The Great Voyage di atas kapal (%s)" % main.pelayaran.tahap)
			"badai":
				var v: Pelayaran = main.pelayaran
				cek(v.tahap == "badai" and v.kemajuan() > 0.44, "[badai] kapal kembali ke tengah badai (%s, %.2f)" % [v.tahap, v.kemajuan()])
				cek(v.tugas["palka"] and not v.tugas["gulung"] and v.tutup_palka.visible, "[badai] palka tetap tertutup, layar masih harus digulung")
				cek(v.hujan.emitting, "[badai] hujan turun lagi")
			"kemudi":
				var v: Pelayaran = main.pelayaran
				cek(v.tahap == "jelajah" and v.tugas["kemudi"] and v.jarak > v.panjang * Pelayaran.MULAI_BADAI + Pelayaran.PANJANG_KEMUDI - 1.0, "[kemudi] badai tidak diulang (%s, %.0f m)" % [v.tahap, v.jarak])
				cek(not v.tutup_palka.visible, "[kemudi] palka terbuka")
			"pulau":
				cek(main.jelajah_pulau.aktif and main.jelajah_pulau.jumlah_keping() == 2, "[pulau] keping tersimpan dipulihkan (%d/3)" % main.jelajah_pulau.jumlah_keping())
		awal = main.pelayaran.kapal.lokal(k.global_position) if di_kapal else k.global_position
	if frame > 200 and frame < 420:
		main.layar.stik_arah = Vector2(0, -1)
	if frame == 420:
		if di_kapal:
			var lk: Vector3 = main.pelayaran.kapal.lokal(main.karakter.global_position)
			cek(Vector2(lk.x - awal.x, lk.z - awal.z).length() > 4.0, "[" + babak + "] murid bisa berjalan di dek kapal (%.1f m)" % Vector2(lk.x - awal.x, lk.z - awal.z).length())
		else:
			var kini: Vector3 = main.karakter.global_position
			cek(Vector2(kini.x - awal.x, kini.z - awal.z).length() > 4.0, "[%s] pemain bisa bergerak setelah dilanjutkan (%.1f m)" % [babak, Vector2(kini.x - awal.x, kini.z - awal.z).length()])
		main.queue_free()
		ke += 1
		if ke >= URUT.size():
			DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
			print("SELESAI gagal=%d" % gagal)
			quit()
		else:
			_baru()
	return false
