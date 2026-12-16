UPDATE applications SET
  features_text = replace(replace(features_text, 'Paket Free: berdiri sendiri', 'Versi Free: berdiri sendiri'), 'Paket PRO: cadangan cloud dan ruang kerja terintegrasi di Akun Rutusdev Edu', 'Versi PRO: Lisensi PRO per Aplikasi Rp20.000/bulan atau Paket PRO Terintegrasi, dengan cadangan cloud dan ruang kerja di Akun Rutusdev Edu'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug IN ('lesson-planner', 'quiz-studio', 'assessment-studio', 'worksheet-studio', 'learning-media-studio')
  AND instr(coalesce(features_text, ''), 'Paket PRO: cadangan cloud dan ruang kerja terintegrasi') > 0;

UPDATE applications SET
  features_text = replace(replace(features_text, 'Paket Free: maksimal 2 kelas', 'Versi Free: maksimal 2 kelas'), 'Paket PRO: kelas tanpa batas di ruang kerja Akun Rutusdev Edu', 'Versi PRO: kelas tanpa batas lewat Lisensi PRO Hadir atau Paket PRO Terintegrasi di Akun Rutusdev Edu'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'hadir' AND instr(coalesce(features_text, ''), 'Paket PRO: kelas tanpa batas di ruang kerja') > 0;
