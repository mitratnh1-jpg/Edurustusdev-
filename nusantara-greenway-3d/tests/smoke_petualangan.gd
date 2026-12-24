extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var lompat_y := 0.0
var maks_keluar := 0.0
var langkah := 0
var sampai := false

func _initialize() -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _arahkan(sasaran: Vector3) -> void:
	var k: KarakterJalan = main.karakter
	var d := sasaran - k.global_position
	d.y = 0.0
	d = d.normalized()
	var yaw: float = k.yaw_kamera
	var depan := Vector3(-sin(yaw), 0, -cos(yaw))
	var kanan := Vector3(cos(yaw), 0, -sin(yaw))
	main.layar.stik_arah = Vector2(d.dot(kanan), -d.dot(depan))

func _sasaran_berikut() -> Vector3:
	var k: KarakterJalan = main.karakter
	var t: PackedVector3Array = main.jalur.tengah
	var terbaik := 0
	var jarak := INF
	for i in t.size():
		var dd := Vector2(t[i].x - k.global_position.x, t[i].z - k.global_position.z).length()
		if dd < jarak:
			jarak = dd
			terbaik = i
	return t[mini(terbaik + 2, t.size() - 1)]

func _jarak_koridor(p: Vector3) -> float:
	var t: PackedVector3Array = main.jalur.tengah
	var terbaik := INF
	var q := Vector2(p.x, p.z)
	for i in t.size() - 1:
		var a := Vector2(t[i].x, t[i].z)
		var b := Vector2(t[i + 1].x, t[i + 1].z)
		var f := clampf((q - a).dot(b - a) / maxf((b - a).length_squared(), 0.0001), 0.0, 1.0)
		terbaik = minf(terbaik, q.distance_to(a + (b - a) * f) - lerpf(main.jalur.setengah[i], main.jalur.setengah[i + 1], f))
	return terbaik

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("kira")
		cek(main.jalur != null and main.jalur.tengah.size() > 10, "jalur setapak ke candi dibangun")
		var r: Dictionary = main.jalur.rancangan
		var g: Vector3 = r["gerbang"]
		cek(Vector2(g.x - (r["candi"] as Vector3).x, g.z - (r["candi"] as Vector3).z).length() > 90.0, "gerbang berada di kaki bukit candi")
		cek(not main.trek.di_jembatan(r["idx"], 3), "tempat parkir tidak di jembatan")
		cek(main.hud.tombol_petualangan != null, "tombol lanjut petualangan ada di panel hasil")
	if frame == 40:
		main.rintangan_aktif = false
		main.mulai_petualangan()
	if tahap == 0 and main.karakter != null and main.karakter.is_physics_processing():
		var k: KarakterJalan = main.karakter
		cek(k.tubuh != null and k.tubuh.rangka.get_bone_count() > 30 and k.tubuh.tempat_wajah.get_child_count() == 7, "model murid dimuat dengan rangka dan tujuh wajah")
		cek(k.sheet == "kira", "karakter jalan sama dengan karakter yang dipilih")
		var rig: KartRig = main.kart.visual
		cek(rig.model == null or not rig.model.pengemudi.visible, "pengemudi di kart disembunyikan setelah turun")
		cek(main.kamera_jalan.current and not main.kamera.current, "kamera pindah ke kamera jalan kaki")
		cek(not main.hud.visible and not main.sentuh.visible, "HUD balap dan tombol kart disembunyikan")
		cek(main.suara.diam, "suara mesin dimatikan saat jalan kaki")
		cek(main.jalur.kemajuan(k.global_position) < 0.1, "pemain mulai di pelataran dekat jalan raya")
		cek(Petualangan.muat().babak == "candi", "progres babak tersimpan")
		cek(int(main.suara.jumlah_bunyi.get("lompat", 0)) >= 1 and int(main.suara.jumlah_bunyi.get("mendarat", 0)) >= 1, "bunyi lompat turun dan mendarat")
		tahap = 1
		waktu = 0.0
	if tahap == 1:
		waktu += dt
		var k: KarakterJalan = main.karakter
		var g: Vector3 = main.jalur.rancangan["gerbang"]
		var maju := _sasaran_berikut()
		_arahkan(maju)
		var sm := (maju - k.global_position).cross(Vector3.UP).normalized()
		if waktu > 4.0 and waktu < 5.5:
			main.layar.stik_arah = Vector2.ZERO
			var yaw: float = k.yaw_kamera
			var kanan := Vector3(cos(yaw), 0, -sin(yaw))
			var depan := Vector3(-sin(yaw), 0, -cos(yaw))
			main.layar.stik_arah = Vector2(sm.dot(kanan), -sm.dot(depan))
		if waktu > 6.0 and waktu < 6.05 and k.is_on_floor():
			lompat_y = k.global_position.y
			k.minta_lompat = true
		if waktu > 6.2 and waktu < 6.4 and lompat_y != 0.0:
			cek(k.global_position.y > lompat_y + 0.6, "karakter bisa melompat")
			lompat_y = 0.0
		maks_keluar = maxf(maks_keluar, _jarak_koridor(k.global_position))
		if main.jalur.sudah_sampai and not sampai:
			sampai = true
			cek(maks_keluar < 0.05, "karakter tidak bisa keluar dari jalur setapak (maks %.2f m)" % maks_keluar)
			cek(int(main.suara.jumlah_bunyi.get("langkah", 0)) > 20, "bunyi langkah kaki")
			cek(waktu < 40.0, "sampai di gerbang candi dalam %.1f detik" % waktu)
			cek(k.global_position.y > main.trek.tanah_y() - 0.5, "karakter tidak jatuh menembus tanah")
		if sampai and waktu > 0.0:
			tahap = 2
			waktu = 0.0
		if waktu > 60.0:
			cek(false, "sampai di gerbang candi (posisi %s, sisa %.1f m)" % [k.global_position, Vector2(g.x - k.global_position.x, g.z - k.global_position.z).length()])
			tahap = 9
	if tahap == 2:
		waktu += dt
		if waktu > 3.2:
			cek(Petualangan.muat().xp >= 50, "XP petualangan bertambah dan tersimpan")
			cek(main.jelajah.aktif and main.jelajah.penanda[0].visible, "penjelajahan candi dimulai setelah gerbang")
			tahap = 9
	if tahap == 9:
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
	return false
