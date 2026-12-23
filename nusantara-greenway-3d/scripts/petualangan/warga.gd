class_name Warga
extends Node3D

const FOLDER := "res://assets/models/warga/"
const SKALA := 0.9
const LANGKAH := 0.48
const DEKAT := 9.0
const SEDANG := 20.0
const JAUH := 38.0
const RINGAN := 0.3
const ORANG := {
	"kepala": {"nama": "Kepala Kampung", "tubuh": "arka", "baju": "9a5a34", "aksen": "d9a441", "celana": "4a3527", "rambut": "a9a9ae", "alas": "3b2a1e", "sarung": "6b3423", "topi": "peci", "kumis": true, "besar": 1.02},
	"daeng": {"nama": "Kapten Daeng", "tubuh": "arka", "baju": "f3f1e6", "aksen": "1e293b", "celana": "24344f", "rambut": "2a1c14", "alas": "1a1f2b", "topi": "kapten", "besar": 1.0},
	"ibu_ratna": {"nama": "Bu Ratna", "tubuh": "laras", "baju": "2f8f6b", "aksen": "f2c230", "celana": "a8432f", "rambut": "2a1f1b", "pita": "f2c230", "alas": "5a3a24", "besar": 1.0},
	"pak_made": {"nama": "Pak Made", "tubuh": "arka", "baju": "f4efe2", "aksen": "c9a227", "celana": "6b4a2f", "rambut": "3a3230", "alas": "4a3324", "sarung": "c9952a", "topi": "udeng", "besar": 0.98},
	"ibu_sinta": {"nama": "Bu Sinta", "tubuh": "laras_k", "baju": "c2416b", "aksen": "f7d9e3", "celana": "3f5f9a", "rambut": "1c1717", "pita": "f7c6d6", "alas": "3b2a1e", "besar": 0.99},
	"pak_tulus": {"nama": "Pak Tulus", "tubuh": "bayu", "baju": "3a78a8", "aksen": "f3ead2", "celana": "4a4036", "rambut": "2b211c", "alas": "3b2a1e", "topi": "caping", "besar": 1.08},
	"budi": {"nama": "Budi", "tubuh": "rutu", "baju": "f08a2c", "aksen": "7a3a12", "celana": "2f6db5", "rambut": "2a1b14", "alas": "e8e4da", "besar": 0.92},
	"wulan": {"nama": "Wulan", "tubuh": "tari", "baju": "f7e08a", "aksen": "d6453b", "celana": "d6453b", "rambut": "2a1b14", "pita": "2f8f6b", "alas": "e8e4da", "besar": 0.92},
	"yosef": {"nama": "Yosef", "tubuh": "bayu", "baju": "7ac043", "aksen": "f5f0dc", "celana": "5e3d24", "rambut": "17110f", "alas": "e8e4da", "besar": 0.88},
	"awak_sari": {"nama": "Awak Sari", "tubuh": "kira", "baju": "f3f1e6", "aksen": "dc2626", "celana": "1e3a5f", "rambut": "2a1b17", "pita": "dc2626", "alas": "3b2a1e", "besar": 0.98},
	"awak_bima": {"nama": "Awak Bima", "tubuh": "bayu", "baju": "3a78a8", "aksen": "f3ead2", "celana": "3a2a20", "rambut": "2a1b14", "alas": "3b2a1e", "topi": "ikat", "besar": 0.98},
	"laras": {"nama": "Laras", "tubuh": "kira", "baju": "8f6bd1", "aksen": "f7e08a", "celana": "4b3a86", "rambut": "3a241a", "pita": "f08a2c", "alas": "e8e4da", "besar": 0.94},
}
const MUKA := {"diam": "senyum", "lambai": "gembira", "sorak": "gembira", "bicara": "semangat"}

static var _jadi := {}
static var _model := {}
static var _alas: PlaneMesh

var kunci := ""
var besar := 1.0
var badan: Node3D
var tubuh: TubuhMurid
var wajah := WajahMurid.new()
var papan: Label3D
var gaya := "diam"
var fase := 0.0
var hadap := 0.0
var lihat: Node3D
var langkah := 0.0
var fase_langkah := 0.0
var tunda := 0.0
var kadar := {"lambai": 0.0, "sorak": 0.0, "bicara": 0.0}
var sudut_kaki: Array[float] = [0.0, 0.0]
var sudut_lutut: Array[float] = [0.0, 0.0]

static func buat(id: String, bernama := false) -> Warga:
	var w := Warga.new()
	w.kunci = id
	w.name = "Warga_" + id
	w.fase = float(hash(id) % 628) / 100.0
	w._bangun(bernama)
	return w

static func nama(id: String) -> String:
	return ORANG[id]["nama"]

static func jalur(id: String) -> String:
	return FOLDER + id + ".res"

static func _siapkan(id: String, asal: ArrayMesh) -> Dictionary:
	if _jadi.has(id):
		return _jadi[id]
	var r := load(jalur(id)) as Resource
	var hasil := {"badan": asal, "topi": r.get_meta("topi") if r.has_meta("topi") else null, "kain": r.get_meta("kain") if r.has_meta("kain") else null}
	for k: String in ["topi", "kain"]:
		if hasil[k] != null:
			(hasil[k] as ArrayMesh).surface_set_material(0, Rakit.bahan_warna(0.85))
	var muka: Array = asal.get("_surfaces")
	if not muka.is_empty() and (muka[0] as Dictionary).has("attribute_data"):
		var s: Dictionary = (muka[0] as Dictionary).duplicate()
		s["attribute_data"] = r.get_meta("warna")
		if r.has_meta("titik"):
			s["vertex_data"] = r.get_meta("titik")
		var badan_baru := ArrayMesh.new()
		badan_baru.set("_surfaces", [s])
		badan_baru.surface_set_material(0, asal.surface_get_material(0))
		hasil["badan"] = badan_baru
	_jadi[id] = hasil
	return hasil

func _bangun(bernama: bool) -> void:
	var d: Dictionary = ORANG[kunci]
	besar = float(d["besar"])
	badan = Node3D.new()
	add_child(badan)
	if not _model.has(d["tubuh"]):
		_model[d["tubuh"]] = load(TubuhMurid.jalur(d["tubuh"]))
	tubuh = TubuhMurid.buat(d["tubuh"])
	tubuh.scale = Vector3.ONE * SKALA * besar
	badan.add_child(tubuh)
	tubuh.simpan_tas()
	wajah.siapkan(tubuh)
	wajah.bebas_toleh = true
	var jadi := _siapkan(kunci, tubuh.badan.mesh as ArrayMesh)
	tubuh.badan.mesh = jadi["badan"]
	for n: Node in tubuh.rangka.get_children():
		if String(n.name).begins_with("Bayang"):
			tubuh.rangka.remove_child(n)
			n.queue_free()
	if jadi["topi"] != null:
		var topi := MeshInstance3D.new()
		topi.name = "Topi"
		topi.mesh = jadi["topi"]
		tubuh.tempat_wajah.add_child(topi)
		topi.transform.basis = tubuh.rangka.get_bone_global_rest(tubuh.rangka.find_bone("Head")).basis.inverse()
	if jadi["kain"] != null:
		var letak := BoneAttachment3D.new()
		letak.bone_name = "Hips"
		tubuh.rangka.add_child(letak)
		var kain := MeshInstance3D.new()
		kain.name = "Kain"
		kain.mesh = jadi["kain"]
		letak.add_child(kain)
		kain.transform = tubuh.rangka.get_bone_global_rest(tubuh.rangka.find_bone("Hips")).affine_inverse() * Transform3D(Basis(), Vector3(0, tubuh.pinggul, 0))
	if _alas == null:
		_alas = PlaneMesh.new()
		_alas.size = Vector2(1.25, 1.25)
		_alas.material = Rakit.bahan_bayangan(0.5)
	var bayang := MeshInstance3D.new()
	bayang.name = "Alas"
	bayang.mesh = _alas
	bayang.position.y = 0.03
	add_child(bayang)
	for g: Node in find_children("*", "GeometryInstance3D", true, false):
		(g as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		(g as GeometryInstance3D).lod_bias = RINGAN
		(g as GeometryInstance3D).visibility_range_end = 45.0 if g.get_parent() == tubuh.tempat_wajah and g.name != &"Topi" else 90.0
	if bernama:
		papan = Label3D.new()
		papan.text = String(d["nama"])
		papan.font_size = 30
		papan.pixel_size = 0.008
		papan.outline_size = 8
		papan.position = Vector3(0, puncak() + 0.22, 0)
		papan.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		papan.visibility_range_end = 30.0
		add_child(papan)
	_gerakkan(0.02)

func puncak() -> float:
	return (tubuh.tinggi + (0.18 if (ORANG[kunci] as Dictionary).has("topi") else 0.0)) * SKALA * besar

func padatkan() -> Warga:
	Penghalang.tabung(Penghalang.badan(self), Vector3.ZERO, 0.46 * maxf(besar, 0.95), 1.8)
	return self

func taruh(pos: Vector3, arah: float) -> void:
	visible = true
	global_position = pos
	hadap = arah
	rotation.y = arah

func menghadap(ke: Vector3) -> void:
	hadap = atan2(ke.x - global_position.x, ke.z - global_position.z)

func berjalan(kuat: float, fase_kaki: float) -> void:
	langkah = kuat
	fase_langkah = fase_kaki

func _process(dt: float) -> void:
	fase += dt
	if lihat != null and is_instance_valid(lihat) and global_position.distance_squared_to(lihat.global_position) < 90.0:
		menghadap(lihat.global_position)
	rotation.y = lerp_angle(rotation.y, hadap, 1.0 - exp(-5.0 * dt))
	tunda += dt
	if tunda < _selang():
		return
	_gerakkan(minf(tunda, 0.12))
	tunda = 0.0

func _selang() -> float:
	var kamera := get_viewport().get_camera_3d()
	if kamera == null:
		return 0.0
	var ke := global_position - kamera.global_position
	var jauh := ke.length()
	if jauh > JAUH or (jauh > 4.0 and ke.dot(-kamera.global_basis.z) < 0.0):
		return 0.5
	return 0.0 if jauh < DEKAT else 0.045 if jauh < SEDANG else 0.12

func _gerakkan(dt: float) -> void:
	for k: String in kadar:
		kadar[k] = move_toward(float(kadar[k]), 1.0 if gaya == k else 0.0, dt * 4.5)
	var lambai: float = smoothstep(0.0, 1.0, kadar["lambai"])
	var sorak: float = smoothstep(0.0, 1.0, kadar["sorak"])
	var bicara: float = smoothstep(0.0, 1.0, kadar["bicara"])
	var napas := sin(fase * 1.9)
	var ayun := sin(fase_langkah) * LANGKAH * langkah
	var timbang := sin(fase * 0.7) * (1.0 - minf(langkah, 1.0))
	var loncat := absf(sin(fase * 6.0)) * sorak
	var turun := 0.0
	for i in 2:
		var tanda := 1.0 if i == 0 else -1.0
		var angkat := maxf(-cos(fase_langkah + (0.0 if i == 0 else PI)), 0.0) * minf(langkah, 1.0)
		var jongkok := (1.0 - loncat) * 0.16 * sorak
		sudut_kaki[i] = ayun * tanda - angkat * 0.24 - jongkok
		sudut_lutut[i] = angkat * 0.9 + jongkok * 2.0
	turun = minf(_tinggi_telapak(0), _tinggi_telapak(1))
	tubuh.atur_batang(0.03 + 0.05 * langkah + 0.03 * bicara * sin(fase * 1.7), ayun * 0.18, timbang * 0.035, -turun, Vector3(1.0 + 0.01 * napas, 1.0 + 0.016 * napas, 1.0 + 0.01 * napas))
	for i in 2:
		var tanda := 1.0 if i == 0 else -1.0
		tubuh.atur_kaki(i, sudut_kaki[i], sudut_lutut[i], clampf(-(sudut_kaki[i] + sudut_lutut[i]), -0.4, 0.4))
		var sudut := -ayun * tanda * 0.9 - 0.06 + napas * 0.03
		var siku := -0.14 - 0.35 * minf(langkah, 1.0)
		var buka := (-0.1 + napas * 0.02) * tanda
		var gerak := sin(fase * (2.6 if i == 0 else 2.1) + float(i) * 1.8)
		sudut = lerpf(sudut, -0.42 + gerak * 0.16, bicara)
		siku = lerpf(siku, -1.15 + gerak * 0.28, bicara)
		buka = lerpf(buka, (0.02 + gerak * 0.08) * tanda, bicara)
		tubuh.atur_lengan(i, sudut, siku, buka)
		tubuh.angkat_tangan(i, maxf(sorak, lambai if i == 0 else 0.0), fase * (9.0 if gaya == "sorak" else 7.0))
	tubuh.genggam(0.12)
	tubuh.atur_rok(sudut_kaki, sudut_lutut, loncat * 0.12)
	tubuh.atur_kain(minf(dt, 0.05), Vector2(timbang * 0.05, langkah * (0.2 + sin(fase_langkah * 2.0) * 0.12)))
	wajah.perbarui(dt, MUKA[gaya] if langkah < 0.2 or gaya != "diam" else "santai", 0.0, 0.05 * sin(fase * 2.3) * bicara)
	badan.position.y = loncat * 0.15

func _tinggi_telapak(i: int) -> float:
	var paling := INF
	var mata_kaki := clampf(-(sudut_kaki[i] + sudut_lutut[i]), -0.4, 0.4)
	for titik: Vector3 in [tubuh.tumit, tubuh.jari]:
		var p := Vector2(titik.y - tubuh.pergelangan, titik.z).rotated(mata_kaki) + Vector2(tubuh.pergelangan - tubuh.lutut, 0.0)
		paling = minf(paling, (p.rotated(sudut_lutut[i]) + Vector2(tubuh.lutut, 0.0)).rotated(sudut_kaki[i]).x)
	return paling + tubuh.pinggul
