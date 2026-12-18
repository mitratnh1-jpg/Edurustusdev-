UPDATE applications SET
  description_md = replace(description_md, char(10) || '- Membuat tautan pantau pribadi untuk wali murid yang bisa diberi masa berlaku dan dicabut.', char(10) || '- Menyusun jadwal mengajar mingguan, diisi manual atau ditempel dari teks jadwal.'),
  features_text = replace(features_text, 'Tautan pantau wali murid dengan masa berlaku', 'Jadwal mengajar mingguan dengan pembaca teks jadwal'),
  limitations_md = replace(limitations_md, ' Tautan wali murid hanya bisa disalin saat dibuat.', ''),
  faq_text = replace(replace(faq_text, ' Wali murid hanya melihat data anaknya lewat tautan pribadi yang dibuat guru.', ' Tidak ada tautan publik untuk wali murid.'), char(10) || 'Apakah tautan wali murid bisa dicabut? | Ya. Tautan punya masa berlaku dan bisa dicabut kapan saja.', ''),
  seo_description = replace(seo_description, 'tabungan kelas, dan tautan pantau wali murid.', 'tabungan kelas, dan jadwal mengajar.'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'hadir';
