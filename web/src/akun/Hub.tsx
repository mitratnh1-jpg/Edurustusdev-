import { useEffect, useState } from 'react';
import { catalog, saveFlow, SERVICES, type Catalog, type Flow } from './lib';
import { Login } from './Login';
import { PlanInfo, SadiraInfo } from './Plans';
import { Skeleton } from './Skel';
import { Footer } from './Footer';

const FREE = [
  ['Lesson Planner', '/tools/lesson-planner/', 'Perangkat ajar, slide, dan cetak'],
  ['Quiz Studio', '/tools/quiz-studio/', 'Kuis Basic dan Connected Apps Script'],
  ['Worksheet Studio', '/tools/worksheet-studio/', 'Lembar kerja interaktif'],
  ['Assessment Studio', '/tools/assessment-studio/', 'Kisi-kisi dan kartu soal'],
  ['Learning Media Studio', '/tools/learning-media-studio/', 'Media pembelajaran'],
  ['SADIRA MANDIRI', '/tools/sadira/#mandiri', 'Antrean rapor di Google Apps Script sendiri'],
];

export function Hub({ flow, setFlow, notice }: { flow: Flow; setFlow: (f: Flow) => void; notice?: string }) {
  const [cat, setCat] = useState<Catalog | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { catalog().then(setCat, e => setErr(e instanceof Error ? e.message : String(e))); }, []);

  const pick = (code: string) => {
    const f = { ...flow, pick: code }; saveFlow(f); setFlow(f);
    document.getElementById('masuk')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => document.getElementById('em')?.focus({ preventScroll: true }), 400);
  };
  const picked = flow.pick === 'sadira' ? 'SADIRA PRO' : flow.pick === 'hadir' ? 'Hadir' : cat?.plans.find(p => p.code === flow.pick)?.name || '';
  const back = SERVICES[flow.next];
  const note = picked ? `Pilihan Anda: ${picked}. Setelah masuk, Anda langsung diarahkan ke ${flow.pick === 'sadira' || flow.pick === 'hadir' ? picked : 'pembayaran paket ini'}.` : back ? `Masuk untuk melanjutkan ke ${back}.` : undefined;

  const card = (code: string, body: React.ReactNode) => (
    <article key={code} className={`rt-card p-5 flex flex-col ${flow.pick === code ? 'ring-2 ring-amber-500' : ''}`}>
      {body}
      <button type="button" className={`rt-btn w-full mt-4 ${flow.pick === code ? '' : 'rt-btn-primary'}`} onClick={() => pick(code)} aria-pressed={flow.pick === code}>{flow.pick === code ? 'Dipilih · lanjut masuk' : 'Pilih paket ini'}</button>
    </article>
  );

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4">
      <header className="rt-nav flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <a href="/" className="flex items-center gap-2 min-w-0">
          <img src="/logo-mark.svg" alt="" width={32} height={32} className="w-8 h-8" />
          <span className="min-w-0"><span className="block font-semibold leading-tight">Akun dan PRO</span><span className="rt-label block truncate">Rutusdev Edu</span></span>
        </a>
        <a href="#masuk" className="rt-btn rt-btn-sm rt-btn-primary">Masuk</a>
      </header>

      <section className="rt-hero mt-4">
        <span className="rt-pill rt-pill-dark">Rutusdev Edu PRO</span>
        <h1 className="!text-white text-2xl sm:text-3xl font-medium mt-3">Semua layanan PRO dalam satu akun</h1>
        <p>Pilih paket, masuk sekali, lalu pakai cadangan cloud studio, pengumpul hasil kuis dan lembar kerja, Hadir tanpa batas kelas, dan SADIRA PRO. Pembayaran lewat transfer Bank Mandiri dan diverifikasi admin.</p>
      </section>

      <section aria-labelledby="paket-judul" className="mt-6 space-y-3">
        <h2 id="paket-judul" className="text-lg font-semibold">1. Pilih paket</h2>
        <p className="text-sm text-neutral-700">Paket dibayar per 6 atau 12 bulan. Paket 12 bulan dihitung 10 bulan.</p>
        {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
        {!cat && !err ? <Skeleton /> : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
            {(cat?.plans || []).map(p => card(p.code, <PlanInfo p={p} />))}
            {card('sadira', <SadiraInfo price={cat?.sadira_price || 50000} />)}
          </div>
        )}
      </section>

      <div className="mt-8">
        <h2 className="text-lg font-semibold mb-3">2. Masuk atau daftar</h2>
        <Login notice={notice} note={note} />
      </div>

      <section aria-labelledby="gratis-judul" className="mt-10 rt-card p-5">
        <h2 id="gratis-judul" className="text-lg font-semibold">Versi gratis tanpa akun</h2>
        <p className="mt-1 text-sm text-neutral-700">Aplikasi berikut tetap gratis dan berdiri sendiri. Data tersimpan di perangkat Anda. Hadir gratis untuk 2 kelas dengan akun yang sama.</p>
        <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FREE.map(([n, h, d]) => <li key={h}><a href={h} className="block rt-card-sand p-3 hover:ring-2 hover:ring-[#0369A1]"><span className="font-semibold">{n}</span><span className="block text-xs text-neutral-700 mt-0.5">{d}</span></a></li>)}
        </ul>
      </section>
      <Footer />
    </div>
  );
}
