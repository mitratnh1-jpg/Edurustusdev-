class_name Pemanasan
extends Node3D

signal selesai

const UMUR := 3
const SATUAN := 1
const BANYAK := 2
const BAYANG := 4
const BAYANG_BANYAK := 8
const JARI_LAMPU := 1.5

static var hangat := {}
static var hangat_berlampu := {}
static var pola := -2

var sisa := UMUR
var lampu: OmniLight3D
var lampu_asli: Array[OmniLight3D] = []

static func jalankan(akar: Node, kamera: Camera3D, tambahan: Array = [], ikut: Array = [], berlampu := false) -> Pemanasan:
	PetaBayangan.pindai_nanti()
	if kamera == null or akar == null:
		return null
	var bahan := {}
	for m in tambahan:
		_catat(m, SATUAN, bahan)
	for pangkal: Node in [akar] + ikut:
		for n in pangkal.find_children("*", "GeometryInstance3D", true, false):
			_kumpulkan(n, bahan)
	var p := Pemanasan.new()
	p.name = "Pemanasan"
	kamera.add_child(p)
	p.position = Vector3(0, 0, -max(kamera.near * 4.0, 0.4))
	var kuad := QuadMesh.new()
	kuad.size = Vector2.ONE * 0.004
	if pola != KualitasAdaptif.pola_bayangan:
		pola = KualitasAdaptif.pola_bayangan
		hangat.clear()
		hangat_berlampu.clear()
	var ingat := hangat_berlampu if berlampu else hangat
	var i := 0
	for m: Material in bahan:
		var perlu: int = bahan[m] & ~int(ingat.get(m.get_instance_id(), 0))
		if perlu == 0:
			continue
		ingat[m.get_instance_id()] = int(ingat.get(m.get_instance_id(), 0)) | perlu
		var letak := Vector3(float(i % 16) * 0.005 - 0.04, float(i / 16) * 0.005 - 0.04, 0)
		if perlu & (SATUAN | BAYANG):
			var mi := MeshInstance3D.new()
			mi.mesh = kuad
			mi.material_override = m
			mi.cast_shadow = _bayangan(perlu & BAYANG)
			mi.position = letak
			p.add_child(mi)
		if perlu & (BANYAK | BAYANG_BANYAK):
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.use_colors = true
			mm.mesh = kuad
			mm.instance_count = 1
			mm.set_instance_transform(0, Transform3D.IDENTITY)
			mm.set_instance_color(0, Color.WHITE)
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = mm
			mmi.material_override = m
			mmi.cast_shadow = _bayangan(perlu & BAYANG_BANYAK)
			mmi.position = letak + Vector3(0.0025, 0, 0)
			p.add_child(mmi)
		i += 1
	_tulisan(akar, p, ingat)
	if berlampu:
		p._pasang_lampu(akar)
	return p

static func _tulisan(akar: Node, p: Pemanasan, ingat: Dictionary) -> void:
	for l: Label3D in akar.find_children("*", "Label3D", true, false):
		var jenis := "tulisan %d %s %s %d" % [l.billboard, l.double_sided, l.no_depth_test, l.alpha_cut]
		if ingat.has(jenis):
			continue
		ingat[jenis] = 1
		var c := Label3D.new()
		c.text = "a"
		c.font_size = 8
		c.outline_size = 2
		c.pixel_size = 0.0004
		c.billboard = l.billboard
		c.double_sided = l.double_sided
		c.no_depth_test = l.no_depth_test
		c.alpha_cut = l.alpha_cut
		c.position = Vector3(0.0, 0.045, 0.0)
		p.add_child(c)

static func _bayangan(ada: int) -> GeometryInstance3D.ShadowCastingSetting:
	return GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ada else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

static func _catat(m: Variant, cara: int, bahan: Dictionary) -> void:
	if m is Material:
		bahan[m] = int(bahan.get(m, 0)) | cara

static func _catat_mesh(mesh: Mesh, cara: int, bahan: Dictionary) -> void:
	if mesh != null:
		for s in mesh.get_surface_count():
			_catat(mesh.surface_get_material(s), cara, bahan)

static func _kumpulkan(n: Node, bahan: Dictionary) -> void:
	if not n is GeometryInstance3D or n is Label3D:
		return
	var g := n as GeometryInstance3D
	var banyak := n is MultiMeshInstance3D or n is CPUParticles3D
	var cara := BANYAK if banyak else SATUAN
	if g.cast_shadow != GeometryInstance3D.SHADOW_CASTING_SETTING_OFF:
		cara |= BAYANG_BANYAK if banyak else BAYANG
	_catat(g.material_override, cara, bahan)
	_catat(g.material_overlay, cara, bahan)
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		if mi.mesh != null:
			for s in mi.mesh.get_surface_count():
				_catat(mi.get_active_material(s), cara, bahan)
	elif n is CPUParticles3D:
		_catat_mesh((n as CPUParticles3D).mesh, cara, bahan)
	elif n is MultiMeshInstance3D:
		var mm := (n as MultiMeshInstance3D).multimesh
		if mm != null:
			_catat_mesh(mm.mesh, cara, bahan)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

func _pasang_lampu(akar: Node) -> void:
	sisa = UMUR + 2
	for l: OmniLight3D in akar.find_children("*", "OmniLight3D", true, false):
		lampu_asli.append(l)
	lampu = OmniLight3D.new()
	lampu.omni_range = JARI_LAMPU
	lampu.shadow_enabled = false
	lampu.visible = false
	add_child(lampu)

func _giliran_lampu() -> void:
	lampu.visible = sisa <= 2
	for l in lampu_asli:
		if is_instance_valid(l):
			l.light_cull_mask = 0xFFFFFFFF if sisa <= 2 else 0

func _process(_dt: float) -> void:
	sisa -= 1
	if lampu != null:
		_giliran_lampu()
	if sisa <= 0:
		set_process(false)
		selesai.emit()
		queue_free()
