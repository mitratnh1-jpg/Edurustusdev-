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
  ['Hadir', '/tools/hadir/', 'Presensi dan nilai, gratis 2 kelas'],
  ['SADIRA MANDIRI', '/tools/sadira/#mandiri', 'Antrean rapor di Google Apps Script sendiri'],
];

export function FreeList({ title = 'Versi gratis tanpa paket' }: { title?: string }) {
  return (
    <section aria-labelledby="gratis-judul" className="rt-card p-5">
      <h2 id="gratis-judul" className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-neutral-700">Aplikasi gratis berdiri sendiri dengan fitur terbatas. Data tersimpan di perangkat Anda. Ruang kerja terintegrasi di akun hanya untuk paket berbayar.</p>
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
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4">
      <header className="rt-nav flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <a href="/" className="flex items-center gap-2 min-w-0">
          <img src="/logo-mark.svg" alt="" width={32} height={32} className="w-8 h-8" />
          <span className="min-w-0"><span className="block font-semibold leading-tight">Akun dan PRO</span><span className="rt-label block truncate">Rutusdev Edu</span></span>
        </a>
        <div className="flex gap-2">
          <a href="#keranjang" className="rt-btn rt-btn-sm">Keranjang{cart.length ? ` (${cart.length})` : ''}</a>
          <a href="#masuk" className="rt-btn rt-btn-sm rt-btn-primary">Masuk</a>
        </div>
      </header>

      <section className="rt-hero mt-4">
        <span className="rt-pill rt-pill-dark">Rutusdev Edu PRO</span>
        <h1 className="!text-white text-2xl sm:text-3xl font-medium mt-3">Semua aplikasi berbayar dalam satu akun</h1>
        <p>Pilih paket lengkap atau ketengan per aplikasi, checkout, lalu transfer Bank Mandiri. Setelah konfirmasi transfer, aplikasi langsung terbuka di ruang kerja akun, mulai Lesson Planner sampai Hadir.</p>
      </section>

      <section aria-labelledby="paket-judul" className="mt-6 space-y-3">
        <h2 id="paket-judul" className="text-lg font-semibold">1. Pilih paket</h2>
        {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
        {!cat && !err ? <Skeleton /> : cat && <Catalog plans={cat.plans} sadiraPrice={cat.sadira_price} pick={flow.pick} onSadira={toLogin} sadiraLabel="Masuk untuk beli kuota" />}
      </section>

      <div className="mt-8">{cat && <CartView plans={cat.plans} me={null} onLogin={toLogin} />}</div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold mb-3">2. Masuk atau daftar</h2>
        <Login notice={notice} note={note} />
      </div>

      <div className="mt-10"><FreeList /></div>
      <Footer />
    </div>
  );
}
