class_name KartRig
extends Node3D

const SKALA := 0.95
const JARI_RODA := 0.34
const LEBAR_RODA := 0.24
const PUTAR_KEMUDI_MAKS := 0.48
const MIRING_MAKS := 0.12
const SKALA_MODEL := 1.12
const PEKAT_BAYANGAN := 0.86

const WARNA_RAMBUT := "39251f"
const WARNA_KULIT := "f2c5a5"
const FOLDER_RUTU := "res://assets/rutu/"
const WAJAH := {
	"santai": "wajah_gembira",
	"fokus": "wajah_fokus",
	"tegang": "wajah_tegang",
	"semangat": "wajah_semangat",
	"gembira": "wajah_tawa",
	"terkejut": "wajah_terkejut",
	"kedip": "wajah_kedip",
	"kecewa": "wajah_sedih",
}
const PALET := {
	"rutu": {"badan": "1264c8", "aksen": "ffc928"},
	"kira": {"badan": "d946a8", "aksen": "7c3aed"},
	"arka": {"badan": "dc2626", "aksen": "f1f5f9"},
	"dina": {"badan": "65a30d", "aksen": "facc15"},
}

var sheet := "rutu"
var akar: Node3D
var badan: Node3D
var roda: Array[Node3D] = []
var roda_depan: Array[Node3D] = []
var wajah_depan: MeshInstance3D
var bahan_wajah: StandardMaterial3D
var tekstur_wajah: Dictionary = {}
var nama_wajah := ""
var api_knalpot: Array[Node3D] = []
var cahaya_turbo: MeshInstance3D
var kuat_turbo := 0.0
var fase_api := 0.0
var lampu_rem: Array[MeshInstance3D] = []
var bayangan: MeshInstance3D
var tangan_angkat := 0
var waktu_rayakan := 0.0
var asap: CPUParticles3D
var percikan: CPUParticles3D
var bahan: Dictionary = {}
var yaw_visual := 0.0
var kemudi_visual := 0.0
var basis_halus := Basis.IDENTITY
var basis_antara := Basis.IDENTITY
var ekspresi := "fokus"
var waktu_kejut := 0.0
var kerlip := 0.0
var goyang := 0.0
var model: KartModel
var ekspresi_paksa := ""
var waktu_paksa := 0.0
var fase_goyang := 0.0
var miring_badan := 0.0
var fase_getar := 0.0
var angguk_badan := 0.0
var laju_lalu := 0.0
var percepatan := 0.0
var turun_badan := 0.0
var laju_turun := 0.0
var tinggi_tanah := 0.0
var normal_tanah := Vector3.UP
var di_tanah := true

func _init(id_sheet := "rutu") -> void:
	sheet = id_sheet

func _warna(kunci: String) -> Color:
	var p: Dictionary = PALET[DaftarKarakter.dasar(sheet)]
	return Color(p[kunci])

func _bahan(kunci: String, warna: Color, logam := 0.1, kasar := 0.45, pancar := Color.BLACK) -> StandardMaterial3D:
	if bahan.has(kunci):
		return bahan[kunci]
	var m := StandardMaterial3D.new()
	m.albedo_color = warna
	m.metallic = logam
	m.roughness = kasar
	if pancar != Color.BLACK:
		m.emission_enabled = true
		m.emission = pancar
		m.emission_energy_multiplier = 1.6
	bahan[kunci] = m
	return m

func _kotak(induk: Node3D, ukuran: Vector3, pos: Vector3, warna: Color) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = ukuran
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	mi.material_override = _bahan("k%s" % warna.to_html(), warna, 0.12, 0.38)
	induk.add_child(mi)
	return mi

func _bola(induk: Node3D, jari: float, pos: Vector3, warna: Color, skala := Vector3.ONE) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = jari
	mesh.height = jari * 2.0
	mesh.radial_segments = 14
	mesh.rings = 8
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	mi.scale = skala
	mi.material_override = _bahan("b%s" % warna.to_html(), warna, 0.0, 0.5)
	induk.add_child(mi)
	return mi

func _silinder(induk: Node3D, jari: float, tinggi: float, pos: Vector3, warna: Color, putar_z := 0.0) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.top_radius = jari
	mesh.bottom_radius = jari
	mesh.height = tinggi
	mesh.radial_segments = 16
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	mi.rotation.z = putar_z
	mi.material_override = _bahan("s%s" % warna.to_html(), warna, 0.18, 0.4)
	induk.add_child(mi)
	return mi

func _ready() -> void:
	akar = Node3D.new()
	add_child(akar)
	badan = Node3D.new()
	badan.rotation.y = PI
	badan.scale = Vector3.ONE * SKALA
	akar.add_child(badan)
	if KartModel.tersedia(sheet):
		model = KartModel.new(sheet)
		model.scale = Vector3.ONE * SKALA_MODEL
		badan.add_child(model)
		_bangun_api(Vector3(0.13, 0.3, -1.11) * SKALA_MODEL)
	else:
		_bangun_kart()
		_bangun_pengemudi()
	_bangun_efek()
	cahaya_turbo = EfekBenturan.kilau(5.6, Color("ff8a2a"), false)
	cahaya_turbo.top_level = true
	add_child(cahaya_turbo)

func _bangun_kart() -> void:
	var utama := _warna("badan")
	var aksen := _warna("aksen")
	var gelap := Color("202936")
	var karet := Color("171b22")
	var putih := Color("f3f5f8")
	_kotak(badan, Vector3(1.55, 0.28, 2.05), Vector3(0, 0.48, 0), utama)
	_kotak(badan, Vector3(1.08, 0.22, 0.72), Vector3(0, 0.53, 0.93), aksen)
	_kotak(badan, Vector3(0.82, 0.10, 0.48), Vector3(0, 0.69, 0.93), putih)
	_kotak(badan, Vector3(0.28, 0.25, 1.35), Vector3(-0.78, 0.47, 0.02), aksen)
	_kotak(badan, Vector3(0.28, 0.25, 1.35), Vector3(0.78, 0.47, 0.02), aksen)
	_kotak(badan, Vector3(1.7, 0.22, 0.25), Vector3(0, 0.42, -1.08), gelap)
	_kotak(badan, Vector3(1.85, 0.10, 0.38), Vector3(0, 0.91, -0.93), utama)
	_kotak(badan, Vector3(1.9, 0.045, 0.12), Vector3(0, 0.97, -0.93), aksen)
	_kotak(badan, Vector3(0.62, 0.62, 0.55), Vector3(0, 0.86, -0.22), gelap)
	_kotak(badan, Vector3(0.035, 0.36, 0.52), Vector3(-0.94, 0.58, 0.05), putih)
	_kotak(badan, Vector3(0.04, 0.26, 0.22), Vector3(-0.965, 0.58, 0.05), utama)
	_kotak(badan, Vector3(0.035, 0.36, 0.52), Vector3(0.94, 0.58, 0.05), putih)
	_kotak(badan, Vector3(0.04, 0.26, 0.22), Vector3(0.965, 0.58, 0.05), utama)
	for x in [-0.91, 0.91]:
		for z in [-0.68, 0.72]:
			var poros := Node3D.new()
			poros.position = Vector3(x, 0.36, z)
			badan.add_child(poros)
			var ban := _silinder(poros, JARI_RODA, LEBAR_RODA, Vector3.ZERO, karet, PI * 0.5)
			var sisi := 1.0 if x > 0 else -1.0
			var cakram := _kuad_bertekstur(poros, "roda_emas", Vector2(JARI_RODA * 2.1, JARI_RODA * 2.15), Vector3(sisi * (LEBAR_RODA * 0.5 + 0.012), 0, 0), sisi * PI * 0.5, false)
			cakram.material_override.roughness = 0.5
			roda.append(poros)
			if z > 0:
				roda_depan.append(poros)
	for x in [-0.48, 0.48]:
		var lensa := _kotak(badan, Vector3(0.22, 0.11, 0.045), Vector3(x, 0.64, 1.30), Color("fff4bf"))
		lensa.material_override = _bahan("lampu_depan", Color("fff4bf"), 0.0, 0.2, Color("fff0a8"))
	for x in [-0.58, 0.58]:
		var lensa2 := _kuad_bertekstur(badan, "lampu_belakang", Vector2(0.42, 0.27), Vector3(x, 0.6, -1.236), PI)
		lensa2.material_override.albedo_color = Color(0.72, 0.72, 0.72)
		lampu_rem.append(lensa2)
	for x in [-0.25, 0.25]:
		_silinder(badan, 0.11, 0.32, Vector3(x, 0.42, -1.25), Color("9aa5b1"), PI * 0.5)
		api_knalpot.append(_buat_jet(Vector3(x, 0.42, -1.41), 0.1))

func _bangun_api(ujung: Vector3) -> void:
	for x in [-ujung.x, ujung.x]:
		api_knalpot.append(_buat_jet(Vector3(x, ujung.y, ujung.z), 0.085 * SKALA_MODEL))

static var _bahan_jet: ShaderMaterial

static func bahan_jet() -> ShaderMaterial:
	if _bahan_jet != null:
		return _bahan_jet
	var sh := Shader.new()
	sh.code = "shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;
uniform float inti = 0.0;
uniform float panjang = 0.5;
varying float jarak;
void vertex() { jarak = clamp(0.5 - VERTEX.y / panjang, 0.0, 1.0); }
void fragment() {
	float v = jarak;
	float kedip = 0.8 + 0.2 * sin(TIME * 53.0 + v * 18.0) * sin(TIME * 31.0 - v * 9.0);
	vec3 panas = mix(vec3(1.0, 0.85, 0.45), vec3(1.0, 0.42, 0.06), smoothstep(0.0, 0.35, v));
	vec3 warna = mix(panas, vec3(0.8, 0.1, 0.02), smoothstep(0.35, 0.9, v));
	warna = mix(warna, vec3(0.6, 0.85, 1.0), inti * (1.0 - smoothstep(0.0, 0.25, v)));
	float tepi = pow(clamp(abs(dot(NORMAL, VIEW)), 0.0, 1.0), 1.2);
	float a = (1.0 - smoothstep(0.2, 0.95, v)) * tepi * kedip * 1.3;
	ALBEDO = warna * mix(1.1, 1.4, inti);
	ALPHA = clamp(a * mix(0.85, 1.0, inti), 0.0, 1.0);
}
"
	_bahan_jet = ShaderMaterial.new()
	_bahan_jet.shader = sh
	return _bahan_jet

func _buat_jet(ujung: Vector3, jari: float) -> Node3D:
	var jet := Node3D.new()
	jet.position = ujung
	badan.add_child(jet)
	for lapis in [[1.3, 0.0, 0.85], [0.65, 1.0, 0.4]]:
		var c := CylinderMesh.new()
		c.top_radius = jari * float(lapis[0])
		c.bottom_radius = jari * float(lapis[0]) * 0.45
		c.height = float(lapis[2])
		c.radial_segments = 12
		c.rings = 3
		c.cap_top = false
		c.cap_bottom = false
		var mi := MeshInstance3D.new()
		mi.mesh = c
		mi.basis = Basis(Vector3.RIGHT, PI / 2.0)
		mi.position = Vector3(0, 0, -float(lapis[2]) / 2.0)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var m := KartRig.bahan_jet().duplicate() as ShaderMaterial
		m.set_shader_parameter("inti", float(lapis[1]))
		m.set_shader_parameter("panjang", float(lapis[2]))
		mi.material_override = m
		jet.add_child(mi)
	jet.visible = false
	return jet

func _kuad_bertekstur(induk: Node3D, nama_berkas: String, ukuran: Vector2, pos: Vector3, putar_y := 0.0, tanpa_bayangan := true) -> MeshInstance3D:
	var kuad := QuadMesh.new()
	kuad.size = ukuran
	var m := StandardMaterial3D.new()
	m.albedo_texture = load(FOLDER_RUTU + nama_berkas + ".png")
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	m.alpha_scissor_threshold = 0.4
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	if tanpa_bayangan:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var mi := MeshInstance3D.new()
	mi.mesh = kuad
	mi.material_override = m
	mi.position = pos
	mi.rotation.y = putar_y
	induk.add_child(mi)
	return mi

func _bangun_pengemudi() -> void:
	var putih := Color("f3f5f8")
	var rambut := Color(WARNA_RAMBUT)
	var pengemudi := Node3D.new()
	pengemudi.position = Vector3(0, 0.94, -0.12)
	badan.add_child(pengemudi)
	_kotak(pengemudi, Vector3(0.58, 0.55, 0.42), Vector3(0, 0.16, -0.02), putih)
	_kotak(pengemudi, Vector3(0.10, 0.34, 0.045), Vector3(0, 0.12, 0.205), Color("e83c42"))
	wajah_depan = _kuad_bertekstur(pengemudi, WAJAH["santai"], Vector2(1.12, 1.0), Vector3(0, 0.95, 0.34))
	bahan_wajah = wajah_depan.material_override as StandardMaterial3D
	nama_wajah = WAJAH["santai"]
	_kuad_bertekstur(pengemudi, "kepala_belakang", Vector2(1.12, 1.02), Vector3(0, 0.95, -0.34), PI)
	var setir := _kuad_bertekstur(pengemudi, "setir", Vector2(0.5, 0.48), Vector3(0, 0.42, 0.5))
	setir.rotation.x = -0.5
	var lengan_k := _kotak(pengemudi, Vector3(0.16, 0.16, 0.55), Vector3(-0.31, 0.39, 0.26), putih)
	lengan_k.rotation.x = -0.35
	var lengan_n := _kotak(pengemudi, Vector3(0.16, 0.16, 0.55), Vector3(0.31, 0.39, 0.26), putih)
	lengan_n.rotation.x = -0.35

func _bangun_efek() -> void:
	asap = _partikel(Color(0.85, 0.85, 0.85, 0.55), 0.9, 1.6, Vector3(0, 0.4, 1.2))
	percikan = _partikel(Color(1.0, 0.6, 0.15, 0.9), 0.35, 5.0, Vector3(0, 0.36, -1.4))
	percikan.direction = Vector3(0, 0.3, -1.0)
	percikan.spread = 16.0
	percikan.amount = 18
	percikan.scale_amount_min = 0.04
	percikan.scale_amount_max = 0.09
	percikan.gravity = Vector3(0, -3.0, 0)
	bayangan = MeshInstance3D.new()
	var kuad := QuadMesh.new()
	kuad.size = Rakit.UKURAN_BAYANGAN_KART
	bayangan.mesh = kuad
	bayangan.material_override = Rakit.bahan_bayangan_kart(PEKAT_BAYANGAN)
	bayangan.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	bayangan.top_level = true
	add_child(bayangan)

func _partikel(warna: Color, umur: float, kecepatan: float, pos: Vector3) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.emitting = false
	p.amount = 24
	p.lifetime = umur
	p.local_coords = false
	p.direction = Vector3(0, 1, 0)
	p.spread = 35.0
	p.initial_velocity_min = kecepatan * 0.5
	p.initial_velocity_max = kecepatan
	p.gravity = Vector3(0, 0.5, 0)
	p.scale_amount_min = 0.25
	p.scale_amount_max = 0.5
	p.mesh = EfekBenturan.butiran(1.05, warna)
	p.position = pos * SKALA
	badan.add_child(p)
	return p

func kejut(kekuatan := 6.0, _oleh_kart := false) -> void:
	waktu_kejut = 0.9
	goyang = clampf(kekuatan / 10.0, 0.25, 1.0)
	if model != null:
		model.goyang_kepala(goyang)

func rayakan(tangan: int, lama: float) -> void:
	tangan_angkat = tangan
	waktu_rayakan = lama
	tunjukkan("gembira", lama)

func tunjukkan(nama: String, durasi: float) -> void:
	ekspresi_paksa = nama
	waktu_paksa = durasi
	if nama == "gembira" or nama == "semangat":
		goyang = maxf(goyang, 0.2)

func _pilih_ekspresi(drift: bool, boost: bool, kecepatan: float, rem: bool) -> String:
	if waktu_paksa > 0.0:
		return ekspresi_paksa
	if waktu_kejut > 0.0:
		return "terkejut"
	if boost:
		return "gembira"
	if drift:
		return "semangat"
	if rem and kecepatan > 4.0:
		return "tegang"
	if kecepatan > 14.0:
		return "fokus"
	return "santai"

func _terapkan_ekspresi(nama: String, dt: float) -> void:
	if bahan_wajah == null:
		return
	kerlip -= dt
	var pejam := kerlip < 0.0 and kerlip > -0.12
	if kerlip < -0.12:
		kerlip = 2.0 + randf() * 3.0
	var kunci: String = WAJAH.get(nama, WAJAH["santai"])
	if pejam and (nama == "santai" or nama == "fokus"):
		kunci = WAJAH["kedip"]
	if kunci == nama_wajah:
		return
	nama_wajah = kunci
	if not tekstur_wajah.has(kunci):
		tekstur_wajah[kunci] = load(FOLDER_RUTU + kunci + ".png")
	bahan_wajah.albedo_texture = tekstur_wajah[kunci]

func perbarui(dt: float, kemudi: float, drift: bool, arah_drift: float, kecepatan: float, normal: Vector3, heading: float, boost := false, rem := false) -> void:
	waktu_kejut = maxf(waktu_kejut - dt, 0.0)
	waktu_paksa = maxf(waktu_paksa - dt, 0.0)
	var target_yaw := 0.0
	if drift:
		target_yaw = arah_drift * 0.45
	yaw_visual = lerpf(yaw_visual, target_yaw, 1.0 - exp(-8.0 * dt))
	kemudi_visual = lerpf(kemudi_visual, kemudi, 1.0 - exp(-10.0 * dt))
	var maju := Vector3(-sin(heading), 0, -cos(heading))
	var atas := normal.normalized() if normal.length_squared() > 0.25 else Vector3.UP
	var depan := (maju - atas * maju.dot(atas)).normalized()
	var kanan := depan.cross(atas).normalized()
	var target_basis := Basis(kanan, atas, -depan).orthonormalized()
	var ikut := 1.0 - exp(-24.0 * dt)
	basis_antara = basis_antara.orthonormalized().slerp(target_basis, ikut)
	basis_halus = basis_halus.orthonormalized().slerp(basis_antara, ikut)
	akar.global_basis = basis_halus
	badan.rotation.y = PI - yaw_visual
	var miring := kemudi_visual * MIRING_MAKS * (1.45 if drift else 1.0)
	miring_badan = lerpf(miring_badan, miring, 1.0 - exp(-6.0 * dt))
	if dt > 0.0:
		percepatan = lerpf(percepatan, clampf((kecepatan - laju_lalu) / dt, -30.0, 30.0), 1.0 - exp(-8.0 * dt))
	laju_lalu = kecepatan
	angguk_badan = lerpf(angguk_badan, clampf(-percepatan * 0.0035, -0.05, 0.07), 1.0 - exp(-7.0 * dt))
	laju_turun = (laju_turun - turun_badan * 150.0 * dt) / (1.0 + 20.0 * dt)
	turun_badan += laju_turun * dt
	if turun_badan < -0.09 or turun_badan > 0.07:
		turun_badan = clampf(turun_badan, -0.09, 0.07)
		laju_turun = 0.0
	var ayun_posisi := Vector3(0, turun_badan + 0.004 * sin(fase_getar) * clampf(absf(kecepatan) / 10.0, 0.0, 1.0), 0)
	var ayun_putar := Vector3(angguk_badan, 0, miring_badan)
	fase_getar = fposmod(fase_getar + dt * 47.0, TAU)
	if goyang > 0.0:
		goyang = maxf(goyang - dt * 2.2, 0.0)
		fase_goyang += dt * 38.0
		ayun_putar.z += sin(fase_goyang) * 0.09 * goyang
		ayun_putar.x += sin(fase_goyang * 1.3) * 0.06 * goyang
		ayun_posisi.y += absf(sin(fase_goyang * 0.8)) * 0.1 * goyang
	if model != null:
		model.badan_ayun(ayun_posisi, ayun_putar)
	else:
		badan.position = ayun_posisi
		badan.rotation = Vector3(ayun_putar.x, badan.rotation.y, ayun_putar.z)
	var putar := kecepatan * dt / (JARI_RODA * SKALA)
	for r in roda:
		r.rotate_x(putar)
	for r in roda_depan:
		r.rotation.y = lerpf(r.rotation.y, -kemudi_visual * PUTAR_KEMUDI_MAKS, 1.0 - exp(-10.0 * dt))
	fase_api += dt * 40.0
	var kedip := 1.0 + 0.25 * sin(fase_api) + 0.15 * sin(fase_api * 2.7)
	for a in api_knalpot:
		a.visible = boost
		a.scale = Vector3(0.9 + 0.2 * kedip, 0.9 + 0.2 * kedip, 0.8 + 0.9 * kedip) if boost else Vector3.ONE
	for l in lampu_rem:
		(l.material_override as StandardMaterial3D).albedo_color = Color(1.5, 1.2, 1.2) if rem else Color(0.72, 0.72, 0.72)
	asap.emitting = drift
	percikan.emitting = boost
	var jauh := clampf(global_position.y - tinggi_tanah, 0.0, 6.0)
	var nb := normal_tanah
	var db := (maju - nb * maju.dot(nb)).normalized()
	bayangan.global_transform = Transform3D(Basis(db.cross(nb).normalized(), db, nb).scaled(Vector3.ONE * (1.0 - jauh * 0.09)), Vector3(global_position.x, global_position.y - jauh, global_position.z) + nb * 0.045 + PetaBayangan.arah_jatuh() * (0.06 + jauh * 0.6))
	(bayangan.material_override as StandardMaterial3D).albedo_color.a = PEKAT_BAYANGAN * (1.0 - jauh * 0.14)
	kuat_turbo = lerpf(kuat_turbo, 0.5 * kedip if boost else 0.0, 1.0 - exp(-16.0 * dt))
	EfekBenturan.terangkan(cahaya_turbo, kuat_turbo * (1.0 - jauh * 0.16))
	if cahaya_turbo.visible:
		cahaya_turbo.global_transform = Transform3D(bayangan.global_basis.orthonormalized(), bayangan.global_position - db * 1.9 * SKALA + nb * 0.03)
	ekspresi = _pilih_ekspresi(drift, boost, kecepatan, rem)
	waktu_rayakan = maxf(waktu_rayakan - dt, 0.0)
	if model != null:
		model.rayakan = tangan_angkat if waktu_rayakan > 0.0 else 0
		model.perbarui(dt, kemudi_visual, kecepatan / SKALA / SKALA_MODEL, ekspresi, rem, miring)
	else:
		_terapkan_ekspresi(ekspresi, dt)

func hentak(kuat: float) -> void:
	laju_turun -= clampf(kuat, 0.0, 1.0) * 1.9

func ukur_tanah(ruang: PhysicsDirectSpaceState3D, posisi: Vector3, melayang: bool, roda_teliti: bool) -> void:
	di_tanah = not melayang
	var q := PhysicsRayQueryParameters3D.create(posisi + Vector3.UP * 0.8, posisi + Vector3.DOWN * 6.0, 1)
	var kena := ruang.intersect_ray(q)
	if kena.is_empty():
		tinggi_tanah = posisi.y - 6.0
		normal_tanah = Vector3.UP
	else:
		tinggi_tanah = (kena["position"] as Vector3).y
		normal_tanah = kena["normal"]
	if model == null or not model.siap:
		return
	var atas := model.global_basis.y.normalized()
	var geser := posisi - global_position
	var skala := model.global_basis.y.length()
	for i in model.roda.size():
		if melayang:
			model.target_pegas[i] = -0.07
			continue
		if not roda_teliti:
			model.target_pegas[i] = 0.0
			continue
		var pusat := model.akar.to_global(model.dasar_posisi[i]) + geser
		q.from = pusat + atas * 0.5
		q.to = pusat - atas * 0.9
		var k := ruang.intersect_ray(q)
		if k.is_empty():
			model.target_pegas[i] = -0.05
		else:
			model.target_pegas[i] = (model.jari_roda[i] * skala - (pusat - (k["position"] as Vector3)).dot(atas)) / skala
