class_name JelajahPulau
extends Node3D

signal selesai

const RADIUS_TITIK := 1.8
const EMAS := Color("fbbf24")
const SIAN := Color("5ee6e0")

const ARTI_KEPING := [
	"Keping ini berisi petunjuk peradaban: siapa yang pernah tinggal di pulau.",
	"Keping ini melambangkan sumber kehidupan: air yang menghidupi pulau.",
	"Keping ini jejak peradaban yang hilang: ke mana mereka menyimpan rahasianya.",
]
const JARAK_ARAH := 9.0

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
		"fakta": "Ukiran pada tiang-tiang ini menyala saat didekati. Dulu ada peradaban yang tinggal di sini, lalu menghilang.",
		"keping": "keping_kristal",
	})
	var gd: Vector3 = pulau.titik["gua_depan"]
	var g: Vector3 = pulau.titik["gua"]
	var ke_gua: Vector3 = pulau.titik["arah_gua"]
	titik.append({
		"pos": gd,
		"lihat": g + Vector3.UP * 2.0,
		"kamera": gd - ke_gua * 4.5 + ke_gua.cross(Vector3.UP) * 3.5 + Vector3.UP * 2.6,
		"judul": "Gua Terlarang",
		"fakta": "",
		"keping": "",
	})
	for d in titik:
		d["selesai"] = false

func _bangun_penanda() -> void:
	for i in titik.size():
		var warna := EMAS if i < 3 else SIAN
		var akar := Node3D.new()
		akar.position = titik[i]["pos"]
		Rakit.suar_tuju(akar, RADIUS_TITIK, 9.0, 0.16, warna)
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

func siapkan_panel() -> void:
	if panel != null:
		return
	panel = PanelKuis.new()
	panel.teks_lanjut = "Lanjut jelajah"
	add_child(panel)
	panel.hangatkan()
	panel.dijawab.connect(_saat_dijawab)

func mulai(k: KarakterJalan, kam: KameraJalan, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat("pulau")
	antrean.clear()
	kristal = pulau.get_node_or_null("Kristal") as Node3D
	siapkan_panel()
	for i in titik.size():
		titik[i]["selesai"] = false
		penanda[i].visible = i < 3
		JalurEkspedisi.atur_suar(penanda[i])
	pulau.buka_gua(0.0)
	gua_terbuka = false
	aktif = true
	sibuk = false
	tamat = false
	titik_aktif = -1
	layar.peta.pasang(PetaNavigasi.data_pulau(pulau), petualangan)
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
	if is_instance_valid(layar):
		layar.peta.lepas()
		layar.tanpa_penunjuk()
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

func teks_bantuan() -> String:
	if tamat:
		return ""
	return "pulau.gua" if gua_terbuka else "pulau.keping"

func teks_tujuan(pos: Vector3) -> String:
	if tamat:
		return "Pulau Rahasia selesai. Gua Terlarang sudah terbuka."
	var i := _tujuan_kini(pos)
	if i < 0:
		return ""
	if gua_terbuka:
		return "Masuki Gua Terlarang  ·  %d m" % int(pos.distance_to(titik[i]["pos"]))
	return "Keping pengetahuan %d/3: %s  ·  %d m" % [jumlah_keping(), titik[i]["judul"], int(pos.distance_to(titik[i]["pos"]))]

func _ambil_soal() -> Dictionary:
	return BankSoal.ambil(antrean, bank)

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

func _tujuan_kini(pos: Vector3) -> int:
	if tamat:
		return -1
	if gua_terbuka:
		return 3
	var pilih := -1
	var jarak := INF
	for i in 3:
		if not titik[i]["selesai"] and pos.distance_to(titik[i]["pos"]) < jarak:
			jarak = pos.distance_to(titik[i]["pos"])
			pilih = i
	return pilih

func _pandu(pos: Vector3) -> void:
	var peta := layar.peta
	if not peta.aktif():
		return
	var muka := Vector3(sin(pemain.hadap), 0, cos(pemain.hadap))
	var i := _tujuan_kini(pos)
	if i < 0:
		peta.perbarui(pos, muka, PackedVector2Array(), "")
		layar.tanpa_penunjuk()
		return
	var rute := PetaNavigasi.rute_jalan(peta.data["jalan"], PetaNavigasi.datar(pos), PetaNavigasi.datar(titik[i]["pos"]))
	peta.perbarui(pos, muka, rute, titik[i]["judul"])
	var ke := PetaNavigasi.di_jarak(rute, JARAK_ARAH)
	layar.penunjuk(Vector3(ke.x, pos.y, ke.y))

func _physics_process(_dt: float) -> void:
	if not aktif or sibuk or pemain == null:
		return
	var pos := pemain.global_position
	if Engine.get_physics_frames() % 10 == 0:
		_pandu(pos)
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
	pemain.lakukan("tunjuk", d["lihat"])
	if suara != null:
		suara.bunyi("gerbang", -6.0, 1.15)
	if layar != null:
		layar.umumkan("%d. %s" % [i + 1, d["judul"]], d["fakta"], 6.5)
	var adegan := Adegan.mulai(self, "pulau.keping%d" % i, petualangan, kamera)
	await adegan.tunggu(3.2)
	if not aktif or titik_aktif != i:
		adegan.batal()
		return
	adegan.selesai()
	if adegan.dilewati and layar != null:
		layar.waktu_spanduk = 0.0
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
		petualangan.catat_panel(panel)
		petualangan.tambah_xp(Petualangan.XP_BENDA, "pulau.keping%d" % i)
		var keping: String = titik[i]["keping"]
		if not petualangan.artefak.has(keping):
			petualangan.artefak.append(keping)
			petualangan.simpan()
	if layar != null and petualangan != null:
		layar.xp(petualangan.xp)
	if pemain != null:
		pemain.ekspresi = "santai"
		pemain.reaksi("gembira", 2.2)
		pemain.terkunci = false
	if kamera != null and pemain != null:
		kamera.ikuti(pemain, kamera.global_transform, kamera.yaw, 1.0)
	sibuk = false
	if layar != null and jumlah_keping() < 3:
		layar.umumkan("Keping pengetahuan %d/3" % jumlah_keping(), ARTI_KEPING[i], 5.0)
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
		layar.umumkan("Pintu batu bergetar...", "Petunjuk peradaban, sumber kehidupan, dan jejak yang hilang kini bersatu. Gua Terlarang terbuka!", 5.0)
	if suara != null:
		suara.bunyi("gerbang", -2.0, 0.7)
	var adegan := Adegan.mulai(self, "pulau.buka_gua", petualangan, kamera)
	await adegan.tunggu(1.4)
	var tw := create_tween()
	tw.tween_method(pulau.buka_gua, 0.0, 1.0, 2.4).set_trans(Tween.TRANS_SINE)
	await adegan.tuntas(tw)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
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
		layar.peta.lepas()
		layar.tanpa_penunjuk()
		layar.tujuan("")
		layar.umumkan("Masuk ke Gua Terlarang...", "Udara di dalam gua terasa dingin dan lembap.", 3.0)
	var adegan := Adegan.mulai(self, "pulau.masuk_gua", petualangan, kamera)
	await adegan.tunggu(1.5)
	if aktif and layar != null:
		var tw := create_tween()
		tw.tween_method(layar.gelap, 0.0, 1.0, 1.0)
		await adegan.tuntas(tw)
	if not aktif:
		adegan.batal()
		return
	adegan.selesai()
	if pemain != null:
		pemain.arah_paksa = Vector3.ZERO
		pemain.velocity = Vector3.ZERO
	if petualangan != null:
		petualangan.tambah_xp(Petualangan.XP_MISI, "pulau.selesai")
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
	var keluar := pos - ke * 3.4
	if tamat:
		tamat = false
		titik[3]["selesai"] = false
		penanda[3].visible = true
	pemain.arah_paksa = Vector3.ZERO
	pemain.tempatkan(Vector3(keluar.x, pulau.tinggi(keluar.x, keluar.z) + 0.2, keluar.z), atan2(-ke.x, -ke.z))
	pemain.terkunci = false
	pemain.ekspresi = "santai"
	if kamera != null:
		kamera.ikuti(pemain, kamera.global_transform, atan2(ke.x, ke.z), 0.1)
	if layar != null:
		var tw := create_tween()
		tw.tween_method(layar.gelap, 1.0, 0.0, 0.8)
