shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

uniform float tekuk = 0.0;
uniform float sendi_y = -100.0;
uniform float sendi_z = 0.0;
uniform float lebar_sendi = 0.09;
uniform vec2 lirik = vec2(0.0);

varying float pancar;
varying float bulu;
varying float isi;

vec3 linear_dari_srgb(vec3 c) {
	return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

void vertex() {
	VERTEX.xy += lirik * step(COLOR.a, 0.5);
	if (tekuk != 0.0) {
		float a = tekuk * smoothstep(sendi_y + lebar_sendi, sendi_y - lebar_sendi, VERTEX.y);
		float c = cos(a);
		float s = sin(a);
		vec2 p = VERTEX.yz - vec2(sendi_y, sendi_z);
		VERTEX.yz = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + vec2(sendi_y, sendi_z);
		NORMAL.yz = vec2(NORMAL.y * c - NORMAL.z * s, NORMAL.y * s + NORMAL.z * c);
	}
	if (!OUTPUT_IS_SRGB) {
		COLOR.rgb = linear_dari_srgb(COLOR.rgb);
	} else {
		float kulit = step(0.01, UV2.y) * smoothstep(0.55, 0.75, COLOR.g) * smoothstep(0.12, 0.28, COLOR.r - COLOR.b);
		COLOR.rgb = mix(COLOR.rgb, pow(COLOR.rgb, vec3(1.75)), kulit * 0.75);
	}
	pancar = UV2.x;
	bulu = UV2.y;
	isi = step(0.01, bulu) * (0.06 + 0.32 * clamp((COLOR.r - COLOR.b) * 2.0, 0.0, 1.0));
}

void fragment() {
	float tepi = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	ALBEDO = COLOR.rgb * (1.0 + bulu * tepi * 1.6);
	ROUGHNESS = UV.x;
	METALLIC = UV.y;
	float cat = step(bulu, 0.01) * step(UV.x, 0.36) * (1.0 - UV.y);
	EMISSION = COLOR.rgb * pancar + COLOR.rgb * vec3(1.0, 0.7, 0.5) * isi + vec3(0.42, 0.55, 0.72) * tepi * cat * 0.32;
}
