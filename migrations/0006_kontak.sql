-- Formulir kontak publik + kanal kontak di pengaturan situs.
-- Pesan disimpan di D1 (tanpa IP, tanpa user-agent). Dibaca lewat CMS → Pesan masuk (khusus admin). Retensi 365 hari (cron).
CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT,
  service TEXT NOT NULL DEFAULT 'konsultasi' CHECK (service IN ('konsultasi','kemitraan','pelatihan','masukan','lainnya')),
  message TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'baru' CHECK (state IN ('baru','dibaca','selesai')),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at);

-- Kanal kontak (nilai awal; bisa diubah di CMS → Website). Tidak menimpa nilai yang sudah diisi admin.
INSERT OR IGNORE INTO site_settings (key, value_json) VALUES
  ('contact_whatsapp','"+62 831 8027 0019"'),
  ('contact_telegram','"@rutusdev"'),
  ('contact_instagram','"@rutusdev"');
INSERT OR IGNORE INTO site_settings (key, value_json) VALUES ('contact_email','"halo@rutusdev.com"');
UPDATE site_settings SET value_json = '"halo@rutusdev.com"' WHERE key = 'contact_email' AND value_json = '""';
