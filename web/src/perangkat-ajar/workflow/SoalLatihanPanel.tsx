import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { barisSoal, JENIS_SOAL, parseSoalBaris, idYoutube, type JenisSoal } from '../materi/utils/soalLatihan';
import { samakanSlideTersimpan } from '../materi/utils/materiHtml';
import type { WorkflowUnit } from './types';
import { gambarPro } from './TautanMurid';
import { UnggahGambarPro } from './UnggahGambarPro';

interface Props {
  unit: WorkflowUnit;
  onSave: (index: number, soal: string) => void;
}

const HURUF = ['A', 'B', 'C', 'D', 'E'];
/** Pemisah format baris tidak boleh ada di dalam isian. */
const bersih = (v: string): string => v.replace(/\|/g, '/').replace(/=>/g, '→').replace(/\s*\r?\n\s*/g, ' ').trim();

/** Isian soal latihan per unit. Tersimpan ke RPP (Lampiran 1) dan slide HTML materi sekaligus. */
export const SoalLatihanPanel: React.FC<Props> = ({ unit, onSave }) => {
  const daftar = barisSoal(unit.modul.rppFormat.soalLatihan);
  const [jenis, setJenis] = useState<JenisSoal>('pg');
  const [tanya, setTanya] = useState('');
  const [opsi, setOpsi] = useState<string[]>(['', '', '', '']);
  const [kunci, setKunci] = useState<number[]>([]);
  const [benar, setBenar] = useState(true);
  const [pasangan, setPasangan] = useState<[string, string][]>([['', ''], ['', ''], ['', '']]);
  const [jawab, setJawab] = useState('');
  const [error, setError] = useState('');
  const [gambar, setGambar] = useState('');
  const [video, setVideo] = useState('');
  const [audio, setAudio] = useState('');
  const [bahasa, setBahasa] = useState('en-US');
  const [sunting, setSunting] = useState<number | null>(null);

  const simpan = (next: string[]) => {
    const teks = next.join('\n');
    samakanSlideTersimpan(
      { ...unit, modul: { ...unit.modul, rppFormat: { ...unit.modul.rppFormat, soalLatihan: teks } } },
      ['soal']
    );
    onSave(unit.index, teks);
  };

  const susun = (): string | null => {
    const q = bersih(tanya);
    if (!q) return null;
    if (jenis === 'pg' || jenis === 'pgk') {
      const isi = opsi.map((o, i) => ({ teks: bersih(o), i })).filter((o) => o.teks);
      const benarIdx = isi.map((o, baru) => (kunci.includes(o.i) ? baru : -1)).filter((i) => i >= 0);
      if (isi.length < 2 || (jenis === 'pg' ? benarIdx.length !== 1 : benarIdx.length < 2)) return null;
      return [q, ...isi.map((o, i) => `${HURUF[i]}. ${o.teks}`), `Kunci: ${benarIdx.map((i) => HURUF[i]).join(', ')}`].join(' | ');
    }
    if (jenis === 'bs') return `${q} | Kunci: ${benar ? 'Benar' : 'Salah'}`;
    if (jenis === 'jodoh') {
      const p = pasangan.map(([a, b]) => [bersih(a).replace(/=/g, '-'), bersih(b)]).filter(([a, b]) => a && b);
      return p.length < 2 ? null : [q, ...p.map(([a, b]) => `${a} = ${b}`)].join(' | ');
    }
    if (jenis === 'isian') return bersih(jawab) ? `${q} | Isian: ${bersih(jawab)}` : null;
    return bersih(jawab) ? `${q} => ${bersih(jawab)}` : q;
  };

  const kosongkan = () => {
    setTanya(''); setOpsi(['', '', '', '']); setKunci([]); setPasangan([['', ''], ['', ''], ['', '']]);
    setJawab(''); setGambar(''); setVideo(''); setAudio(''); setBahasa('en-US'); setSunting(null); setError('');
  };

  const muat = (i: number) => {
    const s = parseSoalBaris(daftar[i]);
    kosongkan();
    setSunting(i); setJenis(s.tipe); setTanya(s.q); setGambar(s.gambar || ''); setVideo(s.video || ''); setAudio(s.audio || ''); setBahasa(s.bahasa || 'en-US');
    if (s.tipe === 'pg') { setOpsi(s.opsi); setKunci([s.kunci]); }
    if (s.tipe === 'pgk') { setOpsi(s.opsi); setKunci(s.kunci); }
    if (s.tipe === 'bs') setBenar(s.benar);
    if (s.tipe === 'jodoh') setPasangan(s.pasangan);
    if (s.tipe === 'isian') setJawab(s.jawab.join('; '));
    if (s.tipe === 'uraian') setJawab(s.jawab || '');
    document.getElementById('soal-latihan')?.scrollIntoView();
  };

  const tambah = () => {
    const g = gambar.trim(), v = video.trim();
    if (g && (!/^https:\/\/\S+$/.test(g) || /photos\.app\.goo\.gl|photos\.google\.com/.test(g))) {
      setError('Gunakan tautan Google Drive atau tautan gambar langsung (lh3.googleusercontent.com). Tautan berbagi Google Foto tidak bisa ditampilkan.');
      return;
    }
    if (v && !idYoutube(v)) {
      setError('Tautan video harus dari YouTube.');
      return;
    }
    const baris = susun();
    if (!baris) {
      setError(
        jenis === 'pg'
          ? 'Isi soal, minimal 2 opsi, dan tandai 1 jawaban benar.'
          : jenis === 'pgk'
            ? 'Isi soal, lalu tandai minimal 2 jawaban benar.'
            : jenis === 'jodoh'
              ? 'Isi instruksi dan minimal 2 pasangan.'
              : 'Lengkapi soal dan jawabannya.'
      );
      return;
    }
    const a = audio.replace(/[|\s]+/g, ' ').trim();
    const lengkap = [baris, g && `Gambar: ${g}`, v && `Video: ${v}`, a && `Audio: ${a}`, a && bahasa !== 'en-US' && `Bahasa: ${bahasa}`].filter(Boolean).join(' | ');
    simpan(sunting === null ? [...daftar, lengkap] : daftar.map((x, i) => (i === sunting ? lengkap : x)));
    kosongkan();
  };

  const tandai = (i: number) =>
    setKunci((k) => (jenis === 'pg' ? [i] : k.includes(i) ? k.filter((x) => x !== i) : [...k, i]));

  return (
    <section aria-labelledby="soal-latihan" className="rt-card no-print overflow-hidden">
      <div className="px-4 py-3 border-b border-[#e5e0da] flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rt-label">Unit {unit.nomor}</span>
          <h3 id="soal-latihan" className="font-semibold text-lg text-neutral-900 leading-tight">Soal latihan</h3>
          <p className="text-xs text-neutral-600">Langsung masuk Lampiran 1 RPP dan HTML materi.</p>
        </div>
        <span className="rt-pill">{daftar.length} soal</span>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Jenis soal">
          {JENIS_SOAL.map((j) => (
            <button
              key={j.id}
              type="button"
              aria-pressed={jenis === j.id}
              onClick={() => { setJenis(j.id); setKunci([]); setError(''); }}
              className={`rt-btn rt-btn-sm ${jenis === j.id ? 'rt-btn-primary' : ''}`}
            >
              {j.label}
            </button>
          ))}
        </div>

        <textarea
          className="rt-input"
          rows={2}
          value={tanya}
          onChange={(e) => setTanya(e.target.value)}
          aria-label="Pertanyaan"
          placeholder={jenis === 'jodoh' ? 'Instruksi, mis. Jodohkan alat dengan fungsinya' : jenis === 'bs' ? 'Tulis pernyataan' : 'Tulis pertanyaan'}
        />

        {(jenis === 'pg' || jenis === 'pgk') && (
          <div className="space-y-1.5">
            <p className="text-[11px] text-neutral-600">Centang jawaban yang benar.</p>
            {opsi.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type={jenis === 'pg' ? 'radio' : 'checkbox'}
                  name="kunci"
                  className="w-5 h-5 shrink-0"
                  checked={kunci.includes(i)}
                  onChange={() => tandai(i)}
                  aria-label={`Opsi ${HURUF[i]} benar`}
                />
                <input
                  className="rt-input"
                  value={o}
                  placeholder={`Opsi ${HURUF[i]}`}
                  onChange={(e) => setOpsi(opsi.map((x, j) => (j === i ? e.target.value : x)))}
                />
              </div>
            ))}
            {opsi.length < HURUF.length && (
              <button type="button" className="rt-btn rt-btn-sm" onClick={() => setOpsi([...opsi, ''])}>+ Opsi</button>
            )}
          </div>
        )}

        {jenis === 'bs' && (
          <div className="flex gap-2" role="group" aria-label="Kunci">
            {[true, false].map((v) => (
              <button key={String(v)} type="button" aria-pressed={benar === v} onClick={() => setBenar(v)} className={`rt-btn ${benar === v ? 'rt-btn-primary' : ''}`}>
                {v ? 'Benar' : 'Salah'}
              </button>
            ))}
          </div>
        )}

        {jenis === 'jodoh' && (
          <div className="space-y-1.5">
            {pasangan.map((p, i) => (
              <div key={i} className="grid grid-cols-2 gap-2">
                {[0, 1].map((k) => (
                  <input
                    key={k}
                    className="rt-input"
                    value={p[k]}
                    placeholder={k ? `Pasangan ${i + 1} (teks atau tautan gambar https://)` : `Butir ${i + 1} (teks atau tautan gambar https://)`}
                    onChange={(e) =>
                      setPasangan(pasangan.map((x, j) => (j === i ? ((k ? [x[0], e.target.value] : [e.target.value, x[1]]) as [string, string]) : x)))
                    }
                  />
                ))}
              </div>
            ))}
            <button type="button" className="rt-btn rt-btn-sm" onClick={() => setPasangan([...pasangan, ['', '']])}>+ Pasangan</button>
          </div>
        )}

        {(jenis === 'isian' || jenis === 'uraian') && (
          <input
            className="rt-input"
            value={jawab}
            onChange={(e) => setJawab(e.target.value)}
            aria-label="Jawaban"
            placeholder={jenis === 'isian' ? 'Jawaban benar (pisahkan alternatif dengan ;)' : 'Pedoman jawaban (opsional)'}
          />
        )}

        {gambarPro() ? (
          <UnggahGambarPro label="Unggah gambar soal" value={gambar} onChange={setGambar} />
        ) : (
          <input className="rt-input" type="url" value={gambar} onChange={(e) => setGambar(e.target.value)} aria-label="Tautan gambar" placeholder="Tautan gambar Google Drive / Google Foto (opsional)" />
        )}
        <input className="rt-input" type="url" value={video} onChange={(e) => setVideo(e.target.value)} aria-label="Tautan video YouTube" placeholder="Tautan video YouTube (opsional, tampil tersemat)" />
        <p className="text-[11px] text-neutral-600">{gambarPro() ? 'Video YouTube otomatis tersemat di slide. Gambar tersimpan di cloud akun Anda.' : 'Akses Drive: siapa saja yang memiliki link. Media tampil di HTML materi.'}</p>
        <div className="flex flex-wrap gap-2">
          <input className="rt-input flex-1 min-w-[12rem]" value={audio} onChange={(e) => setAudio(e.target.value)} aria-label="Teks audio" placeholder="Soal listening: kalimat yang dibacakan suara komputer (opsional)" />
          <select className="rt-input w-auto" value={bahasa} onChange={(e) => setBahasa(e.target.value)} aria-label="Bahasa suara">
            <option value="en-US">English (en-US)</option>
            <option value="id-ID">Indonesia (id-ID)</option>
          </select>
        </div>
        <p className="text-[11px] text-neutral-600">Teks audio tidak ditampilkan ke murid. Murid menekan Dengar atau Dengar sangat lambat (suara peramban).</p>

        {error && <p role="alert" className="text-xs font-medium text-red-700">{error}</p>}
        <button type="button" onClick={tambah} className="rt-btn rt-btn-primary w-full">
          <Plus className="w-4 h-4" />
          {sunting === null ? 'Tambahkan soal' : `Simpan soal ${sunting + 1}`}
        </button>
        {sunting !== null && <button type="button" className="rt-btn w-full" onClick={kosongkan}>Batal edit</button>}

        {daftar.length > 0 && (
          <ol className="space-y-2">
            {daftar.map((baris, i) => {
              const s = parseSoalBaris(baris);
              return (
                <li key={`${i}-${baris}`} className="border border-[#e5e0da] rounded-lg p-2.5 flex items-start gap-2 bg-white">
                  <span className="text-xs font-mono pt-0.5">{i + 1}.</span>
                  <span className="flex-1 min-w-0 text-sm break-words">
                    {s.q}
                    <span className="block text-[11px] text-neutral-500">{JENIS_SOAL.find((j) => j.id === s.tipe)?.label}</span>
                  </span>
                  <button type="button" onClick={() => muat(i)} className="rt-btn rt-btn-sm" aria-label={`Edit soal ${i + 1}`}>
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => { kosongkan(); simpan(daftar.filter((_, j) => j !== i)); }} className="rt-btn rt-btn-sm rt-btn-danger" aria-label={`Hapus soal ${i + 1}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
};
