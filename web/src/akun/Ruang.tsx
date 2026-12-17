import { useEffect, useRef, useState } from 'react';
import { addToCart, appStatus, APPS, canOpen, rp, tgl, type AppDef, type Me } from './lib';
import { PlanInfo } from './Plans';

function Waiting({ me, toCart }: { me: Me; toCart: () => void }) {
  const [msg, setMsg] = useState('');
  const bundles = me.plans.filter(p => p.kind === 'bundle'), apps = me.plans.filter(p => p.kind === 'app');
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
      <section aria-labelledby="ruang-judul" className="rt-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="ruang-judul" className="text-lg font-semibold">Ruang kerja</h2>
          <span className="text-xs border rounded px-2 py-0.5 bg-sky-50 text-sky-900 border-sky-200">Menunggu persetujuan</span>
        </div>
        <p className="mt-1 text-sm text-neutral-700">Ruang kerja Anda masih kosong. Admin sedang memeriksa akun ini; setelah disetujui, kelima studio dan Hadir terbuka di sini sebagai PRO Gratis dengan kuota terbatas, tanpa perlu masuk ulang.</p>
        <ol className="mt-3 space-y-1 text-sm text-neutral-700 list-decimal pl-5">
          <li>Akun dibuat <span className="text-emerald-800 font-semibold">selesai</span></li>
          <li>Persetujuan admin PRO Gratis <span className="text-sky-900 font-semibold">sedang diproses</span></li>
          <li>Ruang kerja terbuka otomatis di halaman ini</li>
        </ol>
        <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3" aria-label="Aplikasi yang terbuka setelah disetujui">
          {APPS.map(a => (
            <li key={a.slug} className="rounded-lg border border-dashed border-[#d9d2c9] bg-neutral-50 p-4">
              <div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-neutral-800">{a.name}</h3><span className="text-xs border rounded px-2 py-0.5 shrink-0 bg-neutral-100 text-neutral-700 border-neutral-200">Terkunci</span></div>
              <p className="mt-1 text-xs text-neutral-600">{a.desc}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-neutral-700">Sambil menunggu, aplikasi versi Free di bawah tetap bisa dipakai. Butuh sekarang? Pilih paket berbayar di samping; akses terbuka setelah pembayaran diverifikasi.</p>
      </section>
      <aside aria-labelledby="harga-judul" className="rt-card p-5 lg:sticky lg:top-4">
        <h2 id="harga-judul" className="text-lg font-semibold">Harga paket</h2>
        <p className="text-sm text-neutral-700">Harga per bulan, dibeli 3, 6, atau 12 bulan.</p>
        {msg && <p role="status" className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">{msg} <button type="button" className="underline font-semibold" onClick={toCart}>Buka keranjang</button></p>}
        <ul className="mt-3 space-y-3">
          {bundles.map(p => (
            <li key={p.code} className="rt-card-sand p-4">
              <PlanInfo p={p} />
              <button type="button" className="rt-btn rt-btn-primary w-full mt-3" onClick={() => setMsg(addToCart(me.plans, p.code))}>Tambah ke keranjang</button>
            </li>
          ))}
        </ul>
        {apps.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold">Lisensi PRO per Aplikasi</summary>
            <ul className="mt-2 divide-y divide-[#e5e0da] text-sm">
              {apps.map(p => <li key={p.code} className="py-2 flex flex-wrap items-center justify-between gap-2"><span>{p.name} · {rp(p.monthly_price)}/bulan</span><button type="button" className="rt-btn rt-btn-sm" onClick={() => setMsg(addToCart(me.plans, p.code))}>Tambah</button></li>)}
            </ul>
          </details>
        )}
        <p className="mt-3 text-xs text-neutral-600">SADIRA PRO {rp(me.sadira?.price || 20000)}/sesi; sesi pertama tiap guru gratis.</p>
      </aside>
    </div>
  );
}

export function Ruang({ me, open, toCart }: { me: Me; open: (slug: string) => void; toCart: () => void }) {
  const e = me.entitlement;
  const [msg, setMsg] = useState('');
  if (e.status !== 'active' && e.trial_pending) return <Waiting me={me} toCart={toCart} />;
  const price = (a: AppDef) => me.plans.find(p => p.code === a.plan)?.monthly_price || 0;
  const items = (e.items || []).filter(i => new Date(i.ends_at).getTime() > Date.now());
  return (
    <div className="space-y-5">
      {e.provisional && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">Sebagian akses masih sementara sambil admin mencocokkan transfer Anda. Akses penuh berlaku otomatis setelah diverifikasi.</p>}
      {msg && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">{msg} <button type="button" className="underline font-semibold" onClick={toCart}>Buka keranjang</button></p>}
      <section aria-labelledby="ruang-judul">
        <h2 id="ruang-judul" className="text-lg font-semibold">Ruang kerja</h2>
        <p className="text-sm text-neutral-700 mb-3">{e.trial ? 'PRO Gratis membuka kelima studio dan Hadir di sini dengan kuota terbatas. Data cloud mengikuti akun Anda.' : 'Aplikasi berbayar terbuka di sini tanpa keluar dari akun. Data cloud mengikuti akun Anda.'}</p>
        <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {APPS.map(a => {
            const ok = canOpen(e, a), st = appStatus(e, a);
            return (
              <li key={a.slug} className={`rt-card p-5 flex flex-col ${ok ? '' : 'bg-neutral-50'}`}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{a.name}</h3>
                  <span className={`text-xs border rounded px-2 py-0.5 shrink-0 ${ok ? (st.provisional ? 'bg-sky-50 text-sky-900 border-sky-200' : 'bg-emerald-50 text-emerald-900 border-emerald-200') : 'bg-neutral-100 text-neutral-700 border-neutral-200'}`}>
                    {ok ? (a.slug === 'sadira' ? 'PRO · kuota sesi' : e.trial ? 'PRO Gratis' : st.provisional ? 'PRO · sementara' : 'PRO aktif') : 'Terkunci'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-neutral-700">{a.desc}</p>
                {ok && st.until && <p className="mt-1 text-xs text-neutral-600">{st.provisional ? 'Menunggu verifikasi, akses sementara sampai ' : 'Aktif sampai '}{tgl(st.until)}</p>}
                <div className="mt-auto pt-4">
                  {ok
                    ? <button type="button" className="rt-btn rt-btn-primary w-full" onClick={() => open(a.slug)}>Buka {a.name}</button>
                    : <button type="button" className="rt-btn w-full" onClick={() => setMsg(addToCart(me.plans, a.plan))}>Tambah ke keranjang · {rp(price(a))}/bulan</button>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      {items.length > 0 && (
        <section className="rt-card p-5">
          <h2 className="text-lg font-semibold">Paket aktif</h2>
          <ul className="mt-2 divide-y divide-[#e5e0da] text-sm">
            {items.map(i => <li key={i.plan + i.ends_at} className="py-2 flex flex-wrap justify-between gap-2"><span className="font-semibold">{i.name}{i.provisional && <span className="ml-2 font-normal text-sky-900">sementara</span>}</span><span className="text-neutral-700">sampai {tgl(i.ends_at)}</span></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

type CloudWin = Window & { EDU_CLOUD?: { open: () => void } };

const SEEN = 'edu.alur';
const seen = (slug: string) => { try { const v = JSON.parse(localStorage.getItem(SEEN) || '[]'); return Array.isArray(v) && v.includes(slug); } catch { return false; } };
const markSeen = (slug: string, on: boolean) => {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN) || '[]'), l = Array.isArray(v) ? v.filter((x: unknown) => typeof x === 'string' && x !== slug).slice(0, 20) : [];
    localStorage.setItem(SEEN, JSON.stringify(on ? [...l, slug] : l));
  } catch { return; }
};

function Guide({ app, start }: { app: AppDef; start: () => void }) {
  const [skip, setSkip] = useState(seen(app.slug));
  const src = `/ill/alur/${app.slug}`;
  return (
    <main className="flex-1 overflow-y-auto px-4 py-5" aria-labelledby="alur-judul">
      <div className="mx-auto w-full max-w-5xl grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-start">
        <figure className="m-0">
        <a href={`${src}.webp`} target="_blank" rel="noopener" className="block" aria-label={`Perbesar gambar tutorial ${app.name}`}><img className="w-full max-w-[600px] mx-auto rounded-2xl border border-[#e5e0da] bg-[#2F49D8]" src={`${src}-600.webp`} srcSet={`${src}-600.webp 600w, ${src}.webp 1200w`} sizes="(min-width: 768px) 600px, 100vw" width={600} height={900} decoding="async" alt={`Alur kerja ${app.name} di ruang kerja PRO, lima langkah dari awal sampai hasil.`} /></a>
        <figcaption className="mt-2 text-center text-xs text-neutral-600">Ketuk gambar untuk memperbesar.</figcaption>
        </figure>
        <section className="rt-card p-5 md:sticky md:top-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Tutorial singkat</p>
          <h2 id="alur-judul" className="mt-1 text-lg font-semibold">Alur kerja {app.name}</h2>
          <p className="mt-2 text-sm text-neutral-700">Ikuti lima langkah di gambar. Data yang Anda buat tersimpan di akun ini.</p>
          <button type="button" className="rt-btn rt-btn-primary w-full mt-4" onClick={() => { markSeen(app.slug, skip); start(); }}>Mulai {app.name}</button>
          <label className="mt-3 flex items-start gap-2 text-sm text-neutral-700"><input type="checkbox" className="mt-1" checked={skip} onChange={x => setSkip(x.target.checked)} />Langsung buka studio lain kali</label>
          <a className="rt-btn w-full mt-3" href={`${src}.webp`} download={`alur-${app.slug}.webp`}>Unduh gambar tutorial</a>
          <p className="mt-3 text-xs text-neutral-600">Tutorial bisa dibuka lagi kapan saja lewat tombol Tutorial di bagian atas studio.</p>
        </section>
      </div>
    </main>
  );
}

export function Frame({ app, back, trial }: { app: AppDef; back: () => void; trial?: boolean }) {
  const [ready, setReady] = useState(false);
  const [cloud, setCloud] = useState(false);
  const [guide, setGuide] = useState(() => !seen(app.slug));
  const [started, setStarted] = useState(!guide);
  const ref = useRef<HTMLIFrameElement>(null);
  const first = useRef(guide);
  const win = () => ref.current?.contentWindow as CloudWin | null | undefined;
  useEffect(() => {
    const f = () => { const st = history.state as { step?: string } | null; const k = st?.step || (first.current ? 'guide' : 'studio'); if (k === 'studio') { setStarted(true); setGuide(false); } else setGuide(true); };
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);
  const step = (k: 'studio' | 'guide') => history.pushState({ edu: 1, step: k }, '', window.location.hash);
  const mulai = () => { const st = history.state as { step?: string } | null; setStarted(true); setGuide(false); if (st && st.step === 'guide') history.back(); else step('studio'); };
  const tutor = () => { setGuide(true); step('guide'); };
  const check = () => {
    setReady(true);
    let n = 0;
    const t = setInterval(() => { const ok = !!win()?.EDU_CLOUD; if (ok || ++n > 20) { clearInterval(t); setCloud(ok); } }, 250);
  };
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#FCFBFA]">
      <header className="eh-top !static shrink-0 !pb-2">
        <div className="eh-nav">
          <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
            <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
            <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
          </a>
          <span className="eh-app"><h1>{app.name}</h1><small>{trial ? 'Ruang kerja PRO Gratis' : 'Ruang kerja PRO'}</small></span>
          <span className="eh-sp" aria-hidden="true" />
          <div className="eh-acts">
            <span className="eh-pill">{trial ? 'PRO Gratis' : 'PRO'}</span>
            {!guide && <button type="button" className="eh-btn" onClick={tutor} aria-label={`Tutorial ${app.name}`}><span aria-hidden="true">?</span><span className="eh-txt"> Tutorial</span></button>}
            {cloud && !guide && <button type="button" className="eh-btn eh-pri" aria-haspopup="dialog" title="Simpan atau pulihkan data lewat cadangan cloud" onClick={() => win()?.EDU_CLOUD?.open()}><span aria-hidden="true">☁</span> Cloud</button>}
            <button type="button" className="eh-btn" onClick={back} aria-label="Kembali ke ruang kerja">←<span className="eh-txt"> Ruang kerja</span></button>
          </div>
        </div>
      </header>
      {guide && <Guide app={app} start={mulai} />}
      {started && <>
        {!ready && !guide && <div className="absolute inset-x-0 top-[74px] p-6" aria-hidden="true"><div className="h-6 w-1/3 rounded bg-neutral-200 animate-pulse" /><div className="mt-4 h-40 rounded bg-neutral-100 animate-pulse" /></div>}
        <iframe ref={ref} key={app.slug} src={app.path} title={app.name} className={`ruang-frame w-full border-0${guide ? ' hidden' : ''}`} allow="clipboard-read; clipboard-write; fullscreen" onLoad={() => { setCloud(false); check(); }} />
      </>}
    </div>
  );
}
