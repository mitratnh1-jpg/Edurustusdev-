extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var batu_ke := 0
var mulai_s := 0.0
var xp_awal := 0
var catatan_s := 0.0
var lompat_jeda := 0.0
var sudah_jatuh := false
var jatuh_lalu := 0

func _initialize() -> void:
	for berkas: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(berkas):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(berkas))
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _stik(arah: Vector3, kuat := 1.0) -> void:
	var k: KarakterJalan = main.karakter
	arah.y = 0.0
	if arah.length() < 0.001 or kuat <= 0.0:
		main.layar.stik_arah = Vector2.ZERO
		return
	arah = arah.normalized()
	var yaw: float = k.yaw_kamera
	var depan := Vector3(-sin(yaw), 0, -cos(yaw))
	var kanan := Vector3(cos(yaw), 0, -sin(yaw))
	main.layar.stik_arah = Vector2(arah.dot(kanan), -arah.dot(depan)) * kuat

func _batu(r: RintanganJalan, i: int) -> Vector3:
	var u: float = RintanganJalan.BATU_PARIT[i]
	var s := r.parit.x + u
	var maju := r.arah(s)
	var p := r.titik(s) + maju.cross(Vector3.UP) * float(RintanganJalan.GESER_BATU[i])
	p.y = r.y_tanah + RintanganJalan.TINGGI_BATU
	return p

func _jawab_kuis(r: RintanganJalan) -> void:
	var pn: PanelKuis = r.panel
	if pn == null or not pn.visible:
		return
	if pn.aktif:
		pn._pilih(int(pn.soal["benar"]))
	pn._lanjut()

func _pandu(r: RintanganJalan, dt: float) -> void:
	var k: KarakterJalan = main.karakter
	var pos := k.global_position
	var s := r.jarak_jalan(pos).x
	lompat_jeda = maxf(lompat_jeda - dt, 0.0)
	var rencana := RintanganJalan.rencana()
	var di_lantai := k.is_on_floor()
	if r.jatuh_air != jatuh_lalu:
		if OS.get_environment("DEBUG_BATU") != "":
			print("JATUH batu_ke=", batu_ke, " pos=", pos, " s=", s)
		jatuh_lalu = r.jatuh_air
		batu_ke = 0
	if s > r.parit.x - 2.5 and batu_ke < RintanganJalan.BATU_PARIT.size():
		var t := _batu(r, batu_ke)
		var d := Vector2(t.x - pos.x, t.z - pos.z).length()
		if di_lantai and pos.y > r.y_tanah + 0.4 and d < 0.5:
			batu_ke += 1
			_stik(Vector3.ZERO, 0.0)
			return
		if not di_lantai:
			_stik(t - pos, 0.0 if d < 0.35 else clampf(d / 1.5, 0.25, 1.0))
			return
		if d < 2.2 and d > 0.6 and lompat_jeda <= 0.0:
			k.minta_lompat = true
			lompat_jeda = 0.4
		_stik(t - pos, clampf(d / 2.0, 0.3, 0.75))
		return
	for g: Dictionary in r.guling:
		var sela: float = float(g["s"]) - s
		if sela > 1.5 and sela < 2.6 and g.get("bergulir", false) and float(g["l"]) > -6.5 and float(g["l"]) < 2.4:
			_stik(Vector3.ZERO, 0.0)
			return
	if r.teka.aktif and s > JalurCandi.HALAMAN.x * r.total:
		_stik((r.teka.batu[r.teka.langkah]["pos"] as Vector3) - pos, 0.7)
		return
	var tujuan := r.titik(s + 3.0)
	if s > r.parit.x - 2.5 and s < r.parit.y + 0.5 and batu_ke >= RintanganJalan.BATU_PARIT.size():
		tujuan = r.titik(r.parit.y + 2.0)
		if di_lantai and lompat_jeda <= 0.0:
			k.minta_lompat = true
			lompat_jeda = 0.4
	_stik(tujuan - pos)
	if not di_lantai or lompat_jeda > 0.0:
		return
	for f: float in rencana["kayu"]:
		var jarak: float = f * r.total - s
		if jarak > 0.2 and jarak < 1.5:
			k.minta_lompat = true
			lompat_jeda = 0.3
	for p in r.palang:
		var pusat: Vector3 = p["pusat"]
		if Vector2(pos.x - pusat.x, pos.z - pusat.z).length() < 2.6:
			k.minta_lompat = true
			lompat_jeda = 0.05

func _uji_sentuh_lompat() -> void:
	var ly: LayarJalan = main.layar
	var kam: KameraJalan = main.kamera_jalan
	var yaw0 := kam.yaw
	var pitch0 := kam.pitch
	var tombol := ly.posisi_lompat()
	var t := InputEventScreenTouch.new()
	t.index = 0
	t.position = tombol
	t.pressed = true
	ly._input(t)
	var mb := InputEventMouseButton.new()
	mb.device = InputEvent.DEVICE_ID_EMULATION
	mb.button_index = MOUSE_BUTTON_LEFT
	mb.position = tombol
	mb.pressed = true
	ly._input(mb)
	var mm := InputEventMouseMotion.new()
	mm.device = InputEvent.DEVICE_ID_EMULATION
	mm.position = tombol
	mm.relative = Vector2(900, 420)
	ly._input(mm)
	var mb2 := InputEventMouseButton.new()
	mb2.button_index = MOUSE_BUTTON_LEFT
	mb2.position = tombol
	mb2.pressed = true
	ly._input(mb2)
	var mm2 := InputEventMouseMotion.new()
	mm2.relative = Vector2(900, 420)
	ly._input(mm2)
	cek(main.karakter.minta_lompat, "sentuhan tombol LOMPAT memicu lompat")
	cek(absf(kam.yaw - yaw0) < 0.001 and absf(kam.pitch - pitch0) < 0.001, "tombol LOMPAT tidak memutar kamera lewat mouse tiruan (yaw %.2f→%.2f, pitch %.2f→%.2f)" % [yaw0, kam.yaw, pitch0, kam.pitch])
	t.pressed = false
	ly._input(t)
	main.karakter.minta_lompat = false
	var g := InputEventScreenTouch.new()
	g.index = 1
	g.position = Vector2(ly.get_viewport().get_visible_rect().size.x * 0.7, 300)
	g.pressed = true
	ly._input(g)
	var gd := InputEventScreenDrag.new()
	gd.index = 1
	gd.position = g.position + Vector2(0, 600)
	ly._input(gd)
	cek(kam.pitch - pitch0 < 0.15, "geser kamera yang terlalu cepat dibatasi (pitch %.2f→%.2f)" % [pitch0, kam.pitch])
	g.pressed = false
	ly._input(g)
	kam.yaw = yaw0
	kam.pitch = pitch0
	kam.tunda_ikut = 0.0

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 3:
		main.intro_aktif = false
		main.menu.kuis_aktif = false
		main.mulai_balapan("rutu")
		var r: RintanganJalan = main.rintangan
		var rencana := RintanganJalan.rencana()
		cek(r != null and r.total > 60.0, "jalur setapak cukup panjang untuk rintangan (%.0f m)" % r.total)
		var puncak := KarakterJalan.LOMPAT * KarakterJalan.LOMPAT / (2.0 * KarakterJalan.GRAVITASI)
		cek(puncak > RintanganJalan.TINGGI_KAYU + 0.4, "lompatan (%.2f m) cukup tinggi untuk batang kayu" % puncak)
		cek(puncak > RintanganJalan.TINGGI_PALANG + 0.5, "lompatan cukup tinggi untuk palang berputar")
		var terjauh := 0.0
		for i in RintanganJalan.BATU_PARIT.size() - 1:
			terjauh = maxf(terjauh, _batu(r, i).distance_to(_batu(r, i + 1)))
		var udara := 2.0 * KarakterJalan.LOMPAT / KarakterJalan.GRAVITASI
		cek(terjauh < KarakterJalan.LARI * udara * 0.75, "jarak antarbatu (%.2f m) terjangkau satu lompatan" % terjauh)
		cek(r.kotak.size() == (rencana["kotak"] as Array).size(), "ada %d kotak pertanyaan di jalur" % r.kotak.size())
		cek(r.palang.size() == 2 and r.parit.y > r.parit.x, "palang berputar dan parit air terpasang")
	if frame == 40:
		main.mulai_petualangan()
		if OS.get_environment("DEBUG_BATU") != "":
			main.rintangan.kena_rintangan.connect(func(j: String) -> void:
				var kk: KarakterJalan = main.karakter
				print("KENA ", j, " batu_ke=", batu_ke, " y=", snappedf(kk.global_position.y - main.rintangan.y_tanah, 0.01), " s=", snappedf(main.rintangan.jarak_jalan(kk.global_position).x - main.rintangan.parit.x, 0.01), " lantai=", kk.is_on_floor(), " batu0=", _batu(main.rintangan, 0) - kk.global_position))
	var k: KarakterJalan = main.karakter
	if k == null or not k.is_physics_processing():
		return false
	var r: RintanganJalan = main.rintangan
	waktu += dt
	match tahap:
		0:
			cek(r.aktif, "rintangan aktif saat berjalan ke gerbang")
			var s_kayu: float = RintanganJalan.rencana()["kayu"][0] * r.total
			var p := r.titik(s_kayu - 3.0)
			p.y += 0.3
			var maju := r.arah(s_kayu)
			k.tempatkan(p, atan2(maju.x, maju.z))
			catatan_s = s_kayu
			tahap = 1
			waktu = 0.0
		1:
			_stik(r.titik(catatan_s + 3.0) - k.global_position)
			if waktu > 2.5:
				cek(r.jarak_jalan(k.global_position).x < catatan_s, "batang kayu menghalangi tanpa melompat")
				var p := r.titik((r.parit.x + r.parit.y) / 2.0)
				p.y = r.y_tanah + 0.4
				k.tempatkan(p, 0.0)
				tahap = 2
				waktu = 0.0
		2:
			_stik(Vector3.ZERO, 0.0)
			if r.jatuh_air > 0 and not sudah_jatuh:
				sudah_jatuh = true
			if waktu > 1.6:
				cek(sudah_jatuh, "menginjak air memicu cipratan dan jatuh")
				cek(r.jarak_jalan(k.global_position).x < r.parit.x, "pemain kembali ke tepi parit setelah jatuh")
				cek(not k.terkunci, "kontrol kembali setelah jatuh ke air")
				var awal: Vector3 = main.jalur.titik_turun()
				var p := r.titik(0.5)
				p.y += 0.3
				var maju := r.arah(0.5)
				k.tempatkan(p, atan2(maju.x, maju.z))
				r.jatuh_air = 0
				r.kena_palang = 0
				xp_awal = main.petualangan.xp
				_uji_sentuh_lompat()
				tahap = 3
				waktu = 0.0
				batu_ke = 0
		3:
			_jawab_kuis(r)
			if r.sibuk:
				_stik(Vector3.ZERO, 0.0)
				return false
			_pandu(r, dt)
			if main.jalur.sudah_sampai or waktu > 140.0:
				print("INFO waktu=%.1f jatuh_air=%d kena_palang=%d kotak=%d" % [waktu, r.jatuh_air, r.kena_palang, r.kotak_dibuka])
				cek(main.jalur.sudah_sampai, "pemain melewati semua rintangan sampai gerbang (%.1f s)" % waktu)
				cek(r.kotak_dibuka == r.kotak.size(), "semua kotak pertanyaan terbuka (%d)" % r.kotak_dibuka)
				cek(r.kena_guling == 0, "kayu bergulir bisa dilewati dengan menunggu")
				cek(main.jalur.terbuka and r.teka.langkah == 3, "gerbang terbuka setelah tiga batu diinjak berurutan")
				cek(r.jatuh_air <= 1, "batu loncatan bisa dilalui tanpa jatuh berulang")
				cek(main.petualangan.xp >= xp_awal + 100, "XP kotak pertanyaan bertambah")
				cek(not r.aktif, "rintangan berhenti setelah gerbang")
				print("SELESAI gagal=%d" % gagal)
				return true
	return false
