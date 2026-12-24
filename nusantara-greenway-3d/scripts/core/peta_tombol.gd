class_name PetaTombol
extends RefCounted

const ZONA_MATI := 0.2
const PERANGKAT_SEMUA := -1
const PETA_WEB := "standard,Standard Gamepad Mapping,leftx:a0,lefty:a1,rightx:a2,righty:a3,lefttrigger:+a6,righttrigger:+a7,a:b0,b:b1,x:b2,y:b3,leftshoulder:b4,rightshoulder:b5,back:b8,start:b9,leftstick:b10,rightstick:b11,dpup:b12,dpdown:b13,dpleft:b14,dpright:b15,guide:b16,platform:Web"
const KONTEKS := {
	"balap": {
		"kemudi_kiri": {"papan": [KEY_LEFT, KEY_A], "tombol": [JOY_BUTTON_DPAD_LEFT], "sumbu": [[JOY_AXIS_LEFT_X, -1.0]]},
		"kemudi_kanan": {"papan": [KEY_RIGHT, KEY_D], "tombol": [JOY_BUTTON_DPAD_RIGHT], "sumbu": [[JOY_AXIS_LEFT_X, 1.0]]},
		"gas": {"papan": [KEY_UP, KEY_W], "tombol": [JOY_BUTTON_A], "sumbu": [[JOY_AXIS_TRIGGER_RIGHT, 1.0]]},
		"rem": {"papan": [KEY_DOWN, KEY_S], "tombol": [JOY_BUTTON_B], "sumbu": [[JOY_AXIS_TRIGGER_LEFT, 1.0]]},
		"drift": {"papan": [KEY_SPACE], "tombol": [JOY_BUTTON_X, JOY_BUTTON_RIGHT_SHOULDER], "sumbu": []},
		"reset": {"papan": [KEY_R], "tombol": [JOY_BUTTON_Y], "sumbu": []},
	},
	"jalan": {
		"jalan_maju": {"papan": [KEY_W, KEY_UP], "tombol": [JOY_BUTTON_DPAD_UP], "sumbu": [[JOY_AXIS_LEFT_Y, -1.0]]},
		"jalan_mundur": {"papan": [KEY_S, KEY_DOWN], "tombol": [JOY_BUTTON_DPAD_DOWN], "sumbu": [[JOY_AXIS_LEFT_Y, 1.0]]},
		"jalan_kiri": {"papan": [KEY_A, KEY_LEFT], "tombol": [JOY_BUTTON_DPAD_LEFT], "sumbu": [[JOY_AXIS_LEFT_X, -1.0]]},
		"jalan_kanan": {"papan": [KEY_D, KEY_RIGHT], "tombol": [JOY_BUTTON_DPAD_RIGHT], "sumbu": [[JOY_AXIS_LEFT_X, 1.0]]},
		"jalan_lompat": {"papan": [KEY_SPACE], "tombol": [JOY_BUTTON_A], "sumbu": []},
		"buka_peta": {"papan": [KEY_M], "tombol": [JOY_BUTTON_Y], "sumbu": []},
		"jalan_aksi": {"papan": [KEY_F, KEY_ENTER], "tombol": [JOY_BUTTON_X], "sumbu": []},
		"kamera_kiri": {"papan": [KEY_Q], "tombol": [JOY_BUTTON_LEFT_SHOULDER], "sumbu": [[JOY_AXIS_RIGHT_X, -1.0]]},
		"kamera_kanan": {"papan": [KEY_E], "tombol": [JOY_BUTTON_RIGHT_SHOULDER], "sumbu": [[JOY_AXIS_RIGHT_X, 1.0]]},
		"kamera_atas": {"papan": [KEY_PAGEUP], "tombol": [], "sumbu": [[JOY_AXIS_RIGHT_Y, -1.0]]},
		"kamera_bawah": {"papan": [KEY_PAGEDOWN], "tombol": [], "sumbu": [[JOY_AXIS_RIGHT_Y, 1.0]]},
	},
	"perahu": {
		"perahu_gas": {"papan": [KEY_W, KEY_UP], "tombol": [], "sumbu": [[JOY_AXIS_TRIGGER_RIGHT, 1.0]]},
		"perahu_rem": {"papan": [KEY_S, KEY_DOWN], "tombol": [], "sumbu": [[JOY_AXIS_TRIGGER_LEFT, 1.0]]},
	},
	"adegan": {
		"lewati": {"papan": [KEY_ENTER], "tombol": [JOY_BUTTON_B], "sumbu": []},
	},
	"umum": {
		"pengaturan": {"papan": [KEY_P], "tombol": [JOY_BUTTON_START], "sumbu": []},
		"petunjuk": {"papan": [KEY_H], "tombol": [JOY_BUTTON_BACK], "sumbu": []},
	},
	"menu": {
		"ui_accept": {"papan": [KEY_ENTER, KEY_SPACE], "tombol": [JOY_BUTTON_A], "sumbu": []},
		"ui_cancel": {"papan": [KEY_BACKSPACE], "tombol": [JOY_BUTTON_B], "sumbu": []},
	},
}
const NAMA_PAPAN := {KEY_SPACE: "Spasi", KEY_ENTER: "Enter", KEY_LEFT: "←", KEY_RIGHT: "→", KEY_UP: "↑", KEY_DOWN: "↓", KEY_BACKSPACE: "Hapus"}
const NAMA_TOMBOL := {
	JOY_BUTTON_A: "A", JOY_BUTTON_B: "B", JOY_BUTTON_X: "X", JOY_BUTTON_Y: "Y",
	JOY_BUTTON_LEFT_SHOULDER: "LB", JOY_BUTTON_RIGHT_SHOULDER: "RB", JOY_BUTTON_START: "Start", JOY_BUTTON_BACK: "Select",
}
const NAMA_TOMBOL_PS := {
	JOY_BUTTON_A: "Silang", JOY_BUTTON_B: "Bulat", JOY_BUTTON_X: "Kotak", JOY_BUTTON_Y: "Segitiga",
	JOY_BUTTON_LEFT_SHOULDER: "L1", JOY_BUTTON_RIGHT_SHOULDER: "R1", JOY_BUTTON_START: "Options", JOY_BUTTON_BACK: "Share",
}

static func daftarkan() -> void:
	if OS.has_feature("web"):
		Input.add_joy_mapping(PETA_WEB, true)
	for konteks: String in KONTEKS:
		for aksi: String in KONTEKS[konteks]:
			if not InputMap.has_action(aksi):
				InputMap.add_action(aksi, ZONA_MATI)
			for ev in _peristiwa(KONTEKS[konteks][aksi]):
				if not InputMap.action_has_event(aksi, ev):
					InputMap.action_add_event(aksi, ev)
	for aksi in ["ui_left", "ui_right", "ui_up", "ui_down"]:
		for ev in InputMap.action_get_events(aksi):
			if ev is InputEventJoypadButton or ev is InputEventJoypadMotion:
				ev.device = PERANGKAT_SEMUA

static func _peristiwa(d: Dictionary) -> Array[InputEvent]:
	var hasil: Array[InputEvent] = []
	for kode: int in d["papan"]:
		var k := InputEventKey.new()
		k.physical_keycode = kode as Key
		hasil.append(k)
	for t: int in d["tombol"]:
		var b := InputEventJoypadButton.new()
		b.button_index = t as JoyButton
		b.device = PERANGKAT_SEMUA
		hasil.append(b)
	for s: Array in d["sumbu"]:
		var m := InputEventJoypadMotion.new()
		m.axis = int(s[0]) as JoyAxis
		m.axis_value = float(s[1])
		m.device = PERANGKAT_SEMUA
		hasil.append(m)
	return hasil

static func _cari(aksi: String) -> Dictionary:
	for konteks: String in KONTEKS:
		if (KONTEKS[konteks] as Dictionary).has(aksi):
			return KONTEKS[konteks][aksi]
	return {}

static func _tombol_sony() -> bool:
	for id in Input.get_connected_joypads():
		var n := Input.get_joy_name(id).to_lower()
		if n.contains("sony") or n.contains("dualsense") or n.contains("dualshock") or n.contains("playstation") or n.contains("ps4") or n.contains("ps5") or n.contains("054c"):
			return true
	return false

static func nama(aksi: String, gamepad: bool) -> String:
	var d := _cari(aksi)
	if d.is_empty():
		return ""
	if not gamepad:
		var kode: int = d["papan"][0]
		return NAMA_PAPAN.get(kode, OS.get_keycode_string(kode as Key))
	var sony := _tombol_sony()
	for s: Array in d["sumbu"]:
		if int(s[0]) == JOY_AXIS_TRIGGER_RIGHT:
			return "R2" if sony else "RT"
		if int(s[0]) == JOY_AXIS_TRIGGER_LEFT:
			return "L2" if sony else "LT"
	if (d["tombol"] as Array).is_empty():
		return ""
	return (NAMA_TOMBOL_PS if sony else NAMA_TOMBOL).get(d["tombol"][0], "")
