import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, apiJson, tgl, ukuran, type Ent } from './lib';
import { Skeleton } from './Skel';
import { FloatingSheet } from '../perangkat-ajar/workflow/FloatingSheet';
import { metaJenis, JENIS, normal, urutJenis } from './templateWarna';
import type { Tpl } from './templateTurunan';
import { NAMA_KONSEP, type KonsepSlide } from '../perangkat-ajar/materi/utils/konsepSlide';
import { isApp } from '../lib/appMode';

type Item = {
  id: string; app: string; app_name: string; unit: string; title: string; summary: string; subject: string; level: string; grade: string; phase: string; topic: string;
  tags: string; license: 'pakai' | 'adaptasi' | 'pribadi'; license_name: string; n: number; uses: number; favs: number; version: number; published_at: string | null;
  author: string; author_school: string; source_item: string | null; preview?: { t: string; o?: string[] }[];
  status?: string; reason?: string; pkg_bytes?: number; reports?: number; updated_at?: string;
};
type Access = { active: boolean; trial: boolean; apps: string[]; enabled: boolean; items: number; items_max: number; uses_month: number; uses_month_max: number | null; pkg_kb: number; publish_day: number };
type Me = { author: { name: string; school: string; bio: string; slug: string; status: string } | null; items: Item[]; favorites: string[]; access: Access };

const APPS: [string, string][] = [['', 'Semua aplikasi'], ['quiz-studio', 'Quiz Studio'], ['worksheet-studio', 'Worksheet Studio'], ['learning-media-studio', 'Learning Media Studio']];
const LEVELS = ['', 'SD', 'SMP', 'SMA', 'SMK', 'PAUD', 'Umum'];
const SUBJECTS = ['Bahasa Indonesia', 'Bahasa Inggris', 'Matematika', 'IPA', 'IPS', 'IPAS', 'Informatika', 'PPKn', 'Pendidikan Agama', 'Seni Budaya', 'PJOK', 'Fisika', 'Kimia', 'Biologi', 'Ekonomi', 'Sejarah', 'Geografi', 'Sosiologi', 'Bahasa Daerah'];
const STATUS: Record<string, [string, string]> = {
  pending: ['Menunggu tinjauan', 'bg-amber-50 text-amber-900 border-amber-200'], published: ['Terbit', 'bg-sky-50 text-sky-900 border-sky-200'],
  rejected: ['Ditolak', 'bg-red-50 text-red-900 border-red-200'], withdrawn: ['Ditarik', 'bg-neutral-100 text-neutral-800 border-neutral-300'], removed: ['Diturunkan admin', 'bg-red-50 text-red-900 border-red-200'],
};
const REASONS: [string, string][] = [['hak_cipta', 'Melanggar hak cipta'], ['tidak_pantas', 'Isi tidak pantas'], ['salah_isi', 'Isi atau kunci keliru'], ['data_pribadi', 'Memuat data pribadi'], ['spam', 'Spam atau promosi'], ['lain', 'Alasan lain']];
const SLIDE = 'learning-media-studio';
const IMPOR = 'edu.pustaka.impor';
type View = 'template' | 'jelajah' | 'favorit' | 'saya' | 'profil';
const TPL_IMPOR = 'edu.template.impor';
const LKPD_AWAL: [number, string, string, string][] = [
  [1, 'Mengenal Ekosistem di Sekitar Kita', 'SD', 'Memasangkan, mengelompokkan, dan refleksi sederhana.'],
  [2, 'Pengaruh Cahaya terhadap Pertumbuhan Tanaman', 'SMP', 'Hipotesis, variabel, tabel pengamatan, kesimpulan.'],
  [3, 'Dampak Kendaraan Listrik', 'SMA', 'Analisis sumber, argumen, dan rekomendasi berbasis bukti.'],
  [4, 'Job Sheet: Pemeriksaan Sistem Penerangan', 'SMK', 'Langkah terkunci bertahap, checklist K3, tabel hasil, foto bukti.'],
];

function Chip({ children, cls = '', app }: { children: ReactNode; cls?: string; app?: string }) {
  const m = app ? metaJenis(app) : null;
  return <span style={m ? { background: m.bg, color: m.tx, borderColor: m.bd } : undefined} className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${m ? '' : cls || 'bg-[#f4f1ee] text-neutral-800 border-[#e5e0da]'}`}>{children}</span>;
}
const aksen = (app: string) => ({ borderLeft: `6px solid ${metaJenis(app).bd}` });

function Card({ it, fav, onOpen }: { it: Item; fav: boolean; onOpen: () => void }) {
  return (
    <li className="rt-card p-4 flex flex-col gap-2 min-w-0" style={aksen(it.app)}>
      <div className="flex flex-wrap gap-1.5"><Chip app={it.app}>{it.app_name}</Chip><Chip>{it.license_name}</Chip>{fav && <Chip cls="bg-sky-50 text-sky-900 border-sky-200">Favorit</Chip>}</div>
      <h3 className="text-base font-semibold break-words">{it.title}</h3>
      <p className="text-sm text-neutral-700 break-words">{it.subject} · {it.level}{it.grade ? ` · Kelas ${it.grade}` : ''} · {it.n} {it.unit}</p>
      {it.summary && <p className="text-sm text-neutral-700 break-words line-clamp-3">{it.summary}</p>}
      <p className="text-xs text-neutral-600 break-words">oleh {it.author}{it.author_school ? `, ${it.author_school}` : ''} · dipakai {it.uses} kali</p>
      <div className="mt-auto pt-1"><button type="button" className="rt-btn rt-btn-sm" onClick={onOpen}>Pratinjau</button></div>
    </li>
  );
}

function Detail({ id, me, close, use, toggleFav, reload }: { id: string; me: Me; close: () => void; use: (it: Item) => void; toggleFav: (id: string, on: boolean) => Promise<void>; reload: () => void }) {
  const [it, setIt] = useState<Item | null | undefined>(undefined);
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(null);
  const [rep, setRep] = useState(false), [why, setWhy] = useState('hak_cipta'), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    const own = me.items.find(x => x.id === id);
    fetch('/api/edu/lib/items/' + id).then(r => r.ok ? r.json() : null).then(d => setIt(d?.item || own || null)).catch(() => setIt(own || null));
  }, [id, me.items]);
  const ac = me.access, fav = me.favorites.includes(id), mine = me.items.some(x => x.id === id);
  const canUse = !!it && it.license !== 'pribadi' && ac.active && ac.apps.includes(it.app);
  const why2 = !it ? '' : it.license === 'pribadi' ? 'Karya ini berlisensi Khusus pembuat dan tidak bisa dipakai ulang.' : !ac.active ? 'Memakai karya membutuhkan paket PRO aktif.' : !ac.apps.includes(it.app) ? `Hak akses Anda belum mencakup ${it.app_name}.` : ac.uses_month_max !== null && ac.uses_month >= ac.uses_month_max ? `Kuota PRO Gratis ${ac.uses_month_max} karya bulan ini sudah terpakai; karya yang pernah dipakai tetap bisa diunduh ulang.` : '';
  return (
    <FloatingSheet open title={it ? it.title : 'Pustaka Guru'} subtitle={it ? `${it.app_name} · ${it.license_name}` : undefined} onClose={close}
      footer={it ? <div className="flex flex-wrap gap-2">
        {canUse && <button type="button" className="rt-btn rt-btn-primary" onClick={() => use(it)}>Gunakan karya ini</button>}
        {ac.active && it.status !== 'pending' && !mine && <button type="button" className="rt-btn" disabled={busy} onClick={async () => { setBusy(true); try { await toggleFav(id, !fav); } catch (e) { setMsg({ t: 'err', s: e instanceof Error ? e.message : String(e) }); } setBusy(false); }}>{fav ? 'Hapus dari favorit' : 'Simpan ke favorit'}</button>}
        {!isApp() && (!it.status || it.status === 'published') && <a className="rt-btn" href={`/pustaka/${it.id}/`} target="_blank" rel="noopener">Halaman publik</a>}
      </div> : undefined}>
      {it === undefined ? <Skeleton /> : it === null ? <p className="text-sm">Karya tidak ditemukan atau sudah ditarik pembuatnya.</p> : (
        <div className="space-y-4 text-sm">
          {it.summary && <p className="break-words whitespace-pre-line">{it.summary}</p>}
          <dl className="grid sm:grid-cols-2 gap-x-4 gap-y-2">
            {([['Mata pelajaran', it.subject], ['Jenjang', it.level], ['Kelas', it.grade], ['Fase', it.phase], ['Topik', it.topic], ['Isi', `${it.n} ${it.unit}`], ['Pembuat', it.author + (it.author_school ? `, ${it.author_school}` : '')], ['Terbit', it.published_at ? tgl(it.published_at) : '-'], ['Dipakai', `${it.uses} kali`], ['Kata kunci', it.tags]] as [string, string][]).filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="min-w-0"><dt className="rt-label">{k}</dt><dd className="mt-0.5 break-words">{v}</dd></div>
            ))}
          </dl>
          {it.source_item && <p className="text-neutral-700">Karya turunan dari {isApp() ? <a className="underline" href={`#pustaka/${it.source_item}`}>karya sumber</a> : <a className="underline" href={`/pustaka/${it.source_item}/`} target="_blank" rel="noopener">karya sumber</a>}.</p>}
          {it.preview && it.preview.length > 0 && (
            <section>
              <h3 className="font-semibold">Pratinjau {it.preview.length} dari {it.n} {it.unit}</h3>
              <ol className="mt-2 list-decimal pl-5 space-y-2">
                {it.preview.map((p, i) => <li key={i} className="break-words">{p.t}{p.o && p.o.length > 0 && <ul className="list-disc pl-5 mt-1 text-neutral-700">{p.o.map((o, k) => <li key={k} className="break-words">{o}</li>)}</ul>}</li>)}
              </ol>
              <p className="mt-2 text-xs text-neutral-600">Kunci jawaban dan pembahasan hanya ada di salinan yang Anda pakai.</p>
            </section>
          )}
          {why2 && <p className="rt-card-sand p-3">{why2}</p>}
          {canUse && <p className="text-neutral-700">Salinan masuk ke {it.app_name} di ruang kerja Anda sebagai karya terpisah. {it.license === 'pakai' ? 'Lisensi Boleh digunakan: pakai di kelas, jangan terbitkan ulang.' : 'Lisensi Boleh diadaptasi: boleh diubah dan diterbitkan ulang dengan menyebut sumber.'}</p>}
          {ac.active && !mine && (!it.status || it.status === 'published') && (
            <details open={rep} onToggle={e => setRep((e.target as HTMLDetailsElement).open)} className="rounded-lg border border-[#e5e0da] p-3">
              <summary className="cursor-pointer font-semibold">Laporkan karya ini</summary>
              <div className="mt-3 space-y-2">
                <label htmlFor="lp-why" className="text-sm font-medium block">Alasan</label>
                <select id="lp-why" className="rt-input" value={why} onChange={e => setWhy(e.target.value)}>{REASONS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                <label htmlFor="lp-note" className="text-sm font-medium block">Keterangan (opsional)</label>
                <textarea id="lp-note" className="rt-input" rows={3} maxLength={500} value={note} onChange={e => setNote(e.target.value)} />
                <button type="button" className="rt-btn rt-btn-sm" disabled={busy} onClick={async () => {
                  setBusy(true); setMsg(null);
                  try { const d = await apiJson('lib/items/' + id + '/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: why, note }) }); setMsg({ t: 'ok', s: d.detail || 'Laporan terkirim.' }); setRep(false); reload(); }
                  catch (e) { setMsg({ t: 'err', s: e instanceof Error ? e.message : String(e) }); }
                  setBusy(false);
                }}>Kirim laporan</button>
              </div>
            </details>
          )}
          {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={msg.t === 'err' ? 'text-red-800' : 'text-sky-900'}>{msg.s}</p>}
        </div>
      )}
    </FloatingSheet>
  );
}

function Jelajah({ me, show, fav }: { me: Me; show: (id: string) => void; fav: Set<string> }) {
  const [app, setApp] = useState(''), [level, setLevel] = useState(''), [subject, setSubject] = useState(''), [q, setQ] = useState(''), [sort, setSort] = useState('baru');
  const [items, setItems] = useState<Item[] | null>(null), [page, setPage] = useState(1), [more, setMore] = useState(false), [err, setErr] = useState('');
  const load = useCallback(async (p: number, f: { app: string; level: string; subject: string; q: string; sort: string }) => {
    setErr('');
    const s = new URLSearchParams(); if (f.app) s.set('app', f.app); if (f.level) s.set('level', f.level); if (f.subject.trim()) s.set('subject', f.subject.trim()); if (f.q.trim()) s.set('q', f.q.trim()); s.set('sort', f.sort); s.set('page', String(p));
    try {
      const r = await fetch('/api/edu/lib/items?' + s); const d = await r.json();
      if (!r.ok) throw new Error(d.detail || 'Katalog belum bisa dimuat.');
      setItems(old => p === 1 ? d.items : [...(old || []), ...d.items]); setMore(!!d.more); setPage(p);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); if (p === 1) setItems([]); }
  }, []);
  useEffect(() => { load(1, { app: '', level: '', subject: '', q: '', sort: 'baru' }); }, [load]);
  const cari = () => { if (q.trim() && q.trim().length < 3) { setErr('Kata kunci minimal 3 huruf.'); return; } setItems(null); load(1, { app, level, subject, q, sort }); };
  return (
    <div className="space-y-4">
      <form className="rt-card-biru p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end" onSubmit={e => { e.preventDefault(); cari(); }}>
        <div className="min-w-0"><label htmlFor="pf-app" className="text-sm font-medium">Aplikasi</label><select id="pf-app" className="rt-input mt-1" value={app} onChange={e => setApp(e.target.value)}>{APPS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="min-w-0"><label htmlFor="pf-lv" className="text-sm font-medium">Jenjang</label><select id="pf-lv" className="rt-input mt-1" value={level} onChange={e => setLevel(e.target.value)}>{LEVELS.map(l => <option key={l} value={l}>{l || 'Semua jenjang'}</option>)}</select></div>
        <div className="min-w-0"><label htmlFor="pf-mp" className="text-sm font-medium">Mata pelajaran</label><input id="pf-mp" className="rt-input mt-1" list="pf-mapel" maxLength={60} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Semua" /><datalist id="pf-mapel">{SUBJECTS.map(s => <option key={s} value={s} />)}</datalist></div>
        <div className="min-w-0"><label htmlFor="pf-q" className="text-sm font-medium">Kata kunci</label><input id="pf-q" className="rt-input mt-1" type="search" maxLength={60} value={q} onChange={e => setQ(e.target.value)} placeholder="Judul, topik, atau tag" /></div>
        <div className="min-w-0 flex gap-2 items-end">
          <div className="min-w-0 flex-1"><label htmlFor="pf-so" className="text-sm font-medium">Urutan</label><select id="pf-so" className="rt-input mt-1" value={sort} onChange={e => setSort(e.target.value)}><option value="baru">Terbaru</option><option value="populer">Paling dipakai</option></select></div>
          <button className="rt-btn rt-btn-primary shrink-0">Cari</button>
        </div>
      </form>
      {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
      {!items ? <Skeleton /> : items.length === 0 ? <p className="text-sm text-neutral-700">Belum ada karya yang cocok. Coba ubah filter, atau jadilah yang pertama menerbitkan karya untuk topik ini.</p> : (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{items.map(it => <Card key={it.id} it={it} fav={fav.has(it.id)} onOpen={() => show(it.id)} />)}</ul>
      )}
      {more && <button type="button" className="rt-btn" onClick={() => load(page + 1, { app, level, subject, q, sort })}>Muat lebih banyak</button>}
      {!me.access.active && <p className="rt-card-sand p-3 text-sm">Katalog bisa dilihat semua akun. Memakai dan menerbitkan karya membutuhkan paket PRO aktif.</p>}
    </div>
  );
}

export function TemplateTab({ open, jelajah }: { open: (slug: string) => void; jelajah: () => void }) {
  const [semua, setSemua] = useState<Tpl[] | null>(null), [err, setErr] = useState('');
  const [jenis, setJenis] = useState(''), [konsep, setKonsep] = useState(''), [jenj, setJenj] = useState(''), [kelas, setKelas] = useState(''), [mapel, setMapel] = useState(''), [cari, setCari] = useState(''), [tampil, setTampil] = useState(24);
  useEffect(() => {
    Promise.all([import('../game-studio/templates'), import('./templateTurunan')]).then(([g, d]) => {
      const lkpd: Tpl[] = LKPD_AWAL.map(([n, title, level, desc]) => ({ key: `ws-awal-${n}`, app: 'worksheet-studio', title, desc, level, jenj: level, muat: () => ({ n }), cari: normal(`${title} ${desc} ${level} lkpd lembar kerja worksheet`) }));
      const game: Tpl[] = g.GAME_TEMPLATES.map(t => {
        const gn = g.GENRE_CATALOG.find(x => x.id === t.genre)?.name || 'Game Studio';
        return { key: `game-${t.id}`, app: 'game-studio', title: t.name, desc: t.description, level: 'Semua jenjang', model: gn, muat: () => ({ id: t.id }), cari: normal(`${t.name} ${t.description} ${gn} game permainan belajar`) };
      });
      const app = isApp();
      setSemua([...d.templateTurunan().filter(t => !(app && t.app === 'game-studio')), ...lkpd, ...(app ? [] : game)]);
    }).catch(() => setSemua([]));
  }, []);
  useEffect(() => { setTampil(24); }, [jenis, konsep, jenj, kelas, mapel, cari]);
  const pakai = (t: Tpl) => {
    try { localStorage.setItem(TPL_IMPOR, JSON.stringify({ app: t.app, ...t.muat(), at: Date.now() })); } catch { setErr('Penyimpanan peramban penuh atau diblokir.'); return; }
    open(t.app);
  };
  const reset = () => { setJenis(''); setKonsep(''); setJenj(''); setKelas(''); setMapel(''); setCari(''); };
  const tokens = useMemo(() => normal(cari).split(' ').filter(Boolean), [cari]);
  const cocok = (t: Tpl, abaikan: 'jenis' | 'jenj' | 'kelas' | 'mapel' | '' = '') =>
    (abaikan === 'jenis' || !jenis || t.app === jenis) && (abaikan === 'jenis' || jenis !== SLIDE || !konsep || t.konsep === konsep) && (abaikan === 'jenj' || !jenj || t.jenj === jenj) && (abaikan === 'kelas' || !kelas || t.kelas === kelas)
    && (abaikan === 'mapel' || !mapel || t.mapel === mapel) && tokens.every(k => (k.length <= 3 ? ` ${t.cari} `.includes(` ${k} `) : ` ${t.cari}`.includes(` ${k}`)));
  const daftar = (semua || []).filter(t => cocok(t));
  const hitung = (a: string) => (semua || []).filter(t => cocok(t, 'jenis') && t.app === a).length;
  const opsi = (kunci: 'jenj' | 'kelas' | 'mapel', abaikan: 'jenj' | 'kelas' | 'mapel') => [...new Set((semua || []).filter(t => cocok(t, abaikan)).map(t => t[kunci]).filter((x): x is string => !!x))];
  const mapelList = opsi('mapel', 'mapel').sort((x, y) => x.localeCompare(y, 'id'));
  const URUT_KELAS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const kelasList = opsi('kelas', 'kelas').sort((x, y) => URUT_KELAS.indexOf(x) - URUT_KELAS.indexOf(y));
  const jenjList = ['SD', 'SMP', 'SMA', 'MA', 'SMK'].filter(j => opsi('jenj', 'jenj').includes(j));
  const aktif = !!(jenis || jenj || kelas || mapel || cari.trim());
  const sel = 'mt-1 w-full rounded border border-[#d9d2c9] bg-white px-2 py-1.5 text-sm';
  return (
    <div className="space-y-4">
      <section className="rt-card-biru p-4 space-y-3">
        <p className="text-sm text-neutral-700">Template berbasis Kurikulum Merdeka dan Pembelajaran Mendalam (Mindful, Meaningful, Joyful) untuk SD/MI sampai SMK/MAK. Setiap jenis punya warna sendiri: kuning untuk RPP/ATP, biru untuk slide, hijau untuk kuis, oranye untuk LKPD, ungu untuk game. Ingin melihat karya guru lain?</p>
        <div className="flex flex-wrap gap-2 items-center" role="group" aria-label="Jenis template">
          <button type="button" aria-pressed={jenis === ''} className={`rt-btn rt-btn-sm ${jenis === '' ? 'rt-btn-primary' : ''}`} onClick={() => setJenis('')}>Semua</button>
          {urutJenis.map(a => { const m = JENIS[a], on = jenis === a; return (
            <button key={a} type="button" aria-pressed={on} onClick={() => setJenis(on ? '' : a)} className="rt-btn rt-btn-sm" style={{ background: on ? m.tx : m.bg, color: on ? '#fff' : m.tx, borderColor: m.bd }}>{m.singkat} ({semua ? hitung(a) : 0})</button>
          ); })}
          <button type="button" className="rt-btn rt-btn-sm" onClick={jelajah}>Telusuri karya guru lain</button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm min-w-0 sm:col-span-2 lg:col-span-4">Cari template
            <input type="search" value={cari} onChange={e => setCari(e.target.value)} placeholder="Contoh: matematika kelas IV kuis, fase D, otomotif, Problem Based Learning" className={sel} />
            <span className="text-xs text-neutral-600">Boleh beberapa kata sekaligus. Pencarian mencakup topik, mapel, jenjang, kelas, fase, jurusan, model belajar, dimensi, dan jenis template.</span>
          </label>
          {jenis === SLIDE && <label className="text-sm min-w-0 sm:col-span-2 lg:col-span-4">Jenis slide
            <select value={konsep} onChange={e => setKonsep(e.target.value)} className={sel}><option value="">Semua jenis</option>{(Object.keys(NAMA_KONSEP) as KonsepSlide[]).map(k => <option key={k} value={k}>{NAMA_KONSEP[k]}</option>)}</select>
          </label>}
          <label className="text-sm min-w-0">Jenjang
            <select value={jenj} onChange={e => setJenj(e.target.value)} className={sel}><option value="">Semua jenjang</option>{jenjList.map(j => <option key={j} value={j}>{j === 'SD' ? 'SD/MI' : j === 'SMP' ? 'SMP/MTs' : j === 'SMK' ? 'SMK/MAK' : j}</option>)}</select>
          </label>
          <label className="text-sm min-w-0">Kelas
            <select value={kelas} onChange={e => setKelas(e.target.value)} className={sel}><option value="">Semua kelas</option>{kelasList.map(k => <option key={k} value={k}>Kelas {k}</option>)}</select>
          </label>
          <label className="text-sm min-w-0 sm:col-span-2">Mata pelajaran
            <select value={mapel} onChange={e => setMapel(e.target.value)} className={sel}><option value="">Semua mata pelajaran</option>{mapelList.map(m => <option key={m} value={m}>{m}</option>)}</select>
          </label>
        </div>
        {aktif && <div><button type="button" className="rt-btn rt-btn-sm" onClick={reset}>Atur ulang pencarian</button></div>}
      </section>
      {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
      {!semua ? <Skeleton /> : (
        <>
          <p className="text-sm text-neutral-600" aria-live="polite">{daftar.length} template ditemukan</p>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {daftar.slice(0, tampil).map(t => { const m = metaJenis(t.app); return (
              <li key={t.key} className="rt-card p-4 flex flex-col gap-2 min-w-0" style={{ ...aksen(t.app), background: `linear-gradient(${m.bg}, #fff 3.5rem)` }}>
                <div className="flex flex-wrap gap-1.5"><Chip app={t.app}>{m.nama}</Chip>{t.konsep && <Chip>{NAMA_KONSEP[t.konsep]}</Chip>}<Chip>{t.level}</Chip>{t.jurusan && <Chip>{t.jurusan}</Chip>}</div>
                {t.mapel && <p className="text-xs text-neutral-700 break-words">{t.mapel}</p>}
                <h3 className="text-base font-semibold break-words">{t.title}</h3>
                <p className="text-sm text-neutral-700 break-words line-clamp-3">{t.desc}</p>
                {t.model && <p className="text-xs text-neutral-600 break-words">{t.model}{t.dimensi?.length ? ` · ${t.dimensi.join(', ')}` : ''}</p>}
                <div className="mt-auto pt-1"><button type="button" className="rt-btn rt-btn-sm" style={{ background: m.tx, color: '#fff', borderColor: m.bd }} onClick={() => pakai(t)}>{m.tombol}</button></div>
              </li>
            ); })}
          </ul>
          {daftar.length > tampil && <div className="text-center"><button type="button" className="rt-btn" onClick={() => setTampil(n => n + 24)}>Tampilkan lebih banyak</button></div>}
          {!daftar.length && <p className="text-sm text-neutral-600">Tidak ada template yang cocok. Coba kata kunci lebih singkat atau tekan Atur ulang pencarian.</p>}
        </>
      )}
    </div>
  );
}

function Saya({ me, show, reload }: { me: Me; show: (id: string) => void; reload: () => void }) {
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(null), [busy, setBusy] = useState('');
  const act = async (id: string, path: string, init: RequestInit, ok: string) => {
    setBusy(id); setMsg(null);
    try { await api('lib/items/' + id + path, init); setMsg({ t: 'ok', s: ok }); reload(); } catch (e) { setMsg({ t: 'err', s: e instanceof Error ? e.message : String(e) }); }
    setBusy('');
  };
  const ac = me.access;
  return (
    <div className="space-y-4">
      <section className="rt-card p-4 text-sm space-y-1">
        <p>Terbitkan karya dari studio lewat tombol <b>Pustaka</b> di bilah atas Quiz Studio, Worksheet Studio, atau Learning Media Studio. Untuk mengubah isi atau judul, buka tombol yang sama lalu kirim sebagai versi baru.</p>
        <p className="text-neutral-700">Terpakai {ac.items} dari {ac.items_max} karya{ac.trial ? ' (PRO Gratis)' : ''}. Maksimal {ac.publish_day} unggahan per hari. Setiap karya ditinjau admin sebelum terbit. Karya yang sudah terbit tetap tersimpan walau paket berakhir; karya ikut terhapus bila akun dihapus.</p>
      </section>
      {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={`text-sm ${msg.t === 'err' ? 'text-red-800' : 'text-sky-900'}`}>{msg.s}</p>}
      {me.items.length === 0 ? <p className="text-sm text-neutral-700">Belum ada karya yang Anda terbitkan.</p> : (
        <ul className="grid sm:grid-cols-2 gap-3">
          {me.items.map(it => { const st = STATUS[it.status || ''] || [it.status || '', '']; return (
            <li key={it.id} className="rt-card p-4 min-w-0 space-y-2" style={aksen(it.app)}>
              <div className="flex flex-wrap gap-1.5"><Chip cls={st[1]}>{st[0]}</Chip><Chip app={it.app}>{it.app_name}</Chip><Chip>{it.license_name}</Chip></div>
              <h3 className="font-semibold break-words">{it.title}</h3>
              <p className="text-xs text-neutral-600 break-words">Versi {it.version} · {ukuran(it.pkg_bytes || 0)} · dipakai {it.uses} kali · {it.favs} favorit · diperbarui {tgl(it.updated_at)}</p>
              {it.reason && <p className="text-sm rt-card-sand p-2 break-words">Catatan: {it.reason}</p>}
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rt-btn rt-btn-sm" onClick={() => show(it.id)}>Pratinjau</button>
                {(it.status === 'pending' || it.status === 'published') && <button type="button" className="rt-btn rt-btn-sm" disabled={busy === it.id} onClick={() => act(it.id, '/withdraw', { method: 'POST' }, `"${it.title}" ditarik dari katalog.`)}>Tarik dari katalog</button>}
                {(it.status === 'withdrawn' || it.status === 'rejected') && <button type="button" className="rt-btn rt-btn-sm" disabled={busy === it.id} onClick={() => act(it.id, '/submit', { method: 'POST' }, `"${it.title}" diajukan ulang untuk ditinjau.`)}>Ajukan ulang</button>}
                <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" disabled={busy === it.id} onClick={() => { if (confirm(`Hapus "${it.title}" dari Pustaka? Guru yang sudah memakai tetap punya salinannya, tetapi karya ini hilang dari katalog dan tidak bisa dipulihkan.`)) act(it.id, '', { method: 'DELETE' }, `"${it.title}" dihapus.`); }}>Hapus</button>
              </div>
            </li>
          ); })}
        </ul>
      )}
    </div>
  );
}

function Profil({ me, reload }: { me: Me; reload: () => void }) {
  const [name, setName] = useState(me.author?.name || ''), [school, setSchool] = useState(me.author?.school || ''), [bio, setBio] = useState(me.author?.bio || '');
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(null), [busy, setBusy] = useState(false);
  return (
    <form className="rt-card p-5 space-y-3 max-w-xl" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setMsg(null);
      try { await api('lib/me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, school, bio }) }); setMsg({ t: 'ok', s: 'Profil pembuat disimpan.' }); reload(); }
      catch (x) { setMsg({ t: 'err', s: x instanceof Error ? x.message : String(x) }); }
      setBusy(false);
    }}>
      <h2 className="text-lg font-semibold">Profil pembuat</h2>
      <p className="text-sm text-neutral-700">Nama dan sekolah tampil di setiap karya Anda dan di halaman publik Pustaka. Email akun tidak pernah ditampilkan. Jangan cantumkan nomor telepon atau email.</p>
      <div><label htmlFor="pp-nm" className="text-sm font-medium">Nama tampil</label><input id="pp-nm" className="rt-input mt-1" maxLength={60} required value={name} onChange={e => setName(e.target.value)} /></div>
      <div><label htmlFor="pp-sc" className="text-sm font-medium">Sekolah (opsional)</label><input id="pp-sc" className="rt-input mt-1" maxLength={120} value={school} onChange={e => setSchool(e.target.value)} /></div>
      <div><label htmlFor="pp-bio" className="text-sm font-medium">Tentang Anda (opsional)</label><textarea id="pp-bio" className="rt-input mt-1" rows={3} maxLength={300} value={bio} onChange={e => setBio(e.target.value)} /></div>
      {me.author?.status && me.author.status !== 'ok' && <p className="rt-card-sand p-3 text-sm">Publikasi untuk akun ini sedang dibatasi admin.</p>}
      {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={`text-sm ${msg.t === 'err' ? 'text-red-800' : 'text-sky-900'}`}>{msg.s}</p>}
      <button className="rt-btn rt-btn-primary" disabled={busy}>Simpan profil</button>
    </form>
  );
}

const TAB_ALAMAT: Record<string, View> = { template: 'template', karya: 'jelajah', jelajah: 'jelajah', favorit: 'favorit', saya: 'saya', profil: 'profil' };
const tabDari = (route: string): View | undefined => (route.startsWith('pustaka/') ? TAB_ALAMAT[route.slice(8)] : undefined);

export default function Pustaka({ ent, route, go, open }: { ent: Ent; route: string; go: (r: string) => void; open: (slug: string) => void }) {
  const [me, setMe] = useState<Me | null>(null), [err, setErr] = useState('');
  const [view, setView] = useState<View>(tabDari(route) || 'template');
  useEffect(() => { const t = tabDari(route); if (t) setView(t); }, [route]);
  const [favs, setFavs] = useState<Item[] | null>(null);
  const detail = /^pustaka\/[a-z0-9]{12}$/.test(route) ? route.slice(8) : '';
  const reload = useCallback(() => { apiJson<Me>('lib/me').then(setMe).catch(e => setErr(e instanceof Error ? e.message : String(e))); }, []);
  useEffect(() => { reload(); }, [reload, ent.status]);
  useEffect(() => { if (view === 'favorit') { setFavs(null); apiJson<{ items: Item[] }>('lib/favorites').then(d => setFavs(d.items)).catch(() => setFavs([])); } }, [view, me?.favorites.length]);
  const show = (id: string) => go('pustaka/' + id);
  const toggleFav = async (id: string, on: boolean) => { await api('lib/favorites/' + id, { method: on ? 'PUT' : 'DELETE' }); reload(); };
  const use = (it: Item) => {
    try { localStorage.setItem(IMPOR, JSON.stringify({ id: it.id, app: it.app, title: it.title, author: it.author, license: it.license, at: Date.now() })); } catch { setErr('Penyimpanan peramban penuh atau diblokir.'); return; }
    open(it.app);
  };
  if (err && !me) return <p role="alert" className="text-sm text-red-800">{err} <button type="button" className="underline" onClick={reload}>Coba lagi</button></p>;
  if (!me) return <Skeleton />;
  const tabs: [View, string][] = [['template', 'Template'], ['jelajah', 'Karya guru'], ['favorit', `Favorit${me.favorites.length ? ` (${me.favorites.length})` : ''}`], ['saya', `Karya saya${me.items.length ? ` (${me.items.length})` : ''}`], ['profil', 'Profil pembuat']];
  const fav = new Set(me.favorites);
  return (
    <div className="space-y-4">
      <section className="rt-card-biru p-5">
        <h2 className="text-lg font-semibold">Pustaka Guru</h2>
        <p className="mt-1 text-sm text-neutral-700">Template siap pakai dan karya guru lain (kuis, lembar kerja, media ajar) yang sudah ditinjau admin. Pakai ulang langsung di studio tanpa mengunduh berkas; salinan Anda terpisah dari karya asli.{me.access.trial && me.access.uses_month_max !== null ? ` PRO Gratis: ${me.access.uses_month} dari ${me.access.uses_month_max} karya dipakai bulan ini.` : ''}</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Bagian Pustaka">
          {tabs.map(([k, v]) => <button key={k} type="button" aria-pressed={view === k} className={`rt-btn rt-btn-sm ${view === k ? 'rt-btn-primary' : ''}`} onClick={() => setView(k)}>{v}</button>)}
        </div>
      </section>
      {view === 'template' && <TemplateTab open={open} jelajah={() => setView('jelajah')} />}
      {view === 'jelajah' && <Jelajah me={me} show={show} fav={fav} />}
      {view === 'favorit' && (!favs ? <Skeleton /> : favs.length === 0 ? <p className="text-sm text-neutral-700">Belum ada favorit. Simpan karya dari jendela pratinjau.</p> : <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{favs.map(it => <Card key={it.id} it={it} fav onOpen={() => show(it.id)} />)}</ul>)}
      {view === 'saya' && <Saya me={me} show={show} reload={reload} />}
      {view === 'profil' && <Profil me={me} reload={reload} />}
      {detail && <Detail id={detail} me={me} close={() => go('pustaka')} use={use} toggleFav={toggleFav} reload={reload} />}
    </div>
  );
}
