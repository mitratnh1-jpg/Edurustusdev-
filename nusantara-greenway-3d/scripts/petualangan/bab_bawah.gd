class_name BabBawah
extends Node3D

signal selesai

const XP_MISI := 20
const XP_SOAL := 15
const XP_SELESAI := 60
const JATUH_DALAM := 4.5

var ruang: RuangGua
var lorong: LorongGua
var pemain: KarakterJalan
var kamera: KameraPerahu
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var panel: PanelKuis
var bank: Dictionary = {}
var antrean: Array = []
var kotak: Array[KotakPertanyaan] = []
var aktif := false
var sibuk := false
var tamat := false
var misi := 0
var letak := Vector2.ZERO
var titik_cek := 0.0
var waktu := 0.0
var jawab_benar := 0
var jawab_soal := 0
var ulang := {}
var setelah_soal: Callable
var kunci_soal := ""
var rng := RandomNumberGenerator.new()

func _ready() -> void:
	set_physics_process(false)
	set_process(false)

func kunci() -> String:
	return ""

func daftar_misi() -> Array:
	return []

func _buat_ruang() -> void:
	pass

func _awal_misi(_i: int) -> float:
	return 0.0

func _siapkan() -> void:
	pass

func _gerakkan(_dt: float) -> void:
	pass

func _jalankan(_dt: float, _pos: Vector3) -> void:
	pass

func _atur_batas() -> void:
	pass

func _saat_aksi() -> void:
	pass

func _saat_ulang(_sebab: String) -> void:
	pass

func _saat_misi_baru() -> void:
	pass

func _lepas() -> void:
	pass

func _adegan_awal() -> void:
	_umumkan_misi()

func teks_tujuan() -> String:
	return ""

func rekap() -> String:
	return ""

func udara() -> Environment:
	return BahanGua.udara()

func jumlah_ulang() -> int:
	return int(ulang.get("jatuh", 0)) + int(ulang.get("banjir", 0)) + int(ulang.get("penjaga", 0))

static func kunci_misi(babak: String, i: int) -> String:
	return "%s.misi%d" % [babak, i + 1]

static func misi_tersimpan(p: Petualangan, babak: String) -> int:
	for i in 5:
		if not p.xp_sumber.has(kunci_misi(babak, i)):
			return i
	return 5

func bangun() -> void:
	if ruang != null:
		return
	rng.seed = 88
	_buat_ruang()
	lorong = ruang.lorong
	ruang.visible = false

func buang() -> void:
	if ruang == null or aktif:
		return
	ruang.queue_free()
	ruang = null
	lorong = null
	kotak.clear()

func _kotak_di(sj: float, x := 0.0, naik := 0.1) -> void:
	var kp := KotakPertanyaan.new()
	ruang.add_child(kp)
	kp.position = ruang.lorong.titik(sj, x, naik)
	kotak.append(kp)

func mulai(k: KarakterJalan, kam: KameraPerahu, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	bangun()
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat()
	antrean.clear()
	if panel == null:
		panel = PanelKuis.new()
		panel.teks_lanjut = "Lanjut jelajah"
		add_child(panel)
		panel.dijawab.connect(_saat_dijawab)
	misi = misi_tersimpan(pt, kunci())
	if misi >= daftar_misi().size():
		misi = 0
	ruang.visible = true
	aktif = true
	sibuk = false
	tamat = false
	jawab_benar = 0
	jawab_soal = 0
	ulang = {}
	for kp in kotak:
		kp.aktif = true
		kp.inti.visible = true
	_siapkan()
	_atur_batas()
	pemain.lantai_y = lorong.pos[0].y - 60.0
	pemain.batas = lorong.batasi
	pemain.pengali_laju = 1.0
	kamera.masker |= BahanGua.LAPIS_DINDING
	if not layar.aksi_ditekan.is_connected(_tekan_aksi):
		layar.aksi_ditekan.connect(_tekan_aksi)
	titik_cek = _awal_misi(misi)
	_letakkan(titik_cek, 0.05)
	set_physics_process(true)
	set_process(true)
	if misi == 0:
		_adegan_awal()
	else:
		_umumkan_misi()

func berhenti() -> void:
	if aktif or tamat:
		_lepas()
	aktif = false
	tamat = false
	sibuk = false
	if pemain != null:
		pemain.pengali_laju = 1.0
	if kamera != null:
		kamera.masker = 1 | (1 << 5)
	if layar != null:
		layar.atur_aksi("")
		layar.tanpa_penunjuk()
		if layar.aksi_ditekan.is_connected(_tekan_aksi):
			layar.aksi_ditekan.disconnect(_tekan_aksi)
	pemain = null
	kamera = null
	layar = null
	if ruang != null:
		ruang.visible = false
	set_physics_process(false)
	set_process(false)
	if panel != null and panel.visible:
		panel.visible = false

func _tekan_aksi() -> void:
	if aktif and not sibuk and pemain != null:
		_saat_aksi()

func _process(dt: float) -> void:
	if pemain != null:
		ruang.lentera.position = ruang.lentera.position.lerp(pemain.posisi_tampil() + Vector3.UP * 2.3 + pemain.arah_maju() * 0.8, 1.0 - exp(-12.0 * dt))
	_tampilkan(dt)

func _tampilkan(_dt: float) -> void:
	pass

func _physics_process(dt: float) -> void:
	waktu += dt
	_gerakkan(dt)
	if not aktif or pemain == null:
		return
	var pos := pemain.global_position
	letak = lorong.proyeksi(pos)
	if sibuk:
		return
	if pos.y < lorong.titik(letak.x).y - JATUH_DALAM:
		_ulangi("jatuh")
		return
	for i in kotak.size():
		if kotak[i].kena(pos):
			_buka_kotak(i)
			return
	_jalankan(dt, pos)

func _letakkan(s: float, durasi := 0.4) -> void:
	var m := lorong.maju(s)
	lorong.terakhir = lorong._indeks(s)
	pemain.tempatkan(lorong.titik(s) + Vector3.UP * 0.25, atan2(m.x, m.z))
	pemain.terkunci = false
	var yaw := atan2(-m.x, -m.z)
	var arah := Vector3(sin(yaw) * cos(KameraJalan.SUDUT_TURUN), sin(KameraJalan.SUDUT_TURUN), cos(yaw) * cos(KameraJalan.SUDUT_TURUN))
	var fokus := pemain.global_position + Vector3.UP * KameraJalan.TINGGI_SASARAN
	kamera.ikuti(pemain, Transform3D(Basis(), fokus + arah * 4.0).looking_at(fokus, Vector3.UP), yaw, durasi)

func _jauh(s: float) -> int:
	return maxi(int(s - letak.x), 0)

func _umumkan_misi(awal := "") -> void:
	if layar != null:
		var d: Array = daftar_misi()[misi]
		layar.umumkan("Misi %d dari %d: %s" % [misi + 1, daftar_misi().size(), d[0]], (awal + " " + String(d[1])).strip_edges(), clampf(float(String(d[1]).length()) * 0.075, 5.0, 9.0))

func _awalan() -> String:
	return "%d/%d %s" % [misi + 1, daftar_misi().size(), daftar_misi()[misi][0]]

func _selesaikan_misi() -> void:
	var dapat := petualangan.tambah_xp(XP_MISI, kunci_misi(kunci(), misi))
	petualangan.simpan()
	layar.xp(petualangan.xp)
	layar.tanpa_penunjuk()
	layar.atur_aksi("")
	pemain.reaksi("gembira", 1.6)
	if suara != null:
		suara.bunyi("benar", -5.0)
	misi += 1
	titik_cek = _awal_misi(misi)
	_saat_misi_baru()
	_umumkan_misi(Istilah.pengalaman(dapat))

func _buka_gerbang(i: int) -> void:
	if suara != null:
		suara.bunyi("gerbang", -2.0, 0.8)
	kamera.guncang(0.45)
	var tw := create_tween()
	tw.tween_method(func(f: float) -> void: ruang.buka_pintu(i, f), 0.0, 1.0, 1.8).set_trans(Tween.TRANS_SINE)
	await tw.finished
	if aktif:
		_atur_batas()

func _ulangi(sebab: String) -> void:
	sibuk = true
	ulang[sebab] = int(ulang.get(sebab, 0)) + 1
	pemain.terkunci = true
	pemain.pengali_laju = 1.0
	if suara != null:
		if sebab != "penjaga":
			suara.bunyi("cipratan", -3.0, 0.8)
		suara.bunyi("suara_yah", -5.0, 1.0, "Suara")
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.4)
	await tw.finished
	if not aktif:
		return
	_letakkan(titik_cek, 0.05)
	pemain.reaksi("kecewa", 1.2)
	sibuk = false
	_saat_ulang(sebab)
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.5)

func _ambil_soal() -> Dictionary:
	if antrean.is_empty():
		antrean = (bank.get("soal", []) as Array).duplicate()
		antrean.shuffle()
	return {} if antrean.is_empty() else antrean.pop_back()

func _buka_kotak(i: int) -> void:
	kotak[i].ambil()
	kotak[i].sisa_muncul = INF
	if suara != null:
		suara.bunyi("kotak_pecah", -4.0)
	_tanya("Kotak Pertanyaan %d dari %d" % [i + 1, kotak.size()], "%s.kotak%d" % [kunci(), i + 1], Callable())

func _tanya(judul: String, kunci: String, lanjut: Callable) -> void:
	setelah_soal = lanjut
	kunci_soal = kunci
	var s := _ambil_soal()
	if s.is_empty():
		if lanjut.is_valid():
			lanjut.call()
		return
	sibuk = true
	pemain.terkunci = true
	pemain.velocity = Vector3.ZERO
	pemain.ekspresi = "fokus"
	panel.teks_hadiah = Istilah.pengalaman(petualangan.sisa_xp(XP_SOAL, kunci))
	panel.tampil(s, judul)

func _saat_dijawab(benar: bool) -> void:
	if not aktif or not sibuk or pemain == null:
		return
	jawab_soal += 1
	if benar:
		jawab_benar += 1
	petualangan.catat_jawaban(benar)
	petualangan.tambah_xp(Petualangan.bagian(XP_SOAL, panel.salah_kali), kunci_soal)
	layar.xp(petualangan.xp)
	pemain.ekspresi = "santai"
	pemain.reaksi("gembira", 1.8)
	pemain.terkunci = false
	sibuk = false
	if suara != null:
		suara.bunyi("suara_yey", -5.0, 1.0, "Suara")
	if setelah_soal.is_valid():
		setelah_soal.call()

func _kabut(pekat: float) -> void:
	var w := get_viewport().get_camera_3d()
	if w == null:
		return
	for n in get_tree().root.find_children("*", "WorldEnvironment", true, false):
		var env := (n as WorldEnvironment).environment
		if env != null and env.background_mode == Environment.BG_COLOR:
			env.fog_density = pekat

func _catat_tamat() -> void:
	petualangan.tambah_xp(XP_SELESAI, kunci() + ".selesai")
	petualangan.capai(kunci())
	layar.xp(petualangan.xp)
	pemain.reaksi("gembira", 3.0)
	tamat = true
	sibuk = false
	selesai.emit()
