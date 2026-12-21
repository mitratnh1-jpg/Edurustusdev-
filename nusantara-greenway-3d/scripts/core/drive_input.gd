class_name DriveInput
extends RefCounted

enum Mode { MANUAL, AUTO_GAS, CRUISE }

var mode := Mode.AUTO_GAS
var steer := 0.0
var throttle := 0.0
var brake := 0.0
var drift := false
var cruise_speed := 18.0
var touch_steer := 0.0
var touch_throttle := 0.0
var touch_brake := 0.0
var touch_drift := false

static func daftarkan_aksi() -> void:
	var peta := {
		"kemudi_kiri": [KEY_LEFT, KEY_A],
		"kemudi_kanan": [KEY_RIGHT, KEY_D],
		"gas": [KEY_UP, KEY_W],
		"rem": [KEY_DOWN, KEY_S],
		"drift": [KEY_SPACE],
		"mode_manual": [KEY_1],
		"mode_auto_gas": [KEY_2],
		"mode_cruise": [KEY_3],
		"reset": [KEY_R],
	}
	for nama in peta.keys():
		if not InputMap.has_action(nama):
			InputMap.add_action(nama)
		for kode in peta[nama]:
			var ev := InputEventKey.new()
			ev.physical_keycode = kode
			if not InputMap.action_has_event(nama, ev):
				InputMap.action_add_event(nama, ev)

func perbarui(kecepatan: float, kecepatan_maks: float) -> void:
	if Input.is_action_just_pressed("mode_manual"):
		mode = Mode.MANUAL
	elif Input.is_action_just_pressed("mode_auto_gas"):
		mode = Mode.AUTO_GAS
	elif Input.is_action_just_pressed("mode_cruise"):
		mode = Mode.CRUISE
	var kb_steer := Input.get_action_strength("kemudi_kanan") - Input.get_action_strength("kemudi_kiri")
	steer = clampf(kb_steer + touch_steer, -1.0, 1.0)
	var kb_gas := Input.get_action_strength("gas")
	var kb_rem := Input.get_action_strength("rem")
	drift = Input.is_action_pressed("drift") or touch_drift
	brake = maxf(kb_rem, touch_brake)
	match mode:
		Mode.MANUAL:
			throttle = maxf(kb_gas, touch_throttle)
		Mode.AUTO_GAS:
			throttle = 1.0
		Mode.CRUISE:
			var sasaran := minf(cruise_speed, kecepatan_maks)
			throttle = clampf((sasaran - kecepatan) / 4.0, 0.0, 1.0)
			if kecepatan > sasaran + 1.0 and brake == 0.0:
				brake = clampf((kecepatan - sasaran) / 20.0, 0.0, 0.5)

func nama_mode() -> String:
	match mode:
		Mode.MANUAL:
			return "Manual"
		Mode.CRUISE:
			return "Cruise"
	return "Auto Gas"
