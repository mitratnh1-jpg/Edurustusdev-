class_name AudioManager
extends Node

const FOLDER := "res://assets/audio/"

var kart: KartController
var race: RaceManager
var mesin: AudioStreamPlayer
var gesekan: AudioStreamPlayer
var efek: Array[AudioStreamPlayer] = []
var kecepatan_lalu := 0.0
var boost_lalu := false
var putaran_lalu := 0
var selesai_lalu := false
var jeda_benturan := 0.0

func _buat_pemutar(nama: String, loop: bool, volume_db: float) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	var s: AudioStream = load(FOLDER + nama + ".wav")
	if loop and s is AudioStreamWAV:
		var w := (s as AudioStreamWAV).duplicate() as AudioStreamWAV
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_begin = 0
		w.loop_end = w.data.size() / 2
		s = w
	p.stream = s
	p.volume_db = volume_db
	add_child(p)
	return p

func _ready() -> void:
	mesin = _buat_pemutar("mesin", true, -14.0)
	gesekan = _buat_pemutar("drift", true, -80.0)
	mesin.play()
	gesekan.play()
	for i in 4:
		var p := AudioStreamPlayer.new()
		add_child(p)
		efek.append(p)

func ikat(k: KartController, r: RaceManager) -> void:
	kart = k
	race = r
	r.hitung_mundur.connect(func(angka: int) -> void: bunyi("hitung", -4.0))
	r.balapan_mulai.connect(func() -> void: bunyi("mulai", -3.0))
	r.pemain_selesai.connect(func() -> void: bunyi("selesai", -2.0))

func bunyi(nama: String, volume_db := -6.0) -> void:
	var s: AudioStream = load(FOLDER + nama + ".wav")
	for p in efek:
		if not p.playing:
			p.stream = s
			p.volume_db = volume_db
			p.pitch_scale = 1.0
			p.play()
			return
	efek[0].stream = s
	efek[0].volume_db = volume_db
	efek[0].play()

func _process(dt: float) -> void:
	if kart == null or not is_instance_valid(kart):
		return
	var maks := maxf(kart.stats.boost_kecepatan, 1.0)
	var rasio := clampf(absf(kart.kecepatan) / maks, 0.0, 1.0)
	var balapan_jalan := race != null and race.tahap != RaceManager.Tahap.MENUNGGU
	mesin.pitch_scale = lerpf(mesin.pitch_scale, 0.7 + rasio * 1.7, 1.0 - exp(-8.0 * dt))
	mesin.volume_db = lerpf(-22.0, -10.0, rasio) if balapan_jalan else -80.0
	var target_gesek := -80.0
	if kart.drift_aktif and kart.kecepatan > 4.0:
		target_gesek = -12.0
	gesekan.volume_db = lerpf(gesekan.volume_db, target_gesek, 1.0 - exp(-14.0 * dt))
	var boost := kart.waktu_boost > 0.0
	if boost and not boost_lalu:
		bunyi("boost", -5.0)
	boost_lalu = boost
	jeda_benturan = maxf(jeda_benturan - dt, 0.0)
	if kecepatan_lalu - kart.kecepatan > 3.0 and jeda_benturan <= 0.0 and kecepatan_lalu > 6.0:
		bunyi("benturan", -3.0)
		jeda_benturan = 0.4
	kecepatan_lalu = kart.kecepatan
	if race != null:
		for p in race.pembalap:
			if p.kart == kart:
				if p.putaran > putaran_lalu and not p.selesai:
					bunyi("putaran", -5.0)
				putaran_lalu = p.putaran
