class_name AlihWaktu
extends Node

const LAMA_MELAMBAT := 0.18
const LAMA_MELAJU := 0.3
const PELAN := 0.12
const LANGKAH_MAKS := 0.05

enum Arah { DIAM, MELAMBAT, MELAJU }

var arah := Arah.DIAM
var maju := 0.0
var sesudah := Callable()

func melambat(lalu: Callable) -> void:
	sesudah = lalu
	_mulai(Arah.MELAMBAT)

func melaju() -> void:
	_mulai(Arah.MELAJU)
	Engine.time_scale = PELAN

func batal() -> void:
	if arah == Arah.DIAM:
		return
	arah = Arah.DIAM
	sesudah = Callable()
	Engine.time_scale = 1.0

func sedang_melambat() -> bool:
	return arah == Arah.MELAMBAT

func tuntas() -> void:
	var lalu := sesudah
	batal()
	if lalu.is_valid():
		lalu.call()

func _mulai(ke: Arah) -> void:
	arah = ke
	maju = 0.0

func _process(dt: float) -> void:
	if arah == Arah.DIAM or Engine.time_scale <= 0.0:
		return
	var lewat := minf(dt / Engine.time_scale, LANGKAH_MAKS)
	maju += lewat / (LAMA_MELAMBAT if arah == Arah.MELAMBAT else LAMA_MELAJU)
	if maju >= 1.0:
		tuntas()
		return
	Engine.time_scale = lerpf(1.0, PELAN, smoothstep(0.0, 1.0, maju if arah == Arah.MELAMBAT else 1.0 - maju))

func _exit_tree() -> void:
	batal()
