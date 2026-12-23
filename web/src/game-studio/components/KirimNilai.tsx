import { useState } from 'react';
import { adaJalur, daftarTujuan, kirimKeSpreadsheet, tautanEmail, tautanWa, tautanWaPilih, teksHasil, type HasilMurid, type KirimGame } from '../kirimNilai';

export function TujuanNilai({ kirim }: { kirim: KirimGame }) {
  const tujuan = daftarTujuan(kirim);
  if (!tujuan.length) {
    return (
      <p className="gs-sand p-3 text-xs text-zinc-800">Tautan ini tidak berisi tujuan nilai. Setelah bermain, kamu bisa menyalin hasilnya atau memilih penerima sendiri di WhatsApp.</p>
    );
  }
  return (
    <section className="gs-sand p-3 space-y-2 text-xs text-zinc-800 min-w-0" aria-label="Tujuan nilai">
      <p className="text-sm font-bold text-[#080b14] break-words">Nilai dikirim ke: {kirim.namaGuru || 'guru (nama tidak diisi)'}</p>
      <dl className="space-y-1">
        {tujuan.map(([jalur, isi]) => (
          <div key={jalur} className="flex flex-wrap gap-x-2 min-w-0">
            <dt className="font-semibold">{jalur}:</dt>
            <dd className="min-w-0 break-all">{isi}</dd>
          </div>
        ))}
      </dl>
      <p>Nama dan tujuan ini diisi pembuat tautan, tidak diperiksa Rutusdev Edu. Bukan gurumu? Jangan kirim.</p>
    </section>
  );
}

interface KirimNilaiProps {
  kirim: KirimGame;
  judul: string;
  jenis: string;
  hasil: HasilMurid;
}

export function KirimNilai({ kirim, judul, jenis, hasil }: KirimNilaiProps) {
  const [pesan, setPesan] = useState('');
  const [kirimGs, setKirimGs] = useState<'idle' | 'proses' | 'ok' | 'gagal'>('idle');
  const teks = teksHasil(judul, hasil, jenis);

  async function keSpreadsheet() {
    if (kirimGs === 'proses') return;
    setKirimGs('proses');
    try {
      setKirimGs((await kirimKeSpreadsheet(kirim.skrip, judul, hasil)) ? 'ok' : 'gagal');
    } catch {
      setKirimGs('gagal');
    }
  }

  async function salin() {
    try {
      await navigator.clipboard.writeText(teks);
      setPesan('Ringkasan tersalin. Tempel di chat untuk guru.');
    } catch {
      setPesan('Gagal menyalin. Tekan lama teks ringkasan untuk menyalin.');
    }
  }

  return (
    <div className="space-y-4">
      <pre className="whitespace-pre-wrap break-words rounded-xl border border-[#e5e0da] bg-white p-3 text-xs text-zinc-800">{teks}</pre>
      <div className="space-y-2">
        <h3 className="text-sm font-bold">Kirim nilai ke guru</h3>
        <TujuanNilai kirim={kirim} />
        {kirim.skrip && (
          <button type="button" onClick={keSpreadsheet} disabled={kirimGs === 'proses' || kirimGs === 'ok'} className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-60">
            {kirimGs === 'proses' ? 'Mengirim...' : kirimGs === 'ok' ? 'Terkirim ke Spreadsheet guru' : 'Kirim ke Spreadsheet guru'}
          </button>
        )}
        {kirimGs === 'gagal' && <p role="alert" className="text-xs font-semibold text-red-700">Gagal mengirim ke Spreadsheet. Periksa sinyal lalu coba lagi, atau pakai cara lain di bawah.</p>}
        {kirim.wa && (
          <a className="gs-btn-secondary block w-full py-2.5 text-sm text-center" href={tautanWa(kirim.wa, teks)} target="_blank" rel="noopener noreferrer">
            Kirim lewat WhatsApp guru
          </a>
        )}
        {(kirim.grup || !adaJalur(kirim)) && (
          <a className="gs-btn-secondary block w-full py-2.5 text-sm text-center" href={tautanWaPilih(teks)} target="_blank" rel="noopener noreferrer" onClick={() => setPesan(kirim.grup ? 'WhatsApp dibuka. Pilih grup kelas, lalu tekan kirim.' : 'WhatsApp dibuka. Pilih gurumu, lalu tekan kirim.')}>
            {kirim.grup ? 'Kirim ke grup WhatsApp kelas' : 'Kirim lewat WhatsApp (pilih penerima)'}
          </a>
        )}
        {kirim.email && (
          <a className="gs-btn-secondary block w-full py-2.5 text-sm text-center" href={tautanEmail(kirim.email, judul, hasil, teks)}>
            Kirim lewat email
          </a>
        )}
        <button type="button" onClick={salin} className="gs-btn-secondary w-full py-2.5 text-sm">Salin ringkasan</button>
        {pesan && <p role="status" className="text-xs font-semibold text-emerald-800">{pesan}</p>}
      </div>
    </div>
  );
}
