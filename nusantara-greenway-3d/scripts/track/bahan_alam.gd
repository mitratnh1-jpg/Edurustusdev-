class_name BahanAlam
extends RefCounted

const DERAU := "
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float derau(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash(i);
	float b = hash(i + vec2(1.0, 0.0));
	float c = hash(i + vec2(0.0, 1.0));
	float d = hash(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
vec3 linier(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
"

static var _cache := {}

static func _buat(kunci: String, kode: String) -> ShaderMaterial:
	if _cache.has(kunci):
		return _cache[kunci]
	var s := Shader.new()
	s.code = kode
	var m := ShaderMaterial.new()
	m.shader = s
	_cache[kunci] = m
	return m

static func aspal() -> ShaderMaterial:
	return _buat("aspal", "shader_type spatial;
render_mode cull_disabled;
varying vec3 dunia;
" + DERAU + "
float pita(float x, float a, float b) {
	float w = fwidth(x) * 1.2;
	return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x));
}
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 p = dunia.xz;
	mat2 putar1 = mat2(vec2(0.8, 0.6), vec2(-0.6, 0.8));
	mat2 putar2 = mat2(vec2(0.28, 0.96), vec2(-0.96, 0.28));
	float n = derau(putar1 * p * 0.45) * 0.3 + derau(putar2 * p * 1.7) * 0.3 + derau(putar1 * p * 6.3) * 0.25 + hash(floor(p * 40.0)) * 0.15;
	float x = UV.x;
	vec3 warna = mix(vec3(0.19, 0.195, 0.21), vec3(0.26, 0.265, 0.28), n);
	float jalur = exp(-pow((x - 0.3) * 13.0, 2.0)) + exp(-pow((x - 0.7) * 13.0, 2.0));
	warna *= 1.0 - 0.16 * jalur;
	float tambal = smoothstep(0.68, 0.76, derau(putar2 * p * 0.06 + 7.0));
	warna = mix(warna, warna * 0.78 + vec3(0.01), tambal * 0.7);
	float retak = smoothstep(0.03, 0.0, abs(derau(p * 0.35) - 0.5)) * 0.35 * derau(p * 0.05);
	warna *= 1.0 - retak;
	float aus = smoothstep(0.25, 0.75, derau(p * 1.9 + 3.0));
	float cat = max(pita(x, 0.062, 0.084), pita(x, 0.916, 0.938));
	float tengah = pita(x, 0.49, 0.51) * step(fract(UV.y / 12.0), 0.5);
	cat = max(cat, tengah) * (1.0 - aus * 0.35);
	vec3 putih = vec3(0.9, 0.9, 0.86);
	float kerb = 1.0 - pita(x, 0.05, 0.95);
	float belang = step(0.5, fract(UV.y / 3.2));
	vec3 warna_kerb = mix(vec3(0.75, 0.08, 0.07), vec3(0.93, 0.93, 0.9), belang) * (0.88 + 0.12 * n);
	warna = mix(warna, putih * (0.9 + 0.1 * n), cat);
	warna = mix(warna, warna_kerb, kerb);
	ALBEDO = warna;
	ROUGHNESS = mix(0.93, 0.62, max(cat, kerb));
	SPECULAR = 0.35;
}
")

static func dinding() -> ShaderMaterial:
	return _buat("dinding", "shader_type spatial;
render_mode cull_disabled;
varying vec3 dunia;
" + DERAU + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float n = derau(dunia.xz * 1.3 + dunia.y * 2.0) * 0.6 + derau(dunia.xz * 6.0) * 0.4;
	vec3 warna = linier(COLOR.rgb) * (0.86 + 0.14 * n);
	float kotor = 1.0 - smoothstep(0.0, 0.35, UV.x);
	warna = mix(warna, vec3(0.33, 0.29, 0.24), kotor * 0.55 * (0.6 + 0.4 * n));
	float tepi_atas = smoothstep(0.9, 0.94, UV.x);
	warna = mix(warna, vec3(0.62, 0.62, 0.6), tepi_atas);
	float sambung = smoothstep(0.02, 0.0, abs(fract(UV.y / 4.0) - 0.5)) * 0.25;
	ALBEDO = warna * (1.0 - sambung);
	ROUGHNESS = 0.8;
}
")

static func rumput() -> ShaderMaterial:
	return _buat("rumput", "shader_type spatial;
render_mode cull_disabled;
varying vec3 dunia;
" + DERAU + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 p = dunia.xz;
	float besar = derau(p * 0.02) * 0.6 + derau(p * 0.09) * 0.4;
	float kecil = derau(p * 0.8) * 0.5 + derau(p * 3.5) * 0.5;
	vec3 tua = vec3(0.06, 0.13, 0.03);
	vec3 muda = vec3(0.15, 0.25, 0.05);
	vec3 kering = vec3(0.28, 0.26, 0.1);
	vec3 warna = mix(tua, muda, besar);
	warna = mix(warna, kering, smoothstep(0.62, 0.8, derau(p * 0.035 + 11.0)) * 0.6);
	warna = mix(warna, vec3(0.2, 0.13, 0.07), smoothstep(0.78, 0.86, derau(p * 0.13 + 4.0)) * 0.7);
	warna *= 0.82 + 0.3 * kecil;
	ALBEDO = warna * linier(COLOR.rgb);
	ROUGHNESS = 1.0;
	SPECULAR = 0.15;
}
")

static func tanah_warna() -> ShaderMaterial:
	return _buat("tanah_warna", "shader_type spatial;
render_mode cull_disabled;
varying vec3 dunia;
" + DERAU + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 p = dunia.xz;
	float n = derau(p * 0.5) * 0.5 + derau(p * 2.5) * 0.5;
	float air = 1.0 - COLOR.a;
	float baris = 0.5 + 0.5 * sin((dunia.x * 0.8 + dunia.z * 0.6) * 3.2);
	vec3 warna = linier(COLOR.rgb) * (0.82 + 0.3 * n) * mix(1.0, 0.86 + 0.2 * baris, step(0.5, COLOR.g - COLOR.r) * (1.0 - air));
	vec3 langit = vec3(0.55, 0.72, 0.86);
	ALBEDO = mix(warna, langit * (0.8 + 0.2 * n), air * 0.6);
	ROUGHNESS = mix(1.0, 0.08, air);
	SPECULAR = mix(0.2, 0.8, air);
}
")

static func vegetasi() -> ShaderMaterial:
	return _buat("vegetasi", "shader_type spatial;
render_mode cull_disabled;
varying vec3 lokal;
" + DERAU + "
void vertex() { lokal = VERTEX; }
void fragment() {
	float n = derau(lokal.xz * 2.2 + lokal.y * 1.7) * 0.6 + derau(lokal.xy * 5.0) * 0.4;
	ALBEDO = linier(COLOR.rgb) * (0.85 + 0.25 * n);
	ROUGHNESS = 0.85;
	SPECULAR = 0.25;
}
")

static func daun_tropis(jumlah_helai: float, celah: float, robek: float) -> ShaderMaterial:
	var m := _buat("daun_%s_%s_%s" % [jumlah_helai, celah, robek], "shader_type spatial;
render_mode cull_disabled;
uniform float helai = 24.0;
uniform float celah = 0.45;
uniform float robek = 0.0;
varying vec3 dunia;
" + DERAU + "
void vertex() {
	dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float goyang = sin(TIME * 1.7 + dunia.x * 0.3 + dunia.z * 0.2) * 0.06 * UV.y;
	VERTEX.y += goyang;
}
void fragment() {
	float sisi = abs(UV.x - 0.5) * 2.0;
	float pola = fract(UV.y * helai + sisi * 0.9);
	float baris = floor(UV.y * helai + sisi * 0.9);
	float acak = hash(vec2(baris, floor(UV.x * 2.0)));
	if (celah > 0.0 && pola < celah && sisi > 0.06) { discard; }
	if (robek > 0.0 && pola < 0.08 && acak < robek && sisi > 0.12) { discard; }
	float tulang = smoothstep(0.06, 0.0, sisi);
	float n = derau(vec2(UV.x * 8.0, UV.y * 40.0));
	vec3 warna = linier(COLOR.rgb) * (0.8 + 0.35 * n + 0.2 * (1.0 - sisi));
	warna = mix(warna, vec3(0.75, 0.72, 0.38), tulang * 0.6);
	warna = mix(warna, vec3(0.6, 0.5, 0.2), smoothstep(0.88, 1.0, UV.y) * 0.5);
	ALBEDO = warna;
	ROUGHNESS = 0.7;
	SPECULAR = 0.35;
	BACKLIGHT = vec3(0.25, 0.3, 0.1);
}
")
	m.set_shader_parameter("helai", jumlah_helai)
	m.set_shader_parameter("celah", celah)
	m.set_shader_parameter("robek", robek)
	return m

static func bendera() -> ShaderMaterial:
	return _buat("bendera", "shader_type spatial;
render_mode cull_disabled;
void vertex() {
	vec3 akar = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	float fase = akar.x * 0.37 + akar.z * 0.21;
	float k = UV.x;
	VERTEX.z += sin(TIME * 5.0 - k * 6.0 + fase) * 0.22 * k;
	VERTEX.y -= k * k * 0.12;
}
void fragment() {
	vec3 merah = vec3(0.82, 0.08, 0.1);
	vec3 putih = vec3(0.96, 0.96, 0.94);
	vec3 warna = UV.y < 0.5 ? merah : putih;
	if (COLOR.a < 0.5) { warna = COLOR.rgb; }
	ALBEDO = warna * (0.85 + 0.15 * sin(UV.x * 18.0 - TIME * 5.0));
	ROUGHNESS = 0.9;
	BACKLIGHT = vec3(0.4);
}
")

static func bendera_logo(tekstur: Texture2D) -> ShaderMaterial:
	var m := _buat("bendera_logo", "shader_type spatial;
render_mode cull_disabled;
uniform sampler2D kain : source_color, filter_linear_mipmap, repeat_disable;
void vertex() {
	vec3 akar = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	float fase = akar.x * 0.37 + akar.z * 0.21 + 1.3;
	float k = UV.x;
	VERTEX.z += sin(TIME * 5.2 - k * 6.0 + fase) * 0.22 * k;
	VERTEX.y -= k * k * 0.12;
}
void fragment() {
	vec2 uv = FRONT_FACING ? UV : vec2(1.0 - UV.x, UV.y);
	vec3 warna = texture(kain, uv).rgb;
	ALBEDO = warna * (0.85 + 0.15 * sin(UV.x * 18.0 - TIME * 5.2));
	ROUGHNESS = 0.9;
	BACKLIGHT = vec3(0.3);
}
")
	m.set_shader_parameter("kain", tekstur)
	return m

static func sungai() -> ShaderMaterial:
	return _buat("sungai", "shader_type spatial;
varying vec3 dunia;
" + DERAU + "
float riak(vec2 p, float t) {
	return derau(p * 0.35 + vec2(t * 0.22, t * 0.08)) + derau(p * 1.2 - vec2(t * 0.35, -t * 0.18)) * 0.5;
}
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 p = dunia.xz;
	float h0 = riak(p, TIME);
	float hx = riak(p + vec2(0.5, 0.0), TIME);
	float hz = riak(p + vec2(0.0, 0.5), TIME);
	vec3 n = normalize(vec3((h0 - hx) * 0.6, 1.0, (h0 - hz) * 0.6));
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	vec3 coklat = vec3(0.23, 0.16, 0.085) * (0.9 + 0.2 * derau(p * 0.05));
	vec3 laut = vec3(0.02, 0.15, 0.16);
	float r = clamp(COLOR.r, 0.0, 1.0);
	float tepi = smoothstep(0.0, 0.45, min(UV.x, 1.0 - UV.x));
	coklat = mix(laut, coklat, r * mix(tepi, 1.0, smoothstep(0.6, 1.0, r)));
	ALBEDO = mix(coklat, vec3(0.3, 0.4, 0.55), fres * 0.3);
	ROUGHNESS = 0.32;
	SPECULAR = 0.22;
}
")

const LAGUNA := "
uniform vec2 pulau = vec2(100000.0, 100000.0);
uniform float jari_pulau = 1.0;
float jarak_pulau(vec2 p) {
	vec2 d = p - pulau;
	float th = atan(d.y, d.x);
	return length(d) - jari_pulau * (1.0 + 0.12 * sin(3.0 * th + 1.0) + 0.07 * sin(5.0 * th + 2.0));
}
vec3 warna_laguna(vec3 dasar, vec2 p) {
	float dd = jarak_pulau(p);
	vec3 c = mix(dasar, linier(vec3(0.16, 0.6, 0.6)), smoothstep(48.0, 4.0, dd) * 0.85);
	return mix(c, linier(vec3(0.5, 0.82, 0.76)), smoothstep(9.0, 0.0, dd) * 0.75);
}
"

static func laut() -> ShaderMaterial:
	return _buat("laut", "shader_type spatial;
varying vec3 dunia;
" + DERAU + LAGUNA + "
float gelombang(vec2 p, float t) {
	return derau(p * 0.06 + vec2(t * 0.05, t * 0.03)) * 1.0 + derau(p * 0.21 - vec2(t * 0.11, -t * 0.07)) * 0.45 + derau(p * 0.8 + vec2(t * 0.3, t * 0.2)) * 0.15;
}
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 p = dunia.xz;
	float h0 = gelombang(p, TIME);
	float hx = gelombang(p + vec2(0.6, 0.0), TIME);
	float hz = gelombang(p + vec2(0.0, 0.6), TIME);
	vec3 n = normalize(vec3((h0 - hx) * 0.9, 1.0, (h0 - hz) * 0.9));
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	vec3 dasar = warna_laguna(linier(COLOR.rgb) * (0.92 + 0.16 * derau(p * 0.02)), p);
	ALBEDO = mix(dasar, vec3(0.36, 0.5, 0.64), fres * 0.35);
	ROUGHNESS = 0.18;
	SPECULAR = 0.42;
}
")

static func ombak() -> ShaderMaterial:
	return _buat("ombak", "shader_type spatial;
render_mode unshaded, cull_disabled;
varying vec3 dunia;
" + DERAU + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float v = UV.y;
	float gerak = fract(v * 2.2 + TIME * 0.16 + derau(dunia.xz * 0.05) * 0.6);
	float garis = smoothstep(0.0, 0.08, gerak) * smoothstep(0.32, 0.1, gerak);
	float pecah = smoothstep(0.35, 0.65, derau(dunia.xz * 0.35 + vec2(TIME * 0.2, 0.0)));
	float tepi = smoothstep(0.0, 0.12, v) * smoothstep(1.0, 0.55, v);
	ALBEDO = vec3(0.93, 0.95, 0.94);
	ALPHA = clamp(garis * (0.55 + 0.45 * pecah) + smoothstep(0.18, 0.0, v) * 0.55, 0.0, 1.0) * tepi * 0.85;
}
")

static func air_terjun() -> ShaderMaterial:
	return _buat("air_terjun", "shader_type spatial;
render_mode unshaded, cull_disabled;
uniform float kecepatan = 0.9;
void fragment() {
	float y = UV.y + TIME * kecepatan;
	float garis = 0.55 + 0.45 * sin(y * 40.0 + UV.x * 12.0);
	float tepi = smoothstep(0.0, 0.25, UV.x) * smoothstep(1.0, 0.75, UV.x);
	ALBEDO = mix(vec3(0.62, 0.8, 0.9), vec3(0.97), garis);
	ALPHA = tepi * 0.85;
}
")

static func langit() -> ShaderMaterial:
	var m := _buat("langit", "shader_type sky;
" + DERAU + "
float fbm(vec2 p) {
	float t = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) { t += derau(p) * a; p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
	return t;
}
void sky() {
	vec3 d = EYEDIR;
	float y = d.y;
	vec3 zenit = vec3(0.16, 0.42, 0.78);
	vec3 cakrawala = vec3(0.72, 0.84, 0.93);
	vec3 bawah = vec3(0.55, 0.62, 0.55);
	vec3 warna = mix(cakrawala, zenit, pow(clamp(y, 0.0, 1.0), 0.55));
	warna = mix(warna, bawah, smoothstep(0.0, -0.25, y));
	if (LIGHT0_ENABLED) {
		float m = max(dot(d, LIGHT0_DIRECTION), 0.0);
		warna += vec3(1.0, 0.85, 0.6) * pow(m, 12.0) * 0.35;
		warna += vec3(1.0, 0.97, 0.9) * smoothstep(0.9993, 0.9997, m) * 6.0;
	}
	if (y > 0.0) {
		vec2 uv = d.xz / (y + 0.18);
		float awan = fbm(uv * 1.3 + vec2(3.0, 1.0));
		float tebal = smoothstep(0.5, 0.78, awan);
		float bayang = smoothstep(0.55, 0.95, fbm(uv * 1.3 + vec2(3.12, 1.08)));
		vec3 warna_awan = mix(vec3(1.0, 0.99, 0.97), vec3(0.66, 0.7, 0.78), bayang * 0.8);
		float pudar = smoothstep(0.0, 0.18, y);
		warna = mix(warna, warna_awan, tebal * pudar * 0.95);
	}
	COLOR = warna;
}
")
	return m
