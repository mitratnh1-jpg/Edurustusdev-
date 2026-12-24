class_name PengawasInput
extends Node

signal alat_ganti

enum Alat { SENTUH, TIKUS, PAPAN, GAMEPAD }

const JEDA_TERIMA := 0.35
const LANGKAH_BEKU := 1.0 / 60.0
const AMBANG_SUMBU := 0.5
const AKSI_ARAH := ["ui_left", "ui_right", "ui_up", "ui_down", "ui_focus_next", "ui_focus_prev"]

static var aktif: PengawasInput
static var alat := Alat.SENTUH
static var lingkup: Array[Dictionary] = []

var tumpuk: Array[Dictionary] = []
var tahan_terima := 0.0
var fokus_lalu: Control

static func pasang(induk: Node) -> PengawasInput:
	PetaTombol.daftarkan()
	var p := PengawasInput.new()
	p.name = "PengawasInput"
	induk.add_child(p)
	return p

static func daftar(panel: Control, awal: Callable, batal := Callable(), wajib := true) -> Dictionary:
	var d := {"panel": panel, "awal": awal, "batal": batal, "wajib": wajib}
	lingkup.append(d)
	return d

static func sibuk() -> bool:
	return is_instance_valid(aktif) and not aktif.tumpuk.is_empty()

static func pakai_tombol() -> bool:
	return alat == Alat.PAPAN or alat == Alat.GAMEPAD

static func petunjuk(aksi: String) -> String:
	if alat == Alat.SENTUH:
		return ""
	return PetaTombol.nama(aksi, alat == Alat.GAMEPAD)

static func cara_perahu() -> String:
	match alat:
		Alat.GAMEPAD:
			return "%s untuk gas, %s untuk rem, stik kiri untuk berbelok." % [petunjuk("perahu_gas"), petunjuk("perahu_rem")]
		Alat.PAPAN:
			return "Tombol W untuk gas, S untuk rem, A dan D untuk berbelok."
	return "Tahan tombol GAS untuk melaju, REM untuk pelan atau mundur, dan geser stik untuk berbelok."

static func cara_kart() -> String:
	match alat:
		Alat.GAMEPAD:
			return "%s untuk gas, %s untuk rem, stik kiri untuk berbelok, %s untuk selip di tikungan." % [petunjuk("gas"), petunjuk("rem"), petunjuk("drift")]
		Alat.PAPAN:
			return "Tombol W untuk gas, S untuk rem, A dan D untuk berbelok, %s untuk selip di tikungan." % petunjuk("drift")
	return "Tahan GAS untuk melaju, REM untuk pelan. Geser stik ke kiri atau kanan untuk berbelok."

static func cara_jalan() -> String:
	match alat:
		Alat.GAMEPAD:
			return "Sekarang kamu berjalan: stik kiri untuk berjalan, stik kanan untuk melihat, %s untuk melompat." % petunjuk("jalan_lompat")
		Alat.PAPAN:
			return "Sekarang kamu berjalan: W A S D untuk berjalan, %s untuk melompat." % petunjuk("jalan_lompat")
	return "Sekarang kamu berjalan: stik ke atas untuk maju, geser sisi kanan layar untuk melihat, LOMPAT untuk melompat."

func _init() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	process_priority = -20

func _enter_tree() -> void:
	aktif = self
	alat = Alat.SENTUH if DisplayServer.is_touchscreen_available() else Alat.TIKUS

func _ready() -> void:
	get_viewport().gui_focus_changed.connect(_saat_fokus)

func _exit_tree() -> void:
	if aktif == self:
		aktif = null
		lingkup.clear()

func puncak() -> Dictionary:
	return tumpuk.back() if not tumpuk.is_empty() else {}

func _segarkan() -> void:
	var lama: Variant = puncak().get("panel")
	for i in range(lingkup.size() - 1, -1, -1):
		var d := lingkup[i]
		var ada: bool = is_instance_valid(d["panel"]) and not (d["panel"] as Control).is_queued_for_deletion()
		if ada and d["wajib"] and (d["panel"] as Control).is_visible_in_tree():
			continue
		tumpuk.erase(d)
		if not ada:
			lingkup.remove_at(i)
	for d in lingkup:
		if d["wajib"] and not tumpuk.has(d) and (d["panel"] as Control).is_visible_in_tree():
			tumpuk.append(d)
	var baru: Variant = puncak().get("panel")
	if not is_same(lama, baru):
		tahan_terima = JEDA_TERIMA
		if baru == null:
			_lepas_fokus()
		elif pakai_tombol():
			fokuskan()

func _lepas_fokus() -> void:
	fokus_lalu = null
	var f := get_viewport().gui_get_focus_owner()
	if f != null:
		f.release_focus()

func fokuskan() -> void:
	var d := puncak()
	if d.is_empty():
		return
	var sasaran := (d["awal"] as Callable).call() as Control
	if sasaran != null and sasaran.is_visible_in_tree() and sasaran.focus_mode != Control.FOCUS_NONE:
		sasaran.grab_focus()

func _di_dalam(c: Control) -> bool:
	return c != null and c.is_visible_in_tree() and (puncak()["panel"] as Control).is_ancestor_of(c)

func _saat_fokus(c: Control) -> void:
	if tumpuk.is_empty():
		return
	if _di_dalam(c):
		fokus_lalu = c
	else:
		_pulihkan_fokus.call_deferred()

func _pulihkan_fokus() -> void:
	if tumpuk.is_empty() or _di_dalam(get_viewport().gui_get_focus_owner()):
		return
	if is_instance_valid(fokus_lalu) and _di_dalam(fokus_lalu):
		fokus_lalu.grab_focus()
	else:
		fokuskan()

func _process(dt: float) -> void:
	tahan_terima = maxf(tahan_terima - (dt if Engine.time_scale > 0.0 else LANGKAH_BEKU), 0.0)
	_segarkan()

func _kenali(event: InputEvent) -> void:
	var baru := alat
	if event is InputEventJoypadButton and event.pressed:
		baru = Alat.GAMEPAD
	elif event is InputEventJoypadMotion and absf(event.axis_value) > AMBANG_SUMBU:
		baru = Alat.GAMEPAD
	elif event is InputEventKey and event.pressed:
		baru = Alat.PAPAN
	elif event is InputEventScreenTouch:
		baru = Alat.TIKUS if event.device == InputEvent.DEVICE_ID_EMULATION else Alat.SENTUH
	elif event is InputEventMouseButton and event.device != InputEvent.DEVICE_ID_EMULATION:
		baru = Alat.TIKUS
	if baru != alat:
		alat = baru
		if not pakai_tombol() and not tumpuk.is_empty():
			_lepas_fokus()
		alat_ganti.emit()

func _input(event: InputEvent) -> void:
	if JedaWeb.dijeda:
		if event is InputEventJoypadButton or event is InputEventJoypadMotion:
			get_viewport().set_input_as_handled()
		return
	_kenali(event)
	if event.is_action_pressed("pengaturan") and TouchControls.pemilik != null:
		TouchControls.pemilik.buka_lewat_tombol()
		get_viewport().set_input_as_handled()
		return
	if tumpuk.is_empty():
		return
	if event.is_action("ui_accept") and tahan_terima > 0.0:
		get_viewport().set_input_as_handled()
		return
	if event.is_action_pressed("ui_cancel") and (puncak()["batal"] as Callable).is_valid():
		(puncak()["batal"] as Callable).call()
		get_viewport().set_input_as_handled()
		return
	if _di_dalam(get_viewport().gui_get_focus_owner()):
		return
	var arah := AKSI_ARAH.any(func(a: String) -> bool: return event.is_action_pressed(a))
	if arah or event.is_action_pressed("ui_accept"):
		fokuskan()
		get_viewport().set_input_as_handled()
