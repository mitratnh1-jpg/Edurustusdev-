import React, { useState } from 'react';
import { ArrowLeft, Copy, Check, Heart, Mail, MessageCircle } from 'lucide-react';

const NO_REKENING = '1390021407238';
const WA_TAMPIL = '0831-8027-0019';
const WA_LINK = 'https://wa.me/6283180270019';
const EMAIL = 'halo@rutusdev.com';

interface DonasiViewProps {
  onBack: () => void;
}

export const DonasiView: React.FC<DonasiViewProps> = ({ onBack }) => {
  const [tersalin, setTersalin] = useState(false);

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(NO_REKENING);
      setTersalin(true);
      window.setTimeout(() => setTersalin(false), 2500);
    } catch {
      // Clipboard tidak tersedia: nomor tetap bisa disalin manual
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-blue-900 min-h-10">
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Beranda</span>
      </button>

      <section className="rounded-2xl bg-obsidian text-white p-5 sm:p-6">
        <p className="text-[11px] font-mono font-medium uppercase tracking-wider text-sky">Free to use · Free to donate</p>
        <h1 className="text-xl sm:text-2xl font-black leading-tight mt-1 flex items-center gap-2">
          <Heart className="w-6 h-6 text-orange-rutus shrink-0" aria-hidden="true" />
          Dukung Pengembangan Aplikasi
        </h1>
        <p className="text-sm text-slate-300 mt-3 leading-relaxed">
          Aplikasi ini dibuat secara open source dan gratis untuk memudahkan administrasi guru di Indonesia. Anda bebas
          menggunakannya tanpa biaya. Donasi bersifat sukarela, tidak ada kewajiban sama sekali.
        </p>
        <p className="text-sm font-bold text-sky mt-3">Bantu kami terus berkembang dengan donasi Anda.</p>
      </section>

      <section className="bg-white border border-line rounded-2xl p-5 space-y-3">
        <h2 className="font-extrabold text-slate-900 text-sm">Transfer Donasi</h2>
        <dl className="text-sm space-y-2">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-600">Bank</dt>
            <dd className="font-bold text-slate-900">Bank Mandiri</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-600">Atas nama</dt>
            <dd className="font-bold text-slate-900">HENDRA SETIAWAN</dd>
          </div>
          <div className="flex justify-between items-center gap-3">
            <dt className="text-slate-600">No. rekening</dt>
            <dd className="font-mono font-bold text-slate-900 text-base tracking-wide select-all">{NO_REKENING}</dd>
          </div>
        </dl>
        <button
          onClick={salin}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 min-h-11"
        >
          {tersalin ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{tersalin ? 'Nomor rekening tersalin' : 'Salin nomor rekening'}</span>
        </button>
        <p className="text-xs text-slate-500">Terima kasih. Setiap dukungan sangat berarti bagi kelanjutan pengembangan aplikasi ini.</p>
      </section>

      <section className="bg-white border border-line rounded-2xl p-5 space-y-3">
        <h2 className="font-extrabold text-slate-900 text-sm">Kontak</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          <a
            href={WA_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-line hover:bg-sand rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm font-bold text-slate-900 min-h-11"
          >
            <MessageCircle className="w-4 h-4 text-emerald-700" />
            <span>WhatsApp {WA_TAMPIL}</span>
          </a>
          <a
            href={`mailto:${EMAIL}`}
            className="border border-line hover:bg-sand rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm font-bold text-slate-900 min-h-11"
          >
            <Mail className="w-4 h-4 text-blue-700" />
            <span>{EMAIL}</span>
          </a>
        </div>
      </section>
    </div>
  );
};
