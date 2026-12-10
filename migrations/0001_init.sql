-- Rutusdev Edu — skema awal D1. Jalankan: npm run d1:migrate:local | npm run d1:migrate
-- Konvensi: id TEXT (UUID/slug tetap), waktu ISO-8601 UTC, status konten: draft → review → scheduled → published → archived.
PRAGMA foreign_keys = ON;

CREATE TABLE admin_users (
  email TEXT PRIMARY KEY, role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('admin','editor')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Pilar/kategori aplikasi (Teacher Tools, Digital Learning, AI for Educators, Teacher Development); slug = path landing.
CREATE TABLE application_categories (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, description TEXT, intro_md TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Taksonomi editorial. "pillar" menghubungkan kategori ke landing pilar (application_categories.slug).
CREATE TABLE categories (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, description TEXT, intro_md TEXT,
  pillar TEXT REFERENCES application_categories(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  parent_id TEXT REFERENCES categories(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_categories_pillar ON categories(pillar);

CREATE TABLE tags (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Metadata objek R2 (biner TIDAK disimpan di D1). Kunci: media/{scope}/{owner}/{uuid}.{ext}
CREATE TABLE media (
  id TEXT PRIMARY KEY, object_key TEXT NOT NULL UNIQUE, mime_type TEXT NOT NULL, size_bytes INTEGER NOT NULL,
  alt_text TEXT, width INTEGER, height INTEGER,
  access_level TEXT NOT NULL DEFAULT 'public' CHECK (access_level IN ('public','private')),
  attribution TEXT, license TEXT, created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE applications (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
  tagline TEXT, summary TEXT, description_md TEXT, audience TEXT,
  features_text TEXT,            -- satu fitur/manfaat per baris
  limitations_md TEXT,           -- batasan yang jujur
  faq_text TEXT,                 -- satu per baris: Pertanyaan? | Jawaban
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','scheduled','published','archived')),
  availability TEXT NOT NULL DEFAULT 'soon' CHECK (availability IN ('available','soon')),
  icon_key TEXT, cover_key TEXT, cover_alt TEXT,
  category_id TEXT REFERENCES application_categories(id) ON DELETE SET NULL,
  launch_url TEXT, version TEXT, sort_order INTEGER NOT NULL DEFAULT 0, featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0,1)),
  seo_title TEXT, seo_description TEXT,
  published_at TEXT, created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_apps_status ON applications(status, published_at);
CREATE INDEX idx_apps_category ON applications(category_id);

CREATE TABLE articles (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, excerpt TEXT, body_md TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','scheduled','published','archived')),
  author_name TEXT, category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  related_application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  cover_key TEXT, cover_alt TEXT, seo_title TEXT, seo_description TEXT,
  published_at TEXT, created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_articles_status ON articles(status, published_at);
CREATE INDEX idx_articles_category ON articles(category_id);
CREATE INDEX idx_articles_app ON articles(related_application_id);

CREATE TABLE article_tags (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, tag_id)
);
CREATE INDEX idx_article_tags_tag ON article_tags(tag_id);

CREATE TABLE guides (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, summary TEXT, body_md TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','scheduled','published','archived')),
  difficulty TEXT NOT NULL DEFAULT 'pemula' CHECK (difficulty IN ('pemula','menengah','lanjut')),
  duration_min INTEGER CHECK (duration_min IS NULL OR duration_min BETWEEN 1 AND 600),
  related_application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  cover_key TEXT, cover_alt TEXT, seo_title TEXT, seo_description TEXT,
  published_at TEXT, created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_guides_status ON guides(status, published_at);
CREATE INDEX idx_guides_app ON guides(related_application_id);

CREATE TABLE learning_resources (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, summary TEXT,
  resource_type TEXT NOT NULL DEFAULT 'template' CHECK (resource_type IN ('template','materi','lembar-kerja','unduhan')),
  file_key TEXT, application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','scheduled','published','archived')),
  metadata_json TEXT, published_at TEXT, created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_resources_status ON learning_resources(status, published_at);

-- Preset Prompt Studio (internal; tidak pernah ditampilkan publik).
CREATE TABLE prompts (
  id TEXT PRIMARY KEY, name TEXT NOT NULL,
  prompt_type TEXT NOT NULL DEFAULT 'artikel' CHECK (prompt_type IN ('artikel','panduan','aplikasi','sumber-belajar')),
  content_md TEXT NOT NULL, variables_json TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','scheduled','published','archived')),
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE site_settings (
  key TEXT PRIMARY KEY, value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE activity_logs (
  id TEXT PRIMARY KEY, actor_email TEXT NOT NULL, action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT,
  metadata_json TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_activity_created ON activity_logs(created_at);

-- 301 untuk slug yang berubah (diisi otomatis oleh API admin).
CREATE TABLE redirects (
  from_path TEXT PRIMARY KEY, to_path TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Analitik produk agregat tanpa PII: hanya hitungan per hari/nama peristiwa/rujukan (slug). Tidak ada isi dokumen guru.
CREATE TABLE event_counts (
  day TEXT NOT NULL, name TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, name, ref)
);
