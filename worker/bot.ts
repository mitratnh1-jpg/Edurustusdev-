import { type Env, json, originOf, clientIp, readText, jatahHarian } from './util';
import { plans } from './edu';

const MODEL = '@cf/meta/llama-3.1-8b-instruct-fast';
const CACHE_TTL = 86400;
const PER_ALAMAT = 60;

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID').replace(/,/g, '.');
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

async function sha(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...b.slice(0, 16)].map(x => x.toString(16).padStart(2, '0')).join('');
}

async function catalog(env: Env, ctx: ExecutionContext): Promise<{ v: number; text: string }> {
  try {
    const d = await (await plans(env, ctx)).clone().json() as { plans?: { name?: string; kind?: string; monthly_price?: number; year_price?: number; year_first_price?: number; seats?: number }[]; version?: number; sadira_price?: number };
    const list = (d.plans || []).filter(p => p && p.name && Number(p.monthly_price) > 0).slice(0, 16)
      .map(p => `${p.name}${p.kind === 'app' ? ' (lisensi satu aplikasi)' : ''}${Number(p.seats) > 1 ? ` (${p.seats} kursi)` : ''}: ${rp(Number(p.monthly_price))}/bulan${Number(p.year_price) > 0 ? `, ${rp(Number(p.year_price))}/12 bulan${Number(p.year_first_price) > 0 && Number(p.year_first_price) < Number(p.year_price) ? ` (pembayaran tahunan pertama ${rp(Number(p.year_first_price))})` : ''}` : ''}`);
    const sad = `SADIRA PRO (antrean rapor): ${rp(Number(d.sadira_price) || 20000)}/sesi; sesi pertama setiap guru gratis (juga pengguna Free) setelah guru diverifikasi admin`;
    return { v: Number(d.version) || 0, text: (list.length ? list.join('; ') + '; ' : '') + sad };
  } catch { return { v: 0, text: 'Rincian harga ada di halaman /akun/.' }; }
}

const system = (prices: string) => `Kamu Asisten Rutusdev Edu (edu.rutusdev.com), situs alat bantu mengajar untuk guru Indonesia.
Aturan: jawab dalam bahasa Indonesia yang ramah dan ringkas (paling banyak 5 kalimat atau 5 poin), teks biasa tanpa markdown, tanpa tabel. Bahas hanya Rutusdev Edu, cara memakai aplikasinya, dan kiat mengajar. Pakai hanya fakta di bawah; jangan mengarang harga, fitur, atau tautan. Bila tidak tahu, atau pertanyaan menyangkut tagihan, akun, atau masalah teknis pribadi, sarankan menekan tombol WhatsApp admin di kartu ini. Jangan meminta kata sandi, nomor rekening, atau data pribadi murid.
Fakta:
- Paket Free: aplikasi mandiri tanpa akun, data tersimpan di perangkat: Lesson Planner (/tools/lesson-planner/), Quiz Studio (/tools/quiz-studio/), Worksheet Studio (/tools/worksheet-studio/), Assessment Studio (/tools/assessment-studio/), Learning Media Studio (/tools/learning-media-studio/), Game Studio dengan semua game 2D (/tools/game-studio/), dan SADIRA MANDIRI untuk rapor (/tools/sadira/). Daftar lengkap di /apps/.
- Game Studio: Paket Free tanpa akun membuka semua game 2D (Adventure Quest, Sort & Match, Mystery Escape, Quiz Racing); guru membagikan satu tautan, murid bermain di situs dan mengirim nilai lewat WhatsApp, email, atau Google Spreadsheet (Apps Script). PRO Terbatas (PRO Gratis) membuka 4 game 2D di server dengan kuota coba, tanpa Main Bersama. Paket PRO berbayar membuka semua game termasuk game 3D Mystery Island 3D dan Kart Racing, serta Main Bersama Ekspedisi Nusantara: satu kelas bermain bersamaan dengan kode, tanpa akun murid. Game lain dimainkan sendiri lewat tautan. Paket Khusus Game (Solo dan Class) belum dijual.
- Paket PRO terintegrasi di Akun Rutusdev Edu (/akun/): satu akun untuk semua aplikasi yang dibeli, cadangan cloud, ruang kerja, dan pengumpul jawaban murid. Hadir (absensi kelas) hanya tersedia di paket PRO.
- PRO Gratis: akun baru di /akun/ yang belum pernah berlangganan mendapat ruang kerja PRO terintegrasi (lima studio dan Hadir) tanpa bayar (langsung aktif untuk email sch.id dan belajar.id yang terverifikasi, email lain setelah masuk dan mengisi nama sekolah tempat mengajar; satu alamat email hanya untuk satu akun), dengan batas: kuota 30 murid untuk seluruh akun (sekali pakai, murid yang dihapus tidak mengembalikan kuota), 1 kelas Hadir, 24 sesi presensi, 10 jurnal, dan 30 catatan kas per bulan, 60 kiriman jawaban murid per bulan, 2 cadangan cloud, dan penyimpanan 20 MB. PRO Guru mencakup semua aplikasi dengan maksimal 200 murid terdaftar dan 1 GB; PRO Sekolah 20 untuk 20 guru. Bila batas penuh, data lama tetap bisa dibuka dan diekspor, tetapi menambah data baru dikunci sampai guru membeli paket berbayar. Harga dan checkout ada di dasbor setelah masuk.
- Harga: ${prices}. Paket dibeli untuk 3, 6, atau 12 bulan; harga 12 bulan dihitung dari harga bulanan, dan potongan pembayaran tahunan berlaku seperti tertera.
- Cara bayar: masuk ke /akun/, pilih paket di dasbor, masukkan ke keranjang, checkout, transfer Bank Mandiri ke rekening admin Rutusdev Edu sesuai nominal tagihan, lalu tekan "Saya sudah transfer". Akses sementara 7 hari terbuka sampai admin memverifikasi. Akses sementara diberikan sekali; bila tagihan sebelumnya berakhir tanpa pembayaran yang disetujui, paket baru terbuka setelah admin menyetujui pembayaran.
- Panduan belajar di /learn/, artikel di /articles/, donasi sukarela di /donasi/.`;

const tidy = (s: string) => s.replace(/\*\*|__|`|^#+\s*/gm, '').replace(/^\s*[*•]\s+/gm, '- ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1400);

export async function handleBot(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (req.headers.get('Origin') !== originOf(env, req)) return json({ error: 'origin' }, 403);
  if (!(req.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return json({ error: 'type' }, 415);
  const t = await readText(req, 12_000); if (t === null || t.length > 4000) return json({ error: 'size' }, 413);
  let d: { q?: unknown; h?: unknown }; try { d = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
  const q = clean(d?.q, 400);
  if (q.length < 2) return json({ error: 'invalid', detail: 'Tulis pertanyaan minimal 2 huruf.' }, 400);
  const h: string[] = (Array.isArray(d?.h) ? d.h : []).slice(-4).filter((x: { r?: unknown }) => x?.r === 'u').map((x: { t?: unknown }) => clean(x?.t, 400)).filter(Boolean);
  if (!env.AI) return json({ error: 'off', detail: 'Asisten sedang tidak aktif. Silakan hubungi admin lewat WhatsApp.' }, 503);
  if (env.RATE_LIMITER_BOT && !(await env.RATE_LIMITER_BOT.limit({ key: clientIp(req) })).success) return json({ error: 'rate', detail: 'Terlalu banyak pertanyaan. Tunggu sebentar lalu coba lagi.' }, 429, { 'Retry-After': '60' });

  const cat = await catalog(env, ctx);
  const cache = typeof caches !== 'undefined' ? (caches as unknown as { default: Cache }).default : null;
  const key = h.length ? null : new Request(`https://edu-cache.internal/bot/v3/${cat.v}/${await sha(norm(q))}`);
  const hit = key && cache ? await cache.match(key) : null;
  if (hit) return json({ a: (await hit.json() as { a: string }).a, c: 1 });

  if (!(await jatahHarian(env, 'bot', req, PER_ALAMAT))) return json({ error: 'quota', detail: 'Pertanyaan dari jaringan ini sudah mencapai batas hari ini. Silakan tanya admin lewat WhatsApp atau coba lagi besok.' }, 429);
  const day = new Date().toISOString().slice(0, 10), cap = Math.max(0, Number(env.BOT_DAILY) || 400);
  const stamp = new Date().toISOString(), kk = 'bot:' + day;
  const step = () => env.DB.prepare('UPDATE edu_kv SET v = CAST(v AS INTEGER) + 1, updated_at = ? WHERE k = ? AND CAST(v AS INTEGER) < ? RETURNING v').bind(stamp, kk, cap).first<{ v: string | number }>();
  let counted = await step();
  if (!counted) {
    counted = await env.DB.prepare("INSERT OR IGNORE INTO edu_kv (k, v, updated_at) VALUES (?, '1', ?) RETURNING v").bind(kk, stamp).first<{ v: string | number }>();
    if (!counted) counted = await step();
  }
  if (!counted) return json({ error: 'quota', detail: 'Kuota asisten hari ini sudah habis. Silakan tanya admin lewat WhatsApp.' }, 429);

  const messages = [{ role: 'system', content: system(cat.text) }, ...h.map(content => ({ role: 'user', content })), { role: 'user', content: q }];
  let a = '';
  try {
    const r = await env.AI.run(env.BOT_MODEL || MODEL, { messages, max_tokens: 320, temperature: 0.3 }) as { response?: unknown };
    a = tidy(typeof r?.response === 'string' ? r.response : '');
  } catch (e) { console.error('bot ai', e instanceof Error ? e.message : e); }
  if (!a) return json({ error: 'ai', detail: 'Asisten belum bisa menjawab. Coba lagi atau hubungi admin lewat WhatsApp.' }, 502);
  if (key && cache) ctx.waitUntil(cache.put(key, new Response(JSON.stringify({ a }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${CACHE_TTL}` } })));
  return json({ a });
}
