import { useEffect, useState } from 'react';
import { BRAND, catalog, rp, SERVICES, TAGLINE, type Catalog as Cat, type Flow, ketTahunan } from './lib';
import { Login } from './Login';
import { PlanInfo } from './Plans';
import { Footer } from './Footer';
import { APP_NOTE, isApp } from '../lib/appMode';

export const FREE = [
  ['Hadir', '/tools/hadir/', 'Presensi dan nilai, masuk dengan akun (PRO Gratis 1 kelas, 30 murid)'],
  ['Lesson Planner', '/tools/lesson-planner/', 'Perangkat ajar, slide, dan cetak'],
  ['Assessment Studio', '/tools/assessment-studio/', 'Kisi-kisi dan kartu soal'],
  ['Quiz Studio', '/tools/quiz-studio/', 'Kuis Basic dan Connected Apps Script'],
  ['Worksheet Studio', '/tools/worksheet-studio/', 'Lembar kerja interaktif'],
  ['Learning Media Studio', '/tools/learning-media-studio/', 'Media pembelajaran'],
  ['Game Studio', '/tools/game-studio/', 'Paket Free: semua game 2D, tautan murid'],
  ['SADIRA MANDIRI', '/tools/sadira/#mandiri', 'Antrean rapor di Google Apps Script sendiri'],
];

export function FreeList({ title = 'Paket Free: aplikasi mandiri' }: { title?: string }) {
  return (
    <section aria-labelledby="free-judul" className="rt-card p-5">
      <h2 id="free-judul" className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-neutral-700">Versi Free berdiri sendiri dengan fitur terbatas dan data tersimpan di perangkat Anda. Ruang kerja terintegrasi ada di akun: PRO Gratis dengan kuota terbatas, atau paket berbayar.</p>
      <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {FREE.map(([n, h, d]) => <li key={h}><a href={h} className="block rt-card-sand p-3 hover:ring-2 hover:ring-[#0369A1]"><span className="font-semibold">{n}</span><span className="block text-xs text-neutral-700 mt-0.5">{d}</span></a></li>)}
      </ul>
    </section>
  );
}

export function ProGratis({ ringkas }: { ringkas?: boolean }) {
  if (ringkas) return (
    <details className="rt-card p-4">
      <summary className="cursor-pointer font-semibold">Tentang akses Hadir Guru</summary>
      <p className="mt-2 text-sm text-neutral-700">Setelah mendaftar, akun mendapat PRO Gratis dengan kuota terbatas: aktif langsung untuk email sch.id dan belajar.id, atau setelah mengisi nama sekolah untuk email lain. Kelas dan murid dibuat sekali di Hadir lalu dipakai di semua modul mengajar.</p>
      <ul className="mt-2 list-disc pl-5 text-sm text-neutral-700">
        <li>1 kelas Hadir dan kuota 30 murid sekali per akun.</li>
        <li>Per bulan: 24 sesi presensi, 10 jurnal, 30 catatan kas, dan 60 kiriman murid.</li>
        <li>Data lama tetap bisa dibuka dan diekspor saat kuota penuh.</li>
        <li>{APP_NOTE}</li>
      </ul>
    </details>
  );
  return (
    <section aria-labelledby="gratis-judul" className="rt-card p-5 sm:p-6 border-2 !border-[#0369A1]">
      <span className="rt-pill">Akses PRO Gratis</span>
      <h2 id="gratis-judul" className="text-xl sm:text-2xl font-semibold mt-3">{BRAND}</h2>
      <p className="mt-1 font-semibold text-sky-800">{TAGLINE} Coba tanpa biaya.</p>
      <p className="mt-2 text-sm text-neutral-700 max-w-3xl">Daftar, lalu Hadir Guru aktif langsung untuk email sch.id dan belajar.id, atau setelah mengisi nama sekolah untuk email lain. Kelas dan murid dibuat sekali di Hadir, lalu dipakai Lesson Planner, Assessment, Quiz, Worksheet, dan Learning Media Studio; nilai murid masuk kembali ke Hadir. Semua dalam satu akun, dengan kapasitas terbatas untuk mengenal Rutusdev Edu sebelum memilih paket berlangganan.</p>
      <ul className="mt-4 grid sm:grid-cols-2 gap-2 text-sm">
        {[
          ['Satu alur terintegrasi', 'Hadir sebagai modul utama, lima modul mengajar, cadangan cloud, dan pengumpul hasil dalam satu akun.'],
          ['Kuota 30 murid', 'Satu kuota murid untuk seluruh akun, sekali pakai. Murid yang dihapus tidak mengembalikan kuota.'],
          ['Dasbor kuota', 'Pemakaian, sisa kuota, dan bagian yang terkunci terlihat jelas.'],
          ['Data tetap aman', 'Setelah kuota habis, data lama tetap bisa dibuka, diubah, dan diekspor.'],
          isApp() ? ['Langganan', APP_NOTE] : ['Upgrade kapan saja', 'Harga, pilihan durasi, dan checkout ada di dasbor setelah masuk.'],
          ['Batas pemakaian', '1 kelas Hadir. Per bulan: 24 sesi presensi, 10 jurnal, 30 catatan kas, dan 60 kiriman murid. 2 cadangan cloud dan 20 MB berkas.'],
        ].map(([t, d]) => <li key={t} className="rt-card-sand p-3"><b className="block">{t}</b><span className="text-neutral-700">{d}</span></li>)}
      </ul>
      <p className="mt-4 text-xs text-neutral-700">Kuota murid diberikan satu kali untuk setiap akun. Batas bulanan diisi ulang setiap awal bulan (WIB). PRO Gratis hanya untuk akun yang belum pernah berlangganan. Satu alamat email hanya untuk satu akun, agar kuota tidak dipakai berulang lewat akun ganda.</p>
    </section>
  );
}

function Prices({ cat }: { cat: Cat }) {
  const show = cat.plans.filter(p => p.kind !== 'app'), apps = cat.plans.filter(p => p.kind === 'app');
  return (
    <details className="rt-card p-5">
      <summary className="cursor-pointer font-semibold">Lihat harga paket berbayar</summary>
      <p className="mt-2 text-sm text-neutral-700">Harga per bulan. Paket dibeli 3, 6, atau 12 bulan. {ketTahunan(cat.plans)} Masuk untuk memesan dan checkout.</p>
      <ul className="mt-3 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{show.map(p => <li key={p.code} className="rt-card-sand p-4"><PlanInfo p={p} /></li>)}</ul>
      {apps.length > 0 && <p className="mt-3 text-sm text-neutral-700">Lisensi PRO per Aplikasi: {apps.map(p => `${p.name} ${rp(p.monthly_price)}`).join(', ')} per bulan. SADIRA PRO {rp(cat.sadira_price)}/sesi.</p>}
    </details>
  );
}

export function Hub({ flow, notice, info }: { flow: Flow; notice?: string; info?: string }) {
  const [cat, setCat] = useState<Cat | null>(null);
  const app = isApp();
  useEffect(() => { if (!app) catalog().then(setCat, () => setCat(null)); }, [app]);
  const back = SERVICES[flow.next];
  const note = app ? (back ? `Masuk untuk melanjutkan ke ${back}.` : undefined) : flow.pick === 'sadira' ? 'Masuk untuk membeli kuota SADIRA PRO.' : flow.pick ? 'Masuk untuk melanjutkan pemesanan paket di dasbor.' : back ? `Masuk untuk melanjutkan ke ${back}.` : undefined;

  return (
    <>
    <header className="eh-top">
      <div className="eh-nav">
        <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
          <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
          <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
        </a>
        <span className="eh-app"><b>Hadir Guru</b><small>PRO Gratis</small></span>
        <span className="eh-sp" aria-hidden="true" />
      </div>
    </header>
    <div className="max-w-6xl mx-auto px-3 sm:px-6 pb-4 pt-1">
      {!app && <div className="mt-4"><ProGratis /></div>}
      <div className={app ? 'mt-4' : 'mt-6'}>
        <Login notice={notice} note={note} info={info} />
      </div>
      {app && <div className="mt-6"><ProGratis ringkas /></div>}
      {cat && !app && <div className="mt-6"><Prices cat={cat} /></div>}
      {!app && <div className="mt-8"><FreeList /></div>}
    </div>
    <Footer />
    </>
  );
}
