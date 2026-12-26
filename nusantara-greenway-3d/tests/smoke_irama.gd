extends SceneTree

const K := LaporanPerforma.K

var gagal := 0

class Tiruan:
	extends RefCounted
	var jalan := true
	var laju := 0
	var hz := 144.0
	var telat := Vector2(100.0, 25.0)
	func aktif() -> bool:
		return jalan
	func kanvas() -> float:
		return 0.6
	func segar() -> float:
		return hz
	func atur(l: int) -> void:
		laju = l
	func ukur(_ya: bool) -> void:
		pass
	func suhu() -> int:
		return 2
	func catatan() -> PackedFloat32Array:
		return PackedFloat32Array([4.0, 2.0, 6.5, 3.0, 1.0, telat.x, telat.y, 1.0, 8.3, 33.3])

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _data(n: int) -> Array:
	var d: Array = []
	for i in LaporanPerforma.NAMA_KOLOM.size():
		var k := PackedFloat32Array()
		k.resize(n)
		d.append(k)
	for i in n:
		d[K.WAKTU][i] = float(i) / 60.0
		d[K.MS][i] = 1000.0 / 60.0
		d[K.CPU][i] = 4.0
		d[K.GPU][i] = 6.0
		d[K.LANGKAH][i] = 1.0
		d[K.DETAK][i] = float(i)
		d[K.PUTARAN][i] = float(i * 3 / n)
		d[K.SEGMEN][i] = float(i * 3 % n * LaporanPerforma.SEGMEN / n)
	return d

func _initialize() -> void:
	cek(Irama.alat() == null and not Irama.aktif(), "tanpa Android pengunci irama tidak ada dan tidak galat")
	cek(Irama.catatan().is_empty() and Irama.suhu() == -1 and not Irama.bagikan("", "", ""), "tanpa pengunci semua bacaan aman")
	var t := Tiruan.new()
	Irama._alat = t
	cek(Irama.aktif() and Irama.segar() == 144.0, "laju layar dibaca dari pengunci")
	Irama.atur(72)
	cek(t.laju == 72 and Irama.suhu() == 2 and Irama.catatan().size() == 10, "laju tuju dikirim, suhu dan catatan terbaca")
	var pk := PerekamPerforma.new()
	cek(pk._teks_jadwal(Irama.catatan()).contains("Telat 25%") and pk._telat_semua() == "25.0%, dorong", "gambar yang lewat jadwal terbaca")
	t.telat = Vector2(200.0, 25.0)
	cek(pk._teks_jadwal(Irama.catatan()).contains("Telat 0%") and pk._teks_jadwal(PackedFloat32Array()) == "", "telat dihitung per jendela, aman tanpa pengunci")
	pk.free()
	KualitasAdaptif.mode = KualitasAdaptif.Mode.OTOMATIS
	KualitasAdaptif.tingkat = 0
	var ka := KualitasAdaptif.new()
	root.add_child(ka)
	ka.jeda = 0.0
	t.telat = Vector2(100.0, 0.0)
	for w in 3:
		for i in 80:
			t.telat += Vector2(1.0, 0.0)
			ka.catat(1.0 / 60.0)
	cek(KualitasAdaptif.tingkat == 0, "gambar tepat jadwal: mutu tidak turun")
	for w in 3:
		for i in 80:
			t.telat += Vector2(1.0, 1.0)
			ka.catat(1.0 / 60.0)
	cek(KualitasAdaptif.tingkat == 1, "60 gambar per detik tetapi telat terus: mutu turun satu")
	for i in 3000:
		t.telat += Vector2(1.0, 1.0)
		ka.catat(1.0 / 60.0)
	cek(KualitasAdaptif.tingkat == KualitasAdaptif.TINGKAT_TELAT, "telat terus: mutu berhenti turun di batas")
	KualitasAdaptif.tingkat = 0
	KualitasAdaptif.simpan()
	ka.free()
	t.jalan = false
	cek(Irama.segar() != 144.0, "pengunci berhenti: kembali memakai laju dari sistem")
	Irama._alat = null
	var n := 1800
	var d := _data(n)
	var h := LaporanPerforma.hitung(d, 60.0)
	cek(h["lambat"].is_empty() and h["parah"] == 0 and h["tak_rata"] == 0, "balapan rata: tidak ada gambar lambat")
	cek(LaporanPerforma.vonis(h).begins_with("Rata"), "balapan rata dilaporkan rata")
	for i in [100, 700, 1300]:
		d[K.MS][i] = 50.0
		d[K.CPU][i - 1] = 45.0
	h = LaporanPerforma.hitung(d, 60.0)
	cek(h["lambat"].size() == 3 and h["parah"] == 3 and h["sebab"].get("CPU", 0) == 3, "lonjakan CPU dikenali")
	cek(h["berulang"] == Vector2(3, 3), "tempat yang sama di tiga putaran dikenali")
	d = _data(n)
	for i in [50, 51, 52, 800, 1500]:
		d[K.MS][i] = 34.5
		d[K.GPU][i] = 30.0 if i < 100 else 6.0
	h = LaporanPerforma.hitung(d, 60.0)
	cek(h["sebab"].get("GPU", 0) == 3 and h["sebab"].get("penyajian", 0) == 2, "GPU dan penyajian dibedakan")
	cek(h["deret"] == 3 and h["peristiwa"].size() == 3, "gambar lambat beruntun menjadi satu peristiwa")
	for i in n:
		d[K.GPU][i] = -1.0
	h = LaporanPerforma.hitung(d, 60.0)
	cek(h["sebab"].get("bukan CPU", 0) == 5, "GPU yang tidak terukur tidak dituduh")
	d = _data(n)
	for i in n:
		d[K.MS][i] = 1000.0 / 72.0
	cek(LaporanPerforma.hitung(d, 72.0)["lambat"].is_empty(), "layar 144 Hz di 72 gambar tidak dihitung lambat")
	var teks := LaporanPerforma.teks(d, LaporanPerforma.hitung(d, 72.0), {})
	cek(teks.contains("P99") and teks.contains("Putaran:"), "teks laporan lengkap")
	var berkas := "user://uji_laporan.csv"
	cek(LaporanPerforma.csv(d, berkas), "berkas CSV tersimpan")
	var baris := FileAccess.get_file_as_string(berkas).strip_edges().split("\n")
	cek(baris.size() == n + 1 and baris[1].split(",").size() == LaporanPerforma.NAMA_KOLOM.size(), "CSV satu baris per gambar dan kolom lengkap")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(berkas))
	PerekamPerforma.atur(true, root)
	cek(is_instance_valid(PerekamPerforma.aktif), "perekam menyala")
	cek(PerekamPerforma.aktif.data.is_empty(), "perekam tidak memakai memori sebelum balapan")
	PerekamPerforma.atur(false, root)
	cek(PerekamPerforma.aktif == null and not PerekamPerforma.nyala, "perekam mati")
	print("GAGAL %d" % gagal if gagal > 0 else "SEMUA LULUS")
	quit(mini(gagal, 1))
