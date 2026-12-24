import { batasMurid, rp, type Plan } from './lib';

const STUDIOS = ['lesson-planner', 'quiz-studio', 'worksheet-studio', 'assessment-studio', 'learning-media-studio'];

export function PlanInfo({ p }: { p: Plan }) {
  const studios = STUDIOS.filter(s => p.features.includes(s)).length;
  return (
    <>
      <p className="rt-label">{p.kind === 'app' ? 'Lisensi satu aplikasi' : p.seats > 1 ? `Terintegrasi · ${p.seats} kursi pengguna` : 'Terintegrasi · 1 guru'}</p>
      <h3 className="text-lg font-semibold mt-1">{p.name}</h3>
      <p className="mt-1"><span className="text-2xl font-semibold">{rp(p.monthly_price)}</span><span className="text-sm text-neutral-600">/bulan</span></p>
      {p.year_price > 0 && <p className="text-xs text-neutral-700">{p.year_first_price && p.year_first_price < p.year_price ? <><s>{rp(p.year_price)}</s> <b>{rp(p.year_first_price)}</b> untuk 12 bulan{p.year_discount_once ? ' pertama' : ''}</> : <>{rp(p.year_price)} untuk 12 bulan</>}</p>}
      <ul className="mt-3 space-y-1 text-sm text-neutral-700 list-disc pl-5">
        {p.kind === 'app' ? (
          <>
            <li>Hanya {p.name} terbuka di ruang kerja akun</li>
            {p.features.includes('hadir') ? <li>{batasMurid(p)}</li> : <li>Cadangan cloud {p.docs_limit} berkas, penyimpanan {p.storage_mb / 1024} GB</li>}
            {p.submissions_month > 0 && <li>{p.submissions_month} kiriman murid per bulan</li>}
          </>
        ) : (
          <>
            <li>{studios === 5 ? 'Kelima studio' : `${studios} studio`} terbuka di ruang kerja akun</li>
            <li>Cadangan cloud {p.docs_limit} berkas per guru</li>
            <li>Penyimpanan {p.storage_mb >= 1024 ? p.storage_mb / 1024 + ' GB' : p.storage_mb + ' MB'} per guru</li>
            <li>{p.submissions_month} kiriman kuis/lembar kerja murid per bulan</li>
            {p.features.includes('hadir') ? <li>Hadir: {batasMurid(p).replace(/^./, c => c.toLowerCase())}</li> : <li>Hadir belum termasuk</li>}
            {p.seats > 1 && <li>Undang guru lewat email; data tiap guru terpisah</li>}
          </>
        )}
      </ul>
    </>
  );
}

export function SadiraInfo({ price = 20000 }: { price?: number }) {
  return (
    <>
      <p className="rt-label">Antrean rapor · Paket PRO</p>
      <h3 className="text-lg font-semibold mt-1">SADIRA PRO</h3>
      <p className="mt-1"><span className="text-2xl font-semibold">{rp(price)}</span><span className="text-sm text-neutral-600">/sesi</span></p>
      <ul className="mt-3 space-y-1 text-sm text-neutral-700 list-disc pl-5">
        <li>Satu sesi untuk satu kali antrean pengambilan rapor</li>
        <li>Sesi pertama gratis untuk setiap guru, termasuk pengguna Free</li>
        <li>Layanan terkelola, tanpa memasang Apps Script</li>
        <li>Guru diverifikasi admin, kuota sesi dibeli di akun ini</li>
      </ul>
    </>
  );
}
