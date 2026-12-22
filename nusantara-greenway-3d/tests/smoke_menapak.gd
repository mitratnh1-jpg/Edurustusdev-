extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var ban: Array[float] = []
var kaki: Array[float] = []
var tumpu: Array[float] = []
var tangga: Array[float] = []
var tahap := 0
var mulai := 0
var tinggi: Array[float] = []
var lompat_awal := 0.0

func _initialize() -> void:
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _tanah(p: Vector3) -> Dictionary:
	var q := PhysicsRayQueryParameters3D.create(p + Vector3.UP * 0.6, p + Vector3.DOWN * 2.0, KarakterJalan.MASKER_PIJAK)
	return main.get_world_3d().direct_space_state.intersect_ray(q)

func _persen(a: Array[float], f: float) -> float:
	if a.is_empty():
		return INF
	return a[clampi(int(float(a.size()) * f), 0, a.size() - 1)]

func _ukur_ban() -> void:
	for k: KartController in main.karts:
		if k.kecepatan < 2.0 or k.lama_udara > 0.05:
			continue
		var m: KartModel = (k.visual as KartRig).model
		for w in m.roda.size():
			var h := _tanah(m.roda[w].global_position)
			if not h.is_empty():
				ban.append((m.roda[w].global_position - (h["position"] as Vector3)).dot(h["normal"]) - m.jari_roda[w] * 0.95 * 1.12)

func _ukur_kaki() -> void:
	var k: KarakterJalan = main.karakter
	if not k.is_on_floor() or k.kecepatan_datar() < 1.0 or k.baur_udara > 0.05:
		return
	var rendah := INF
	var sisa := [INF, INF]
	for i in k.kaki.size():
		var c := cos(k.sudut_lutut[i])
		var s := sin(k.sudut_lutut[i])
		for t: Vector3 in [KarakterJalan.TUMIT, KarakterJalan.JARI_KAKI]:
			var y := t.y - KarakterJalan.LUTUT
			var p := k.kaki[i].global_transform * Vector3(0.0, y * c - t.z * s + KarakterJalan.LUTUT, y * s + t.z * c)
			var h := _tanah(p)
			if not h.is_empty():
				rendah = minf(rendah, p.y - k.tinggi_pijakan(h))
				sisa[i] = minf(sisa[i], p.y - k.tinggi_pijakan(h))
	if rendah == INF:
		return
	kaki.append(rendah)
	if k.normal_bayang.y < 0.95:
		tangga.append(rendah)
	elif absf(cos(k.fase)) > 0.8:
		tumpu.append(rendah)
	if OS.get_cmdline_user_args().size() > 0:
		print("%4d y %.2f laju %.1f sisa %.3f %.3f badan %.3f tanah %.3f baur %.2f" % [frame, k.global_position.y, k.kecepatan_datar(), sisa[0], sisa[1], k.turun_badan, k.turun_tanah, k.baur_udara])

func _process(_dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.mulai_balapan("rutu")
		main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
	if frame < 4:
		return false
	if tahap == 0:
		if paused and main.kuis != null:
			main.kuis.panel._pilih(int(main.kuis.panel.soal["benar"]))
			main.kuis.panel._lanjut()
		if frame > 260:
			_ukur_ban()
		if frame > 1100:
			ban.sort()
			cek(ban.size() > 2000, "ban terukur %d kali" % ban.size())
			cek(_persen(ban, 0.99) < 0.03 and _persen(ban, 1.0) < 0.08, "ban tidak melayang (p99 %.1f cm, paling tinggi %.1f cm)" % [_persen(ban, 0.99) * 100.0, _persen(ban, 1.0) * 100.0])
			cek(_persen(ban, 0.01) > -0.03, "ban tidak tenggelam (p1 %.1f cm)" % (_persen(ban, 0.01) * 100.0))
			main.rintangan_aktif = false
			main.mulai_petualangan("candi")
			tahap = 1
			mulai = frame
		return false
	var n := frame - mulai
	var k: KarakterJalan = main.karakter
	if tahap == 1:
		main.layar.stik_arah = Vector2(0.0, -1.0)
		if n > 60:
			_ukur_kaki()
		if n > 420:
			kaki.sort()
			cek(kaki.size() > 200, "kaki terukur %d kali" % kaki.size())
			tumpu.sort()
			tangga.sort()
			cek(_persen(kaki, 0.01) > -0.03, "kaki tidak tenggelam (p1 %.1f cm, p50 %.1f cm)" % [_persen(kaki, 0.01) * 100.0, _persen(kaki, 0.5) * 100.0])
			cek(tangga.size() > 40 and _persen(tangga, 0.02) > -0.04, "kaki pas di anak tangga (n %d, p2 %.1f cm, p95 %.1f cm)" % [tangga.size(), _persen(tangga, 0.02) * 100.0, _persen(tangga, 0.95) * 100.0])
			cek(tumpu.size() > 60 and _persen(tumpu, 0.95) < 0.05, "kaki tumpu menempel tanah (n %d, p95 %.1f cm)" % [tumpu.size(), _persen(tumpu, 0.95) * 100.0])
			cek(_persen(kaki, 1.0) < 0.3, "langkah lari tidak terbang (paling tinggi %.1f cm)" % (_persen(kaki, 1.0) * 100.0))
			tahap = 2
			mulai = frame
			main.layar.stik_arah = Vector2.ZERO
		return false
	if n == 60:
		lompat_awal = k.posisi_tampil().y
		k.minta_lompat = true
	if n > 60:
		tinggi.append(k.posisi_tampil().y - lompat_awal)
	if n == 150:
		var puncak := 0.0
		var sentak := 0.0
		for i in tinggi.size():
			puncak = maxf(puncak, tinggi[i])
			if i > 0:
				sentak = maxf(sentak, absf(tinggi[i] - tinggi[i - 1]))
		cek(puncak > 1.1 and puncak < 2.2, "tinggi lompatan wajar (%.2f m)" % puncak)
		cek(sentak < 0.2, "lompatan tidak tersentak (langkah terbesar %.1f cm)" % (sentak * 100.0))
		cek(absf(tinggi[tinggi.size() - 1]) < 0.05 and absf(k.pegas_lompat) < 0.02, "mendarat dan tubuh kembali tegak")
		print("SELESAI gagal=%d" % gagal)
		return true
	return false
