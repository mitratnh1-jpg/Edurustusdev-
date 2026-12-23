class_name SuaraLaut
extends Node

const SENYAP := -60.0

var suara: AudioManager
var air: AudioStreamPlayer
var badai: AudioStreamPlayer
var tunggu_derit := 3.0
var tunggu_camar := 5.0
var tunda_petir := -1.0
var hidup := false

static func pasang(induk: Node, s: AudioManager) -> SuaraLaut:
	var n := SuaraLaut.new()
	n.suara = s
	induk.add_child(n)
	return n

func _ready() -> void:
	air = _buat("laut_kapal")
	badai = _buat("badai")

func _buat(nama: String) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	p.stream = suara._stream(nama, true)
	p.volume_db = SENYAP
	p.bus = "SFX"
	add_child(p)
	return p

func petir(tunda: float) -> void:
	tunda_petir = tunda

func perbarui(dt: float, laju: float, badai_f: float, tahap: String) -> void:
	if not hidup:
		hidup = true
		air.play()
	var r := clampf(laju / 13.0, 0.0, 1.0)
	var halus := 1.0 - exp(-3.0 * dt)
	air.volume_db = lerpf(air.volume_db, lerpf(-22.0, -9.0, sqrt(r)) + badai_f * 2.0, halus)
	air.pitch_scale = lerpf(air.pitch_scale, 0.85 + r * 0.3, halus)
	if badai_f > 0.01 and not badai.playing:
		badai.play()
	elif badai_f <= 0.01 and badai.playing:
		badai.stop()
	badai.volume_db = lerpf(SENYAP, -5.0, pow(badai_f, 0.35))
	if tunda_petir > 0.0:
		tunda_petir -= dt
		if tunda_petir <= 0.0:
			suara.bunyi("guntur", randf_range(-6.0, -2.0), randf_range(0.8, 1.1))
	tunggu_derit -= dt
	if tunggu_derit <= 0.0:
		tunggu_derit = randf_range(2.0, 4.0) if badai_f > 0.5 else randf_range(4.0, 8.0)
		suara.bunyi("derit_kayu", lerpf(-15.0, -8.0, badai_f), randf_range(0.8, 1.15))
	tunggu_camar -= dt
	if tunggu_camar <= 0.0:
		tunggu_camar = randf_range(7.0, 14.0)
		if badai_f < 0.1 and tahap != "badai":
			suara.bunyi("camar", randf_range(-20.0, -14.0), randf_range(0.9, 1.15))

func berhenti() -> void:
	hidup = false
	tunda_petir = -1.0
	air.stop()
	badai.stop()
