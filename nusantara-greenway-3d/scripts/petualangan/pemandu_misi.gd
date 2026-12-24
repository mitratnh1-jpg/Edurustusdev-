class_name PemanduMisi
extends Node

const JUDUL := "Petunjuk"
const MAJU := 4.0
const LAMA := 7.0
const LAMA_PANAH := 12.0
const PANAH_AWAL := 8.0
const PANAH_NYALA := 6.0
const PANAH_PADAM := 14.0
const PERCEPAT := 12.0
const TAWARI := 100.0
const TAWARAN := "Butuh bantuan? Tekan tombol Petunjuk di kanan atas."

var layar: LayarJalan
var petualangan: Petualangan
var bantuan := ""
var diam := 0.0
var tampil := 0
var tingkat := 0
var panah := 0.0
var umur := 0.0
var menumpang := false
var ditawari := false
var inti := ""
var terdekat := INF
var pola := RegEx.create_from_string("(\\d+) m\\b")

func catat(teks: String, saran: String) -> void:
	if saran != bantuan:
		tingkat = 0
	bantuan = saran
	var jarak := INF
	for hasil in pola.search_all(teks):
		jarak = minf(jarak, float(hasil.get_string(1)))
	var baru := pola.sub(teks, "", true)
	if baru != inti:
		inti = baru
		terdekat = jarak
		tingkat = 0
		umur = 0.0
		panah = 0.0
		ditawari = false
		ulangi()
	elif jarak < terdekat - MAJU:
		terdekat = jarak
		ulangi()

func ulangi() -> void:
	diam = 0.0
	tampil = 0

func _bebas() -> bool:
	if layar == null or layar.karakter == null or layar.panel_akhir.visible or layar.layar_hitam.color.a > 0.2 or PengawasInput.sibuk():
		return false
	return menumpang or (layar.kanvas.visible and (not layar.karakter.terkunci or layar.tanpa_lompat))

func tertahan() -> bool:
	return bantuan == "" or inti == "" or not _bebas() or layar.spanduk.visible

func boleh_minta() -> bool:
	return _bebas() and (bantuan != "" or inti != "")

func panah_tampak() -> bool:
	match int(JalurEkspedisi.nilai("penanda")):
		JalurEkspedisi.PENANDA_SELALU:
			return true
		JalurEkspedisi.PENANDA_SESEKALI:
			return panah > 0.0 or umur < PANAH_AWAL or fmod(umur - PANAH_AWAL, PANAH_NYALA + PANAH_PADAM) > PANAH_PADAM
	return panah > 0.0

func minta() -> void:
	if not boleh_minta():
		return
	_naik()
	diam = 0.0
	_tunjukkan()

func bantu() -> void:
	if not (JalurEkspedisi.nilai("tunggu") as Array).is_empty() and bantuan != "":
		_naik()
		_tunjukkan()

func gagal() -> void:
	diam += PERCEPAT

func _naik() -> void:
	var lama := tingkat
	tingkat = PetunjukMisi.TINGKAT if JalurEkspedisi.nilai("loncat_petunjuk") else mini(tingkat + 1, PetunjukMisi.TINGKAT)
	if petualangan != null and tingkat != lama:
		petualangan.catat_bab("petunjuk")

func _tunjukkan() -> void:
	if tingkat >= 2:
		panah = LAMA_PANAH
	if bantuan == "":
		layar.umumkan(JUDUL, inti.replace("  ·  ", " ").strip_edges() + ".", LAMA)
		return
	var judul := JUDUL if JalurEkspedisi.nilai("loncat_petunjuk") or not PetunjukMisi.ada(bantuan) else "%s %d dari %d" % [JUDUL, tingkat, PetunjukMisi.TINGKAT]
	layar.umumkan(judul, PetunjukMisi.isi(bantuan, tingkat), LAMA)

func _process(dt: float) -> void:
	umur += dt
	panah = maxf(panah - dt, 0.0)
	if tertahan():
		return
	diam += dt
	var tunggu: Array = JalurEkspedisi.nilai("tunggu")
	if tunggu.is_empty():
		if diam > TAWARI and not ditawari:
			ditawari = true
			layar.kabar(TAWARAN, LAMA)
		return
	if diam < float(tunggu[mini(tampil, tunggu.size() - 1)]):
		return
	diam = 0.0
	tampil += 1
	_naik()
	_tunjukkan()
