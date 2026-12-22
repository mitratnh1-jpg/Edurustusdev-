class_name JelajahPulau
extends Node3D

signal selesai

const RADIUS_TITIK := 1.8
const XP_TITIK := 15
const XP_SELESAI := 60
const EMAS := Color("fbbf24")
const SIAN := Color("5ee6e0")

var pulau: PulauMisteri
var titik: Array[Dictionary] = []
var penanda: Array[Node3D] = []
var pemain: KarakterJalan
var kamera: KameraJalan
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var panel: PanelKuis
var bank: Dictionary = {}
var antrean: Array = []
var aktif := false
var sibuk := false
var tamat := false
var gua_terbuka := false
var titik_aktif := -1
var waktu := 0.0
var kristal: Node3D

func bangun(p: PulauMisteri) -> void:
	pulau = p
	_rancang_titik()
	_bangun_penanda()
	set_physics_process(false)

func _di_tanah(q: Vector3) -> Vector3:
	return Vector3(q.x, pulau.tinggi(q.x, q.z), q.z)

func _rancang_titik() -> void:
	titik.clear()
	var pr: Vector3 = pulau.titik["prasasti"]
	var ke_dermaga := Vector3(pulau.dermaga_awal.x - pr.x, 0, pulau.dermaga_awal.z - pr.z).normalized()
	var pos_pr := _di_tanah(pr + ke_dermaga * 2.6)
	titik.append({
		"pos": pos_pr,
		"lihat": pr + Vector3.UP * 1.6,
		"kamera": pos_pr + ke_dermaga * 3.5 + ke_dermaga.cross(Vector3.UP) * 2.0 + Vector3.UP * 2.2,
		"judul": "Prasasti Pantai",
		"fakta": "Prasasti adalah batu bertulis peninggalan masa lalu. Di Nusantara, prasasti tertua yang diketahui ditemukan di Kutai, Kalimantan Timur.",
		"keping": "keping_prasasti",
	})
	var kolam: Vector3 = pulau.titik["kolam"]
	var tepi: Vector3 = pulau.titik["kolam_tepi"]
	var atas: Vector3 = pulau.titik["air_terjun_atas"]
	var luar := Vector3(tepi.x - kolam.x, 0, tepi.z - kolam.z).normalized()
	titik.append({
		"pos": _di_tanah(tepi),
		"lihat": kolam.lerp(atas, 0.45) + Vector3.UP * 1.0,
		"kamera": _di_tanah(tepi + luar * 5.0) + Vector3.UP * 3.2,
		"judul": "Air Terjun Tersembunyi",
		"fakta": "Air terjun terbentuk saat aliran sungai melewati tebing batuan keras. Pulau kecil sangat bergantung pada sumber air tawar seperti ini. Ada sesuatu yang berkilau di samping air terjun...",
		"keping": "keping_air",
	})
	var r: Vector3 = pulau.titik["reruntuhan"]
	var masuk: Vector3 = pulau.titik["arah_reruntuhan"]
	var pos_r := r + masuk * 3.7
	titik.append({
		"pos": Vector3(pos_r.x, r.y, pos_r.z),
		"lihat": r + Vector3.UP * 2.0,
		"kamera": r + masuk * 9.0 + masuk.cross(Vector3.UP) * 3.0 + Vector3.UP * 4.5,
		"judul": "Reruntuhan Kuno",
		"fakta": "Ukiran pada tiang-tiang ini menyala saat didekati. Kumpulkan tiga keping pengetahuan untuk membuka pintu batu Gua Misteri.",
		"keping": "keping_kristal",
	})
	var gd: Vector3 = pulau.titik["gua_depan"]
	var g: Vector3 = pulau.titik["gua"]
	var ke_gua: Vector3 = pulau.titik["arah_gua"]
	titik.append({
		"pos": gd,
		"lihat": g + Vector3.UP * 2.0,
		"kamera": gd - ke_gua * 4.5 + ke_gua.cross(Vector3.UP) * 3.5 + Vector3.UP * 2.6,
		"judul": "Gua Misteri",
		"fakta": "",
		"keping": "",
	})
	for d in titik:
		d["selesai"] = false

func _bangun_penanda() -> void:
	for i in titik.size():
		var warna := EMAS if i < 3 else SIAN
		var cincin := StandardMaterial3D.new()
		cincin.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		cincin.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		cincin.albedo_color = Color(warna, 0.45)
		cincin.cull_mode = BaseMaterial3D.CULL_DISABLED
		var sinar := StandardMaterial3D.new()
		sinar.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		sinar.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		sinar.albedo_color = Color(warna, 0.22)
		sinar.cull_mode = BaseMaterial3D.CULL_DISABLED
		var akar := Node3D.new()
		akar.position = titik[i]["pos"]
		var alas := MeshInstance3D.new()
		var tabung := CylinderMesh.new()
		tabung.top_radius = RADIUS_TITIK
		tabung.bottom_radius = RADIUS_TITIK
		tabung.height = 0.06
		tabung.radial_segments = 24
		alas.mesh = tabung
		alas.material_override = cincin
		alas.position.y = 0.08
		akar.add_child(alas)
		var tiang := MeshInstance3D.new()
		var t2 := CylinderMesh.new()
		t2.top_radius = 0.35
		t2.bottom_radius = 0.6
		t2.height = 9.0
		t2.radial_segments = 12
		t2.cap_top = false
		t2.cap_bottom = false
		tiang.mesh = t2
		tiang.material_override = sinar
		tiang.position.y = 4.5
		akar.add_child(tiang)
		var tanda := Label3D.new()
		tanda.text = str(i + 1) if i < 3 else "?"
		tanda.font_size = 96
		tanda.outline_size = 18
		tanda.modulate = Color("fde68a") if i < 3 else Color("a5f3fc")
		tanda.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		tanda.no_depth_test = true
		tanda.position.y = 2.8
		tanda.name = "Tanda"
		akar.add_child(tanda)
		akar.visible = false
		add_child(akar)
		penanda.append(akar)

func mulai(k: KarakterJalan, kam: KameraJalan, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat()
	antrean.clear()
	kristal = pulau.get_node_or_null("Kristal") as Node3D
	if panel == null:
		panel = PanelKuis.new()
		panel.teks_hadiah = "+%d XP." % XP_TITIK
		panel.teks_lanjut = "Lanjut jelajah"
		add_child(panel)
		panel.dijawab.connect(_saat_dijawab)
	for i in titik.size():
		titik[i]["selesai"] = false
		penanda[i].visible = i < 3
	pulau.buka_gua(0.0)
	gua_terbuka = false
	aktif = true
	sibuk = false
	tamat = false
	titik_aktif = -1
	set_physics_process(true)

func pulihkan() -> void:
	if petualangan == null:
		return
	for i in mini(3, titik.size()):
		var keping: String = titik[i]["keping"]
		if keping != "" and petualangan.artefak.has(keping):
			titik[i]["selesai"] = true
			penanda[i].visible = false
	if jumlah_keping() == 3:
		_buka_gua()

func berhenti() -> void:
	aktif = false
	tamat = false
	sibuk = false
	pemain = null
	kamera = null
	layar = null
	set_physics_process(false)
	for p in penanda:
		p.visible = false
	if panel != null and panel.visible:
		panel.visible = false

func jumlah_keping() -> int:
	var n := 0
	for i in 3:
		if titik[i]["selesai"]:
			n += 1
	return n

func teks_tujuan(pos: Vector3) -> String:
	if tamat:
		return "Pulau Misteri selesai. Petualangan di dalam gua menyusul."
	if gua_terbuka:
		var g: Vector3 = titik[3]["pos"]
		return "Masuki Gua Misteri  ·  %d m" % int(pos.distance_to(g))
	var terdekat := -1
	var jarak := INF
	for i in 3:
		if titik[i]["selesai"]:
			continue
		var d := pos.distance_to(titik[i]["pos"])
		if d < jarak:
			jarak = d
			terdekat = i
	if terdekat < 0:
		return ""
	return "Keping pengetahuan %d/3: %s  ·  %d m" % [jumlah_keping(), titik[terdekat]["judul"], int(jarak)]

func _ambil_soal() -> Dictionary:
	if antrean.is_empty():
		antrean = (bank.get("soal", []) as Array).duplicate()
		antrean.shuffle()
	if antrean.is_empty():
		return {}
	return antrean.pop_back()

func _process(dt: float) -> void:
	waktu += dt
	for i in penanda.size():
		var p := penanda[i]
		if not p.visible:
			continue
		var tanda := p.get_node("Tanda") as Label3D
		tanda.position.y = 2.8 + sin(waktu * 2.4 + float(i)) * 0.18
	if kristal != null:
		kristal.rotation.y += dt * 0.9
		kristal.position.y = (pulau.titik["kristal"] as Vector3).y + sin(waktu * 1.7) * 0.15

func _physics_process(_dt: float) -> void:
	if not aktif or sibuk or pemain == null:
		return
	var pos := pemain.global_position
	for i in titik.size():
		if titik[i]["selesai"] or not penanda[i].visible:
			continue
		var p: Vector3 = titik[i]["pos"]
		if Vector2(pos.x - p.x, pos.z - p.z).length() < RADIUS_TITIK and absf(pos.y - p.y) < 2.2:
			if i == 3:
				_tamatkan()
			else:
				periksa(i)
			return

func periksa(i: int) -> void:
	sibuk = true
	titik_aktif = i
	var d := titik[i]
	penanda[i].visible = false
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "terkejut"
	if kamera != null:
		kamera.sorot(Transform3D(Basis(), d["kamera"]).looking_at(d["lihat"], Vector3.UP), 1.3)
	if suara != null:
		suara.bunyi("gerbang", -6.0, 1.15)
	if layar != null:
		layar.umumkan("%d. %s" % [i + 1, d["judul"]], d["fakta"], 6.5)
	await get_tree().create_timer(3.2).timeout
	if not aktif or titik_aktif != i:
		return
	if pemain != null:
		pemain.ekspresi = "fokus"
	var s := _ambil_soal()
	if s.is_empty():
		_saat_dijawab(false)
		return
	panel.tampil(s, "Kuis Pulau · Keping %d dari 3" % (i + 1))

func _saat_dijawab(benar: bool) -> void:
	if not aktif or titik_aktif < 0:
		return
	var i := titik_aktif
	titik_aktif = -1
	titik[i]["selesai"] = true
	penanda[i].visible = false
	if petualangan != null:
		if benar:
			petualangan.tambah_xp(XP_TITIK)
		var keping: String = titik[i]["keping"]
		if not petualangan.artefak.has(keping):
			petualangan.artefak.append(keping)
			petualangan.simpan()
	if layar != null and petualangan != null:
		layar.xp(petualangan.xp)
	if pemain != null:
		pemain.ekspresi = "santai"
		pemain.reaksi("gembira" if benar else "kecewa", 2.2)
		pemain.terkunci = false
	if kamera != null and pemain != null:
		kamera.ikuti(pemain, kamera.global_transform, kamera.yaw, 1.0)
	sibuk = false
	if layar != null and jumlah_keping() < 3:
		layar.umumkan("Keping pengetahuan %d/3" % jumlah_keping(), "Cari keping berikutnya di pulau ini.", 3.0)
	if jumlah_keping() == 3:
		_buka_gua()

func _buka_gua() -> void:
	sibuk = true
	if pemain != null:
		pemain.terkunci = true
		pemain.velocity = Vector3.ZERO
	var d := titik[3]
	if kamera != null:
		kamera.sorot(Transform3D(Basis(), d["kamera"]).looking_at(d["lihat"], Vector3.UP), 1.6)
	if layar != null:
		layar.umumkan("Pintu batu bergetar...", "Tiga keping pengetahuan sudah terkumpul. Gua Misteri terbuka!", 5.0)
	if suara != null:
		suara.bunyi("gerbang", -2.0, 0.7)
	await get_tree().create_timer(1.4).timeout
	var tw := create_tween()
	tw.tween_method(pulau.buka_gua, 0.0, 1.0, 2.4).set_trans(Tween.TRANS_SINE)
	await tw.finished
	if not aktif:
		return
	gua_terbuka = true
	penanda[3].visible = true
	if suara != null:
		suara.bunyi("suara_yey", -4.0, 1.0, "Suara")
	if pemain != null:
		pemain.terkunci = false
		pemain.reaksi("gembira", 2.0)
	if kamera != null and pemain != null:
		kamera.ikuti(pemain, kamera.global_transform, kamera.yaw, 1.2)
	sibuk = false

func _tamatkan() -> void:
	tamat = true
	sibuk = true
	titik[3]["selesai"] = true
	penanda[3].visible = false
	var ke: Vector3 = pulau.titik["arah_gua"]
	var g: Vector3 = pulau.titik["gua"]
	if pemain != null:
		pemain.terkunci = true
		pemain.velocity = Vector3.ZERO
		pemain.ekspresi = "terkejut"
		pemain.arah_paksa = ke
	if kamera != null:
		var mata := (titik[3]["pos"] as Vector3) - ke * 5.0 + ke.cross(Vector3.UP) * 3.2 + Vector3.UP * 2.4
		kamera.sorot(Transform3D(Basis(), mata).looking_at(g + Vector3.UP * 1.4, Vector3.UP), 1.2)
	if suara != null:
		suara.bunyi("angin", -6.0, 0.6)
	if layar != null:
		layar.tujuan("")
		layar.umumkan("Masuk ke Gua Misteri...", "Udara di dalam gua terasa dingin dan lembap.", 3.0)
	await get_tree().create_timer(1.5).timeout
	if not aktif:
		return
	if layar != null:
		var tw := create_tween()
		tw.tween_method(layar.gelap, 0.0, 1.0, 1.0)
		await tw.finished
	if not aktif:
		return
	if pemain != null:
		pemain.arah_paksa = Vector3.ZERO
		pemain.velocity = Vector3.ZERO
	if petualangan != null:
		petualangan.tambah_xp(XP_SELESAI)
		petualangan.capai("pulau")
	if suara != null:
		suara.bunyi("selesai", -4.0)
	if layar != null and petualangan != null:
		layar.xp(petualangan.xp)
	sibuk = false
	selesai.emit()

func kembali_dari_gua() -> void:
	if pemain == null:
		return
	var ke: Vector3 = pulau.titik["arah_gua"]
	var pos: Vector3 = titik[3]["pos"]
	var keluar := pos - ke * 1.2
	pemain.arah_paksa = Vector3.ZERO
	pemain.tempatkan(Vector3(keluar.x, pulau.tinggi(keluar.x, keluar.z) + 0.2, keluar.z), atan2(-ke.x, -ke.z))
	pemain.terkunci = false
	pemain.ekspresi = "santai"
	if kamera != null:
		kamera.ikuti(pemain, kamera.global_transform, atan2(ke.x, ke.z), 0.1)
	if layar != null:
		var tw := create_tween()
		tw.tween_method(layar.gelap, 1.0, 0.0, 0.8)
