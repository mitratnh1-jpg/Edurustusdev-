class_name JedaWeb
extends Node

const SELANG := 200

static var _halaman: JavaScriptObject
static var dijeda := false
static var kirim_uji: Callable

var jeda := false
var skala_awal := 1.0
var beku_awal := false
var cek_berikut := 0

static func pasang(induk: Node) -> JedaWeb:
	if not OS.has_feature("web"):
		return null
	var j := JedaWeb.new()
	j.name = "JedaWeb"
	induk.add_child(j)
	return j

static func halaman() -> JavaScriptObject:
	if _halaman == null and OS.has_feature("web"):
		_halaman = JavaScriptBridge.get_interface("gw")
	return _halaman

static func kabari_siap() -> void:
	if halaman() != null:
		halaman().siap()

static func kabari_menu(ya: bool) -> void:
	if halaman() != null:
		halaman().menu(ya)

static func laju(n: int) -> void:
	if halaman() != null and halaman().laju != null:
		halaman().laju(n)

static func simpanan(kunci: String) -> String:
	return str(halaman().simpanan(kunci)) if halaman() != null else ""

static func catat_xp(n: int) -> void:
	if halaman() != null:
		halaman().catatXp(n)

static func catat_nilai(tepat: int, dibantu: int, bab: int) -> void:
	if halaman() != null and halaman().catatNilai != null:
		halaman().catatNilai(tepat, dibantu, bab)

static func dari_guru() -> bool:
	return halaman() != null and halaman().dariGuru != null and int(halaman().dariGuru()) == 1

static func bisa_kirim() -> bool:
	return kirim_uji.is_valid() or (halaman() != null and halaman().bisaKirim != null and int(halaman().bisaKirim()) == 1)

static func kirim_nilai() -> void:
	if kirim_uji.is_valid():
		kirim_uji.call()
	elif halaman() != null:
		halaman().kirimNilai()

static func kurangi_gerak() -> bool:
	return halaman() != null and int(halaman().kurangiGerak()) == 1

static func bisa_baca() -> bool:
	return halaman() != null and int(halaman().bisaBaca()) == 1

static func bacakan(teks: String) -> void:
	if halaman() != null:
		halaman().bacakan(teks)

static func ucap(teks: String, nada: float, laju: float, jenis: String) -> bool:
	return halaman() != null and int(halaman().ucap(teks, nada, laju, jenis)) == 1

static func sedang_ucap() -> bool:
	return halaman() != null and int(halaman().sedangUcap()) == 1

static func tepi_aman() -> PackedFloat64Array:
	return str(halaman().aman()).split_floats(",") if halaman() != null else PackedFloat64Array()

func _exit_tree() -> void:
	dijeda = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

func _process(_dt: float) -> void:
	var t := Time.get_ticks_msec()
	if t < cek_berikut:
		return
	cek_berikut = t + SELANG
	if halaman() != null:
		atur(int(halaman().jeda) == 1)

func atur(ya: bool) -> void:
	if ya == jeda:
		return
	jeda = ya
	dijeda = ya
	var pohon := Engine.get_main_loop() as SceneTree
	if ya:
		skala_awal = Engine.time_scale
		beku_awal = pohon.paused
		Engine.time_scale = 0.0
		pohon.paused = true
	else:
		Engine.time_scale = skala_awal
		pohon.paused = beku_awal
