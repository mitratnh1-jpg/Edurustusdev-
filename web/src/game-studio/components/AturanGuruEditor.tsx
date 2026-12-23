import { lengkapiAturan, ringkasAturan, WAKTU_SOAL_MAKS, WAKTU_SOAL_MIN, WAKTU_SOAL_STANDAR, type AturanGuru } from '../aturanGuru';
import type { GameConfig } from '../types';

type KunciPilih = 'pembahasan' | 'petunjuk' | 'penalti' | 'remedial' | 'mainUlang';

const PILIHAN: { kunci: KunciPilih; label: string; isi: [string, string][] }[] = [
  { kunci: 'pembahasan', label: 'Waktu pembahasan', isi: [['benar', 'Setelah jawaban benar'], ['remedial', 'Hanya setelah bantuan belajar'], ['misi', 'Setelah misi selesai']] },
  { kunci: 'petunjuk', label: 'Petunjuk', isi: [['mati', 'Mati'], ['standar', 'Standar (murid membuka sendiri)'], ['intensif', 'Intensif (langsung tampil)']] },
  { kunci: 'penalti', label: 'Penalti saat salah', isi: [['ringan', 'Ringan'], ['standar', 'Standar'], ['adaptif', 'Adaptif (ringan setelah 2 kali salah)']] },
  { kunci: 'remedial', label: 'Bantuan belajar', isi: [['wajib', 'Lengkap (prasyarat, konsep, penguatan)'], ['singkat', 'Singkat (penjelasan, lalu coba lagi)']] },
  { kunci: 'mainUlang', label: 'Pengulangan misi', isi: [['bebas', 'Boleh diulang'], ['dibatasi', 'Satu kali sampai selesai']] },
];

const SAKLAR: { kunci: 'acakUlang' | 'bonusCepat' | 'teksBesar' | 'bacakan' | 'waktuTambahan' | 'kurangiGerak'; label: string }[] = [
  { kunci: 'acakUlang', label: 'Acak urutan pilihan saat mencoba lagi' },
  { kunci: 'bonusCepat', label: 'Kombo dan target waktu' },
  { kunci: 'teksBesar', label: 'Teks soal lebih besar' },
  { kunci: 'bacakan', label: 'Tombol bacakan soal' },
  { kunci: 'waktuTambahan', label: 'Waktu tambahan 50%' },
  { kunci: 'kurangiGerak', label: 'Kurangi gerakan dan guncangan' },
];

export function AturanGuruEditor({ nilai, onUbah }: { nilai: GameConfig['aturan']; onUbah: (n: GameConfig['aturan']) => void }) {
  const a = lengkapiAturan(nilai);
  const diubah = Object.keys(ringkasAturan(nilai) || {}).length;
  const ubah = (patch: Partial<AturanGuru>) => onUbah(ringkasAturan({ ...a, ...patch }));
  const modeWaktu = a.waktuSoal === 0 ? 'mati' : a.waktuSoal === WAKTU_SOAL_STANDAR ? 'standar' : 'khusus';
  return (
    <details className="gs-card p-0">
      <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-[#080b14]">
        Aturan belajar dan aksesibilitas <span className="font-normal text-zinc-600">({diubah ? `${diubah} diubah` : 'memakai bawaan'})</span>
      </summary>
      <div className="px-4 pb-4 space-y-4">
        <p className="text-xs text-zinc-700">Pengaturan ini berlaku untuk semua murid di game ini. XP tidak berubah: 100, 75, atau 50, sekali per soal. Kunci jawaban tidak pernah tampil sebelum murid berhasil.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PILIHAN.map(p => (
            <label key={p.kunci} className="block text-xs font-semibold text-zinc-700 min-w-0">
              {p.label}
              <select className="gs-input mt-1 font-normal" value={a[p.kunci]} onChange={e => ubah({ [p.kunci]: e.target.value } as Partial<AturanGuru>)}>
                {p.isi.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
          ))}
          <div className="min-w-0">
            <label className="block text-xs font-semibold text-zinc-700">
              Batas waktu tiap soal
              <select className="gs-input mt-1 font-normal" value={modeWaktu} onChange={e => ubah({ waktuSoal: e.target.value === 'mati' ? 0 : e.target.value === 'standar' ? WAKTU_SOAL_STANDAR : 90 })}>
                <option value="mati">Mati</option>
                <option value="standar">Standar ({WAKTU_SOAL_STANDAR} detik)</option>
                <option value="khusus">Nilai khusus</option>
              </select>
            </label>
            {modeWaktu === 'khusus' && (
              <label className="mt-2 block text-xs font-semibold text-zinc-700">
                Detik ({WAKTU_SOAL_MIN} sampai {WAKTU_SOAL_MAKS})
                <input key={a.waktuSoal} type="number" min={WAKTU_SOAL_MIN} max={WAKTU_SOAL_MAKS} className="gs-input mt-1 tabular-nums font-normal" defaultValue={a.waktuSoal} onBlur={e => ubah({ waktuSoal: Number(e.target.value) || 90 })} />
              </label>
            )}
          </div>
        </div>
        <p className="text-xs text-zinc-700">Waktu yang habis menampilkan petunjuk dan tidak dihitung salah. Batas waktu berlaku di game yang menampilkan soal dalam panel.</p>
        <fieldset className="grid sm:grid-cols-2 gap-x-4 gap-y-1">
          <legend className="text-xs font-semibold text-zinc-700 mb-1">Permainan dan aksesibilitas</legend>
          {SAKLAR.map(s => (
            <label key={s.kunci} className="flex items-center gap-2.5 min-h-[44px] text-sm text-zinc-900 cursor-pointer">
              <input type="checkbox" className="w-5 h-5 shrink-0" checked={a[s.kunci]} onChange={e => ubah({ [s.kunci]: e.target.checked } as Partial<AturanGuru>)} />
              <span className="min-w-0">{s.label}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </details>
  );
}
