class_name PemutarMusik
extends Node

const FOLDER := "res://assets/audio/musik/"
const SELANG := 0.4
const REDUP := -9.0
const LAMA_KELUAR := 0.7
const LAMA_MASUK := 1.6
const SENYAP := -48.0

static var nyala := true
static var siap := {}

var pilih: Callable
var pemutar: AudioStreamPlayer
var kini := ""
var tuju := ""
var redup := false
var bus := "Musik"
var ikut_sakelar := true
var kuat := 0.0
var tunggu := 0.0

static func pasang(induk: Node, pemilih: Callable, nama := "PemutarMusik", lewat := "Musik", keras := 0.0) -> PemutarMusik:
	var m := PemutarMusik.new()
	m.name = nama
	m.pilih = pemilih
	m.bus = lewat
	m.ikut_sakelar = lewat == "Musik"
	m.kuat = keras
	induk.add_child(m)
	return m

static func siapkan(daftar: Array) -> void:
	for nama: String in daftar:
		if nyala or nama.begins_with("latar_"):
			_ambil(nama)

static func _ambil(nama: String) -> AudioStreamOggVorbis:
	if siap.has(nama):
		return siap[nama]
	var s := load(FOLDER + nama + ".ogg") as AudioStreamOggVorbis
	if s != null:
		s.loop = true
		if OS.has_feature("web") and not AudioServer.is_stream_registered_as_sample(s):
			AudioServer.register_stream_as_sample(s)
	siap[nama] = s
	return s

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	AudioManager.siapkan_bus()
	var cfg := ConfigFile.new()
	if cfg.load(TouchControls.BERKAS_PENGATURAN) == OK:
		nyala = bool(cfg.get_value("suara", "musik", true))
		AudioServer.set_bus_mute(0, not bool(cfg.get_value("suara", "aktif", true)))
	pemutar = AudioStreamPlayer.new()
	pemutar.bus = bus
	pemutar.volume_db = SENYAP
	add_child(pemutar)

func _ganti(nama: String) -> void:
	pemutar.stop()
	kini = nama
	if nama == "":
		return
	var s := _ambil(nama)
	if s == null:
		return
	pemutar.stream = s
	pemutar.volume_db = SENYAP
	pemutar.play()

func _kuis_terbuka() -> bool:
	for p: Node in get_tree().get_nodes_in_group(PanelKuis.GRUP):
		if (p as CanvasLayer).visible:
			return true
	return false

func _process(dt: float) -> void:
	tunggu -= dt
	if tunggu <= 0.0:
		tunggu = SELANG
		tuju = String(pilih.call()) if (nyala or not ikut_sakelar) and pilih.is_valid() else ""
		redup = _kuis_terbuka() or JedaWeb.sedang_ucap()
	if kini != tuju:
		if kini != "" and pemutar.volume_db > SENYAP + 0.5:
			pemutar.volume_db = move_toward(pemutar.volume_db, SENYAP, -SENYAP / LAMA_KELUAR * dt)
			return
		_ganti(tuju)
	if kini != "":
		pemutar.volume_db = move_toward(pemutar.volume_db, kuat + (REDUP if redup else 0.0), -SENYAP / LAMA_MASUK * dt)
