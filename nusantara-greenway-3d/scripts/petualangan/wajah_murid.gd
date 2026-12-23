class_name WajahMurid
extends RefCounted

const POSE := {
	"santai": {"muka": "santai", "angguk": 0.0},
	"fokus": {"muka": "fokus", "angguk": 0.05},
	"tegang": {"muka": "sedih", "angguk": -0.04},
	"semangat": {"muka": "senang", "angguk": 0.06},
	"gembira": {"muka": "semangat", "angguk": -0.08},
	"terkejut": {"muka": "terkejut", "angguk": -0.14},
	"kecewa": {"muka": "sedih", "angguk": 0.2},
	"senyum": {"muka": "santai", "angguk": -0.04},
	"penasaran": {"muka": "santai", "angguk": 0.03, "miring": 0.14},
	"lelah": {"muka": "santai", "angguk": 0.12},
}
const TERTUTUP: Array[String] = ["semangat", "kedip"]
const TAHAN_MUKA := 0.12
const LIRIK_X := 0.016
const LIRIK_Y := 0.007

var tubuh: TubuhMurid
var muka: Dictionary = {}
var bahan: ShaderMaterial
var tampil := "santai"
var dipilih := "santai"
var lama_muka := 1.0
var angguk := 0.0
var geleng := 0.0
var fase := 0.0
var kedip := -1.0
var tunggu_kedip := 2.5
var kedip_lagi := false
var lirik := Vector2.ZERO
var lirik_sasaran := Vector2.ZERO
var tunggu_lirik := 1.0
var pose_miring := 0.0
var toleh := 0.0
var toleh_sasaran := 0.0
var tunggu_toleh := 3.0
var bebas_toleh := false

func siapkan(t: TubuhMurid) -> void:
	tubuh = t
	tunggu_kedip = randf_range(1.0, 3.5)
	for mi: MeshInstance3D in t.tempat_wajah.get_children():
		if bahan == null:
			bahan = mi.mesh.surface_get_material(0).duplicate() as ShaderMaterial
		mi.set_surface_override_material(0, bahan)
		muka[String(mi.name).trim_prefix("Wajah_")] = mi

func goyang(kuat: float) -> void:
	geleng = maxf(geleng, clampf(kuat, 0.2, 1.0))
	if tubuh != null:
		tubuh.sentak(geleng)

func perbarui(dt: float, nama: String, lihat: float, tunduk := 0.0) -> void:
	if tubuh == null:
		return
	var p: Dictionary = POSE.get(nama, POSE["santai"])
	pose_miring = lerpf(pose_miring, p.get("miring", 0.0), 1.0 - exp(-5.0 * dt))
	angguk = lerpf(angguk, p["angguk"], 1.0 - exp(-6.0 * dt))
	lama_muka += dt
	if String(p["muka"]) != dipilih and lama_muka > TAHAN_MUKA:
		dipilih = p["muka"]
		lama_muka = 0.0
	var tutup := _kedip(dt)
	_pasang("kedip" if tutup < 0.5 and not dipilih in TERTUTUP and dipilih != "terkejut" else dipilih)
	_lirik(dt, nama)
	bahan.set_shader_parameter("lirik", lirik)
	fase += dt
	geleng = maxf(geleng - dt * 1.6, 0.0)
	var gl := sin(fase * 26.0) * 0.22 * geleng
	tubuh.atur_kepala(Basis(Vector3.UP, lihat + toleh + gl) * Basis(Vector3.FORWARD, pose_miring + sin(fase * 0.9) * 0.02) * Basis(Vector3.RIGHT, angguk + tunduk + sin(fase * 2.2) * 0.015))

func _pasang(nama: String) -> void:
	if nama == tampil or not muka.has(nama):
		return
	(muka[tampil] as Node3D).visible = false
	(muka[nama] as Node3D).visible = true
	tampil = nama

func _kedip(dt: float) -> float:
	tunggu_kedip -= dt
	if tunggu_kedip <= 0.0 and kedip < 0.0:
		kedip = 0.0
		if kedip_lagi:
			kedip_lagi = false
			tunggu_kedip = 1.8 + randf() * 3.2
		else:
			kedip_lagi = randf() < 0.22
			tunggu_kedip = 0.22 if kedip_lagi else 1.8 + randf() * 3.2
	if kedip < 0.0:
		return 1.0
	kedip += dt
	var u := kedip / 0.16
	if u >= 1.0:
		kedip = -1.0
		return 1.0
	return 1.0 - sin(u * PI) * 0.92

func _lirik(dt: float, nama: String) -> void:
	tunggu_lirik -= dt
	if tunggu_lirik <= 0.0:
		var jauh := 0.35 if nama in ["fokus", "semangat", "tegang"] else 1.0
		lirik_sasaran = Vector2(randf_range(-1.0, 1.0) * LIRIK_X * jauh, randf_range(-0.6, 1.0) * LIRIK_Y * jauh)
		if randf() < 0.35:
			lirik_sasaran = Vector2.ZERO
		tunggu_lirik = 0.6 + randf() * 2.2
	lirik = lirik.lerp(lirik_sasaran, 1.0 - exp(-22.0 * dt))
	tunggu_toleh -= dt
	if tunggu_toleh <= 0.0:
		toleh_sasaran = randf_range(-0.5, 0.5) if bebas_toleh and randf() < 0.7 else 0.0
		if toleh_sasaran != 0.0:
			lirik_sasaran = Vector2(signf(toleh_sasaran) * LIRIK_X, 0.0)
			tunggu_lirik = 0.9
		tunggu_toleh = 2.2 + randf() * 3.0
	if not bebas_toleh:
		toleh_sasaran = 0.0
	toleh = lerpf(toleh, toleh_sasaran, 1.0 - exp(-3.5 * dt))
