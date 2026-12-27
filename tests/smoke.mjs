// Uji asap Worker: migrasi SQLite nyata + D1/R2 tiruan. Mencakup SSR, SEO, keamanan admin (401/CSRF/peran), upload, redirect slug, cron.
import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import { fileURLToPath } from 'node:url';
const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of ['0001_init','0002_seed_awal','0006_kontak','0009_iklan','0010_traffic','0011_istilah_murid']) db.exec(fs.readFileSync(`${MIG}/${f}.sql`,'utf8'));
db.exec(fs.readFileSync(`${MIG}/0028_edu_biaya.sql`,'utf8').match(/CREATE TABLE IF NOT EXISTS edu_kv[^;]+;/)[0]);
db.exec('PRAGMA foreign_keys=ON');
// D1 tiruan
const stmt = (sql, args=[]) => ({ sql, args,
  bind(...a){ return stmt(sql,a); },
  async all(){ const r=db.prepare(sql).all(...args); return { results:r, meta:{} }; },
  async first(){ return db.prepare(sql).get(...args) ?? null; },
  async run(){ const r=db.prepare(sql).run(...args); return { meta:{ changes:Number(r.changes) } }; } });
const DB = { prepare:(s)=>stmt(s), async batch(list){ db.exec('BEGIN'); try{ for(const s of list) db.prepare(s.sql).run(...s.args); db.exec('COMMIT'); return []; }catch(e){ db.exec('ROLLBACK'); throw e; } } };
const store = new Map();
globalThis.caches = { default: { async match(){ return undefined; }, async put(){}, async delete(){ return true; } } };
const R2 = new Map();
const MEDIA = { async put(k,v,o){ R2.set(k,{v,o}); }, async get(k){ const x=R2.get(k); return x?{ body:x.v, httpEtag:'"e"' }:null; }, async delete(k){ R2.delete(k); } };
const env = { DB, MEDIA, ASSETS:{ fetch: async()=>new Response('asset') }, ALLOWED_ORIGIN:'http://localhost:8787', DEV_ADMIN_EMAIL:'dev@test.id' };
const ctx = { waitUntil:(p)=>p };
const BUILD = process.env.SMOKE_BUILD;
const { default: w } = await import(BUILD + '/worker/index.js');
const call = async (path, init={}) => { const r = await w.fetch(new Request('http://localhost:8787'+path, init), env, ctx); return r; };
const post = (path, body, method='POST') => call(path,{ method, headers:{'Content-Type':'application/json','Origin':'http://localhost:8787','X-Requested-With':'x'}, body:JSON.stringify(body) });
let fail=0; const ok=(c,m)=>{ console.log((c?'PASS':'FAIL')+' '+m); if(!c) fail++; };

let r = await call('/'); let t = await r.text();
ok(r.status===200 && t.includes('<h1') && t.includes('Lesson Planner') && t.includes('canonical'), 'beranda 200 + hero + katalog + canonical');
ok(r.headers.get('content-security-policy')?.includes("default-src 'self'"), 'CSP terpasang');
{ const pill = (t.match(/<nav class="pill"[\s\S]*?<\/nav>/) || [''])[0]; ok(pill.includes('class="pill-bot" data-bot') && !pill.includes('/about/') && t.includes('class="hd-bot" data-bot') && /data-wa="https:\/\/wa\.me\/\d+"/.test(t), 'tombol asisten di pill (ganti Tentang) dan header, dengan tautan WhatsApp'); }
ok(/<a class="btn btn-sky hd-login" href="\/akun\/">[\s\S]*?Masuk<\/a>/.test(t) && !t.includes('Jelajahi tools'), 'header: tombol Masuk ke /akun/ menggantikan Jelajahi tools');
r = await call('/apps'); ok(r.status===301, '/apps → 301 trailing slash');
r = await call('/apps/'); t = await r.text(); ok(r.status===200 && t.includes('Quiz Studio') && t.includes('Segera hadir'), 'katalog');
r = await call('/apps/quiz-studio/'); t = await r.text(); ok(r.status===200 && t.includes('SoftwareApplication') && t.includes('/tools/quiz-studio/') && t.includes('<title>Quiz Studio'), 'detail aplikasi + JSON-LD + CTA');
r = await call('/apps/tidak-ada/'); ok(r.status===404, 'slug hilang → 404');
r = await call('/teacher-tools/'); t = await r.text(); ok(r.status===200 && t.includes('Lesson Planner') && t.includes('Assessment Studio'), 'pilar teacher-tools');
r = await call('/development/'); ok(r.status===200, 'pilar development');
for (const p of ['/teacher-tools/','/development/','/digital-learning/','/ai-for-educators/']) { r = await call(p); t = await r.text(); const ttl = (t.match(/<title>([^<]*)<\/title>/) || [])[1] || ''; ok(ttl.length > 0 && ttl.length <= 70 && !/ (dan|tanpa|yang)$/.test(ttl), 'judul pilar ringkas: '+p+' ('+ttl.length+')'); }
r = await call('/privacy/'); t = await r.text(); ok(t.includes('id="cookie"') && t.includes('g_state') && t.includes('__cf_bm') && !t.includes('Jaringan iklan</strong>') && !t.includes('id="iklan"'), 'privasi: bagian cookie, tanpa klaim iklan saat iklan mati');
for (const p of ['/', '/about/']) { t = await (await call(p)).text(); ok(/Versi PRO[^<]*cloud/.test(t) && /<a href="\/privacy\/">Kebijakan(&nbsp;| )privasi<\/a>/.test(t) && !/tanpa pengumpulan isi dokumen|menghindari pengumpulan data/.test(t), 'privasi '+p+' membedakan Free dan PRO'); }
for (const p of ['/learn/','/articles/','/guides/','/about/','/contact/','/privacy/','/category/asesmen/','/search/?q=kuis']) { r = await call(p); ok(r.status===200, 'GET '+p+' → '+r.status); }
r = await call('/search/?q=kuis'); t = await r.text(); ok(t.includes('Quiz Studio') && t.includes('noindex'), 'pencarian menemukan + noindex');
r = await call('/hapus-akun/'); t = await r.text(); { const csp = r.headers.get('Content-Security-Policy') || ''; ok(r.status===200 && !t.includes('noindex') && t.includes('/akun/#hapus-akun') && t.includes('value="hapus-akun"') && t.includes('Data yang tersisa') && csp.includes('challenges.cloudflare.com'), 'halaman publik hapus akun: diindeks, dua jalur, formulir, CSP Turnstile'); }
{
  const app = (path, init) => w.fetch(new Request('https://app.edu.rutusdev.com' + path, init), { ...env, ALLOWED_ORIGIN: 'https://edu.rutusdev.com' }, ctx);
  for (const p of ['/privacy/', '/terms/', '/hapus-akun/', '/lapor/', '/contact/']) {
    const x = await app(p), h = await x.text(), href = [...h.matchAll(/<a [^>]*href="([^"]*)"/g)].map(m => m[1]);
    ok(x.status === 200 && /noindex/.test(x.headers.get('X-Robots-Tag') || '') && /<h1/.test(h), 'host app: ' + p + ' tampil di dalam aplikasi');
    ok(!/Donasi|Akun dan paket PRO|Tanya Asisten|visit\.js|edu\.js|cloudflareinsights|google-adsense/.test(h) && href.filter(u => u.startsWith('/')).every(u => /^\/(akun|privacy|terms|hapus-akun|lapor|contact)\//.test(u)) && !href.some(u => /edu\.rutusdev\.com/.test(u)), 'host app: ' + p + ' tanpa menu web, tautan pembayaran, iklan, dan pelacak');
  }
  let x = await app('/privacy'); ok(x.status === 301 && x.headers.get('Location') === '/privacy/', 'host app: /privacy tetap di dalam aplikasi');
  x = await app('/editorial/'); ok(x.status === 301 && x.headers.get('Location') === 'https://edu.rutusdev.com/editorial/', 'host app: halaman publik lain tetap ke web');
  t = await (await call('/privacy/')).text(); ok(t.includes('Akun dan paket PRO') && t.includes('/donasi/') && t.includes('class="crumbs"') && t.includes('90 hari'), 'host web: kebijakan privasi tetap dengan menu lengkap, menyebut cadangan 90 hari');
  t = await (await call('/hapus-akun/')).text(); ok(t.includes('id="sebagian"') && t.includes('tanpa menghapus akun'), 'hapus-akun: menjelaskan cara menghapus sebagian data'); ok(/terenkripsi[^<]*90 hari/.test(t), 'hapus-akun: menyebut cadangan terenkripsi 90 hari');
  for (const [o, c] of [['https://app.edu.rutusdev.com', 201], ['https://jahat.example', 403]]) {
    x = await app('/api/public/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: o }, body: JSON.stringify({ website: 'isi' }) });
    ok(x.status === (c === 201 ? 503 : 403), 'host app: formulir dari ' + o + (c === 201 ? ' melewati pemeriksaan asal' : ' ditolak'));
  }
}
r = await call('/hapus-akun'); ok(r.status===301 && r.headers.get('Location').endsWith('/hapus-akun/'), 'hapus-akun tanpa garis miring dialihkan');
r = await call('/lapor/'); t = await r.text(); { const csp = r.headers.get('Content-Security-Policy') || ''; ok(r.status===200 && t.includes('value="lapor-konten"') && t.includes('name="page"') && t.includes('/terms/#konten') && csp.includes('challenges.cloudflare.com'), 'halaman lapor konten: formulir, tautan aturan konten, CSP Turnstile'); }
r = await call('/terms/'); t = await r.text(); ok(t.includes('id="konten"') && t.includes('Laporkan halaman ini') && t.includes('href="/lapor/"'), 'syarat penggunaan memuat aturan konten dan cara melapor');
ok(['id="paket"', 'id="pengembalian"', 'kode unik', '3, 6, atau 12 bulan', 'hari ke-120', 'Tanpa tagihan otomatis'].every(x => t.includes(x)) && !/disediakan gratis tanpa akun/.test(t), 'syarat penggunaan web memuat aturan paket PRO, masa aktif, dan pengembalian dana');
{ const h = await (await w.fetch(new Request('https://app.edu.rutusdev.com/terms/'), { ...env, ALLOWED_ORIGIN: 'https://edu.rutusdev.com' }, ctx)).text(); ok(h.includes('Google Play') && !/[Tt]ransfer|kode unik|Rp ?\d|situs web, seperti/.test(h), 'host app: syarat penggunaan tanpa cara bayar di luar Google Play'); }
r = await call('/sitemap.xml'); t = await r.text(); ok(t.includes('/apps/lesson-planner/') && t.includes('/hapus-akun/') && !t.includes('/search') && !t.includes('/admin'), 'sitemap');
r = await call('/robots.txt'); t = await r.text(); ok(t.includes('Disallow: /admin/') && t.includes('Sitemap:'), 'robots');
r = await call('/.well-known/security.txt'); t = await r.text(); ok(r.status === 200 && (r.headers.get('content-type') || '').startsWith('text/plain') && /^Contact: mailto:/m.test(t) && /^Expires: \d{4}-\d\d-\d\dT00:00:00Z$/m.test(t) && /^Canonical: https?:\/\/[^\s]+\/\.well-known\/security\.txt$/m.test(t), 'security.txt');

// admin
r = await call('/api/admin/me'); ok(r.status===200, 'admin me (dev)');
for (const k of ['constructor','__proto__','toString','hasOwnProperty']) { r = await call('/api/admin/'+k); ok(r.status===404, `/api/admin/${k} → 404, bukan 500`); }
const noAuthEnv = { ...env, DEV_ADMIN_EMAIL: undefined, ALLOWED_ORIGIN:'https://edu.rutusdev.com' };
r = await w.fetch(new Request('https://edu.rutusdev.com/api/admin/me'), noAuthEnv, ctx); ok(r.status===401, 'tanpa JWT → 401 (fail-closed)');
r = await w.fetch(new Request('https://edu.rutusdev.com/api/admin/me',{headers:{'Cf-Access-Jwt-Assertion':'a.b.c'}}), noAuthEnv, ctx); ok(r.status===401, 'JWT palsu → 401');
r = await w.fetch(new Request('https://edu.rutusdev.com/admin/'), noAuthEnv, ctx); ok(r.status===401, '/admin/ tanpa JWT → 401');
r = await call('/api/admin/articles',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}); ok(r.status===403, 'POST tanpa Origin/X-Requested-With → 403 (CSRF)');
r = await post('/api/admin/articles',{title:'Cara Membuat Kuis',slug:'Bad Slug'}); ok(r.status===400, 'slug tidak valid ditolak');
r = await post('/api/admin/articles',{title:'Cara Membuat Kuis',slug:'cara-membuat-kuis',excerpt:'Ringkas.',body_md:'## Langkah\n\n1. Buka alat\n2. **Isi** soal\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))',status:'published',category_id:'cat-asesmen',related_application_id:'app-quiz-studio'});
let j = await r.json(); ok(r.status===201 && j.id, 'buat artikel published'); const aid=j.id;
r = await call('/articles/cara-membuat-kuis/'); t = await r.text();
ok(r.status===200 && t.includes('&lt;script&gt;') && !t.includes('<script>alert') && !t.includes('href="javascript') && t.includes('"Article"') && t.includes('Coba alatnya'), 'artikel SSR aman XSS + JSON-LD + kartu aplikasi');
r = await post('/api/admin/articles',{title:'Dup',slug:'cara-membuat-kuis'}); ok(r.status===409, 'slug duplikat → 409');
r = await post('/api/admin/articles/'+aid,{slug:'cara-bikin-kuis'},'PUT'); ok(r.status===200, 'ubah slug');
for (const title of [undefined, '', '   ', '\u0000 \u200b'.slice(1, 2), 5, {}, []]) { r = await post('/api/admin/articles',{title,slug:'judul-salah'}); ok(r.status===400, 'judul tidak sah ' + JSON.stringify(title) + ' ditolak dengan 400'); }
{
  const buka = async () => (await (await call('/api/admin/articles/'+aid)).json()).updated_at;
  const versi = await buka(); await new Promise(z => setTimeout(z, 5));
  r = await post('/api/admin/articles/'+aid,{excerpt:'Dari admin pertama.',versi_dibuka:versi},'PUT'); const d = await r.json();
  ok(r.status===200 && d.updated_at !== versi && d.updated_at === await buka(), 'simpan mengembalikan versi baru');
  r = await post('/api/admin/articles/'+aid,{excerpt:'Dari admin kedua.',versi_dibuka:versi},'PUT');
  ok(r.status===409 && (await r.json()).error==='changed' && (await (await call('/api/admin/articles/'+aid)).json()).excerpt==='Dari admin pertama.', 'simpan dari versi lama ditolak, perubahan rekan tidak hilang');
  r = await post('/api/admin/articles/'+aid,{excerpt:'Lanjutan.',versi_dibuka:d.updated_at},'PUT'); ok(r.status===200, 'simpan berikutnya dari versi terbaru diterima');
}
{
  const mati = { ...env, DB: { prepare() { throw new Error('D1 mati'); }, async batch() { throw new Error('D1 mati'); } } }, asli = console.error; console.error = () => {};
  const x = await w.fetch(new Request('http://localhost:8787/sitemap.xml'), mati, ctx); console.error = asli;
  ok(x.status===503 && x.headers.get('Retry-After')==='300', 'sitemap saat database mati menjawab 503');
}
for (const p of ['/media/%E0%A4%A', '/media/%']) { r = await call(p); ok(r.status===404, 'alamat media rusak ' + p + ' menjawab 404'); }
r = await call('/articles/cara-membuat-kuis/'); ok(r.status===301 && r.headers.get('location').endsWith('/articles/cara-bikin-kuis/'), 'slug lama → 301 ke baru');
r = await post('/api/admin/articles',{title:'Jadwal',slug:'jadwal',status:'scheduled',published_at:new Date(Date.now()-1000).toISOString()}); ok(r.status===403||r.status===400, 'scheduled masa lalu ditolak');
const fut=new Date(Date.now()+3600e3).toISOString();
r = await post('/api/admin/articles',{title:'Jadwal',slug:'jadwal',status:'scheduled',published_at:fut}); ok(r.status===201,'scheduled masa depan ok');
r = await call('/articles/jadwal/'); ok(r.status===404,'scheduled belum tayang publik');
db.exec(`UPDATE articles SET published_at='2000-01-01T00:00:00.000Z' WHERE slug='jadwal'`); await w.scheduled({},env,ctx);
r = await call('/articles/jadwal/'); ok(r.status===200,'cron menerbitkan scheduled');
r = await call('/articles/'); t = await r.text(); ok(t.includes('Cara Membuat')||t.includes('cara-bikin-kuis'), 'daftar artikel');
r = await call('/learn/'); ok(r.status===200,'learn dengan konten');
r = await call('/category/asesmen/'); t=await r.text(); ok(t.includes('cara-bikin-kuis'),'kategori memuat artikel');
r = await call('/teacher-tools/'); t=await r.text(); ok(t.includes('cara-bikin-kuis'),'pilar memuat artikel via kategori');
r = await call('/'); t=await r.text(); ok(t.includes('cara-bikin-kuis'),'beranda memuat editorial');
// editor
db.prepare("INSERT INTO admin_users (email,role) VALUES ('ed@test.id','editor')").run();
// peran editor: simulasikan lewat env berbeda (DEV_ADMIN_EMAIL peran admin) -> uji validasi langsung via D1
// media
const png = new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,13,0x49,0x48,0x44,0x52,0,0,0,2,0,0,0,2,8,6,0,0,0,0,0,0]);
r = await call('/api/admin/media?scope=articles&owner=x&alt=Gambar+uji&ext=png',{method:'POST',headers:{'Origin':'http://localhost:8787','X-Requested-With':'x'},body:png}); j=await r.json(); ok(r.status===201 && j.width===2 && /^media\/articles\/x\/[0-9a-f-]{36}\.png$/.test(j.object_key),'upload PNG tervalidasi + dimensi');
const key=j.object_key;
r = await call('/api/admin/media?scope=articles&alt=x&ext=png',{method:'POST',headers:{'Origin':'http://localhost:8787','X-Requested-With':'x'},body:new TextEncoder().encode('<svg onload=alert(1)>')}); ok(r.status===415,'SVG/teks ditolak (magic bytes)');
r = await call('/api/admin/media?scope=articles',{method:'POST',headers:{'Origin':'http://localhost:8787','X-Requested-With':'x'},body:png}); ok(r.status===400,'gambar publik tanpa alt ditolak');
r = await call('/'+key); ok(r.status===200 && r.headers.get('content-type')==='image/png','serve media publik');
r = await call('/media/articles/x/'+'0'.repeat(8)+'-0000-0000-0000-'+'0'.repeat(12)+'.png'); ok(r.status===404,'key tak tercatat → 404');
r = await post('/api/admin/articles/'+aid,{cover_key:key},'PUT'); ok(r.status===400||r.status===403,'sampul tanpa alt saat published ditolak');
r = await post('/api/admin/articles/'+aid,{cover_key:key,cover_alt:'Gambar uji'},'PUT'); ok(r.status===200,'sampul + alt ok');
r = await call('/articles/cara-bikin-kuis/'); t=await r.text(); ok(t.includes('width="2"')&&t.includes('og:image'),'gambar punya width/height + OG image');
r = await call('/api/admin/media/'+(await (await call('/api/admin/media')).json()).rows[0].id,{method:'DELETE',headers:{'Origin':'http://localhost:8787','X-Requested-With':'x'}}); ok(r.status===409,'media terpakai tidak bisa dihapus');
// event & settings & dashboard
r = await call('/api/public/event',{method:'POST',headers:{'Origin':'http://localhost:8787'},body:JSON.stringify({name:'app_launch',ref:'quiz-studio'})}); ok(r.status===204,'event agregat');
r = await call('/api/public/event',{method:'POST',headers:{'Origin':'http://localhost:8787'},body:JSON.stringify({name:'hack',ref:'x'})}); ok(r.status===400,'event di luar allowlist ditolak');
r = await call('/api/admin/analytics'); j=await r.json(); ok(j.totals.some(x=>x.name==='app_launch'),'analytics membaca event');
const visit = (body, ua='Mozilla/5.0') => w.fetch(Object.assign(new Request('http://localhost:8787/api/public/visit',{method:'POST',headers:{'Origin':'http://localhost:8787','User-Agent':ua},body:JSON.stringify(body)}),{cf:{country:'ID',region:'East Java',city:'Surabaya'}}), env, ctx);
r = await visit({p:'/',r:'www.google.co.id'}); ok(r.status===204,'kunjungan dicatat');
await visit({p:'/apps/',i:true}); await visit({p:'/',r:''}, 'Googlebot/2.1');
r = await visit({p:'/admin/'}); ok(r.status===400,'path admin tidak dihitung');
r = await call('/api/admin/traffic?days=7'); j=await r.json(); ok(j.total.views===2 && j.total.visits===1 && j.sources[0].source==='Google' && j.cities[0].city==='Surabaya' && j.series.length===7,'laporan traffic: sumber, lokasi, bot diabaikan');
r = await post('/api/admin/settings',{footer_tagline:'lebih mudah.'},'PUT'); ok(r.status===200,'simpan settings');
r = await call('/'); t=await r.text(); ok(t.includes('lebih mudah.'),'settings tampil di beranda');
r = await post('/api/admin/settings',{contact_email:'bukan-email'},'PUT'); ok(r.status===400,'email kontak invalid ditolak');
r = await call('/api/admin/dashboard'); j=await r.json(); ok(j.counts.articles.published>=1,'dashboard');
r = await call('/api/admin/meta'); j=await r.json(); ok(j.entities.length>=8,'meta entitas');
r = await call('/api/admin/articles?q=kuis&status=published'); j=await r.json(); ok(j.rows.length>=1,'list + filter');
r = await post('/api/admin/admin_users',{email:'Ed@Test.id',role:'editor',active:1}); ok(r.status===409||r.status===201,'admin_users create/dup');
r = await call('/api/admin/activity'); j=await r.json(); ok(j.total>3,'activity log tercatat');

const { handleAdmin } = await import(BUILD + '/worker/admin.js');
const ed = { email:'ed@test.id', role:'editor' };
const mk=(path,method,body)=>new Request('http://localhost:8787'+path,{method,headers:{'Content-Type':'application/json','Origin':'http://localhost:8787','X-Requested-With':'x'},body:body?JSON.stringify(body):undefined});

// ---- kontak: halaman, footer, formulir, keamanan ----
r = await call('/contact/'); t = await r.text();
ok(r.status===200 && t.includes('wa.me/6283180270019') && t.includes('t.me/rutusdev') && t.includes('instagram.com/rutusdev/') && t.includes('mailto:halo@rutusdev.com'), 'halaman Kontak menampilkan WhatsApp, Telegram, Instagram, Email');
ok(t.includes('id="cf"') && t.includes('name="website"') && t.includes('/contact.js') && t.includes('ContactPage'), 'halaman Kontak punya formulir + honeypot + skrip + JSON-LD ContactPage');
ok(!/ style=|<style/i.test(t.replace(/<script type="application\/ld\+json">.*?<\/script>/gs,'')), 'halaman Kontak tanpa style inline (CSP ketat)');
r = await call('/'); t = await r.text();
ok(t.includes('class="ft-ic"') && t.includes('class="ft-mail"') && t.includes('mailto:halo@rutusdev.com') && t.includes('halo@rutusdev.com'), 'footer menampilkan email dan kanal kontak');
ok(t.includes('"sameAs"') && t.includes('"contactPoint"'), 'JSON-LD Organization memuat sameAs + contactPoint');
const good = { name:'Budi Santoso', email:'Budi@Sekolah.sch.id', whatsapp:'+62 812 3456 7890', service:'kemitraan', message:'Kami ingin pelatihan untuk guru di sekolah kami.', website:'' };
r = await post('/api/public/contact', good); ok(r.status===201, 'kirim formulir valid → 201');
let m = db.prepare('SELECT * FROM contact_messages').all(); ok(m.length===1 && m[0].email==='budi@sekolah.sch.id' && m[0].service==='kemitraan', 'pesan tersimpan (email dinormalkan)');
r = await post('/api/public/contact', good); ok(r.status===201 && db.prepare('SELECT COUNT(*) n FROM contact_messages').get().n===1, 'kiriman ganda identik tidak disimpan dua kali');
r = await post('/api/public/contact', { ...good, website:'http://spam.example', message:'pesan lain yang cukup panjang' }); ok(r.status===201 && db.prepare('SELECT COUNT(*) n FROM contact_messages').get().n===1, 'honeypot terisi → pura-pura sukses, tidak disimpan');
r = await post('/api/public/contact', { ...good, email:'bukan-email', message:'x' }); j = await r.json(); ok(r.status===400 && j.fields.email && j.fields.message, 'validasi: email + pesan pendek ditolak');
r = await post('/api/public/contact', { ...good, service:'lapor-konten', email:'lapor@uji.id', page:'bukan', message:'berisi data pribadi murid' }); { const j = await r.json(); ok(r.status===400 && j.fields.page, 'laporan konten tanpa alamat halaman ditolak'); }
r = await post('/api/public/contact', { ...good, service:'lapor-konten', email:'lapor@uji.id', page:'https://edu.rutusdev.com/s/abcdef123456', message:'pendek' }); { const j = await r.json(); ok(r.status===400 && j.fields.message, 'laporan konten tanpa alasan cukup ditolak'); }
r = await post('/api/public/contact', { ...good, service:'lapor-konten', email:'lapor@uji.id', page:'https://edu.rutusdev.com/s/abcdef123456/?x=1', message:'berisi data pribadi murid' }); { const row = db.prepare("SELECT service, message FROM contact_messages WHERE email = 'lapor@uji.id'").get(); ok(r.status===201 && row.service==='lainnya' && row.message==='[Laporan konten] /s/abcdef123456 berisi data pribadi murid', 'laporan konten diterima dan ditandai dengan kode halaman'); }
{ const n0 = db.prepare('SELECT COUNT(*) n FROM contact_messages').get().n; r = await post('/api/public/contact', { ...good, service:'hapus-akun', email:'hapus@uji.id', message:'' }); const row = db.prepare("SELECT service, message FROM contact_messages WHERE email = 'hapus@uji.id'").get(); ok(r.status===201 && db.prepare('SELECT COUNT(*) n FROM contact_messages').get().n===n0+1 && row.service==='lainnya' && row.message.startsWith('[Hapus akun]'), 'permintaan hapus akun tanpa keterangan diterima dan ditandai'); }
r = await post('/api/public/contact', { ...good, service:'tidak-ada', email:'z@uji.id' }); j = await r.json(); ok(r.status===400 && j.fields.service, 'layanan di luar daftar tetap ditolak');
r = await post('/api/public/contact', { ...good, service:'; DROP TABLE x', message:'pesan lain lagi yang panjang' }); ok(r.status===400, 'layanan di luar allowlist ditolak');
r = await post('/api/public/contact', { ...good, message:'<script>alert(1)</script> halo dunia', email:'c@d.id' }); ok(r.status===201 && db.prepare("SELECT message FROM contact_messages WHERE email='c@d.id'").get().message.includes('<script>'), 'teks disimpan apa adanya (escape dilakukan saat tampil, bukan saat simpan)');
r = await call('/api/public/contact',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://evil.example'},body:JSON.stringify(good)}); ok(r.status===403, 'Origin asing ditolak (CSRF)');
r = await call('/api/public/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(good)}); ok(r.status===403, 'tanpa Origin ditolak');
r = await call('/api/public/contact',{method:'POST',headers:{'Content-Type':'text/plain','Origin':'http://localhost:8787'},body:JSON.stringify(good)}); ok(r.status===415, 'Content-Type bukan JSON ditolak');
r = await post('/api/public/contact', { ...good, message:'a'.repeat(9000) }); ok(r.status===413, 'payload > 8 KB ditolak');
{ const n0 = db.prepare('SELECT COUNT(*) n FROM contact_messages').get().n, dari = (ip, b) => call('/api/public/contact', { method:'POST', headers:{ 'Content-Type':'application/json', Origin:'http://localhost:8787', 'CF-Connecting-IP': ip }, body: JSON.stringify({ ...good, ...b }) }); let masuk = 0, i;
  for (i = 0; i < 20; i++) masuk += (await dari('10.9.9.9', { email:`b${i}@uji.id`, message:'Pesan berulang nomor ' + i })).status === 201 ? 1 : 0;
  ok(masuk === 15, 'kontak: satu alamat paling banyak 15 pesan per hari'); ok((await dari('10.9.9.8', { email:'lain@uji.id' })).status === 201, 'kontak: alamat lain tetap bisa mengirim'); ok((await dari('10.9.9.9', { email:'hapus2@uji.id', service:'hapus-akun', message:'' })).status === 201, 'kontak: permintaan hapus akun punya jatah sendiri');
  const isi = db.prepare("INSERT INTO contact_messages (id, name, email, service, message, created_at) VALUES (?, 'x', 'banjir@uji.id', 'lainnya', 'x', ?)"); for (i = 0; i < 200; i++) isi.run('banjir' + i, new Date().toISOString());
  ok((await dari('10.9.9.7', { email:'penuh@uji.id' })).status === 429, 'kontak: batas harian bersama tetap berlaku'); ok((await dari('10.9.9.7', { email:'hapus3@uji.id', service:'hapus-akun', message:'' })).status === 201, 'kontak: hapus akun dan laporan tetap diterima saat formulir umum penuh');
  db.prepare("DELETE FROM contact_messages WHERE email = 'banjir@uji.id' OR email LIKE '%@uji.id' AND created_at >= ? AND rowid > ?").run('2000', n0); }
r = await call('/api/public/contact'); ok(r.status===405, 'GET ke endpoint kontak → 405');
const prodEnv = { ...env, DEV_ADMIN_EMAIL: undefined, ALLOWED_ORIGIN:'https://edu.rutusdev.com' };
const prodPost = (e, b) => w.fetch(new Request('https://edu.rutusdev.com/api/public/contact',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://edu.rutusdev.com'},body:JSON.stringify(b)}), e, ctx);
r = await prodPost(prodEnv, { ...good, email:'p@q.id' }); ok(r.status===503, 'produksi tanpa Turnstile → fail-closed 503');
r = await w.fetch(new Request('https://edu.rutusdev.com/contact/'), prodEnv, ctx); t = await r.text(); ok(r.status===200 && !t.includes('id="cf"') && t.includes('wa.me/'), 'produksi tanpa Turnstile: formulir tersembunyi, kanal langsung tetap tampil');
const tsEnv = { ...prodEnv, TURNSTILE_SITE_KEY:'1x00000000000000000000AA', TURNSTILE_SECRET:'secret' };
const realFetch = globalThis.fetch; let verdict = false;
globalThis.fetch = async (u) => String(u).includes('turnstile') ? new Response(JSON.stringify({ success: verdict, hostname:'edu.rutusdev.com' })) : realFetch(u);
r = await prodPost(tsEnv, { ...good, email:'t1@q.id', token:'' }); ok(r.status===400 && (await r.json()).error==='captcha', 'Turnstile: tanpa token ditolak');
r = await prodPost(tsEnv, { ...good, email:'t2@q.id', token:'tok' }); ok(r.status===400, 'Turnstile: token tidak valid ditolak');
verdict = true; r = await prodPost(tsEnv, { ...good, email:'t3@q.id', token:'tok' }); ok(r.status===201, 'Turnstile: token valid diterima');
r = await w.fetch(new Request('https://edu.rutusdev.com/contact/'), tsEnv, ctx); t = await r.text(); ok(t.includes('cf-turnstile') && t.includes('1x00000000000000000000AA') && !t.includes('secret'), 'halaman memuat widget dengan site key, tanpa secret');
ok((r.headers.get('content-security-policy')||'').includes('frame-src https://challenges.cloudflare.com'), 'CSP /contact/ mengizinkan Turnstile');
r = await w.fetch(new Request('https://edu.rutusdev.com/about/'), tsEnv, ctx); ok((r.headers.get('content-security-policy')||'').includes("frame-src 'none'") && !(r.headers.get('content-security-policy')||'').includes('challenges'), 'CSP halaman lain tetap ketat');
globalThis.fetch = realFetch;
// admin inbox
r = await call('/api/admin/contact_messages'); j = await r.json(); ok(r.status===200 && j.total>=2, 'admin: daftar pesan masuk');
const mid = j.rows[0].id;
r = await post('/api/admin/contact_messages', { name:'x' }); ok(r.status===405, 'admin: pesan tidak bisa dibuat manual');
r = await post('/api/admin/contact_messages/'+mid, { state:'dibaca', note:'Sudah dibalas', message:'DITIMPA', name:'DITIMPA' }, 'PUT'); ok(r.status===200, 'admin: ubah status + catatan');
m = db.prepare('SELECT * FROM contact_messages WHERE id=?').get(mid); ok(m.state==='dibaca' && m.note==='Sudah dibalas' && m.message!=='DITIMPA' && m.name!=='DITIMPA', 'admin: isi pesan hanya-baca (tidak bisa ditimpa)');
r = await handleAdmin(mk('/api/admin/activity','GET'),env,ctx,ed,'/api/admin/activity'); ok(r.status===403, 'editor tidak boleh membaca log aktivitas');
r = await handleAdmin(mk('/api/admin/dashboard','GET'),env,ctx,ed,'/api/admin/dashboard'); { const d = await r.json(); ok(r.status===200 && d.activity.every(x => x.actor_email === ed.email), 'dasbor editor hanya memuat aktivitasnya sendiri'); }
r = await handleAdmin(mk('/api/admin/contact_messages','GET'),env,ctx,ed,'/api/admin/contact_messages'); ok(r.status===403, 'editor tidak boleh membaca pesan masuk (data pribadi)');
r = await post('/api/admin/settings',{contact_whatsapp:'abc'},'PUT'); ok(r.status===400, 'nomor WhatsApp invalid ditolak');
r = await post('/api/admin/settings',{contact_telegram:'https://t.me/x'},'PUT'); ok(r.status===400, 'Telegram harus username, bukan URL');
r = await post('/api/admin/settings',{contact_whatsapp:'0812 3456 789',contact_telegram:'@edu_guru'},'PUT'); ok(r.status===200, 'simpan kanal kontak');
r = await call('/contact/'); t = await r.text(); ok(t.includes('wa.me/628123456789') && t.includes('t.me/edu_guru'), 'nomor 08… dinormalkan ke 62…');
db.exec("UPDATE contact_messages SET created_at='2000-01-01T00:00:00.000Z'"); await w.scheduled({},env,ctx); ok(db.prepare('SELECT COUNT(*) n FROM contact_messages').get().n===0, 'cron menghapus pesan > 365 hari');
// SEO tambahan
r = await call('/favicon.ico'); ok(r.status===301, '/favicon.ico → 301 ke ikon');
r = await call('/articles/?page=1'); ok(r.status===301 && r.headers.get('location').endsWith('/articles/'), '?page=1 → 301 ke URL kanonis');
r = await call('/articles/?page=999'); ok(r.status===404, 'halaman di luar jangkauan → 404');
for (const q of ['1e999','1e21','2.5','-3','1001','0x2']) { r = await call('/guides/?page='+q); ok(r.status===301 && r.headers.get('location').endsWith('/guides/'), `?page=${q} → 301 ke halaman pertama, bukan 500`); }
r = await call('/articles/?page=1e999'); ok(r.status===301, '?page=1e999 di artikel → 301');
r = await call('/apps/?utm_source=x'); t = await r.text(); ok(r.status===200 && t.includes('rel="canonical" href="http://localhost:8787/apps/"'), 'parameter pelacakan: canonical tetap bersih');
r = await call('/sitemap.xml'); t = await r.text(); ok(t.includes('/contact/') && t.includes('/tools/quiz-studio/') || t.includes('/contact/'), 'sitemap memuat /contact/');
{ const dibuang = [], lama = globalThis.caches; globalThis.caches = { default: { ...lama.default, async delete(k){ dibuang.push(k.url); return true; } } };
  r = await post('/api/admin/articles', { title:'Akan Dihapus', slug:'akan-dihapus', status:'draft' }); const { id } = await r.json(); r = await call('/api/admin/articles/' + id, { method:'DELETE', headers:{ Origin:'http://localhost:8787', 'X-Requested-With':'x', 'Content-Type':'application/json' } }); await new Promise(x => setTimeout(x, 20));
  ok(r.status===200 && dibuang.includes('http://localhost:8787/articles/akan-dihapus/'), 'hapus artikel membuang alamatnya dari simpanan sementara', r.status); globalThis.caches = lama; }
r = await handleAdmin(mk('/api/admin/articles','POST',{title:'Draf Editor',slug:'draf-editor',status:'published'}),env,ctx,ed,'/api/admin/articles'); ok(r.status===403,'editor tidak boleh langsung publish');
r = await handleAdmin(mk('/api/admin/articles','POST',{title:'Draf Editor',slug:'draf-editor',status:'review'}),env,ctx,ed,'/api/admin/articles'); ok(r.status===201,'editor boleh simpan review');
r = await handleAdmin(mk('/api/admin/articles/'+aid,'PUT',{title:'Ubah'}),env,ctx,ed,'/api/admin/articles/'+aid); ok(r.status===403,'editor tidak boleh ubah konten terbit');
r = await handleAdmin(mk('/api/admin/articles/'+aid,'DELETE'),env,ctx,ed,'/api/admin/articles/'+aid); ok(r.status===403,'editor tidak boleh hapus');
r = await handleAdmin(mk('/api/admin/admin_users','GET'),env,ctx,ed,'/api/admin/admin_users'); ok(r.status===403,'editor tidak boleh kelola pengguna');
r = await handleAdmin(mk('/api/admin/settings','PUT',{hero_accent:'x'}),env,ctx,ed,'/api/admin/settings'); ok(r.status===403,'editor tidak boleh ubah settings');
r = await post('/api/admin/admin_users',{email:'New@Test.id',role:'editor',active:1}); if(r.status!==201) console.log(r.status, await r.clone().text()); ok(r.status===201,'admin_users create');
r = await call('/api/admin/admin_users/new%40test.id'); j=await r.json(); ok(j.email==='new@test.id','admin_users baca by email');

// ---- iklan: default mati, kepatuhan, CSP nonce, jalur adsense/sponsor/script, ads.txt, persetujuan ----
{
  const cspOf = (x) => x.headers.get('content-security-policy') || '';
  const para = (i) => `Paragraf ${i} menjelaskan langkah pembelajaran yang praktis untuk guru di kelas, lengkap dengan contoh nyata dan catatan penyesuaian sesuai kebutuhan murid di sekolah.`;
  let long = ''; for (let i = 1; i <= 16; i++) long += (i % 4 === 1 ? `## Bagian ${i}\n\n` : '') + para(i) + '\n\n';
  r = await post('/api/admin/articles', { title:'Panduan Panjang', slug:'panduan-panjang', excerpt:'Ringkas.', body_md:long, status:'published', category_id:'cat-asesmen' }); ok(r.status===201, 'iklan: artikel panjang dibuat');
  const unit = (o) => post('/api/admin/ad_units', { ad_size:'persegi', enabled:1, ...o });
  const edit = (id, o) => post('/api/admin/ad_units/'+id, o, 'PUT');
  const page = async (p) => { const x = await call(p); return { x, t: await x.text() }; };

  let g = await page('/articles/panduan-panjang/');
  ok(g.x.status===200 && !g.t.includes('adslot') && !g.t.includes('google-adsense-account') && !cspOf(g.x).includes('strict-dynamic'), 'iklan: default MATI (tanpa slot, tanpa meta, CSP ketat)');
  r = await call('/ads.txt'); ok(r.status===404, 'ads.txt: 404 sebelum ada penerbit/penjual');
  r = await post('/api/admin/settings', { adsense_client:'bukan-id' }, 'PUT'); ok(r.status===400, 'ID penerbit tidak valid ditolak');
  r = await post('/api/admin/settings', { ads_txt_extra:'ini bukan baris ads.txt' }, 'PUT'); ok(r.status===400, 'baris ads.txt tidak valid ditolak');
  r = await post('/api/admin/settings', { ads_script_hosts:'https://x.com/a' }, 'PUT'); ok(r.status===400, 'host skrip harus nama host saja');
  r = await post('/api/admin/settings', { ads_enabled:'mungkin' }, 'PUT'); ok(r.status===400, 'saklar iklan hanya mati/aktif');
  r = await unit({ name:'AdSense awal', placement:'konten-awal', provider:'adsense', adsense_slot:'1234567890' }); ok(r.status===400, 'slot AdSense aktif ditolak sebelum ID penerbit diisi');
  r = await post('/api/admin/settings', { adsense_client:'pub-1234567890123456', ads_txt_extra:'example-ads.com, 12345, RESELLER, abcdef123456' }, 'PUT'); ok(r.status===200, 'simpan ID penerbit + ads.txt tambahan');
  g = await page('/articles/panduan-panjang/'); ok(g.t.includes('name="google-adsense-account" content="ca-pub-1234567890123456"') && !g.t.includes('adslot'), 'meta verifikasi AdSense terpasang, iklan belum tayang');
  r = await call('/ads.txt'); t = await r.text(); ok(r.status===200 && t.includes('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0') && t.includes('example-ads.com, 12345, RESELLER'), 'ads.txt: baris Google otomatis + baris tambahan');

  r = await unit({ name:'AdSense awal', placement:'konten-awal', provider:'adsense', adsense_slot:'12ab' }); ok(r.status===400, 'ID unit AdSense harus angka');
  r = await unit({ name:'AdSense awal', placement:'konten-awal', provider:'adsense', adsense_slot:'1234567890', ad_format:'in-article' }); j = await r.json(); ok(r.status===201, 'slot AdSense konten-awal dibuat'); const uA = j.id;
  g = await page('/articles/panduan-panjang/'); ok(!g.t.includes('adslot'), 'slot aktif tapi saklar utama mati → tidak tayang');
  r = await post('/api/admin/settings', { ads_enabled:'aktif' }, 'PUT'); ok(r.status===200, 'saklar utama iklan aktif');
  g = await page('/articles/panduan-panjang/');
  const nonce = (cspOf(g.x).match(/'nonce-([A-Za-z0-9+/=]+)'/) || [])[1];
  ok(g.t.includes('class="adsbygoogle"') && g.t.includes('data-ad-slot="1234567890"') && g.t.includes('data-ad-layout="in-article"') && g.t.includes('class="adlbl">Iklan<'), 'artikel panjang: slot AdSense + label "Iklan"');
  ok(nonce && g.t.includes('nonce="'+nonce+'"') && !g.t.includes('%%NONCE%%') && cspOf(g.x).includes("'strict-dynamic'"), 'CSP iklan: nonce per respons dipasang di semua skrip + strict-dynamic');
  ok(!g.x.headers.has('x-rd-ads') && !g.x.headers.has('content-length'), 'penanda internal X-Rd-Ads tidak bocor');
  ok(g.t.includes('src="/ads.js?v=1"') && g.t.includes('data-ads-prefs') && g.t.includes('data-gate="1"'), 'ads.js + tombol Preferensi iklan + slot menunggu persetujuan');
  const g2 = await page('/articles/panduan-panjang/'); const n2 = (cspOf(g2.x).match(/'nonce-([A-Za-z0-9+/=]+)'/) || [])[1]; ok(n2 && n2 !== nonce, 'nonce berbeda di tiap respons');
  const ord = g.t.indexOf('class="adslot'), h1 = g.t.indexOf('<h1'); ok(ord > h1 && g.t.indexOf('Paragraf 2') < ord, 'slot disisipkan setelah paragraf pembuka, bukan di atas judul');
  g = await page('/articles/cara-bikin-kuis/'); ok(!g.t.includes('adslot') && !cspOf(g.x).includes('strict-dynamic'), 'artikel tipis (<300 kata): tanpa iklan, CSP tetap ketat');
  for (const p of ['/contact/','/about/','/privacy/','/search/?q=kuis','/apps/','/']) { g = await page(p); ok(!g.t.includes('adslot') && !cspOf(g.x).includes('strict-dynamic'), 'tanpa iklan & CSP ketat: '+p); }
  g = await page('/privacy/'); ok(g.t.includes('id="iklan"') && g.t.includes('adssettings.google.com') && g.t.includes('partner-sites') && g.t.includes('Preferensi iklan'), 'privasi: bagian iklan/cookie pihak ketiga + opt-out Google');
  r = await call('/tools/quiz-studio/'); ok(!(await r.text()).includes('adsbygoogle'), 'alat guru tidak memuat iklan');

  // jalur script
  r = await unit({ name:'Jaringan X', placement:'konten-tengah', provider:'script', network_name:'Jaringan X', script_src:'https://ads.example.net/invoke.js', global_name:'atOptions', global_json:'{"key":"abc","format":"iframe","height":250,"width":300}' }); ok(r.status===400, 'jalur script: host belum diizinkan → ditolak');
  r = await post('/api/admin/settings', { ads_script_hosts:'ads.example.net' }, 'PUT'); ok(r.status===200, 'host skrip diizinkan');
  for (const bad of ['window','document','__proto__','1abc','a-b']) { r = await unit({ name:'x', placement:'konten-tengah', provider:'script', network_name:'N', script_src:'https://ads.example.net/i.js', global_name:bad }); ok(r.status===400, 'nama global dilarang: '+bad); }
  r = await unit({ name:'x', placement:'konten-tengah', provider:'script', network_name:'N', script_src:'http://ads.example.net/i.js' }); ok(r.status===400, 'skrip http:// ditolak');
  r = await unit({ name:'x', placement:'konten-tengah', provider:'script', network_name:'N', script_src:'https://evil.example/i.js' }); ok(r.status===400, 'host di luar daftar ditolak');
  r = await unit({ name:'Jaringan X', placement:'konten-tengah', provider:'script', network_name:'Jaringan X', network_privacy_url:'https://ads.example.net/privacy', script_src:'https://ads.example.net/invoke.js', global_name:'atOptions', global_json:'{"key":"abc","format":"iframe","height":250,"width":300}' }); ok(r.status===201, 'slot script dibuat'); const uS = (await r.json()).id;
  // jalur sponsor
  r = await unit({ name:'Sponsor', placement:'konten-akhir', provider:'sponsor', sponsor_name:'Toko Buku', image_key:key, image_alt:'Spanduk Toko Buku', link_url:'javascript:alert(1)' }); ok(r.status===400, 'tautan sponsor non-https ditolak');
  r = await unit({ name:'Sponsor', placement:'konten-akhir', provider:'sponsor', sponsor_name:'Toko Buku', image_key:key, link_url:'https://tokobuku.example/' }); ok(r.status===400, 'sponsor tanpa teks alternatif ditolak');
  r = await unit({ name:'Sponsor', placement:'konten-akhir', provider:'sponsor', sponsor_name:'Toko Buku', image_key:key, image_alt:'Spanduk Toko Buku', link_url:'https://tokobuku.example/' }); ok(r.status===201, 'slot sponsor dibuat'); const uP = (await r.json()).id;
  g = await page('/articles/panduan-panjang/'); const cnt = (g.t.match(/<aside class="adslot/g) || []).length;
  ok(cnt===3 && g.t.includes('data-ad="script"') && g.t.includes('data-src="https://ads.example.net/invoke.js"') && g.t.includes('data-gvar="atOptions"') && g.t.includes('data-gjson="{&quot;key&quot;:&quot;abc&quot;'), 'tiga jalur tayang bersamaan (adsense, script, sponsor) dalam batas 3 slot/halaman');
  ok(g.t.includes('rel="sponsored noopener noreferrer"') && g.t.includes('Bersponsor') && g.t.includes('data-ev="ad_sponsor_click"') && /<img src="\/media\/[^"]+" alt="Spanduk Toko Buku" width="2" height="2"/.test(g.t), 'sponsor: label, rel=sponsored, gambar berdimensi, analitik klik');
  { const iA = g.t.indexOf('data-ad="adsense"'), iS = g.t.indexOf('data-ad="script"'), iP = g.t.indexOf('data-ad="sponsor"'), iEnd = g.t.indexOf('</article>'); ok(iA < iS && iS < iEnd && iEnd < iP, 'urutan: awal → tengah → (akhir artikel) → sponsor setelah konten'); }
  g = await page('/privacy/'); ok(g.t.includes('Jaringan X') && g.t.includes('ads.example.net/privacy') && g.t.includes('Google (AdSense)'), 'privasi mendaftar jaringan iklan yang benar-benar dipakai');
  r = await post('/api/admin/settings', { ads_consent:'google' }, 'PUT'); g = await page('/articles/panduan-panjang/'); ok(g.t.includes('data-ad="adsense" data-client="ca-pub-1234567890123456" data-gate="0"') && g.t.includes('data-ad="script"') && /data-ad="script" data-gate="1"/.test(g.t), 'mode google: AdSense tanpa gerbang, jaringan lain tetap menunggu persetujuan');
  r = await post('/api/admin/settings', { ads_consent:'otomatis' }, 'PUT'); ok(r.status===200, 'mode persetujuan otomatis tersimpan'); g = await page('/articles/panduan-panjang/'); ok(g.t.includes('data-ad="adsense" data-client="ca-pub-1234567890123456" data-gate="2"'), 'mode otomatis: AdSense menunggu keputusan wilayah');
  g = await page('/privacy/'); ok(g.t.includes('Wilayah Ekonomi Eropa'), 'privasi menjelaskan mode otomatis');
  r = await call('/api/public/region'); j = await r.json(); ok(r.status===200 && j.eea===false && r.headers.get('cache-control').includes('no-store'), 'endpoint wilayah: tanpa data negara → gerbang situs, tidak di-cache');
  { const eeaReq = new Request('http://localhost:8787/api/public/region'); Object.defineProperty(eeaReq, 'cf', { value: { country: 'DE' } }); r = await w.fetch(eeaReq, env, ctx); j = await r.json(); ok(j.eea===true, 'endpoint wilayah: DE → EEA'); const idReq = new Request('http://localhost:8787/api/public/region'); Object.defineProperty(idReq, 'cf', { value: { country: 'ID' } }); j = await (await w.fetch(idReq, env, ctx)).json(); ok(j.eea===false, 'endpoint wilayah: ID → bukan EEA'); }
  await post('/api/admin/settings', { ads_consent:'sendiri' }, 'PUT');
  // hanya sponsor → tanpa skrip & CSP tetap ketat
  await edit(uA, { enabled:0 }); await edit(uS, { enabled:0 });
  g = await page('/articles/panduan-panjang/'); ok(g.t.includes('data-ad="sponsor"') && !g.t.includes('/ads.js') && !g.t.includes('nonce=') && !cspOf(g.x).includes('strict-dynamic') && !g.t.includes('data-ads-prefs'), 'hanya sponsor: tanpa skrip pihak ketiga, CSP tetap ketat, tanpa spanduk persetujuan');
  // daftar
  for (let i = 0; i < 10; i++) db.prepare("INSERT INTO articles (id,title,slug,excerpt,body_md,status,published_at) VALUES (?,?,?,?,?,'published',?)").run('ad-'+i,'Artikel Daftar '+i,'artikel-daftar-'+i,'Ringkasan '+i,'Isi singkat.', new Date(Date.now()-i*1000).toISOString());
  r = await unit({ name:'Daftar', placement:'daftar', provider:'sponsor', sponsor_name:'Toko Buku', image_key:key, image_alt:'Spanduk Toko Buku', link_url:'https://tokobuku.example/' }); ok(r.status===201, 'slot daftar dibuat');
  g = await page('/articles/'); { const k = g.t.indexOf('ad-daftar'); ok(k > g.t.indexOf('Artikel Daftar 1') && k < g.t.indexOf('Artikel Daftar 8') && (g.t.match(/<article class="post"/g) || []).length >= 9, 'daftar ≥ 9 item: slot disisipkan di antara kartu (setelah kartu ke-6)'); }
  // kontrol akses + pengamanan
  r = await handleAdmin(mk('/api/admin/ad_units','GET'),env,ctx,ed,'/api/admin/ad_units'); ok(r.status===403, 'editor tidak boleh mengelola slot iklan');
  r = await unit({ name:'Salah', placement:'header', provider:'adsense' }); ok(r.status===400, 'penempatan di luar daftar ditolak');
  r = await unit({ name:'Salah', placement:'konten-awal', provider:'x' }); ok(r.status===400, 'penyedia di luar daftar ditolak');
  await post('/api/admin/settings', { ads_enabled:'mati' }, 'PUT'); g = await page('/articles/panduan-panjang/'); ok(!g.t.includes('adslot') && !cspOf(g.x).includes('strict-dynamic'), 'saklar utama mati → semua slot hilang, CSP kembali ketat');
  // halaman kebijakan + robots + sitemap
  for (const p of ['/terms/','/editorial/']) { r = await call(p); t = await r.text(); ok(r.status===200 && t.includes('<h1') && t.includes('canonical'), 'halaman '+p); }
  r = await call('/robots.txt'); t = await r.text(); ok(t.includes('User-agent: Mediapartners-Google') && t.includes('Disallow: /admin/'), 'robots: perayap AdSense diizinkan, admin tetap tertutup');
  r = await call('/sitemap.xml'); t = await r.text(); ok(t.includes('/terms/') && t.includes('/editorial/'), 'sitemap memuat /terms/ dan /editorial/');
}
{
  let r, j;
  r = await call('/api/admin/sadira/summary'); j = await r.json(); ok(r.status===200 && j.configured===false, 'SADIRA PRO: belum dikonfigurasi → configured false');
  const sEnv = { ...env, SADIRA_DB_URL:'https://abcdefghijklmnopqrst.supabase.co', SADIRA_DB_SECRET:'sb_secret_abcdefghijklmnopqrstuvwxyz' };
  const sCall = (path, init={}) => w.fetch(new Request('http://localhost:8787'+path, init), sEnv, ctx);
  const sPost = (body) => sCall('/api/admin/sadira', { method:'POST', headers:{'Content-Type':'application/json','Origin':'http://localhost:8787','X-Requested-With':'x'}, body:JSON.stringify(body) });
  const realFetch2 = globalThis.fetch; const sent = [];
  globalThis.fetch = async (u, init) => {
    if (!String(u).startsWith('https://abcdefghijklmnopqrst.supabase.co/')) return realFetch2(u, init);
    const b = JSON.parse(init.body); sent.push({ u:String(u), h:init.headers, b });
    if (b.p_action === 'summary') return new Response(JSON.stringify({ pending: 2, oldest_pending_at: '2026-12-15T00:00:00Z' }), { status:200 });
    if (b.p_action === 'class_save') return new Response(JSON.stringify({ code:'P0001', message:'Kelas tidak ditemukan pada sekolah tersebut.' }), { status:400 });
    if (b.p_action === 'school_save') return new Response(JSON.stringify({ code:'23505', message:'duplicate key value violates unique constraint "schools_school_code_key"' }), { status:409 });
    return new Response(JSON.stringify({ ok:true }), { status:200 });
  };
  r = await sCall('/api/admin/sadira/summary'); j = await r.json();
  ok(r.status===200 && j.configured && j.pending===2, 'SADIRA PRO: ringkasan pendaftar');
  ok(sent[0].u.endsWith('/rest/v1/rpc/server_admin') && sent[0].h.apikey.startsWith('sb_secret_') && !sent[0].h.Authorization && sent[0].b.p_actor_email==='dev@test.id', 'SADIRA PRO: kunci server + email admin dari Access dikirim');
  r = await sCall('/api/admin/sadira', { method:'POST', headers:{'Content-Type':'application/json'}, body:'{}' }); ok(r.status===403, 'SADIRA PRO: POST tanpa Origin → 403 (CSRF)');
  r = await sPost({ action:'drop_all', args:{} }); ok(r.status===400, 'SADIRA PRO: aksi di luar daftar ditolak');
  r = await sPost({ action:'review_registration', args:{ registration_id:'bukan-uuid', decision:'approve' } }); ok(r.status===400, 'SADIRA PRO: UUID tidak valid ditolak sebelum ke database');
  r = await sPost({ action:'review_registration', args:{ registration_id:'11111111-1111-4111-8111-111111111111', decision:'approve', school_id:'22222222-2222-4222-8222-222222222222', class_ids:[] } }); ok(r.status===400, 'SADIRA PRO: setujui tanpa kelas ditolak');
  const before = sent.length;
  r = await sPost({ action:'review_registration', args:{ registration_id:'11111111-1111-4111-8111-111111111111', decision:'approve', school_id:'22222222-2222-4222-8222-222222222222', class_ids:['33333333-3333-4333-8333-333333333333'], note:' ok ', extra:'x' } });
  ok(r.status===200 && sent.length===before+1 && !('extra' in sent.at(-1).b.p_args) && sent.at(-1).b.p_args.note==='ok', 'SADIRA PRO: setujui → argumen dibersihkan');
  const logged = db.prepare("SELECT actor_email, action, entity_id FROM activity_logs WHERE entity_type='sadira_pro' ORDER BY created_at DESC LIMIT 1").get();
  ok(logged && logged.action==='sadira:review_registration' && logged.entity_id==='11111111-1111-4111-8111-111111111111', 'SADIRA PRO: aksi tercatat di log aktivitas');
  r = await sPost({ action:'class_save', args:{ school_id:'22222222-2222-4222-8222-222222222222', class_name:'VI A', academic_year:'2026/2027', status:'active' } }); j = await r.json();
  ok(r.status===400 && j.detail==='Kelas tidak ditemukan pada sekolah tersebut.', 'SADIRA PRO: pesan validasi database diteruskan');
  r = await sPost({ action:'school_save', args:{ name:'SD Satu', school_code:'sd-1', status:'active' } }); j = await r.json();
  ok(r.status===400 && !j.detail.includes('constraint') && sent.at(-1).b.p_args.school_code==='SD-1', 'SADIRA PRO: galat teknis disamarkan, kode sekolah dinormalkan');
  r = await sPost({ action:'purge_old_data', args:{ days: 1 } }); ok(r.status===400, 'SADIRA PRO: retensi < 7 hari ditolak');
  r = await sPost({ action:'payment_confirm', args:{ order_id:'44444444-4444-4444-8444-444444444444' } }); ok(r.status===400, 'SADIRA PRO: konfirmasi bayar tanpa nominal ditolak');
  r = await sPost({ action:'payment_confirm', args:{ order_id:'44444444-4444-4444-8444-444444444444', expected_total:'100123' } }); ok(r.status===400, 'SADIRA PRO: nominal harus bilangan bulat');
  r = await sPost({ action:'payment_confirm', args:{ order_id:'44444444-4444-4444-8444-444444444444', expected_total:100123, note:'mutasi cocok' } });
  ok(r.status===200 && sent.at(-1).b.p_action==='payment_confirm' && sent.at(-1).b.p_args.expected_total===100123, 'SADIRA PRO: konfirmasi bayar meneruskan nominal yang dicocokkan');
  const plog = db.prepare("SELECT action, entity_id FROM activity_logs WHERE entity_type='sadira_pro' ORDER BY created_at DESC, rowid DESC LIMIT 1").get();
  ok(plog && plog.action==='sadira:payment_confirm' && plog.entity_id==='44444444-4444-4444-8444-444444444444', 'SADIRA PRO: konfirmasi bayar tercatat dengan ID tagihan');
  r = await sPost({ action:'payment_reject', args:{ order_id:'44444444-4444-4444-8444-444444444444', note:'' } }); ok(r.status===400, 'SADIRA PRO: tolak bayar wajib alasan');
  r = await sPost({ action:'grant_credit', args:{ school_id:'22222222-2222-4222-8222-222222222222', quantity:1, grant_key:'pendek', note:'uji' } }); ok(r.status===400, 'SADIRA PRO: kuota manual tanpa kunci idempoten ditolak');
  r = await sPost({ action:'grant_credit', args:{ school_id:'22222222-2222-4222-8222-222222222222', quantity:101, grant_key:'grant-key-00000001', note:'uji' } }); ok(r.status===400, 'SADIRA PRO: kuota manual > 100 ditolak');
  r = await sPost({ action:'grant_credit', args:{ school_id:'22222222-2222-4222-8222-222222222222', quantity:2, grant_key:'grant-key-00000001', note:'kompensasi' } });
  ok(r.status===200 && sent.at(-1).b.p_args.grant_key==='grant-key-00000001', 'SADIRA PRO: kuota manual meneruskan kunci idempoten');
  globalThis.fetch = realFetch2;
}
console.log(fail? `\n${fail} GAGAL`:'\nSEMUA LULUS'); process.exit(fail?1:0);
