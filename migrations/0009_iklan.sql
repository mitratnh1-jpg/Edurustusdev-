-- Slot iklan (jalur iklan) + pengaturan awal. Semua default MATI: tidak ada iklan tayang sampai admin mengisi ID penerbit,
-- membuat slot di CMS → Slot iklan, mengaktifkannya, lalu menyalakan saklar utama (CMS → Website → "Iklan: saklar utama").
CREATE TABLE IF NOT EXISTS ad_units (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  placement TEXT NOT NULL DEFAULT 'konten-awal' CHECK (placement IN ('konten-awal','konten-tengah','konten-akhir','samping','daftar')),
  provider TEXT NOT NULL DEFAULT 'adsense' CHECK (provider IN ('adsense','sponsor','script')),
  enabled INTEGER NOT NULL DEFAULT 0,
  ad_size TEXT NOT NULL DEFAULT 'persegi' CHECK (ad_size IN ('persegi','mendatar','tinggi')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  -- jalur adsense
  adsense_slot TEXT, ad_format TEXT DEFAULT 'auto',
  -- jalur sponsor (iklan langsung / afiliasi): gambar dari Pustaka Media + tautan, tanpa skrip pihak ketiga
  sponsor_name TEXT, image_key TEXT, image_alt TEXT, link_url TEXT,
  -- jalur script (jaringan iklan lain)
  network_name TEXT, network_privacy_url TEXT, script_src TEXT, global_name TEXT, global_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_ad_units_on ON ad_units(enabled, placement, sort_order);

INSERT OR IGNORE INTO site_settings (key, value_json) VALUES
  ('adsense_client','""'),
  ('ads_enabled','"mati"'),
  ('ads_consent','"sendiri"'),
  ('ads_script_hosts','""'),
  ('ads_txt_extra','""');
