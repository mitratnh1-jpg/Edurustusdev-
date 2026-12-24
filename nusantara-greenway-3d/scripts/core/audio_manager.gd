class_name AudioManager
extends Node

const FOLDER := "res://assets/audio/"
const SUARA_REAKSI := {
	"aduh": "suara_aduh",
	"kaget": "suara_kaget",
	"menang": "suara_yey",
	"podium": "suara_yey",
	"senang": "suara_yey",
	"semangat": "suara_ayo",
	"tertawa": "suara_hehe",
	"sedih": "suara_yah",
}
const BUS := {"Mesin": -3.0, "SFX": 0.0, "Suara": 1.5, "Musik": -13.0}

var kart: KartController
var race: RaceManager
var mesin: AudioStreamPlayer
var diam := false
var gesekan: AudioStreamPlayer
var angin: AudioStreamPlayer
var api_turbo: AudioStreamPlayer
var efek: Array[AudioStreamPlayer] = []
var efek_3d: Array[AudioStreamPlayer3D] = []
var giliran_3d := 0
var mesin_rival: Dictionary = {}
var boost_rival: Dictionary = {}
static var simpanan: Dictionary = {}
static var sampel_siap := false
var boost_lalu := false
var putaran_lalu := 0
var jumlah_bunyi := {}

static func siapkan_bus() -> void:
	for nama in BUS.keys():
		if AudioServer.get_bus_index(nama) == -1:
			AudioServer.add_bus()
			var i := AudioServer.bus_count - 1
			AudioServer.set_bus_name(i, nama)
			AudioServer.set_bus_send(i, "Master")
			AudioServer.set_bus_volume_db(i, BUS[nama])
	if AudioServer.get_bus_effect_count(0) == 0:
		var batas := AudioEffectHardLimiter.new()
		batas.ceiling_db = -1.0
		AudioServer.add_bus_effect(0, batas)

static func _stream(nama: String, loop := false) -> AudioStream:
	var kunci := nama + ("#loop" if loop else "")
	if simpanan.has(kunci):
		return simpanan[kunci]
	var mampat := FOLDER + nama + ".ogg"
	var s: AudioStream = load(mampat if ResourceLoader.exists(mampat) else FOLDER + nama + ".wav")
	if loop and s is AudioStreamOggVorbis:
		s = s.duplicate()
		(s as AudioStreamOggVorbis).loop = true
		if OS.has_feature("web") and not AudioServer.is_stream_registered_as_sample(s):
			AudioServer.register_stream_as_sample(s)
	if loop and s is AudioStreamWAV:
		var w := (s as AudioStreamWAV).duplicate() as AudioStreamWAV
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_begin = 0
		w.loop_end = w.data.size() / 2
		s = w
		if OS.has_feature("web") and not AudioServer.is_stream_registered_as_sample(s):
			AudioServer.register_stream_as_sample(s)
	simpanan[kunci] = s
	return s

func _pemutar(nama: String, bus: String) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	p.stream = _stream(nama, true)
	p.volume_db = -80.0
	p.bus = bus
	add_child(p)
	p.play()
	return p

static func muat_semua() -> int:
	for berkas in DirAccess.get_files_at(FOLDER):
		var nama := berkas.trim_suffix(".remap").trim_suffix(".import")
		if nama.ends_with(".wav") or nama.ends_with(".ogg"):
			_stream(nama.get_basename())
	return simpanan.size()

static func siapkan_sampel() -> void:
	if sampel_siap:
		return
	sampel_siap = true
	daftarkan_sampel()
	muat_semua()

static func daftarkan_sampel() -> int:
	if not OS.has_feature("web"):
		return 0
	var n := 0
	for berkas in DirAccess.get_files_at(FOLDER):
		var nama := berkas.trim_suffix(".remap").trim_suffix(".import")
		if not (nama.ends_with(".wav") or nama.ends_with(".ogg")):
			continue
		var s := load(FOLDER + nama) as AudioStream
		if s != null and not AudioServer.is_stream_registered_as_sample(s):
			AudioServer.register_stream_as_sample(s)
			n += 1
	return n

func _ready() -> void:
	siapkan_bus()
	siapkan_sampel()
	mesin = _pemutar("mesin", "Mesin")
	gesekan = _pemutar("drift", "SFX")
	angin = _pemutar("angin", "SFX")
	api_turbo = _pemutar("api_turbo", "SFX")
	for i in 8:
		var p := AudioStreamPlayer.new()
		add_child(p)
		efek.append(p)
	for i in 6:
		var p3 := AudioStreamPlayer3D.new()
		p3.unit_size = 9.0
		p3.max_distance = 90.0
		p3.doppler_tracking = AudioStreamPlayer3D.DOPPLER_TRACKING_PHYSICS_STEP
		add_child(p3)
		efek_3d.append(p3)

func ikat(k: KartController, r: RaceManager, semua: Array[KartController] = [], tabrakan: KartTabrakan = null) -> void:
	kart = k
	race = r
	r.hitung_mundur.connect(func(_angka: int) -> void: bunyi("hitung", -4.0, 1.0, "SFX"))
	r.balapan_mulai.connect(func() -> void: bunyi("mulai", -3.0, 1.0, "SFX"))
	r.pemain_selesai.connect(func() -> void: bunyi("selesai", -2.0, 1.0, "SFX"))
	for lain in semua:
		lain.benturan.connect(_saat_benturan.bind(lain))
		lain.bereaksi.connect(_saat_reaksi.bind(lain))
		if lain != kart:
			var p := AudioStreamPlayer3D.new()
			p.stream = _stream("mesin", true)
			p.bus = "Mesin"
			p.unit_size = 7.0
			p.max_distance = 80.0
			p.volume_db = -80.0
			p.pitch_scale = randf_range(0.95, 1.05)
			p.doppler_tracking = AudioStreamPlayer3D.DOPPLER_TRACKING_PHYSICS_STEP
			p.position = Vector3(0, 0.6, 0)
			lain.add_child(p)
			p.play()
			mesin_rival[lain] = p
			boost_rival[lain] = false
	if tabrakan != null:
		tabrakan.gesekan_kart.connect(_saat_gesek)

func _hitung(nama: String) -> void:
	jumlah_bunyi[nama] = int(jumlah_bunyi.get(nama, 0)) + 1

func bunyi(nama: String, volume_db := -6.0, nada := 1.0, bus := "SFX") -> void:
	_hitung(nama)
	var pilih: AudioStreamPlayer = efek[0]
	for p in efek:
		if not p.playing:
			pilih = p
			break
	pilih.stream = _stream(nama)
	pilih.volume_db = volume_db
	pilih.pitch_scale = nada
	pilih.bus = bus
	pilih.play()

func bunyi_3d(nama: String, posisi: Vector3, volume_db := -6.0, nada := 1.0, bus := "SFX") -> void:
	_hitung(nama)
	var p := efek_3d[giliran_3d]
	giliran_3d = (giliran_3d + 1) % efek_3d.size()
	p.stream = _stream(nama)
	p.global_position = posisi
	p.volume_db = volume_db
	p.pitch_scale = nada
	p.bus = bus
	p.play()

func _saat_benturan(kekuatan: float, titik: Vector3, _normal: Vector3, lawan: Node, k: KartController) -> void:
	if lawan != null and k.get_instance_id() > lawan.get_instance_id():
		return
	var nama := "tabrak_kart" if lawan != null else "benturan"
	var vol := lerpf(-16.0, -1.0, clampf(kekuatan / 14.0, 0.0, 1.0)) + (4.0 if lawan != null else 0.0)
	var nada := randf_range(0.9, 1.1) * (1.12 if kekuatan < 4.0 else 1.0)
	if k == kart or lawan == kart:
		bunyi(nama, vol, nada)
	else:
		bunyi_3d(nama, titik, vol + 4.0, nada)

func _saat_gesek(a: KartController, b: KartController, titik: Vector3) -> void:
	if a == kart or b == kart:
		bunyi("gesek", -9.0, randf_range(0.9, 1.15))
	else:
		bunyi_3d("gesek", titik, -4.0, randf_range(0.9, 1.15))

func _saat_reaksi(jenis: String, k: KartController) -> void:
	var nama: String = SUARA_REAKSI.get(jenis, "")
	if nama == "":
		return
	var nada: float = float(DaftarKarakter.ambil(k.sheet, "nada")) * randf_range(0.96, 1.04)
	if k == kart:
		bunyi(nama, -3.0, nada, "Suara")
	elif kart != null and k.global_position.distance_to(kart.global_position) < 28.0:
		bunyi_3d(nama, k.global_position + Vector3.UP * 1.6, 0.0, nada, "Suara")

static func nada_mesin(k: KartController) -> float:
	var maks := maxf(k.stats.boost_kecepatan, 1.0)
	var rasio := clampf(absf(k.kecepatan) / maks, 0.0, 1.0)
	return 0.72 + rasio * 1.6 + k.kontrol.throttle * 0.08

func _process(dt: float) -> void:
	if kart == null or not is_instance_valid(kart):
		return
	var maks := maxf(kart.stats.boost_kecepatan, 1.0)
	var rasio := clampf(absf(kart.kecepatan) / maks, 0.0, 1.0)
	var jalan := race != null and race.tahap != RaceManager.Tahap.MENUNGGU and not diam
	var halus := 1.0 - exp(-8.0 * dt)
	mesin.pitch_scale = lerpf(mesin.pitch_scale, nada_mesin(kart), halus)
	mesin.volume_db = (lerpf(-20.0, -8.0, rasio) + kart.kontrol.throttle * 2.0) if jalan else -80.0
	angin.volume_db = lerpf(angin.volume_db, lerpf(-42.0, -13.0, pow(rasio, 1.4)) if jalan else -80.0, halus)
	angin.pitch_scale = 0.8 + rasio * 0.5
	var turbo_nyala := jalan and kart.waktu_boost > 0.0
	api_turbo.volume_db = lerpf(api_turbo.volume_db, -7.0 if turbo_nyala else -80.0, 1.0 - exp(-(12.0 if turbo_nyala else 5.0) * dt))
	api_turbo.pitch_scale = 0.9 + rasio * 0.25
	var target_gesek := -80.0
	if kart.drift_aktif and kart.kecepatan > 4.0:
		target_gesek = -11.0
	elif absf(kart.kemudi_halus) > 0.75 and kart.kecepatan > 16.0:
		target_gesek = -21.0
	elif kart.dorongan.length() > 2.5:
		target_gesek = -15.0
	gesekan.volume_db = lerpf(gesekan.volume_db, target_gesek, 1.0 - exp(-14.0 * dt))
	gesekan.pitch_scale = 0.95 + rasio * 0.12
	var boost := kart.waktu_boost > 0.0
	if boost and not boost_lalu:
		bunyi("boost", -5.0)
	boost_lalu = boost
	for lain in mesin_rival.keys():
		if not is_instance_valid(lain):
			continue
		var p: AudioStreamPlayer3D = mesin_rival[lain]
		p.pitch_scale = lerpf(p.pitch_scale, nada_mesin(lain), halus)
		p.volume_db = -2.0 if jalan else -80.0
		var b: bool = (lain as KartController).waktu_boost > 0.0
		if b and not boost_rival[lain]:
			bunyi_3d("boost", (lain as KartController).global_position, -4.0)
		boost_rival[lain] = b
	if race != null:
		var p0 := race.pemain()
		if p0.putaran > putaran_lalu and not p0.selesai:
			bunyi("putaran", -5.0)
		putaran_lalu = p0.putaran
