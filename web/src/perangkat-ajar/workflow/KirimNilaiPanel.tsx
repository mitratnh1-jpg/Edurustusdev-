import React from 'react';
import type { QuizSettings } from '../materi/types';
import { normEmail, normGrup, normWa } from '../materi/utils/kirimHasil';

interface Props {
  q: QuizSettings;
  onChange: (patch: Partial<QuizSettings>) => void;
  /** 'rt' = gaya halaman Materi; 'neo' = gaya formulir prompt (Asesmen). */
  gaya?: 'rt' | 'neo';
}

/**
 * Jalur kumpul nilai tanpa server (seperti Quiz Studio mode Basic): WhatsApp grup, WhatsApp guru, email guru.
 * Murid menekan tombol kirim di slide "Kirim Hasil"; aplikasinya terbuka dengan ringkasan nilai sudah terisi.
 * Boleh diisi satu, dua, atau ketiganya; yang kosong tidak tampil. Berlaku untuk semua unit.
 */
export const KirimNilaiPanel: React.FC<Props> = ({ q, onChange, gaya = 'rt' }) => {
  const kelasInput = gaya === 'rt' ? 'rt-input' : 'w-full px-3 py-1.5 text-xs font-mono border-2 border-stone-900 rounded bg-white';
  const labelCls = gaya === 'rt' ? 'block text-xs font-semibold text-neutral-800 mb-1' : 'block text-[11px] font-bold text-stone-700 mb-0.5';
  const salah = 'text-[11px] font-bold text-red-700 mt-1';

  const grup = q.waGrup || '';
  const wa = q.waGuru || '';
  const email = q.emailGuru || '';

  return (
    <div className="space-y-3">
      <p className="text-xs text-neutral-700 leading-relaxed">
        Pilihan tanpa akun dan tanpa Apps Script. Murid mengisi nama, nilai dihitung di peramban, lalu murid menekan tombol kirim.
        WhatsApp atau email terbuka dengan ringkasan hasil sudah terisi. Isi salah satu, dua, atau ketiganya.
      </p>

      <div>
        <label className={labelCls} htmlFor="kn-grup">Tautan grup WhatsApp kelas (opsional)</label>
        <input
          id="kn-grup"
          type="url"
          inputMode="url"
          className={`${kelasInput} ${grup && !normGrup(grup) ? 'border-red-600 bg-red-50' : ''}`}
          placeholder="https://chat.whatsapp.com/..."
          value={grup}
          onChange={(e) => onChange({ waGrup: e.target.value })}
        />
        {grup && !normGrup(grup) && <p className={salah}>Tautan harus berbentuk https://chat.whatsapp.com/KODE.</p>}
        {normGrup(grup) && (
          <p className="text-[11px] text-neutral-600 mt-1">Anggota grup dapat membaca nilai murid yang masuk. Murid memilih grup ini saat WhatsApp terbuka.</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls} htmlFor="kn-wa">WhatsApp guru (opsional)</label>
          <input
            id="kn-wa"
            type="tel"
            inputMode="tel"
            className={`${kelasInput} ${wa && !normWa(wa) ? 'border-red-600 bg-red-50' : ''}`}
            placeholder="08123456789 atau 628123456789"
            value={wa}
            onChange={(e) => onChange({ waGuru: e.target.value })}
          />
          {wa && !normWa(wa) && <p className={salah}>Nomor tidak valid. Contoh: 08123456789.</p>}
        </div>
        <div>
          <label className={labelCls} htmlFor="kn-email">Email guru (opsional)</label>
          <input
            id="kn-email"
            type="email"
            inputMode="email"
            className={`${kelasInput} ${email && !normEmail(email) ? 'border-red-600 bg-red-50' : ''}`}
            placeholder="nama@sekolah.sch.id"
            value={email}
            onChange={(e) => onChange({ emailGuru: e.target.value })}
          />
          {email && !normEmail(email) && <p className={salah}>Alamat email tidak valid.</p>}
        </div>
      </div>
    </div>
  );
};
