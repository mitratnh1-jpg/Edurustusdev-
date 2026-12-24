class_name TekaTekiGerbang
extends Node3D

signal terpecahkan

const URUTAN := ["Kamadhatu", "Rupadhatu", "Arupadhatu"]
const ARTI := ["kaki candi", "teras persegi", "teras bundar di puncak"]
const LETAK := [Vector2(2.9, 0.6), Vector2(-2.9, -2.1), Vector2(-2.9, 2.0)]
const JARI := 0.95
const TINGGI := 0.13
const TEKAN := 0.05
const BATU := Color("8b8478")
const BATU_TERANG := Color("a39a89")
const BATU_GELAP := Color("5c564d")
const EMAS := Color("fbbf24")
const REDUP := Color("6f685c")

var jalur: JalurCandi
var pemain: KarakterJalan
var layar: LayarJalan
var suara: AudioManager
var aktif := false
var langkah := 0
var salah := 0
var batu: Array[Dictionary] = []
var diinjak := -1
var pusat := Vector3.ZERO
var badan: StaticBody3D

func bangun(j: JalurCandi) -> void:
	jalur = j
	var r := j.rancangan
	var jalan: PackedVector3Array = r["jalan"]
	var panjang: PackedFloat32Array = r["panjang"]
	var s := (JalurCandi.HALAMAN.x + JalurCandi.HALAMAN.y) / 2.0 * float(r["total"])
	pusat = JalurCandi.titik_garis(jalan, panjang, s)
	var maju := JalurCandi.titik_garis(jalan, panjang, s + 1.0) - JalurCandi.titik_garis(jalan, panjang, s - 1.0)
	maju.y = 0.0
	maju = maju.normalized()
	var sm := maju.cross(Vector3.UP)
	badan = StaticBody3D.new()
	badan.collision_layer = 0
	badan.set_collision_layer_value(6, true)
	badan.collision_mask = 0
	add_child(badan)
	var st := Rakit.baru()
	for i in 3:
		var l: Vector2 = LETAK[i]
		_bangun_batu(st, i, pusat + sm * l.x + maju * l.y, sm * signf(l.x), (sm * signf(l.x) * 0.62 + maju * 0.78).normalized())
	Rakit.pasang(self, st, BahanAlam.batu(0.9))

func _bangun_batu(st: SurfaceTool, i: int, p: Vector3, luar: Vector3, hadap: Vector3) -> void:
	var node := Node3D.new()
	add_child(node)
	node.position = p
	var ubin := Rakit.baru()
	Rakit.putar(ubin, Transform3D.IDENTITY, [Vector2(JARI, -0.1), Vector2(JARI, TINGGI - 0.03), Vector2(JARI - 0.04, TINGGI), Vector2(0.0, TINGGI)], 28, BATU_TERANG)
	Rakit.pasang(node, ubin, BahanAlam.batu(0.9))
	var bahan := StandardMaterial3D.new()
	bahan.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bahan.albedo_color = REDUP
	var hias := Rakit.baru()
	var naik := Transform3D(Basis(), Vector3.UP * (TINGGI + 0.012))
	_cincin(hias, naik, JARI - 0.14, 0.06, 32)
	match i:
		0:
			_bingkai(hias, naik, 0.5, 0.07)
		1:
			for besar: float in [0.54, 0.36, 0.18]:
				_bingkai(hias, naik, besar, 0.055)
		2:
			for besar: float in [0.54, 0.36, 0.18]:
				_cincin(hias, naik, besar, 0.055, 24)
	var mh := Rakit.pasang(node, hias, bahan)
	mh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	Rakit.putar(st, Transform3D(Basis(), p), [Vector2(JARI + 0.2, -0.1), Vector2(JARI + 0.2, 0.05), Vector2(JARI + 0.05, 0.07), Vector2(JARI + 0.03, 0.0)], 28, BATU_GELAP)
	var segi := PackedVector3Array()
	var puncak := Vector3.UP * (TINGGI - TEKAN)
	for k in 24:
		var da := Vector3(cos(TAU * float(k) / 24.0), 0, sin(TAU * float(k) / 24.0))
		var db := Vector3(cos(TAU * float(k + 1) / 24.0), 0, sin(TAU * float(k + 1) / 24.0))
		var luar_a := p + da * (JARI + 0.2)
		var luar_b := p + db * (JARI + 0.2)
		var dalam_a := p + da * (JARI - 0.02) + puncak
		var dalam_b := p + db * (JARI - 0.02) + puncak
		segi.append_array([luar_a, dalam_a, luar_b, luar_b, dalam_a, dalam_b, dalam_a, p + puncak, dalam_b])
	var alas := CollisionShape3D.new()
	var bentuk := ConcavePolygonShape3D.new()
	bentuk.set_faces(segi)
	bentuk.backface_collision = true
	alas.shape = bentuk
	badan.add_child(alas)
	var tugu := p + luar * 1.28
	var b := Basis(Vector3.UP.cross(-hadap), Vector3.UP, -hadap)
	Rakit.kotak_halus(st, Transform3D(b, tugu + Vector3.UP * 0.3), Vector3(1.5, 0.66, 0.5), BATU, 0.05, 2)
	Rakit.kotak_halus(st, Transform3D(b, tugu + Vector3.UP * 0.66), Vector3(1.62, 0.12, 0.62), BATU_TERANG, 0.04, 2)
	_miniatur(st, i, Transform3D(b, tugu + Vector3.UP * 0.72))
	var cs := CollisionShape3D.new()
	var kb := BoxShape3D.new()
	kb.size = Vector3(1.62, 1.5, 0.62)
	cs.shape = kb
	cs.transform = Transform3D(b, tugu + Vector3.UP * 0.75)
	badan.add_child(cs)
	var l := Label3D.new()
	l.text = URUTAN[i]
	l.font_size = 56
	l.pixel_size = 0.0054
	l.outline_size = 10
	l.modulate = Color("fff7e0")
	l.outline_modulate = Color("2b1c10")
	l.position = tugu - hadap * 0.262 + Vector3.UP * 0.33
	l.basis = b
	l.visibility_range_end = 45.0
	add_child(l)
	batu.append({"node": node, "bahan": bahan, "pos": p, "y": p.y, "nyala": false})

func _miniatur(st: SurfaceTool, i: int, t: Transform3D) -> void:
	var cerah := Color("c9b98f")
	var pudar := Color("8b8478")
	var y := 0.0
	for k in 3:
		var w := 0.92 - 0.22 * float(k)
		var warna := cerah if (i == 0 and k == 0) or (i == 1 and k > 0) else pudar
		Rakit.kotak(st, t * Transform3D(Basis(), Vector3(0, y + 0.08, 0)), Vector3(w, 0.16, w * 0.5), warna)
		y += 0.16
	Rakit.putar(st, t * Transform3D(Basis(), Vector3(0, y, 0)), [Vector2(0.17, 0), Vector2(0.18, 0.08), Vector2(0.13, 0.17), Vector2(0.03, 0.21), Vector2(0.02, 0.34), Vector2(0, 0.35)], 12, cerah if i == 2 else pudar)

func _cincin(st: SurfaceTool, t: Transform3D, jari: float, tebal: float, sisi: int) -> void:
	for k in sisi:
		var a := TAU * float(k) / float(sisi)
		var b := TAU * float(k + 1) / float(sisi)
		var da := Vector3(cos(a), 0, sin(a))
		var db := Vector3(cos(b), 0, sin(b))
		Rakit.segi4(st, t * (da * (jari - tebal)), t * (da * jari), t * (db * jari), t * (db * (jari - tebal)), Vector3.UP, Color.WHITE)

func _bingkai(st: SurfaceTool, t: Transform3D, w: float, tebal: float) -> void:
	for k in 4:
		var b := t * Transform3D(Basis(Vector3.UP, PI / 2.0 * float(k)), Vector3.ZERO)
		Rakit.segi4(st, b * Vector3(-w, 0, w - tebal), b * Vector3(w, 0, w - tebal), b * Vector3(w, 0, w), b * Vector3(-w, 0, w), Vector3.UP, Color.WHITE)

func mulai(k: KarakterJalan, ly: LayarJalan, sr: AudioManager) -> void:
	pemain = k
	layar = ly
	suara = sr
	langkah = 0
	salah = 0
	diinjak = -1
	aktif = true
	for d in batu:
		_nyala(d, false)
	jalur.atur_pintu(false, 0.0)

func berhenti() -> void:
	aktif = false
	pemain = null
	layar = null

func di_halaman(pos: Vector3) -> bool:
	return Vector2(pos.x - pusat.x, pos.z - pusat.z).length() < 6.5

func teks_tujuan() -> String:
	return JalurEkspedisi.kata("Teka-teki gerbang: injak batu dari kaki ke puncak candi", "Teka-teki gerbang: injak batu sesuai tingkat candi", "Teka-teki gerbang: temukan urutan tiga batu") + "  ·  %d dari 3" % langkah

func _nyala(d: Dictionary, ya: bool) -> void:
	d["nyala"] = ya
	(d["bahan"] as StandardMaterial3D).albedo_color = EMAS if ya else REDUP

func _physics_process(dt: float) -> void:
	for i in batu.size():
		var d := batu[i]
		var turun := TEKAN if d["nyala"] or i == diinjak else 0.0
		var node: Node3D = d["node"]
		node.position.y = move_toward(node.position.y, float(d["y"]) - turun, dt * 0.5)
	if not aktif or pemain == null:
		return
	var pos := pemain.global_position
	var kena := -1
	if pemain.is_on_floor():
		for i in batu.size():
			var p: Vector3 = batu[i]["pos"]
			if Vector2(pos.x - p.x, pos.z - p.z).length() < JARI - 0.1:
				kena = i
	if kena == diinjak:
		return
	diinjak = kena
	if kena >= 0:
		_injak(kena)

func _injak(i: int) -> void:
	if batu[i]["nyala"]:
		return
	if i == langkah:
		_nyala(batu[i], true)
		langkah += 1
		if suara != null:
			suara.bunyi("benar", -6.0, 0.85 + 0.15 * float(langkah))
		if langkah < 3:
			if layar != null:
				layar.umumkan("%s: %s" % [URUTAN[i], ARTI[i]], JalurEkspedisi.kata("Benar. Berikutnya: %s, %s." % [URUTAN[langkah], ARTI[langkah]], "Benar. Cari tingkat berikutnya, satu langkah lebih tinggi.", "Benar. Cari batu berikutnya."), 3.2)
			return
		aktif = false
		if suara != null:
			suara.bunyi("gerbang", -4.0)
		if layar != null:
			layar.umumkan("Gerbang terbuka!", "Kamadhatu, Rupadhatu, Arupadhatu: tiga tingkat Borobudur dari kaki sampai puncak.", 4.5)
		pemain.reaksi("gembira", 2.0)
		jalur.atur_pintu(true)
		terpecahkan.emit()
		return
	salah += 1
	for d in batu:
		_nyala(d, false)
	langkah = 0
	if suara != null:
		suara.bunyi("salah", -8.0)
	if layar == null:
		return
	layar.pemandu.gagal()
	if JalurEkspedisi.kini == JalurEkspedisi.PENAKLUK:
		layar.umumkan("Belum tepat, coba lagi", "Amati bagian candi yang menyala di tiap batu.", 4.0)
	elif salah == 1 and JalurEkspedisi.kini != JalurEkspedisi.PEMANDU:
		layar.umumkan("Belum tepat, coba lagi", "Bayangkan kamu mendaki candi: mulai dari kaki, lalu naik sampai puncak.", 4.0)
	else:
		layar.umumkan("Petunjuk urutan", "Kamadhatu di kaki, Rupadhatu di teras persegi, Arupadhatu di puncak.", 5.0)
