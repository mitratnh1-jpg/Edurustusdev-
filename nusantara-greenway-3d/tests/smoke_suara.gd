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
	if frame == 900:
		cek(main.suara != null, "pengelola suara dibuat")
		cek(main.suara.mesin.playing, "suara mesin menyala")
		cek(main.suara.mesin.pitch_scale > pitch_awal + 0.3, "nada mesin naik mengikuti kecepatan")
		cek(efek_pernah, "efek suara (hitung mundur) terputar")
		cek(main.suara.mesin.stream.loop_mode == AudioStreamWAV.LOOP_FORWARD, "mesin berulang")
		print("SELESAI gagal=%d pitch=%.2f gesek=%s" % [gagal, main.suara.mesin.pitch_scale, str(gesek_pernah)])
		quit()
	return false
