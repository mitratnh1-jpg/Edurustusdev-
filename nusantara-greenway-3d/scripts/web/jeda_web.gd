class_name JedaWeb
extends Node

const SELANG := 200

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

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

func _process(_dt: float) -> void:
	var t := Time.get_ticks_msec()
	if t < cek_berikut:
		return
	cek_berikut = t + SELANG
	atur(str(JavaScriptBridge.eval("window.gwJeda === true ? 1 : 0", true)) == "1")

func atur(ya: bool) -> void:
	if ya == jeda:
		return
	jeda = ya
	var pohon := Engine.get_main_loop() as SceneTree
	if ya:
		skala_awal = Engine.time_scale
		beku_awal = pohon.paused
		Engine.time_scale = 0.0
		pohon.paused = true
	else:
		Engine.time_scale = skala_awal
		pohon.paused = beku_awal
