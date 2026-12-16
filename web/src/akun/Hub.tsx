import { useEffect, useState } from 'react';
import { catalog, SERVICES, type Catalog as Cat, type Flow } from './lib';
import { Login } from './Login';
import { Catalog, CartView, useCart } from './Cart';
import { Skeleton } from './Skel';
import { Footer } from './Footer';

export const FREE = [
  ['Lesson Planner', '/tools/lesson-planner/', 'Perangkat ajar, slide, dan cetak'],
  ['Quiz Studio', '/tools/quiz-studio/', 'Kuis Basic dan Connected Apps Script'],
  ['Worksheet Studio', '/tools/worksheet-studio/', 'Lembar kerja interaktif'],
  ['Assessment Studio', '/tools/assessment-studio/', 'Kisi-kisi dan kartu soal'],
  ['Learning Media Studio', '/tools/learning-media-studio/', 'Media pembelajaran'],
  ['Hadir', '/tools/hadir/', 'Presensi dan nilai, maksimal 2 kelas'],
  ['SADIRA MANDIRI', '/tools/sadira/#mandiri', 'Antrean rapor di Google Apps Script sendiri'],
];

export function FreeList({ title = 'Paket Free: aplikasi mandiri' }: { title?: string }) {
  return (
    <section aria-labelledby="free-judul" className="rt-card p-5">
      <h2 id="free-judul" className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-neutral-700">Versi Free berdiri sendiri dengan fitur terbatas dan data tersimpan di perangkat Anda. Ruang kerja terintegrasi di akun hanya untuk paket PRO.</p>
      <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {FREE.map(([n, h, d]) => <li key={h}><a href={h} className="block rt-card-sand p-3 hover:ring-2 hover:ring-[#0369A1]"><span className="font-semibold">{n}</span><span className="block text-xs text-neutral-700 mt-0.5">{d}</span></a></li>)}
      </ul>
    </section>
  );
}

export function Hub({ flow, notice }: { flow: Flow; notice?: string }) {
  const [cat, setCat] = useState<Cat | null>(null);
  const [err, setErr] = useState('');
  const cart = useCart();
  useEffect(() => { catalog().then(setCat, e => setErr(e instanceof Error ? e.message : String(e))); }, []);
  const toLogin = () => {
    document.getElementById('masuk')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => document.getElementById('em')?.focus({ preventScroll: true }), 400);
  };
  const back = SERVICES[flow.next];
  const note = cart.length ? `Keranjang berisi ${cart.length} paket. Masuk atau daftar untuk checkout.` : flow.pick === 'sadira' ? 'Masuk untuk membeli kuota SADIRA PRO.' : back ? `Masuk untuk melanjutkan ke ${back}.` : undefined;

  return (
    <>
    <header className="eh-top">
      <div className="eh-nav">
        <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
          <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
          <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
        </a>
        <span className="eh-app"><b>Akun</b><small>Paket PRO</small></span>
        <span className="eh-sp" aria-hidden="true" />
        <div className="eh-acts">
          <a href="#keranjang" className="eh-btn">Keranjang{cart.length ? ` (${cart.length})` : ''}</a>
          <a href="#masuk" className="eh-btn eh-pri">Masuk</a>
        </div>
      </div>
    </header>
    <div className="max-w-6xl mx-auto px-3 sm:px-6 pb-4 pt-1">

      <section className="rt-hero mt-4">
        <span className="rt-pill rt-pill-dark">Rutusdev Edu PRO</span>
        <h1 className="!text-white text-2xl sm:text-3xl font-medium mt-3">Semua aplikasi berbayar dalam satu akun</h1>
        <p>Pilih Paket PRO Terintegrasi atau Lisensi PRO per Aplikasi, checkout, lalu transfer Bank Mandiri. Setelah konfirmasi transfer, aplikasi langsung terbuka di ruang kerja akun, mulai Lesson Planner sampai Hadir.</p>
      </section>

      <section aria-labelledby="paket-judul" className="mt-6 space-y-3">
        <h2 id="paket-judul" className="text-lg font-semibold">1. Pilih paket</h2>
        {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
        {!cat && !err ? <Skeleton /> : cat && <Catalog plans={cat.plans} pick={flow.pick} onSadira={toLogin} sadiraLabel="Masuk untuk SADIRA PRO" sadiraPrice={cat.sadira_price} />}
      </section>

      <div className="mt-8">{cat && <CartView plans={cat.plans} me={null} onLogin={toLogin} />}</div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold mb-3">2. Masuk atau daftar</h2>
        <Login notice={notice} note={note} />
      </div>

      <div className="mt-10"><FreeList /></div>
      <Footer />
    </div>
    </>
  );
}
