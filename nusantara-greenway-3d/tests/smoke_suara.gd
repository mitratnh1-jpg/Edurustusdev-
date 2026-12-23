extends SceneTree

var main: Node3D
var frame := 0
var gagal := 0
var pitch_awal := 0.0
var efek_pernah := false
var gesek_pernah := false

func _initialize() -> void:
	var scene: PackedScene = load("res://scenes/main/main.tscn")
	main = scene.instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _physics_process(_dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("rutu")
	if main.suara != null:
		for p in main.suara.efek:
			if p.playing:
				efek_pernah = true
		if main.suara.gesekan.volume_db > -40.0:
			gesek_pernah = true
	if frame == 190 and main.suara != null:
		pitch_awal = main.suara.mesin.pitch_scale
	if frame == 200:
		main.kart.ai = RivalController.new(main.trek, 1.0, 0.0)
	if frame == 899:
		cek(main.suara.mesin.pitch_scale > pitch_awal + 0.3, "nada mesin naik mengikuti kecepatan (%.2f)" % main.suara.mesin.pitch_scale)
	if frame == 900:
		var k: KartController = main.kart
		var r: KartController = main.karts[1]
		var maju := Vector3(-sin(k.heading), 0, -cos(k.heading))
		r.ai = null
		r.terkunci = true
		r.global_position = k.global_position + maju * 6.0
		k.ai = null
		k.kecepatan = 20.0
	if frame == 1000:
		var jb: Dictionary = main.suara.jumlah_bunyi
		cek(AudioServer.get_bus_index("Mesin") > 0 and AudioServer.get_bus_index("SFX") > 0 and AudioServer.get_bus_index("Suara") > 0, "bus Mesin/SFX/Suara ada")
		cek(main.suara.mesin_rival.size() == 3, "3 mesin rival berupa suara 3D")
		var hidup := 0
		for p in main.suara.mesin_rival.values():
			if p.playing:
				hidup += 1
		cek(hidup == 3, "mesin rival menyala (%d)" % hidup)
		cek(int(jb.get("tabrak_kart", 0)) >= 1, "bunyi tabrakan kart terputar (%d)" % int(jb.get("tabrak_kart", 0)))
		var vokal := 0
		for kunci in jb.keys():
			if str(kunci).begins_with("suara_"):
				vokal += int(jb[kunci])
		cek(vokal >= 1, "suara karakter bereaksi (%d) %s" % [vokal, str(jb)])
		cek(main.suara.angin.volume_db > -60.0, "suara angin terdengar saat melaju")
		cek(main.suara != null, "pengelola suara dibuat")
		var m := main.get_node("PemutarMusik") as PemutarMusik
		cek(m.kini == "balap" and m.pemutar.playing and m.pemutar.volume_db > -1.0, "musik balap diputar (%s, %.1f dB)" % [m.kini, m.pemutar.volume_db])
		for nama in ["balap", "jelajah", "tegang"]:
			var lagu := load(PemutarMusik.FOLDER + nama + ".ogg") as AudioStreamOggVorbis
			cek(lagu != null and lagu.get_length() > 25.0, "musik %s ada (%.1f detik)" % [nama, lagu.get_length()])
		PemutarMusik.nyala = false
		m._process(1.0)
		m._process(1.0)
		m._process(1.0)
		cek(m.kini == "" and not m.pemutar.playing, "musik bisa dimatikan sendiri")
		PemutarMusik.nyala = true
		cek(main.suara.mesin.playing, "suara mesin menyala")
		cek(efek_pernah, "efek suara (hitung mundur) terputar")
		cek(main.suara.mesin.stream.loop_mode == AudioStreamWAV.LOOP_FORWARD, "mesin berulang")
	if frame == 1000:
		print("SELESAI gagal=%d pitch=%.2f gesek=%s" % [gagal, main.suara.mesin.pitch_scale, str(gesek_pernah)])
		quit()
	return false
