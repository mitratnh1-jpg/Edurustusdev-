import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Heart, Mail, MessageCircle } from 'lucide-react';

const NO_REKENING = '1390021407238';
const WA_TAMPIL = '0831-8027-0019';
const WA_LINK = 'https://wa.me/6283180270019';
const EMAIL = 'halo@rutusdev.com';

/** Halaman donasi: dibuka dari footer atau lewat alamat /#donasi. */
export const DonasiPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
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
    <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-6 space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="neo-btn px-3 py-1.5 bg-white hover:bg-neutral-100 text-black rounded-lg text-xs font-black inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke aplikasi
      </button>

      <section className="bg-rose-300 border-2 border-black rounded-2xl p-5 shadow-[4px_4px_0px_#000]">
        <div className="text-[11px] font-black uppercase tracking-wider text-neutral-800">
          Free to use · Free to donate
        </div>
        <h1 className="font-display font-black text-xl text-black leading-tight mt-1 flex items-center gap-2">
          <Heart className="w-5 h-5 shrink-0" aria-hidden="true" />
          Dukung Pengembangan Aplikasi
        </h1>
        <p className="text-sm text-neutral-900 font-medium mt-3 leading-relaxed">
          Aplikasi ini dibuat secara open source dan gratis untuk memudahkan administrasi guru di Indonesia. Anda
          bebas menggunakannya tanpa biaya. Donasi bersifat sukarela.
        </p>
        <p className="text-sm font-black text-black mt-3">Bantu kami terus berkembang dengan donasi Anda.</p>
      </section>

      <section className="bg-white border-2 border-black rounded-2xl p-5 shadow-[3px_3px_0px_#000] space-y-3">
        <h2 className="font-display font-black text-sm text-neutral-900">Transfer Donasi</h2>
        <dl className="text-sm space-y-2">
          <div className="flex justify-between gap-3">
            <dt className="text-neutral-600">Bank</dt>
            <dd className="font-black">Bank Mandiri</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-neutral-600">Atas nama</dt>
            <dd className="font-black">HENDRA SETIAWAN</dd>
          </div>
          <div className="flex justify-between items-center gap-3">
            <dt className="text-neutral-600">No. rekening</dt>
            <dd className="font-mono font-black text-base tracking-wide select-all">{NO_REKENING}</dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={salin}
          className="neo-btn w-full px-4 py-2.5 bg-emerald-300 hover:bg-emerald-200 text-black rounded-xl text-sm font-black flex items-center justify-center gap-2"
        >
          {tersalin ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {tersalin ? 'Nomor rekening tersalin' : 'Salin nomor rekening'}
        </button>
        <p className="text-xs text-neutral-600">Terima kasih. Setiap dukungan sangat berarti bagi kelanjutan aplikasi ini.</p>
      </section>

      <section className="bg-white border-2 border-black rounded-2xl p-5 shadow-[3px_3px_0px_#000] space-y-3">
        <h2 className="font-display font-black text-sm text-neutral-900">Kontak</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          <a
            href={WA_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="neo-btn px-4 py-2.5 bg-white hover:bg-neutral-100 text-black rounded-xl text-sm font-black flex items-center gap-2"
          >
            <MessageCircle className="w-4 h-4 text-emerald-700" />
            WhatsApp {WA_TAMPIL}
          </a>
          <a
            href={`mailto:${EMAIL}`}
            className="neo-btn px-4 py-2.5 bg-white hover:bg-neutral-100 text-black rounded-xl text-sm font-black flex items-center gap-2"
          >
            <Mail className="w-4 h-4 text-blue-700" />
            {EMAIL}
          </a>
        </div>
      </section>
    </main>
  );
};
