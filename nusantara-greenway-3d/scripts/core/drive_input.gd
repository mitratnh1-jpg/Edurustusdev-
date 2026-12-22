class_name DriveInput
extends RefCounted

enum Mode { MANUAL, AUTO_GAS, CRUISE }

const KURVA_STIK := 1.4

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
var kepekaan := 1.0

static func daftarkan_aksi() -> void:
	PetaTombol.daftarkan()

func perbarui(_kecepatan: float, _kecepatan_maks: float) -> void:
	mode = Mode.MANUAL
	var bebas := not PengawasInput.sibuk()
	var arah := Input.get_axis("kemudi_kiri", "kemudi_kanan") if bebas else 0.0
	arah = signf(arah) * pow(absf(arah), KURVA_STIK)
	if PengawasInput.alat == PengawasInput.Alat.GAMEPAD:
		arah *= kepekaan
	steer = clampf(arah + touch_steer, -1.0, 1.0)
	drift = (bebas and Input.is_action_pressed("drift")) or touch_drift
	brake = maxf(Input.get_action_strength("rem") if bebas else 0.0, touch_brake)
	throttle = maxf(Input.get_action_strength("gas") if bebas else 0.0, touch_throttle)

func nama_mode() -> String:
	return "Gas manual"
