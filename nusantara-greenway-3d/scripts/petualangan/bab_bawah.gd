class_name BabBawah
extends Node3D

signal selesai
signal terbangun

const JATUH_DALAM := 4.5
const JARI_AWAS := 1.15
const LAMA_AWAS := 1.25
const PAPAN_KEMBALI := 6.0
const INJAK_PAPAN := 0.56
const TAHAN_PAPAN := 1.1
const BATAS_MUNDUR := 3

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
var cek_x := 0.0
var jejak: Array[Vector2] = []
var gagal_cek := 0
var waktu := 0.0
var jawab_benar := 0
var jawab_soal := 0
var ulang := {}
var jeda_batu := 1.0
var jeda_kena := 0.0
var setelah_soal: Callable
var kunci_soal := ""
var rng := RandomNumberGenerator.new()
var cicil := false
var sedang_bangun := false

func _ready() -> void:
	set_physics_process(false)
	set_process(false)

func kunci() -> String:
	return ""

func daftar_misi() -> Array:
	return []

func rincian() -> Dictionary:
	return {}

func isi_misi(i: int) -> String:
	var isi: Array = rincian().get(i, [])
	var dasar: String = daftar_misi()[i][1]
	return JalurEkspedisi.kata(isi[0], dasar, isi[1]) if isi.size() == 2 else dasar

func lama_awas() -> float:
	return LAMA_AWAS * JalurEkspedisi.angka("awas")

func _balik() -> Vector2:
	if int(JalurEkspedisi.nilai("titik_ulang")) == 2 and not jejak.is_empty() and gagal_cek < BATAS_MUNDUR:
		return jejak.back()
	return Vector2(titik_cek, cek_x)

func _tetapkan_cek(s: float) -> void:
	titik_cek = s
	cek_x = 0.0
	jejak.clear()
	gagal_cek = 0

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

func teks_bantuan() -> String:
	return ""

func rekap() -> String:
	return ""

func udara() -> Environment:
	return BahanGua.udara()

func misi_tegang() -> Array:
	return []

func musik() -> String:
	return "tegang" if misi_tegang().has(misi) else "gua"

func jumlah_ulang() -> int:
	return int(ulang.get("jatuh", 0)) + int(ulang.get("banjir", 0)) + int(ulang.get("penjaga", 0)) + int(ulang.get("runtuh", 0))

static func kunci_misi(babak: String, i: int) -> String:
	return "%s.misi%d" % [babak, i + 1]

static func misi_tersimpan(p: Petualangan, babak: String) -> int:
	for i in 5:
		if not p.xp_sumber.has(kunci_misi(babak, i)):
			return i
	return 5

func bangun() -> void:
	if sedang_bangun:
		await terbangun
		return
	if ruang != null:
		return
	rng.seed = 88
	sedang_bangun = true
	await _buat_ruang()
	lorong = ruang.lorong
	ruang.visible = false
	sedang_bangun = false
	terbangun.emit()

func buang() -> void:
	if ruang == null or aktif or sedang_bangun:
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

func siapkan_panel() -> void:
	if panel != null:
		return
	panel = PanelKuis.new()
	panel.teks_lanjut = "Lanjut jelajah"
	add_child(panel)
	panel.hangatkan()
	panel.dijawab.connect(_saat_dijawab)

func mulai(k: KarakterJalan, kam: KameraPerahu, ly: LayarJalan, pt: Petualangan, sr: AudioManager) -> void:
	bangun()
	pemain = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat(kunci())
	antrean.clear()
	siapkan_panel()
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
	_tetapkan_cek(_awal_misi(misi))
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
		kamera.masker = KameraJalan.MASKER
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

func _letakkan(s: float, durasi := 0.4, x := 0.0) -> void:
	var m := lorong.maju(s)
	lorong.terakhir = lorong._indeks(s)
	pemain.tempatkan(lorong.titik(s, x) + Vector3.UP * 0.25, atan2(m.x, m.z))
	pemain.terkunci = false
	var yaw := atan2(-m.x, -m.z)
	var arah := Vector3(sin(yaw) * cos(KameraJalan.SUDUT_TURUN), sin(KameraJalan.SUDUT_TURUN), cos(yaw) * cos(KameraJalan.SUDUT_TURUN))
	var fokus := pemain.global_position + Vector3.UP * KameraJalan.TINGGI_SASARAN
	kamera.ikuti(pemain, Transform3D(Basis(), fokus + arah * 4.0).looking_at(fokus, Vector3.UP), yaw, durasi)

func _jauh(s: float) -> int:
	return maxi(int(s - letak.x), 0)

func _umumkan_misi(awal := "") -> void:
	if layar != null:
		var isi := isi_misi(misi)
		layar.umumkan("Misi %d dari %d: %s" % [misi + 1, daftar_misi().size(), daftar_misi()[misi][0]], (awal + " " + isi).strip_edges(), clampf(float(isi.length()) * 0.075, 5.0, 9.0))

func _awalan() -> String:
	return "%d/%d %s" % [misi + 1, daftar_misi().size(), daftar_misi()[misi][0]]

func _selesaikan_misi() -> void:
	petualangan.tambah_xp(0, kunci_misi(kunci(), misi))
	petualangan.simpan()
	layar.xp(petualangan.xp)
	layar.tanpa_penunjuk()
	layar.atur_aksi("")
	pemain.reaksi("gembira", 1.6)
	if suara != null:
		suara.bunyi("benar", -5.0)
	misi += 1
	_tetapkan_cek(_awal_misi(misi))
	_saat_misi_baru()
	_umumkan_misi("Misi selesai.")

func _titik_ulang(s: float, x := 0.0) -> void:
	jejak.append(Vector2(titik_cek, cek_x))
	gagal_cek = 0
	titik_cek = s
	cek_x = x
	layar.kabar(Istilah.TITIK_ULANG)
	if suara != null:
		suara.bunyi("benar", -16.0, 1.35)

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
	gagal_cek += 1
	layar.catat_ulang()
	pemain.terkunci = true
	pemain.pengali_laju = 1.0
	if suara != null:
		if sebab == "jatuh" or sebab == "banjir":
			suara.bunyi("cipratan", -3.0, 0.8)
		suara.bunyi("suara_yah", -5.0, 1.0, "Suara")
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.4)
	await tw.finished
	if not aktif:
		return
	var balik := _balik()
	_letakkan(balik.x, 0.05, balik.y)
	pemain.reaksi("kecewa", 1.2)
	sibuk = false
	_saat_ulang(sebab)
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.5)

func _ambil_soal() -> Dictionary:
	return BankSoal.ambil(antrean, bank)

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
	panel.tampil(s, judul)

func _saat_dijawab(benar: bool) -> void:
	if not aktif or not sibuk or pemain == null:
		return
	jawab_soal += 1
	if benar:
		jawab_benar += 1
	petualangan.catat_panel(panel)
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
	petualangan.tambah_xp(Petualangan.XP_MISI, kunci() + ".selesai")
	petualangan.capai(kunci())
	layar.xp(petualangan.xp)
	pemain.reaksi("gembira", 3.0)
	tamat = true
	sibuk = false
	selesai.emit()

func _jatuhkan_batu(dt: float, a: float, b: float, jeda: float) -> void:
	if letak.x < a or letak.x > b:
		return
	jeda_batu -= dt
	if jeda_batu > 0.0:
		return
	jeda_batu = jeda * rng.randf_range(0.8, 1.25) / JalurEkspedisi.angka("laju_bahaya")
	for d in ruang.bongkah:
		if String(d["tahap"]) != "diam":
			continue
		var v := Vector3(pemain.velocity.x, 0, pemain.velocity.z)
		var ke := pemain.global_position + v * rng.randf_range(0.25, 1.15)
		var p := lorong.proyeksi(ke)
		var maks := lorong.lebar_di(p.x) * 0.66
		var x := clampf(p.y + rng.randf_range(-1.4, 1.4), -maks, maks)
		_awasi(d, clampf(p.x, a, b), x)
		return

func _awasi(d: Dictionary, s: float, x: float) -> void:
	var bawah := lorong.titik(s, x)
	var q := PhysicsRayQueryParameters3D.create(bawah + Vector3.UP * 2.0, bawah + Vector3.DOWN * 3.0, 1 << 5)
	var kena := get_world_3d().direct_space_state.intersect_ray(q)
	if not kena.is_empty():
		bawah = kena["position"]
	d["bawah"] = bawah
	d["tahap"] = "awas"
	d["t"] = lama_awas()
	d["vy"] = 0.0
	var miring := lorong.titik(minf(s + 0.6, lorong.total), x) - lorong.titik(maxf(s - 0.6, 0.0), x)
	var n := miring.cross(lorong.kanan(s)).normalized()
	if n.y < 0.0:
		n = -n
	var b := Basis(lorong.kanan(s), n, lorong.kanan(s).cross(n))
	for k: String in ["tanda", "bayang"]:
		var t := d[k] as Node3D
		t.transform = Transform3D(b, bawah + n * (0.12 if k == "tanda" else 0.09))
		t.visible = true
	var batu := d["batu"] as Node3D
	batu.position = bawah + Vector3.UP * minf(lorong.tinggi_di(s) * 0.9, 11.0)
	batu.visible = false

func _simpan_bongkah(d: Dictionary) -> void:
	d["tahap"] = "diam"
	for k: String in ["batu", "tanda", "bayang"]:
		(d[k] as Node3D).visible = false

func _gerakkan_bongkah(dt: float) -> void:
	for d in ruang.bongkah:
		var batu := d["batu"] as Node3D
		match String(d["tahap"]):
			"awas":
				d["t"] = float(d["t"]) - dt
				if float(d["t"]) < 0.5:
					batu.visible = true
					d["vy"] = float(d["vy"]) - 88.0 * dt
					batu.position.y = maxf(batu.position.y + float(d["vy"]) * dt, (d["bawah"] as Vector3).y + 0.5)
					batu.rotate_x(dt * 5.0)
				if float(d["t"]) <= 0.0:
					_batu_mendarat(d)
			"diam_di_lantai":
				d["t"] = float(d["t"]) - dt
				batu.position.y -= dt * 0.55 if float(d["t"]) < 1.4 else 0.0
				if float(d["t"]) <= 0.0:
					_simpan_bongkah(d)

func _batu_mendarat(d: Dictionary) -> void:
	var bawah: Vector3 = d["bawah"]
	(d["batu"] as Node3D).position = bawah + Vector3.UP * 0.5
	(d["tanda"] as Node3D).visible = false
	d["tahap"] = "diam_di_lantai"
	d["t"] = 2.0
	ruang.debu.position = bawah + Vector3.UP * 0.3
	ruang.debu.restart()
	ruang.debu.emitting = true
	if suara != null:
		suara.bunyi_3d("benturan", bawah, -3.0, rng.randf_range(0.55, 0.75))
	if not aktif or pemain == null or sibuk or pemain.terkunci:
		return
	var beda := pemain.global_position - bawah
	var jauh := Vector2(beda.x, beda.z).length()
	if jauh < 9.0 and kamera != null:
		kamera.guncang(0.4 * (1.0 - jauh / 9.0) + 0.15)
	if jauh < JARI_AWAS and beda.y < 2.0 and jeda_kena <= 0.0:
		var ke := Vector3(beda.x, 0, beda.z).normalized() if jauh > 0.05 else lorong.maju(letak.x)
		_terpental(ke)

func _terpental(ke: Vector3) -> void:
	ulang["batu"] = int(ulang.get("batu", 0)) + 1
	pemain.velocity = ke * 4.0 + Vector3.UP * 3.4
	pemain.reaksi("terkejut", 1.2)
	pemain.lakukan("tersandung")
	jeda_kena = 1.2
	if suara != null:
		suara.bunyi("suara_aduh", -4.0, rng.randf_range(0.95, 1.08), "Suara")
	if int(ulang["batu"]) == 2:
		layar.umumkan("Perhatikan lantai", "Lingkaran merah menandai tempat batu jatuh. Belok ke samping, jangan lurus.", 3.5)

func _gerakkan_papan(dt: float) -> void:
	var di := -1.0
	if aktif and pemain != null and pemain.is_on_floor() and absf(letak.y) < 1.6:
		di = letak.x
	for i in ruang.papan.size():
		var p := ruang.papan[i]
		var t := float(p["injak"])
		if t < 0.0:
			if di > 0.0 and absf(float(p["s"]) - di) < INJAK_PAPAN and not p["kukuh"]:
				p["injak"] = 0.0
				if suara != null and i % 3 == 0:
					suara.bunyi("benturan", -18.0, 2.2)
			continue
		t += dt
		p["injak"] = t
		var badan := p["badan"] as Node3D
		var asal: Transform3D = p["t"]
		if t < TAHAN_PAPAN * JalurEkspedisi.angka("tahan"):
			badan.transform = asal.translated(Vector3(0, -0.03 * minf(t * 6.0, 1.0), 0))
			(p["rupa"] as Node3D).rotation.z = sin(t * 55.0) * 0.05 * t
		elif t < PAPAN_KEMBALI:
			(p["bentuk"] as CollisionShape3D).disabled = true
			p["vy"] = float(p["vy"]) - 18.0 * dt
			badan.position.y += float(p["vy"]) * dt
			(p["rupa"] as Node3D).rotation.x += dt * 2.6
			if badan.position.y < asal.origin.y - float(p["jatuh"]):
				(p["rupa"] as Node3D).visible = false
		else:
			_pulihkan_papan(i)

func _pulihkan_papan(i: int) -> void:
	var p := ruang.papan[i]
	p["injak"] = -1.0
	p["vy"] = 0.0
	(p["badan"] as Node3D).transform = p["t"]
	(p["bentuk"] as CollisionShape3D).disabled = false
	var rupa := p["rupa"] as Node3D
	rupa.visible = true
	rupa.rotation = Vector3.ZERO
