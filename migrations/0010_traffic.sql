-- Kunjungan agregat: tanpa IP, cookie, atau pengenal pengunjung. Lokasi berasal dari Cloudflare (request.cf).
-- source = '' berarti pindah halaman di dalam situs; selain itu dihitung sebagai satu kunjungan.
CREATE TABLE IF NOT EXISTS visit_counts (
  day TEXT NOT NULL, country TEXT NOT NULL DEFAULT '', region TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '', path TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, country, region, city, source, path)
);
