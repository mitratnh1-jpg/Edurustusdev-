class_name BabakLaut
extends Node3D

signal selesai

const BARIS_KUIS := [0.24, 0.48, 0.72]
const LAJUR_KUIS := [-9.0, 0.0, 9.0]
const LAMA_TURBO := 3.0
const XP_BENAR := 10
const XP_SAMPAI := 50
const JARAK_KELUAR := 6.0
const LEBAR_AREA := 230.0
const AMP_MAKS := 1.05

var trek: TrackBuilder
var jembatan: Jembatan
var pulau: PulauMisteri
var karakter: KarakterJalan
var kamera: KameraPerahu
var layar: LayarJalan
var petualangan: Petualangan
var suara: AudioManager
var perahu: Perahu
var sumber: Perahu
var ombak: OmbakLaut
var hud: HudSungai
var panel: PanelKuis
var bank := {}
var antrean: Array = []
var tahap := "mati"
var kotak: Array[KotakPertanyaan] = []
var pelampung: Array[Node3D] = []
var lumba: Array[Dictionary] = []
var awal_laut := Vector3.ZERO
var panjang_rute := 1.0
var cadangan := {}
var simpan_tengah := false
var benar := 0
var salah := 0
var menunggu_kuis := false
var amp := 0.0
var umum_lumba := false
var waktu_intro := 0.0
var bisa_merapat := false
var lumba_muncul := 0

func bangun(t: TrackBuilder, j: Jembatan, p: PulauMisteri) -> void:
	trek = t
	jembatan = j
	pulau = p
	process_priority = -15
	ombak = OmbakLaut.new()
	add_child(ombak)
	ombak.siapkan(p.y_laut)
	ombak.atur_pulau(p.pusat, PulauMisteri.JARI)
	var a := Jembatan.arah_laut()
	var muara: Vector3 = j.penanda.get("muara", Vector3.ZERO)
	var m := Vector3(muara.x, 0, muara.z)
	awal_laut = m + a * (JARAK_KELUAR + 30.0 - Jembatan.jarak_laut(m.x, m.z))
	awal_laut.y = p.y_laut
	panjang_rute = awal_laut.distance_to(p.tambat)
	var maju := (p.tambat - awal_laut).normalized()
	var kanan := maju.cross(Vector3.UP).normalized()
	for f: float in BARIS_KUIS:
		for l: float in LAJUR_KUIS:
			var kp := KotakPertanyaan.new()
			add_child(kp)
			kp.position = awal_laut.lerp(p.tambat, f) + kanan * l
			kp.visible = false
			kotak.append(kp)
	var merah := _mesh_pelampung(Color("dc2626"))
	var putih := _mesh_pelampung(Color("f5f5f0"))
	var d := 60.0
	var n := 0
	while d < panjang_rute - 70.0:
		for s: float in [-1.0, 1.0]:
			var mi := MeshInstance3D.new()
			mi.mesh = merah if (n + int(s > 0.0)) % 2 == 0 else putih
			mi.position = awal_laut + maju * d + kanan * s * 18.0
			mi.visible = false
			add_child(mi)
			pelampung.append(mi)
		d += 55.0
		n += 1
	for i in 3:
		var node := _model_lumba()
		node.visible = false
		add_child(node)
		var cip := _cipratan()
		add_child(cip)
		lumba.append({"node": node, "cip": cip, "t": 0.0, "lama": 1.2, "a": Vector3.ZERO, "b": Vector3.ZERO, "tunggu": 4.0 + float(i) * 0.6, "aktif": false})
	set_physics_process(false)
	set_process(false)

func _mesh_pelampung(warna: Color) -> ArrayMesh:
	var st := Rakit.baru()
	Rakit.tabung(st, [Vector3(0, -0.4, 0), Vector3(0, 0.5, 0)], [0.55, 0.55], 10, warna)
	Rakit.tabung(st, [Vector3(0, 0.5, 0), Vector3(0, 1.4, 0)], [0.42, 0.05], 10, warna.darkened(0.08))
	Rakit.tabung(st, [Vector3(0, 0.15, 0), Vector3(0, 0.32, 0)], [0.58, 0.58], 10, Color("facc15"))
	var mesh := ArrayMesh.new()
	st.commit(mesh)
	mesh.surface_set_material(0, Rakit.bahan_warna(0.6))
	return mesh

func _model_lumba() -> Node3D:
	var akar := Node3D.new()
	var st := Rakit.baru()
	var abu := Color("6b7f93")
	var profil := [Vector2(0, -1.35), Vector2(0.18, -1.1), Vector2(0.32, -0.6), Vector2(0.38, 0.0), Vector2(0.33, 0.55), Vector2(0.2, 0.95), Vector2(0.12, 1.2), Vector2(0.05, 1.45), Vector2(0, 1.5)]
	Rakit.putar(st, Transform3D(Basis(Vector3.RIGHT, PI / 2.0), Vector3.ZERO), profil, 10, abu, Color("c9d3dc"))
	Rakit.limas(st, Transform3D(Basis(), Vector3(0, 0.3, 0.05)), Vector2(0.08, 0.5), Vector2(0.02, 0.08), 0.42, abu.darkened(0.15))
	Rakit.kotak(st, Transform3D(Basis(), Vector3(0, 0, -1.4)), Vector3(0.9, 0.06, 0.3), abu.darkened(0.1))
	for s: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(Vector3(0, 0, 1), s * 0.5), Vector3(s * 0.38, -0.12, 0.55)), Vector3(0.4, 0.05, 0.22), abu.darkened(0.1))
	Rakit.pasang(akar, st, Rakit.bahan_warna(0.45))
	return akar

func _cipratan() -> CPUParticles3D:
	var c := CPUParticles3D.new()
	c.emitting = false
	c.one_shot = true
	c.amount = 22
	c.lifetime = 0.8
	c.explosiveness = 0.9
	c.direction = Vector3.UP
	c.spread = 35.0
	c.initial_velocity_min = 2.5
	c.initial_velocity_max = 5.0
	c.gravity = Vector3(0, -12, 0)
	c.scale_amount_min = 0.15
	c.scale_amount_max = 0.35
	var qm := QuadMesh.new()
	qm.size = Vector2(0.6, 0.6)
	var b := StandardMaterial3D.new()
	b.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	b.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	b.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	b.albedo_texture = Perahu.tekstur_buih()
	qm.material = b
	c.mesh = qm
	return c

func mulai(k: KarakterJalan, kam: KameraPerahu, ly: LayarJalan, pt: Petualangan, sr: AudioManager, asal: Perahu, lain: Array = []) -> void:
	karakter = k
	kamera = kam
	layar = ly
	petualangan = pt
	suara = sr
	bank = BankSoal.muat()
	antrean.clear()
	benar = 0
	salah = 0
	simpan_tengah = false
	umum_lumba = false
	menunggu_kuis = false
	bisa_merapat = false
	lumba_muncul = 0
	if perahu != null:
		perahu.queue_free()
	perahu = Perahu.new()
	sumber = asal
	if asal != null:
		perahu.warna_lambung = asal.warna_lambung
	add_child(perahu)
	perahu.siapkan(jembatan, asal.air_y if asal != null else trek.tanah_y() + Jembatan.AIR_Y, Vector3.ZERO, 0.0)
	perahu.tambat = Vector3.ZERO
	perahu.atur_alur(0, 40)
	perahu.batas_laut = _batas
	for kp in pulau.karang:
		var c: Vector3 = kp["p"]
		perahu.tambah_rintangan(c, c, float(kp["r"]) * 0.95, 1.0)
	perahu.tambah_rintangan(pulau.dermaga_awal, pulau.dermaga_ujung, PulauMisteri.LEBAR_DERMAGA / 2.0 + 0.3, 0.4)
	for b in pelampung:
		perahu.tambah_rintangan(b.position, b.position, 0.7, 0.0)
	var keluar := awal_laut - Jembatan.arah_laut() * 50.0
	perahu.tempatkan(keluar, atan2(Jembatan.arah_laut().x, Jembatan.arah_laut().z))
	if asal != null:
		perahu.lambung = maxf(asal.lambung, 70.0)
		asal.mesin_aktif = false
		asal.visible = false
		if asal.riak != null:
			asal.riak.stop()
		if asal.suara_mesin != null:
			asal.suara_mesin.stop()
		asal.process_mode = Node.PROCESS_MODE_DISABLED
	for p in lain:
		var pp := p as Perahu
		if pp != null and pp != asal:
			pp.mesin_aktif = false
	perahu.dikemudi = true
	perahu.kunci = true
	perahu.menabrak.connect(_saat_menabrak)
	perahu.rusak.connect(_saat_rusak)
	perahu.mulai_tenggelam.connect(_saat_mulai_tenggelam)
	perahu.karam.connect(_saat_karam)
	perahu.tersangkut.connect(_saat_tersangkut)
	karakter.naik_ke(perahu.kursi)
	karakter.ekspresi = "semangat"
	cadangan = {"pos": perahu.global_position, "yaw": perahu.yaw}
	if panel == null:
		panel = PanelKuis.new()
		panel.teks_hadiah = "Dapat TURBO %d detik." % int(LAMA_TURBO)
		panel.teks_lanjut = "Lanjut berlayar"
		add_child(panel)
		panel.dijawab.connect(_saat_dijawab)
	if hud == null:
		hud = HudSungai.new()
		add_child(hud)
	hud.visible = true
	hud.judul_solo = "Pulau Misteri"
	hud.daftar = []
	for kp in kotak:
		kp.visible = true
		kp.aktif = true
	for b in pelampung:
		b.visible = true
	ombak.visible = true
	amp = 0.0
	layar.tanpa_lompat = true
	layar.atur_aksi("")
	layar.tujuan("")
	if not layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.connect(_saat_aksi)
	kamera.far = 2400.0
	var ke_pulau := (pulau.pusat - perahu.global_position)
	ke_pulau.y = 0.0
	ke_pulau = ke_pulau.normalized()
	var mata := perahu.global_position - ke_pulau * 14.0 + Vector3.UP * 9.0
	kamera.sorot(Transform3D(Basis(), mata).looking_at(pulau.pusat + Vector3.UP * 18.0, Vector3.UP), 1.6)
	waktu_intro = 3.6
	tahap = "intro"
	set_physics_process(true)
	set_process(true)

func berhenti() -> void:
	tahap = "mati"
	set_physics_process(false)
	set_process(false)
	if hud != null:
		hud.visible = false
	if panel != null and panel.visible:
		panel.visible = false
	for kp in kotak:
		kp.visible = false
	for b in pelampung:
		b.visible = false
	for d in lumba:
		(d["node"] as Node3D).visible = false
	if ombak != null:
		ombak.visible = false
	if layar != null and layar.aksi_ditekan.is_connected(_saat_aksi):
		layar.aksi_ditekan.disconnect(_saat_aksi)
	if perahu != null:
		perahu.dikemudi = false
		perahu.kunci = true

func _batas(pos: Vector3) -> Vector3:
	var a := Jembatan.arah_laut()
	var jl := Jembatan.jarak_laut(pos.x, pos.z)
	if jl < JARAK_KELUAR - 2.0:
		pos += a * (JARAK_KELUAR - 2.0 - jl)
	var ab := Vector2(pulau.pusat.x - awal_laut.x, pulau.pusat.z - awal_laut.z)
	var ap := Vector2(pos.x - awal_laut.x, pos.z - awal_laut.z)
	var f := clampf(ap.dot(ab) / ab.length_squared(), -0.05, 1.0)
	var q := Vector2(awal_laut.x, awal_laut.z) + ab * f
	var dq := Vector2(pos.x, pos.z) - q
	var batas := LEBAR_AREA if f < 1.0 else LEBAR_AREA * 0.9
	if dq.length() > batas:
		dq = dq.normalized() * batas
		pos = Vector3(q.x + dq.x, pos.y, q.y + dq.y)
	return pulau.batas_perahu(pos)

func kemajuan() -> float:
	var maju := (pulau.tambat - awal_laut)
	maju.y = 0.0
	var ke := perahu.global_position - awal_laut
	ke.y = 0.0
	return clampf(ke.dot(maju) / maju.length_squared(), 0.0, 1.0)

func sisa_jarak() -> float:
	var d := perahu.global_position - pulau.tambat
	return Vector2(d.x, d.z).length()

func _amp_sasaran() -> float:
	if not perahu.laut:
		return 0.0
	var f := kemajuan()
	var a := 0.12 + (AMP_MAKS - 0.12) * smoothstep(0.02, 0.3, f)
	var k := pulau.kutub(perahu.global_position.x, perahu.global_position.z)
	var dd := k.x - pulau.jari_pantai(k.y)
	return a * lerpf(0.4, 1.0, clampf(dd / 70.0, 0.0, 1.0))

func _ambil_soal() -> Dictionary:
	if antrean.is_empty():
		antrean = (bank.get("soal", []) as Array).duplicate()
		antrean.shuffle()
	if antrean.is_empty():
		return {}
	return antrean.pop_back()

func _physics_process(dt: float) -> void:
	if tahap == "mati" or perahu == null:
		return
	if tahap == "intro":
		waktu_intro -= dt
		if waktu_intro <= 0.0:
			tahap = "muara"
			perahu.kunci = false
			kamera.ikuti_perahu(perahu, kamera.global_transform, perahu.yaw + PI, 1.4)
		return
	perahu.masuk = karakter.arah_masuk if (tahap == "muara" or tahap == "laut") else Vector2.ZERO
	karakter.dayung_gas = perahu.rpm
	karakter.kemudi_perahu = perahu.kemudi
	var pos := perahu.global_position
	if tahap == "muara" and Jembatan.jarak_laut(pos.x, pos.z) > JARAK_KELUAR:
		tahap = "laut"
		perahu.laut = true
		if suara != null:
			suara.bunyi("gerbang", -6.0, 0.9)
		if layar != null:
			layar.umumkan("Laut lepas!", "Ombak makin besar di tengah laut. Ikuti pelampung merah putih menuju menara suar Pulau Misteri.", 5.0)
	amp = lerpf(amp, _amp_sasaran(), 1.0 - exp(-0.8 * dt))
	perahu.ombak = amp
	if tahap == "laut" or tahap == "muara":
		_periksa_kotak(pos)
		if not simpan_tengah and kemajuan() > 0.5:
			simpan_tengah = true
			cadangan = {"pos": pos, "yaw": perahu.yaw}
			perahu.lambung = minf(perahu.lambung + 25.0, Perahu.LAMBUNG_PENUH)
			if layar != null:
				layar.umumkan("Setengah perjalanan", "Titik ulang tersimpan. Lambung diperbaiki +25.", 3.0)
		var dekat := sisa_jarak() < 10.0 and perahu.kecepatan.length() < 5.5
		if dekat != bisa_merapat:
			bisa_merapat = dekat
			layar.atur_aksi("MERAPAT" if dekat else "")
	if hud != null:
		hud.sisa_jarak = sisa_jarak()
		hud.lambung = perahu.lambung
		hud.turbo = perahu.waktu_turbo
		hud.turbo_maks = LAMA_TURBO
	if kamera != null and kamera.perahu == perahu:
		var f := clampf(amp / AMP_MAKS, 0.0, 1.0)
		kamera.tambah_jarak = lerpf(kamera.tambah_jarak, 3.2 * f, 1.0 - exp(-0.6 * dt))
		kamera.tambah_sudut = lerpf(kamera.tambah_sudut, 0.07 * f, 1.0 - exp(-0.6 * dt))
	_lumba(dt)

func _process(_dt: float) -> void:
	if perahu == null:
		return
	ombak.ikuti(perahu.global_position, perahu.waktu, amp)
	var pb := perahu.global_position
	for b in pelampung:
		var y := _tinggi_tampak(b.position.x, b.position.z, pb)
		b.position.y = pulau.y_laut + y - 0.1
		b.rotation.z = sin(perahu.waktu * 1.3 + b.position.x) * 0.12 * clampf(amp, 0.2, 1.0)
	for kp in kotak:
		kp.position.y = pulau.y_laut + _tinggi_tampak(kp.position.x, kp.position.z, pb)
	if tahap == "muara" or tahap == "laut":
		layar.tujuan("Tujuan: menara suar Pulau Misteri  ·  %d m" % int(sisa_jarak()))

func _tinggi_tampak(x: float, z: float, pb: Vector3) -> float:
	var jarak := Vector2(x - pb.x, z - pb.z).length()
	var pudar := 1.0 - smoothstep(OmbakLaut.UKURAN * 0.25, OmbakLaut.UKURAN * 0.485, jarak)
	return OmbakLaut.ANGKAT + OmbakLaut.tinggi(x, z, perahu.waktu, amp * pudar)

func _periksa_kotak(pos: Vector3) -> void:
	if menunggu_kuis:
		return
	for kp in kotak:
		if kp.kena(pos):
			kp.ambil()
			if suara != null:
				suara.bunyi("kotak_pecah", -4.0)
			var s := _ambil_soal()
			if s.is_empty():
				perahu.beri_turbo(LAMA_TURBO)
				return
			menunggu_kuis = true
			panel.tampil(s, "Kuis Laut · Jawab benar untuk TURBO")
			return

func _saat_dijawab(hasil: bool) -> void:
	if not menunggu_kuis:
		return
	menunggu_kuis = false
	if hasil:
		benar += 1
		perahu.beri_turbo(LAMA_TURBO)
		karakter.reaksi("gembira", 1.5)
		if petualangan != null:
			petualangan.tambah_xp(XP_BENAR)
			layar.xp(petualangan.xp)
		if suara != null:
			suara.bunyi("boost", -3.0)
			suara.bunyi("suara_yey", -6.0, 1.0, "Suara")
	else:
		salah += 1
		perahu.kecepatan *= 0.45
		karakter.reaksi("kecewa", 1.5)
		if suara != null:
			suara.bunyi("lambat", -5.0)

func _saat_menabrak(kuat: float) -> void:
	if kamera != null:
		kamera.guncang(kuat)
	if suara != null and kuat > 0.1:
		suara.bunyi("benturan", lerpf(-16.0, -3.0, kuat), randf_range(0.8, 0.95))
	if kuat > 0.4:
		karakter.reaksi("terkejut", 0.8)

func _saat_rusak(jumlah: float) -> void:
	if hud != null and jumlah >= 5.0:
		hud.kena()
		if suara != null and jumlah >= 15.0:
			suara.bunyi("suara_aduh", -4.0, randf_range(0.95, 1.05), "Suara")
		if layar != null and jumlah >= 15.0 and pulau.kutub(perahu.global_position.x, perahu.global_position.z).z < 1.6:
			layar.umumkan("Awas karang!", "Terumbu karang di sekitar pulau bisa merusak lambung. Masuk lewat jalur pelampung di depan dermaga.", 3.0)

func _saat_mulai_tenggelam() -> void:
	tahap = "karam"
	layar.atur_aksi("")
	bisa_merapat = false
	karakter.reaksi("kecewa", 3.0)
	if suara != null:
		suara.bunyi("tenggelam", -2.0)
		suara.bunyi("suara_yah", -4.0, 1.0, "Suara")
	if layar != null:
		layar.umumkan("Perahu tenggelam!", "Kamu kembali ke titik ulang terakhir.", 3.0)

func _saat_tersangkut() -> void:
	if tahap != "muara" and tahap != "laut":
		return
	if layar != null:
		layar.umumkan("Perahu tersangkut", "Perahu dikembalikan ke jalur aman. Lanjutkan berlayar ke menara suar.", 3.0)
	var f := clampf(kemajuan(), 0.0, 0.97)
	var q := awal_laut.lerp(pulau.tambat, f)
	q.y = perahu.air_y
	var arah := pulau.tambat - q
	var lama := cadangan
	cadangan = {"pos": q, "yaw": atan2(arah.x, arah.z)}
	var lambung := perahu.lambung
	await _saat_karam()
	cadangan = lama
	if perahu != null:
		perahu.lambung = lambung

func _saat_karam() -> void:
	var tw := create_tween()
	tw.tween_method(layar.gelap, 0.0, 1.0, 0.45)
	await tw.finished
	if tahap == "mati":
		return
	var pos: Vector3 = cadangan["pos"]
	perahu.pulihkan(pos, float(cadangan["yaw"]))
	perahu.laut = Jembatan.jarak_laut(pos.x, pos.z) > JARAK_KELUAR
	tahap = "laut" if perahu.laut else "muara"
	amp = _amp_sasaran()
	var tw2 := create_tween()
	tw2.tween_method(layar.gelap, 1.0, 0.0, 0.5)

func _saat_aksi() -> void:
	if not bisa_merapat or tahap != "laut":
		return
	_merapat()

func _merapat() -> void:
	tahap = "merapat"
	bisa_merapat = false
	layar.atur_aksi("")
	layar.tujuan("")
	perahu.dikemudi = false
	perahu.tambat = pulau.tambat
	perahu.tambat_yaw = pulau.tambat_yaw
	if suara != null:
		suara.bunyi("gerbang", -6.0, 1.1)
	await get_tree().create_timer(1.6).timeout
	if tahap != "merapat":
		return
	tahap = "selesai"
	hud.visible = false
	perahu.mesin_aktif = false
	var hadap := atan2(-pulau.arah_dermaga.x, -pulau.arah_dermaga.z)
	karakter.turun_dari(pulau.turun, hadap)
	karakter.batas = pulau.batasi
	karakter.lantai_y = pulau.y_laut - 4.0
	karakter.ekspresi = "santai"
	karakter.reaksi("gembira", 2.5)
	kamera.lepas_kendaraan()
	kamera.ikuti(karakter, kamera.global_transform, atan2(pulau.arah_dermaga.x, pulau.arah_dermaga.z), 1.3)
	layar.tanpa_lompat = false
	var xp := XP_SAMPAI
	if petualangan != null:
		petualangan.tambah_xp(xp)
		petualangan.capai("laut")
		layar.xp(petualangan.xp)
	if suara != null:
		suara.bunyi("selesai", -4.0)
		suara.bunyi("suara_yey", -4.0, 1.0, "Suara")
	selesai.emit()

func _lumba(dt: float) -> void:
	var v := perahu.kecepatan
	v.y = 0.0
	for d in lumba:
		var node: Node3D = d["node"]
		if bool(d["aktif"]):
			d["t"] = float(d["t"]) + dt
			var f := float(d["t"]) / float(d["lama"])
			if f >= 1.0:
				d["aktif"] = false
				node.visible = false
				_percik_lumba(d, d["b"])
				continue
			var a: Vector3 = d["a"]
			var b: Vector3 = d["b"]
			var p := a.lerp(b, f) + Vector3.UP * (sin(PI * f) * 2.3 - 0.4)
			var turun := cos(PI * f) * 2.3 * PI / float(d["lama"])
			var datar := (b - a) / float(d["lama"])
			var arah := Vector3(datar.x, turun, datar.z).normalized()
			node.global_transform = Transform3D(Basis.looking_at(-arah, Vector3.UP), p)
			continue
		d["tunggu"] = float(d["tunggu"]) - dt
		if float(d["tunggu"]) > 0.0 or tahap != "laut" or v.length() < 3.0 or amp < 0.4:
			continue
		var fwd := perahu.maju()
		var kn := fwd.cross(Vector3.UP).normalized()
		var sisi := -1.0 if randf() < 0.5 else 1.0
		var a := perahu.global_position + fwd * randf_range(10.0, 20.0) + kn * sisi * randf_range(6.0, 11.0)
		a.y = pulau.y_laut
		var b := a + fwd * (v.length() * 1.2 + 3.0)
		if pulau.kutub(b.x, b.z).z < 1.15:
			d["tunggu"] = 2.0
			continue
		d["a"] = a
		d["b"] = b
		d["t"] = 0.0
		d["lama"] = 1.2
		d["aktif"] = true
		d["tunggu"] = randf_range(9.0, 16.0)
		node.visible = true
		lumba_muncul += 1
		_percik_lumba(d, a)
		if not umum_lumba and layar != null:
			umum_lumba = true
			layar.umumkan("Lumba-lumba!", "Sekawanan lumba-lumba ikut melaju di samping perahumu. Lumba-lumba bernapas dengan paru-paru, jadi sering muncul ke permukaan.", 4.5)

func _percik_lumba(d: Dictionary, p: Vector3) -> void:
	var c: CPUParticles3D = d["cip"]
	c.global_position = p + Vector3.UP * 0.2
	c.restart()
	c.emitting = true
	if suara != null:
		suara.bunyi_3d("cipratan", p, -6.0, randf_range(0.9, 1.15))
