/**
 * Lingkungan Belajar: satu sel Excel / keluaran AI <-> data RPP.
 *
 * Format sel (semua bagian opsional, urutan bebas, penerapan di bagian akhir):
 *   Ruang Fisik: 1. ... 2. ...
 *   Ruang Virtual: 1. ... 2. ...
 *   Budaya Belajar: 1. ... 2. ... 3. ...
 *   Penerapan Ruang Fisik: ...
 *   Penerapan Ruang Virtual: ...
 *   Penerapan Budaya Belajar: ...
 *
 * Penulisan "Penerapan nyata budaya belajar berupa: Ruang Fisik: ... Ruang Virtual: ..." juga dikenali.
 * Bagian yang tidak ditulis dikembalikan kosong sehingga generator memakai isi bawaan.
 */

export interface LingkunganBelajarParsed {
  fisik: string[];
  virtual: string[];
  budaya: string[];
  penerapan: { fisik: string; virtual: string; budaya: string };
}

export interface LingkunganBelajarData {
  ruangFisik: string[];
  ruangVirtual: string[];
  budayaBelajar: string[];
  penerapanNyataBudaya: { ruangFisik: string; ruangVirtual: string; budayaBelajar: string };
}

/** Pecah satu bagian menjadi butir: per baris, per titik koma, atau "1. ... 2. ..." dalam satu baris. */
function butir(teks: string): string[] {
  return teks
    .split(/\r?\n|;/)
    .flatMap((baris) => {
      const b = baris.trim();
      if (/^\d{1,2}\s*[.)]\s/.test(b) && /\s2\s*[.)]\s/.test(b)) {
        return b.split(/\s+(?=\d{1,2}\s*[.)]\s)/);
      }
      return [b];
    })
    .map((b) => b.replace(/^\s*(?:\d{1,2}\s*[.)]|[-•*])\s*/, '').replace(/[\s.]+$/, '').trim())
    .filter(Boolean);
}

const KOSONG: LingkunganBelajarParsed = {
  fisik: [],
  virtual: [],
  budaya: [],
  penerapan: { fisik: '', virtual: '', budaya: '' },
};

export function pisahLingkungan(text?: string): LingkunganBelajarParsed {
  const t = (text || '').trim();
  const hasil: LingkunganBelajarParsed = {
    ...KOSONG,
    fisik: [],
    virtual: [],
    budaya: [],
    penerapan: { fisik: '', virtual: '', budaya: '' },
  };
  if (!t) return hasil;

  const pola =
    /(penerapan(?:\s+nyata)?(?:\s+budaya(?:\s+belajar)?)?(?:\s+berupa)?)?\s*[:：]?\s*[-–—]?\s*(?:ruang\s+)?(fisik|virtual|budaya(?:\s+belajar)?)\s*[:：]/gi;
  const tanda = [...t.matchAll(pola)];

  // Tanpa label: seluruh isi dianggap ruang fisik (perilaku lama).
  if (tanda.length === 0) return { ...hasil, fisik: butir(t) };

  let modePenerapan = false;
  tanda.forEach((m, i) => {
    if (m[1]) modePenerapan = true; // setelah kata "Penerapan", sisanya ikut penerapan
    const mulai = (m.index ?? 0) + m[0].length;
    const akhir = i + 1 < tanda.length ? tanda[i + 1].index : undefined;
    const isi = butir(t.slice(mulai, akhir));
    const kunci = m[2].toLowerCase().startsWith('budaya') ? 'budaya' : (m[2].toLowerCase() as 'fisik' | 'virtual');
    if (modePenerapan) {
      hasil.penerapan[kunci] = [hasil.penerapan[kunci], ...isi].filter(Boolean).join('\n');
    } else {
      hasil[kunci].push(...isi);
    }
  });
  return hasil;
}

/** Tulis kembali data RPP menjadi satu sel Excel yang bisa dibaca ulang oleh pisahLingkungan. */
export function formatLingkunganUntukExcel(lb: LingkunganBelajarData): string {
  const daftar = (label: string, items: string[]) => {
    const isi = (items || []).map((s) => s.trim()).filter(Boolean);
    if (isi.length === 0) return '';
    return `${label}:\n${isi.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
  };
  const satu = (label: string, teks: string) => {
    const isi = (teks || '').trim();
    return isi ? `${label}: ${isi.replace(/\s*\n\s*/g, ' ')}` : '';
  };
  const p = lb.penerapanNyataBudaya;
  return [
    daftar('Ruang Fisik', lb.ruangFisik),
    daftar('Ruang Virtual', lb.ruangVirtual),
    daftar('Budaya Belajar', lb.budayaBelajar),
    satu('Penerapan Ruang Fisik', p?.ruangFisik),
    satu('Penerapan Ruang Virtual', p?.ruangVirtual),
    satu('Penerapan Budaya Belajar', p?.budayaBelajar),
  ]
    .filter(Boolean)
    .join('\n');
}
