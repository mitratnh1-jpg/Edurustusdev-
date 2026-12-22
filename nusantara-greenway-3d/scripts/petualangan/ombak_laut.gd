class_name OmbakLaut
extends MeshInstance3D

const UKURAN := 192.0
const RUAS := 96
const ANGKAT := 0.06
const K1 := TAU / 24.0
const K2 := TAU / 13.0
const K3 := TAU / 7.0

static var _d1 := Vector2.ZERO
static var _d2 := Vector2.ZERO
static var _d3 := Vector2.ZERO

var bahan: ShaderMaterial
var amp := 0.0
var y_dasar := 0.0

static func _arah() -> void:
	if _d1 != Vector2.ZERO:
		return
	var a := Jembatan.arah_laut()
	var mundur := Vector2(-a.x, -a.z)
	_d1 = mundur
	_d2 = mundur.rotated(0.5)
	_d3 = mundur.rotated(-0.7)

static func gelombang(x: float, z: float, t: float) -> float:
	_arah()
	var p := Vector2(x, z)
	return 0.55 * sin(K1 * p.dot(_d1) - 1.1 * t) + 0.3 * sin(K2 * p.dot(_d2) - 1.6 * t + 1.7) + 0.15 * sin(K3 * p.dot(_d3) - 2.3 * t + 0.6)

static func tinggi(x: float, z: float, t: float, a: float) -> float:
	return a * (0.5 + 0.5 * gelombang(x, z, t))

func siapkan(y: float) -> void:
	_arah()
	y_dasar = y
	var pm := PlaneMesh.new()
	pm.size = Vector2(UKURAN, UKURAN)
	pm.subdivide_width = RUAS - 1
	pm.subdivide_depth = RUAS - 1
	mesh = pm
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	extra_cull_margin = 4.0
	var sh := Shader.new()
	sh.code = _kode()
	bahan = ShaderMaterial.new()
	bahan.shader = sh
	var a := Jembatan.arah_laut()
	bahan.set_shader_parameter("d1", _d1)
	bahan.set_shader_parameter("d2", _d2)
	bahan.set_shader_parameter("d3", _d3)
	bahan.set_shader_parameter("arah_laut", Vector2(a.x, a.z))
	bahan.set_shader_parameter("pantai", Jembatan.PANTAI)
	bahan.set_shader_parameter("jari", UKURAN / 2.0)
	material_override = bahan
	name = "OmbakLaut"
	visible = false

func atur_pulau(pusat: Vector3, jari: float) -> void:
	bahan.set_shader_parameter("pulau", Vector2(pusat.x, pusat.z))
	bahan.set_shader_parameter("jari_pulau", jari)

func ikuti(pos: Vector3, waktu: float, a: float) -> void:
	amp = a
	var langkah := UKURAN / float(RUAS)
	global_position = Vector3(snappedf(pos.x, langkah), y_dasar, snappedf(pos.z, langkah))
	bahan.set_shader_parameter("waktu", waktu)
	bahan.set_shader_parameter("amp", a)
	bahan.set_shader_parameter("pusat", Vector2(pos.x, pos.z))

func _kode() -> String:
	return "shader_type spatial;
uniform float waktu = 0.0;
uniform float amp = 0.0;
uniform vec2 pusat = vec2(0.0);
uniform float jari = 96.0;
uniform vec2 d1;
uniform vec2 d2;
uniform vec2 d3;
uniform vec2 arah_laut;
uniform float pantai = 330.0;
varying vec3 dunia;
varying vec3 n_dunia;
varying float puncak;
" + BahanAlam.DERAU + BahanAlam.LAGUNA + "
float gel(vec2 p, float t) {
	return 0.55 * sin(%f * dot(p, d1) - 1.1 * t) + 0.3 * sin(%f * dot(p, d2) - 1.6 * t + 1.7) + 0.15 * sin(%f * dot(p, d3) - 2.3 * t + 0.6);
}
float riak(vec2 p, float t) {
	return derau(p * 0.06 + vec2(t * 0.05, t * 0.03)) * 1.0 + derau(p * 0.21 - vec2(t * 0.11, -t * 0.07)) * 0.45 + derau(p * 0.8 + vec2(t * 0.3, t * 0.2)) * 0.15;
}
vec3 warna_baris(vec2 p) {
	float t = -p.x * arah_laut.y + p.y * arah_laut.x;
	float s = dot(p, arah_laut) - (pantai + 18.0 * sin(t * 0.011 + 1.3) + 9.0 * sin(t * 0.027 + 0.4));
	vec3 c0 = vec3(0.184, 0.522, 0.51);
	vec3 c1 = vec3(0.106, 0.373, 0.424);
	vec3 c2 = vec3(0.078, 0.247, 0.345);
	vec3 c = mix(c0, c1, clamp((s + 2.0) / 72.0, 0.0, 1.0));
	return mix(c, c2, clamp((s - 70.0) / 330.0, 0.0, 1.0));
}
void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float pudar = 1.0 - smoothstep(jari * 0.5, jari * 0.97, length(w.xz - pusat));
	float a = amp * pudar;
	float g = gel(w.xz, waktu);
	float e = 0.7;
	float gx = gel(w.xz + vec2(e, 0.0), waktu);
	float gz = gel(w.xz + vec2(0.0, e), waktu);
	VERTEX.y += a * (0.5 + 0.5 * g) + %f;
	n_dunia = normalize(vec3(-(gx - g) * a * 0.5 / e, 1.0, -(gz - g) * a * 0.5 / e));
	NORMAL = n_dunia;
	puncak = g * smoothstep(0.15, 0.6, a);
	dunia = w;
}
void fragment() {
	vec2 p = dunia.xz;
	float h0 = riak(p, TIME);
	float hx = riak(p + vec2(0.6, 0.0), TIME);
	float hz = riak(p + vec2(0.0, 0.6), TIME);
	vec3 n = normalize(n_dunia + vec3((h0 - hx) * 0.9, 0.0, (h0 - hz) * 0.9));
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	vec3 dasar = warna_laguna(linier(warna_baris(p)) * (0.92 + 0.16 * derau(p * 0.02)), p);
	float buih = smoothstep(0.72, 0.95, puncak) * smoothstep(0.35, 0.75, derau(p * 0.45 + vec2(waktu * 0.4, 0.0)));
	dasar = mix(dasar, mix(dasar, vec3(0.5, 0.62, 0.66), 0.5), smoothstep(0.3, 1.0, puncak) * 0.35);
	ALBEDO = mix(mix(dasar, vec3(0.36, 0.5, 0.64), fres * 0.35), vec3(0.9, 0.94, 0.95), buih * 0.85);
	ROUGHNESS = mix(0.18, 0.7, buih);
	SPECULAR = 0.42;
}
" % [K1, K2, K3, ANGKAT]
