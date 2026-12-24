class_name BabakSungai
extends Node3D

signal selesai

const JARI_PELAMPUNG := 3.4
const JARAK_TURUN := 4.2
const JUMLAH_PELAMPUNG := 3

var sungai: Jembatan
var dermaga: DermagaHulu
var perahu: Perahu
var pemain: KarakterJalan
var kamera: KameraPerahu
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var batas_lain: Callable
var tahap := "mati"
var pelampung: Array[Node3D] = []
var diambil: Array[bool] = []
var jumlah_diambil := 0
var pernah_naik := false
var tamat := false
var waktu := 0.0

func bangun(t: TrackBuilder, j: Jembatan) -> void:
	sungai = j
	dermaga = DermagaHulu.new()
	add_child(dermaga)
	dermaga.bangun(t, j)
	dermaga.tampilkan_suar(false)
	perahu = Perahu.new()
	add_child(perahu)
	var r := dermaga.rancangan
	var hilir: Vector3 = r["hilir"]
	perahu.siapkan(j, r["air_y"], r["tambat"], atan2(hilir.x, hilir.z))
	perahu.atur_alur(perahu.idx_min, int(r["idx"]) + DermagaHulu.JANGKAU_LATIHAN)
	perahu.tambah_rintangan(r["tepi"], r["ujung"], DermagaHulu.LEBAR_DERMAGA / 2.0 + 0.15)
	_bangun_pelampung()
	_aktifkan(false)

func _aktifkan(ya: bool) -> void:
	perahu.process_mode = Node.PROCESS_MODE_INHERIT if ya else Node.PROCESS_MODE_DISABLED
	for p in pelampung:
		p.visible = ya
	set_process(ya)

func _bangun_pelampung() -> void:
	var r := dermaga.rancangan
	var awal: int = r["idx"] - 4
	var akhir := perahu.idx_min + 3
	var bahan_merah := Rakit.bahan_warna(0.6)
	for k in JUMLAH_PELAMPUNG:
		var f := float(k + 1) / float(JUMLAH_PELAMPUNG)
		var i := int(round(lerpf(awal, akhir, f)))
		i = clampi(i, 1, sungai.jalur_sungai.size() - 2)
		var q := sungai.jalur_sungai[i]
		var arah := sungai.jalur_sungai[i - 1] - sungai.jalur_sungai[i + 1]
		arah = Vector3(arah.x, 0, arah.z).normalized()
		var sisi := arah.cross(Vector3.UP).normalized()
		var geser := (0.22 if k % 2 == 0 else -0.22) * sungai.lebar_sungai[i]
		var akar := Node3D.new()
		add_child(akar)
		akar.global_position = Vector3(q.x, r["air_y"], q.z) + sisi * geser
		var st := Rakit.baru()
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.2, 0)), Vector3(0.9, 0.5, 0.9), Color("ef4444"))
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.55, 0)), Vector3(0.7, 0.22, 0.7), Color("f8fafc"))
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.78, 0)), Vector3(0.5, 0.26, 0.5), Color("ef4444"))
		Rakit.balok(st, Vector3(0, 0.9, 0), Vector3(0, 2.1, 0), 0.06, 0.06, Color("e5e7eb"))
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0.28, 1.86, 0)), Vector3(0.5, 0.34, 0.04), Color("facc15"))
		Rakit.pasang(akar, st, bahan_merah)
		var nomor := Label3D.new()
		nomor.text = str(k + 1)
		nomor.font_size = 96
		nomor.pixel_size = 0.004
		nomor.outline_size = 14
		nomor.modulate = Color("1e293b")
		nomor.outline_modulate = Color.WHITE
		nomor.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		nomor.position = Vector3(0, 2.6, 0)
		akar.add_child(nomor)
		var cincin := MeshInstance3D.new()
		var torus := TorusMesh.new()
		torus.inner_radius = JARI_PELAMPUNG - 0.18
		torus.outer_radius = JARI_PELAMPUNG
		torus.rings = 32
		torus.ring_segments = 6
		cincin.mesh = torus
		var bahan_cincin := StandardMaterial3D.new()
		bahan_cincin.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		bahan_cincin.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		bahan_cincin.albedo_color = Color(1.0, 0.85, 0.3, 0.55)
		cincin.material_override = bahan_cincin
		cincin.position = Vector3(0, 0.06, 0)
		cincin.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		cincin.name = "Cincin"
		akar.add_child(cincin)
		pelampung.append(akar)
		diambil.append(false)

func posisi_pelampung(k: int) -> Vector3:
	return pelampung[k].global_position

func mulai(k: KarakterJalan, kam: KameraPerahu, l: LayarJalan, p: Petualangan, s: AudioManager, batas: Callable) -> void:
	pemain = k
	kamera = kam
	layar = l
	petualangan = p
	suara = s
	batas_lain = batas
	tahap = "jalan"
	_aktifkan(true)
	JalurEkspedisi.atur_suar(dermaga.suar)
	dermaga.tampilkan_suar(true)
	pemain.batas = _batasi
	if not layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.connect(_saat_aksi)
	if not perahu.menabrak.is_connected(_saat_menabrak):
		perahu.menabrak.connect(_saat_menabrak)

func berhenti() -> void:
	if layar != null:
		layar.atur_aksi("")
		layar.tanpa_lompat = false
		layar.tanpa_penunjuk()
		if layar.aksi_ditekan.is_connected(_saat_aksi):
			layar.aksi_ditekan.disconnect(_saat_aksi)
	if perahu != null:
		perahu.dikemudi = false
		perahu.masuk = Vector2.ZERO
		if perahu.menabrak.is_connected(_saat_menabrak):
			perahu.menabrak.disconnect(_saat_menabrak)
	if dermaga != null:
		dermaga.tampilkan_suar(false)
	tahap = "mati"
	pemain = null
	kamera = null
	layar = null
	_aktifkan(false)

func _batasi(pos: Vector3) -> Vector3:
	var a := dermaga.batasi(pos)
	if not batas_lain.is_valid():
		return a
	var b: Vector3 = batas_lain.call(pos)
	return a if a.distance_squared_to(pos) <= b.distance_squared_to(pos) else b

func teks_bantuan() -> String:
	if tahap == "jalan":
		return "dermaga.jalan"
	return "" if tamat else "dermaga.pelampung"

func teks_tujuan() -> String:
	match tahap:
		"jalan":
			var d := pemain.global_position.distance_to(dermaga.titik_naik())
			return "Tujuan: Dermaga Hulu  ·  %d m" % int(d) if d > 3.0 else "Naik ke perahu"
		"dayung":
			if tamat:
				return "Sungai bebas dijelajahi  ·  kembali ke dermaga untuk turun"
			var k := _pelampung_berikut()
			var d := perahu.global_position.distance_to(posisi_pelampung(k))
			return "Pelampung %d/%d  ·  %d m" % [jumlah_diambil, JUMLAH_PELAMPUNG, int(d)]
	return ""

func _pelampung_berikut() -> int:
	for k in pelampung.size():
		if not diambil[k]:
			return k
	return pelampung.size() - 1

func dekat_tambat() -> bool:
	var t := perahu.tambat
	return Vector2(perahu.global_position.x - t.x, perahu.global_position.z - t.z).length() < JARAK_TURUN and perahu.kecepatan.length() < 2.0

func _process(dt: float) -> void:
	waktu += dt
	for k in pelampung.size():
		var p := pelampung[k]
		var h := Perahu.gelombang(p.global_position.x, p.global_position.z, waktu)
		p.position.y = lerpf(p.position.y, dermaga.rancangan["air_y"] + h - 0.1, 1.0 - exp(-8.0 * dt))
		p.rotation = Vector3(sin(waktu * 1.3 + k) * 0.08, waktu * 0.4, cos(waktu * 1.1 + k) * 0.08)
		var cincin := p.get_node("Cincin") as MeshInstance3D
		cincin.visible = not diambil[k] and k == _pelampung_berikut()
		cincin.scale = Vector3.ONE * (1.0 + sin(waktu * 4.0) * 0.05)
	if pemain == null or layar == null:
		return
	match tahap:
		"jalan":
			layar.atur_aksi("NAIK PERAHU" if dermaga.dekat_naik(pemain.global_position) else "")
		"dayung":
			perahu.masuk = pemain.arah_masuk
			pemain.dayung_gas = perahu.rpm
			pemain.kemudi_perahu = perahu.kemudi
			layar.atur_aksi("TURUN" if dekat_tambat() else "")
			_periksa_pelampung()
		_:
			layar.atur_aksi("")
	layar.tujuan(teks_tujuan(), teks_bantuan())
	if tahap == "jalan" and pemain != null:
		layar.penunjuk(dermaga.titik_penunjuk(pemain.global_position))
	elif tahap == "dayung" and not tamat:
		layar.penunjuk(posisi_pelampung(_pelampung_berikut()) + Vector3.UP * 1.6)
	else:
		layar.tanpa_penunjuk()

func _periksa_pelampung() -> void:
	if tamat:
		return
	var k := _pelampung_berikut()
	var p := posisi_pelampung(k)
	if Vector2(perahu.global_position.x - p.x, perahu.global_position.z - p.z).length() > JARI_PELAMPUNG + 0.6:
		return
	diambil[k] = true
	jumlah_diambil += 1
	perahu.percik(0.5, p)
	if suara != null:
		suara.bunyi("benar", -6.0, 1.0 + 0.08 * jumlah_diambil)
	if jumlah_diambil >= JUMLAH_PELAMPUNG:
		_selesai()
	else:
		pemain.reaksi("gembira", 1.6)
		layar.umumkan("Pelampung %d/%d" % [jumlah_diambil, JUMLAH_PELAMPUNG], "Bagus! Lanjut ke pelampung berikutnya di hilir.", 2.6)

func _selesai() -> void:
	tamat = true
	pemain.reaksi("gembira", 3.0)
	var dapat := petualangan.tambah_xp(Petualangan.XP_BONUS, "dermaga.selesai")
	petualangan.capai("dermaga")
	layar.xp(petualangan.xp)
	if suara != null:
		suara.bunyi("selesai", -4.0)
		suara.bunyi("suara_yey", -4.0, 1.0, "Suara")
	layar.umumkan("Semua pelampung terlewati!", "%s Sungai ini mengalir ke laut, airnya membawa lumpur subur untuk sawah di hilir." % Istilah.pengalaman(dapat), 5.0)
	selesai.emit()

func _saat_aksi() -> void:
	if tahap == "jalan" and dermaga.dekat_naik(pemain.global_position):
		_naik()
	elif tahap == "dayung" and dekat_tambat():
		_turun()

func _saat_menabrak(kuat: float) -> void:
	if pemain == null:
		return
	if kuat > 0.45:
		pemain.reaksi("terkejut", 0.9)
	if suara != null:
		suara.bunyi("benturan", lerpf(-18.0, -8.0, clampf(kuat, 0.0, 1.0)), 0.8)

func _naik() -> void:
	tahap = "naik"
	layar.atur_aksi("")
	dermaga.tampilkan_suar(false)
	pemain.terkunci = true
	pemain.set_physics_process(false)
	pemain.velocity = Vector3.ZERO
	var dari := pemain.global_position
	var arah_awal := pemain.hadap
	if suara != null:
		suara.bunyi("lompat", -6.0, 1.05)
	var tw := create_tween()
	tw.tween_method(func(f: float) -> void:
		if pemain == null:
			return
		var ke := perahu.kursi.global_position
		var q := dari.lerp(ke, f)
		q.y += sin(f * PI) * 1.3
		pemain.global_position = q
		pemain.hadap = lerp_angle(arah_awal, perahu.yaw, f)
		pemain.animasi_manual(1.0 / 60.0, true), 0.0, 1.0, 0.7)
	await tw.finished
	if pemain == null or tahap != "naik":
		return
	pemain.naik_ke(perahu.kursi)
	perahu.dorong_masuk(1.0)
	perahu.dikemudi = true
	if suara != null:
		suara.bunyi("cipratan", -8.0)
	layar.tanpa_lompat = true
	kamera.ikuti_perahu(perahu, kamera.global_transform, perahu.yaw + PI, 1.1)
	tahap = "dayung"
	if not pernah_naik:
		pernah_naik = true
		layar.umumkan("Naik perahu!", "%s %s" % [PengawasInput.cara_perahu(), JalurEkspedisi.kata("Lepas GAS sebelum berbelok tajam. Lewati %d pelampung, mulai dari yang bercincin emas.", "Lewati %d pelampung di hilir.", "Lewati %d pelampung di hilir.") % JUMLAH_PELAMPUNG], 9.0 if JalurEkspedisi.kini == JalurEkspedisi.PEMANDU else 6.0)

func _turun() -> void:
	tahap = "turun"
	layar.atur_aksi("")
	perahu.dikemudi = false
	perahu.masuk = Vector2.ZERO
	pemain.dayung_gas = 0.0
	var r := dermaga.rancangan
	var samping: Vector3 = r["samping"]
	var tujuan := dermaga.titik_naik()
	var dari := perahu.kursi.global_position
	pemain.tumpangan = null
	if suara != null:
		suara.bunyi("lompat", -6.0, 1.05)
	perahu.dorong_masuk(-0.6)
	var arah_darat := atan2(samping.x, samping.z)
	var tw := create_tween()
	tw.tween_method(func(f: float) -> void:
		if pemain == null:
			return
		var q := dari.lerp(tujuan, f)
		q.y += sin(f * PI) * 1.3
		pemain.global_position = q
		pemain.hadap = arah_darat
		pemain.animasi_manual(1.0 / 60.0, true), 0.0, 1.0, 0.7)
	await tw.finished
	if pemain == null or tahap != "turun":
		return
	if suara != null:
		suara.bunyi("mendarat", -8.0)
	pemain.turun_dari(tujuan, arah_darat)
	layar.tanpa_lompat = false
	kamera.ikuti(pemain, kamera.global_transform, arah_darat + PI, 1.0)
	tahap = "jalan"
	if tamat:
		dermaga.tampilkan_suar(false)
