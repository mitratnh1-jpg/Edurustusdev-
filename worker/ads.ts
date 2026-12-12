// Jalur iklan: slot per penempatan, tiga jalur penyedia (adsense / sponsor / script), ads.txt, validasi CMS, teks privasi.
// Prinsip kepatuhan: (1) semua default MATI; (2) iklan hanya di halaman ber-konten (ambang kata), tidak pernah di alat guru, pencarian,
// kontak, 404, privasi, atau admin; (3) setiap slot diberi label "Iklan"/"Bersponsor"; (4) maksimum slot per halaman; (5) skrip pihak
// ketiga baru dimuat setelah persetujuan (kecuali mode "google"); (6) tidak ada HTML/JS mentah dari CMS: hanya field terstruktur.
import { type Env, type Row, esc } from './util';
import type { Settings } from './layout';
import { wordCount } from '../shared/md';

export const ADS_MIN_WORDS = 300;       // artikel/panduan di bawah ini tidak diberi iklan (konten tipis)
export const ADS_MIN_WORDS_APP = 250;   // halaman aplikasi: gabungan deskripsi, fitur, FAQ
export const ADS_MAX_PER_PAGE = 3;      // batas slot per halaman
export const GOOGLE_CERT = 'f08c47fec0942fa0';
const SIZE: Record<string, string> = { persegi: 'ad-sq', mendatar: 'ad-wide', tinggi: 'ad-tall' };
const GLOBAL_RE = /^[A-Za-z_$][A-Za-z0-9_$]{0,39}$/;
const BAD_GLOBALS = new Set(['window', 'document', 'location', 'self', 'top', 'parent', 'frames', 'globalThis', 'constructor', 'prototype', '__proto__', 'eval', 'Function', 'localStorage', 'sessionStorage', 'navigator', 'history', 'name', 'opener', 'adsbygoogle', 'rdAds', 'dataLayer']);
const HOST_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
const REC_RE = /^[a-z0-9.-]+\.[a-z]{2,}\s*,\s*[A-Za-z0-9._:-]{1,64}\s*,\s*(?:DIRECT|RESELLER)(?:\s*,\s*[a-z0-9]{3,40})?(?:\s*#.*)?$/i;
const VAR_RE = /^(?:contact|subdomain|ownerdomain|managerdomain|inventorypartnerdomain)\s*=\s*[^\s,]{3,100}(?:\s*#.*)?$/i;

export const normClient = (v: unknown): string => { const m = /^(?:ca-)?pub-(\d{10,20})$/i.exec(String(v ?? '').trim()); return m ? 'ca-pub-' + m[1] : ''; };
export const okGlobal = (n: string): boolean => GLOBAL_RE.test(n) && !BAD_GLOBALS.has(n) && !/^(on|webkit|moz)/i.test(n);
export const httpsUrl = (u: unknown, max = 300): URL | null => {
  const s = String(u ?? '').trim(); if (!s || s.length > max) return null;
  try { const x = new URL(s); return x.protocol === 'https:' && !x.username && !x.password && x.hostname.includes('.') ? x : null; } catch { return null; }
};
export const allowedHosts = (S: Settings): string[] => (S.ads_script_hosts || '').split(',').map(x => x.trim().toLowerCase()).filter(h => HOST_RE.test(h));
export const scriptUrl = (u: unknown, S: Settings): URL | null => { const x = httpsUrl(u); return x && !x.port && allowedHosts(S).includes(x.hostname.toLowerCase()) ? x : null; };

// ---------- Validasi pengaturan iklan (dipanggil API admin saat menyimpan Website) ----------
export function checkAdSetting(k: string, s: string): { v: string } | { err: string } {
  if (k === 'adsense_client') { if (!s) return { v: '' }; const c = normClient(s); return c ? { v: c } : { err: 'ID penerbit AdSense tidak valid (contoh: pub-1234567890123456).' }; }
  if (k === 'ads_script_hosts') {
    const hs = s.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    if (hs.some(h => !HOST_RE.test(h))) return { err: 'Host skrip: hanya nama host dipisah koma (tanpa https://, tanpa jalur, tanpa *).' };
    return { v: [...new Set(hs)].join(', ') };
  }
  if (k === 'ads_txt_extra') {
    const out: string[] = [];
    for (const raw of s.replace(/\r/g, '').split('\n')) { const l = raw.trim(); if (!l) continue; if (!l.startsWith('#') && !REC_RE.test(l) && !VAR_RE.test(l)) return { err: `Baris ads.txt tidak valid: "${l.slice(0, 60)}". Format: domain, ID akun, DIRECT atau RESELLER[, ID sertifikasi].` }; out.push(l); }
    return { v: out.join('\n') };
  }
  return { v: s };
}

// ads.txt: baris Google dibuat dari ID penerbit; baris tambahan dari Pengaturan. null = tidak ada isi (route → 404).
export function adsTxt(S: Settings, host: string): string | null {
  const lines: string[] = [], pub = normClient(S.adsense_client).replace(/^ca-/, ''), extra = (S.ads_txt_extra || '').split('\n').map(x => x.trim()).filter(Boolean);
  if (pub && !extra.some(l => new RegExp(`^google\\.com\\s*,\\s*${pub}\\s*,`, 'i').test(l))) lines.push(`google.com, ${pub}, DIRECT, ${GOOGLE_CERT}`);
  lines.push(...extra);
  return lines.some(l => !l.startsWith('#')) ? `# ads.txt untuk ${host}\n${lines.join('\n')}\n` : null;
}

// ---------- Validasi slot (dipanggil API admin saat menyimpan Slot iklan) ----------
async function settingsOf(env: Env): Promise<Settings> {
  const r = await env.DB.prepare("SELECT key, value_json FROM site_settings WHERE key IN ('adsense_client','ads_script_hosts','ads_enabled','ads_consent')").all<Row>(), S: Settings = {};
  for (const x of r.results || []) { try { S[x.key] = String(JSON.parse(x.value_json) ?? ''); } catch { /* abaikan */ } }
  return S;
}
export async function adUnitCheck(env: Env, f: Row): Promise<string | null> {
  if (f.global_name && !okGlobal(String(f.global_name))) return 'Nama variabel global tidak valid atau dilarang (hanya huruf/angka/_/$, maks 40, bukan nama bawaan peramban).';
  if (f.global_json) { let o: unknown; try { o = JSON.parse(String(f.global_json)); } catch { return 'Isi variabel global bukan JSON valid.'; } if (!o || typeof o !== 'object' || Array.isArray(o)) return 'Isi variabel global harus berupa objek JSON.'; }
  if (f.network_privacy_url && !httpsUrl(f.network_privacy_url)) return 'URL kebijakan privasi jaringan harus https://.';
  if (f.link_url && !httpsUrl(f.link_url)) return 'Tautan sponsor harus https://.';
  if (f.adsense_slot && !/^\d{6,20}$/.test(String(f.adsense_slot))) return 'ID unit iklan AdSense harus angka (6–20 digit).';
  const S = await settingsOf(env);
  if (f.provider === 'script' && f.script_src && !scriptUrl(f.script_src, S)) return 'URL skrip harus https:// dan hostnya terdaftar di Website → "Host skrip iklan yang diizinkan".';
  if (!f.enabled) return null;
  if (f.provider === 'adsense') { if (!f.adsense_slot) return 'Slot AdSense aktif membutuhkan ID unit iklan.'; if (!normClient(S.adsense_client)) return 'Isi ID penerbit AdSense di Website sebelum mengaktifkan slot AdSense.'; }
  if (f.provider === 'sponsor') { if (!f.image_key || !f.image_alt || !f.link_url || !f.sponsor_name) return 'Slot sponsor aktif membutuhkan nama sponsor, gambar, teks alternatif, dan tautan https://.'; }
  if (f.provider === 'script') { if (!f.network_name) return 'Slot skrip aktif membutuhkan nama jaringan iklan (ditampilkan di Kebijakan Privasi).'; if (!f.script_src) return 'Slot skrip aktif membutuhkan URL skrip.'; }
  return null;
}

// ---------- Render ----------
export type Ads = {
  slot(placement: string): string;     // HTML slot untuk penempatan (string kosong bila tidak ada/penuh); menaikkan hitungan
  content(blocks: string[], eligible: boolean): string;  // sisipkan konten-awal + konten-tengah ke blok Markdown
  count(): number; js(): boolean; gated(): boolean;      // js: butuh ads.js/CSP iklan; gated: ada slot yang menunggu persetujuan
  providers(): { name: string; url: string }[];          // untuk Kebijakan Privasi
};
const fmtAttrs = (f: string) => f === 'in-article' ? 'data-ad-layout="in-article" data-ad-format="fluid"' : f === 'rectangle' ? 'data-ad-format="rectangle" data-full-width-responsive="true"' : f === 'horizontal' ? 'data-ad-format="horizontal" data-full-width-responsive="true"' : 'data-ad-format="auto" data-full-width-responsive="true"';

export async function loadAds(env: Env, S: Settings): Promise<Ads | null> {
  if (S.ads_enabled !== 'aktif') return null;
  const r = await env.DB.prepare("SELECT u.*, m.width AS iw, m.height AS ih FROM ad_units u LEFT JOIN media m ON m.object_key = u.image_key AND m.access_level = 'public' WHERE u.enabled = 1 ORDER BY u.sort_order, u.name").all<Row>();
  const client = normClient(S.adsense_client), cmp = S.ads_consent === 'google', auto = S.ads_consent === 'otomatis', by = new Map<string, Row>();
  const usable = (u: Row): boolean =>
    u.provider === 'adsense' ? !!client && /^\d{6,20}$/.test(String(u.adsense_slot || ''))
    : u.provider === 'sponsor' ? !!(u.image_key && u.image_alt && u.iw && u.ih && httpsUrl(u.link_url))
    : u.provider === 'script' ? !!(u.network_name && scriptUrl(u.script_src, S) && (!u.global_name || okGlobal(String(u.global_name)))) : false;
  for (const u of r.results || []) if (SIZE[u.ad_size] && usable(u) && !by.has(u.placement)) by.set(u.placement, u);
  if (!by.size) return null;
  let n = 0, js = false, gated = false;
  const render = (u: Row): string => {
    const cls = `adslot ${SIZE[u.ad_size]} ad-${esc(u.placement)}`;
    if (u.provider === 'sponsor') {
      return `<aside class="${cls}" data-ad="sponsor" data-nosnippet aria-label="Iklan bersponsor"><span class="adlbl">Bersponsor${u.sponsor_name ? ' · ' + esc(u.sponsor_name) : ''}</span><a class="adlink" href="${esc(u.link_url)}" rel="sponsored noopener noreferrer" target="_blank" data-ev="ad_sponsor_click" data-ref="${esc(u.id)}"><img src="/${esc(u.image_key)}" alt="${esc(u.image_alt)}" width="${Number(u.iw)}" height="${Number(u.ih)}" loading="lazy" decoding="async"></a></aside>`;
    }
    js = true;
    if (u.provider === 'adsense') {
      if (!cmp) gated = true; // mode otomatis: bisa jadi tanpa gerbang (EEA) — diputuskan ads.js; spanduk/tombol preferensi tetap disiapkan
      return `<aside class="${cls}" data-ad="adsense" data-client="${esc(client)}" data-gate="${cmp ? 0 : auto ? 2 : 1}" data-nosnippet aria-label="Iklan"><span class="adlbl">Iklan</span><div class="adbox"><ins class="adsbygoogle" data-ad-client="${esc(client)}" data-ad-slot="${esc(u.adsense_slot)}" ${fmtAttrs(String(u.ad_format || 'auto'))}></ins></div></aside>`;
    }
    gated = true;
    let gj = ''; if (u.global_name && u.global_json) { try { gj = JSON.stringify(JSON.parse(String(u.global_json))); } catch { gj = ''; } }
    return `<aside class="${cls}" data-ad="script" data-gate="1" data-src="${esc(scriptUrl(u.script_src, S)!.href)}" data-net="${esc(u.network_name)}"${u.global_name && gj ? ` data-gvar="${esc(u.global_name)}" data-gjson="${esc(gj)}"` : ''} data-nosnippet aria-label="Iklan"><span class="adlbl">Iklan</span><div class="adbox" data-mount></div></aside>`;
  };
  const slot = (p: string): string => { const u = by.get(p); if (!u || n >= ADS_MAX_PER_PAGE) return ''; n++; return render(u); };
  const isHead = (b: string) => /^<h[2-4][\s>]/.test(b);
  const content = (blocks: string[], eligible: boolean): string => {
    const N = blocks.length; if (!eligible || N < 6 || (!by.has('konten-awal') && !by.has('konten-tengah'))) return blocks.join('\n');
    const ins = new Map<number, string>(); // sisipkan SEBELUM blok ke-i
    let a = -1;
    if (by.has('konten-awal')) for (let i = 2; i < N - 2; i++) if (/^<p[\s>]/.test(blocks[i])) { a = i + 1; break; }
    if (a > 0) { const h = slot('konten-awal'); if (h) ins.set(a, h); }
    if (by.has('konten-tengah') && N >= 12) {
      const t = Math.floor(N / 2); let best = -1;
      for (let d = 0; d <= 4 && best < 0; d++) for (const j of [t - d, t + d]) if (j > Math.max(a, 0) + 3 && j <= N - 4 && isHead(blocks[j])) { best = j; break; }
      if (best > 0) { const h = slot('konten-tengah'); if (h) ins.set(best, h); }
    }
    return blocks.map((b, i) => (ins.has(i) ? ins.get(i) + '\n' : '') + b).join('\n');
  };
  const providers = () => {
    const out = new Map<string, string>();
    for (const u of by.values()) { if (u.provider === 'adsense') out.set('Google (AdSense)', 'https://policies.google.com/technologies/partner-sites'); else if (u.provider === 'script') out.set(String(u.network_name), httpsUrl(u.network_privacy_url)?.href || ''); }
    return [...out].map(([name, url]) => ({ name, url }));
  };
  return { slot, content, count: () => n, js: () => js && n > 0 && [...by.values()].some(u => u.provider !== 'sponsor'), gated: () => gated, providers };
}

// Ambang konten: hanya halaman dengan teks yang cukup yang layak diberi iklan.
export const wc = (...parts: (string | null | undefined)[]): number => parts.reduce<number>((n, p) => n + wordCount(p), 0);

// ---------- Teks Kebijakan Privasi (hanya bila iklan aktif; jujur sesuai jalur yang benar-benar dipakai) ----------
export function privacyAds(A: Ads | null, S: Settings): string {
  if (!A) return '';
  const pv = A.providers(), google = pv.some(p => p.name.startsWith('Google'));
  const li = pv.map(p => `<li>${esc(p.name)}${p.url ? ` — <a href="${esc(p.url)}" rel="noopener noreferrer" target="_blank">kebijakan privasi</a>` : ''}</li>`).join('');
  return `<h2 id="iklan">Iklan dan cookie pihak ketiga</h2><p>Sebagian halaman artikel, panduan, dan aplikasi menampilkan iklan yang diberi label <strong>Iklan</strong> atau <strong>Bersponsor</strong>. Alat guru (Lesson Planner, Quiz Studio, Assessment Studio), dokumen yang Anda cetak, halaman pencarian, kontak, dan admin <strong>tidak</strong> menampilkan iklan.</p>
${pv.length ? `<p>Penyedia iklan yang dapat memasang cookie atau mengakses pengenal peramban Anda saat iklan dimuat:</p><ul>${li}</ul>` : ''}
${google ? `<p>Google dan mitranya memakai cookie untuk menayangkan iklan berdasarkan kunjungan Anda ke situs ini dan situs lain di internet. Anda dapat memilih keluar dari iklan yang dipersonalisasi lewat <a href="https://adssettings.google.com" rel="noopener noreferrer" target="_blank">Pengaturan Iklan Google</a> atau <a href="https://www.aboutads.info" rel="noopener noreferrer" target="_blank">aboutads.info</a>. Cara Google memakai data dari situs mitra dijelaskan di <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" target="_blank">halaman ini</a>.</p>` : ''}
${S.ads_consent === 'google' || S.ads_consent === 'otomatis' ? `<p>${S.ads_consent === 'otomatis' ? 'Untuk pengunjung dari Wilayah Ekonomi Eropa, Inggris, dan Swiss, ' : ''}Persetujuan iklan Google dikelola lewat pesan privasi Google yang muncul di halaman. Jaringan iklan lain, bila ada, baru dimuat setelah Anda menyetujui.${S.ads_consent === 'otomatis' ? ' Pengunjung lain memakai spanduk persetujuan situs ini; pilihannya tersimpan 180 hari dan dapat diubah lewat <em>Preferensi iklan</em> di footer.' : ''}</p>` : `<p>Skrip iklan <strong>baru dimuat setelah Anda menyetujui</strong> lewat spanduk persetujuan. Pilihan Anda tersimpan di peramban (localStorage, 180 hari) dan dapat diubah kapan saja lewat tautan <em>Preferensi iklan</em> di footer. Bila peramban Anda mengirim sinyal Global Privacy Control, kami menganggapnya sebagai penolakan dan tidak menampilkan spanduk.</p>`}
<p>Iklan bersponsor langsung hanya berupa gambar dan tautan dari situs ini; tautannya diberi atribut <code>rel="sponsored"</code>. Iklan tidak memengaruhi isi editorial (lihat <a href="/editorial/">Kebijakan editorial dan iklan</a>). Untuk melaporkan iklan yang tidak pantas, gunakan halaman <a href="/contact/">Kontak</a>.</p>`;
}
