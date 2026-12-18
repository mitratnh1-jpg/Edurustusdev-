import { useEffect } from 'react';

export function TautanDitutup() {
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow, noarchive');
    history.replaceState(null, '', location.pathname);
  }, []);
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FCFBFA] p-4">
      <div className="w-full max-w-md bg-white border border-[#e5e0da] rounded-2xl shadow-sm p-6 text-center">
        <h1 className="text-lg font-bold text-[#0d0d0e]">Tautan wali murid sudah tidak tersedia</h1>
        <p className="mt-2 text-sm text-slate-600">Hadir tidak lagi menyediakan tautan publik untuk wali murid. Semua tautan yang pernah dibuat sudah dicabut. Untuk informasi kehadiran atau nilai, hubungi guru atau sekolah secara langsung.</p>
      </div>
    </main>
  );
}
