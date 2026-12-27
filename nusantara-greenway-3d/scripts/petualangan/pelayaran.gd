class_name Pelayaran
extends Node3D

signal selesai
signal tamat(isi: String)

const JARAK_KELUAR := 36.0
const JARAK_LABUH := 60.0
const LAJU_DEK := 0.78
const LAJU_BAWA := 0.62
const LOMPAT_BAWA := 0.45
const TINGGI_BAWA := 1.86
const TINGGI_PETI := 0.8
const LAJU_SAUH := 0.0
const LAJU_LAYAR := 6.0
const LAJU_BADAI := 5.0
const LAJU_AKHIR := 8.0
const MULAI_BADAI := 0.45
const PANJANG_KEMUDI := 420.0
const JARAK_DERET := 58.0
const BATAS_GESER := 30.0
const JARI_TABRAK := 6.8
const LAMBUNG_PENUH := 100.0
const TAMBAL := 10.0
const RUSAK_KARANG := 25.0
const LEWAT_KARANG := 16.0
const JARAK_MENDUNG := 90.0
const MENDUNG := 0.16
const DERET_SOAL := [1, 4]
const JARAK_SAPA := 2.4
const ARAH := ["Utara", "Timur Laut", "Timur", "Tenggara", "Selatan", "Barat Daya", "Barat", "Barat Laut"]
const SINGKAT := ["U", "TL", "T", "TG", "S", "BD", "B", "BL"]
const TALI := [Vector3(3.3, KapalPinisi.DEK_Y, 9.0), Vector3(-3.6, KapalPinisi.DEK_Y, 3.0), Vector3(3.6, KapalPinisi.DEK_Y, -2.6)]
const TALI_LAYAR := [[2, 3], [0], [1]]
const PETI := [Vector3(2.55, KapalPinisi.PALKA_Y, 3.8), Vector3(0.85, KapalPinisi.PALKA_Y, 3.8), Vector3(-0.85, KapalPinisi.PALKA_Y, 3.8), Vector3(-2.55, KapalPinisi.PALKA_Y, 3.8)]
const RAK := Vector3(0.0, KapalPinisi.PALKA_Y, -8.6)
const TANDA := [Vector3(0.0, KapalPinisi.DEK_Y, 12.2), Vector3(-2.9, KapalPinisi.PALKA_Y, -10.3), Vector3(3.0, KapalPinisi.DEK_Y, -7.3)]
const PETI_RAHASIA := Vector3(2.9, KapalPinisi.DEK_Y, -12.2)
const TANDA_BADAI := ["laut.badai", "laut.palka", "laut.gulung", "laut.kemudi"]
const JARAK_DIAM := 3.4
const LAJU_AWAK := 1.15
const LAJU_AWAK_BADAI := 2.6
const LANGKAH_AWAK := 5.6
const REDAM_KILAT := 0.85
const LUBANG := Vector3(0.0, KapalPinisi.DEK_Y, 1.8)
const AWAK := {
	"kapten": {"nama": "Kapten Daeng", "warga": "daeng", "pos": Vector3(-1.4, KapalPinisi.DEK_Y, -11.2), "rute": [Vector3(-1.4, KapalPinisi.DEK_Y, -11.2), Vector3(-2.0, KapalPinisi.DEK_Y, -9.0)]},
	"sari": {"nama": "Awak Sari", "warga": "awak_sari", "pos": Vector3(-1.6, KapalPinisi.DEK_Y, 6.6), "rute": [Vector3(-1.6, KapalPinisi.DEK_Y, 6.6), Vector3(-1.5, KapalPinisi.DEK_Y, 9.4), Vector3(-1.6, KapalPinisi.DEK_Y, 6.6), Vector3(-1.9, KapalPinisi.DEK_Y, 1.8)]},
	"bima": {"nama": "Awak Bima", "warga": "awak_bima", "pos": Vector3(2.0, KapalPinisi.PALKA_Y, -8.3), "rute": [Vector3(2.0, KapalPinisi.PALKA_Y, -8.3), Vector3(1.9, KapalPinisi.PALKA_Y, -6.4)]},
}

var jembatan: Jembatan
var pulau: PulauMisteri
var kapal: KapalPinisi
var ombak: OmbakLaut
var pemain: KarakterJalan
var kamera: KameraJalan
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var panel: PanelKuis
var bank := {}
var antrean: Array = []
var tahap := "mati"
var awal := Vector3.ZERO
var labuh := Vector3.ZERO
var maju_rute := Vector3.FORWARD
var kanan_rute := Vector3.RIGHT
var panjang := 1.0
var jarak := 0.0
var laju := 0.0
var geser := 0.0
var laju_geser := 0.0
var waktu := 0.0
var amp := 0.0
var awak: Dictionary = {}
var tugas := {}
var sedang := ""
var sasaran_kuis := ""
var bawaan := -1
var peti_node: Array[Node3D] = []
var soal_muatan: Dictionary = {}
var salah_muatan := 0
var rak_node: Node3D
var tumpukan := 0
var tanda_node: Array[Node3D] = []
var sandi: Array[int] = []
var tutup_palka: Node3D
var tutup_tabrak: CollisionShape3D
var peti_rahasia: Node3D
var karang: Array[Dictionary] = []
var mendung_dikabari := false
var wadah_karang: Node3D
var lambung := LAMBUNG_PENUH
var kemudi_mulai := 0.0
var jeda_tabrak := 0.0
var hujan: CPUParticles3D
var kilat := 0.0
var tunggu_kilat := 4.0
var tunggu_gelombang := 2.0
var env: Environment
var env_asli := {}
var matahari: Array[DirectionalLight3D] = []
var energi_asli: Array[float] = []
var badai_f := 0.0
var ui: CanvasLayer
var kartu: PanelContainer
var label_kartu: Label
var label_pilihan: Array[Label] = []
var label_petunjuk: Label
var label_misi: Label
var kotak_misi: PanelContainer
var panel_arah: Control
var panel_sandi: Control
var label_sandi: Array[Label] = []
var isi_sandi: Array[int] = [0, 0, 0]
var bilah_lambung: ProgressBar
var benar := 0
var xp_dapat := 0
var tabrak_awak := {}
var tabrak_peti: Array[CollisionShape3D] = []
var tabrak_rak: CollisionShape3D
var kemudi: KemudiKapal
var suasana: SuaraLaut
var bahan_hujan: ShaderMaterial
var teduh := 0.0

func bangun(j: Jembatan, p: PulauMisteri) -> void:
	jembatan = j
	pulau = p
	process_physics_priority = -20
	var a := Jembatan.arah_laut()
	var muara: Vector3 = j.penanda.get("muara", Vector3.ZERO)
	var m := Vector3(muara.x, 0, muara.z)
	awal = m + a * (JARAK_KELUAR - Jembatan.jarak_laut(m.x, m.z))
	awal.y = p.y_laut
	maju_rute = Vector3(p.tambat.x - awal.x, 0, p.tambat.z - awal.z).normalized()
	labuh = p.tambat - maju_rute * JARAK_LABUH
	labuh.y = p.y_laut
	panjang = awal.distance_to(labuh)
	kanan_rute = maju_rute.cross(Vector3.UP).normalized()
	kapal = KapalPinisi.new()
	kapal.name = "KapalPinisi"
	add_child(kapal)
	ombak = OmbakLaut.new()
	add_child(ombak)
	ombak.siapkan(p.y_laut)
	ombak.atur_pulau(p.pusat, PulauMisteri.JARI)
	for kunci: String in AWAK:
		awak[kunci] = _buat_awak(kunci)
		tabrak_awak[kunci] = kapal.padat_orang(AWAK[kunci]["pos"])
	_buat_peti()
	_buat_tanda()
	_buat_tutup_palka()
	_buat_hujan()
	wadah_karang = Node3D.new()
	add_child(wadah_karang)
	kemudi = KemudiKapal.new()
	add_child(kemudi)
	kemudi.visible = false
	kapal.tempatkan(_transform_rute(0.0, 0.0))
	kapal.visible = true
	set_physics_process(false)
	set_process(false)

func _transform_rute(d: float, g: float) -> Transform3D:
	var pos := awal + maju_rute * d + kanan_rute * g
	pos.y = pulau.y_laut
	return Transform3D(Basis.looking_at(-maju_rute, Vector3.UP), pos)

func kemajuan() -> float:
	return clampf(jarak / panjang, 0.0, 1.0)

func _buat_awak(kunci: String) -> Dictionary:
	var d: Dictionary = AWAK[kunci]
	var akar := Node3D.new()
	akar.name = "Awak_" + kunci
	kapal.visual.add_child(akar)
	akar.position = d["pos"]
	var tubuh := Warga.buat(d["warga"])
	akar.add_child(tubuh)
	var nama := Label3D.new()
	nama.text = String(d["nama"])
	nama.font_size = 30
	nama.pixel_size = 0.0066 if kunci == "kapten" else 0.008
	nama.position = Vector3(0, 2.57 if kunci == "kapten" else 2.65, 0)
	nama.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	nama.outline_size = 8
	nama.no_depth_test = false
	akar.add_child(nama)
	var tanda := Label3D.new()
	tanda.text = "!"
	tanda.font_size = 72
	tanda.pixel_size = 0.01
	tanda.modulate = Color("facc15")
	tanda.outline_size = 12
	tanda.position = Vector3(0, 3.15, 0)
	if kunci == "kapten":
		tanda.pixel_size = 0.0065
		tanda.offset = Vector2(165, 0)
	tanda.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	akar.add_child(tanda)
	return {"node": akar, "tubuh": tubuh, "tuju": 0, "henti": randf_range(1.0, 3.0), "fase": 0.0, "ayun": 0.0, "tanda": tanda, "papan": nama, "pos": d["pos"], "nama": d["nama"], "tinggi_tanda": 2.55 if kunci == "kapten" else 3.15}

func _mesh_peti(warna: Color) -> ArrayMesh:
	var st := Rakit.baru()
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.4, 0)), Vector3(0.85, 0.8, 0.85), warna)
	for y: float in [0.08, 0.72]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, y, 0)), Vector3(0.9, 0.08, 0.9), warna.darkened(0.35))
	for s: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * 0.43, 0.4, 0)), Vector3(0.05, 0.8, 0.12), warna.darkened(0.35))
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, BahanAlam.kayu(0.85))
	return mesh

func _buat_peti() -> void:
	var warna := [Color("b7793f"), Color("9c6b3a"), Color("c08a4c"), Color("a36f3e")]
	for i in PETI.size():
		var akar := Node3D.new()
		var mi := MeshInstance3D.new()
		mi.mesh = _mesh_peti(warna[i])
		akar.add_child(mi)
		var l := Label3D.new()
		l.font_size = 72
		l.pixel_size = 0.0075
		l.outline_size = 16
		l.position = Vector3(0, 1.25, 0)
		l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		l.name = "Label"
		akar.add_child(l)
		kapal.visual.add_child(akar)
		akar.position = PETI[i]
		peti_node.append(akar)
		tabrak_peti.append(kapal.padat(PETI[i], Vector3(0.88, 0.8, 0.88)))
	rak_node = Node3D.new()
	var st := Rakit.baru()
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.07, 0)), Vector3(1.6, 0.14, 1.2), Color("7a5634"))
	for s: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(s * 0.8, 0.02, 0)), Vector3(0.06, 0.04, 1.3), Color("facc15"))
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0.02, s * 0.62)), Vector3(1.7, 0.04, 0.06), Color("facc15"))
	Rakit.pasang(rak_node, st, BahanAlam.kayu(0.8))
	var papan := Label3D.new()
	papan.text = "RAK MUATAN"
	papan.font_size = 28
	papan.pixel_size = 0.008
	papan.outline_size = 8
	papan.modulate = Color("fde68a")
	papan.position = Vector3(0, 2.0, -0.9)
	papan.double_sided = false
	rak_node.add_child(papan)
	kapal.visual.add_child(rak_node)
	rak_node.position = RAK
	tabrak_rak = kapal.padat(RAK, Vector3(1.7, 0.94, 0.9))
	tabrak_rak.disabled = true

func _buat_tanda() -> void:
	var bahan := StandardMaterial3D.new()
	bahan.albedo_color = Color("fff1c1")
	bahan.emission_enabled = true
	bahan.emission = Color("ffcf4a")
	bahan.emission_energy_multiplier = 1.6
	for i in TANDA.size():
		var akar := Node3D.new()
		var st := Rakit.baru()
		Rakit.putar(st, Transform3D(Basis(), Vector3(0, 0.05, 0)), [Vector2(0, 0), Vector2(0.22, 0.02), Vector2(0.2, 0.1), Vector2(0.08, 0.2), Vector2(0, 0.22)], 10, Color.WHITE)
		var mi := Rakit.pasang(akar, st, bahan)
		mi.name = "Kerang"
		var l := Label3D.new()
		l.text = "?"
		l.font_size = 60
		l.pixel_size = 0.008
		l.outline_size = 10
		l.modulate = Color("fde68a")
		l.position = Vector3(0, 0.75, 0)
		l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		l.name = "Label"
		akar.add_child(l)
		kapal.visual.add_child(akar)
		akar.position = TANDA[i]
		tanda_node.append(akar)
	peti_rahasia = Node3D.new()
	var sp := Rakit.baru()
	Rakit.kotak(sp, Transform3D(Basis(), Vector3(0, 0.3, 0)), Vector3(1.0, 0.6, 0.65), Color("6b3f1f"))
	Rakit.kotak(sp, Transform3D(Basis(), Vector3(0, 0.66, 0)), Vector3(1.04, 0.14, 0.7), Color("7c4a24"))
	for s: float in [-0.35, 0.35]:
		Rakit.kotak(sp, Transform3D(Basis(), Vector3(s, 0.35, 0)), Vector3(0.08, 0.72, 0.72), Color("c9a227"))
	Rakit.kotak(sp, Transform3D(Basis(), Vector3(0, 0.45, 0.34)), Vector3(0.22, 0.24, 0.06), Color("c9a227"))
	Rakit.pasang(peti_rahasia, sp, BahanAlam.kayu(0.6))
	var lp := Label3D.new()
	lp.text = "PETI BERSANDI"
	lp.font_size = 24
	lp.pixel_size = 0.007
	lp.outline_size = 8
	lp.position = Vector3(0, 1.2, 0)
	lp.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	peti_rahasia.add_child(lp)
	kapal.visual.add_child(peti_rahasia)
	peti_rahasia.position = PETI_RAHASIA
	kapal.padat(PETI_RAHASIA, Vector3(1.04, 0.73, 0.72))
	peti_rahasia.rotation.y = PI

func _buat_tutup_palka() -> void:
	tutup_palka = Node3D.new()
	var st := Rakit.baru()
	var panjang_l := KapalPinisi.LUBANG_Z1 - KapalPinisi.LUBANG_Z0
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, KapalPinisi.DEK_Y + 0.85, (KapalPinisi.LUBANG_Z0 + KapalPinisi.LUBANG_Z1) / 2.0)), Vector3(KapalPinisi.LUBANG_X * 2.0 + 0.3, 0.12, panjang_l), Color("4a5d3a"))
	var z := KapalPinisi.LUBANG_Z0 + 0.5
	while z < KapalPinisi.LUBANG_Z1:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(0, KapalPinisi.DEK_Y + 0.93, z)), Vector3(KapalPinisi.LUBANG_X * 2.0 + 0.32, 0.05, 0.08), Color("2f3b25"))
		z += 1.0
	Rakit.pasang(tutup_palka, st, BahanAlam.kayu(0.9))
	kapal.visual.add_child(tutup_palka)
	tutup_palka.visible = false
	tutup_tabrak = CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = Vector3(KapalPinisi.LUBANG_X * 2.0 + 0.3, 0.2, panjang_l + 0.4)
	tutup_tabrak.shape = b
	tutup_tabrak.position = Vector3(0, KapalPinisi.DEK_Y + 0.85, (KapalPinisi.LUBANG_Z0 + KapalPinisi.LUBANG_Z1) / 2.0)
	tutup_tabrak.disabled = true
	kapal.badan.add_child(tutup_tabrak)

func siapkan_panel() -> void:
	if panel != null:
		return
	panel = PanelKuis.new()
	panel.teks_lanjut = "Lanjut berlayar"
	add_child(panel)
	panel.hangatkan()
	panel.dijawab.connect(_saat_dijawab)
	panel.bantuan_selesai.connect(_saat_bantuan_selesai)

func mulai(k: KarakterJalan, kam: KameraJalan, ly: LayarJalan, pt: Petualangan, sr: AudioManager, segar := false) -> void:
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat("kapal")
	antrean.clear()
	siapkan_panel()
	if ui == null:
		_bangun_ui()
	tugas = {"navigasi": false, "layar": [false, false, false], "muatan": 0, "tanda": [false, false, false], "rahasia": false, "palka": false, "gulung": false, "kemudi": false}
	if petualangan != null and segar:
		petualangan.lupakan_adegan(TANDA_BADAI)
	elif petualangan != null:
		tugas["navigasi"] = petualangan.artefak.has("kapal_navigasi")
		if petualangan.artefak.has("kapal_layar"):
			tugas["layar"] = [true, true, true]
		if petualangan.artefak.has("kapal_muatan"):
			tugas["muatan"] = 3
		tugas["rahasia"] = petualangan.artefak.has("petunjuk_pulau")
	sandi.clear()
	var rng := RandomNumberGenerator.new()
	rng.randomize()
	for i in 3:
		sandi.append(rng.randi_range(1, 9))
	for i in tanda_node.size():
		(tanda_node[i].get_node("Label") as Label3D).text = "?"
		tanda_node[i].visible = not tugas["rahasia"]
	peti_rahasia.visible = true
	_pulihkan_badai()
	laju = 0.0
	geser = 0.0
	laju_geser = 0.0
	waktu = 0.0
	amp = 0.25
	lambung = LAMBUNG_PENUH
	badai_f = 0.0
	mendung_dikabari = false
	benar = 0
	xp_dapat = 0
	sedang = ""
	bawaan = -1
	tumpukan = int(tugas["muatan"])
	_atur_tumpukan()
	_siapkan_soal_muatan()
	for i in 3:
		for s: int in TALI_LAYAR[i]:
			kapal.atur_layar(s, 1.0 if tugas["layar"][i] else 0.0)
			kapal.layar_kain[s].scale.y = 1.0 if tugas["layar"][i] else 0.06
	tutup_palka.visible = tugas["palka"]
	tutup_tabrak.disabled = not tugas["palka"]
	if tugas["gulung"] and not tugas["kemudi"]:
		for i in [0, 1]:
			kapal.atur_layar(i, 0.45)
	kapal.goyang = 0.3
	kemudi.siapkan(self)
	kemudi.visible = true
	if suara != null:
		if suasana == null:
			suasana = SuaraLaut.pasang(self, suara)
		suasana.suara = suara
	kapal.tempatkan(_transform_rute(jarak, 0.0))
	kapal.visible = true
	ombak.visible = true
	pemain.batas = kapal.batasi
	pemain.ubah_tampil = func(t: Transform3D) -> Transform3D: return kapal.ikut_goyang(t) if kapal.di_atas_kapal(t.origin) else t
	pemain.lantai_y = -1000.0
	pemain.tempatkan(kapal.titik(Vector3(1.0, KapalPinisi.DEK_Y + 0.15, 9.5)), kapal.yaw() + PI)
	pemain.terkunci = false
	pemain.pengali_laju = LAJU_DEK
	if kamera != null:
		var luar := kapal.titik(Vector3(22, 12, 26))
		var awal_t := Transform3D(Basis(), luar).looking_at(kapal.titik(Vector3(0, 5, 0)), Vector3.UP)
		kamera.ikuti(pemain, awal_t, kapal.yaw(), 2.6)
		kapal.ramah_kamera(kamera)
		kamera.far = 2400.0
	layar.tanpa_lompat = false
	layar.atur_aksi("")
	if not layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.connect(_saat_aksi)
	_ambil_cuaca()
	ui.visible = true
	kartu.visible = false
	panel_arah.visible = false
	panel_sandi.visible = false
	bilah_lambung.get_parent().visible = false
	PetaBayangan.ikuti(kapal.visual)
	tahap = "jelajah"
	if _sudah("laut.badai") and not tugas["kemudi"]:
		_mulai_badai()
	set_physics_process(true)
	set_process(true)
	_segarkan_misi()

func _sudah(tanda: String) -> bool:
	return petualangan != null and petualangan.pernah(tanda)

func _ingat(tanda: String) -> void:
	if petualangan != null:
		petualangan.catat_adegan(tanda)

func _pulihkan_badai() -> void:
	jarak = 0.0
	if not (tugas["navigasi"] and _tugas_awak_beres() and _sudah("laut.badai")):
		return
	jarak = panjang * MULAI_BADAI
	tugas["palka"] = _sudah("laut.palka")
	tugas["gulung"] = _sudah("laut.gulung")
	if _sudah("laut.kemudi"):
		tugas["kemudi"] = true
		tugas["palka"] = false
		jarak += PANJANG_KEMUDI

func pesan_lanjut() -> String:
	if tugas["kemudi"]:
		return "Badai sudah kamu lewati. Kapal melanjutkan perjalanan ke Pulau Rahasia."
	if tahap == "badai":
		return "Badai belum reda! Selesaikan tugas yang tersisa, lalu pegang kemudi melewati karang."
	return "Tantangan kapal yang sudah selesai tetap tersimpan. Temui awak kapal yang punya tanda seru."

func berhenti() -> void:
	if tahap == "mati":
		return
	kemudi.lepas()
	kemudi.visible = false
	if suasana != null:
		suasana.berhenti()
	tahap = "mati"
	PetaBayangan.ikuti(null)
	set_physics_process(false)
	set_process(false)
	_pulihkan_cuaca()
	if hujan != null:
		hujan.emitting = false
	_hapus_karang()
	ombak.visible = false
	if ui != null:
		ui.visible = false
	if layar != null:
		layar.atur_aksi("")
		layar.tanpa_penunjuk()
		layar.peta.lepas()
		if layar.aksi_ditekan.is_connected(_saat_aksi):
			layar.aksi_ditekan.disconnect(_saat_aksi)
	if bawaan >= 0:
		_kembalikan_peti(bawaan)
	if pemain != null:
		pemain.batas = Callable()
		pemain.ubah_tampil = Callable()
		pemain.membawa = false
		pemain.pengali_laju = 1.0
		pemain.pengali_lompat = 1.0
		pemain.terkunci = false

func _physics_process(dt: float) -> void:
	if tahap == "mati" or get_tree().paused:
		return
	waktu += dt
	if kemudi.dipegang and tahap == "jelajah" and not siap_berlayar():
		kemudi.lepas()
	var sasaran := _laju_sasaran()
	var sigap := 4.0 if kemudi.dipegang else 0.8
	laju = move_toward(laju, sasaran, (sigap if sasaran > laju else sigap * 2.0) * dt)
	jarak = minf(jarak + laju * dt, panjang)
	kemudi.gerak(dt)
	var lama := kapal.kini
	var baru := _transform_rute(jarak, geser)
	baru.basis = Basis(Vector3.UP, -kemudi.haluan) * baru.basis
	kapal.miring = kemudi.haluan * 0.22
	var lp := lama.affine_inverse() * pemain.global_position
	var ikut := kapal.di_atas_kapal(pemain.global_position)
	kapal.gerak_ke(baru)
	if ikut:
		pemain.global_position = baru * lp
	var lk := kapal.lokal(pemain.global_position)
	if lk.y < KapalPinisi.PALKA_Y - 2.0 or not kapal.di_atas_kapal(pemain.global_position):
		pemain.tempatkan(kapal.titik(Vector3(1.2, KapalPinisi.DEK_Y + 0.2, 7.0)), kapal.yaw())
		layar.umumkan("Hati-hati!", "Kamu dikembalikan ke dek kapal.", 2.5)
	if tahap == "kemudi":
		_proses_kemudi(dt)
	elif tahap == "jelajah":
		kemudi.periksa()
	if tahap != "tiba" and jarak >= panjang - 0.01:
		_tiba()

func _laju_sasaran() -> float:
	match tahap:
		"kemudi":
			return kemudi.laju_badai()
		"badai":
			return LAJU_BADAI * 0.4
		"tiba":
			return 0.0
	if not siap_berlayar():
		return LAJU_SAUH
	if kemudi.dipegang:
		return kemudi.laju_bebas()
	if tugas["kemudi"]:
		return minf(LAJU_AKHIR, maxf(2.0, (panjang - jarak) * 0.2))
	return LAJU_LAYAR

func siap_berlayar() -> bool:
	return tugas["navigasi"] and _tugas_awak_beres()

func _sisa_tugas() -> String:
	var sisa: Array[String] = []
	if not tugas["navigasi"]:
		sisa.append("tentukan arah di ruang kapten")
	if _jumlah_layar() < 3:
		sisa.append("kembangkan %d layar" % (3 - _jumlah_layar()))
	if int(tugas["muatan"]) < 3:
		sisa.append("rapikan %d muatan di palka" % (3 - int(tugas["muatan"])))
	return ", ".join(sisa)

func _kabari_tugas(judul: String, isi: String) -> void:
	if not siap_berlayar():
		layar.umumkan(judul, "%s Sebelum berlayar: %s." % [isi, _sisa_tugas()], 6.0)
		return
	if suara != null:
		suara.bunyi("lonceng_kapal", -5.0)
	layar.umumkan("Angkat sauh!", "%s Layar terkembang dan semua tugas beres. Kapal Ekspedisi Nusantara mulai berlayar!" % isi, 6.0)

func _tugas_awak_beres() -> bool:
	return _jumlah_layar() == 3 and int(tugas["muatan"]) >= 3

func _jumlah_layar() -> int:
	var n := 0
	for b: bool in tugas["layar"]:
		if b:
			n += 1
	return n

func _process(dt: float) -> void:
	if tahap == "mati":
		return
	for kunci: String in awak:
		var a: Dictionary = awak[kunci]
		var node: Node3D = a["node"]
		var ke := kapal.visual.global_transform.affine_inverse() * pemain.posisi_tampil()
		_gerak_awak(kunci, a, ke, dt)
		var selantai := absf(ke.y - node.position.y) < 1.6
		var cukup_jauh := kamera == null or kamera.global_position.distance_to(node.global_position + Vector3.UP * 1.8) > 2.6
		(a["papan"] as Label3D).visible = selantai and cukup_jauh
		(a["tanda"] as Label3D).visible = selantai and cukup_jauh and _awak_punya_tugas(kunci)
		(a["tanda"] as Label3D).position.y = float(a["tinggi_tanda"]) + sin(waktu * 3.0) * (0.03 if kunci == "kapten" else 0.08)
	for i in tanda_node.size():
		tanda_node[i].rotation.y += dt * 1.5
	pemain.membawa = bawaan >= 0
	if bawaan >= 0:
		var p := pemain.posisi_tampil()
		peti_node[bawaan].global_transform = Transform3D(Basis(Vector3.UP, pemain.hadap), p + Vector3.UP * TINGGI_BAWA)
	_atur_badai(dt)
	if kemudi.dipegang:
		kemudi.atur_kamera(dt)
	if suasana != null:
		suasana.perbarui(dt, laju, badai_f, tahap)
	ombak.ikuti(kapal.titik(Vector3.ZERO), waktu, amp)
	ombak.visible = kamera == null or not kapal.di_palka(kapal.lokal(kamera.global_position))
	_segarkan_aksi()
	_segarkan_tujuan()
	var ada_pesan := layar.waktu_spanduk > 0.0
	kotak_misi.visible = not ada_pesan and not panel_arah.visible and not panel_sandi.visible
	if ada_pesan:
		kartu.visible = false

func _gerak_awak(kunci: String, a: Dictionary, murid: Vector3, dt: float) -> void:
	var node: Node3D = a["node"]
	var arah := Vector2(murid.x - node.position.x, murid.z - node.position.z)
	var siaga := tahap == "badai" or tahap == "kemudi"
	var rute: Array = AWAK[kunci]["rute"]
	var tuju: Vector3 = rute[0] if siaga else rute[a["tuju"]]
	var ke := Vector2(tuju.x - node.position.x, tuju.z - node.position.z)
	var didekati := arah.length() < JARAK_DIAM and absf(murid.y - node.position.y) < 1.6
	var laju_awak := 0.0
	if ke.length() < 0.08:
		a["henti"] = float(a["henti"]) - dt
		if float(a["henti"]) <= 0.0 and not siaga:
			a["henti"] = randf_range(1.6, 4.2)
			a["tuju"] = (int(a["tuju"]) + 1) % rute.size()
	elif siaga or not didekati:
		laju_awak = LAJU_AWAK_BADAI if siaga else LAJU_AWAK
	var hadap := node.rotation.y
	if laju_awak > 0.0:
		var maju := ke.normalized() * minf(laju_awak * dt, ke.length())
		node.position += Vector3(maju.x, 0, maju.y)
		hadap = atan2(ke.x, ke.y)
	elif arah.length() < 7.0:
		hadap = atan2(arah.x, arah.y)
	node.rotation.y = lerp_angle(node.rotation.y, hadap, 1.0 - exp(-6.0 * dt))
	a["pos"] = node.position
	(tabrak_awak[kunci] as CollisionShape3D).position = node.position + Vector3.UP * 0.95
	a["ayun"] = move_toward(float(a["ayun"]), clampf(laju_awak / LAJU_AWAK, 0.0, 1.5), 5.0 * dt)
	a["fase"] = float(a["fase"]) + laju_awak * LANGKAH_AWAK * dt
	(a["tubuh"] as Warga).berjalan(float(a["ayun"]), float(a["fase"]))

func _awak_punya_tugas(kunci: String) -> bool:
	match kunci:
		"kapten":
			return not tugas["navigasi"] or (tahap == "badai" and not tugas["kemudi"])
		"sari":
			return _jumlah_layar() < 3 or (tahap == "badai" and not tugas["gulung"])
		"bima":
			return int(tugas["muatan"]) < 3 or (tahap == "badai" and not tugas["palka"])
	return false

func _dekat(lokal_titik: Vector3, r := JARAK_SAPA) -> bool:
	var p := kapal.lokal(pemain.global_position)
	return Vector2(p.x - lokal_titik.x, p.z - lokal_titik.z).length() < r and absf(p.y - lokal_titik.y) < 1.6

func _pilihan_aksi() -> Array:
	if tahap == "kemudi" or tahap == "tiba" or sedang != "" or panel_arah.visible or panel_sandi.visible:
		return ["", ""]
	if kemudi.dipegang:
		return ["LEPAS KEMUDI", "lepas"]
	if bawaan >= 0:
		if _dekat(RAK, 1.9):
			return ["LETAKKAN", "letakkan"]
		return ["", ""]
	if _dekat(MejaPeta(), 2.2) and not tugas["navigasi"]:
		return ["BUKA PETA", "navigasi"]
	if tahap == "badai":
		if not tugas["palka"] and _dekat(LUBANG, 2.6):
			return ["TUTUP PALKA", "palka"]
		if not tugas["gulung"] and _dekat(awak["sari"]["pos"], 2.6):
			return ["GULUNG LAYAR", "gulung"]
		if not tugas["kemudi"] and tugas["palka"] and tugas["gulung"] and _dekat(KapalPinisi.KEMUDI, 2.4):
			return ["PEGANG KEMUDI", "kemudi"]
	if tahap != "badai":
		for i in TALI.size():
			if not tugas["layar"][i] and _dekat(TALI[i], 1.8):
				return ["TARIK TALI", "tali_%d" % i]
		if int(tugas["muatan"]) < 3:
			var pl := kapal.lokal(pemain.global_position)
			var pilih := -1
			var dekat := INF
			for i in PETI.size():
				if not peti_node[i].visible or not _dekat(PETI[i], 1.5):
					continue
				var jp := Vector2(pl.x - PETI[i].x, pl.z - PETI[i].z).length()
				if jp < dekat:
					dekat = jp
					pilih = i
			if pilih >= 0:
				return ["ANGKAT PETI %s" % char(65 + pilih), "angkat_%d" % pilih]
	if not tugas["rahasia"]:
		for i in TANDA.size():
			if not tugas["tanda"][i] and _dekat(TANDA[i], 1.6):
				return ["PERIKSA", "tanda_%d" % i]
		if _dekat(PETI_RAHASIA, 1.8):
			return ["BUKA PETI", "rahasia"]
	if kemudi.boleh() and _dekat(KapalPinisi.KEMUDI, 2.4):
		return ["PEGANG KEMUDI", "pegang"]
	for kunci: String in awak:
		if _dekat(awak[kunci]["pos"]):
			return ["BICARA", "bicara_" + kunci]
	return ["", ""]

static func MejaPeta() -> Vector3:
	return KapalPinisi.MEJA_PETA

func _segarkan_aksi() -> void:
	layar.atur_aksi(String(_pilihan_aksi()[0]))

func _saat_aksi() -> void:
	if tahap == "mati":
		return
	var pilih: Array = _pilihan_aksi()
	var kode := String(pilih[1])
	if kode == "":
		return
	if kode.begins_with("bicara_"):
		_bicara(kode.trim_prefix("bicara_"))
	elif kode == "navigasi":
		_tanya("navigasi", "Ruang Kapten · Jawab tepat untuk membuka peta")
	elif kode.begins_with("tali_"):
		_tanya(kode, "Misi Awak Kapal · Tarik tali layar %d dari 3" % (int(kode.trim_prefix("tali_")) + 1))
	elif kode.begins_with("angkat_"):
		_angkat(int(kode.trim_prefix("angkat_")))
	elif kode == "letakkan":
		_letakkan()
	elif kode.begins_with("tanda_"):
		_tanya(kode, "Ruang Rahasia · Jawab tepat untuk membaca angka")
	elif kode == "rahasia":
		_buka_sandi()
	elif kode == "palka":
		_tanya("palka", "Badai! · Keputusan 1: tutup palka")
	elif kode == "gulung":
		_tanya("gulung", "Badai! · Keputusan 2: gulung layar atas")
	elif kode == "kemudi":
		_mulai_kemudi()
	elif kode == "pegang":
		kemudi.pegang()
		layar.umumkan("Kamu nakhodanya!", "%s Lewati gerbang: pelampung merah di kiri, hijau di kanan." % PengawasInput.cara_perahu().replace("GAS", "LAJU"), 5.5)
	elif kode == "lepas":
		kemudi.lepas()

func _bicara(kunci: String) -> void:
	if not disapa.has(kunci):
		disapa.append(kunci)
		pemain.lakukan("salam", (awak[kunci]["node"] as Node3D).global_position)
	var nama: String = awak[kunci]["nama"]
	var isi := ""
	match kunci:
		"kapten":
			if not tugas["navigasi"]:
				isi = "Selamat datang di Kapal Ekspedisi Nusantara! Sebelum angkat sauh, kita perlu arah. Buka peta di meja ini dan tentukan arah Pulau Rahasia."
			elif tahap == "badai":
				isi = "Badai datang! Tutup palka bersama Bima, gulung layar bersama Sari, lalu pegang kemudi di samping kabin."
			elif not _tugas_awak_beres():
				isi = "Arah sudah kita tahu, tetapi kapal belum bisa berjalan. Kembangkan layar bersama Sari dan rapikan muatan bersama Bima dulu."
			else:
				isi = "Kerja bagus, awak muda! Terus awasi cakrawala. Pulau Rahasia sudah dekat."
		"sari":
			if tahap == "badai" and not tugas["gulung"]:
				isi = "Angin terlalu kencang! Bantu aku menggulung layar atas. Tekan GULUNG LAYAR di dekatku."
			elif _jumlah_layar() < 3:
				isi = "Layar kita masih tergulung. Cari 3 tiang tali bercahaya di dek, lalu tarik talinya. Jawab soalnya dengan benar supaya tali terpasang kuat."
			else:
				isi = "Semua layar terkembang. Dengar, angin bersiul di tali-tali kapal!"
		"bima":
			if tahap == "badai" and not tugas["palka"]:
				isi = "Ombak mulai masuk dek! Tutup palka supaya muatan tidak basah. Tekan TUTUP PALKA di lubang tangga."
			elif int(tugas["muatan"]) < 3:
				isi = "Muatan di palka berantakan. Baca soal di papan tugas, angkat peti yang jawabannya benar, lalu letakkan di RAK MUATAN."
			else:
				isi = "Muatan rapi dan aman. Terima kasih! Katanya ada peti bersandi di kabin kapten..."
	layar.umumkan(nama, isi, 6.5)
	if suara != null:
		suara.bunyi("suara_hehe", -9.0, 1.0, "Suara")

func _ambil_soal() -> Dictionary:
	return BankSoal.ambil(antrean, bank)

func tanya_kapal(kode: String, judul: String) -> void:
	_tanya(kode, judul)

func _tanya(kode: String, judul: String) -> void:
	var s := _ambil_soal()
	if s.is_empty():
		_saat_dijawab_kode(kode)
		return
	sedang = kode
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "fokus"
	panel.tampil(s, judul)

func _saat_dijawab(_hasil: bool) -> void:
	var kode := sedang
	sedang = ""
	pemain.terkunci = kemudi.dipegang
	pemain.ekspresi = "santai"
	if kode == "":
		return
	if panel.salah_kali == 0:
		benar += 1
	if petualangan != null:
		xp_dapat += petualangan.catat_panel(panel)
		layar.xp(petualangan.xp)
	_saat_dijawab_kode(kode)

func _beri_xp(n: int, sumber: String) -> int:
	if petualangan == null:
		return n
	var dapat := petualangan.tambah_xp(n, "kapal." + sumber)
	xp_dapat += dapat
	layar.xp(petualangan.xp)
	return dapat

func _saat_dijawab_kode(kode: String) -> void:
	pemain.reaksi("gembira", 1.6)
	if suara != null:
		suara.bunyi("suara_yey", -7.0, 1.0, "Suara")
	if kode == "navigasi":
		_buka_arah()
	elif kode.begins_with("tali_"):
		var i := int(kode.trim_prefix("tali_"))
		tugas["layar"][i] = true
		for s: int in TALI_LAYAR[i]:
			kapal.atur_layar(s, 1.0)
		if suara != null:
			suara.bunyi("desir", -6.0)
		if _jumlah_layar() == 3:
			_simpan_artefak("kapal_layar")
			_beri_xp(Petualangan.XP_BONUS, "layar")
			_kabari_tugas("Layar terkembang!", "Semua layar naik.")
		else:
			layar.umumkan("Tali terpasang", "Layar naik. Masih ada %d tali lagi." % (3 - _jumlah_layar()), 3.0)
	elif kode.begins_with("tanda_"):
		var i := int(kode.trim_prefix("tanda_"))
		tugas["tanda"][i] = true
		(tanda_node[i].get_node("Label") as Label3D).text = "%d" % sandi[i]
		var urut := ["pertama", "kedua", "ketiga"]
		layar.umumkan("Angka %s: %d" % [urut[i], sandi[i]], "Ingat angka ini. Peti bersandi ada di kabin kapten.", 4.5)
	elif kode == "apung":
		kemudi.angin = KemudiKapal.LAMA_ANGIN * 2.0
		if suara != null:
			suara.bunyi("kepak_layar", -5.0)
		layar.umumkan("Angin buritan kuat!", "Jawabanmu tepat. Layar mengembang penuh selama %d detik." % int(KemudiKapal.LAMA_ANGIN * 2.0), 3.0)
	elif kode == "gelombang":
		lambung = minf(lambung + TAMBAL, LAMBUNG_PENUH)
		bilah_lambung.value = lambung
		kemudi.tenangkan(7.0)
		layar.umumkan("Gelombang terpecah!", "Haluan kapal membelah ombak. Lambung ditambal +%d dan angin mereda sejenak." % int(TAMBAL), 3.0)
	elif kode == "palka":
		tugas["palka"] = true
		_ingat("laut.palka")
		tutup_palka.visible = true
		tutup_tabrak.disabled = false
		if kapal.lokal(pemain.global_position).y < KapalPinisi.DEK_Y - 0.3:
			pemain.tempatkan(kapal.titik(Vector3(0, KapalPinisi.DEK_Y + 0.15, 2.6)), pemain.hadap)
		layar.umumkan("Palka tertutup", "Muatan aman dari air. Sekarang gulung layar bersama Sari.", 3.5)
		_cek_badai()
	elif kode == "gulung":
		tugas["gulung"] = true
		_ingat("laut.gulung")
		for s in [0, 1]:
			kapal.atur_layar(s, 0.45)
		layar.umumkan("Layar digulung", "Kapal lebih stabil. Sekarang cepat ke kemudi di samping kabin!", 3.5)
		_cek_badai()
	_segarkan_misi()

func _cek_badai() -> void:
	if tugas["palka"] and tugas["gulung"]:
		layar.umumkan("Kapten Daeng", "Pegang kemudi! Ada karang di depan. Arahkan kapal ke celah di antara dua pelampung.", 5.0)

func _simpan_artefak(nama: String) -> void:
	if petualangan != null and not petualangan.artefak.has(nama):
		petualangan.artefak.append(nama)
		petualangan.simpan()

func _bangun_ui() -> void:
	ui = CanvasLayer.new()
	ui.layer = 12
	add_child(ui)
	var s := Tema.skala(get_viewport())
	kartu = PanelContainer.new()
	kartu.add_theme_stylebox_override("panel", Tema.kertas(22.0 * s, 16.0 * s, true))
	kartu.anchor_left = 0.5
	kartu.anchor_right = 0.5
	kartu.offset_left = -330.0 * s
	kartu.offset_right = 330.0 * s
	kartu.offset_top = 66.0 * s
	ui.add_child(kartu)
	var isi_kartu := VBoxContainer.new()
	isi_kartu.add_theme_constant_override("separation", int(5 * s))
	kartu.add_child(isi_kartu)
	label_kartu = Tema.judul("", int(18 * s), Tema.TINTA)
	label_kartu.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label_kartu.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	isi_kartu.add_child(label_kartu)
	var kisi := GridContainer.new()
	kisi.columns = 2
	kisi.add_theme_constant_override("h_separation", int(8 * s))
	kisi.add_theme_constant_override("v_separation", int(5 * s))
	isi_kartu.add_child(kisi)
	for i in 4:
		var l := Label.new()
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.add_theme_font_size_override("font_size", int(17 * s))
		l.add_theme_stylebox_override("normal", Tema.gaya(Color("fff6de"), 8, Color("9a6b3a"), 1, 0, 12, 3))
		l.add_theme_color_override("font_color", Tema.TINTA)
		kisi.add_child(l)
		label_pilihan.append(l)
	label_petunjuk = Tema.judul("", int(16 * s), Tema.TINTA_JUDUL)
	label_petunjuk.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	isi_kartu.add_child(label_petunjuk)
	kotak_misi = PanelContainer.new()
	kotak_misi.add_theme_stylebox_override("panel", Tema.kertas(20.0, 16.0, true))
	kotak_misi.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	kotak_misi.anchor_left = 1.0
	kotak_misi.anchor_right = 1.0
	kotak_misi.offset_left = -300.0 * s - Tema.aman().z
	kotak_misi.offset_right = -14.0 * s - Tema.aman().z
	kotak_misi.offset_top = 120.0 * s
	ui.add_child(kotak_misi)
	label_misi = Label.new()
	label_misi.add_theme_color_override("font_color", Tema.TINTA)
	label_misi.add_theme_font_override("font", Huruf.biasa())
	label_misi.add_theme_font_size_override("font_size", maxi(int(19 * s), 17))
	kotak_misi.add_child(label_misi)
	var wadah_bilah := VBoxContainer.new()
	wadah_bilah.anchor_left = 0.5
	wadah_bilah.anchor_right = 0.5
	wadah_bilah.offset_left = -200.0 * s
	wadah_bilah.offset_right = 200.0 * s
	wadah_bilah.anchor_top = 1.0
	wadah_bilah.anchor_bottom = 1.0
	wadah_bilah.offset_top = -84.0 * s
	wadah_bilah.offset_bottom = -20.0 * s
	ui.add_child(wadah_bilah)
	var lb := Label.new()
	lb.text = "Lambung kapal"
	lb.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lb.add_theme_font_size_override("font_size", int(18 * s))
	wadah_bilah.add_child(lb)
	bilah_lambung = ProgressBar.new()
	bilah_lambung.max_value = LAMBUNG_PENUH
	bilah_lambung.show_percentage = false
	bilah_lambung.custom_minimum_size = Vector2(400.0 * s, 18.0 * s)
	bilah_lambung.add_theme_stylebox_override("background", Tema.gaya(Color(0.04, 0.07, 0.16, 0.75), 10, Color(1, 1, 1, 0.35), 1, 4, 0, 0))
	wadah_bilah.add_child(bilah_lambung)
	panel_arah = _bangun_panel_arah(s)
	ui.add_child(panel_arah)
	PengawasInput.daftar(panel_arah, _arah_awal)
	panel_sandi = _bangun_panel_sandi(s)
	ui.add_child(panel_sandi)
	PengawasInput.daftar(panel_sandi, func() -> Control: return panel_sandi.find_children("*", "Button", true, false)[0], _tutup_sandi)

func _arah_awal() -> Control:
	for i: int in [0, 1, 7, 2, 6, 3, 5, 4]:
		var b := panel_arah.find_child("Arah%d" % i, true, false) as Button
		if not b.disabled:
			return b
	return null

func _bangun_panel_arah(s: float) -> Control:
	var akar := ColorRect.new()
	akar.color = Color(0, 0, 0, 0.55)
	akar.set_anchors_preset(Control.PRESET_FULL_RECT)
	akar.mouse_filter = Control.MOUSE_FILTER_STOP
	var kotak := PanelContainer.new()
	kotak.name = "Kotak"
	kotak.add_theme_stylebox_override("panel", Tema.kertas())
	kotak.custom_minimum_size = Vector2(640.0 * s, 0)
	var tengahkan := CenterContainer.new()
	tengahkan.set_anchors_preset(Control.PRESET_FULL_RECT)
	akar.add_child(tengahkan)
	tengahkan.add_child(kotak)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", int(8 * s))
	kotak.add_child(v)
	var judul := Label.new()
	judul.name = "Judul"
	judul.text = "Peta Kapten: ke arah mana Pulau Rahasia dari kapal kita?"
	judul.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	judul.add_theme_color_override("font_color", Color("3b2412"))
	judul.add_theme_font_size_override("font_size", int(22 * s))
	v.add_child(judul)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", int(14 * s))
	v.add_child(h)
	var peta := Control.new()
	peta.name = "Peta"
	peta.custom_minimum_size = Vector2(250.0 * s, 250.0 * s)
	peta.draw.connect(_gambar_peta.bind(peta))
	h.add_child(peta)
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", int(6 * s))
	grid.add_theme_constant_override("v_separation", int(6 * s))
	h.add_child(grid)
	var urut := [7, 0, 1, 6, -1, 2, 5, 4, 3]
	for i: int in urut:
		if i < 0:
			var tengah := Label.new()
			tengah.text = "⚓"
			tengah.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			tengah.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			tengah.add_theme_color_override("font_color", Color("3b2412"))
			tengah.custom_minimum_size = Vector2(106.0 * s, 74.0 * s)
			grid.add_child(tengah)
			continue
		var b := Button.new()
		b.name = "Arah%d" % i
		for g: Array in [["normal", "7a4e2a"], ["hover", "8a5a33"], ["pressed", "5b3a22"], ["disabled", "a08770"]]:
			var gb := Tema.gaya(Color(g[1]), 18, Color("5b3a22"), 0, 4, 8, 6)
			gb.border_width_bottom = 0 if g[0] == "pressed" else 4
			b.add_theme_stylebox_override(g[0], gb)
		Tema.hidupkan(b)
		b.text = ARAH[i]
		b.custom_minimum_size = Vector2(106.0 * s, 74.0 * s)
		b.add_theme_font_size_override("font_size", int(16 * s))
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.pressed.connect(_pilih_arah.bind(i))
		grid.add_child(b)
	var balikan := Label.new()
	balikan.name = "Balikan"
	balikan.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	balikan.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	balikan.add_theme_color_override("font_color", Tema.TINTA_JUDUL)
	balikan.add_theme_font_size_override("font_size", int(18 * s))
	v.add_child(balikan)
	return akar

func arah_pulau() -> int:
	var d := pulau.pusat - kapal.titik(Vector3.ZERO)
	var sudut := atan2(d.x, -d.z)
	return int(posmod(roundi(sudut / (TAU / 8.0)), 8))

func _gambar_peta(peta: Control) -> void:
	var u := peta.size
	var c := u / 2.0
	var r := minf(u.x, u.y) / 2.0 - 4.0
	peta.draw_style_box(Tema.gaya(Color("efdfb4"), 22, Color("cda873"), 1, 3, 0, 0), Rect2(Vector2.ZERO, u))
	peta.draw_circle(c, r, Color("8cc6d9"), true, -1.0, true)
	peta.draw_arc(c, r, 0, TAU, 64, Color("7a4e2a"), 2.5, true)
	var f := peta.get_theme_default_font()
	for i in 8:
		var a := float(i) * TAU / 8.0
		var arah := Vector2(sin(a), -cos(a))
		peta.draw_line(c + arah * (r - 10.0), c + arah * r, Color("3b2412"), 2.0, true)
		var teks: String = SINGKAT[i]
		var fs := 18 if i % 2 == 0 else 13
		var pos := c + arah * (r - 24.0) - Vector2(fs * 0.35 * teks.length(), -fs * 0.35)
		peta.draw_string(f, pos, teks, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color("b91c1c") if i == 0 else Color("3b2412"))
	var d := pulau.pusat - kapal.titik(Vector3.ZERO)
	var arah_p := Vector2(d.x, d.z).normalized()
	var tp := c + arah_p * r * 0.62
	peta.draw_circle(tp, 17.0, Color("ead9a0"), true, -1.0, true)
	peta.draw_circle(tp, 13.5, Color("4d7c3a"), true, -1.0, true)
	peta.draw_circle(tp + Vector2(4, -3), 6.0, Color("6b9e4d"), true, -1.0, true)
	peta.draw_string(f, tp + Vector2(-17, -20), "Pulau", HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("1f3b14"))
	var kd := kapal.maju()
	var arah_k := Vector2(kd.x, kd.z).normalized()
	var kiri := Vector2(-arah_k.y, arah_k.x)
	peta.draw_colored_polygon(PackedVector2Array([c + arah_k * 12.0, c - arah_k * 8.0 + kiri * 6.0, c - arah_k * 8.0 - kiri * 6.0]), Color("7a1d1d"))

func _buka_arah() -> void:
	panel_arah.visible = true
	Tema.muncul.call_deferred(panel_arah.find_child("Kotak", true, false) as Control)
	(panel_arah.find_child("Balikan", true, false) as Label).text = "Utara (U) ada di atas peta. Lihat letak pulau dari kapal (segitiga merah di tengah)."
	for i in 8:
		var b := panel_arah.find_child("Arah%d" % i, true, false) as Button
		b.disabled = false
		b.modulate = Color.WHITE
		b.focus_mode = Control.FOCUS_ALL
	(panel_arah.find_child("Peta", true, false) as Control).queue_redraw()
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO

var disapa: Array[String] = []

func _pilih_arah(i: int) -> void:
	var benar_i := arah_pulau()
	var b := panel_arah.find_child("Arah%d" % i, true, false) as Button
	var balikan := panel_arah.find_child("Balikan", true, false) as Label
	if i != benar_i:
		b.disabled = true
		b.modulate = Color(1, 0.6, 0.6)
		b.focus_mode = Control.FOCUS_NONE
		if PengawasInput.pakai_tombol() and is_instance_valid(PengawasInput.aktif):
			PengawasInput.aktif.fokuskan()
		if suara != null:
			suara.bunyi("salah", -6.0)
		balikan.text = "Belum tepat. Ingat: Timur di kanan peta, Barat di kiri, Selatan di bawah. Arah di antaranya digabung, misalnya Tenggara = antara Timur dan Selatan."
		return
	panel_arah.visible = false
	pemain.terkunci = false
	tugas["navigasi"] = true
	_simpan_artefak("kapal_navigasi")
	_beri_xp(Petualangan.XP_BONUS, "arah")
	if suara != null:
		suara.bunyi("benar", -5.0)
	_kabari_tugas("Arah ditemukan!", "Tepat, Pulau Rahasia ada di arah %s." % ARAH[benar_i])
	_segarkan_misi()

func _siapkan_soal_muatan() -> void:
	for i in peti_node.size():
		peti_node[i].visible = int(tugas["muatan"]) < 3
		if peti_node[i].get_parent() != kapal.visual:
			peti_node[i].reparent(kapal.visual)
		peti_node[i].transform = Transform3D(Basis(), PETI[i])
	if int(tugas["muatan"]) >= 3:
		soal_muatan = {}
		_segarkan_padat()
		return
	salah_muatan = 0
	soal_muatan = TugasGuru.terbuka() if TugasGuru.aktif() else _ambil_soal()
	if soal_muatan.is_empty():
		soal_muatan = {"tanya": "Peti mana yang berisi bekal makanan?", "pilihan": ["Bekal makanan", "Tali", "Jangkar", "Ember"], "benar": 0, "penjelasan": "Bekal makanan disimpan di peti kering."}
	var pilihan: Array = soal_muatan["pilihan"]
	for i in peti_node.size():
		var l := peti_node[i].get_node("Label") as Label3D
		peti_node[i].visible = i < pilihan.size()
		if i < pilihan.size():
			l.text = char(65 + i)
			l.modulate = Color.WHITE
	_segarkan_padat()

func _angkat(i: int) -> void:
	bawaan = i
	_segarkan_padat()
	if suara != null:
		suara.bunyi("lompat", -10.0, 0.8)
	pemain.pengali_laju = LAJU_BAWA
	pemain.pengali_lompat = LOMPAT_BAWA
	(peti_node[i].get_node("Label") as Label3D).visible = false

func _letakkan() -> void:
	var i := bawaan
	bawaan = -1
	pemain.pengali_laju = LAJU_DEK
	pemain.pengali_lompat = 1.0
	(peti_node[i].get_node("Label") as Label3D).visible = true
	if i == int(soal_muatan.get("benar", -1)):
		tugas["muatan"] = int(tugas["muatan"]) + 1
		tumpukan = int(tugas["muatan"])
		if salah_muatan == 0:
			benar += 1
		if petualangan != null:
			xp_dapat += petualangan.catat_soal(soal_muatan, salah_muatan)
			layar.xp(petualangan.xp)
		_atur_tumpukan()
		_menjauh_dari_rak()
		if suara != null:
			suara.bunyi("benar", -5.0)
		if int(tugas["muatan"]) >= 3:
			_simpan_artefak("kapal_muatan")
			_beri_xp(Petualangan.XP_BONUS, "muatan")
			_kabari_tugas("Muatan rapi!", "%s Semua peti tersusun di rak." % str(soal_muatan.get("penjelasan", "")))
		else:
			layar.umumkan(Istilah.JAWABAN_TEPAT, "%s Peti berikutnya: baca soal baru di papan tugas." % str(soal_muatan.get("penjelasan", "")), 5.0)
		_siapkan_soal_muatan()
	else:
		_kembalikan_peti(i)
		(peti_node[i].get_node("Label") as Label3D).modulate = Color(1, 0.5, 0.5)
		if suara != null:
			suara.bunyi("salah", -6.0)
		salah_muatan += 1
		pemain.terkunci = true
		pemain.velocity = Vector3.ZERO
		panel.tampil_bantuan(soal_muatan, "Muatan kapal", salah_muatan)
	_segarkan_misi()

func _isi_kartu() -> void:
	label_kartu.text = str(soal_muatan["tanya"])
	var pilihan: Array = soal_muatan["pilihan"]
	for i in label_pilihan.size():
		label_pilihan[i].visible = i < pilihan.size()
		if i >= pilihan.size():
			continue
		label_pilihan[i].text = "%s. %s" % [char(65 + i), pilihan[i]]
	label_petunjuk.text = JalurEkspedisi.kata("Letakkan peti %s di RAK MUATAN", "Letakkan peti %s di RAK MUATAN", "Peti %s terangkat") % char(65 + bawaan) if bawaan >= 0 else "Angkat peti jawaban yang benar"

func _saat_bantuan_selesai() -> void:
	pemain.terkunci = false
	for p in peti_node:
		(p.get_node("Label") as Label3D).modulate = Color.WHITE
	layar.umumkan("Tantangan utama terbuka kembali", "Pemahamanmu sudah lebih kuat. Pilih peti jawaban yang benar.", 4.5)
	_segarkan_misi()

func _kembalikan_peti(i: int) -> void:
	peti_node[i].transform = Transform3D(Basis(), PETI[i])
	(peti_node[i].get_node("Label") as Label3D).visible = true
	bawaan = -1
	_segarkan_padat()
	pemain.pengali_laju = LAJU_DEK
	pemain.pengali_lompat = 1.0

func _segarkan_padat() -> void:
	for i in tabrak_peti.size():
		tabrak_peti[i].disabled = i == bawaan or not peti_node[i].visible
	tabrak_rak.disabled = tumpukan <= 0

func _menjauh_dari_rak() -> void:
	var l := kapal.lokal(pemain.global_position)
	if absf(l.x - RAK.x) < 1.25 and absf(l.z - RAK.z) < 0.85 and l.y < KapalPinisi.DEK_Y - 1.0:
		pemain.global_position = kapal.titik(Vector3(l.x, KapalPinisi.PALKA_Y + 0.02, RAK.z + 0.9))

func _atur_tumpukan() -> void:
	for c in rak_node.get_children():
		if c.name.begins_with("Tumpuk"):
			c.queue_free()
	for n in tumpukan:
		var mi := MeshInstance3D.new()
		mi.name = "Tumpuk%d" % n
		mi.mesh = _mesh_peti(Color("a8743e"))
		mi.position = Vector3((float(n % 2) - 0.5) * 0.85 if n < 2 else 0.0, 0.14 + (0.8 if n >= 2 else 0.0), 0)
		rak_node.add_child(mi)

func _bangun_panel_sandi(s: float) -> Control:
	var akar := ColorRect.new()
	akar.color = Color(0, 0, 0, 0.55)
	akar.set_anchors_preset(Control.PRESET_FULL_RECT)
	var kotak := PanelContainer.new()
	kotak.name = "Kotak"
	kotak.add_theme_stylebox_override("panel", Tema.kertas())
	kotak.custom_minimum_size = Vector2(460.0 * s, 0)
	var tengahkan := CenterContainer.new()
	tengahkan.set_anchors_preset(Control.PRESET_FULL_RECT)
	akar.add_child(tengahkan)
	tengahkan.add_child(kotak)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", int(10 * s))
	kotak.add_child(v)
	var judul := Label.new()
	judul.text = "Peti bersandi: masukkan 3 angka dari kerang bercahaya (urut: haluan, palka, kemudi)"
	judul.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	judul.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	judul.add_theme_font_size_override("font_size", int(19 * s))
	judul.add_theme_color_override("font_color", Tema.TINTA)
	v.add_child(judul)
	var h := HBoxContainer.new()
	h.alignment = BoxContainer.ALIGNMENT_CENTER
	h.add_theme_constant_override("separation", int(18 * s))
	v.add_child(h)
	label_sandi.clear()
	for i in 3:
		var kol := VBoxContainer.new()
		var naik := Button.new()
		naik.text = "▲"
		naik.add_theme_font_override("font", Huruf.tebal_lengkap())
		naik.add_theme_font_size_override("font_size", int(22 * s))
		Tema.hidupkan(naik)
		naik.custom_minimum_size = Vector2(80.0 * s, 56.0 * s)
		naik.pressed.connect(_ubah_sandi.bind(i, 1))
		kol.add_child(naik)
		var l := Label.new()
		l.text = "0"
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		l.add_theme_font_size_override("font_size", int(44 * s))
		l.add_theme_color_override("font_color", Tema.TINTA)
		kol.add_child(l)
		label_sandi.append(l)
		var turun := Button.new()
		turun.text = "▼"
		turun.add_theme_font_override("font", Huruf.tebal_lengkap())
		turun.add_theme_font_size_override("font_size", int(22 * s))
		Tema.hidupkan(turun)
		turun.custom_minimum_size = Vector2(80.0 * s, 56.0 * s)
		turun.pressed.connect(_ubah_sandi.bind(i, -1))
		kol.add_child(turun)
		h.add_child(kol)
	var bawah := HBoxContainer.new()
	bawah.alignment = BoxContainer.ALIGNMENT_CENTER
	bawah.add_theme_constant_override("separation", int(14 * s))
	v.add_child(bawah)
	var buka := Button.new()
	buka.text = "Buka"
	buka.theme_type_variation = "TombolUtama"
	buka.add_theme_font_size_override("font_size", int(20 * s))
	Tema.hidupkan(buka)
	buka.custom_minimum_size = Vector2(150.0 * s, 56.0 * s)
	buka.pressed.connect(_coba_sandi)
	bawah.add_child(buka)
	var tutup := Button.new()
	tutup.text = "Nanti saja"
	tutup.theme_type_variation = "TombolMerah"
	tutup.add_theme_font_size_override("font_size", int(20 * s))
	Tema.hidupkan(tutup)
	tutup.custom_minimum_size = Vector2(150.0 * s, 56.0 * s)
	tutup.pressed.connect(_tutup_sandi)
	bawah.add_child(tutup)
	var bal := Label.new()
	bal.name = "Balikan"
	bal.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	bal.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	bal.add_theme_font_size_override("font_size", int(17 * s))
	bal.add_theme_color_override("font_color", Tema.TINTA_JUDUL)
	v.add_child(bal)
	return akar

func _tutup_sandi() -> void:
	panel_sandi.visible = false
	pemain.terkunci = false

func _buka_sandi() -> void:
	panel_sandi.visible = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	var n := 0
	for b: bool in tugas["tanda"]:
		if b:
			n += 1
	(panel_sandi.find_child("Balikan", true, false) as Label).text = "" if n == 3 else "Kamu baru menemukan %d dari 3 angka. Cari kerang bercahaya lainnya di kapal." % n

func _ubah_sandi(i: int, d: int) -> void:
	isi_sandi[i] = posmod(isi_sandi[i] + d, 10)
	label_sandi[i].text = "%d" % isi_sandi[i]

func _coba_sandi() -> void:
	var cocok := true
	for i in 3:
		if isi_sandi[i] != sandi[i]:
			cocok = false
	if not cocok:
		(panel_sandi.find_child("Balikan", true, false) as Label).text = "Sandi belum cocok. Periksa lagi angka di kerang haluan, palka, dan dekat kemudi."
		if suara != null:
			suara.bunyi("salah", -6.0)
		return
	panel_sandi.visible = false
	pemain.terkunci = false
	tugas["rahasia"] = true
	peti_rahasia.visible = false
	for t in tanda_node:
		t.visible = false
	var dapat := _beri_xp(Petualangan.XP_BENDA, "rahasia")
	_simpan_artefak("petunjuk_pulau")
	if suara != null:
		suara.bunyi("selesai", -4.0)
	layar.umumkan("Petunjuk Pulau ditemukan!", "Di dalam peti ada gulungan tua: \"Gua Terlarang terbuka bagi yang membawa tiga keping pengetahuan.\" %s" % Istilah.pengalaman(dapat), 7.0)
	_segarkan_misi()

func _buat_hujan() -> void:
	hujan = CPUParticles3D.new()
	hujan.amount = 420
	hujan.lifetime = 0.9
	hujan.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	hujan.emission_box_extents = Vector3(14, 1, 14)
	hujan.direction = Vector3(0.15, -1, 0)
	hujan.spread = 4.0
	hujan.gravity = Vector3(0, -30, 0)
	hujan.initial_velocity_min = 18.0
	hujan.initial_velocity_max = 24.0
	var qm := QuadMesh.new()
	qm.size = Vector2(0.025, 0.7)
	bahan_hujan = KapalPinisi.bahan_hujan()
	qm.material = bahan_hujan
	hujan.mesh = qm
	hujan.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	hujan.local_coords = false
	hujan.emitting = false
	add_child(hujan)

func _mulai_badai() -> void:
	tahap = "badai"
	kemudi.lepas()
	badai_f = 0.0
	hujan.emitting = true
	_ingat("laut.badai")
	if suara != null:
		suara.bunyi("terompet_badai", -4.0)
		suara.bunyi("guntur", -4.0)
	layar.umumkan("Badai datang!", JalurEkspedisi.kata("Palka terbuka: air masuk ke muatan. Layar terkembang: kapal sulit dikendalikan. Kemudi lepas: kapal hanyut ke karang. Bereskan tiga hal itu berurutan!", "Air masuk lewat palka, layar menarik kapal, dan kemudi lepas. Bereskan ketiganya!", "Periksa kapal dari bawah sampai atas. Apa yang harus dibereskan dulu?"), 9.0 if JalurEkspedisi.kini == JalurEkspedisi.PEMANDU else 6.0)
	_segarkan_misi()

func _ambil_cuaca() -> void:
	var w := get_viewport().world_3d
	env = w.environment if w != null else null
	if env == null:
		for n in get_tree().root.find_children("*", "WorldEnvironment", true, false):
			env = (n as WorldEnvironment).environment
			break
	if env != null and env_asli.is_empty():
		env_asli = {"fog": env.fog_density, "warna": env.fog_light_color, "ambien": env.ambient_light_energy, "langit": env.background_energy_multiplier}
	matahari.clear()
	energi_asli.clear()
	for n in get_tree().get_nodes_in_group(TouchControls.GRUP_MATAHARI):
		if n is DirectionalLight3D:
			matahari.append(n)
			energi_asli.append(KualitasAdaptif.energi_dasar(n))

func _pulihkan_cuaca() -> void:
	if env != null and not env_asli.is_empty():
		env.fog_density = env_asli["fog"]
		env.fog_light_color = env_asli["warna"]
		env.ambient_light_energy = env_asli["ambien"]
		env.background_energy_multiplier = env_asli["langit"]
	for i in matahari.size():
		if is_instance_valid(matahari[i]):
			matahari[i].light_energy = energi_asli[i] * KualitasAdaptif.kali_matahari(matahari[i])

func _atur_badai(dt: float) -> void:
	var f := kemajuan()
	if (tahap == "jelajah") and f >= MULAI_BADAI and _tugas_awak_beres() and not tugas["kemudi"]:
		_mulai_badai()
	var aktif := tahap == "badai" or tahap == "kemudi"
	var mendung := MENDUNG * clampf(1.0 - (panjang * MULAI_BADAI - jarak) / JARAK_MENDUNG, 0.0, 1.0) if tahap == "jelajah" and not tugas["kemudi"] and siap_berlayar() else 0.0
	if mendung > 0.0 and not mendung_dikabari and JalurEkspedisi.kini == JalurEkspedisi.PEMANDU:
		mendung_dikabari = true
		layar.umumkan("Langit mulai gelap", "Badai sudah dekat. Nanti tutup palka dulu, gulung layar bersama Sari, lalu pegang kemudi.", 6.0)
	badai_f = move_toward(badai_f, 1.0 if aktif else mendung, dt / 3.0)
	amp = lerpf(0.35 if _jumlah_layar() > 0 else 0.25, 1.5, badai_f)
	kapal.goyang = 0.3 + badai_f * 2.6
	if hujan != null:
		hujan.global_position = pemain.posisi_tampil() + Vector3.UP * 10.0
		if hujan.emitting or badai_f > 0.0:
			bahan_hujan.set_shader_parameter("ke_kapal", kapal.visual.global_transform.affine_inverse())
		if not aktif and hujan.emitting and badai_f < 0.3:
			hujan.emitting = false
	kilat = maxf(kilat - dt * 3.0, 0.0)
	if aktif:
		tunggu_kilat -= dt
		if tunggu_kilat <= 0.0:
			tunggu_kilat = randf_range(3.5, 7.0)
			kilat = 1.0
			_guncang(0.42)
			if suasana != null:
				suasana.petir(randf_range(0.25, 1.1))
		tunggu_gelombang -= dt
		if tunggu_gelombang <= 0.0:
			tunggu_gelombang = randf_range(2.4, 4.6)
			_guncang(0.3 * badai_f)
			if suara != null:
				suara.bunyi("ombak_hantam", lerpf(-12.0, -6.0, badai_f), randf_range(0.85, 1.05))
	teduh = move_toward(teduh, kapal.keteduhan(kamera.global_position) if kamera != null else 0.0, dt * 2.5)
	var kilat_tampak := kilat * (1.0 - teduh * REDAM_KILAT)
	if env != null and not env_asli.is_empty():
		env.fog_density = lerpf(env_asli["fog"], 0.0035, badai_f)
		env.fog_light_color = (env_asli["warna"] as Color).lerp(Color(0.32, 0.36, 0.42), badai_f)
		env.ambient_light_energy = lerpf(env_asli["ambien"], float(env_asli["ambien"]) * 0.55, badai_f) + kilat_tampak * 1.2
		env.background_energy_multiplier = lerpf(env_asli["langit"], 0.35, badai_f) + kilat * 0.8
	for i in matahari.size():
		if is_instance_valid(matahari[i]):
			matahari[i].light_energy = (lerpf(energi_asli[i], energi_asli[i] * 0.25, badai_f) + kilat_tampak * 0.6) * KualitasAdaptif.kali_matahari(matahari[i])

func _guncang(kuat: float) -> void:
	if kamera is KameraPerahu:
		(kamera as KameraPerahu).guncang(kuat)

func _mulai_kemudi() -> void:
	tahap = "kemudi"
	kemudi.pegang()
	kemudi_mulai = jarak
	lambung = LAMBUNG_PENUH
	bilah_lambung.value = lambung
	bilah_lambung.get_parent().visible = true
	_buat_karang()
	layar.umumkan("Pegang kemudi!", "Geser stik untuk berbelok, LAJU dan REM mengatur kecepatan. Lewatkan kapal di antara dua pelampung merah putih, sejauh %d m sampai badai reda." % int(PANJANG_KEMUDI), 5.0)
	_segarkan_misi()

func _buat_karang() -> void:
	_hapus_karang()
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026
	var bahan := BahanAlam.batu(0.95)
	var bahan_pelampung := Rakit.bahan_warna(0.5)
	var bentuk: Array[ArrayMesh] = []
	for i in 3:
		var st := Rakit.baru()
		for k in 4:
			Rakit.gumpal(st, Vector3(rng.randf_range(-2.4, 2.4), rng.randf_range(-1.0, 1.5), rng.randf_range(-3, 3)), Vector3(rng.randf_range(2.5, 4.0), rng.randf_range(2.0, 4.0), rng.randf_range(2.5, 4.2)), Color("4b4f55").lightened(rng.randf() * 0.15), rng)
		bentuk.append(Rakit.selesai(st))
	var pelampung := Rakit.baru()
	Rakit.tabung(pelampung, [Vector3(0, -0.6, 0), Vector3(0, 1.6, 0)], [1.0, 0.8], 10, Color("dc2626"))
	Rakit.tabung(pelampung, [Vector3(0, 1.6, 0), Vector3(0, 3.6, 0)], [0.8, 0.25], 10, Color.WHITE)
	var bentuk_pelampung := Rakit.selesai(pelampung)
	var d := 80.0
	var deret := 0
	var celah := 0.0
	while d < PANJANG_KEMUDI - 25.0:
		var sisi := 1.0 if deret % 2 == 0 else -1.0
		celah = sisi * rng.randf_range(7.0, 14.0)
		for k in range(-4, 5):
			if k == 0:
				continue
			var g := celah + signf(k) * JalurEkspedisi.angka("celah_karang") + (float(k) - signf(k)) * 10.5
			if absf(g) > BATAS_GESER + JARI_TABRAK:
				continue
			_taruh_laut(bentuk[rng.randi() % 3], bahan, d, g, rng.randf() * TAU)
		_taruh_laut(bentuk_pelampung, bahan_pelampung, d - 9.0, celah - 6.5, 0.0)
		_taruh_laut(bentuk_pelampung, bahan_pelampung, d - 9.0, celah + 6.5, 0.0)
		karang.append({"d": kemudi_mulai + d, "g": celah, "kena": false, "soal": DERET_SOAL.has(deret)})
		d += JARAK_DERET
		deret += 1

func _taruh_laut(bentuk: ArrayMesh, bahan: Material, d: float, g: float, putar: float) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = bentuk
	node.material_override = bahan
	wadah_karang.add_child(node)
	var pos := awal + maju_rute * (kemudi_mulai + d) + kanan_rute * g
	node.global_transform = Transform3D(Basis(Vector3.UP, putar), pos)
	return node

func _hapus_karang() -> void:
	for n in wadah_karang.get_children():
		n.queue_free()
	karang.clear()

func _proses_kemudi(dt: float) -> void:
	jeda_tabrak = maxf(jeda_tabrak - dt, 0.0)
	for k in karang:
		if k["soal"] and sedang == "" and jarak - float(k["d"]) > 15.0 and jarak - float(k["d"]) < 40.0:
			k["soal"] = false
			if suara != null:
				suara.bunyi("ombak_hantam", -2.0, 0.75)
			_tanya("gelombang", "Gelombang raksasa! · Jawab tepat untuk membelah ombak")
			return
		if k["kena"]:
			continue
		var dd: float = float(k["d"]) - jarak
		if absf(dd) < 14.0 and absf(float(k["g"]) - geser) > JalurEkspedisi.angka("celah_karang") - JARI_TABRAK and jeda_tabrak <= 0.0:
			k["kena"] = true
			jeda_tabrak = 1.0
			lambung -= RUSAK_KARANG * JalurEkspedisi.angka("rusak")
			bilah_lambung.value = lambung
			kilat = 0.6
			_guncang(0.85)
			if suara != null:
				suara.bunyi("karang", -2.0)
				suara.bunyi("suara_aduh", -8.0, 1.0, "Suara")
			pemain.reaksi("terkejut", 1.2)
			if lambung <= 0.0:
				layar.umumkan("Lambung bocor!", "Kapten Daeng menambal lambung. Coba kemudikan lagi, hindari karang!", 4.5)
				_ulang_karang()
				return
	if jarak - kemudi_mulai >= PANJANG_KEMUDI:
		_selesai_kemudi()

func _ulang_karang() -> void:
	layar.catat_ulang()
	var balik := {"d": kemudi_mulai, "g": 0.0}
	if int(JalurEkspedisi.nilai("titik_ulang")) == 0:
		for k in karang:
			if float(k["d"]) + LEWAT_KARANG < jarak:
				balik = {"d": float(k["d"]) + LEWAT_KARANG, "g": k["g"]}
	jarak = balik["d"]
	geser = balik["g"]
	laju_geser = 0.0
	lambung = LAMBUNG_PENUH
	bilah_lambung.value = lambung
	kemudi.tenangkan(4.0)
	for k in karang:
		k["kena"] = float(k["d"]) < jarak

func _selesai_kemudi() -> void:
	tugas["kemudi"] = true
	_ingat("laut.kemudi")
	tahap = "jelajah"
	_hapus_karang()
	tutup_palka.visible = false
	tutup_tabrak.disabled = true
	bilah_lambung.get_parent().visible = false
	for s in [0, 1]:
		kapal.atur_layar(s, 1.0)
	_beri_xp(Petualangan.XP_BONUS, "kemudi")
	if suara != null:
		suara.bunyi("fanfare", -4.0)
	pemain.reaksi("gembira", 2.0)
	layar.umumkan("Badai berlalu!", "Kamu berhasil membawa kapal melewati karang. Terus kemudikan kapal, Pulau Rahasia sudah dekat!", 6.0)
	_segarkan_misi()

func _tiba() -> void:
	kemudi.lepas()
	tahap = "tiba"
	laju = 0.0
	layar.atur_aksi("")
	_beri_xp(Petualangan.XP_MISI, "tiba")
	petualangan.capai("laut")
	petualangan.lupakan_adegan(TANDA_BADAI)
	var lencana := "Lencana Pelayaran" if _tugas_awak_beres() and tugas["navigasi"] and tugas["kemudi"] else "-"
	var petunjuk := "ditemukan" if tugas["rahasia"] else "belum ditemukan"
	tamat.emit("[center][b]%s selesai[/b][/center]\nKapal Ekspedisi Nusantara berlabuh di Pulau Rahasia.\nTantangan selesai: navigasi, layar, muatan, badai.\nJawaban tepat langsung: %d  ·  Poin Pengalaman pelayaran: %d\nLencana: %s  ·  Petunjuk Pulau (peti bersandi): %s\n%s\n\nBerikutnya: %s. Turun dari kapal dan jelajahi pulau." % [Istilah.bab("laut"), benar, xp_dapat, lencana, petunjuk, petualangan.ringkasan() + "%s", Istilah.bab("pulau")])
	if not MisiGuru.aktif() and not layar.lanjut_ditekan.is_connected(_turun):
		layar.lanjut_ditekan.connect(_turun, CONNECT_ONE_SHOT)

func _turun() -> void:
	layar.panel_akhir.visible = false
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.5)
	await tw.finished
	if tahap == "mati":
		return
	berhenti()
	pemain.tempatkan(pulau.turun, atan2(-maju_rute.x, -maju_rute.z) + PI)
	pemain.lantai_y = pulau.y_laut - 3.0
	selesai.emit()
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.6)

func _segarkan_tujuan() -> void:
	var teks := ""
	var ke := Vector3.INF
	var sisa := int(maxf(panjang - jarak, 0.0) + JARAK_LABUH)
	kartu.visible = false
	match tahap:
		"jelajah":
			if not tugas["navigasi"]:
				teks = JalurEkspedisi.kata("Temui Kapten Daeng di ruang kapten (buritan)", "Temui Kapten Daeng di ruang kapten", "Tentukan arah kapal")
				ke = MejaPeta()
			elif _jumlah_layar() < 3:
				teks = JalurEkspedisi.kata("Tarik 3 tali layar di dek (%d/3)", "Kembangkan layar (%d/3)", "Kembangkan layar (%d/3)") % _jumlah_layar()
				for i in TALI.size():
					if not tugas["layar"][i]:
						ke = TALI[i]
						break
			elif int(tugas["muatan"]) < 3:
				teks = JalurEkspedisi.kata("Rapikan muatan di palka (%d/3)", "Rapikan muatan di palka (%d/3)", "Seimbangkan muatan kapal (%d/3)") % int(tugas["muatan"])
				ke = LUBANG if kapal.lokal(pemain.global_position).y > KapalPinisi.DEK_Y - 0.8 else (RAK if bawaan >= 0 else PETI[0])
			elif kemudi.dipegang:
				var gd := kemudi.gerbang_depan()
				teks = "Lewati gerbang pelampung  ·  %d m" % int(maxf(float(gd["d"]) - jarak, 0.0)) if not gd.is_empty() else "Kemudikan kapal ke Pulau Rahasia  ·  %d m" % sisa
			else:
				teks = "Berlayar ke Pulau Rahasia: pegang kemudi  ·  %d m" % sisa
				ke = KapalPinisi.KEMUDI
			if int(tugas["muatan"]) < 3 and kapal.lokal(pemain.global_position).y < KapalPinisi.DEK_Y - 0.8 and not soal_muatan.is_empty():
				kartu.visible = true
				_isi_kartu()
		"badai":
			if not tugas["palka"]:
				teks = JalurEkspedisi.kata("Badai 1/3: tutup palka supaya air tidak masuk", "Badai 1/3: hentikan air yang masuk", "Selamatkan kapal dari badai (0/3)")
				ke = LUBANG
			elif not tugas["gulung"]:
				teks = JalurEkspedisi.kata("Badai 2/3: gulung layar bersama Awak Sari", "Badai 2/3: gulung layar", "Selamatkan kapal dari badai (1/3)")
				ke = awak["sari"]["pos"]
			else:
				teks = JalurEkspedisi.kata("Badai 3/3: pegang kemudi supaya tidak kena karang", "Badai 3/3: pegang kemudi", "Selamatkan kapal dari badai (2/3)")
				ke = KapalPinisi.KEMUDI
		"kemudi":
			teks = "Lewati celah di antara pelampung!  ·  %d m lagi sampai badai reda" % int(maxf(PANJANG_KEMUDI - (jarak - kemudi_mulai), 0.0))
		"tiba":
			teks = "Kapal berlabuh di Pulau Rahasia"
	if tahap == "jelajah" and teks.begins_with("Berlayar") and not tugas["rahasia"]:
		teks += "  ·  Rahasia: cari 3 kerang bercahaya"
	layar.tujuan("Tujuan: " + teks, _bantuan())
	_pandu_peta()
	if kemudi.dipegang:
		var g := kemudi.titik_tuju()
		if g == Vector3.INF:
			layar.tanpa_penunjuk()
		else:
			layar.penunjuk(g)
	elif ke != Vector3.INF and tahap != "kemudi":
		layar.penunjuk(kapal.titik(ke))
	else:
		layar.tanpa_penunjuk()

func _bantuan() -> String:
	match tahap:
		"jelajah":
			if not tugas["navigasi"]:
				return "laut.navigasi"
			if _jumlah_layar() < 3:
				return "laut.layar"
			if int(tugas["muatan"]) < 3:
				return "laut.muatan"
			return "laut.kemudi" if kemudi.dipegang else "laut.pegang"
		"badai":
			return "laut.badai"
		"kemudi":
			return "laut.celah"
	return ""

func _pandu_peta() -> void:
	var peta := layar.peta
	if not tugas["navigasi"] or tahap == "tiba":
		if peta.aktif():
			peta.lepas()
		return
	if not peta.aktif():
		peta.pasang(PetaNavigasi.data_laut(pulau, awal, labuh, Vector2(panjang * MULAI_BADAI, panjang * MULAI_BADAI + PANJANG_KEMUDI)), petualangan)
	if Engine.get_physics_frames() % 10 != 0:
		return
	var p := kapal.titik(Vector3.ZERO)
	var gerbang := []
	for g in kemudi.gerbang:
		if not g["lalu"]:
			gerbang.append([PetaNavigasi.datar(kemudi._titik(g["d"], float(g["g"]) - KemudiKapal.setengah())), PetaNavigasi.datar(kemudi._titik(g["d"], float(g["g"]) + KemudiKapal.setengah()))])
	peta.data["gerbang"] = gerbang
	peta.perbarui(p, kapal.maju(), kemudi.rute_depan(), "Pulau Rahasia")

func _misi_sekarang() -> String:
	if not tugas["navigasi"]:
		return "navigasi"
	if _jumlah_layar() < 3:
		return "layar"
	if int(tugas["muatan"]) < 3:
		return "muatan"
	return "badai"

func _segarkan_misi() -> void:
	if label_misi == null:
		return
	var n_tanda := 0
	for b: bool in tugas["tanda"]:
		if b:
			n_tanda += 1
	var sekarang := _misi_sekarang()
	var butir := func(id: String, beres: bool, nama: String) -> String: return "%s %s\n" % ["✔" if beres else ("›" if id == sekarang else "•"), nama]
	var baris := "MISI WAJIB\n"
	baris += butir.call("navigasi", tugas["navigasi"], "Tentukan arah kapal")
	baris += butir.call("layar", _jumlah_layar() == 3, "Kembangkan layar %d/3" % _jumlah_layar())
	baris += butir.call("muatan", int(tugas["muatan"]) >= 3, "Rapikan muatan %d/3" % mini(int(tugas["muatan"]), 3))
	if tahap == "badai" or tahap == "kemudi" or tugas["kemudi"]:
		baris += butir.call("badai", tugas["kemudi"], "Hadapi badai")
	else:
		baris += "Terkunci: Hadapi badai\n"
	baris += "MISI TAMBAHAN\n"
	baris += butir.call("rahasia", tugas["rahasia"], "Peti bersandi, angka %d/3" % (3 if tugas["rahasia"] else n_tanda))
	label_misi.text = baris.strip_edges()
