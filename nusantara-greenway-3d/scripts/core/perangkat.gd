class_name Perangkat
extends CanvasLayer

const JARAK_GAMBAR := [95.0, 28.0, 10.5, 12.6, 30.0, 10.5]
const LAJU_MAKS := [60, 60, 90, 60, 30, 90]
const LONGGAR_LAJU := 1.12
const LAJU_CEPAT := 64
const LONGGAR_LAYAR := 1.1
const SELANG_PERIKSA := 1000
const JEDA_KELUAR := 2500
const PESAN_KELUAR := "Tekan kembali sekali lagi untuk keluar. Kemajuanmu sudah tersimpan."

static var tepi_uji := Vector4.ZERO

var pesan: PanelContainer
var tekan_terakhir := -JEDA_KELUAR
var periksa_berikut := 0
var tepi_lalu := Vector4.ZERO

static var kelas_laju := 0
static var irama := 0
static var laju_tuju := 0

static func seluler() -> bool:
	return OS.has_feature("mobile")

static func pasang(induk: Node, paksa := false) -> Perangkat:
	if not (seluler() or paksa):
		return null
	var p := Perangkat.new()
	p.name = "Perangkat"
	induk.add_child(p)
	return p

static func laju_gambar(kelas: int, segar: float, lambatkan := 0) -> int:
	var hz := segar if segar >= 30.0 else 60.0
	var k := clampi(kelas, 0, JARAK_GAMBAR.size() - 1)
	var bagi := maxi(1, ceili(float(JARAK_GAMBAR[k]) * hz / 1000.0))
	while hz / float(bagi) > float(LAJU_MAKS[k]) * LONGGAR_LAJU:
		bagi += 1
	if lambatkan > 0 and bisa_diperlambat(roundi(hz / float(bagi))):
		bagi += 1
	return maxi(1, roundi(hz / float(bagi)))

static func bisa_diperlambat(laju: int) -> bool:
	return laju >= LAJU_CEPAT

static func terapkan_laju(kelas: int) -> void:
	kelas_laju = kelas
	if seluler():
		var segar := Irama.segar()
		laju_tuju = laju_gambar(kelas, segar, irama)
		Irama.atur(laju_tuju)
		var batas := 0 if Irama.aktif() else batas_gambar(laju_tuju, segar)
		if Engine.max_fps != batas:
			Engine.max_fps = batas

static func batas_gambar(laju: int, segar: float) -> int:
	return ceili(float(laju) * LONGGAR_LAYAR) if absf(segar - float(laju)) < 1.0 else laju

static func tepi_aman() -> Vector4:
	if tepi_uji != Vector4.ZERO:
		return tepi_uji
	if not seluler():
		return Vector4.ZERO
	return hitung_tepi(susutkan(DisplayServer.get_display_safe_area(), Irama.kanvas()), DisplayServer.screen_get_size())

static func susutkan(aman: Rect2i, skala: float) -> Rect2i:
	if skala >= 1.0:
		return aman
	var ujung := Vector2i((Vector2(aman.end) * skala).ceil())
	var awal := Vector2i((Vector2(aman.position) * skala).ceil())
	return Rect2i(awal, ujung - awal)

static func hitung_tepi(aman: Rect2i, layar: Vector2i) -> Vector4:
	if not aman.has_area() or layar.x <= 0 or layar.y <= 0:
		return Vector4.ZERO
	var samping := maxi(maxi(aman.position.x, layar.x - aman.end.x), 0)
	return Vector4(samping, maxi(aman.position.y, 0), samping, maxi(layar.y - aman.end.y, 0))

func _ready() -> void:
	layer = 120
	process_mode = Node.PROCESS_MODE_ALWAYS
	tepi_lalu = tepi_aman()
	pesan = PanelContainer.new()
	pesan.theme_type_variation = "PanelKaca"
	pesan.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pesan.visible = false
	var tulisan := Label.new()
	tulisan.text = PESAN_KELUAR
	tulisan.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	pesan.add_child(tulisan)
	add_child(pesan)

func _process(_dt: float) -> void:
	var kini := Time.get_ticks_msec()
	if pesan.visible and kini - tekan_terakhir > JEDA_KELUAR:
		pesan.visible = false
	if kini < periksa_berikut:
		return
	periksa_berikut = kini + SELANG_PERIKSA
	terapkan_laju(kelas_laju)
	var tepi := tepi_aman()
	if tepi != tepi_lalu:
		tepi_lalu = tepi
		get_window().size_changed.emit()

func _notification(apa: int) -> void:
	if apa == NOTIFICATION_WM_GO_BACK_REQUEST and is_inside_tree() and tekan_kembali(Time.get_ticks_msec()):
		get_tree().quit()

func tekan_kembali(kini: int) -> bool:
	if kini - tekan_terakhir <= JEDA_KELUAR:
		return true
	tekan_terakhir = kini
	pesan.visible = true
	pesan.reset_size()
	var u := get_viewport().get_visible_rect().size
	pesan.position = Vector2((u.x - pesan.size.x) * 0.5, u.y * 0.12 + Tema.aman().y)
	return false
