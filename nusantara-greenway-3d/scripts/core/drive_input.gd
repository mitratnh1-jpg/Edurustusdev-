class_name DriveInput
extends RefCounted

enum Mode { MANUAL, AUTO_GAS, CRUISE }

var mode := Mode.MANUAL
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

func perbarui(_kecepatan: float, _kecepatan_maks: float) -> void:
	mode = Mode.MANUAL
	var kb_steer := Input.get_action_strength("kemudi_kanan") - Input.get_action_strength("kemudi_kiri")
	steer = clampf(kb_steer + touch_steer, -1.0, 1.0)
	drift = Input.is_action_pressed("drift") or touch_drift
	brake = maxf(Input.get_action_strength("rem"), touch_brake)
	throttle = maxf(Input.get_action_strength("gas"), touch_throttle)

func nama_mode() -> String:
	return "Gas manual"
