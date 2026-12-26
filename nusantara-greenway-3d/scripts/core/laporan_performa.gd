class_name LaporanPerforma
extends RefCounted

enum K { WAKTU, MS, CPU, FISIKA, GPU, GAMBAR, SEGITIGA, SEGMEN, LAJU, X, Y, Z, PUTAR, PUTARAN, KEJADIAN, DETAK, SUHU, MUTU, LANGKAH }

const NAMA_KOLOM := ["elapsed_s", "frame_ms", "cpu_ms", "physics_ms", "gpu_ms", "draw_calls", "primitives", "segment", "speed", "x", "y", "z", "camera_deg_s", "lap", "events", "vsync", "thermal", "quality", "vsync_step"]
const KEJADIAN := ["bayangan diganti", "bayangan dilukis", "mutu berubah", "turbo", "benturan", "selip", "panel soal", "jumlah benda berubah", "memori gambar berubah"]
const SEGMEN := 48
const AWAL_BAB := 100
const BAB := ["candi", "dermaga", "sungai", "laut", "pulau", "gua", "perut", "jantung", "pulang", "kampung"]
const ANGGARAN := 1000.0 / 60.0
const PARAH := 1000.0 / 30.0
const LEWAT := 1.2
const SEBELUM := 5.0
const SESUDAH := 3.0
const JARAK_KELOMPOK := 0.5
const PERISTIWA_MAKS := 12
const SAMPEL_MIN := 30
const BAGIAN_CPU := 0.85
const BAGIAN_GPU := 1.0

static func nama_putaran(p: int, jumlah: int) -> String:
	if p >= AWAL_BAB:
		return BAB[clampi(p - AWAL_BAB, 0, BAB.size() - 1)]
	return "P%d" % (p + 1) if p < jumlah else "sesudah finis"

static func persentil(urut: PackedFloat32Array, p: float) -> float:
	if urut.is_empty():
		return 0.0
	var letak := float(urut.size() - 1) * p
	var bawah := int(letak)
	return lerpf(urut[bawah], urut[mini(bawah + 1, urut.size() - 1)], letak - float(bawah))

static func sebab(data: Array, i: int, tuju: float) -> String:
	var kerja := maxf(data[K.CPU][i], data[K.CPU][maxi(i - 1, 0)])
	if kerja > tuju * BAGIAN_CPU:
		return "CPU"
	var gpu := -1.0
	for j in range(maxi(i - 1, 0), mini(i + 3, data[K.GPU].size())):
		gpu = maxf(gpu, data[K.GPU][j])
	if gpu < 0.0:
		return "bukan CPU"
	return "GPU" if gpu > tuju * BAGIAN_GPU else "penyajian"

static func hitung(data: Array, laju_tuju: float) -> Dictionary:
	var ms: PackedFloat32Array = data[K.MS]
	var n := ms.size()
	var tuju := 1000.0 / maxf(laju_tuju, 1.0)
	var urut := ms.duplicate()
	urut.sort()
	var jumlah := 0.0
	for v in ms:
		jumlah += v
	var h := {"n": n, "laju_tuju": laju_tuju, "rata": jumlah / maxf(n, 1.0), "tengah": persentil(urut, 0.5), "p95": persentil(urut, 0.95), "p99": persentil(urut, 0.99), "maks": urut[-1] if n > 0 else 0.0}
	var lambat := PackedInt32Array()
	var parah := 0
	var tak_rata := 0
	var deret := 0
	var deret_maks := 0
	var lompat_layar := 0
	var sebab_jumlah := {}
	var segmen := {}
	var putaran := {}
	var kejadian := []
	for i in KEJADIAN.size():
		kejadian.append([0, 0])
	for i in n:
		var pelan := ms[i] > tuju * LEWAT
		if i > 0 and absf(ms[i] - ms[i - 1]) > tuju * 0.25:
			tak_rata += 1
		if ms[i] > PARAH * 1.02:
			parah += 1
		var beda: float = data[K.DETAK][i] - data[K.DETAK][i - 1] if i > 0 else 0.0
		if beda > data[K.LANGKAH][i] + 0.5 and data[K.LANGKAH][i] > 0.0:
			lompat_layar += 1
		deret = deret + 1 if pelan else 0
		deret_maks = maxi(deret_maks, deret)
		var s := int(data[K.SEGMEN][i])
		var p := int(data[K.PUTARAN][i])
		if not segmen.has(s):
			segmen[s] = {}
		if not segmen[s].has(p):
			segmen[s][p] = [0, 0]
		segmen[s][p][0] += 1
		if not putaran.has(p):
			putaran[p] = [0, 0, 0.0, 0.0]
		putaran[p][0] += 1
		putaran[p][2] += ms[i]
		putaran[p][3] = maxf(putaran[p][3], ms[i])
		var tanda := int(data[K.KEJADIAN][i])
		for b in KEJADIAN.size():
			if tanda & (1 << b):
				kejadian[b][0] += 1
				kejadian[b][1] += int(pelan)
		if pelan:
			lambat.append(i)
			segmen[s][p][1] += 1
			putaran[p][1] += 1
			var kata := sebab(data, i, tuju)
			sebab_jumlah[kata] = int(sebab_jumlah.get(kata, 0)) + 1
	h["lambat"] = lambat
	h["parah"] = parah
	h["tak_rata"] = tak_rata
	h["deret"] = deret_maks
	h["lompat"] = lompat_layar
	h["sebab"] = sebab_jumlah
	h["segmen"] = segmen
	h["putaran"] = putaran
	h["kejadian"] = kejadian
	h["peristiwa"] = _peristiwa(data, lambat, tuju)
	h["berulang"] = _berulang(segmen)
	h["lama"] = data[K.WAKTU][n - 1] - data[K.WAKTU][0] if n > 1 else 0.0
	return h

static func _peristiwa(data: Array, lambat: PackedInt32Array, tuju: float) -> Array:
	var hasil: Array = []
	for i in lambat:
		if not hasil.is_empty() and data[K.WAKTU][i] - data[K.WAKTU][hasil[-1]["akhir"]] < JARAK_KELOMPOK:
			hasil[-1]["akhir"] = i
			hasil[-1]["banyak"] += 1
			if data[K.MS][i] > data[K.MS][hasil[-1]["puncak"]]:
				hasil[-1]["puncak"] = i
			continue
		hasil.append({"awal": i, "akhir": i, "puncak": i, "banyak": 1})
	hasil.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return data[K.MS][a["puncak"]] > data[K.MS][b["puncak"]])
	for e: Dictionary in hasil:
		e["sebab"] = sebab(data, e["puncak"], tuju)
	return hasil

static func _jendela(data: Array, dari: int, arah: int, detik: float, kolom: int) -> float:
	var jumlah := 0.0
	var n := 0
	var i := dari + arah
	while i >= 0 and i < data[K.MS].size() and absf(data[K.WAKTU][i] - data[K.WAKTU][dari]) <= detik:
		jumlah += data[kolom][i]
		n += 1
		i += arah
	return jumlah / maxf(n, 1.0)

static func _berulang(segmen: Dictionary) -> Vector2:
	var semua := 0
	var sama := 0
	for s: int in segmen:
		if s >= SEGMEN:
			for p: int in segmen[s]:
				semua += segmen[s][p][1]
			continue
		var kena := 0
		var jumlah := 0
		for p: int in segmen[s]:
			kena += int(segmen[s][p][1] > 0)
			jumlah += segmen[s][p][1]
		semua += jumlah
		if kena >= 2:
			sama += jumlah
	return Vector2(sama, semua)

static func _persen(sebagian: float, semua: float) -> float:
	return 100.0 * sebagian / semua if semua > 0.0 else 0.0

static func vonis(h: Dictionary) -> String:
	var lambat: int = h["lambat"].size()
	if h["n"] < SAMPEL_MIN:
		return "Data terlalu sedikit."
	if _persen(lambat, h["n"]) < 0.5:
		return "Rata: hampir semua gambar tepat waktu."
	var utama := ""
	var besar := 0
	for s: String in h["sebab"]:
		if h["sebab"][s] > besar:
			besar = h["sebab"][s]
			utama = s
	var teks := {"CPU": "kerja CPU terlalu lama", "GPU": "GPU terlambat selesai menggambar", "penyajian": "CPU dan GPU sempat, tetapi gambar telat disajikan sistem", "bukan CPU": "bukan CPU; GPU tidak terukur di perangkat ini"}
	var ulang: Vector2 = h["berulang"]
	return "Dugaan utama: %s (%d%% kejadian). %d%% kejadian di segmen yang sama pada dua putaran atau lebih." % [teks.get(utama, utama), roundi(_persen(besar, lambat)), roundi(_persen(ulang.x, ulang.y))]

static func teks(data: Array, h: Dictionary, info: Dictionary) -> String:
	var b := PackedStringArray()
	b.append("LAPORAN PERFORMA %s" % info.get("versi", ""))
	b.append("%s, %s, layar %s Hz, irama %s, gambar 3D %s" % [info.get("alat", "?"), info.get("gpu", "?"), info.get("layar", "?"), info.get("irama", "?"), info.get("ukuran", "?")])
	b.append("Lama %.0f dtk, %d gambar, tuju %d/dtk, mutu %s, suhu %s, telat jadwal %s" % [h["lama"], h["n"], roundi(h["laju_tuju"]), info.get("mutu", "?"), info.get("suhu", "?"), info.get("telat", "?")])
	b.append("Rata %.2f ms (%.1f/dtk)  tengah %.2f  P95 %.2f  P99 %.2f  maks %.1f" % [h["rata"], 1000.0 / maxf(h["rata"], 0.01), h["tengah"], h["p95"], h["p99"], h["maks"]])
	b.append("Lambat %d (%.2f%%)  di atas 33 ms %d  beruntun %d  tak rata %d  telat di layar %d" % [h["lambat"].size(), _persen(h["lambat"].size(), h["n"]), h["parah"], h["deret"], h["tak_rata"], h["lompat"]])
	b.append(vonis(h))
	var bagian := PackedStringArray()
	for s: String in h["sebab"]:
		bagian.append("%s %d" % [s, h["sebab"][s]])
	if not bagian.is_empty():
		b.append("Sebab: " + ", ".join(bagian))
	bagian.clear()
	var nomor: Array = h["putaran"].keys()
	nomor.sort()
	for p: int in nomor:
		var isi: Array = h["putaran"][p]
		bagian.append("%s %d lambat, rata %.2f, maks %.0f ms" % [nama_putaran(p, int(info.get("putaran", 3))), isi[1], isi[2] / maxf(isi[0], 1.0), isi[3]])
	b.append("Putaran: " + "; ".join(bagian))
	bagian.clear()
	var urut: Array = []
	for s: int in h["segmen"]:
		if s >= SEGMEN:
			continue
		var jumlah := 0
		var per := PackedStringArray()
		for p: int in nomor:
			var kena: int = h["segmen"][s][p][1] if h["segmen"][s].has(p) else 0
			jumlah += kena
			per.append(str(kena))
		if jumlah > 0:
			urut.append([jumlah, "s%02d (%s)" % [s, "/".join(per)]])
	urut.sort_custom(func(x: Array, y: Array) -> bool: return x[0] > y[0])
	for u: Array in urut.slice(0, 8):
		bagian.append(u[1])
	if not bagian.is_empty():
		b.append("Segmen terbanyak (per putaran): " + "  ".join(bagian))
	bagian.clear()
	for i in KEJADIAN.size():
		var isi: Array = h["kejadian"][i]
		if isi[0] >= 5:
			bagian.append("%s %.1f%% (biasa %.1f%%)" % [KEJADIAN[i], _persen(isi[1], isi[0]), _persen(h["lambat"].size() - isi[1], h["n"] - isi[0])])
	if not bagian.is_empty():
		b.append("Lambat saat: " + "; ".join(bagian))
	var peristiwa: Array = h["peristiwa"]
	if not peristiwa.is_empty():
		b.append("Peristiwa terberat (%d dari %d), rata 5 dtk sebelum > 3 dtk sesudah:" % [mini(peristiwa.size(), PERISTIWA_MAKS), peristiwa.size()])
	for e: Dictionary in peristiwa.slice(0, PERISTIWA_MAKS):
		var i: int = e["puncak"]
		b.append("%.1f dtk %s s%02d %.1f ms x%d %s cpu %.1f gpu %.1f gambar %d | %.1f > %.1f ms" % [data[K.WAKTU][i], nama_putaran(int(data[K.PUTARAN][i]), int(info.get("putaran", 3))), int(data[K.SEGMEN][i]), data[K.MS][i], e["banyak"], e["sebab"], data[K.CPU][i], data[K.GPU][i], int(data[K.GAMBAR][i]), _jendela(data, e["awal"], -1, SEBELUM, K.MS), _jendela(data, e["akhir"], 1, SESUDAH, K.MS)])
	return "\n".join(b)

static func csv(data: Array, berkas: String) -> bool:
	var f := FileAccess.open(berkas, FileAccess.WRITE)
	if f == null:
		return false
	f.store_line(",".join(NAMA_KOLOM))
	var baris := PackedStringArray()
	for i in data[K.MS].size():
		var isi := PackedStringArray()
		for k in NAMA_KOLOM.size():
			var v: float = data[k][i]
			if k == K.SEGMEN:
				isi.append("s%02d" % int(v))
			elif k in [K.GAMBAR, K.SEGITIGA, K.PUTARAN, K.KEJADIAN, K.DETAK, K.SUHU, K.MUTU, K.LANGKAH]:
				isi.append(str(int(v)))
			elif k == K.GPU and v < 0.0:
				isi.append("")
			else:
				isi.append("%.2f" % v)
		baris.append(",".join(isi))
		if baris.size() >= 512:
			f.store_line("\n".join(baris))
			baris.clear()
	if not baris.is_empty():
		f.store_line("\n".join(baris))
	return true
