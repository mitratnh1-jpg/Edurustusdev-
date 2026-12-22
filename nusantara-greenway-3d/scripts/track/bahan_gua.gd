class_name BahanGua
extends RefCounted

const LAPIS_DINDING := 1 << 9
const SIAN := Color("4fe3e8")
const UNGU := Color("b07bff")
const HIJAU := Color("6df0a0")
const JINGGA := Color("ffa24a")
const SIANG := Color("fff0cf")

static func batu(pahat := false) -> ShaderMaterial:
	var kode := "shader_type spatial;
render_mode diffuse_lambert, specular_disabled, shadows_disabled, cull_disabled;
varying vec3 letak;
varying vec3 muka;
" + BahanAlam.DERAU + "
void vertex() {
	letak = VERTEX;
	muka = NORMAL;
}
vec2 petik(vec2 p, float halus) {
	return textureLod(tekstur_derau, letak_derau(p), max(halus, 0.0)).rg;
}
float relung(vec2 p, float halus) {
	float a = petik(p * 0.55, halus - 0.86).r;
	vec2 b = petik(p * 1.35 + a * 0.9, halus + 0.43);
	float c = petik(p * 4.1, halus + 2.04).r;
	return a * 0.5 + (1.0 - abs(b.r * 2.0 - 1.0)) * 0.42 + b.g * 0.16 + c * 0.13;
}
vec2 pahatan(vec2 p, float halus, float kuat) {
	float h = relung(p, halus);
	return vec2(h, 1.0 + (h - relung(p + vec2(0.05, 0.15), halus)) * kuat);
}
void fragment() {
	vec3 w = abs(muka);
	w = pow(w / max(max(w.x, w.y), w.z), vec3(7.0));
	w *= step(vec3(0.06), w);
	w /= w.x + w.y + w.z;
	float halus = log2(max(length(dFdx(letak)), length(dFdy(letak))) + 0.0001);
	vec2 ukir = vec2(0.0);
	if (w.y > 0.0) {
		ukir += w.y * pahatan(letak.xz, halus, 2.2);
	}
	if (w.x > 0.0) {
		ukir += w.x * pahatan(letak.zy * vec2(1.0, 1.7), halus, 3.4);
	}
	if (w.z > 0.0) {
		ukir += w.z * pahatan(letak.xy * vec2(1.0, 1.7), halus, 3.4);
	}
	float warna = petik(letak.xz * 0.23 + letak.y * 0.17, halus - 2.1).r;
	float lapis = mix(petik(vec2(letak.y * 0.9 + ukir.x * 0.8, 2.5), halus).r, 0.5, w.y);
	vec3 dasar = mix(vec3(0.27, 0.235, 0.25), vec3(0.47, 0.40, 0.35), smoothstep(0.25, 0.75, warna * 0.6 + lapis * 0.4));
	dasar *= mix(0.66, 1.12, smoothstep(0.35, 0.95, ukir.x)) * clamp(ukir.y, 0.45, 1.75);
	ALBEDO = dasar;
	EMISSION = dasar * COLOR.rgb * 2.5;
	ROUGHNESS = 0.95;
}
"
	if pahat:
		kode = kode.replace("halus, 2.2)", "halus, 0.8)").replace("halus, 3.4)", "halus, 1.1)").replace("vec3(0.27, 0.235, 0.25), vec3(0.47, 0.40, 0.35)", "vec3(0.52, 0.45, 0.36), vec3(0.74, 0.65, 0.5)")
	return BahanAlam._buat("gua_batu_pahat" if pahat else "gua_batu", kode)

static func kristal(warna: Color) -> ShaderMaterial:
	var m := BahanAlam._buat("gua_kristal_" + warna.to_html(), "shader_type spatial;
render_mode unshaded, shadows_disabled;
uniform vec4 warna : source_color = vec4(1.0);
void fragment() {
	float tepi = 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float muka = 0.45 + 0.55 * clamp(NORMAL.y * 0.6 + NORMAL.x * 0.35 + 0.45, 0.0, 1.0);
	vec3 isi = warna.rgb * mix(0.35, 0.95, clamp(UV.y, 0.0, 1.0)) * muka;
	ALBEDO = isi + (warna.rgb * 0.5 + vec3(0.4)) * tepi * tepi * 0.7 + warna.rgb * 0.06 * sin(TIME * 1.3 + UV.x);
}
")
	m.set_shader_parameter("warna", warna)
	return m

static func pendar() -> ShaderMaterial:
	return BahanAlam._buat("gua_pendar", "shader_type spatial;
render_mode unshaded, blend_add, shadows_disabled, depth_draw_never, fog_disabled;
varying vec3 rona;
void vertex() {
	rona = COLOR.rgb;
	float besar = length(MODEL_MATRIX[0].xyz);
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * besar, INV_VIEW_MATRIX[1] * besar, INV_VIEW_MATRIX[2] * besar, MODEL_MATRIX[3]);
}
void fragment() {
	float r = clamp(1.0 - length(UV - 0.5) * 2.0, 0.0, 1.0);
	ALBEDO = rona * r * r * r * 0.55;
}
")

static func air(terang := Color("37d6d8"), dalam := Color("032a38")) -> ShaderMaterial:
	var m := BahanAlam._buat("gua_air_" + terang.to_html() + dalam.to_html(), "shader_type spatial;
render_mode unshaded, shadows_disabled;
uniform vec4 terang : source_color = vec4(1.0);
uniform vec4 dalam : source_color = vec4(0.0, 0.0, 0.0, 1.0);
uniform sampler2D tekstur_riak : filter_linear_mipmap, repeat_enable, hint_default_white;
varying vec3 dunia;
" + BahanAlam.DERAU + "
void vertex() {
	dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}
void fragment() {
	vec2 p = dunia.xz;
	vec2 a = texture(tekstur_riak, p * 0.07 + vec2(TIME * 0.012, TIME * 0.02)).rg - 0.5;
	vec2 b = texture(tekstur_riak, p * 0.19 - vec2(TIME * 0.03, TIME * 0.017)).rg - 0.5;
	vec2 riak = a + b * 0.7;
	float miring = 1.0 - clamp(dot(normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz), normalize(vec3(riak.x * 0.6, 1.0, riak.y * 0.6))), 0.0, 1.0);
	float kilau = smoothstep(0.42, 0.62, length(riak) + derau(p * 0.6 + TIME * 0.1) * 0.12);
	ALBEDO = mix(dalam.rgb, terang.rgb, clamp(pow(miring, 2.2) * 0.75 + kilau * 0.32 + 0.06, 0.0, 1.0));
}
")
	m.set_shader_parameter("terang", terang)
	m.set_shader_parameter("dalam", dalam)
	return m

static func api() -> ShaderMaterial:
	return BahanAlam._buat("gua_api", "shader_type spatial;
render_mode unshaded, shadows_disabled;
varying float naik;
void vertex() {
	naik = clamp(VERTEX.y / 0.72, 0.0, 1.0);
	float t = TIME * 7.0 + MODEL_MATRIX[3].x;
	VERTEX.x += sin(t + naik * 5.0) * 0.07 * naik;
	VERTEX.z += cos(t * 1.3 + naik * 4.0) * 0.06 * naik;
	VERTEX.y *= 1.0 + 0.12 * sin(t * 1.7);
}
void fragment() {
	float tepi = 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	ALBEDO = mix(vec3(1.0, 0.82, 0.34), vec3(1.0, 0.26, 0.04), clamp(naik * 0.9 + tepi * 0.5, 0.0, 1.0)) * 1.15;
}
")

static func terjun() -> ShaderMaterial:
	return BahanAlam._buat("gua_terjun", "shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
" + BahanAlam.DERAU + "
void fragment() {
	float alur = derau(vec2(UV.x * 7.0, UV.y * 0.3 - TIME * 2.1));
	float buih = derau(vec2(UV.x * 13.0 + 4.7, UV.y * 0.65 - TIME * 3.4));
	float isi = smoothstep(0.32, 0.72, alur * 0.6 + buih * 0.4);
	float tepi = 0.5 - abs(UV.x - 0.5) + (buih - 0.5) * 0.12;
	ALBEDO = mix(vec3(0.05, 0.28, 0.36), vec3(0.42, 0.78, 0.84), isi);
	ALPHA = smoothstep(0.02, 0.18, tepi) * mix(0.55, 0.92, isi);
}
")

static func udara(latar := Color(0.012, 0.02, 0.035), kabut := Color(0.03, 0.07, 0.1), pekat := 0.011) -> Environment:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = latar
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.62, 0.72, 0.95)
	env.ambient_light_energy = 0.55
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.15
	env.tonemap_white = 6.0
	env.fog_enabled = true
	env.fog_light_color = kabut
	env.fog_density = pekat
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.12
	env.adjustment_contrast = 1.05
	return env
