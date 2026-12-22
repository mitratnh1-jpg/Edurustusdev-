import { tgl, ukuran, type Cloud, type Me } from './lib';

type Row = { label: string; hint: string; used: number; max: number; fmt?: (n: number) => string; unlimited?: string; chip?: string };

function Meter({ r }: { r: Row }) {
  const fmt = r.fmt || ((n: number) => n.toLocaleString('id-ID'));
  const pct = r.unlimited || r.max <= 0 ? 0 : Math.min(100, Math.round(r.used / r.max * 100));
  const full = !r.unlimited && r.max > 0 && r.used >= r.max, near = !full && pct >= 80;
  const [chip, cls] = r.unlimited ? [r.chip || 'Tanpa batas', 'bg-emerald-50 text-emerald-900 border-emerald-200']
    : full ? ['Terkunci', 'bg-red-50 text-red-900 border-red-200']
    : near ? ['Hampir penuh', 'bg-amber-50 text-amber-900 border-amber-200']
    : ['Tersedia', 'bg-sky-50 text-sky-900 border-sky-200'];
  const left = Math.max(0, r.max - r.used);
  return (
    <li className="rt-card-sand p-4 flex flex-col gap-2 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <span className="font-semibold text-sm min-w-0">{r.label}</span>
        <span className={`text-xs border rounded px-2 py-0.5 shrink-0 ${cls}`}>{chip}</span>
      </div>
      <p className="text-2xl font-semibold leading-none">{fmt(r.used)}<span className="text-sm font-normal text-neutral-600"> / {r.unlimited || (r.max > 0 ? fmt(r.max) : '-')}</span></p>
      {!r.unlimited && (
        <div className="h-2 rounded-full bg-neutral-200" role="progressbar" aria-label={r.label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-2 rounded-full ${full ? 'bg-red-600' : near ? 'bg-amber-500' : 'bg-[#0369A1]'}`} style={{ width: pct + '%' }} />
        </div>
      )}
      <p className="text-xs text-neutral-700">{r.unlimited ? r.hint : full ? 'Jatah penuh. Data lama tetap bisa dibuka, diubah, dan diekspor.' : `${fmt(left)} ${r.hint}`}</p>
    </li>
  );
}

export function Kuota({ me, cloud, toPaket, ringkas }: { me: Me; cloud: Cloud | null; toPaket?: () => void; ringkas?: boolean }) {
  const e = me.entitlement, u = cloud?.usage;
  if (e.status === 'none' && !e.delete_at) return null;
  const store = (u?.doc_bytes || 0) + (u?.file_bytes || 0), mb = e.storage_mb * 1048576;
  const t = me.trial, c = t?.caps;
  const rows: Row[] = e.trial ? [
    { label: 'Kuota murid', hint: `kesempatan penambahan murid tersisa untuk seluruh akun. ${me.hadir_students || 0} murid terdaftar; murid yang dihapus tidak mengembalikan kuota.`, used: t?.students_used ?? me.hadir_students ?? 0, max: t?.students_cap || e.trial_students || 0 },
    { label: 'Kiriman murid bulan ini', hint: 'kiriman kuis dan lembar kerja tersisa; diisi ulang setiap awal bulan.', used: u?.submissions_month || 0, max: e.submissions_month },
    { label: 'Cadangan cloud', hint: 'slot cadangan studio tersisa.', used: u?.docs || 0, max: e.docs_limit },
    { label: 'Penyimpanan berkas', hint: 'tersisa untuk gambar, PDF, dan audio.', used: store, max: mb, fmt: ukuran },
    { label: 'Kelas Hadir', hint: 'kelas tersisa.', used: t?.classes || 0, max: c?.classes || 0 },
    { label: 'Sesi presensi bulan ini', hint: 'sesi tersisa; diisi ulang setiap awal bulan.', used: t?.attendance_sessions || 0, max: c?.attendance_sessions || 0 },
    { label: 'Jurnal mengajar bulan ini', hint: 'jurnal tersisa; diisi ulang setiap awal bulan.', used: t?.journals || 0, max: c?.journals || 0 },
    { label: 'Catatan kas bulan ini', hint: 'catatan tersisa; diisi ulang setiap awal bulan.', used: t?.finances || 0, max: c?.finances || 0 },
  ] : [
    { label: 'Kiriman murid bulan ini', hint: 'tersisa; diisi ulang setiap awal bulan.', used: u?.submissions_month || 0, max: e.submissions_month },
    { label: 'Cadangan cloud', hint: 'slot cadangan studio tersisa.', used: u?.docs || 0, max: e.docs_limit },
    { label: 'Penyimpanan berkas', hint: 'tersisa untuk gambar, PDF, dan audio.', used: store, max: mb, fmt: ukuran },
    e.features.includes('hadir')
      ? e.students_cap ? { label: 'Murid di Hadir', hint: 'slot murid tersisa. Murid yang dihapus membuka slot lagi; kelas tanpa batas.', used: me.hadir_students || 0, max: e.students_cap }
        : { label: 'Murid di Hadir', hint: 'Kelas dan murid tanpa batas.', used: me.hadir_students || 0, max: 0, unlimited: 'tanpa batas' }
      : { label: 'Murid di Hadir', hint: 'Paket Anda belum mencakup Hadir: maksimal 2 kelas.', used: me.hadir_students || 0, max: 0, unlimited: 'maks. 2 kelas', chip: 'Terbatas' },
  ];
  const locked = e.trial && rows.some(r => !r.unlimited && r.max > 0 && r.used >= r.max);
  const desc = e.trial
    ? 'PRO Gratis: kuota murid berlaku sekali untuk seluruh akun; kiriman, presensi, jurnal, dan kas diisi ulang setiap awal bulan. Bagian yang penuh hanya mengunci data baru; data lama tetap bisa dibuka, diubah, dan diekspor.'
    : e.status === 'grace' ? `Masa tenggang sampai ${tgl(e.grace_until)}: data bisa dibuka dan diunduh, tetapi tidak bisa menyimpan baru.`
    : `${e.plan_name || 'Paket PRO'} aktif sampai ${tgl(e.valid_until)}.`;
  const full = rows.filter(r => !r.unlimited && r.max > 0 && r.used >= r.max).length;
  if (ringkas) return (
    <details className="group rt-card p-4 mt-4" open={full > 0}>
      <summary className="cursor-pointer flex items-center justify-between gap-3 font-semibold"><span className="flex-1">Kuota dan pemakaian</span><span className={`text-xs border rounded px-2 py-0.5 shrink-0 font-normal ${full ? 'bg-red-50 text-red-900 border-red-200' : 'bg-sky-50 text-sky-900 border-sky-200'}`}>{full ? `${full} penuh` : 'Tersedia'}</span><span aria-hidden="true" className="shrink-0 text-neutral-600 transition-transform group-open:rotate-180">▾</span></summary>
      <p className="mt-2 text-sm text-neutral-700">{desc}</p>
      {!cloud && <p className="mt-2 text-sm text-neutral-700">Pemakaian cloud sedang dimuat atau belum bisa dibaca. Coba muat ulang halaman.</p>}
      <ul className="mt-3 grid gap-3">{rows.map(r => <Meter key={r.label} r={r} />)}</ul>
    </details>
  );
  return (
    <section aria-labelledby="kuota-judul" className="rt-card p-5 mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 id="kuota-judul" className="text-lg font-semibold">Kuota dan pemakaian</h2>
          <p className="text-sm text-neutral-700">{e.trial
            ? 'PRO Gratis: kuota murid berlaku sekali untuk seluruh akun; kiriman, presensi, jurnal, dan kas diisi ulang setiap awal bulan. Bagian yang penuh hanya mengunci data baru; data lama tetap bisa dibuka, diubah, dan diekspor.'
            : e.status === 'grace' ? `Masa tenggang sampai ${tgl(e.grace_until)}: data bisa dibuka dan diunduh, tetapi tidak bisa menyimpan baru.`
            : `${e.plan_name || 'Paket PRO'} aktif sampai ${tgl(e.valid_until)}.`}</p>
        </div>
        {e.trial && toPaket && <button type="button" className={`rt-btn rt-btn-sm ${locked ? 'rt-btn-primary' : ''}`} onClick={toPaket}>{locked ? 'Buka kunci: pilih paket' : 'Lihat paket berbayar'}</button>}
      </div>
      {!cloud && <p className="mt-3 text-sm text-neutral-700">Pemakaian cloud sedang dimuat atau belum bisa dibaca. Coba muat ulang halaman.</p>}
      <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{rows.map(r => <Meter key={r.label} r={r} />)}</ul>
    </section>
  );
}
