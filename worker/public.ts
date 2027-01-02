// Halaman publik server-rendered: HTML sudah berisi konten, title, description, canonical, Open Graph, dan JSON-LD tanpa JavaScript.
import { appTutorial } from './app-tutorial';
import { type Env, type Row, esc, fmtDate, lines, originOf, nowIso, pageNum } from './util';
import { renderMd, plain, wordCount } from '../shared/md';
import { isAppHost } from './app-host';
import { layout, layoutApp, crumbsHtml, crumbsLd, channels, chIcon, chLink, orgLd, SITE, type Settings, type Page, type Crumb } from './layout';
import { SERVICES, DELETE_SERVICE, REPORT_SERVICE, contactEnabled } from './contact';
import { pustakaPage } from './library';
import { bentukSampul, daftarIsi, kartuBacaan, naikkanJudul, tombolBagikan } from './bacaan';
import { pamer } from './pamer';
import { film } from './film';
import { loadAds, wc, privacyAds, ADS_MIN_WORDS, ADS_MIN_WORDS_APP, type Ads } from './ads';

const PER_PAGE = 12;
const TERMS_WEB = `<h2>Layanan</h2><p>Layanan kami terbagi tiga:</p><ul><li><strong>Versi Free</strong>: alat mengajar di situs web, seperti Lesson Planner, Quiz Studio, dan Assessment Studio, serta artikel dan panduan. Gratis dan tanpa akun. Data tersimpan di peramban perangkat Anda; cadangkan dokumen penting karena data dapat hilang bila penyimpanan peramban dibersihkan.</li><li><strong>PRO Gratis</strong>: gratis dengan akun guru, termasuk Hadir, dengan batas pemakaian yang tertera di halaman Akun. Akun dengan email sch.id atau belajar.id yang terverifikasi langsung aktif; akun lain aktif setelah mengisi nama sekolah, dan dapat diperiksa admin lebih dulu. Satu alamat email hanya untuk satu akun.</li><li><strong>Paket PRO berbayar</strong>: batas pemakaian lebih besar dan penyimpanan cloud, sesuai paket yang dipilih. Aturannya ada di bagian berikut.</li></ul>
<h2 id="paket">Paket PRO berbayar</h2><p>Bagian ini berlaku untuk paket yang dibeli lewat situs web.</p><ul><li><strong>Harga.</strong> Harga, isi, dan batas setiap paket tertera di <a href="/akun/">halaman Akun</a>. Harga dapat berubah, tetapi tagihan yang sudah dibuat tetap memakai harga saat tagihan itu dibuat.</li><li><strong>Pembayaran.</strong> Transfer bank sebesar nominal persis di tagihan, termasuk kode uniknya. Tagihan yang belum dibayar berakhir setelah 72 jam. Paket aktif setelah admin mencocokkan transfer. Sambil menunggu, aplikasi di tagihan dapat terbuka sementara paling lama 7 hari dengan batas yang lebih kecil.</li><li><strong>Masa aktif.</strong> Paket berlaku selama periode yang dibeli: 3, 6, atau 12 bulan. Membeli paket yang sama sebelum berakhir menambah masa aktif dari tanggal berakhir sebelumnya.</li><li><strong>Tanpa tagihan otomatis.</strong> Paket tidak diperpanjang dan tidak ditagih sendiri. Bila tidak dibayar lagi, paket berakhir.</li><li><strong>Setelah berakhir.</strong> Selama 30 hari, data cloud masih bisa dibuka dan diunduh, tetapi tidak bisa menyimpan yang baru. Cadangan, berkas, dan ruang pengumpulan di cloud dihapus mulai hari ke-120 setelah masa aktif terakhir. Halaman Akun memberi peringatan sebelumnya. Unduh data Anda sebelum tanggal itu.</li><li><strong>Paket sekolah.</strong> Pembeli mengatur kursi guru. Data tiap guru tetap terpisah dan tidak bisa dibuka oleh pembeli paket.</li></ul>
<h2 id="pengembalian">Pembatalan dan pengembalian dana</h2><ul><li>Tagihan yang belum dibayar dapat dibatalkan tanpa biaya.</li><li>Dana dikembalikan bila transfer ganda, nominalnya berlebih, atau pembayarannya ditolak padahal dana sudah kami terima.</li><li>Dana untuk sisa masa aktif dikembalikan bila layanan inti paket tidak bisa dipakai karena gangguan di pihak kami dan tidak kami pulihkan dalam 14 hari sejak Anda laporkan.</li><li>Di luar itu, paket yang sudah aktif tidak dapat diuangkan kembali, termasuk bila Anda menghapus akun sebelum masa aktif berakhir atau akun dihentikan karena melanggar syarat ini.</li><li>Ajukan lewat halaman <a href="/contact/">Kontak</a> dengan nomor tagihan dan bukti transfer, paling lambat 30 hari setelah transfer atau gangguan. Kami menjawab paling lambat 14 hari.</li></ul><p>Ketentuan ini tidak mengurangi hak Anda sebagai konsumen menurut hukum yang berlaku di Indonesia.</p>`;
const TERMS_APP = `<h2>Layanan</h2><p>Aplikasi Hadir Guru dipakai dengan akun guru. Akun dengan email sch.id atau belajar.id yang terverifikasi langsung aktif; akun lain aktif setelah mengisi nama sekolah, dan dapat diperiksa admin lebih dulu. Satu alamat email hanya untuk satu akun. Fitur dan batas pemakaian mengikuti hak akses akun, yang tertera di <a href="/akun/">halaman Akun</a>. Presensi, nilai, jurnal, dan jadwal tersimpan di akun Anda.</p>
<h2 id="paket">Pembelian di aplikasi</h2><p>Bila aplikasi menawarkan pembelian, pembayaran, perpanjangan, pembatalan, dan pengembalian dananya diproses Google Play dan mengikuti ketentuan Google Play. Ketentuan ini tidak mengurangi hak Anda sebagai konsumen menurut hukum yang berlaku di Indonesia.</p>`;
const RESERVED = new Set(['pustaka', 'apps', 'learn', 'guides', 'articles', 'category', 'about', 'contact', 'search', 'privacy', 'hapus-akun', 'lapor', 'donasi', 'terms', 'editorial', 'ads.txt', 'admin', 'api', 'media', 'tools', 's']);
const pubWhere = (t: string) => `${t}.status = 'published' AND ${t}.published_at IS NOT NULL AND ${t}.published_at <= ?`;
const coverJoin = (t: string) => `LEFT JOIN media mc ON mc.object_key = ${t}.cover_key AND mc.access_level = 'public'`;

async function settings(env: Env): Promise<Settings> { // tanpa memo per-isolate: hasil sudah di-cache di edge, dan memo bisa menyajikan pengaturan basi setelah admin menyimpan
  const r = await env.DB.prepare('SELECT key, value_json FROM site_settings').all<Row>(), S: Settings = {};
  for (const x of r.results || []) { try { S[x.key] = String(JSON.parse(x.value_json) ?? ''); } catch { /* abaikan */ } }
  return S;
}
const EVENT_ROWS_PER_DAY = 3000;

export async function bump(env: Env, name: string, ref = ''): Promise<void> {
  const day = nowIso().slice(0, 10);
  try {
    const up = await env.DB.prepare('UPDATE event_counts SET n = n + 1 WHERE day = ? AND name = ? AND ref = ?').bind(day, name, ref).run();
    if (up.meta.changes) return;
    await env.DB.prepare('INSERT INTO event_counts (day, name, ref, n) SELECT ?,?,?,1 WHERE (SELECT COUNT(*) FROM event_counts WHERE day = ?) < ? ON CONFLICT(day, name, ref) DO UPDATE SET n = n + 1').bind(day, name, ref, day, EVENT_ROWS_PER_DAY).run();
  } catch { return; }
}
const img = (key: string | null, alt: string | null, w?: number | null, h?: number | null, cls = '', eager = false) =>
  key ? `<img class="${cls}" src="/${esc(key)}" alt="${esc(alt || '')}"${w && h ? ` width="${w}" height="${h}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : '';
const empty = (t: string) => `<p class="empty">${esc(t)}</p>`;
const tags = ['sky', 'rose', 'lilac', 'mint', 'sand', 'orange'];
const tone = (i: number) => tags[i % tags.length];

// Ilustrasi isometrik (web/public/ill/*.svg). Urutan: ikon media dari CMS → ilustrasi per slug aplikasi → ilustrasi pilar → umum.
const ILL = new Set(['teacher-tools', 'digital-learning', 'ai-for-educators', 'development', 'lesson-planner', 'quiz-studio', 'assessment-studio', 'principle-easy', 'principle-privacy', 'principle-teacher', 'principle-access', 'generic-app']);
const illSrc = (...keys: (string | null | undefined)[]) => `/ill/${keys.map(k => String(k || '').replace(/^pil-/, '')).find(k => ILL.has(k)) || 'generic-app'}.svg`;
// Hanya ilustrasi yang benar-benar ada (tanpa cadangan generik): tanpa ikon, gambar ikon tidak ditampilkan.
const illOnly = (...keys: (string | null | undefined)[]) => { const k = keys.map(x => String(x || '').replace(/^pil-/, '')).find(x => ILL.has(x) && x !== 'generic-app'); return k ? `/ill/${k}.svg` : undefined; };
// Latar hero: logo miring 5% selalu ada; ilustrasi ikon 15% hanya bila ada.
const heroDeco = (src?: string) => `<div class="hero-deco" aria-hidden="true">${src ? `<img class="hd-art" src="${esc(src)}" alt="" width="240" height="180" decoding="async">` : ''}<img class="hd-logo" src="/logo-mark.svg" alt="" width="156" height="156" decoding="async"></div>`;
const art = (src: string) => `<div class="tile-art"><img src="${src}" alt="" width="240" height="180" loading="lazy" decoding="async"></div>`;
const num = (i: number) => String(i + 1).padStart(2, '0');
const appCard = (a: Row, i = 0) => `<article class="tile c-${tone(i)}"><span class="tile-n">${num(i)}</span><h3><a href="/apps/${esc(a.slug)}/" data-ev="app_card_view" data-ref="${esc(a.slug)}">${esc(a.title)}</a></h3><p>${esc(a.tagline || a.summary || '')}</p>${a.icon_key ? `<div class="tile-art"><img src="/${esc(a.icon_key)}" alt="" width="240" height="180" loading="lazy" decoding="async"></div>` : art(illSrc(a.slug, a.category_id))}<div class="tile-row">${a.availability === 'soon' ? '<span class="chip">Segera hadir</span>' : '<span class="chip chip-ok">Tersedia</span>'}<span class="go" aria-hidden="true">→</span></div></article>`;
const textCard = (kind: string, base: string, a: Row) => `<article class="post"><a class="post-img" href="${base}/${esc(a.slug)}/" tabindex="-1" aria-hidden="true">${img(a.cover_key, a.cover_alt, a.cw, a.ch) || '<span class="ph"></span>'}</a><div><span class="chip">${kind}</span><h3><a href="${base}/${esc(a.slug)}/">${esc(a.title)}</a></h3><p>${esc(a.excerpt || a.summary || '')}</p><small class="muted">${fmtDate(a.published_at)}${a.category_name ? ' · ' + esc(a.category_name) : ''}</small></div></article>`;

const menitBaca = (kata: number) => `${Math.max(1, Math.round(kata / 200))} menit baca`;
const ILUS_BACAAN = ['digital-learning', 'lesson-planner', 'quiz-studio', 'teacher-tools', 'ai-for-educators'];
const kartuMajalah = (p: Row, i: number): string => {
  const utama = i === 0, sampul = p.cover_key ? img(p.cover_key, '', p.cw, p.ch, utama && bentukSampul(p) === 'tegak' ? 'mj-utuh' : '') : `<img class="mj-ilus" src="/ill/${ILUS_BACAAN[i % ILUS_BACAAN.length]}.svg" alt="" width="240" height="180" loading="lazy" decoding="async">`;
  return `<article class="mj-k${utama ? ' mj-utama' : ''}"><div class="post-img mj-img ${p.cover_key ? 'mj-poster' : `c-${tone(i)}`}">${sampul}</div><div class="mj-isi"><span class="mj-jenis">${p.kind === 'guides' ? 'Panduan' : 'Artikel'}</span><h3><a href="/${esc(p.kind)}/${esc(p.slug)}/">${esc(p.title)}</a></h3>${utama && p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}<small>${fmtDate(p.published_at)} · <span>${menitBaca(wordCount(p.body_md))}</span></small></div></article>`;
};
const majalah = (posts: Row[]): string => `<section class="sec sec-ink sec-black"><div class="wrap"><div class="mj-kepala"><h2 class="h2">Bacaan terbaru untuk guru</h2><nav class="mj-pil" aria-label="Kumpulan bacaan"><a class="mj-pil-u" href="/learn/">Pusat belajar</a><a href="/articles/">Artikel</a><a href="/guides/">Panduan</a></nav></div>
${posts.length ? `<div class="mj">${kartuMajalah(posts[0], 0)}${posts.length > 1 ? `<div class="mj-daftar">${posts.slice(1).map((p, i) => kartuMajalah(p, i + 1)).join('')}</div>` : ''}</div>` : '<p class="on-ink">Artikel dan panduan pertama sedang disiapkan.</p>'}</div></section>`;

async function latest(env: Env, now: string, limit: number): Promise<Row[]> {
  const sel = (t: string, kind: string, extra: string) => `SELECT '${kind}' AS kind, ${t}.title, ${t}.slug, ${t}.${extra} AS excerpt, ${t}.published_at, ${t}.cover_key, ${t}.cover_alt, mc.width AS cw, mc.height AS ch FROM ${t} ${coverJoin(t)} WHERE ${pubWhere(t)}`;
  const isi = (t: string) => `(SELECT body_md FROM ${t} WHERE slug = x.slug)`;
  const r = await env.DB.prepare(`SELECT x.*, CASE x.kind WHEN 'guides' THEN ${isi('guides')} ELSE ${isi('articles')} END AS body_md FROM (SELECT * FROM (${sel('articles', 'articles', 'excerpt')} UNION ALL ${sel('guides', 'guides', 'summary')}) ORDER BY published_at DESC LIMIT ?) x ORDER BY x.published_at DESC`).bind(now, now, limit).all<Row>();
  return r.results || [];
}
const pager = (base: string, page: number, total: number) => {
  const pages = Math.max(1, Math.ceil(total / PER_PAGE)); if (pages <= 1) return '';
  const href = (n: number) => (n === 1 ? base : `${base}?page=${n}`);
  return `<nav class="pager" aria-label="Halaman">${page > 1 ? `<a href="${href(page - 1)}" rel="prev">← Sebelumnya</a>` : '<span></span>'}<span>Halaman ${page} dari ${pages}</span>${page < pages ? `<a href="${href(page + 1)}" rel="next">Berikutnya →</a>` : '<span></span>'}</nav>`;
};
const SAMBUNG = '(?:dan|atau|yang|untuk|tanpa|di|ke|dari|dengan|serta|agar|pada|dalam)';
const judulPilar = (nama: string, des: string): string => {
  const ekor = ` | ${SITE}`, pas = (t: string) => t.length + ekor.length <= 70 ? t + ekor : t.length <= 70 ? t : '';
  const d = des.replace(/[.\s]+$/, '');
  if (!d) return nama + ekor;
  const utuh = pas(`${nama}: ${d}`) || pas(`${nama}: ${d.split(/[,;]/)[0].trim()}`);
  if (utuh) return utuh;
  let c = d.slice(0, 68 - nama.length);
  c = c.slice(0, Math.max(c.lastIndexOf(' '), 12));
  const tanpaEkor = c.replace(new RegExp(`\\s+${SAMBUNG}(\\s.*)?$`, 'i'), '');
  return `${nama}: ${(tanpaEkor.length > 12 ? tanpaEkor : c).replace(/[,;:\s]+$/, '')}`;
};
const hero = (title: string, sub: string, cs?: Crumb[], artSrc?: string) => `<section class="sec sec-ice hero-has-deco">${heroDeco(artSrc)}<div class="wrap">${cs ? crumbsHtml(cs) : ''}<h1 class="h1">${esc(title)}</h1><p class="lead">${esc(sub)}</p></div></section>`;

export async function renderPublic(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(req.url), origin = originOf(env, req), path = url.pathname, now = nowIso();
  if (!/\/$/.test(path)) return Response.redirect(origin + path + '/' + url.search, 301); // satu bentuk URL: berakhiran "/"
  const S = await settings(env), seg = path.split('/').filter(Boolean), [a, b] = seg, pageQ = pageNum(url.searchParams.get('page')), pageN = pageQ ?? 1;
  const out = (p: Page): Response => new Response(isAppHost(url) ? layoutApp(p) : layout(env, origin, S, p), { status: p.status || 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': p.status === 404 ? 'public, max-age=0, s-maxage=60' : p.noindex && path.startsWith('/search') ? 'no-store' : 'public, max-age=60, s-maxage=300', ...(p.adsJs ? { 'X-Rd-Ads': '1' } : {}), ...(p.video ? { 'X-Rd-Video': '1' } : {}) } });
  const org = orgLd(origin, S);
  const adsOf = (ok: boolean): Promise<Ads | null> => (ok ? loadAds(env, S) : Promise.resolve(null)); // iklan hanya dimuat/dirender untuk halaman ber-konten yang memenuhi ambang
  const adFlags = (A: Ads | null) => ({ adsJs: !!A?.js(), adsGated: !!A?.gated() });
  const notFound = async (): Promise<Response> => {
    const r = await env.DB.prepare('SELECT to_path FROM redirects WHERE from_path = ?').bind(path).first<Row>();
    if (r) return Response.redirect(origin + r.to_path, 301);
    return out({ title: `Halaman tidak ditemukan | ${SITE}`, desc: 'Halaman yang Anda cari tidak ada.', path, noindex: true, status: 404,
      body: `<section class="sec"><div class="wrap narrow"><h1 class="h1">Halaman tidak ditemukan</h1><p class="lead">Tautan mungkin salah atau kontennya sudah dipindahkan.</p><p><a class="btn btn-sky" href="/apps/">Jelajahi aplikasi</a> <a class="btn btn-line" href="/search/">Cari konten</a></p></div></section>` });
  };

  // ---------- Beranda ----------
  if (!a) {
    const [pillars, apps, posts] = await Promise.all([
      env.DB.prepare('SELECT * FROM application_categories ORDER BY sort_order, name').all<Row>(),
      env.DB.prepare(`SELECT * FROM applications WHERE ${pubWhere('applications')} ORDER BY featured DESC, sort_order, title LIMIT 24`).bind(now).all<Row>(),
      latest(env, now, 5)]);
    const ps = pillars.results || [];
    const jumlah = posts.length + 2, pameran = pamer(apps.results || []);
    const slides = posts.map((p, i) => { const base = '/' + p.kind, href = `${base}/${esc(p.slug)}/`; return `<article class="hslide hslide-post${p.cover_key ? '' : ' hs-nocover'}" aria-roledescription="slide" aria-label="${i + 3} dari ${jumlah}">${img(p.cover_key, p.cover_alt, p.cw, p.ch, 'hs-bg') || ''}<div class="hs-shade"></div><div class="wrap hs-copy"><span class="chip">${p.kind === 'guides' ? 'Panduan' : 'Artikel'}</span><h2 class="hs-t"><a href="${href}">${esc(p.title)}</a></h2><p class="hs-p">${esc(p.excerpt || '')}</p><small class="hs-m">${fmtDate(p.published_at)}</small></div></article>`; }).join('');
    const body = `<section class="hero" aria-roledescription="carousel" aria-label="Sorotan Rutusdev Edu"><div class="hero-track"><div class="hslide hslide-intro" aria-roledescription="slide" aria-label="1 dari ${jumlah}"><div class="wrap hero-in"><div class="intro">
<div class="welcome"><h1 class="h0">Aplikasi Digital untuk <span class="grad">Guru Indonesia</span></h1><small>Selamat datang, Guru! Pilih alat untuk <span class="grad">pekerjaan kelas hari ini.</span></small></div>
<div class="intro-art">${[['lesson-planner', 'Rencana Pembelajaran'], ['quiz-studio', 'Kuis Interaktif'], ['assessment-studio', 'Asesmen']].map(([f, t]) => `<span class="ilus"><img src="/ill/${f}.svg" alt="" width="240" height="180" decoding="async"><em>${t}</em></span>`).join('')}</div>
<p class="cta"><a class="btn btn-sky btn-lg" href="/apps/">${esc(S.cta_primary || 'Jelajahi aplikasi')} →</a> <a class="btn btn-line btn-lg" href="/about/">${esc(S.cta_secondary || 'Kenali Rutusdev Edu')}</a></p></div></div></div>${film(jumlah, pameran ? '#pm-judul' : '')}${slides}</div></section>
<div class="over">
<section class="sec paths"><div class="wrap center"><span class="kicker">Empat pilar</span><h2 class="h2 sec-title">Empat pilar untuk guru</h2>
<div class="ptabs" role="tablist" aria-label="Pilih pilar">${ps.map((p, i) => `<button type="button" role="tab" class="ptab" data-i="${i}" aria-selected="${i === 0}"><img src="${illSrc(p.slug)}" alt="" width="26" height="20" loading="lazy" decoding="async"><span>${esc(p.name)}</span></button>`).join('')}</div></div>
<div class="pflow" tabindex="0" role="region" aria-label="Kartu empat pilar"><div class="ptrack">${ps.map((p, i) => `<a class="pcard pc-${['sky', 'rose', 'lilac', 'orange'][i] ?? 'sky'}" data-i="${i}" href="/${esc(p.slug)}/"><span class="pn">${num(i)}</span><img class="part" src="${illSrc(p.slug)}" alt="" width="240" height="180" loading="lazy" decoding="async"><div class="pbody"><h3>${esc(p.name)}</h3><p>${esc(p.description || '')}</p><span class="pbtn" aria-hidden="true">Jelajahi <span>→</span></span></div></a>`).join('')}</div></div>
<div class="pdots" aria-label="Penanda kartu"></div></section>
${pameran || `<section class="sec sec-powder"><div class="wrap"><h2 class="h2">Lihat cara kerjanya</h2>${empty('Aplikasi akan segera tampil di sini.')}</div></section>`}
${majalah(posts)}
<section class="sec"><div class="wrap"><h2 class="h2">Prinsip kami</h2><div class="tiles tiles-4 stack">
<article class="tile c-sky"><span class="tile-n">01</span><h3>Mudah dipakai</h3><p>Setiap alat menyelesaikan satu pekerjaan yang jelas dan berulang.</p>${art('/ill/principle-easy.svg')}</article>
<article class="tile c-mint"><span class="tile-n">02</span><h3>Privasi sejak awal</h3><p>Versi Free menyimpan pekerjaan di peramban Anda. Versi PRO menambah penyimpanan cloud di akun guru. Murid tidak perlu akun, dan data tidak dijual. <a href="/privacy/">Kebijakan&nbsp;privasi</a></p>${art('/ill/principle-privacy.svg')}</article>
<article class="tile c-lilac"><span class="tile-n">03</span><h3>Guru tetap memutuskan</h3><p>Keluaran adalah draf. Anda yang meninjau, menyesuaikan, dan bertanggung jawab atas hasilnya.</p>${art('/ill/principle-teacher.svg')}</article>
<article class="tile c-sand"><span class="tile-n">04</span><h3>Dapat diakses</h3><p>Nyaman di ponsel dan laptop sekolah, ringan, dan ramah keyboard.</p>${art('/ill/principle-access.svg')}</article></div></div></section>
<section class="sec sec-ink sec-grad"><div class="wrap center"><h2 class="h2">Siap meringankan satu pekerjaan hari ini?</h2><p class="on-ink">Pilih satu aplikasi dan coba tanpa mendaftar.</p><p><a class="btn btn-sky btn-lg" href="/apps/">Jelajahi aplikasi →</a></p></div></section>
</div>`;
    return out({ title: 'Rutusdev Edu — Aplikasi dan Solusi Digital untuk Guru Indonesia', path: '/', active: 'home', body,
      desc: 'Temukan aplikasi praktis, panduan pembelajaran, dan sumber pengembangan digital untuk membantu guru merancang, mengajar, dan mengevaluasi pembelajaran.',
      ld: [org, { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE, url: origin, inLanguage: 'id', potentialAction: { '@type': 'SearchAction', target: origin + '/search/?q={search_term_string}', 'query-input': 'required name=search_term_string' } }] });
  }

  // ---------- Aplikasi ----------
  if (a === 'pustaka' && seg.length <= 2) {
    const pg = await pustakaPage(env, origin, b, pageN, { crumbs: crumbsHtml, crumbsLd });
    return pg ? out(pg) : notFound();
  }
  if (a === 'apps' && !b) {
    const r = await env.DB.prepare(`SELECT a.*, c.name AS cat FROM applications a LEFT JOIN application_categories c ON c.id = a.category_id WHERE ${pubWhere('a')} ORDER BY a.availability, a.sort_order, a.title`).bind(now).all<Row>();
    const rows = r.results || [], cs = [{ name: 'Beranda', path: '/' }, { name: 'Aplikasi', path: '/apps/' }];
    return out({ title: `Katalog Aplikasi untuk Guru | ${SITE}`, desc: 'Aplikasi praktis untuk guru: rencana pembelajaran, kuis interaktif, asesmen, dan lainnya. Dicoba tanpa akun.', path, active: 'apps',
      body: hero('Aplikasi untuk guru', 'Pilih alat berdasarkan pekerjaan yang ingin Anda ringankan.', cs, illOnly('teacher-tools')) + `<section class="sec"><div class="wrap tiles">${rows.length ? rows.map(appCard).join('') : empty('Belum ada aplikasi yang diterbitkan.')}</div></section>`,
      ld: [crumbsLd(origin, cs), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Katalog Aplikasi untuk Guru', url: origin + path, inLanguage: 'id', mainEntity: { '@type': 'ItemList', itemListElement: rows.map((r, i) => ({ '@type': 'ListItem', position: i + 1, url: `${origin}/apps/${r.slug}/`, name: r.title })) } }] });
  }
  if (a === 'apps' && b) {
    const app = await env.DB.prepare(`SELECT a.*, c.name AS cat_name, c.slug AS cat_slug, mc.width AS cw, mc.height AS ch FROM applications a LEFT JOIN application_categories c ON c.id = a.category_id ${coverJoin('a')} WHERE a.slug = ? AND ${pubWhere('a')}`).bind(b, now).first<Row>();
    if (!app) return notFound();
    const [guides, arts] = await Promise.all([
      env.DB.prepare(`SELECT title, slug, summary FROM guides WHERE related_application_id = ? AND ${pubWhere('guides')} ORDER BY published_at DESC LIMIT 6`).bind(app.id, now).all<Row>(),
      env.DB.prepare(`SELECT title, slug, excerpt FROM articles WHERE related_application_id = ? AND ${pubWhere('articles')} ORDER BY published_at DESC LIMIT 6`).bind(app.id, now).all<Row>()]);
    const md = renderMd(app.description_md), feats = lines(app.features_text), lim = lines(app.limitations_md), faq = lines(app.faq_text).map(l => l.split('|').map(x => x.trim())).filter(x => x[0] && x[1]);
    const A = await adsOf(wc(app.description_md, app.summary, app.audience, app.features_text, app.faq_text, app.limitations_md) >= ADS_MIN_WORDS_APP && app.availability === 'available');
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Aplikasi', path: '/apps/' }, { name: app.title, path }], tut = app.availability === 'available' ? appTutorial(app.slug) : '';
    const cta = app.availability === 'available' && app.launch_url ? `<a class="btn btn-sky btn-lg" href="${esc(app.launch_url)}" data-ev="app_launch" data-ref="${esc(app.slug)}">Buka ${esc(app.title)} →</a>` : '<span class="chip">Segera hadir</span>';
    const body = `<section class="sec sec-ice${app.cover_key ? '' : ' hero-has-deco'}">${app.cover_key ? '' : heroDeco(app.icon_key ? '/' + app.icon_key : illOnly(app.slug, app.category_id))}<div class="wrap">${crumbsHtml(cs)}<div class="split${app.cover_key ? '' : ' split-one'}"><div><span class="chip">${esc(app.cat_name || 'Aplikasi')}</span><h1 class="h1">${esc(app.title)}</h1><p class="lead">${esc(app.tagline || app.summary || '')}</p><div class="cta-row">${cta}${tut ? '<button type="button" class="btn btn-line btn-lg" id="tut-open">Lihat tutorial</button>' : ''}</div>${app.version ? `<small class="muted">Versi ${esc(app.version)}</small>` : ''}</div>${app.cover_key ? `<div>${img(app.cover_key, app.cover_alt, app.cw, app.ch, 'cover', true)}</div>` : ''}</div></div></section>
${tut}
<section class="sec"><div class="wrap prose-wrap"><article class="prose">${app.summary ? `<p class="lead">${esc(app.summary)}</p>` : ''}${app.audience ? `<h2>Siapa yang terbantu</h2><p>${esc(app.audience)}</p>` : ''}${feats.length ? `<h2>Fitur dan manfaat</h2><ul>${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${md.html}${lim.length ? `<h2>Batasan</h2>${lim.length > 1 ? `<ul>${lim.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(lim[0])}</p>`}` : ''}${faq.length ? `<h2>Pertanyaan umum</h2>${faq.map(([q, an]) => `<details><summary>${esc(q)}</summary><p>${esc(an)}</p></details>`).join('')}` : ''}${A ? A.slot('konten-akhir') : ''}</article>
<aside class="aside">${(guides.results || []).length ? `<h2 class="h3">Panduan terkait</h2><ul>${(guides.results || []).map(g => `<li><a href="/guides/${esc(g.slug)}/">${esc(g.title)}</a></li>`).join('')}</ul>` : ''}${(arts.results || []).length ? `<h2 class="h3">Artikel terkait</h2><ul>${(arts.results || []).map(g => `<li><a href="/articles/${esc(g.slug)}/">${esc(g.title)}</a></li>`).join('')}</ul>` : ''}${A ? A.slot('samping') : ''}</aside></div></section>`;
    return out({ ...adFlags(A), video: md.videos > 0, scripts: tut ? ['/tutorial.js'] : [], title: app.seo_title || `${app.title} — ${app.tagline || 'Aplikasi untuk Guru'} | ${SITE}`, desc: app.seo_description || plain(app.summary || app.tagline, 160), path, active: 'apps', body, image: app.cover_key ? '/' + app.cover_key : null,
      imageAlt: app.cover_key ? app.cover_alt || app.title : `Ikon ${app.title}`,
      ld: [crumbsLd(origin, cs), { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: app.title, description: plain(app.summary || app.tagline, 300), applicationCategory: 'EducationalApplication', applicationSubCategory: app.cat_name || 'Teacher Tools', operatingSystem: 'Web', browserRequirements: 'Peramban modern dengan JavaScript', inLanguage: 'id', url: origin + path, isAccessibleForFree: true,
        image: origin + (app.cover_key ? '/' + app.cover_key : illSrc(app.slug, app.category_id)), offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR', availability: app.availability === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder' },
        publisher: { '@type': 'Organization', name: SITE, url: origin, logo: origin + '/icon-512.png' }, ...(app.audience ? { audience: { '@type': 'EducationalAudience', educationalRole: 'teacher', audienceType: plain(app.audience, 160) } } : {}),
        ...(feats.length ? { featureList: feats.slice(0, 12) } : {}), ...(app.published_at ? { datePublished: app.published_at } : {}), ...(app.updated_at ? { dateModified: app.updated_at } : {}), ...(app.version ? { softwareVersion: app.version } : {}) },
        ...(faq.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, an]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: an } })) }] : [])] });
  }

  // ---------- Pilar (landing kategori aplikasi) ----------
  if (a && !b && !RESERVED.has(a)) {
    const pil = await env.DB.prepare('SELECT * FROM application_categories WHERE slug = ?').bind(a).first<Row>();
    if (!pil) return notFound();
    const [apps, posts] = await Promise.all([
      env.DB.prepare(`SELECT * FROM applications WHERE category_id = ? AND ${pubWhere('applications')} ORDER BY availability, sort_order, title`).bind(pil.id, now).all<Row>(),
      env.DB.prepare(`SELECT * FROM (SELECT 'articles' AS kind, a.title, a.slug, a.excerpt AS excerpt, a.published_at, a.cover_key, a.cover_alt, mc.width AS cw, mc.height AS ch, c.name AS category_name FROM articles a JOIN categories c ON c.id = a.category_id ${coverJoin('a')} WHERE c.pillar = ?1 AND ${pubWhere('a').replace(/\?/g, '?2')} UNION ALL SELECT 'guides', g.title, g.slug, g.summary, g.published_at, g.cover_key, g.cover_alt, mc.width, mc.height, c.name FROM guides g JOIN categories c ON c.id = g.category_id ${coverJoin('g')} WHERE c.pillar = ?1 AND ${pubWhere('g').replace(/\?/g, '?2')}) ORDER BY published_at DESC LIMIT 6`).bind(a, now).all<Row>()]);
    const cs = [{ name: 'Beranda', path: '/' }, { name: pil.name, path }];
    const intro = renderMd(pil.intro_md).html;
    return out({ title: judulPilar(pil.name, plain(pil.description, 200)), desc: plain(pil.intro_md || pil.description, 160), path,
      body: hero(pil.name, pil.description || '', cs, illOnly(pil.slug)) + `<section class="sec"><div class="wrap">${intro ? `<div class="prose">${intro}</div>` : ''}<h2 class="h2">Aplikasi</h2><div class="tiles">${(apps.results || []).length ? (apps.results || []).map(appCard).join('') : empty('Belum ada aplikasi di pilar ini.')}</div>
<h2 class="h2">Bacaan dan panduan</h2><div class="posts posts-grid">${(posts.results || []).length ? (posts.results || []).map(p => textCard(p.kind === 'guides' ? 'Panduan' : 'Artikel', '/' + p.kind, p)).join('') : empty('Konten untuk pilar ini sedang disiapkan.')}</div></div></section>`,
      ld: [crumbsLd(origin, cs)] });
  }

  // ---------- Daftar artikel / panduan ----------
  if ((a === 'articles' || a === 'guides') && !b) {
    const t = a, kind = t === 'articles' ? 'Artikel' : 'Panduan', col = t === 'articles' ? 'excerpt' : 'summary';
    if (url.searchParams.has('page') && pageN === 1) return Response.redirect(origin + `/${t}/`, 301);
    const [rows, tot] = await Promise.all([
      env.DB.prepare(`SELECT x.title, x.slug, x.${col} AS excerpt, x.published_at, x.cover_key, x.cover_alt, mc.width AS cw, mc.height AS ch, c.name AS category_name FROM ${t} x LEFT JOIN categories c ON c.id = x.category_id ${coverJoin('x')} WHERE ${pubWhere('x')} ORDER BY x.published_at DESC LIMIT ${PER_PAGE} OFFSET ${(pageN - 1) * PER_PAGE}`).bind(now).all<Row>(),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE ${pubWhere(t)}`).bind(now).first<Row>()]);
    const n = tot?.n ?? 0, pages = Math.max(1, Math.ceil(n / PER_PAGE)), base = `/${t}/`, cs = [{ name: 'Beranda', path: '/' }, { name: kind, path: base }];
    if (pageN > pages) return notFound();
    const LR = rows.results || [], A = await adsOf(LR.length >= 9), cards = LR.map(p => textCard(kind, base.slice(0, -1), p));
    if (A) { const h = A.slot('daftar'); if (h) cards.splice(6, 0, h); }
    return out({ title: `${kind === 'Artikel' ? 'Artikel Pendidikan dan Teknologi untuk Guru' : 'Panduan Praktis untuk Guru'}${pageN > 1 ? ` — Halaman ${pageN}` : ''} | ${SITE}`, path: pageN > 1 ? `${base}?page=${pageN}` : base, active: t === 'articles' ? 'articles' : 'learn',
      desc: kind === 'Artikel' ? 'Artikel yang menghubungkan pengetahuan pendidikan dengan alat yang bisa langsung dipakai guru.' : 'Panduan langkah demi langkah agar guru dapat mencoba teknologi pembelajaran dengan percaya diri.',
      prev: pageN > 1 ? (pageN === 2 ? base : `${base}?page=${pageN - 1}`) : undefined, next: pageN < pages ? `${base}?page=${pageN + 1}` : undefined,
      body: hero(kind, kind === 'Artikel' ? 'Wawasan pendidikan yang terhubung dengan alat praktis.' : 'Tutorial bertahap dan contoh praktik.', cs) + `<section class="sec"><div class="wrap"><div class="posts posts-grid">${cards.length ? cards.join('') : empty(`${kind} pertama sedang disiapkan.`)}</div>${pager(base, pageN, n)}</div></section>`, ...adFlags(A),
      ld: [crumbsLd(origin, cs)] });
  }

  // ---------- Detail artikel / panduan ----------
  if ((a === 'articles' || a === 'guides') && b) {
    const isArt = a === 'articles', kind = isArt ? 'Artikel' : 'Panduan';
    const it = await env.DB.prepare(`SELECT x.*, c.name AS category_name, c.slug AS category_slug, mc.width AS cw, mc.height AS ch, ap.title AS app_title, ap.slug AS app_slug, ap.tagline AS app_tagline, ap.availability AS app_av, ap.launch_url AS app_url FROM ${a} x LEFT JOIN categories c ON c.id = x.category_id LEFT JOIN applications ap ON ap.id = x.related_application_id AND ap.status = 'published' ${coverJoin('x')} WHERE x.slug = ? AND ${pubWhere('x')}`).bind(b, now).first<Row>();
    if (!it) return notFound();
    const md = naikkanJudul(renderMd(it.body_md)), desc = it.seo_description || plain(isArt ? it.excerpt || it.body_md : it.summary || it.body_md, 160);
    const kartuSel = `SELECT x.title, x.slug, x.published_at, x.cover_key, mc.width AS cw, mc.height AS ch FROM ${a} x ${coverJoin('x')} WHERE`;
    const [relR, baruR] = await Promise.all([
      it.category_id ? env.DB.prepare(`${kartuSel} x.category_id = ? AND x.id <> ? AND ${pubWhere('x')} ORDER BY x.published_at DESC LIMIT 3`).bind(it.category_id, it.id, now).all<Row>() : null,
      env.DB.prepare(`${kartuSel} x.id <> ? AND ${pubWhere('x')} ORDER BY x.published_at DESC LIMIT 6`).bind(it.id, now).all<Row>()]);
    const rel = relR?.results || [], baru = (baruR.results || []).filter(r => !rel.some(t => t.slug === r.slug)).slice(0, 3);
    const tg = isArt ? (await env.DB.prepare('SELECT t.name FROM article_tags att JOIN tags t ON t.id = att.tag_id WHERE att.article_id = ? ORDER BY t.name').bind(it.id).all<Row>()).results || [] : [];
    const cs: Crumb[] = [{ name: 'Beranda', path: '/' }, { name: kind, path: `/${a}/` }, { name: it.title, path }];
    const toc = daftarIsi(md.headings), nama = kind.toLowerCase(), ringkas = isArt ? it.excerpt : it.summary, bagi = (label: string) => tombolBagikan(it.title, origin + path, label);
    const A = await adsOf(md.words >= ADS_MIN_WORDS), proseHtml = A ? A.content(md.blocks, true) : md.html;
    const appBox = it.app_slug ? `<aside class="appbox c-sky"><b>Coba alatnya</b><h2 class="h3"><a href="/apps/${esc(it.app_slug)}/" data-ev="article_to_app_click" data-ref="${esc(it.app_slug)}">${esc(it.app_title)}</a></h2><p>${esc(it.app_tagline || '')}</p></aside>` : '';
    const body = `<section class="sec sec-ice"><div class="wrap baca-atas baca-${bentukSampul(it)}">${crumbsHtml(cs)}<div class="baca-kepala">${it.cover_key ? `<figure class="baca-sampul">${img(it.cover_key, it.cover_alt, it.cw, it.ch, '', true)}</figure>` : ''}<div class="baca-judul"><span class="chip">${kind}${it.category_name ? ' · ' + esc(it.category_name) : ''}</span><h1>${esc(it.title)}</h1></div>
<div class="baca-info">${ringkas ? `<p class="kutip">${esc(ringkas)}</p>` : ''}<p class="muted meta">${[it.author_name ? `Oleh ${esc(it.author_name)}` : '', `Terbit ${fmtDate(it.published_at)}`, it.updated_at && fmtDate(it.updated_at) !== fmtDate(it.published_at) ? `Diperbarui ${fmtDate(it.updated_at)}` : '', `${menitBaca(md.words)}`, !isArt && it.difficulty ? esc(it.difficulty) : '', !isArt && it.duration_min ? `${it.duration_min} menit praktik` : ''].filter(Boolean).map(t => `<span>${t}</span>`).join(' · ')}</p>${bagi(`Bagikan ${nama} ini`)}</div></div></div></section>
<section class="sec"><div class="wrap baca${toc.length || baru.length ? '' : ' baca-satu'}">${toc.length ? `<nav class="toc" aria-label="Daftar isi"><b>Daftar isi</b><ol>${toc.map(h => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ol></nav>` : ''}
<div class="baca-isi"><article class="prose"${!isArt ? ' data-ev-view="guide_opened" data-ref="' + esc(it.slug) + '"' : ''}>${proseHtml}</article>${A ? A.slot('konten-akhir') : ''}${appBox}
${tg.length ? `<p class="tags">${tg.map(t => `<span class="chip">${esc(t.name)}</span>`).join(' ')}</p>` : ''}<div class="baca-ajak"><p><b>Bermanfaat? Bagikan ke rekan guru.</b></p>${bagi(`Bagikan ${nama} ini setelah membaca`)}</div></div>
${baru.length ? `<aside class="baca-baru" aria-labelledby="baca-baru"><h2 id="baca-baru">${kind} terbaru</h2><ul class="kb-l">${baru.map(r => kartuBacaan('/' + a, r)).join('')}</ul><a class="baca-semua" href="/${a}/">Lihat semua ${nama}</a></aside>` : ''}</div></section>${rel.length ? `
<section class="sec sec-ice" aria-labelledby="baca-terkait"><div class="wrap"><h2 class="h2" id="baca-terkait">${kind} terkait</h2><ul class="kb-l kb-g">${rel.map(r => kartuBacaan('/' + a, r)).join('')}</ul></div></section>` : ''}`;
    const art = { '@context': 'https://schema.org', '@type': isArt ? 'Article' : 'TechArticle', headline: it.title, description: desc, inLanguage: 'id', datePublished: it.published_at, dateModified: it.updated_at || it.published_at, mainEntityOfPage: { '@type': 'WebPage', '@id': origin + path }, image: [origin + (it.cover_key ? '/' + it.cover_key : '/og-default.png')], 
      author: it.author_name ? { '@type': 'Person', name: it.author_name } : { '@type': 'Organization', name: SITE }, publisher: { '@type': 'Organization', name: SITE, url: origin, logo: { '@type': 'ImageObject', url: origin + '/icon-512.png' } } };
    return out({ ...adFlags(A), scripts: ['/js/bagikan.js'], video: md.videos > 0, title: it.seo_title || `${it.title} | ${SITE}`, desc, path, active: isArt ? 'articles' : 'learn', body, image: it.cover_key ? '/' + it.cover_key : null, ogType: 'article', published: it.published_at, modified: it.updated_at || it.published_at, imageAlt: it.cover_key ? it.cover_alt || it.title : undefined, ld: [crumbsLd(origin, cs), art] });
  }

  // ---------- Kategori ----------
  if (a === 'category' && b) {
    const c = await env.DB.prepare('SELECT * FROM categories WHERE slug = ?').bind(b).first<Row>(); if (!c) return notFound();
    const rows = (await env.DB.prepare(`SELECT * FROM (SELECT 'articles' AS kind, x.title, x.slug, x.excerpt AS excerpt, x.published_at, x.cover_key, x.cover_alt, mc.width AS cw, mc.height AS ch FROM articles x ${coverJoin('x')} WHERE x.category_id = ?1 AND ${pubWhere('x').replace(/\?/g, '?2')} UNION ALL SELECT 'guides', x.title, x.slug, x.summary, x.published_at, x.cover_key, x.cover_alt, mc.width, mc.height FROM guides x ${coverJoin('x')} WHERE x.category_id = ?1 AND ${pubWhere('x').replace(/\?/g, '?2')}) ORDER BY published_at DESC LIMIT 50`).bind(c.id, now).all<Row>()).results || [];
    const cs = [{ name: 'Beranda', path: '/' }, { name: c.name, path }], intro = renderMd(c.intro_md).html;
    // kategori tanpa konten dan tanpa pengantar = arsip tipis → noindex
    return out({ title: `${c.name} — Artikel dan Panduan | ${SITE}`, desc: plain(c.intro_md || c.description, 160) || `Artikel dan panduan ${c.name}.`, path, noindex: !rows.length && !intro,
      body: hero(c.name, c.description || '', cs, illOnly(c.pillar, c.slug)) + `<section class="sec"><div class="wrap">${intro ? `<div class="prose">${intro}</div>` : ''}<div class="posts posts-grid">${rows.length ? rows.map(p => textCard(p.kind === 'guides' ? 'Panduan' : 'Artikel', '/' + p.kind, p)).join('') : empty('Belum ada konten pada kategori ini.')}</div></div></section>`, ld: [crumbsLd(origin, cs)] });
  }

  // ---------- Pusat belajar ----------
  if (a === 'learn' && !b) {
    const [guides, res, posts] = await Promise.all([
      env.DB.prepare(`SELECT title, slug, summary, difficulty, duration_min FROM guides WHERE ${pubWhere('guides')} ORDER BY published_at DESC LIMIT 6`).bind(now).all<Row>(),
      env.DB.prepare(`SELECT r.title, r.summary, r.resource_type, r.file_key FROM learning_resources r JOIN media m ON m.object_key = r.file_key AND m.access_level = 'public' WHERE ${pubWhere('r')} ORDER BY r.published_at DESC LIMIT 12`).bind(now).all<Row>(),
      env.DB.prepare(`SELECT x.title, x.slug, x.excerpt, x.published_at, x.cover_key, x.cover_alt, mc.width AS cw, mc.height AS ch FROM articles x ${coverJoin('x')} WHERE ${pubWhere('x')} ORDER BY x.published_at DESC LIMIT 3`).bind(now).all<Row>()]);
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Pusat belajar', path: '/learn/' }];
    return out({ title: `Pusat Belajar untuk Guru: Panduan, Templat, dan Artikel | ${SITE}`, desc: 'Dari membaca ke menerapkan: panduan langkah demi langkah, templat unduhan, dan artikel pendidikan untuk guru Indonesia.', path, active: 'learn',
      body: hero('Pusat belajar', 'Dari membaca ke menerapkan: panduan, templat, dan wawasan dalam satu tempat.', cs, illOnly('digital-learning')) + `<section class="sec"><div class="wrap"><h2 class="h2">Panduan</h2><div class="cards">${(guides.results || []).length ? (guides.results || []).map((g, i) => `<article class="card c-${tone(i)}"><h3><a href="/guides/${esc(g.slug)}/">${esc(g.title)}</a></h3><p>${esc(g.summary || '')}</p><div class="row"><span class="chip">${esc(g.difficulty)}</span>${g.duration_min ? `<small>${g.duration_min} menit</small>` : ''}</div></article>`).join('') : empty('Panduan pertama sedang disiapkan.')}</div>
<p><a href="/guides/">Semua panduan →</a></p>
<h2 class="h2">Templat dan unduhan</h2><div class="cards">${(res.results || []).length ? (res.results || []).map((r, i) => `<article class="card c-${tone(i + 2)}"><h3>${esc(r.title)}</h3><p>${esc(r.summary || '')}</p><div class="row"><span class="chip">${esc(r.resource_type)}</span><a href="/${esc(r.file_key)}" download>Unduh</a></div></article>`).join('') : empty('Templat unduhan akan ditambahkan.')}</div>
<h2 class="h2">Artikel terbaru</h2><div class="posts posts-grid">${(posts.results || []).length ? (posts.results || []).map(p => textCard('Artikel', '/articles', p)).join('') : empty('Artikel pertama sedang disiapkan.')}</div><p><a href="/articles/">Semua artikel →</a></p></div></section>`, ld: [crumbsLd(origin, cs)] });
  }

  // ---------- Pencarian (noindex, tidak masuk sitemap) ----------
  if (a === 'search' && !b) {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
    let rows: Row[] = [];
    if (q.length >= 2) {
      if (env.RATE_LIMITER_PUBLIC && !(await env.RATE_LIMITER_PUBLIC.limit({ key: 's:' + (req.headers.get('CF-Connecting-IP') || '') })).success) return new Response('Terlalu banyak permintaan', { status: 429, headers: { 'Retry-After': '60' } });
      const one = (t: string, kind: string, base: string, sum: string) => `SELECT '${kind}' AS kind, '${base}' AS base, title, slug, ${sum} AS excerpt FROM ${t} WHERE ${pubWhere(t)} AND (instr(lower(title), lower(?2)) > 0 OR instr(lower(${sum}), lower(?2)) > 0)`;
      const sql = [one('applications', 'Aplikasi', '/apps', 'COALESCE(tagline, summary)'), one('guides', 'Panduan', '/guides', 'summary'), one('articles', 'Artikel', '/articles', 'excerpt')].map(s => s.replace(/\?(?!2)/g, '?1')).join(' UNION ALL ');
      rows = (await env.DB.prepare(`${sql} LIMIT 30`).bind(now, q).all<Row>()).results || [];
      ctx.waitUntil(bump(env, 'search_submitted')); if (!rows.length) ctx.waitUntil(bump(env, 'search_no_results'));
    }
    return out({ title: `Cari${q ? `: ${q}` : ''} | ${SITE}`, desc: 'Cari aplikasi, panduan, dan artikel.', path: '/search/', noindex: true,
      body: `<section class="sec"><div class="wrap narrow"><h1 class="h1">Cari</h1><form class="srch srch-lg" role="search" action="/search/" method="get"><label class="sr" for="q2">Kata kunci</label><input id="q2" name="q" type="search" value="${esc(q)}" maxlength="80" placeholder="mis. kuis, rubrik, asesmen"><button class="btn btn-sky" type="submit">Cari</button></form>
${q.length >= 2 ? (rows.length ? `<ul class="results">${rows.map(r => `<li><span class="chip">${r.kind}</span> <a href="${r.base}/${esc(r.slug)}/">${esc(r.title)}</a><p>${esc(r.excerpt || '')}</p></li>`).join('')}</ul>` : empty(`Tidak ada hasil untuk "${q}". Coba kata lain atau jelajahi katalog aplikasi.`)) : '<p class="muted">Ketik minimal 2 huruf.</p>'}</div></section>` });
  }

  // ---------- Halaman statis ----------
  if (a === 'about' && !b) {
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Tentang', path }];
    return out({ title: `Tentang Rutusdev Edu — Mitra Digital Guru Indonesia | ${SITE}`, desc: 'Rutusdev Edu membantu guru menyederhanakan pekerjaan, mengembangkan pembelajaran digital, dan meningkatkan kompetensi profesional.', path, active: 'about', ld: [org, crumbsLd(origin, cs)],
      body: hero('Tentang Rutusdev Edu', 'Mitra digital guru Indonesia untuk produktivitas, inovasi pembelajaran, dan pengembangan kompetensi.', cs) + `<section class="sec"><div class="wrap narrow prose"><p>Rutusdev Edu adalah kumpulan aplikasi praktis, sumber belajar, dan panduan yang membantu guru menyelesaikan pekerjaan sehari-hari dengan lebih ringan. Platform ini dibangun di bawah brand Rutusdev, dengan audiens, standar editorial, dan arah produk tersendiri.</p><h2>Prinsip produk</h2><ul><li><strong>Praktis lebih dulu.</strong> Setiap alat menyelesaikan pekerjaan yang jelas dan berulang.</li><li><strong>Berpusat pada guru.</strong> Alur alat disusun dari pekerjaan di kelas.</li><li><strong>Bermakna secara pedagogis.</strong> Keluaran adalah draf; guru meninjau sesuai tujuan dan konteks.</li><li><strong>Dapat diakses.</strong> Nyaman di ponsel, laptop sekolah, dan koneksi yang tidak selalu stabil.</li><li><strong>Privasi sejak desain.</strong> Alat versi Free menyimpan pekerjaan di peramban Anda. Versi PRO dan Hadir menyimpan data yang Anda masukkan, termasuk data murid, di cloud akun Anda. Murid tidak membuat akun, data tidak dijual, dan Anda bisa menghapus akun beserta datanya. Rinciannya ada di <a href="/privacy/">Kebijakan privasi</a>.</li></ul></div></section>` });
  }
  if (a === 'contact' && !b) {
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Kontak', path }], ch = channels(S), site = env.TURNSTILE_SITE_KEY || '', ok = contactEnabled(env);
    const cards = ch.length ? `<ul class="cc-list">${ch.map(c => `<li><a class="cc k-${c.k}" ${chLink(c)}>${chIcon(c.k)}<span><small>${c.label}</small><b>${esc(c.value)}</b></span></a></li>`).join('')}</ul>` : '<p class="empty">Kanal kontak akan segera diumumkan.</p>';
    const opts = Object.entries(SERVICES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
    const form = ok ? `<form id="cf" class="cform" novalidate>
<div class="fld"><label for="c-name">Nama</label><input id="c-name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="80"></div>
<div class="fld"><label for="c-wa">WhatsApp (opsional)</label><input id="c-wa" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" maxlength="24"></div>
<div class="fld"><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" required maxlength="120"></div>
<div class="fld"><label for="c-svc">Layanan yang dibutuhkan</label><select id="c-svc" name="service">${opts}</select></div>
<div class="fld"><label for="c-msg">Ringkasan kebutuhan</label><textarea id="c-msg" name="message" rows="5" required minlength="10" maxlength="2000"></textarea></div>
<div class="hp" aria-hidden="true"><label>Jangan diisi<input name="website" type="text" tabindex="-1" autocomplete="off"></label></div>
${site ? `<div class="cf-turnstile" data-sitekey="${esc(site)}" data-language="id" data-theme="light" data-callback="cfTsOk" data-expired-callback="cfTsNo" data-timeout-callback="cfTsNo" data-error-callback="cfTsErr"></div><p id="c-hint" class="c-hint">Selesaikan verifikasi keamanan agar tombol kirim aktif.</p>` : ''}
<button class="btn btn-sky btn-lg" type="submit"${site ? ' disabled' : ''}>Kirim permintaan</button>
<p id="c-status" class="c-status" role="status" aria-live="polite"></p>
<noscript><p class="muted">Formulir membutuhkan JavaScript. Silakan hubungi kami lewat salah satu kanal di atas.</p></noscript>
</form>` : '<p class="empty">Formulir sedang dalam penyiapan. Silakan hubungi kami lewat salah satu kanal di samping.</p>';
    return out({ title: `Kontak dan Kemitraan | ${SITE}`, desc: 'Hubungi Rutusdev Edu lewat WhatsApp, Telegram, Instagram, email, atau formulir untuk kemitraan, pelatihan sekolah, dan masukan produk.', path, scripts: ok ? ['/contact.js'] : undefined,
      ld: [crumbsLd(origin, cs), { '@context': 'https://schema.org', '@type': 'ContactPage', name: 'Kontak Rutusdev Edu', url: origin + path, inLanguage: 'id', mainEntity: org }],
      body: hero('Kontak', S.contact_note || 'Hubungi kami untuk kemitraan dan masukan.', cs) + `<section class="sec"><div class="wrap contact-grid"><div><h2 class="h3">Hubungi langsung</h2>${cards}</div><div class="cform-card"><h2 class="h3">Kirim permintaan</h2>${form}</div></div></section>` });
  }
  if (a === 'donasi' && !b) {
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Donasi', path }];
    const row = (k: string, v: string) => `<div class="dn-row"><dt>${k}</dt><dd>${v}</dd></div>`;
    return out({ title: `Dukung Pengembangan | ${SITE}`, desc: 'Donasi sukarela untuk mendukung aplikasi guru gratis dan open source.', path, ld: [crumbsLd(origin, cs)], scripts: ['/donasi.js'],
      body: `<link rel="stylesheet" href="/donasi.css"><div class="dn">
<section class="dn-hero"><p>Gratis dipakai, bebas berdonasi</p><h1>Dukung pengembangan aplikasi</h1><p>Aplikasi ini dibuat secara open source dan gratis untuk memudahkan pekerjaan guru di Indonesia. Donasi bersifat sukarela, tidak ada kewajiban sama sekali.</p><p><strong>Bantu kami terus berkembang dengan donasi Anda.</strong></p></section>
<section class="dn-card"><h2>Transfer donasi</h2><dl>${row('Bank', 'Bank Mandiri')}${row('Atas nama', 'HENDRA SETIAWAN')}${row('No. rekening', '<span id="dn-rek">1390021407238</span>')}</dl><button type="button" id="dn-copy">Salin nomor rekening</button><p id="dn-status" aria-live="polite"></p></section>
<section class="dn-card"><h2>Kontak</h2><div class="dn-links"><a href="https://wa.me/6283180270019" target="_blank" rel="noopener noreferrer">WhatsApp 0831-8027-0019</a><a href="mailto:halo@rutusdev.com">halo@rutusdev.com</a></div></section></div>` });
  }
  if (a === 'terms' && !b) {
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Syarat penggunaan', path }];
    return out({ title: `Syarat Penggunaan | ${SITE}`, desc: 'Ketentuan memakai situs dan aplikasi Rutusdev Edu: layanan gratis dan berakun, paket PRO, penggunaan yang wajar, hak cipta, dan batas tanggung jawab.', path, ld: [crumbsLd(origin, cs)],
      body: hero('Syarat penggunaan', 'Aturan sederhana agar alat dan konten ini tetap bermanfaat bagi semua guru.', cs) + `<section class="sec"><div class="wrap narrow prose"><p class="muted">Diperbarui 25 Desember 2026.</p>
<h2>Penerimaan</h2><p>Dengan memakai situs dan aplikasi Rutusdev Edu, Anda menyetujui syarat ini. Bila tidak setuju, mohon berhenti menggunakan layanan.</p>
${isAppHost(url) ? TERMS_APP : TERMS_WEB}
<h2>Keluaran adalah draf</h2><p>Rencana pembelajaran, soal, dan dokumen lain yang dihasilkan alat ini adalah draf bantu. Guru bertanggung jawab meninjau ketepatan isi, kesesuaian dengan kurikulum dan kebutuhan murid, serta kepatuhan pada ketentuan sekolah sebelum dipakai atau dicetak.</p>
<h2>Penggunaan yang wajar</h2><p>Gunakan layanan untuk keperluan pembelajaran dan pekerjaan guru. Jangan merusak atau membebani layanan secara sengaja, mengambil konten secara massal tanpa izin, mencoba mengakses area admin, atau memasukkan data pribadi murid yang tidak perlu (pakai inisial atau nomor absen).</p>
<h2 id="konten">Konten yang Anda bagikan</h2><p>Halaman, kuis, lembar kerja, dan berkas yang Anda terbitkan lewat tautan (alamat <code>/s/</code> dan <code>/media/</code>) adalah konten Anda dan menjadi tanggung jawab Anda. Konten itu dibuka murid, jadi dilarang memuat:</p><ul><li>data pribadi murid atau orang lain yang tidak perlu (nomor telepon, alamat, foto tanpa izin, nilai yang bisa dikenali);</li><li>pornografi, kekerasan, atau konten lain yang tidak pantas untuk murid;</li><li>ujaran kebencian, perundungan, atau ancaman;</li><li>penipuan, tautan berbahaya, permintaan kata sandi atau pembayaran, serta skrip pelacak atau iklan pihak ketiga;</li><li>materi yang melanggar hak cipta atau hukum yang berlaku.</li></ul><p>Siapa pun dapat melaporkan halaman lewat tautan <strong>Laporkan halaman ini</strong> di bagian bawah setiap halaman yang dibagikan, atau lewat halaman <a href="/lapor/">Laporkan halaman</a>. Kami meninjau laporan, dapat menurunkan konten yang melanggar tanpa pemberitahuan lebih dulu, dan dapat menghentikan akun yang berulang kali atau secara berat melanggar.</p>
<h2 id="pustaka">Pustaka Guru</h2><p>Guru PRO dapat menerbitkan kuis, lembar kerja, dan media ajar ke <a href="/pustaka/">Pustaka Guru</a> agar dipakai guru lain. Dengan menerbitkan, Anda menyatakan karya itu milik Anda atau boleh Anda bagikan, tidak memuat data pribadi murid, dan memenuhi aturan konten di atas. Setiap karya ditinjau admin sebelum tampil dan dapat diturunkan bila dilaporkan melanggar.</p><ul><li><strong>Boleh digunakan</strong>: guru lain boleh memakai salinannya di kelas, tetapi tidak boleh menerbitkannya ulang.</li><li><strong>Boleh diadaptasi</strong>: guru lain boleh mengubah dan menerbitkan ulang dengan menyebut pembuat asli sebagai sumber.</li><li><strong>Khusus pembuat</strong>: hanya tampil sebagai portofolio dan tidak bisa dipakai guru lain.</li></ul><p>Guru yang memakai karya mendapat salinan mandiri di perangkatnya; perubahan pada salinan tidak mengubah karya asli. Anda dapat menarik atau menghapus karya kapan saja, dan karya ikut terhapus bila akun dihapus. Salinan yang sudah dipakai guru lain tetap ada di perangkat mereka.</p>
<h2>Hak cipta</h2><p>Teks, ilustrasi, dan desain situs ini milik Rutusdev Edu kecuali dinyatakan lain. Dokumen yang Anda susun dengan alat ini adalah milik Anda; pastikan materi, gambar, dan logo yang Anda masukkan boleh Anda pakai.</p>
<h2>Tautan dan iklan pihak ketiga</h2><p>Situs dapat memuat tautan ke situs lain dan, pada halaman tertentu, iklan yang dilabeli jelas. Kami tidak mengendalikan isi situs atau iklan pihak ketiga dan tidak bertanggung jawab atasnya. Rinciannya ada di <a href="/privacy/">Kebijakan privasi</a> dan <a href="/editorial/">Kebijakan editorial dan iklan</a>.</p>
<h2>Batas tanggung jawab</h2><p>Layanan disediakan sebagaimana adanya, tanpa jaminan bebas gangguan atau galat. Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian tidak langsung akibat penggunaan layanan.</p>
<h2>Perubahan</h2><p>Syarat ini dapat diperbarui; tanggal pembaruan tertera di atas. Pertanyaan atau laporan dapat dikirim lewat halaman <a href="/contact/">Kontak</a>.</p></div></section>` });
  }
  if (a === 'editorial' && !b) {
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Kebijakan editorial', path }];
    return out({ title: `Kebijakan Editorial dan Iklan | ${SITE}`, desc: 'Cara Rutusdev Edu menyusun, meninjau, dan memperbarui konten, serta bagaimana iklan dipisahkan dari isi editorial.', path, ld: [crumbsLd(origin, cs)],
      body: hero('Kebijakan editorial dan iklan', 'Bagaimana konten dibuat, dikoreksi, dan dipisahkan dari iklan.', cs) + `<section class="sec"><div class="wrap narrow prose">
<h2>Tujuan konten</h2><p>Artikel dan panduan kami ditulis agar guru dapat langsung menerapkan: menjelaskan masalah di kelas, langkah praktisnya, dan alat yang relevan. Kami menghindari konten tipis yang dibuat hanya untuk menarik kunjungan.</p>
<h2>Cara konten disusun dan ditinjau</h2><p>Setiap konten dimulai sebagai draf, lalu ditinjau terhadap ketepatan fakta, kesesuaian pedagogi, dan hak atas gambar sebelum diterbitkan. Konten yang belum lolos tinjauan tidak tampil di situs.</p>
<h2>Tanggal dan pembaruan</h2><p>Artikel dan panduan menampilkan tanggal terbit dan, bila direvisi, tanggal pembaruan. Konten yang tidak lagi akurat diperbarui atau diarsipkan.</p>
<h2>Koreksi dan masukan</h2><p>Menemukan kekeliruan atau tautan rusak? Beri tahu kami lewat halaman <a href="/contact/">Kontak</a>. Koreksi yang valid kami perbaiki secepatnya.</p>
<h2>Iklan</h2><ul><li>Iklan, bila ada, selalu diberi label <strong>Iklan</strong> atau <strong>Bersponsor</strong> dan dipisahkan dari isi.</li><li>Iklan tidak memengaruhi isi editorial, urutan konten, maupun penilaian kami terhadap alat.</li><li>Iklan hanya muncul di halaman artikel, panduan, dan aplikasi yang berisi konten memadai, tidak di alat guru, dokumen cetak, pencarian, kontak, atau admin.</li><li>Kami tidak meminta pengunjung mengklik iklan.</li><li>Tautan iklan bersponsor diberi atribut <code>rel="sponsored"</code>.</li></ul>
<p>Cara data diperlakukan, termasuk cookie iklan dan pilihan persetujuan, dijelaskan di <a href="/privacy/">Kebijakan privasi</a>. Iklan yang tidak pantas dapat dilaporkan lewat halaman <a href="/contact/">Kontak</a>.</p></div></section>` });
  }
  if (a === 'hapus-akun' && !b) {
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Hapus akun', path }], site = env.TURNSTILE_SITE_KEY || '', ok = contactEnabled(env);
    const form = ok ? `<form id="cf" class="cform" novalidate>
<input type="hidden" name="service" value="${DELETE_SERVICE}">
<div class="fld"><label for="c-name">Nama</label><input id="c-name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="80"></div>
<div class="fld"><label for="c-email">Email akun yang ingin dihapus</label><input id="c-email" name="email" type="email" autocomplete="email" required maxlength="120"></div>
<div class="fld"><label for="c-msg">Keterangan (opsional)</label><textarea id="c-msg" name="message" rows="4" maxlength="2000"></textarea></div>
<div class="hp" aria-hidden="true"><label>Jangan diisi<input name="website" type="text" tabindex="-1" autocomplete="off"></label></div>
${site ? `<div class="cf-turnstile" data-sitekey="${esc(site)}" data-language="id" data-theme="light" data-callback="cfTsOk" data-expired-callback="cfTsNo" data-timeout-callback="cfTsNo" data-error-callback="cfTsErr"></div><p id="c-hint" class="c-hint">Selesaikan verifikasi keamanan agar tombol kirim aktif.</p>` : ''}
<button class="btn btn-sky btn-lg" type="submit"${site ? ' disabled' : ''}>Kirim permintaan hapus akun</button>
<p id="c-status" class="c-status" role="status" aria-live="polite"></p>
<noscript><p class="muted">Formulir membutuhkan JavaScript. Kirim permintaan dari alamat email akun ke halo@rutusdev.com dengan judul "Hapus akun".</p></noscript>
</form>` : '<p class="empty">Formulir sedang dalam penyiapan. Kirim permintaan dari alamat email akun ke halo@rutusdev.com dengan judul "Hapus akun".</p>';
    return out({ title: `Hapus Akun dan Data | ${SITE}`, desc: 'Cara menghapus akun guru Rutusdev Edu dan aplikasi Hadir Guru beserta datanya, lewat aplikasi, situs web, atau formulir bila tidak bisa masuk.', path, scripts: ok ? ['/contact.js'] : undefined, ld: [crumbsLd(origin, cs)],
      body: hero('Hapus akun dan data', 'Berlaku untuk akun guru Rutusdev Edu, termasuk aplikasi Android Hadir Guru.', cs) + `<section class="sec"><div class="wrap narrow prose">
<h2>Cara 1: dari aplikasi atau situs web</h2><ol><li>Buka aplikasi Hadir Guru, atau buka <a href="/akun/#hapus-akun">halaman Akun</a> di peramban, lalu masuk.</li><li>Pilih <strong>Hapus akun</strong> di bagian bawah halaman Akun.</li><li>Bila perlu, tekan <strong>Unduh ekspor data dulu</strong>.</li><li>Ketik <strong>HAPUS</strong>, lalu tekan <strong>Hapus akun permanen</strong>.</li></ol><p>Akun baru dinyatakan terhapus setelah seluruh datanya selesai dihapus. Bila ada yang gagal, halaman menampilkan pesan dan Anda bisa mengulanginya.</p>
<h2>Cara 2: tidak bisa masuk atau aplikasi sudah dicopot</h2><p>Isi formulir di bawah dengan email akun. Kami memverifikasi bahwa permintaan berasal dari pemilik email (kami membalas ke email itu dan meminta konfirmasi) sebelum menghapus. Permintaan diproses manual, paling lambat 30 hari.</p>
<div class="cform-card"><h2 class="h3">Formulir permintaan hapus akun</h2>${form}</div>
<h2 id="sebagian">Menghapus sebagian data tanpa menghapus akun</h2><ul><li>Di Hadir, hapus satu murid di daftar murid, atau hapus satu kelas di pengaturan kelas. Menghapus kelas ikut menghapus murid, presensi, nilai, jurnal, jadwal, dan kas kelas itu.</li><li>Di halaman Akun, hapus berkas unggahan, halaman yang dibagikan, dan hasil murid di Pengumpul satu per satu.</li><li>Data lain, atau bila Anda tidak bisa masuk: kirim permintaan lewat <a href="/contact/">formulir Kontak</a> dengan menyebut email akun dan data yang ingin dihapus. Kami memastikan permintaan berasal dari pemilik akun, lalu memprosesnya paling lambat 30 hari.</li></ul>
<h2>Data yang dihapus</h2><ul><li>Akun guru (email dan identitas masuk, termasuk tautan Google).</li><li>Data Hadir: kelas, murid, presensi, jurnal, jadwal mengajar, nilai, dan kas.</li><li>Data Game Studio: game, ruang Main Bersama, tautan tugas, dan hasil murid.</li><li>Cadangan cloud, berkas unggahan, halaman yang dibagikan, ruang pengumpulan, dan jawaban murid.</li><li>Riwayat tagihan, hak akses paket, dan data SADIRA PRO milik akun.</li></ul>
<h2>Data yang tersisa</h2><ul><li>Data di penyimpanan peramban perangkat Anda tetap ada sampai Anda menghapusnya lewat tombol Hapus data di tiap aplikasi atau pengaturan peramban.</li><li>Pesan yang Anda kirim lewat formulir Kontak atau formulir ini disimpan paling lama 365 hari.</li><li>Statistik kunjungan dan hitungan pemakaian agregat tanpa identitas tidak terkait dengan akun dan tidak ikut dihapus.</li><li>Salinan cadangan database yang kami buat tiap minggu: terenkripsi, disimpan privat, hanya dipakai untuk pemulihan bila terjadi kerusakan data, dan terhapus otomatis setelah 90 hari.</li><li>Salinan cadangan otomatis milik penyedia infrastruktur dapat bertahan sementara sampai siklus cadangannya berakhir.</li></ul>
<p>Rincian lain ada di <a href="/privacy/">Kebijakan privasi</a>.</p></div></section>` });
  }
  if (a === 'lapor' && !b) {
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Laporkan halaman', path }], site = env.TURNSTILE_SITE_KEY || '', ok = contactEnabled(env);
    const form = ok ? `<form id="cf" class="cform" novalidate>
<input type="hidden" name="service" value="${REPORT_SERVICE}">
<div class="fld"><label for="c-page">Alamat halaman yang dilaporkan</label><input id="c-page" name="page" type="url" inputmode="url" required maxlength="200" placeholder="https://edu.rutusdev.com/s/..."></div>
<div class="fld"><label for="c-msg">Alasan laporan</label><textarea id="c-msg" name="message" rows="4" required minlength="10" maxlength="1900" placeholder="Contoh: berisi data pribadi murid, konten tidak pantas, penipuan, atau melanggar hak cipta."></textarea></div>
<div class="fld"><label for="c-name">Nama</label><input id="c-name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="80"></div>
<div class="fld"><label for="c-email">Email untuk tindak lanjut</label><input id="c-email" name="email" type="email" autocomplete="email" required maxlength="120"></div>
<div class="hp" aria-hidden="true"><label>Jangan diisi<input name="website" type="text" tabindex="-1" autocomplete="off"></label></div>
${site ? `<div class="cf-turnstile" data-sitekey="${esc(site)}" data-language="id" data-theme="light" data-callback="cfTsOk" data-expired-callback="cfTsNo" data-timeout-callback="cfTsNo" data-error-callback="cfTsErr"></div><p id="c-hint" class="c-hint">Selesaikan verifikasi keamanan agar tombol kirim aktif.</p>` : ''}
<button class="btn btn-sky btn-lg" type="submit"${site ? ' disabled' : ''}>Kirim laporan</button>
<p id="c-status" class="c-status" role="status" aria-live="polite"></p>
<noscript><p class="muted">Formulir membutuhkan JavaScript. Kirim alamat halaman dan alasannya ke halo@rutusdev.com dengan judul "Laporan konten".</p></noscript>
</form>` : '<p class="empty">Formulir sedang dalam penyiapan. Kirim alamat halaman dan alasannya ke halo@rutusdev.com dengan judul "Laporan konten".</p>';
    return out({ title: `Laporkan Halaman | ${SITE}`, desc: 'Laporkan halaman kuis, lembar kerja, atau materi yang dibagikan guru lewat Rutusdev Edu bila isinya melanggar aturan.', path, scripts: ok ? ['/contact.js'] : undefined, ld: [crumbsLd(origin, cs)],
      body: hero('Laporkan halaman', 'Untuk halaman yang dibagikan guru lewat tautan edu.rutusdev.com/s/.', cs) + `<section class="sec"><div class="wrap narrow prose">
<p>Halaman di alamat <code>/s/</code> dibuat dan dibagikan oleh guru, bukan oleh Rutusdev Edu. Bila isinya melanggar <a href="/terms/#konten">aturan konten</a>, misalnya memuat data pribadi murid, konten tidak pantas untuk murid, penipuan, ujaran kebencian, atau pelanggaran hak cipta, laporkan lewat formulir ini.</p>
<p>Laporan ditinjau admin. Halaman yang melanggar diturunkan dan pemilik akun dapat ditegur atau akunnya dihentikan. Identitas pelapor tidak diberitahukan kepada guru pemilik halaman.</p>
<div class="cform-card"><h2 class="h3">Formulir laporan</h2>${form}</div>
<p>Bila ada bahaya langsung bagi seseorang, hubungi juga pihak berwenang setempat.</p></div></section>` });
  }
  if (a === 'privacy' && !b) {
    const cs = [{ name: 'Beranda', path: '/' }, { name: 'Privasi', path }];
    const A = await loadAds(env, S);
    return out({ title: `Kebijakan Privasi | ${SITE}`, desc: 'Bagaimana Rutusdev Edu dan aplikasi Hadir Guru memperlakukan data: akun guru, data murid yang dimasukkan guru, pihak ketiga, retensi, dan cara menghapus akun.', path, ld: [crumbsLd(origin, cs)],
      body: hero('Kebijakan privasi', 'Ringkas dan apa adanya. Diperbarui 2 Januari 2027.', cs) + `<section class="sec"><div class="wrap narrow prose">
<h2>Untuk siapa</h2><p>Rutusdev Edu, termasuk aplikasi Android Hadir Guru, ditujukan untuk guru dan tenaga pendidik dewasa. Murid tidak membuat akun dan tidak masuk ke aplikasi. Murid hanya membuka tautan yang dibagikan guru (kuis, lembar kerja, atau halaman). Hadir tidak menyediakan tautan publik untuk wali murid; semua tautan wali murid yang pernah dibuat sudah dicabut dan datanya dihapus.</p>
<h2>Alat guru tanpa akun</h2><p>Lesson Planner, Quiz Studio, Worksheet Studio, Assessment Studio, dan Learning Media Studio versi gratis berjalan di peramban Anda. Isian dan draf disimpan di penyimpanan lokal peramban (localStorage) dan <strong>tidak dikirim ke server kami</strong>. Anda dapat menghapusnya kapan saja dengan tombol Hapus data di tiap alat atau lewat pengaturan peramban.</p>
<h2>Akun guru dan paket PRO</h2><p>Akun guru (email atau Google) dipakai bersama untuk Hadir, SADIRA PRO, dan paket PRO. Kami menyimpan email, nama, profil yang Anda isi (NIP, NUPTK, nomor WhatsApp, mata pelajaran, jabatan, bio, nama sekolah, foto profil), nama sekolah tempat mengajar yang diisi saat mengaktifkan akun dengan email selain sch.id dan belajar.id (hanya dilihat admin, untuk memastikan akun milik guru), data tagihan (paket, nominal, nama pengirim dan tanggal transfer, status konfirmasi), dan masa aktif paket. Untuk mengetahui apakah layanan terpakai, kami mencatat tanggal dan nama aplikasi saat Anda menyimpan pekerjaan di akun, bukan isinya; rincian harian dihapus setelah 40 hari, sedangkan tanggal kegiatan terakhir disimpan selama akun ada. Email akun dapat kami pakai untuk mengirim panduan dan kabar layanan. Anda dapat menolaknya kapan saja dengan membalas BERHENTI. Bila Anda berlangganan lewat Google Play di aplikasi Android, pembayaran diproses oleh Google; kami hanya menerima dan menyimpan sidik token pembelian (bukan token aslinya), produk, status langganan, perpanjangan otomatis, masa aktif, dan nomor pesanan Google untuk memverifikasi dan menyalakan paket. Saat Anda memulai pembelian, kami mencatat niat beli (akun, produk, waktu) agar pembelian hanya dihubungkan ke akun yang Anda konfirmasi. Kami tidak menerima data kartu atau metode pembayaran Anda. Menghapus aplikasi atau akun tidak membatalkan langganan Google Play; batalkan lewat Google Play. Cadangan cloud hanya dibuat bila Anda menekan tombol Cloud, dan hanya pemilik akun yang bisa membukanya. Berkas yang Anda unggah disimpan agar bisa dipakai di dokumen dan halaman yang Anda bagikan. Berkas itu dapat dibuka siapa pun yang memegang tautannya (tautan acak, tidak diindeks mesin pencari), jadi jangan unggah data pribadi murid di sana.</p>
<h2>Pengingat mengajar di aplikasi Android</h2><p>Bila Anda memasang pengingat mengajar, aplikasi Hadir Guru menyimpan salinan jadwal (hari, jam mulai, kelas, mata pelajaran, dan ruang) di HP Anda untuk menampilkan notifikasi. Salinan ini tidak dikirim ke server kami dan tidak ikut dicadangkan ke Google. Anda dapat menghapusnya dengan tombol Matikan pengingat di halaman Jadwal mengajar atau dengan mencopot aplikasi.</p>
<h2>Data murid yang dimasukkan guru</h2><p>Gurulah yang menentukan data murid yang dimasukkan dan bertanggung jawab atasnya. Data yang dapat disimpan: di Hadir, nama, NISN, nomor absen, jenis kelamin, kontak orang tua, catatan, presensi, nilai, jurnal, dan kas kelas; di Pengumpul hasil PRO, nama, kelas, nomor absen, dan jawaban murid agar nilai bisa dihitung di server. Peramban murid juga mengirim kode acak yang dibuat untuk tautan itu supaya kiriman ganda dan nama yang dipakai dua perangkat bisa ditandai untuk guru; kode itu tidak berisi data perangkat dan disimpan dalam bentuk sidik yang tidak bisa dibaca kembali. Bila guru memilih kelas saat membuat tautan kuis, lembar kerja, tugas game, slide, atau Main Bersama, nama dan nomor absen murid di kelas itu bisa dibaca siapa pun yang punya tautan atau kodenya selama tautan atau ruang itu aktif; halamannya tidak dimuat di mesin pencari. Bila guru tidak memilih kelas, murid mengetik namanya sendiri dan tidak ada daftar nama di halaman. Kunci jawaban tidak dikirim ke perangkat murid. Gunakan inisial atau nomor absen bila memungkinkan, dan jangan memasukkan data sensitif (kesehatan, agama, keuangan keluarga, atau kata sandi). Pada Quiz Studio jalur Basic, hasil dikirim murid sendiri ke guru (WhatsApp, email, atau berkas). Pada jalur Connected, hasil dikirim ke Google Spreadsheet milik guru melalui Google Apps Script yang dipasang guru; data itu tidak melewati server kami.</p><p>Di Game Studio: versi Free berjalan di peramban dan tidak menyimpan apa pun di server kami; murid sendiri mengirim nama, kelas, dan nilai ke guru lewat WhatsApp, email, atau Google Apps Script milik guru. Pada paket PRO, Main Bersama dan tautan tugas menyimpan nama, kelas, jawaban, dan nilai murid di server agar nilai dihitung server dan hanya bisa dibuka guru pemilik. Tautan tugas memakai token acak yang bisa ditutup atau diganti guru, dan tiap murid mendapat token sesi sementara.</p>
<h2>Pihak ketiga dan perannya</h2><ul><li><strong>Penyedia infrastruktur cloud, jaringan, dan database cloud</strong>: autentikasi akun, penyimpanan data layanan, keamanan anti-bot, analitik web tanpa cookie, serta pemrosesan fitur Asisten AI. Penyedia ini memproses data atas nama kami, hanya untuk menjalankan layanan, dan tidak memakainya untuk kepentingan sendiri.</li><li><strong>Google</strong>: fitur Masuk dengan Google (bila Anda memilihnya), pemrosesan langganan aplikasi Android melalui Google Play Billing, serta integrasi opsional dengan Google Spreadsheet bila guru memasang skripnya sendiri.</li><li><strong>Penyedia video (YouTube dan Vimeo)</strong>: hanya aktif bila guru menyematkan video; pemutar dimuat langsung dari penyedia tersebut.</li>${A ? '<li><strong>Jaringan iklan</strong>: hanya pada situs web publik (tidak di aplikasi Android maupun halaman Akun). Rincian cookie iklan dan cara menonaktifkan iklan personalisasi ada pada <a href="#iklan">bagian iklan</a> di bawah.</li>' : ''}</ul><p>Kami tidak menjual data dan tidak membagikannya untuk iklan.</p>
<h2>Asisten dan fitur AI</h2><p>Pertanyaan yang Anda ketik di kartu Asisten dikirim ke server kami lalu dijawab oleh model AI yang berjalan di penyedia infrastruktur cloud kami. Pertanyaan tidak disimpan di database kami; jawaban untuk pertanyaan yang sama dapat disimpan sementara di cache selama 24 jam. Riwayat percakapan hanya ada di tab peramban Anda dan hilang saat tab ditutup. Agar satu jaringan tidak menghabiskan jatah guru lain, kami menghitung jumlah pertanyaan dan pesan Kontak per hari memakai kode acak dari alamat jaringan; alamatnya sendiri tidak disimpan dan hitungannya dihapus dalam dua hari. Jawaban AI bisa keliru, jadi periksa sebelum dipakai. Tombol Salin prompt di alat guru hanya menyalin teks ke papan klip; bila Anda menempelkannya ke layanan AI lain, berlaku kebijakan layanan itu. Jangan menulis kata sandi, nomor rekening, atau data pribadi murid di kolom tanya maupun prompt.</p>
<h2>Retensi</h2><ul><li>Jawaban murid yang belum dikirim: tersimpan hanya di peramban perangkat murid agar pekerjaan bisa dilanjutkan, paling lama 30 hari, dan tidak kami terima sebelum murid menekan kirim.</li><li>Jawaban murid di Pengumpul hasil, serta hasil Main Bersama dan tautan tugas Game Studio: dihapus otomatis setelah 180 hari.</li><li>Cadangan cloud, berkas, tautan murid, pengumpul hasil, game beserta tautan tugasnya, dan catatan sesi Interaksi Kelas: ada masa tenggang 30 hari setelah paket berakhir untuk memulihkan atau mengunduh; dihapus 120 hari setelah paket berakhir.</li><li>Karya dan profil Anda di Pustaka Guru: disimpan selama akun ada, atau sampai Anda menghapus karyanya.</li><li>Akun, profil, data Hadir, tagihan, dan riwayat langganan Google Play: disimpan selama akun ada, dihapus saat akun dihapus.</li><li>Sidik email terverifikasi (kode acak yang tidak bisa dibaca kembali menjadi email), untuk memastikan satu email hanya punya satu akun: disimpan selama akun ada, dihapus saat akun dihapus.</li><li>Bila akun diblokir karena indikasi kecurangan: kami menyimpan sidik email (kode acak yang tidak bisa dibaca kembali menjadi email), petunjuk email yang disamarkan, dan alasan pemblokiran, juga setelah akun dihapus, agar email yang sama tidak bisa mendaftar lagi. Data ini dihapus saat blokir dibuka.</li><li>Pesan formulir Kontak dan permintaan hapus akun: 365 hari.</li><li>Statistik kunjungan dan hitungan pemakaian agregat tanpa identitas: 400 hari.</li><li>Salinan cadangan database mingguan: terenkripsi, disimpan privat, hanya dipakai untuk pemulihan bila terjadi kerusakan data, dan terhapus otomatis setelah 90 hari. Data yang sudah Anda hapus masih dapat berada di salinan ini paling lama 90 hari.</li><li>Data di penyimpanan peramban: sampai Anda menghapusnya.</li></ul>
<h2>Hapus akun</h2><p>Ada dua jalur, dijelaskan di halaman <a href="/hapus-akun/">Hapus akun</a>: lewat menu Hapus akun di aplikasi atau di <a href="/akun/#hapus-akun">halaman Akun</a>, atau lewat formulir permintaan bila Anda tidak bisa masuk atau sudah mencopot aplikasi. Penghapusan dari aplikasi baru dinyatakan selesai setelah akun, data Hadir, cadangan cloud, berkas, pengumpul hasil, jawaban murid, riwayat tagihan, dan data SADIRA PRO milik akun terhapus.</p>
<h2>Keamanan</h2><p>Semua koneksi memakai HTTPS. Kunci rahasia server tidak pernah dikirim ke peramban. Data akun hanya bisa dibuka oleh pemilik akun yang sudah masuk. Untuk menahan serangan, kami mencatat alamat IP jaringan yang permintaannya berkali-kali ditolak dalam waktu singkat, beserta negara, alamat halaman yang dicoba, jumlah, dan waktunya. Catatan ini tidak dihubungkan dengan akun, hanya dibuka oleh admin, dan dihapus otomatis setelah 30 hari.</p>
<h2>Analitik</h2><p>Kami mencatat hitungan agregat tanpa identitas (misalnya berapa kali sebuah aplikasi dibuka atau dokumen diekspor). Kami tidak merekam isi dokumen, jawaban murid, atau prompt. Untuk statistik kunjungan, kami menghitung jumlah halaman dibuka menurut tanggal, halaman, domain asal, serta perkiraan negara, provinsi, dan kota dari jaringan Anda. Alamat IP tidak disimpan dalam statistik ini dan tidak ada cookie pelacak. Analitik web tanpa cookie dari penyedia jaringan kami juga dapat dipakai bila diaktifkan. Statistik kunjungan, hitungan peristiwa, dan Web Analytics hanya berjalan di situs web; aplikasi Android tidak mengirimkannya.</p>
<h2 id="cookie">Cookie dan penyimpanan peramban</h2><p>Kami tidak memasang cookie pelacak atau cookie iklan${A ? ' di luar yang dijelaskan pada bagian iklan' : ''}. Yang mungkin tersimpan di peramban Anda hanyalah yang diperlukan agar layanan berjalan:</p><ul><li><strong>Penyimpanan lokal peramban</strong> (localStorage dan sessionStorage): draf alat guru, pilihan tampilan, sesi masuk akun, serta perubahan presensi dan nilai di Hadir yang belum sempat terkirim (kode murid, status, keterangan, dan nilai, tanpa nama murid; terhapus dari perangkat begitu tersimpan di server). Draf alat guru tidak dikirim ke server kecuali Anda menekan tombol simpan cloud.</li><li><strong>Cookie keamanan jaringan</strong> (misalnya <code>__cf_bm</code> atau <code>cf_clearance</code>): dipasang penyedia jaringan kami bila diperlukan untuk menahan lalu lintas bot dan penyalahgunaan. <code>__cf_bm</code> berlaku 30 menit; <code>cf_clearance</code> berlaku sesuai masa pemeriksaan keamanan. Keduanya tidak dipakai untuk iklan.</li><li><strong>Cookie Masuk dengan Google</strong> (<code>g_state</code>): dipasang di halaman Akun saat tombol Masuk dengan Google ditampilkan, untuk mengingat bila Anda menutup tawaran masuk; berlaku sekitar 180 hari.</li></ul><p>Anda dapat menghapus cookie dan penyimpanan lokal kapan saja lewat pengaturan peramban. Menghapusnya akan mengeluarkan Anda dari akun dan menghapus draf yang belum disimpan ke cloud.</p>
<h2>Kontak</h2><p>Pertanyaan tentang privasi: halo@rutusdev.com atau halaman <a href="/contact/">Kontak</a>.</p>${privacyAds(A, S)}</div></section>` });
  }
  return notFound();
}
