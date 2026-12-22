class_name LajurTurbo
extends Node3D

const POSISI := [0.38, 0.47, 0.66, 0.74, 0.92]
const GESER := [-3.6, 3.6, 0.0, -3.6, 3.6]
const LEBAR := 4.6
const PANJANG := 10.0
const WAKTU_BOOST := 1.3

signal dilewati(kart: KartController)

var trek: TrackBuilder
var race: RaceManager
var pad: Array[Transform3D] = []
var jeda: Dictionary = {}

static var _bahan: ShaderMaterial

static func bahan() -> ShaderMaterial:
	if _bahan != null:
		return _bahan
	var s := Shader.new()
	s.code = "shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
void fragment() {
	float v = UV.y * 5.0 + TIME * 2.6;
	float x = abs(UV.x - 0.5) * 2.0;
	float c = fract(v + x * 0.55);
	float panah = smoothstep(0.0, 0.08, c) * smoothstep(0.5, 0.42, c);
	float tepi = step(0.9, x);
	vec3 dasar = vec3(0.02, 0.32, 0.1);
	vec3 terang = vec3(0.35, 1.0, 0.45);
	ALBEDO = mix(dasar, terang, max(panah, tepi * 0.8));
	ALPHA = 0.92;
}
"
	_bahan = ShaderMaterial.new()
	_bahan.shader = s
	return _bahan

func bangun(t: TrackBuilder, r: RaceManager) -> void:
	trek = t
	race = r
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for n in POSISI.size():
		var i := int(trek.jumlah * POSISI[n])
		var maju := trek.teruskan(i)
		var kanan := trek.kanan(i)
		var atas := kanan.cross(maju).normalized()
		if atas.y < 0.0:
			atas = -atas
		var b := Basis(kanan, atas, -maju)
		var pusat := trek.titik[i] + kanan * float(GESER[n]) + atas * 0.05
		var tr := Transform3D(b, pusat)
		pad.append(tr)
		var hx := LEBAR / 2.0
		var hz := PANJANG / 2.0
		var sudut := [[Vector3(-hx, 0, hz), Vector2(0, 0)], [Vector3(hx, 0, hz), Vector2(1, 0)], [Vector3(hx, 0, -hz), Vector2(1, 1)], [Vector3(-hx, 0, -hz), Vector2(0, 1)]]
		for k in [0, 2, 1, 0, 3, 2]:
			st.set_normal(atas)
			st.set_uv(sudut[k][1])
			st.add_vertex(tr * (sudut[k][0] as Vector3))
	var mi := MeshInstance3D.new()
	mi.mesh = Rakit.selesai(st)
	mi.material_override = LajurTurbo.bahan()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "LajurTurbo"
	add_child(mi)

func di_atas(posisi: Vector3) -> int:
	for n in pad.size():
		var lokal := pad[n].affine_inverse() * posisi
		if absf(lokal.x) < LEBAR / 2.0 + 0.4 and absf(lokal.z) < PANJANG / 2.0 and lokal.y > -1.0 and lokal.y < 2.5:
			return n
	return -1

func _physics_process(dt: float) -> void:
	if race == null or race.tahap != RaceManager.Tahap.BERJALAN:
		return
	for k in jeda.keys():
		jeda[k] = float(jeda[k]) - dt
	for p in race.pembalap:
		var k: KartController = p.kart
		if float(jeda.get(k, 0.0)) > 0.0:
			continue
		if di_atas(k.global_position) < 0:
			continue
		jeda[k] = 0.6
		k.waktu_boost = maxf(k.waktu_boost, WAKTU_BOOST)
		k.kecepatan = maxf(k.kecepatan, k.stats.kecepatan_maks * 1.05)
		dilewati.emit(k)
