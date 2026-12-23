class_name PetaBayangan
extends Node

const LEBAR := [110.0, 110.0, 100.0, 90.0]
const UKURAN := [2048, 1536, 1024, 1024]
const LEBAR_BALAP := 1.5
const TINGGI_KAMERA := 110.0
const DALAM := 240.0
const MAJU := 0.24
const GESER_MAKS := 0.13
const PERIKSA := 24
const GERAK_MAKS := 5
const HALUS_SAMPAI := 1
const JEDA_REKAM := 350
const SUDUT_JANGKAR := 0.9985
const META := "bayang_peta"
const NAMA_LETAK := "gw_bayang_letak"
const NAMA_TERANG := "gw_bayang_terang"
const NAMA_ATUR := "gw_bayang_atur"
const NAMA_PETA := "gw_bayang_peta"
const KODE_REKAM := "shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled;
uniform float dalam = 240.0;
varying float jarak;
void vertex() { jarak = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z / dalam; }
void fragment() {
	float d = clamp(jarak, 0.0, 0.999) * 255.0;
	ALBEDO = vec3(floor(d) / 255.0, floor(fract(d) * 255.0) / 255.0, 0.0);
}
"
const SISIPAN := "
global uniform highp mat4 gw_bayang_letak;
global uniform highp vec4 gw_bayang_atur;
uniform highp sampler2D gw_bayang_peta : filter_nearest, repeat_disable, hint_default_white;
varying highp vec3 gw_di_peta;
global uniform float gw_bayang_terang;
varying float gw_terang;
varying float gw_pantul;
float gw_lihat(ivec2 i, float d) {
	vec2 k = texelFetch(gw_bayang_peta, clamp(i, ivec2(0), ivec2(int(gw_bayang_atur.y) - 1)), 0).rg;
	return smoothstep(-gw_bayang_atur.z, 0.0, k.r + k.g / 255.0 - d);
}
float gw_hitung(vec3 p) {
	vec2 tepi = abs(p.xy - 0.5) * 2.0;
	float jauh = max(tepi.x, tepi.y);
	if (gw_bayang_atur.x < 0.5 || jauh >= 1.0 || p.z >= 0.99) { return 1.0; }
	highp vec2 q = p.xy * gw_bayang_atur.y - 0.5;
	ivec2 i = ivec2(floor(q));
	vec2 f = q - floor(q);
	if (gw_bayang_atur.x > 1.5) {
		i += ivec2(greaterThanEqual(f, vec2(0.5)));
		f = fract(f + 0.5);
		vec3 bx = vec3(1.0 - f.x, 1.0, f.x) * 0.5;
		vec3 by = vec3(1.0 - f.y, 1.0, f.y) * 0.5;
		float jumlah = 0.0;
		for (int y = 0; y < 3; y++) {
			for (int x = 0; x < 3; x++) { jumlah += gw_lihat(i + ivec2(x - 1, y - 1), p.z) * bx[x] * by[y]; }
		}
		return mix(jumlah, 1.0, smoothstep(0.82, 1.0, jauh));
	}
	f = f * f * (3.0 - 2.0 * f);
	float a = mix(gw_lihat(i, p.z), gw_lihat(i + ivec2(1, 0), p.z), f.x);
	float b = mix(gw_lihat(i + ivec2(0, 1), p.z), gw_lihat(i + ivec2(1, 1), p.z), f.x);
	return mix(mix(a, b, f.y), 1.0, smoothstep(0.82, 1.0, jauh));
}
"
const AKHIR_VERTEKS := "
	gw_di_peta = (gw_bayang_letak * vec4((MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz + normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz + vec3(0.00001)) * gw_bayang_atur.w, 1.0)).xyz;
"
const AKHIR_PIKSEL := "
	gw_terang = gw_hitung(gw_di_peta);
	gw_pantul = 0.16 * SPECULAR * SPECULAR;
"
const CAHAYA := "
void light() {
	float hadap = dot(NORMAL, LIGHT);
	float kena = %s;
	vec3 datang = LIGHT_COLOR * ATTENUATION * (LIGHT_IS_DIRECTIONAL ? gw_terang * gw_bayang_terang : 1.0);
	DIFFUSE_LIGHT += datang * (vec3(kena)%s) * 0.31831;
	float kasar2 = max(ROUGHNESS * ROUGHNESS, 0.09);
	float tajam = 2.0 / (kasar2 * kasar2);
	float lurus = clamp(dot(NORMAL, normalize(VIEW + LIGHT)), 0.0, 1.0);
	SPECULAR_LIGHT += datang * SPECULAR_AMOUNT * clamp(hadap, 0.0, 1.0) * gw_pantul * (tajam + 8.0) * 0.0398 * pow(lurus, tajam);
}
"

static var aktif: PetaBayangan
static var _global_siap := false
static var _penerima: Array[ShaderMaterial] = []

var nyala := false
var tingkat := 0
var balap := true
var jangkar: Node3D
var matahari: DirectionalLight3D
var layar: SubViewport
var kamera: Camera3D
var bahan: ShaderMaterial
var benda: Array[Dictionary] = []
var pusat := Vector3.INF
var arah_rekam := Vector3.ZERO
var letak := Transform3D()
var kotor := false
var giliran := 0
var jumlah_rekam := 0
var tunda_pindai := false
var rekam_terakhir := 0

static func siapkan_global() -> void:
	if _global_siap:
		return
	_global_siap = true
	RenderingServer.global_shader_parameter_add(NAMA_LETAK, RenderingServer.GLOBAL_VAR_TYPE_MAT4, Projection())
	RenderingServer.global_shader_parameter_add(NAMA_ATUR, RenderingServer.GLOBAL_VAR_TYPE_VEC4, Vector4(0, 1, 0.001, 0))
	RenderingServer.global_shader_parameter_add(NAMA_TERANG, RenderingServer.GLOBAL_VAR_TYPE_FLOAT, 1.0)

static func terima(kode: String) -> bool:
	return kode.begins_with("shader_type spatial") and not kode.contains("unshaded") and not kode.contains("shadows_disabled") and not kode.contains("void light()")

static func sisipkan(kode: String) -> String:
	siapkan_global()
	var hasil := kode
	if not hasil.contains("void vertex()"):
		hasil = hasil.insert(hasil.find("void fragment()"), "void vertex() {\n}\n")
	hasil = _tambah_akhir(hasil, "void vertex()", AKHIR_VERTEKS)
	hasil = _tambah_akhir(hasil, "void fragment()", AKHIR_PIKSEL)
	hasil = hasil.insert(hasil.find("void vertex()"), SISIPAN)
	var kena := "clamp((hadap + ROUGHNESS) / ((1.0 + ROUGHNESS) * (1.0 + ROUGHNESS)), 0.0, 1.0)" if kode.contains("diffuse_lambert_wrap") else "clamp(hadap, 0.0, 1.0)"
	return hasil + CAHAYA % [kena, " + BACKLIGHT * (1.0 - kena)" if kode.contains("BACKLIGHT") else ""]

static func _tambah_akhir(kode: String, fungsi: String, isi: String) -> String:
	var i := kode.find("{", kode.find(fungsi))
	var dalam := 0
	while i < kode.length():
		var c := kode[i]
		if c == "{":
			dalam += 1
		elif c == "}":
			dalam -= 1
			if dalam == 0:
				return kode.insert(i, isi)
		i += 1
	return kode

static func daftar(m: ShaderMaterial) -> void:
	_penerima.append(m)
	if aktif != null and aktif.layar != null:
		m.set_shader_parameter(NAMA_PETA, aktif.layar.get_texture())

static func pasang(induk: Node, lampu: DirectionalLight3D) -> PetaBayangan:
	siapkan_global()
	var p := PetaBayangan.new()
	p.name = "PetaBayangan"
	p.matahari = lampu
	induk.add_child(p)
	aktif = p
	p.atur(KualitasAdaptif.pakai_peta() and KualitasAdaptif.tingkat_efektif() < KualitasAdaptif.TINGKAT_MAKS, KualitasAdaptif.tingkat_efektif())
	return p

static func pindai_nanti() -> void:
	if aktif != null:
		aktif.tunda_pindai = true

static func ikuti(n: Node3D) -> void:
	if aktif != null:
		aktif.atur_jangkar(n)

static func terangi(kali: float) -> void:
	siapkan_global()
	RenderingServer.global_shader_parameter_set(NAMA_TERANG, kali)

static func arah_jatuh() -> Vector3:
	if aktif == null or not is_instance_valid(aktif.matahari) or not KualitasAdaptif.pakai_peta() or not aktif.matahari.is_visible_in_tree():
		return Vector3.ZERO
	var a := -aktif.matahari.global_basis.z
	return Vector3(a.x, 0.0, a.z).normalized()

func _ready() -> void:
	process_priority = 1000
	process_mode = Node.PROCESS_MODE_ALWAYS
	bahan = ShaderMaterial.new()
	bahan.shader = Shader.new()
	bahan.shader.code = KODE_REKAM
	bahan.set_shader_parameter("dalam", DALAM)

func _exit_tree() -> void:
	_bebaskan()
	_padamkan()
	if aktif == self:
		aktif = null

func _padamkan() -> void:
	RenderingServer.global_shader_parameter_set(NAMA_ATUR, Vector4(0, 1, 0.001, 0))

func atur(ya: bool, t: int) -> void:
	if ya == nyala and t == tingkat:
		return
	nyala = ya
	tingkat = t
	if not ya:
		_bebaskan()
		_padamkan()
		if layar != null:
			layar.queue_free()
			layar = null
		for m in _penerima:
			m.set_shader_parameter(NAMA_PETA, null)
		return
	_siapkan_layar()
	pusat = Vector3.INF
	if benda.is_empty():
		tunda_pindai = true

func _siapkan_layar() -> void:
	var u: int = UKURAN[mini(tingkat, 3)]
	if layar == null:
		layar = SubViewport.new()
		layar.name = "Perekam"
		layar.own_world_3d = true
		layar.msaa_3d = Viewport.MSAA_DISABLED
		layar.positional_shadow_atlas_size = 0
		layar.gui_disable_input = true
		layar.render_target_update_mode = SubViewport.UPDATE_DISABLED
		kamera = Camera3D.new()
		kamera.projection = Camera3D.PROJECTION_ORTHOGONAL
		kamera.near = 0.1
		kamera.far = DALAM
		var env := Environment.new()
		env.background_mode = Environment.BG_COLOR
		env.background_color = Color.WHITE
		env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
		env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
		kamera.environment = env
		layar.size = Vector2i(u, u)
		layar.add_child(kamera)
		add_child(layar)
		for m in _penerima:
			m.set_shader_parameter(NAMA_PETA, layar.get_texture())
	layar.size = Vector2i(u, u)

func lebar() -> float:
	return LEBAR[mini(tingkat, 3)] * (LEBAR_BALAP if balap else 1.0)

func _bebaskan() -> void:
	for b in benda:
		RenderingServer.free_rid(b["rid"])
	benda.clear()

func pindai() -> void:
	tunda_pindai = false
	if not nyala or layar == null:
		return
	_bebaskan()
	_kumpulkan(get_parent(), layar.world_3d.scenario if layar.world_3d != null else layar.find_world_3d().scenario)
	kotor = true

func _kumpulkan(n: Node, dunia: RID) -> void:
	if n is CharacterBody3D or n is RigidBody3D or n is SubViewport or n is CanvasLayer or n is Control or n is Camera3D:
		return
	if n is GeometryInstance3D and _melempar(n):
		var dasar := (n as VisualInstance3D).get_base()
		if dasar.is_valid():
			var rid := RenderingServer.instance_create2(dasar, dunia)
			RenderingServer.instance_geometry_set_material_override(rid, bahan.get_rid())
			RenderingServer.instance_geometry_set_cast_shadows_setting(rid, RenderingServer.SHADOW_CASTING_SETTING_OFF)
			benda.append({"rid": rid, "n": n, "t": Transform3D(), "tampak": true, "gerak": 0, "ikut": false})
			RenderingServer.instance_set_transform(rid, Transform3D())
	for c in n.get_children():
		_kumpulkan(c, dunia)

func _melempar(n: GeometryInstance3D) -> bool:
	if n.has_meta(META):
		return bool(n.get_meta(META))
	if n is Label3D or n is CPUParticles3D or n is GPUParticles3D or n is Sprite3D:
		return false
	return n.cast_shadow != GeometryInstance3D.SHADOW_CASTING_SETTING_OFF and n.visibility_range_begin <= 0.0

func _letak_benda(n: Node3D) -> Transform3D:
	return jangkar.global_transform.affine_inverse() * n.global_transform if jangkar != null else n.global_transform

func atur_jangkar(n: Node3D) -> void:
	if n == jangkar:
		return
	jangkar = n
	for b in benda:
		b["gerak"] = 0
	kotor = true
	pusat = Vector3.INF

func _process(_dt: float) -> void:
	if not nyala or matahari == null:
		return
	if jangkar != null and not is_instance_valid(jangkar):
		atur_jangkar(null)
	if not matahari.is_visible_in_tree():
		_padamkan()
		pusat = Vector3.INF
		return
	var k := get_viewport().get_camera_3d()
	if k == null:
		return
	if tunda_pindai:
		pindai()
	_periksa()
	var maju := -k.global_basis.z
	maju.y = 0.0
	var fokus := k.global_position + maju.normalized() * lebar() * MAJU
	var arah := matahari.global_basis.z
	if jangkar != null:
		var balik := jangkar.global_transform.affine_inverse()
		fokus = jangkar.global_position
		arah = (balik.basis * arah).normalized()
		if arah.dot(arah_rekam) < SUDUT_JANGKAR:
			kotor = true
	if kotor and Time.get_ticks_msec() - rekam_terakhir > JEDA_REKAM or not pusat.is_finite() or Vector2(fokus.x - pusat.x, fokus.z - pusat.z).length() > lebar() * GESER_MAKS and jangkar == null or absf(fokus.y - pusat.y) > 24.0:
		rekam(fokus, arah)
	RenderingServer.global_shader_parameter_set(NAMA_LETAK, Projection(letak * jangkar.global_transform.affine_inverse() if jangkar != null else letak))

func _periksa() -> void:
	if benda.is_empty():
		return
	for i in mini(PERIKSA, benda.size()):
		giliran = (giliran + 1) % benda.size()
		var b := benda[giliran]
		if not is_instance_valid(b["n"]):
			RenderingServer.free_rid(b["rid"])
			benda.remove_at(giliran)
			kotor = true
			if benda.is_empty():
				return
			continue
		if int(b["gerak"]) > GERAK_MAKS or not b["ikut"]:
			continue
		var n: Node3D = b["n"]
		var tampak := n.is_visible_in_tree()
		if tampak != bool(b["tampak"]) or tampak and not _letak_benda(n).is_equal_approx(b["t"]):
			b["gerak"] = int(b["gerak"]) + 1
			kotor = true

func _sesuaikan() -> void:
	for b in benda:
		if not is_instance_valid(b["n"]):
			RenderingServer.instance_set_visible(b["rid"], false)
			b["ikut"] = false
			continue
		var n: Node3D = b["n"]
		var ikut := jangkar == null or jangkar.is_ancestor_of(n)
		b["ikut"] = ikut
		var tampak := n.is_visible_in_tree()
		b["tampak"] = tampak
		RenderingServer.instance_set_visible(b["rid"], tampak and ikut and int(b["gerak"]) <= GERAK_MAKS)
		if tampak and ikut:
			b["t"] = _letak_benda(n)
			RenderingServer.instance_set_transform(b["rid"], n.global_transform)

func rekam(fokus: Vector3, arah: Vector3) -> void:
	kotor = false
	rekam_terakhir = Time.get_ticks_msec()
	arah_rekam = arah
	var l := lebar()
	var sumbu := matahari.global_basis.orthonormalized()
	var butir := l / float(layar.size.x)
	var di := sumbu.inverse() * fokus
	di.x = snappedf(di.x, butir)
	di.y = snappedf(di.y, butir)
	pusat = fokus
	_sesuaikan()
	kamera.size = l
	kamera.global_transform = Transform3D(sumbu, sumbu * di + sumbu.z * TINGGI_KAMERA)
	kamera.force_update_transform()
	RenderingServer.camera_set_transform(kamera.get_camera_rid(), kamera.global_transform)
	var skala := Transform3D(Basis.from_scale(Vector3(1.0 / l, -1.0 / l, -1.0 / DALAM)), Vector3(0.5, 0.5, 0.0))
	letak = skala * kamera.global_transform.affine_inverse()
	if jangkar != null:
		letak = letak * jangkar.global_transform
	layar.render_target_update_mode = SubViewport.UPDATE_ONCE
	jumlah_rekam += 1
	RenderingServer.global_shader_parameter_set(NAMA_ATUR, Vector4(2.0 if tingkat < HALUS_SAMPAI else 1.0, float(layar.size.x), 0.1 / DALAM, butir * 1.6 + 0.03))
