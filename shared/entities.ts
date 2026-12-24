// Definisi entitas CMS. Satu sumber untuk: validasi API admin (worker/admin.ts) dan formulir panel admin (dikirim lewat GET /api/admin/meta).
export type FieldT = 'text' | 'textarea' | 'md' | 'bool' | 'int' | 'enum' | 'ref' | 'date' | 'json' | 'slug' | 'media';
export type Field = { k: string; label: string; t: FieldT; max?: number; req?: boolean; opts?: string[]; ref?: string; help?: string; ro?: boolean /* hanya-baca di CMS; server mengabaikannya saat simpan */ };
export type Entity = {
  key: string; table: string; label: string; plural: string; group: 'konten' | 'aplikasi' | 'belajar' | 'prompt' | 'sistem' | 'iklan';
  fields: Field[]; cols: string[]; nameCol: 'title' | 'name' | 'email'; pk?: 'id' | 'email';
  content?: boolean;               // punya status editorial + published_at + created_by/updated_at + redirect slug
  publicPath?: string;             // pola path publik; {slug} diganti slug (dipakai redirect & purge)
  adminOnly?: boolean; tags?: boolean;
  inbox?: boolean;                 // data masuk dari publik: tidak bisa ditambah lewat CMS, hanya field non-ro yang bisa diubah
};
export const STATUSES = ['draft', 'review', 'scheduled', 'published', 'archived'] as const;
export const EDITOR_STATUSES = ['draft', 'review'];       // editor tidak boleh menjadwalkan/menerbitkan/mengarsipkan
const seo: Field[] = [
  { k: 'seo_title', label: 'Judul SEO', t: 'text', max: 120, help: 'Sekitar 50–60 karakter. Kosong = memakai judul.' },
  { k: 'seo_description', label: 'Deskripsi SEO', t: 'textarea', max: 300, help: 'Ringkasan spesifik 120–160 karakter. Bukan daftar kata kunci.' },
];
const cover: Field[] = [
  { k: 'cover_key', label: 'Gambar sampul', t: 'media', help: 'Pilih dari Pustaka Media.' },
  { k: 'cover_alt', label: 'Teks alternatif sampul', t: 'text', max: 300, help: 'Wajib bila ada sampul: deskripsikan isi gambar.' },
];
const st: Field = { k: 'status', label: 'Status', t: 'enum', opts: [...STATUSES], req: true };
const pub: Field = { k: 'published_at', label: 'Tanggal terbit', t: 'date', help: 'Untuk status "scheduled": waktu tayang otomatis.' };


// Penempatan iklan (jalur iklan). Kunci dipakai di tabel ad_units dan di worker/ads.ts. Urutan = default form (kunci pertama = default kolom SQL).
export const ADS_PLACEMENTS: Record<string, { label: string; help: string }> = {
  'konten-awal': { label: 'Dalam konten — setelah pembuka', help: 'Artikel & panduan: disisipkan setelah beberapa paragraf pertama (bukan di atas judul).' },
  'konten-tengah': { label: 'Dalam konten — tengah', help: 'Artikel & panduan panjang saja (±12 blok isi atau lebih): disisipkan sebelum sub-judul di sekitar tengah.' },
  'konten-akhir': { label: 'Setelah konten', help: 'Artikel, panduan, dan halaman aplikasi: tepat setelah isi utama.' },
  'samping': { label: 'Kolom samping (halaman aplikasi)', help: 'Hanya halaman detail aplikasi (kolom samping); di layar sempit jatuh ke bawah.' },
  'daftar': { label: 'Daftar artikel / panduan', help: 'Di antara kartu pada /articles/ dan /guides/ — hanya tampil bila daftar cukup panjang (≥ 9 item).' },
};
export const ADS_PLACEMENT_KEYS = Object.keys(ADS_PLACEMENTS);

export const ENTITIES: Entity[] = [
  { key: 'articles', table: 'articles', label: 'Artikel', plural: 'Artikel', group: 'konten', content: true, tags: true, nameCol: 'title', publicPath: '/articles/{slug}/',
    cols: ['title', 'status', 'published_at', 'updated_at'],
    fields: [
      { k: 'title', label: 'Judul', t: 'text', max: 200, req: true }, { k: 'slug', label: 'Slug', t: 'slug', req: true, help: 'Huruf kecil, angka, tanda minus. Stabil setelah terbit; perubahan otomatis membuat redirect 301.' },
      { k: 'excerpt', label: 'Kutipan singkat', t: 'textarea', max: 300 },
      { k: 'body_md', label: 'Isi (Markdown)', t: 'md', max: 100000 },
      st, pub, { k: 'author_name', label: 'Penulis', t: 'text', max: 160 },
      { k: 'category_id', label: 'Kategori', t: 'ref', ref: 'categories' },
      { k: 'related_application_id', label: 'Aplikasi terkait', t: 'ref', ref: 'applications', help: 'Menampilkan kartu aplikasi di artikel dan tautan balik.' },
      ...cover, ...seo] },
  { key: 'guides', table: 'guides', label: 'Panduan', plural: 'Panduan', group: 'belajar', content: true, nameCol: 'title', publicPath: '/guides/{slug}/',
    cols: ['title', 'status', 'difficulty', 'updated_at'],
    fields: [
      { k: 'title', label: 'Judul', t: 'text', max: 200, req: true }, { k: 'slug', label: 'Slug', t: 'slug', req: true },
      { k: 'summary', label: 'Ringkasan', t: 'textarea', max: 400 },
      { k: 'body_md', label: 'Isi (Markdown)', t: 'md', max: 100000 },
      st, pub,
      { k: 'difficulty', label: 'Tingkat', t: 'enum', opts: ['pemula', 'menengah', 'lanjut'], req: true },
      { k: 'duration_min', label: 'Durasi (menit)', t: 'int' },
      { k: 'related_application_id', label: 'Aplikasi terkait', t: 'ref', ref: 'applications' },
      { k: 'category_id', label: 'Kategori', t: 'ref', ref: 'categories' },
      ...cover, ...seo] },
  { key: 'applications', table: 'applications', label: 'Aplikasi', plural: 'Aplikasi', group: 'aplikasi', content: true, nameCol: 'title', publicPath: '/apps/{slug}/',
    cols: ['title', 'status', 'availability', 'sort_order'],
    fields: [
      { k: 'title', label: 'Nama aplikasi', t: 'text', max: 120, req: true }, { k: 'slug', label: 'Slug', t: 'slug', req: true },
      { k: 'tagline', label: 'Tagline (hasil yang didapat guru)', t: 'text', max: 160 },
      { k: 'summary', label: 'Ringkasan', t: 'textarea', max: 400 },
      { k: 'description_md', label: 'Deskripsi & cara kerja (Markdown)', t: 'md', max: 60000 },
      { k: 'audience', label: 'Siapa yang terbantu', t: 'text', max: 300 },
      { k: 'features_text', label: 'Fitur/manfaat (satu per baris)', t: 'textarea', max: 3000 },
      { k: 'limitations_md', label: 'Batasan', t: 'textarea', max: 3000, help: 'Jujur tentang apa yang tidak dilakukan alat ini.' },
      { k: 'faq_text', label: 'FAQ (satu per baris: Pertanyaan? | Jawaban)', t: 'textarea', max: 6000 },
      st, pub,
      { k: 'availability', label: 'Ketersediaan', t: 'enum', opts: ['available', 'soon'], req: true },
      { k: 'category_id', label: 'Pilar', t: 'ref', ref: 'application_categories' },
      { k: 'launch_url', label: 'URL peluncuran', t: 'text', max: 300, help: 'Path situs (/tools/…/) atau https://…' },
      { k: 'version', label: 'Versi', t: 'text', max: 20 },
      { k: 'sort_order', label: 'Urutan', t: 'int' }, { k: 'featured', label: 'Unggulan di beranda', t: 'bool' },
      { k: 'icon_key', label: 'Ikon (kunci media)', t: 'media' }, ...cover, ...seo] },
  { key: 'learning_resources', table: 'learning_resources', label: 'Sumber belajar', plural: 'Sumber belajar', group: 'belajar', content: true, nameCol: 'title',
    cols: ['title', 'resource_type', 'status', 'updated_at'],
    fields: [
      { k: 'title', label: 'Judul', t: 'text', max: 200, req: true }, { k: 'slug', label: 'Slug', t: 'slug', req: true },
      { k: 'summary', label: 'Ringkasan', t: 'textarea', max: 400 },
      { k: 'resource_type', label: 'Jenis', t: 'enum', opts: ['template', 'materi', 'lembar-kerja', 'unduhan'], req: true },
      { k: 'file_key', label: 'Berkas (kunci media)', t: 'media', help: 'Unggah dokumen di Pustaka Media dengan akses publik agar bisa diunduh.' },
      { k: 'application_id', label: 'Aplikasi terkait', t: 'ref', ref: 'applications' },
      st, pub, { k: 'metadata_json', label: 'Metadata (JSON)', t: 'json', max: 4000 }] },
  { key: 'categories', table: 'categories', label: 'Kategori', plural: 'Kategori', group: 'konten', nameCol: 'name', publicPath: '/category/{slug}/',
    cols: ['name', 'slug', 'pillar'],
    fields: [
      { k: 'name', label: 'Nama', t: 'text', max: 120, req: true }, { k: 'slug', label: 'Slug', t: 'slug', req: true },
      { k: 'description', label: 'Deskripsi singkat', t: 'textarea', max: 300 },
      { k: 'intro_md', label: 'Pengantar unik halaman kategori (Markdown)', t: 'md', max: 6000, help: 'Halaman kategori perlu pengantar yang berguna; hindari arsip tipis.' },
      { k: 'pillar', label: 'Pilar (slug)', t: 'text', max: 60, help: 'teacher-tools, digital-learning, ai-for-educators, atau development.' },
      { k: 'parent_id', label: 'Induk', t: 'ref', ref: 'categories' }] },
  { key: 'tags', table: 'tags', label: 'Tag', plural: 'Tag', group: 'konten', nameCol: 'name', cols: ['name', 'slug'],
    fields: [{ k: 'name', label: 'Nama', t: 'text', max: 80, req: true }, { k: 'slug', label: 'Slug', t: 'slug', req: true }] },
  { key: 'application_categories', table: 'application_categories', label: 'Pilar aplikasi', plural: 'Pilar aplikasi', group: 'aplikasi', nameCol: 'name', cols: ['name', 'slug', 'sort_order'],
    fields: [
      { k: 'name', label: 'Nama', t: 'text', max: 80, req: true }, { k: 'slug', label: 'Slug', t: 'slug', req: true, help: 'Path landing pilar. Ubah hanya bila route di wrangler/worker ikut diubah.' },
      { k: 'description', label: 'Deskripsi', t: 'textarea', max: 300 },
      { k: 'intro_md', label: 'Pengantar (Markdown)', t: 'md', max: 6000 }, { k: 'sort_order', label: 'Urutan', t: 'int' }] },
  { key: 'prompts', table: 'prompts', label: 'Preset prompt', plural: 'Preset prompt', group: 'prompt', nameCol: 'name', content: false, cols: ['name', 'prompt_type', 'status'],
    fields: [
      { k: 'name', label: 'Nama preset', t: 'text', max: 120, req: true },
      { k: 'prompt_type', label: 'Jenis konten', t: 'enum', opts: ['artikel', 'panduan', 'aplikasi', 'sumber-belajar'], req: true },
      { k: 'content_md', label: 'Instruksi dasar', t: 'textarea', max: 20000, req: true },
      { k: 'variables_json', label: 'Variabel (JSON array)', t: 'json', max: 2000 }, st] },
  { key: 'admin_users', table: 'admin_users', label: 'Pengguna admin', plural: 'Pengguna admin', group: 'sistem', pk: 'email', adminOnly: true, nameCol: 'email', cols: ['email', 'role', 'active'],
    fields: [
      { k: 'email', label: 'Email (identitas Cloudflare Access)', t: 'text', max: 200, req: true },
      { k: 'role', label: 'Peran', t: 'enum', opts: ['editor', 'admin'], req: true }, { k: 'active', label: 'Aktif', t: 'bool' }] },
  { key: 'contact_messages', table: 'contact_messages', label: 'Pesan', plural: 'Pesan masuk', group: 'sistem', adminOnly: true, inbox: true, nameCol: 'name', cols: ['name', 'email', 'service', 'state', 'created_at'],
    fields: [
      { k: 'name', label: 'Nama', t: 'text', max: 80, ro: true }, { k: 'email', label: 'Email', t: 'text', max: 120, ro: true }, { k: 'whatsapp', label: 'WhatsApp', t: 'text', max: 24, ro: true },
      { k: 'service', label: 'Layanan', t: 'text', max: 24, ro: true }, { k: 'message', label: 'Pesan', t: 'textarea', max: 2000, ro: true },
      { k: 'state', label: 'Status penanganan', t: 'enum', opts: ['baru', 'dibaca', 'selesai'], req: true }, { k: 'note', label: 'Catatan internal', t: 'textarea', max: 500 }] },
  { key: 'ad_units', table: 'ad_units', label: 'Slot iklan', plural: 'Slot iklan', group: 'iklan', adminOnly: true, nameCol: 'name', cols: ['name', 'placement', 'provider', 'enabled'],
    fields: [
      { k: 'name', label: 'Nama internal', t: 'text', max: 80, req: true },
      { k: 'placement', label: 'Penempatan', t: 'enum', opts: ADS_PLACEMENT_KEYS, req: true, help: Object.entries(ADS_PLACEMENTS).map(([k, v]) => `${k}: ${v.help}`).join(' ') },
      { k: 'provider', label: 'Jalur / penyedia', t: 'enum', opts: ['adsense', 'sponsor', 'script'], req: true, help: 'adsense = Google AdSense. sponsor = iklan langsung/afiliasi (gambar + tautan, tanpa skrip pihak ketiga). script = jaringan iklan lain lewat tag skrip (hanya host yang diizinkan di Pengaturan).' },
      { k: 'enabled', label: 'Aktif', t: 'bool', help: 'Slot hanya tayang bila saklar utama iklan di Website juga "aktif".' },
      { k: 'ad_size', label: 'Ruang yang disediakan', t: 'enum', opts: ['persegi', 'mendatar', 'tinggi'], req: true, help: 'Mencegah layout bergeser saat iklan muncul. persegi ±280 px, mendatar ±100 px, tinggi ±600 px.' },
      { k: 'sort_order', label: 'Urutan', t: 'int', help: 'Bila satu penempatan punya beberapa slot aktif, yang berurutan paling kecil dipakai.' },
      { k: 'adsense_slot', label: 'AdSense: ID unit iklan (angka)', t: 'text', max: 20, help: 'Dari AdSense → Iklan → Menurut unit iklan. Hanya untuk jalur adsense.' },
      { k: 'ad_format', label: 'AdSense: format', t: 'enum', opts: ['auto', 'in-article', 'rectangle', 'horizontal'] },
      { k: 'sponsor_name', label: 'Sponsor: nama', t: 'text', max: 80 },
      { k: 'image_key', label: 'Sponsor: gambar', t: 'media', help: 'Unggah di Pustaka Media (publik).' },
      { k: 'image_alt', label: 'Sponsor: teks alternatif gambar', t: 'text', max: 200 },
      { k: 'link_url', label: 'Sponsor: tautan tujuan (https://)', t: 'text', max: 300 },
      { k: 'network_name', label: 'Skrip: nama jaringan iklan', t: 'text', max: 80, help: 'Ditampilkan di Kebijakan Privasi.' },
      { k: 'network_privacy_url', label: 'Skrip: URL kebijakan privasi jaringan', t: 'text', max: 300 },
      { k: 'script_src', label: 'Skrip: URL skrip (https://)', t: 'text', max: 300, help: 'Hostnya harus ada di "Host skrip iklan yang diizinkan" (Website).' },
      { k: 'global_name', label: 'Skrip: nama variabel global (opsional)', t: 'text', max: 40, help: 'Mis. atOptions. Disetel sebelum skrip dimuat.' },
      { k: 'global_json', label: 'Skrip: isi variabel global (JSON objek)', t: 'json', max: 1500 }] },
];
export const ENT: Record<string, Entity> = Object.fromEntries(ENTITIES.map(e => [e.key, e]));

// Pengaturan situs (site_settings): satu kunci = satu nilai string.
export const SETTINGS: Field[] = [
  { k: 'hero_eyebrow', label: 'Hero: eyebrow', t: 'text', max: 80 }, { k: 'hero_title', label: 'Hero: judul', t: 'text', max: 160 },
  { k: 'hero_accent', label: 'Hero: kata beraksen', t: 'text', max: 80 }, { k: 'hero_sub', label: 'Hero: subjudul', t: 'textarea', max: 300 },
  { k: 'cta_primary', label: 'Tombol utama', t: 'text', max: 40 }, { k: 'cta_secondary', label: 'Tombol sekunder', t: 'text', max: 40 },
  { k: 'footer_tagline', label: 'Tagline footer', t: 'text', max: 80 },
  { k: 'contact_email', label: 'Email kontak (kosong = disembunyikan)', t: 'text', max: 200 }, { k: 'contact_note', label: 'Catatan kontak', t: 'textarea', max: 300 },
  { k: 'contact_whatsapp', label: 'WhatsApp (mis. +62 831 8027 0019)', t: 'text', max: 24 }, { k: 'contact_telegram', label: 'Telegram (mis. @rutusdev)', t: 'text', max: 40 }, { k: 'contact_instagram', label: 'Instagram (mis. @rutusdev)', t: 'text', max: 40 },
  // --- Iklan (lihat docs/ADSENSE.md). Saklar utama default "mati" sampai AdSense menyetujui situs. ---
  { k: 'adsense_client', label: 'ID penerbit AdSense (pub-… atau ca-pub-…)', t: 'text', max: 40, help: 'Mengisi ini memasang meta google-adsense-account di semua halaman dan baris Google di /ads.txt (untuk verifikasi situs) — iklan belum tayang.' },
  { k: 'ads_enabled', label: 'Iklan: saklar utama', t: 'enum', opts: ['mati', 'aktif'], help: 'Aktifkan hanya setelah situs disetujui AdSense dan slot dibuat di menu Slot iklan.' },
  { k: 'ads_consent', label: 'Iklan: mode persetujuan', t: 'enum', opts: ['sendiri', 'otomatis', 'google'], help: 'sendiri = spanduk persetujuan situs ini untuk semua pengunjung. otomatis = pengunjung EEA/Inggris/Swiss memakai pesan privasi Google (aktifkan di AdSense → Privasi & pesan), pengunjung lain memakai spanduk situs ini. google = AdSense dimuat langsung dan persetujuan ditangani Google; jalur lain tetap menunggu persetujuan.' },
  { k: 'ads_script_hosts', label: 'Host skrip iklan yang diizinkan (jalur "script")', t: 'text', max: 400, help: 'Pisahkan dengan koma, tanpa https://, mis. www.highperformanceformat.com, pl123.example.net. Kosong = jalur script tidak tayang.' },
  { k: 'ads_txt_extra', label: 'ads.txt: baris tambahan', t: 'textarea', max: 3000, help: 'Satu baris per penjual resmi: domain, ID akun, DIRECT atau RESELLER[, ID sertifikasi]. Baris Google dibuat otomatis dari ID penerbit.' },
  { k: 'social_youtube', label: 'URL YouTube', t: 'text', max: 200 }, { k: 'social_github', label: 'URL GitHub', t: 'text', max: 200 }, { k: 'social_x', label: 'URL X', t: 'text', max: 200 },
];
export const EVENT_NAMES = ['app_card_view', 'app_launch', 'tool_workflow_started', 'tool_workflow_completed', 'document_exported', 'guide_opened', 'article_to_app_click', 'search_submitted', 'search_no_results', 'feedback_submitted', 'ad_sponsor_click'] as const;
