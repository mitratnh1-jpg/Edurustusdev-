import { Code2 } from 'lucide-react';
import { isApp } from '../../lib/appMode';

export function AppFooter() {
  if (isApp()) return null;
  const ruang = Boolean((window as Window & { EDU_RUANG?: boolean }).EDU_RUANG);
  return (
    <footer className="print:hidden bg-[#080b14] text-slate-300 mt-10">
      <div className="max-w-5xl mx-auto px-4 py-6 text-center space-y-2">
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
      </div>
    </footer>
  );
}
