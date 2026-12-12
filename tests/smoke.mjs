// Uji asap Worker: migrasi SQLite nyata + D1/R2 tiruan. Mencakup SSR, SEO, keamanan admin (401/CSRF/peran), upload, redirect slug, cron.
import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import { fileURLToPath } from 'node:url';
const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
for (const f of ['0001_init','0002_seed_awal','0006_kontak']) db.exec(fs.readFileSync(`${MIG}/${f}.sql`,'utf8'));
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
r = await call('/apps'); ok(r.status===301, '/apps → 301 trailing slash');
r = await call('/apps/'); t = await r.text(); ok(r.status===200 && t.includes('Quiz Studio') && t.includes('Segera hadir'), 'katalog');
r = await call('/apps/quiz-studio/'); t = await r.text(); ok(r.status===200 && t.includes('SoftwareApplication') && t.includes('/tools/quiz-studio/') && t.includes('<title>Quiz Studio'), 'detail aplikasi + JSON-LD + CTA');
r = await call('/apps/tidak-ada/'); ok(r.status===404, 'slug hilang → 404');
r = await call('/teacher-tools/'); t = await r.text(); ok(r.status===200 && t.includes('Lesson Planner') && t.includes('Assessment Studio'), 'pilar teacher-tools');
r = await call('/development/'); ok(r.status===200, 'pilar development');
for (const p of ['/learn/','/articles/','/guides/','/about/','/contact/','/privacy/','/category/asesmen/','/search/?q=kuis']) { r = await call(p); ok(r.status===200, 'GET '+p+' → '+r.status); }
r = await call('/search/?q=kuis'); t = await r.text(); ok(t.includes('Quiz Studio') && t.includes('noindex'), 'pencarian menemukan + noindex');
r = await call('/sitemap.xml'); t = await r.text(); ok(t.includes('/apps/lesson-planner/') && !t.includes('/search') && !t.includes('/admin'), 'sitemap');
r = await call('/robots.txt'); t = await r.text(); ok(t.includes('Disallow: /admin/') && t.includes('Sitemap:'), 'robots');

// admin
r = await call('/api/admin/me'); ok(r.status===200, 'admin me (dev)');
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
r = await post('/api/public/contact', { ...good, service:'; DROP TABLE x', message:'pesan lain lagi yang panjang' }); ok(r.status===400, 'layanan di luar allowlist ditolak');
r = await post('/api/public/contact', { ...good, message:'<script>alert(1)</script> halo dunia', email:'c@d.id' }); ok(r.status===201 && db.prepare("SELECT message FROM contact_messages WHERE email='c@d.id'").get().message.includes('<script>'), 'teks disimpan apa adanya (escape dilakukan saat tampil, bukan saat simpan)');
r = await call('/api/public/contact',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://evil.example'},body:JSON.stringify(good)}); ok(r.status===403, 'Origin asing ditolak (CSRF)');
r = await call('/api/public/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(good)}); ok(r.status===403, 'tanpa Origin ditolak');
r = await call('/api/public/contact',{method:'POST',headers:{'Content-Type':'text/plain','Origin':'http://localhost:8787'},body:JSON.stringify(good)}); ok(r.status===415, 'Content-Type bukan JSON ditolak');
r = await post('/api/public/contact', { ...good, message:'a'.repeat(9000) }); ok(r.status===413, 'payload > 8 KB ditolak');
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
r = await call('/apps/?utm_source=x'); t = await r.text(); ok(r.status===200 && t.includes('rel="canonical" href="http://localhost:8787/apps/"'), 'parameter pelacakan: canonical tetap bersih');
r = await call('/sitemap.xml'); t = await r.text(); ok(t.includes('/contact/') && t.includes('/tools/quiz-studio/') || t.includes('/contact/'), 'sitemap memuat /contact/');
r = await handleAdmin(mk('/api/admin/articles','POST',{title:'Draf Editor',slug:'draf-editor',status:'published'}),env,ctx,ed,'/api/admin/articles'); ok(r.status===403,'editor tidak boleh langsung publish');
r = await handleAdmin(mk('/api/admin/articles','POST',{title:'Draf Editor',slug:'draf-editor',status:'review'}),env,ctx,ed,'/api/admin/articles'); ok(r.status===201,'editor boleh simpan review');
r = await handleAdmin(mk('/api/admin/articles/'+aid,'PUT',{title:'Ubah'}),env,ctx,ed,'/api/admin/articles/'+aid); ok(r.status===403,'editor tidak boleh ubah konten terbit');
r = await handleAdmin(mk('/api/admin/articles/'+aid,'DELETE'),env,ctx,ed,'/api/admin/articles/'+aid); ok(r.status===403,'editor tidak boleh hapus');
r = await handleAdmin(mk('/api/admin/admin_users','GET'),env,ctx,ed,'/api/admin/admin_users'); ok(r.status===403,'editor tidak boleh kelola pengguna');
r = await handleAdmin(mk('/api/admin/settings','PUT',{hero_accent:'x'}),env,ctx,ed,'/api/admin/settings'); ok(r.status===403,'editor tidak boleh ubah settings');
r = await post('/api/admin/admin_users',{email:'New@Test.id',role:'editor',active:1}); if(r.status!==201) console.log(r.status, await r.clone().text()); ok(r.status===201,'admin_users create');
r = await call('/api/admin/admin_users/new%40test.id'); j=await r.json(); ok(j.email==='new@test.id','admin_users baca by email');
console.log(fail? `\n${fail} GAGAL`:'\nSEMUA LULUS'); process.exit(fail?1:0);
