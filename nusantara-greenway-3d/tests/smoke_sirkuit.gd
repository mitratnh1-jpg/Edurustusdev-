extends SceneTree

const LINTANG_AMAN := TrackBuilder.LEBAR * 0.5 + 0.5
const LAMA_MACET := 5.0
const UJI_LOMPAT := [[0.0, 0.0, false], [0.0, 0.0, true], [5.0, 0.08, true], [-5.0, -0.08, true], [5.0, 0.0, false]]

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var data := {}
var udara := {}
var udara_kini := 0.0
var idx_lepas := -1
var pulih := 0
var tugas: Array = []
var ke := -1
var lama := 0
var hasil_lompat: Array = []

func _initialize() -> void:
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _landai(t: TrackBuilder, i: int) -> float:
	var v := t.titik[(i + 1) % t.jumlah] - t.titik[i]
	return v.y / maxf(Vector2(v.x, v.z).length(), 0.01)

func _jari(t: TrackBuilder, i: int) -> float:
	var a := t.teruskan(posmod(i - 4, t.jumlah))
	var b := t.teruskan((i + 4) % t.jumlah)
	var belok := absf(Vector2(a.x, a.z).angle_to(Vector2(b.x, b.z)))
	return 8.0 * t.jarak[t.jumlah] / float(t.jumlah) / maxf(belok, 0.0001)

func _uji_bentuk() -> void:
	var t: TrackBuilder = main.trek
	var panjang := t.jarak[t.jumlah]
	cek(panjang > 1300.0 and panjang < 1600.0, "satu putaran %.0f m (dulu 868 m)" % panjang)
	var naik := 0.0
	var turun := 0.0
	var sempit := INF
	var tikungan := 0
	var arah := 0
	var rapat := INF
	for i in t.jumlah:
		naik = maxf(naik, _landai(t, i))
		turun = minf(turun, _landai(t, i))
		sempit = minf(sempit, _jari(t, i))
		rapat = maxf(-1.0, minf(rapat, t.titik[i].distance_to(t.titik[(i + 1) % t.jumlah])))
		var a := t.teruskan(posmod(i - 4, t.jumlah))
		var b := t.teruskan((i + 4) % t.jumlah)
		var sisi := int(signf(Vector2(a.x, a.z).angle_to(Vector2(b.x, b.z)))) if _jari(t, i) < 70.0 else 0
		if sisi != 0 and sisi != arah:
			tikungan += 1
		arah = sisi
	cek(tikungan >= 11, "%d tikungan melengkung" % tikungan)
	cek(sempit > 18.0, "tikungan paling sempit berjari-jari %.0f m" % sempit)
	cek(naik > 0.24 and naik < 0.45, "tanjakan paling terjal %.0f%%" % (naik * 100.0))
	cek(turun < -0.3 and turun > -0.5, "turunan paling terjal %.0f%%" % (turun * 100.0))
	var tekuk := 0.0
	for i in t.jumlah:
		var p := t.titik[posmod(i - 1, t.jumlah)]
		var q := t.titik[i]
		var r := t.titik[(i + 1) % t.jumlah]
		tekuk = maxf(tekuk, absf(Vector2(q.x - p.x, q.z - p.z).angle_to(Vector2(r.x - q.x, r.z - q.z))))
	cek(tekuk < deg_to_rad(6.0), "tidak ada sambungan jalan yang menekuk tajam (paling besar %.1f derajat)" % rad_to_deg(tekuk))
	cek(rapat > 0.5, "tidak ada titik lintasan yang berimpit")
	cek(t.bibir.size() == 3 and t.gelombang > 0, "3 lompatan dan 1 jalan bergelombang")
	cek(is_equal_approx(t.tanah_y(), JalurSirkuit.BATAS_BAWAH - 2.5), "ketinggian tanah dunia tetap")
	var terdekat := INF
	for i in range(0, t.jumlah, 2):
		for j in range(i + 45, t.jumlah, 2):
			if t.jumlah - j + i < 45:
				continue
			var p := t.titik[i]
			var q := t.titik[j]
			var tinggi := p if p.y > q.y else q
			var k := i if p.y > q.y else j
			var jarak := Vector2(p.x - q.x, p.z - q.z).length() - 2.0 * (LINTANG_AMAN + 0.7)
			var perlu := t.lebar_lereng(k) * absf(p.y - q.y) / (tinggi.y - t.tanah_y())
			terdekat = minf(terdekat, jarak - perlu)
	cek(terdekat > 3.0, "lereng satu ruas tidak menutup ruas lain (sela %.1f m)" % terdekat)
	var sungai := INF
	var jb: Jembatan = main.lingkungan.jembatan
	for i in range(JalurSirkuit.SAMBUNG, t.jumlah, 2):
		for k in jb.jalur_sungai.size():
			var s := jb.jalur_sungai[k]
			sungai = minf(sungai, Vector2(s.x - t.titik[i].x, s.z - t.titik[i].z).length() - jb.lebar_sungai[k] / 2.0 - LINTANG_AMAN)
	cek(sungai > 10.0, "ruas baru jauh dari sungai (%.0f m)" % sungai)
	var laut := -INF
	for i in range(JalurSirkuit.SAMBUNG, t.jumlah, 2):
		laut = maxf(laut, Jembatan.jarak_laut(t.titik[i].x, t.titik[i].z))
	cek(laut < -40.0, "ruas pantai masih di darat (%.0f m dari air)" % -laut)
	for i: int in KuisBalap.INDEKS_DERET + LajurTurbo.INDEKS:
		var dekat := false
		for b in t.bibir:
			dekat = dekat or (i > int(b["idx"]) and i < int(b["idx"]) + 45)
		cek(not dekat and not (i > t.gelombang and i < t.gelombang + 45), "kotak atau lajur di titik %d tidak berada di tempat mendarat" % i)

func _ruang_bebas() -> void:
	var t: TrackBuilder = main.trek
	var ruang := main.get_world_3d().direct_space_state
	var kena := {}
	for i in range(0, t.jumlah, 2):
		for sisi: float in [-5.5, 0.0, 5.5]:
			var p := t.titik[i] + t.kanan(i) * sisi
			var q := PhysicsRayQueryParameters3D.create(p + Vector3.UP * 5.0, p + Vector3.UP * 0.4, 0xFFFFFFFF & ~2)
			var h := ruang.intersect_ray(q)
			if not h.is_empty():
				kena[i] = str(h["collider"].name)
	cek(kena.is_empty(), "tidak ada benda yang menutup badan jalan %s" % str(kena).left(200))

func _kemudi(k: KartController, idx: int) -> void:
	var t: TrackBuilder = main.trek
	var target := t.titik[(idx + 12) % t.jumlah]
	var maju := Vector3(-sin(k.heading), 0, -cos(k.heading))
	var selisih := clampf((target - k.global_position).normalized().dot(maju.cross(Vector3.UP)) * 2.5, -1.0, 1.0)
	Input.action_press("gas")
	Input.action_release("kemudi_kiri")
	Input.action_release("kemudi_kanan")
	if selisih > 0.0:
		Input.action_press("kemudi_kanan", selisih)
	else:
		Input.action_press("kemudi_kiri", -selisih)

func _pantau(dt: float) -> void:
	var t: TrackBuilder = main.trek
	for p in main.race.pembalap:
		var k: KartController = p.kart
		if p.selesai:
			continue
		if not data.has(p):
			data[p] = {"idx": p.idx, "diam": 0.0, "macet": 0, "lintang": 0.0, "rendah": 0.0, "tempat": -1}
		var d: Dictionary = data[p]
		var i := t.indeks_terdekat(k.global_position, posmod(p.idx - 10, t.jumlah), 60)
		var v := k.global_position - t.titik[i]
		if absf(v.dot(t.kanan(i))) > d["lintang"]:
			d["lintang"] = absf(v.dot(t.kanan(i)))
			d["tempat"] = i
		d["rendah"] = minf(d["rendah"], v.y)
		if p.idx == d["idx"] and not p.selesai:
			d["diam"] += dt
			if d["diam"] > LAMA_MACET:
				d["macet"] += 1
				d["diam"] = 0.0
				print("macet ", p.nama, " di ", p.idx)
		else:
			d["diam"] = 0.0
			d["idx"] = p.idx
	var pemain: KartController = main.kart
	if pemain.jeda_pulih > 0.99:
		pulih += 1
	if pemain.is_on_floor():
		if udara_kini > 0.25:
			var nama := "lain"
			for b in t.bibir:
				if absi(idx_lepas - int(b["idx"])) < 14:
					nama = b["nama"]
			if idx_lepas >= t.gelombang and idx_lepas < t.gelombang + 48:
				nama = "Gelombang"
			udara[nama] = maxf(udara.get(nama, 0.0), udara_kini)
		udara_kini = 0.0
	else:
		if udara_kini == 0.0:
			idx_lepas = main.race.pemain().idx
		udara_kini += dt

func _nilai_balapan() -> void:
	var race: RaceManager = main.race
	print("waktu balapan %.1f s, putaran pemain %s, udara %s" % [race.waktu, str(race.pemain().daftar_putaran), str(udara)])
	for p in race.pembalap:
		var d: Dictionary = data[p]
		print("  %s posisi %d waktu %.1f putaran %s lintang %.1f di %d" % [p.nama, p.posisi, p.waktu_selesai, str(p.daftar_putaran), d["lintang"], d["tempat"]])
		var minimal := race.jumlah_putaran if p == race.pemain() else race.jumlah_putaran - 1
		cek(p.putaran >= minimal, "%s menyelesaikan %d dari %d putaran saat balapan ditutup" % [p.nama, p.putaran, race.jumlah_putaran])
		cek(d["macet"] == 0, "%s tidak pernah macet" % p.nama)
		cek(d["lintang"] < LINTANG_AMAN + 0.2, "%s tidak keluar jalan (%.1f m)" % [p.nama, d["lintang"]])
		cek(d["rendah"] > -1.2, "%s tidak menembus jalan (%.1f m)" % [p.nama, d["rendah"]])
	cek(pulih == 0, "pemain tidak perlu dipulihkan")
	for b in main.trek.bibir:
		cek(float(udara.get(b["nama"], 0.0)) > 0.4, "%s membuat kart melayang %.2f detik" % [b["nama"], udara.get(b["nama"], 0.0)])
	cek(float(udara.get("Gelombang", 0.0)) > 0.25, "jalan bergelombang membuat kart melayang %.2f detik" % udara.get("Gelombang", 0.0))
	cek(race.waktu > 150.0 and race.waktu < 300.0, "lama balapan %.0f detik" % race.waktu)

func _mulai_lompat() -> void:
	ke += 1
	lama = 0
	if ke >= tugas.size():
		_nilai_lompat()
		return
	var t: TrackBuilder = main.trek
	var u: Array = tugas[ke]
	var i: int = int(u[0]["idx"]) - 26
	var maju := t.teruskan(i)
	var k: KartController = main.kart
	k.tempatkan(Transform3D(Basis(), t.titik[i] + t.kanan(i) * float(u[1][0]) + Vector3.UP * 0.4), atan2(-maju.x, -maju.z) - float(u[1][1]))
	k.kecepatan = k.stats.boost_kecepatan if u[1][2] else k.stats.kecepatan_maks
	k.velocity = maju * k.kecepatan
	hasil_lompat.append({"lintang": 0.0, "rendah": 0.0, "tinggi": 0.0, "udara": 0.0, "maju": 0, "miring": 0.0})

func _uji_lompat() -> void:
	var t: TrackBuilder = main.trek
	var u: Array = tugas[ke]
	var h: Dictionary = hasil_lompat[ke]
	var k: KartController = main.kart
	k.ai = null
	k.waktu_boost = 1.0 if u[1][2] else 0.0
	lama += 1
	var i := t.indeks_terdekat(k.global_position, int(u[0]["idx"]) - 40, 160)
	_kemudi(k, i)
	var v := k.global_position - t.titik[i]
	h["lintang"] = maxf(h["lintang"], absf(v.dot(t.kanan(i))))
	h["rendah"] = minf(h["rendah"], v.y)
	h["tinggi"] = maxf(h["tinggi"], v.y)
	h["maju"] = i - int(u[0]["idx"])
	if not k.is_on_floor():
		h["udara"] += 1.0 / 60.0
	if lama > 60 * 9 or i > int(u[0]["idx"]) + 70:
		_mulai_lompat()

func _nilai_lompat() -> void:
	for n in tugas.size():
		var u: Array = tugas[n]
		var h: Dictionary = hasil_lompat[n]
		var nama := "%s sisi %.0f serong %.2f%s" % [u[0]["nama"], u[1][0], u[1][1], " bertenaga" if u[1][2] else ""]
		cek(h["maju"] > 60 and h["lintang"] < LINTANG_AMAN + 0.2 and h["rendah"] > -1.2, "%s mendarat di jalan (melayang %.2f s, tinggi %.1f m, lintang %.1f m, sampai %d)" % [nama, h["udara"], h["tinggi"], h["lintang"], h["maju"]])
	tahap = 1
	main.mulai_balapan("rutu")

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		return false
	if main.race == null or main.kart == null:
		return false
	if frame == 60:
		_uji_bentuk()
		_ruang_bebas()
	if main.race.tahap == RaceManager.Tahap.HITUNG_MUNDUR:
		_kemudi(main.kart, main.race.pemain().idx)
		return false
	if tahap == 0:
		if tugas.is_empty():
			for b in main.trek.bibir:
				for v in UJI_LOMPAT:
					tugas.append([b, v])
			_mulai_lompat()
		elif ke < tugas.size():
			_uji_lompat()
		return false
	_kemudi(main.kart, main.race.pemain().idx)
	if main.race.tahap == RaceManager.Tahap.BERJALAN:
		_pantau(dt)
	if main.race.tahap == RaceManager.Tahap.SELESAI or main.race.waktu > 420.0:
		_nilai_balapan()
		print("SELESAI gagal=%d" % gagal)
		quit(1 if gagal > 0 else 0)
		return true
	return false
