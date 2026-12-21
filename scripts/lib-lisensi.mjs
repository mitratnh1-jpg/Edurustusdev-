const TOLAK = [/GNU\s+(Lesser\s+|Affero\s+)?General Public License/i, /\bGPL\b/, /ShareAlike/i, /\bBY-SA\b/i, /NonCommercial/i, /\bBY-NC\b/i, /\bNC\b-?(SA|ND)?/];

export function cekLisensi(teks, atribusi = '') {
  for (const re of TOLAK) if (re.test(teks)) return { ok: false, alasan: `Lisensi ditolak (${re}). Hanya CC0 atau CC-BY beratribusi.` };
  if (/Creative Commons Zero|CC0/i.test(teks)) return { ok: true, lisensi: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' };
  if (/Attribution|CC[- ]BY/i.test(teks)) {
    if (!atribusi.trim()) return { ok: false, alasan: 'CC-BY wajib punya atribusi tercatat di manifes.' };
    return { ok: true, lisensi: 'CC BY', url: 'https://creativecommons.org/licenses/by/4.0/' };
  }
  return { ok: false, alasan: 'Lisensi tidak dikenali. Hanya CC0 atau CC-BY beratribusi yang diterima.' };
}
