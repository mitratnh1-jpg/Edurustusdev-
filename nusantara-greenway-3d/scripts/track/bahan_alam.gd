class_name BahanAlam
extends RefCounted

const UKURAN_DERAU := 256
const DERAU := "
uniform sampler2D tekstur_derau : filter_linear_mipmap, repeat_enable, hint_default_white;
vec2 letak_derau(vec2 p) {
	vec2 i = floor(p);
	vec2 f = p - i;
	return (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0;
}
float derau(vec2 p) { return texture(tekstur_derau, letak_derau(p)).r; }
vec2 derau2(vec2 p) { return texture(tekstur_derau, letak_derau(p)).rg; }
vec2 derau_tajam(vec2 p) { return textureLod(tekstur_derau, letak_derau(p), 0.0).rg; }
vec3 linier(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
"
const DERAU_RINGAN := "
uniform sampler2D tekstur_derau : filter_linear_mipmap, repeat_enable, hint_default_white;
vec2 letak_derau(vec2 p) { return (p + 0.5) / 256.0; }
float derau(vec2 p) { return 0.5; }
vec2 derau2(vec2 p) { return vec2(0.5); }
vec2 derau_tajam(vec2 p) { return vec2(0.5, 0.0); }
vec3 linier(vec3 c) { return c * c; }
"
const RIAK := "
uniform sampler2D tekstur_riak : filter_linear_mipmap, repeat_enable, hint_normal;
vec2 lereng(vec2 p) { return texture(tekstur_riak, p / 32.0).rg * 2.0 - 1.0; }
"

const HELAI_RUMPUT := "
uniform sampler2D tekstur_rumput : filter_linear_mipmap, repeat_enable, hint_default_white;
vec3 helai_rumput(vec2 p, float kuat) {
	vec2 h = texture(tekstur_rumput, p * 0.42).rg;
	return mix(vec3(1.0), (0.34 + 1.82 * h.r) * (vec3(1.0) + (h.g - 0.45) * vec3(0.55, 0.1, -0.3)), kuat);
}
"

static var _cache := {}
static var _program := {}
static var ringan := false
static var _derau: ImageTexture
static var _riak: ImageTexture

static func tekstur_derau() -> ImageTexture:
	if _derau == null:
		var acak := RandomNumberGenerator.new()
		acak.seed = 20260117
		var isi := PackedInt32Array()
		isi.resize(UKURAN_DERAU * UKURAN_DERAU / 2)
		for i in isi.size():
			isi[i] = acak.randi()
		var gambar := Image.create_from_data(UKURAN_DERAU, UKURAN_DERAU, false, Image.FORMAT_RG8, isi.to_byte_array())
		gambar.generate_mipmaps()
		_derau = ImageTexture.create_from_image(gambar)
	return _derau

static func tekstur_riak() -> ImageTexture:
	if _riak == null:
		var acak := RandomNumberGenerator.new()
		acak.seed = 7741
		var sel := PackedFloat32Array()
		sel.resize(32 * 32)
		for i in sel.size():
			sel[i] = acak.randf()
		var gambar := Image.create(40, 40, false, Image.FORMAT_RF)
		for y in 40:
			for x in 40:
				gambar.set_pixel(x, y, Color(sel[posmod(y - 4, 32) * 32 + posmod(x - 4, 32)], 0, 0))
		gambar.resize(320, 320, Image.INTERPOLATE_CUBIC)
		gambar = gambar.get_region(Rect2i(32, 32, 256, 256))
		gambar.bump_map_to_normal_map(8.0)
		gambar.generate_mipmaps()
		_riak = ImageTexture.create_from_image(gambar)
	return _riak

static func _versi_ringan(kode: String) -> String:
	return kode if kode.begins_with("shader_type sky") else kode.replace(DERAU, DERAU_RINGAN)

static func ringankan(ya: bool) -> void:
	if ya == ringan:
		return
	ringan = ya
	for kode: String in _program:
		var isi := PetaBayangan.sisipkan(kode) if PetaBayangan.terima(kode) else kode
		var baru := _versi_ringan(isi) if ya else isi
		if _program[kode].code != baru:
			_program[kode].code = baru

static func _buat(kunci: String, kode: String) -> ShaderMaterial:
	if _cache.has(kunci):
		return _cache[kunci]
	var terima := PetaBayangan.terima(kode)
	if not _program.has(kode):
		var s := Shader.new()
		s.code = PetaBayangan.sisipkan(kode) if terima else kode
		_program[kode] = s
		if ringan:
			s.code = _versi_ringan(s.code)
	var m := ShaderMaterial.new()
	m.shader = _program[kode]
	if kode.contains("tekstur_derau"):
		m.set_shader_parameter("tekstur_derau", tekstur_derau())
	if kode.contains("tekstur_riak"):
		m.set_shader_parameter("tekstur_riak", tekstur_riak())
	for nama: String in ["daun", "rumput"]:
		if kode.contains("tekstur_" + nama):
			m.set_shader_parameter("tekstur_" + nama, load("res://assets/bahan/%s.res" % nama))
	_cache[kunci] = m
	if terima:
		PetaBayangan.daftar(m)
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
	vec2 sedang = derau2(putar2 * p * 1.8);
	vec2 lebar = derau_tajam(putar2 * p * 0.055 + 7.0);
	float n = derau(putar1 * p * 0.45) * 0.3 + sedang.r * 0.3 + derau(putar1 * p * 6.3) * 0.25 + texture(tekstur_derau, p * 0.15625).r * 0.15;
	float x = UV.x;
	vec3 warna = mix(vec3(0.19, 0.195, 0.21), vec3(0.26, 0.265, 0.28), n);
	float jalur = exp(-pow((x - 0.3) * 13.0, 2.0)) + exp(-pow((x - 0.7) * 13.0, 2.0));
	warna *= 1.0 - 0.16 * jalur;
	float tambal = smoothstep(0.68, 0.76, lebar.r);
	warna = mix(warna, warna * 0.78 + vec3(0.01), tambal * 0.7);
	float retak = smoothstep(0.03, 0.0, abs(derau_tajam(p * 0.35).r - 0.5)) * 0.35 * lebar.g;
	warna *= 1.0 - retak;
	float aus = smoothstep(0.25, 0.75, sedang.g);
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
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; COLOR.rgb = linier(COLOR.rgb); }
void fragment() {
	float n = derau(dunia.xz * 1.3 + dunia.y * 2.0) * 0.6 + derau(dunia.xz * 6.0) * 0.4;
	vec3 warna = COLOR.rgb * (0.86 + 0.14 * n);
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
" + DERAU + HELAI_RUMPUT + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; COLOR.rgb = linier(COLOR.rgb); }
void fragment() {
	vec2 p = dunia.xz;
	vec2 luas = derau2(p * 0.025);
	vec2 petak = derau2(p * 0.11);
	float besar = luas.r * 0.6 + petak.r * 0.4;
	float kecil = derau(p * 0.8);
	vec3 tua = vec3(0.088, 0.15, 0.042);
	vec3 muda = vec3(0.2, 0.29, 0.085);
	vec3 kering = vec3(0.34, 0.31, 0.14);
	vec3 warna = mix(tua, muda, besar);
	warna = mix(warna, kering, smoothstep(0.62, 0.8, luas.g) * 0.6);
	float gundul = smoothstep(0.78, 0.9, petak.g + (kecil - 0.5) * 0.12) * 0.7;
	warna = mix(warna, vec3(0.2, 0.13, 0.07), gundul);
	float tepi = 1.0 - COLOR.a;
	float lumpur = smoothstep(0.3, 0.7, tepi + (kecil + petak.g - 1.0) * 0.5 * min(tepi * 3.0, 1.0));
	warna = mix(warna, vec3(0.19, 0.125, 0.06), lumpur);
	warna *= (0.88 + 0.24 * kecil) * helai_rumput(p, 1.0 - max(gundul * 0.8, lumpur * 0.74));
	ALBEDO = warna * COLOR.rgb;
	ROUGHNESS = 1.0 - 0.7 * lumpur * (1.0 - COLOR.r);
	SPECULAR = 0.15 + 0.1 * lumpur;
}
")

static func tanah_warna() -> ShaderMaterial:
	return _buat("tanah_warna", "shader_type spatial;
render_mode cull_disabled;
varying vec3 dunia;
varying float sawah;
varying float berumput;
" + DERAU + HELAI_RUMPUT + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; sawah = step(0.5, COLOR.g - COLOR.r); berumput = smoothstep(1.02, 1.3, COLOR.g / max(COLOR.r, 0.01)) * (1.0 - sawah); COLOR.rgb = linier(COLOR.rgb); }
void fragment() {
	vec2 p = dunia.xz + UV;
	float n = derau(p * 0.5);
	float air = 1.0 - COLOR.a;
	float baris = 0.5 + 0.5 * sin((dunia.x * 0.8 + dunia.z * 0.6) * 3.2);
	vec3 warna = COLOR.rgb * (0.82 + 0.3 * n) * mix(1.0, 0.86 + 0.2 * baris, sawah * (1.0 - air));
	warna *= helai_rumput(p, berumput) * mix(0.84 + 0.32 * derau(p * 11.0), 1.0, berumput);
	vec3 langit = vec3(0.55, 0.72, 0.86);
	ALBEDO = mix(warna, langit * (0.8 + 0.2 * n), air * 0.6);
	ROUGHNESS = mix(1.0, 0.08, air);
	SPECULAR = mix(0.2, 0.8, air);
}
")

const WARNA_BENDA := "
vec3 linear_dari_srgb(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 warna_benda(vec3 c, bool srgb) {
	c = pow(max(c, vec3(0.0)), vec3(kontras));
	return srgb ? c : linear_dari_srgb(c);
}
"

static func kayu(kasar := 0.82, dua_sisi := false) -> ShaderMaterial:
	var m := _buat("kayu_%.2f_%s" % [kasar, dua_sisi], "shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx" + (", cull_disabled" if dua_sisi else "") + ";
uniform float kasar = 0.82;
uniform float kontras = 1.3;
varying float papan;
varying float polos;
varying float pancar;
" + DERAU + WARNA_BENDA + "
void vertex() {
	papan = step(abs(COLOR.a - 0.5), 0.12);
	polos = step(COLOR.a, 0.3);
	pancar = step(COLOR.a, 0.05) * 1.6;
	COLOR.rgb = warna_benda(COLOR.rgb, OUTPUT_IS_SRGB);
}
void fragment() {
	float lebar = texture(tekstur_derau, vec2(UV.x * 1.3, UV.y * 24.0) / 256.0).r;
	float halus = texture(tekstur_derau, vec2(UV.x * 5.0 + 91.0, UV.y * 110.0) / 256.0).g;
	float serat = mix(0.8 + 0.24 * lebar + 0.18 * halus, 1.0, polos);
	float redup = 1.0;
	if (papan > 0.5) {
		float baris = UV.y / 0.24;
		float nomor = floor(baris);
		vec2 acak = textureLod(tekstur_derau, (vec2(nomor, 9.0) + 0.5) / 256.0, 0.0).rg;
		float jauh = fwidth(baris);
		float tepi = min(fract(baris), 1.0 - fract(baris));
		float sela = (1.0 - smoothstep(0.02, 0.05 + jauh, tepi)) * clamp(0.09 / max(jauh, 0.0001), 0.0, 1.0);
		float sambung = UV.x / 3.1 + acak.g * 7.0;
		float ujung = min(fract(sambung), 1.0 - fract(sambung)) * 3.1;
		float jauh2 = fwidth(UV.x);
		sela = max(sela, (1.0 - smoothstep(0.004, 0.012 + jauh2, ujung)) * clamp(0.02 / max(jauh2, 0.0001), 0.0, 1.0));
		redup = (0.88 + 0.2 * acak.r) * (1.0 - 0.55 * sela);
	}
	ALBEDO = COLOR.rgb * serat * redup;
	ROUGHNESS = mix(kasar, 0.25, polos);
	SPECULAR = 0.35;
	EMISSION = COLOR.rgb * pancar;
}
")
	m.set_shader_parameter("kasar", kasar)
	return m

static func relief() -> ShaderMaterial:
	var m := _buat("relief", "shader_type spatial;
uniform sampler2D gambar : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D lekuk : hint_normal, filter_linear_mipmap_anisotropic;
varying vec3 sumbu_x;
varying vec3 sumbu_y;
void vertex() {
	sumbu_x = normalize((VIEW_MATRIX * MODEL_MATRIX * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
	sumbu_y = normalize((VIEW_MATRIX * MODEL_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
}
void fragment() {
	vec2 n = texture(lekuk, UV).rg * 2.0 - 1.0;
	float z = sqrt(max(1.0 - dot(n, n), 0.05));
	NORMAL = normalize(sumbu_x * n.x * 1.15 + sumbu_y * n.y * 1.15 + NORMAL * z);
	vec3 warna = texture(gambar, UV).rgb;
	float sorot = dot(normalize(vec3(n * 1.6, z)), vec3(-0.51, 0.6, 0.616));
	float jauh = smoothstep(0.02, 0.0, max(fwidth(UV.x), fwidth(UV.y)));
	warna = mix(warna, warna * warna * 2.6, 0.45);
	ALBEDO = warna * COLOR.rgb * mix(1.0, clamp(0.36 + sorot * 1.12, 0.25, 1.55), 0.4 + 0.6 * jauh);
	ROUGHNESS = 0.93;
	SPECULAR = 0.2;
}
")
	m.set_shader_parameter("gambar", load("res://assets/candi/relief_warna.png"))
	m.set_shader_parameter("lekuk", load("res://assets/candi/relief_normal.png"))
	return m

static func stupa() -> ShaderMaterial:
	return _buat("stupa", "shader_type spatial;
varying vec3 letak;
" + DERAU + WARNA_BENDA.replace("kontras", "1.15") + "
void vertex() {
	letak = VERTEX;
	COLOR.rgb = warna_benda(COLOR.rgb, OUTPUT_IS_SRGB);
}
void fragment() {
	vec2 g = vec2(UV.x * 20.0, UV.y * 6.4 - 0.35);
	float baris = floor(g.y);
	g.x += 0.5 * mod(baris, 2.0);
	vec2 f = fract(g) - 0.5;
	float piksel = max(fwidth(g.x), fwidth(g.y));
	float d = abs(f.x) * 1.35 + abs(f.y) * 1.2;
	float ada = step(0.0, baris) * step(baris, 4.5);
	float lubang = ada * (1.0 - smoothstep(0.4 - piksel, 0.4 + piksel, d));
	float bibir = ada * smoothstep(0.52, 0.42, d) * (1.0 - lubang);
	float n = derau(letak.xy * 2.2 + letak.z * 1.7) * 0.6 + derau(letak.zy * 7.0 + letak.x * 3.1) * 0.4;
	vec3 warna = COLOR.rgb * (0.74 + 0.5 * n);
	warna = mix(warna, warna * vec3(0.72, 0.92, 0.55), smoothstep(0.6, 0.85, derau(letak.xz * 0.9 + 3.0)) * 0.5);
	warna *= 1.0 + 0.16 * bibir;
	vec3 dalam = warna * mix(0.1, 0.42, smoothstep(0.15, -0.4, f.y) * smoothstep(0.42, 0.2, d));
	ALBEDO = mix(warna, dalam, lubang);
	ROUGHNESS = 0.94;
	SPECULAR = 0.2 * (1.0 - lubang);
}
")

static func stupa_ukir() -> ShaderMaterial:
	var m := _buat("stupa_ukir", "shader_type spatial;
uniform sampler2D ukiran : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 letak;
varying vec3 sumbu_x;
varying vec3 sumbu_y;
varying flat float ragam;
" + DERAU + WARNA_BENDA.replace("kontras", "1.15") + "
void vertex() {
	letak = VERTEX;
	ragam = floor(COLOR.a * 16.0 + 0.5);
	vec3 samping = normalize(cross(NORMAL, vec3(0.0, 1.0, 0.0)) + vec3(0.0001, 0.0, 0.0));
	sumbu_x = (MODELVIEW_MATRIX * vec4(samping, 0.0)).xyz;
	sumbu_y = (MODELVIEW_MATRIX * vec4(cross(samping, NORMAL), 0.0)).xyz;
	COLOR.rgb = warna_benda(COLOR.rgb, OUTPUT_IS_SRGB);
}
void fragment() {
	float n = derau(letak.xy * 2.2 + letak.z * 1.7) * 0.6 + derau(letak.zy * 7.0 + letak.x * 3.1) * 0.4;
	vec3 warna = COLOR.rgb * (0.78 + 0.44 * n);
	float lumut = smoothstep(0.55, 0.85, derau(letak.xz * 1.7 + letak.y * 1.1 + 3.0) * 0.55 + derau(letak.xy * 4.6 + letak.z * 3.7) * 0.45);
	if (ragam < 7.5) {
		vec3 u = texture(ukiran, vec2(UV.x * 0.25, (ragam + 0.0625 + (1.0 - clamp(UV.y, 0.0, 1.0)) * 0.875) / 8.0)).rgb;
		vec2 k = u.rg * 2.0 - 1.0;
		float z = sqrt(max(1.0 - dot(k, k), 0.05));
		NORMAL = normalize(normalize(sumbu_x) * k.x * 1.25 + normalize(sumbu_y) * k.y * 1.25 + NORMAL * z);
		warna *= mix(ragam > 6.5 ? 0.62 : 0.34, ragam > 6.5 ? 1.16 : 1.32, u.b);
		lumut *= 1.25 - u.b;
	}
	ALBEDO = mix(warna, warna * vec3(0.72, 0.92, 0.55), lumut * 0.6);
	ROUGHNESS = 0.94;
	SPECULAR = 0.22;
}
")
	m.set_shader_parameter("ukiran", load("res://assets/candi/ukiran_stupa.png"))
	return m

static func batu(kasar := 0.94, dua_sisi := false, lumut := 0.55) -> ShaderMaterial:
	var m := _buat("batu_%.2f_%s_%.2f" % [kasar, dua_sisi, lumut], "shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx" + (", cull_disabled" if dua_sisi else "") + ";
uniform float kasar = 0.94;
uniform float kontras = 1.15;
uniform float pekat_lumut = 0.55;
varying vec3 letak;
varying vec3 muka;
varying vec3 susun;
" + DERAU + WARNA_BENDA + "
void vertex() {
	letak = VERTEX;
	muka = NORMAL;
	float bata = step(COLOR.a, 0.38);
	susun = vec3(mix(vec2(1.5, 0.65), vec2(0.5, 0.17), bata), step(COLOR.a, 0.62));
	COLOR.rgb = warna_benda(COLOR.rgb, OUTPUT_IS_SRGB);
}
void fragment() {
	vec3 a = abs(muka);
	vec2 p = a.y > max(a.x, a.z) ? letak.xz : (a.x > a.z ? letak.zy : letak.xy);
	vec2 besar = derau2(p * 0.9);
	vec2 kecil = derau2(p * 5.2);
	float bintik = texture(tekstur_derau, p * 0.11).r;
	float n = besar.r * 0.4 + kecil.r * 0.35 + bintik * 0.25;
	vec3 warna = COLOR.rgb * (0.72 + 0.5 * n);
	float lumut = smoothstep(0.58, 0.82, besar.g) * smoothstep(0.3, 0.7, kecil.g + max(muka.y, 0.0) * 0.4);
	warna = mix(warna, warna * vec3(0.72, 0.92, 0.55), lumut * pekat_lumut);
	if (susun.z > 0.5) {
		vec2 u = p / susun.xy;
		vec2 piksel = fwidth(p);
		float kuat = susun.z * (1.0 - smoothstep(0.12, 0.5, max(piksel.x, piksel.y) / susun.y));
		u.x += 0.5 * mod(floor(u.y), 2.0);
		vec2 sel = floor(u);
		vec2 f = u - sel;
		float nada = textureLod(tekstur_derau, (sel + 0.5) / 256.0, 0.0).r;
		vec2 tepi = min(f, 1.0 - f) * susun.xy;
		float siar = 1.0 - smoothstep(0.06 * susun.y, 0.1 * susun.y + max(piksel.x, piksel.y), min(tepi.x, tepi.y));
		warna *= mix(1.0, (0.84 + 0.32 * nada) * (1.0 - 0.55 * siar), kuat);
	}
	ALBEDO = warna;
	ROUGHNESS = kasar;
	SPECULAR = 0.25;
}
")
	m.set_shader_parameter("kasar", kasar)
	m.set_shader_parameter("pekat_lumut", lumut)
	return m

static func atap() -> ShaderMaterial:
	return _buat("atap", "shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx, cull_disabled;
uniform float kontras = 1.15;
varying flat vec3 jenis;
" + DERAU + WARNA_BENDA + "
void vertex() {
	jenis = vec3(step(0.9, COLOR.a), step(0.6, COLOR.a) * step(COLOR.a, 0.89), step(0.3, COLOR.a) * step(COLOR.a, 0.59));
	COLOR.rgb = warna_benda(COLOR.rgb, OUTPUT_IS_SRGB);
}
void fragment() {
	float bercak = derau(UV * vec2(0.6, 0.45));
	float terang = 0.86 + 0.28 * bercak;
	vec2 besar = jenis.x > 0.5 ? vec2(0.36, 0.3) : (jenis.y > 0.5 ? vec2(0.42, 0.21) : vec2(0.6, 0.05));
	vec2 u = UV / besar;
	vec2 rapat = 1.0 - smoothstep(vec2(0.2), vec2(0.6), fwidth(u));
	if (jenis.z > 0.5) {
		float jerami = texture(tekstur_derau, vec2(UV.x * 0.9, UV.y * 20.0) / 256.0).r;
		float helai = texture(tekstur_derau, vec2(UV.x * 3.0 + 77.0, UV.y * 84.0) / 256.0).g;
		float f = fract(u.x + (derau(vec2(UV.y * 2.6, 5.0)) - 0.5) * 0.7);
		terang *= (0.62 + 0.44 * jerami + 0.32 * helai) * (1.0 + rapat.x * (0.14 - 0.46 * smoothstep(0.5, 1.0, f)));
	} else if (jenis.x + jenis.y > 0.5) {
		float baris = floor(u.x);
		u.y += jenis.y * baris * 0.37;
		float f = u.x - baris;
		float g = fract(u.y);
		float nada = textureLod(tekstur_derau, (vec2(baris, floor(u.y)) + 0.5) / 256.0, 0.0).r;
		terang *= mix(1.0, 0.8 + 0.4 * nada, rapat.y) * (1.0 + rapat.x * (0.1 - 0.5 * smoothstep(0.66, 1.0, f)));
		terang *= 1.0 + rapat.y * mix(-0.5 * (1.0 - smoothstep(0.03, 0.1, min(g, 1.0 - g))), 0.18 * cos(6.2832 * (g - 0.12)), jenis.x);
	}
	ALBEDO = COLOR.rgb * terang * (FRONT_FACING ? 1.0 : 0.5);
	ROUGHNESS = mix(0.96, 0.78, jenis.x);
	SPECULAR = 0.22;
}
")

static func ukiran() -> ShaderMaterial:
	return _buat("ukiran", "shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx, cull_disabled;
uniform float kontras = 1.15;
varying flat float ragam;
varying flat vec3 emas;
varying flat vec3 merah;
varying flat vec3 putih;
varying flat vec3 hijau;
" + DERAU + WARNA_BENDA + "
void vertex() {
	ragam = COLOR.a;
	emas = warna_benda(vec3(0.76, 0.55, 0.2), OUTPUT_IS_SRGB);
	merah = warna_benda(vec3(0.66, 0.17, 0.1), OUTPUT_IS_SRGB);
	putih = warna_benda(vec3(0.93, 0.89, 0.79), OUTPUT_IS_SRGB);
	hijau = warna_benda(vec3(0.16, 0.34, 0.2), OUTPUT_IS_SRGB);
	COLOR.rgb = warna_benda(COLOR.rgb, OUTPUT_IS_SRGB);
}
float isi(float d, float w) { return 1.0 - smoothstep(-w, w, d); }
void fragment() {
	float sel = ragam > 0.85 ? 0.58 : (ragam > 0.55 ? 0.66 : 0.6);
	vec2 petak = floor(UV / sel);
	vec2 q = (fract(UV / sel) - 0.5) * 2.0;
	vec2 s = 1.0 - abs(q);
	float w = max(fwidth(UV.x), fwidth(UV.y)) * 1.6 / sel;
	float r = length(q);
	float a = atan(q.y, q.x);
	vec3 dasar = COLOR.rgb;
	vec3 warna = dasar;
	vec3 rata;
	if (ragam > 0.85) {
		float sudut = length(s);
		warna = mix(warna, hijau, isi(sudut - 0.5, w));
		warna = mix(warna, emas, isi(abs(sudut - 0.5) - 0.045, w) + isi(sudut - 0.2, w));
		warna = mix(warna, emas, isi(abs(r - 0.7 - 0.09 * sin(a * 6.0)) - 0.035, w));
		warna = mix(warna, emas, isi(r - 0.36 - 0.13 * cos(a * 8.0), w));
		warna = mix(warna, dasar * 0.45, isi(r - 0.15, w));
		rata = mix(dasar, emas, 0.24);
	} else if (ragam > 0.55) {
		float tepi = min(s.x, s.y);
		if (mod(petak.x + petak.y, 2.0) < 0.5) {
			warna = mix(warna, emas, isi(r - 0.66 - 0.13 * cos(a * 14.0), w));
			warna = mix(warna, merah, isi(r - 0.46, w));
			warna = mix(warna, putih, isi(abs(r - 0.42) - 0.045, w));
			warna = mix(warna, dasar, isi(r - 0.24, w));
			warna = mix(warna, emas, isi(r - 0.12, w));
		} else {
			float pilin = sin(r * 15.0 - a * 2.0);
			warna = mix(warna, mix(putih, merah, step(0.5, fract(a / 3.1416 + 0.25))), isi(0.35 - pilin, w * 9.0) * isi(r - 0.8, w));
		}
		warna = mix(warna, merah, isi(tepi - 0.11, w));
		warna = mix(warna, emas, isi(abs(tepi - 0.12) - 0.025, w));
		rata = mix(dasar, mix(merah, emas, 0.5), 0.56);
	} else {
		vec2 v = vec2(abs(q.x) - 0.5, q.y);
		float r2 = length(v);
		float pilin = sin(r2 * 17.0 + atan(v.y, v.x) * sign(q.x + 0.0001));
		warna = mix(warna, putih, isi(0.3 - pilin, w * 10.0) * isi(r2 - 0.48, w));
		warna = mix(warna, merah, isi(r2 - 0.1, w));
		warna = mix(warna, emas, isi(s.x + s.y - 0.34, w) + isi(abs(q.x) + abs(q.y) * 0.8 - 0.14, w));
		rata = mix(dasar, mix(putih, emas, 0.4), 0.38);
	}
	warna = mix(warna, rata, smoothstep(0.2, 0.7, w));
	ALBEDO = warna * (0.86 + 0.28 * derau(UV * 2.3)) * (FRONT_FACING ? 1.0 : 0.6);
	ROUGHNESS = 0.72;
	SPECULAR = 0.3;
}
")

static func vegetasi(dua_sisi := true) -> ShaderMaterial:
	return _buat("vegetasi_%s" % dua_sisi, "shader_type spatial;
render_mode diffuse_lambert_wrap" + (", cull_disabled" if dua_sisi else "") + ";
uniform sampler2D tekstur_daun : filter_linear_mipmap, repeat_enable, hint_default_white;
varying vec3 lokal;
varying float daun;
varying float hijau;
varying float langit;
" + DERAU + "
void vertex() {
	lokal = VERTEX;
	daun = 1.0 - COLOR.a;
	hijau = smoothstep(1.12, 1.35, COLOR.g / max(COLOR.r, 0.01));
	float fase = MODEL_MATRIX[3].x * 0.21 + MODEL_MATRIX[3].z * 0.17;
	float ayun = clamp(VERTEX.y - 2.5, 0.0, 7.0) * hijau * 0.012;
	VERTEX.xz += vec2(sin(TIME * 0.9 + fase), cos(TIME * 0.73 + fase * 1.3)) * ayun;
	langit = 0.5 + 0.5 * NORMAL.y;
	COLOR.rgb = linier(COLOR.rgb);
}
void fragment() {
	vec2 helai = texture(tekstur_daun, UV).rg;
	vec2 besar = derau2(lokal.xz * 0.55 + lokal.y * 0.4);
	float kecil = derau(lokal.xy * 3.6 + lokal.z * vec2(2.3, 1.1));
	vec3 kulit = COLOR.rgb * (0.78 + 0.36 * kecil);
	vec3 tajuk = COLOR.rgb * (0.3 + 2.1 * helai.r) * (0.85 + 0.35 * besar.r);
	tajuk *= vec3(1.0) + (helai.g - 0.45) * vec3(0.75, 0.2, -0.5) + besar.g * vec3(0.18, 0.05, -0.1);
	tajuk = mix(vec3(dot(tajuk, vec3(0.3, 0.6, 0.1))) * vec3(1.1, 1.0, 0.55), tajuk, 0.72);
	vec3 warna = mix(kulit, tajuk, daun);
	ALBEDO = warna;
	EMISSION = warna * hijau * (0.09 + 0.13 * langit);
	ROUGHNESS = mix(0.8, 0.45, daun);
	SPECULAR = mix(0.2, 0.12, daun);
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
	COLOR.rgb = linier(COLOR.rgb);
}
void fragment() {
	float sisi = abs(UV.x - 0.5) * 2.0;
	float pola = fract(UV.y * helai + sisi * 0.9);
	float baris = floor(UV.y * helai + sisi * 0.9);
	float acak = textureLod(tekstur_derau, (vec2(baris, floor(UV.x * 2.0) * 17.0) + 0.5) / 256.0, 0.0).r;
	if (celah > 0.0 && pola < celah && sisi > 0.06) { discard; }
	if (robek > 0.0 && pola < 0.08 && acak < robek && sisi > 0.12) { discard; }
	float tulang = smoothstep(0.06, 0.0, sisi);
	float n = derau(vec2(UV.x * 8.0, UV.y * 40.0));
	vec3 warna = COLOR.rgb * (0.8 + 0.35 * n + 0.2 * (1.0 - sisi));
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
" + DERAU + RIAK + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 p = dunia.xz;
	vec2 r1 = lereng(p * 0.3 + vec2(TIME * 0.2, TIME * 0.07));
	vec2 r2 = lereng(p * 0.9 - vec2(TIME * 0.33, -TIME * 0.17));
	vec2 r3 = lereng(p * vec2(2.3, 2.1) + vec2(-TIME * 0.4, TIME * 0.5));
	vec2 l = r1 * 0.13 + r2 * 0.12 + r3 * 0.07;
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(l.x, 1.0, l.y)), 0.0)).xyz);
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	float r = clamp(COLOR.r, 0.0, 1.0);
	float tepi = smoothstep(0.0, 0.45, min(UV.x, 1.0 - UV.x));
	vec3 dalam = vec3(0.028, 0.085, 0.062);
	vec3 dangkal = vec3(0.15, 0.13, 0.07);
	vec3 tawar = mix(dangkal, dalam, smoothstep(0.02, 0.3, min(UV.x, 1.0 - UV.x))) * (0.85 + 0.3 * derau(p * 0.05));
	vec3 laut = vec3(0.02, 0.15, 0.16);
	vec3 warna = mix(laut, tawar, r * mix(tepi, 1.0, smoothstep(0.6, 1.0, r)));
	float kilau = smoothstep(0.5, 1.1, r2.x + r3.y + r1.y * 0.6);
	ALBEDO = mix(warna + vec3(0.03, 0.045, 0.045) * kilau, vec3(0.34, 0.47, 0.58), fres * 0.55);
	ROUGHNESS = 0.16;
	SPECULAR = 0.45;
}
")

const RIAK_LAUT := "
vec2 lereng_laut(vec2 p, float t) {
	return lereng(p * 0.07 + vec2(t * 0.05, t * 0.03)) * 0.06 + lereng(p * 0.23 - vec2(t * 0.11, -t * 0.07)) * 0.09 + lereng(p * 0.85 + vec2(t * 0.3, t * 0.2)) * 0.09;
}
"

const LAGUNA := "
uniform vec2 pulau = vec2(100000.0, 100000.0);
uniform float jari_pulau = 1.0;
float jarak_pulau(vec2 p) {
	vec2 d = p - pulau;
	float th = atan(d.y, d.x);
	return length(d) - jari_pulau * (1.0 + 0.12 * sin(3.0 * th + 1.0) + 0.07 * sin(5.0 * th + 2.0));
}
vec3 warna_laguna(vec3 dasar, vec2 p) {
	if (distance(p, pulau) > jari_pulau * 1.2 + 50.0) { return dasar; }
	float dd = jarak_pulau(p);
	vec3 c = mix(dasar, linier(vec3(0.16, 0.6, 0.6)), smoothstep(48.0, 4.0, dd) * 0.85);
	return mix(c, linier(vec3(0.5, 0.82, 0.76)), smoothstep(9.0, 0.0, dd) * 0.75);
}
"

static func laut() -> ShaderMaterial:
	return _buat("laut", "shader_type spatial;
varying vec3 dunia;
" + DERAU + RIAK + LAGUNA + RIAK_LAUT + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; COLOR.rgb = linier(COLOR.rgb); }
void fragment() {
	vec2 p = dunia.xz;
	vec2 l = lereng_laut(p, TIME);
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(l.x, 1.0, l.y)), 0.0)).xyz);
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	vec3 dasar = warna_laguna(COLOR.rgb * (0.92 + 0.16 * derau(p * 0.02)), p);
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

static func lumpur(ukuran: Vector2) -> ShaderMaterial:
	var m := _buat("lumpur", "shader_type spatial;
render_mode depth_draw_never, specular_schlick_ggx;
uniform vec2 ukuran = vec2(4.0, 5.0);
varying vec3 dunia;
" + DERAU + RIAK + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 p = dunia.xz;
	float kasar = derau(p * 2.6 + 5.0);
	float alir = derau(p * 0.55 + vec2(TIME * 0.05, -TIME * 0.035));
	float basah = smoothstep(0.4, 0.66, derau(p * 0.85) * 0.55 + alir * 0.45);
	vec2 l = lereng(p * 2.4 + alir * 1.5) * mix(0.2, 0.05, basah);
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(l.x, 1.0, l.y)), 0.0)).xyz);
	ALBEDO = mix(vec3(0.2, 0.125, 0.07), vec3(0.115, 0.074, 0.046), basah) * (0.78 + 0.44 * kasar);
	ROUGHNESS = mix(0.88, 0.42, basah);
	SPECULAR = mix(0.12, 0.14, basah);
	vec2 q = abs(UV) * ukuran - (ukuran - 2.0);
	float tepi = 2.0 - length(max(q, vec2(0.0)));
	ALPHA = smoothstep(0.12, 0.62, tepi + (kasar - 0.5) * 0.7);
}
")
	m.set_shader_parameter("ukuran", ukuran)
	return m

static func air_terjun() -> ShaderMaterial:
	return _buat("air_terjun", "shader_type spatial;
render_mode unshaded, cull_disabled;
" + DERAU + "
void fragment() {
	float alur = derau(vec2(UV.x * 7.0, UV.y * 0.3 - TIME * 2.1));
	float buih = derau(vec2(UV.x * 13.0 + 4.7, UV.y * 0.65 - TIME * 3.4));
	float isi = smoothstep(0.32, 0.72, alur * 0.6 + buih * 0.4);
	float tepi = 0.5 - abs(UV.x - 0.5) + (buih - 0.5) * 0.12;
	ALBEDO = mix(vec3(0.5, 0.7, 0.8), vec3(0.93, 0.96, 0.98), isi);
	ALPHA = smoothstep(0.02, 0.18, tepi) * mix(0.72, 0.97, isi);
}
")

static func aksara(warna: Color, kolom: float, baris: float) -> ShaderMaterial:
	var m := _buat("aksara_%s_%d_%d" % [warna.to_html(), int(kolom), int(baris)], "shader_type spatial;
render_mode unshaded, shadows_disabled, depth_draw_never;
uniform vec4 warna : source_color = vec4(1.0);
uniform vec2 kisi = vec2(1.0, 1.0);
varying flat float benih;
float acak(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.1))) * 43758.5453); }
float ruas(vec2 p, vec2 a, vec2 b) {
	vec2 pa = p - a;
	vec2 ba = b - a;
	return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float busur(vec2 p, vec2 c, float r, float bukaan, float putar) {
	vec2 q = p - c;
	float s = sin(putar);
	float k = cos(putar);
	q = vec2(k * q.x + s * q.y, k * q.y - s * q.x);
	float lengkung = abs(length(q) - r);
	return q.x > cos(bukaan) * length(q) ? 1.0 : lengkung;
}
void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	benih = fract(dot(w, vec3(0.173, 0.311, 0.127)));
}
void fragment() {
	vec2 g = UV * kisi;
	vec2 sel = floor(g);
	vec2 p = fract(g) * 2.0 - 1.0;
	float a = acak(sel + benih);
	float b = acak(sel + benih + 3.7);
	float c = acak(sel + benih + 8.1);
	float d = busur(p, vec2(-0.12, 0.12 * sign(b - 0.5)), 0.4 + 0.1 * a, 0.7 + 0.7 * c, 6.283 * b);
	d = min(d, ruas(p, vec2(0.45, -0.55), vec2(0.45 - 0.25 * a, 0.5)));
	if (a > 0.4) { d = min(d, ruas(p, vec2(-0.5, 0.62), vec2(0.3, 0.62 - 0.14 * b))); }
	if (b > 0.5) { d = min(d, length(p - vec2(-0.1, -0.68)) - 0.03); }
	if (c > 0.45) { d = min(d, ruas(p, vec2(-0.12, -0.1), vec2(0.2, 0.18 * a))); }
	float lebar = 0.085;
	float halus = max(fwidth(d), 0.01);
	float gores = 1.0 - smoothstep(lebar - halus, lebar + halus, d);
	float pahat = 1.0 - smoothstep(lebar + 0.05, lebar + 0.13, d);
	float denyut = 0.8 + 0.2 * sin(TIME * 1.6 + benih * 40.0);
	ALBEDO = mix(vec3(0.015, 0.07, 0.085), mix(warna.rgb, vec3(1.0), 0.35) * denyut, gores);
	ALPHA = max(gores, pahat * 0.72) * warna.a;
}
")
	m.set_shader_parameter("warna", warna)
	m.set_shader_parameter("kisi", Vector2(kolom, baris))
	return m

static func kristal() -> ShaderMaterial:
	return _buat("kristal", "shader_type spatial;
render_mode specular_schlick_ggx, shadows_disabled;
void fragment() {
	float tepi = 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	vec3 dalam = mix(vec3(0.03, 0.42, 0.52), vec3(0.2, 0.86, 0.9), UV.y);
	ALBEDO = dalam;
	ROUGHNESS = 0.08;
	SPECULAR = 0.9;
	EMISSION = dalam * (0.35 + 0.15 * sin(TIME * 1.4)) + vec3(0.5, 0.95, 1.0) * tepi * tepi * 0.6;
}
")

static func sinar(warna: Color) -> ShaderMaterial:
	var m := _buat("sinar_" + warna.to_html(), "shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never;
uniform vec4 warna : source_color = vec4(1.0);
void fragment() {
	float bawah = clamp(UV.y * 2.0, 0.0, 1.0);
	float tepi = abs(dot(NORMAL, VIEW));
	ALBEDO = warna.rgb;
	ALPHA = warna.a * bawah * bawah * tepi * tepi;
}
")
	m.set_shader_parameter("warna", warna)
	return m

static func lingkaran(warna: Color) -> ShaderMaterial:
	var m := _buat("lingkaran_" + warna.to_html(), "shader_type spatial;
render_mode unshaded, shadows_disabled, depth_draw_never;
uniform vec4 warna : source_color = vec4(1.0);
void fragment() {
	float r = length(UV - 0.5) * 2.0;
	float pita = smoothstep(0.62, 0.86, r) * (1.0 - smoothstep(0.92, 1.0, r));
	float isi = (1.0 - smoothstep(0.8, 0.95, r)) * (0.2 + 0.35 * r * r);
	ALBEDO = warna.rgb;
	ALPHA = warna.a * max(pita, isi);
}
")
	m.set_shader_parameter("warna", warna)
	return m

static func lereng_gunung() -> ShaderMaterial:
	return _buat("lereng_gunung", "shader_type spatial;
varying vec3 dunia;
" + DERAU + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float petak = derau(dunia.xz * 0.045);
	float tajuk = derau(dunia.xz * 0.3 + dunia.y * 0.21);
	float liuk = UV.x + (petak - 0.5) * 0.5;
	float bongkah = derau(vec2(liuk * 5.0, UV.y * 9.0));
	float guratan = derau(vec2(liuk * 8.0, UV.y * 3.4)) * 0.4 + bongkah * 0.25 + derau(vec2(liuk * 21.0, UV.y * 13.0)) * 0.35;
	float punggung = COLOR.g;
	float naik = COLOR.r + (petak - 0.5) * 0.16 + (punggung - 0.6) * 0.2 + (guratan - 0.5) * 0.1;
	vec3 kebun = mix(vec3(0.13, 0.24, 0.05), vec3(0.3, 0.33, 0.11), smoothstep(0.35, 0.65, petak));
	kebun *= 0.86 + 0.14 * sin(dunia.y * 2.6 + petak * 5.0);
	vec3 hutan = mix(vec3(0.045, 0.11, 0.035), vec3(0.14, 0.24, 0.07), tajuk * 0.65 + bongkah * 0.35);
	vec3 sabana = mix(vec3(0.12, 0.16, 0.06), vec3(0.32, 0.27, 0.12), guratan * 0.7 + punggung * 0.3);
	vec3 abu = mix(vec3(0.15, 0.135, 0.13), vec3(0.5, 0.46, 0.42), smoothstep(0.2, 0.85, guratan * 0.6 + punggung * 0.4));
	vec3 warna = mix(kebun, hutan, smoothstep(0.07, 0.17, naik));
	warna = mix(warna, sabana, smoothstep(0.42, 0.6, naik) * min(COLOR.b * 2.0, 1.0));
	warna = mix(warna, abu, smoothstep(0.5, 0.66, naik) * max(COLOR.b * 2.0 - 1.0, 0.0));
	ALBEDO = warna * mix(0.55, 1.05, punggung) * mix(0.55, 1.5, COLOR.a);
	ROUGHNESS = 1.0;
	SPECULAR = 0.1;
}
")

static func lereng_rimba() -> ShaderMaterial:
	return _buat("lereng_rimba", "shader_type spatial;
render_mode cull_disabled;
varying vec3 dunia;
" + DERAU + "
void vertex() { dunia = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float luas = derau(dunia.xz * 0.05);
	vec2 rumpun = derau2(UV * 0.34);
	float daun = derau(UV * 1.3 + rumpun * 2.0);
	float gerombol = rumpun.r * 0.6 + daun * 0.4;
	vec3 rimba = mix(vec3(0.07, 0.14, 0.035), vec3(0.19, 0.31, 0.075), smoothstep(0.2, 0.8, gerombol));
	rimba = mix(rimba, vec3(0.2, 0.26, 0.05), smoothstep(0.55, 0.8, luas) * 0.55 * daun);
	vec3 padang = mix(vec3(0.17, 0.22, 0.05), vec3(0.36, 0.35, 0.1), luas * 0.6 + daun * 0.4);
	float sengkedan = fract(dunia.y * 0.42 + luas * 1.2);
	vec3 ladang = mix(vec3(0.15, 0.25, 0.05), vec3(0.3, 0.29, 0.1), smoothstep(0.35, 0.65, luas + daun * 0.25));
	ladang = mix(ladang, vec3(0.23, 0.13, 0.065), smoothstep(0.72, 0.86, sengkedan) * smoothstep(1.0, 0.92, sengkedan) * 0.8);
	vec3 warna = mix(rimba, padang, clamp(UV2.y, 0.0, 1.0) * 0.85);
	warna = mix(warna, ladang, smoothstep(0.35, 0.65, COLOR.r + (daun - 0.5) * 0.25));
	float retak = derau(vec2(UV.x * 0.9, dunia.y * 0.22)) * 0.6 + derau(vec2(UV.x * 2.7, dunia.y * 0.5)) * 0.4;
	float singkap = smoothstep(0.62, 0.72, COLOR.b * 0.5 + derau(UV * 0.11 + 7.0) * 0.6 + (retak - 0.5) * 0.35);
	warna = mix(warna, mix(vec3(0.26, 0.17, 0.09), vec3(0.55, 0.4, 0.25), retak), singkap * 0.85);
	vec3 basah = mix(vec3(0.02, 0.024, 0.02), vec3(0.09, 0.085, 0.07), retak);
	warna = mix(warna, basah, smoothstep(0.3, 0.75, UV2.x + (gerombol - 0.5) * 0.4));
	ALBEDO = warna * COLOR.g * mix(0.65, 1.5, COLOR.a);
	ROUGHNESS = mix(1.0, 0.45, UV2.x);
	SPECULAR = 0.12;
}
")

static func tajuk_jauh() -> ShaderMaterial:
	return _buat("tajuk_jauh", "shader_type spatial;
render_mode cull_disabled;
varying vec3 lokal;
" + DERAU + "
void vertex() {
	lokal = VERTEX * 1.6 + MODEL_MATRIX[3].xyz * 0.37;
	COLOR.rgb = linier(COLOR.rgb);
}
void fragment() {
	float helai = derau(lokal.xz * 2.1 + lokal.y * 1.7) * 0.6 + derau(lokal.xy * 4.3 + lokal.z * 2.9) * 0.4;
	ALBEDO = COLOR.rgb * mix(0.4, 1.75, helai);
	EMISSION = ALBEDO * 0.1;
	ROUGHNESS = 1.0;
	SPECULAR = 0.08;
}
")

static func jeram() -> ShaderMaterial:
	return _buat("jeram", "shader_type spatial;
render_mode cull_disabled;
varying float tinggi;
" + DERAU + "
void vertex() { tinggi = VERTEX.y; }
void fragment() {
	float tepi = min(UV.x, 1.0 - UV.x) * 2.0;
	float arus = derau(vec2(UV.x * 3.0, UV.y * 0.55 - TIME * 1.1));
	float pecah = derau(vec2(UV.x * 7.0 + 3.0, UV.y * 1.7 - TIME * 2.3));
	float undak = smoothstep(0.5, 0.78, derau(vec2(UV.x * 1.6 + 9.0, UV.y * 0.23)));
	float buih = smoothstep(0.42, 0.7, arus * 0.45 + pecah * 0.35 + undak * 0.42) * smoothstep(0.4, 3.5, tinggi);
	ALBEDO = mix(mix(vec3(0.05, 0.085, 0.07), vec3(0.13, 0.115, 0.075), smoothstep(0.4, 4.0, tinggi)), vec3(0.82, 0.86, 0.86), buih * smoothstep(0.0, 0.3, tepi));
	ALPHA = smoothstep(0.0, 0.22, tepi + (pecah - 0.5) * 0.25);
	ROUGHNESS = 0.3;
	SPECULAR = 0.4;
}
")

static func kolam_terjun() -> ShaderMaterial:
	return _buat("kolam_terjun", "shader_type spatial;
render_mode cull_disabled;
" + DERAU + "
void fragment() {
	float r = length(UV);
	float jarak = length(UV - vec2(-0.16, -0.6));
	float riak = derau(vec2(jarak * 9.0 - TIME * 1.6, atan(UV.y + 0.6, UV.x + 0.16) * 2.0));
	float buih = smoothstep(0.75, 0.15, jarak + (riak - 0.5) * 0.5);
	ALBEDO = mix(mix(vec3(0.3, 0.29, 0.14), vec3(0.11, 0.26, 0.19), smoothstep(1.0, 0.55, r)), vec3(0.86, 0.9, 0.9), buih) + (riak - 0.5) * 0.04;
	ALPHA = smoothstep(1.0, 0.86, r);
	ROUGHNESS = 0.55;
	SPECULAR = 0.1;
}
")

static func awan_lereng() -> ShaderMaterial:
	return _buat("awan_lereng", "shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;
" + DERAU + "
void fragment() {
	vec2 p = vec2(UV.x * 22.0 + TIME * 0.035, UV.y * 2.6);
	float gumpal = derau(p) * 0.55 + derau(p * 2.3 + 4.0) * 0.3 + derau(p * 5.1 + 9.0) * 0.15;
	float pita = 1.0 - pow(abs(UV.y * 2.0 - 1.0), 1.6);
	float ujung = smoothstep(0.06, 0.44, UV.x) * smoothstep(0.94, 0.56, UV.x);
	float sela = derau(vec2(UV.x * 6.0 + TIME * 0.01, 3.0));
	float isi = gumpal + pita * 0.62 + sela * 0.35 - 1.32 + ujung * 0.42;
	ALBEDO = mix(vec3(0.62, 0.7, 0.8), vec3(1.0, 0.99, 0.97), clamp(UV.y * 0.75 + gumpal * 0.45, 0.0, 1.0));
	ALPHA = smoothstep(0.0, 0.32, isi) * smoothstep(0.0, 0.7, ujung) * pita * 0.92;
}
")

static func asap_kawah() -> ShaderMaterial:
	return _buat("asap_kawah", "shader_type spatial;
render_mode unshaded, depth_draw_never, shadows_disabled;
varying vec2 acak;
varying vec2 arah;
" + DERAU + "
void vertex() {
	float besar = length(MODEL_MATRIX[0].xyz);
	vec2 sumbu = normalize(MODEL_MATRIX[0].xy + vec2(0.0001, 0.0));
	acak = INSTANCE_CUSTOM.xy * 7.0 + sumbu * 3.0;
	arah = sumbu;
	mat4 hadap = mat4(INV_VIEW_MATRIX[0] * besar, INV_VIEW_MATRIX[1] * besar, INV_VIEW_MATRIX[2] * besar, MODEL_MATRIX[3]);
	MODELVIEW_MATRIX = VIEW_MATRIX * hadap;
	COLOR = COLOR;
}
void fragment() {
	vec2 q = UV * 2.0 - 1.0;
	float r = length(q);
	float n = derau(q * 1.7 + acak) * 0.6 + derau(q * 4.1 + acak * 2.0) * 0.4;
	float bola = r + (n - 0.5) * 0.75;
	float terang = clamp(0.62 - q.y * 0.42 - q.x * 0.25 + (n - 0.5) * 0.7, 0.0, 1.0);
	ALBEDO = COLOR.rgb * mix(vec3(0.6, 0.62, 0.68), vec3(1.05, 1.03, 1.0), terang);
	ALPHA = COLOR.a * smoothstep(0.86, 0.6, bola) * step(r, 1.0);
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
		float silau = pow(m, 12.0) * 0.3 + pow(m, 220.0) * 0.4;
		float inti = smoothstep(0.9968, 0.9997, m);
		warna += vec3(1.0, 0.86, 0.62) * silau + vec3(1.0, 0.95, 0.82) * inti * inti;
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
