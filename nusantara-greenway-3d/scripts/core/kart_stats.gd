class_name KartStats
extends RefCounted

var kecepatan_maks := 24.0
var kecepatan_mundur := 6.0
var akselerasi := 14.0
var rem := 30.0
var hambatan := 0.35
var belok_maks := 1.9
var grip := 9.0
var grip_drift := 2.4
var boost_kecepatan := 32.0
var massa := 1.0

static func dari_berkas(path: String) -> KartStats:
	var stats := KartStats.new()
	if not FileAccess.file_exists(path):
		return stats
	var data = JSON.parse_string(FileAccess.get_file_as_string(path))
	if typeof(data) != TYPE_DICTIONARY:
		return stats
	for kunci in data.keys():
		if kunci in stats:
			stats.set(kunci, float(data[kunci]))
	return stats
