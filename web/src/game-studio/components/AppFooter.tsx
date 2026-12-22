import { Code2, Heart } from 'lucide-react';
import { isApp } from '../../lib/appMode';

export function AppFooter() {
  if (isApp()) return null;
  const ruang = Boolean((window as Window & { EDU_RUANG?: boolean }).EDU_RUANG);
  return (
    <footer className="print:hidden bg-[#080b14] text-slate-300 mt-10">
      <div className="max-w-5xl mx-auto px-4 py-6 text-center space-y-2 flex flex-col items-center">
        <img src="/logo-rutusdev-edu-dark.png" alt="Rutusdev Edu" width={150} height={32} loading="lazy" decoding="async" className="h-8 w-auto" />
        {ruang ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-white">
            <Code2 className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
            <span>developed by @hndx07</span>
          </span>
        ) : (
          <a href="https://rutusdev.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-white hover:text-[#38bdf8]">
            <Code2 className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
            <span>developed by @hndx07</span>
          </a>
        )}
        <p className="edu-free text-xs leading-relaxed max-w-xl mx-auto">
          Versi Free mandiri. Dibuat untuk membantu kemudahan administrasi guru Indonesia. Aplikasi open source ini gratis digunakan (free to use).{' '}
          <a href="/privacy/" className="underline text-slate-200 hover:text-white">Kebijakan privasi</a>
        </p>
        <p className="edu-pro text-xs leading-relaxed max-w-xl mx-auto">Bagian dari Rutusdev Edu PRO: dibuka dari ruang kerja akun, data tersinkron ke cloud.</p>
        <a href="/donasi/" target="_blank" rel="noopener" data-donasi="" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#38bdf8] hover:text-white underline underline-offset-4 min-h-10 px-2">
          <Heart className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Free to donate</span>
        </a>
      </div>
    </footer>
  );
}
