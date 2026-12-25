export interface HasilJalur { dengar: boolean; asing: boolean; interaktif: boolean; minta?: Record<string, number>; nSoal: number; bahasa: { nama: string; kode: string; asing: boolean } | null }
export interface JalurPrompt {
  baca: (o: { teks: string; unit?: string; mapel?: string; kelas?: string; jenjang?: string; topik?: string; tujuan?: string }) => HasilJalur;
  ringkas: (h: HasilJalur, alat: 'slide' | 'kuis' | 'lkpd') => string[];
  arah: (h: HasilJalur, alat: 'slide' | 'kuis' | 'lkpd' | 'json') => string;
}

const ada = (): JalurPrompt | undefined => (window as unknown as { JALUR_PROMPT?: JalurPrompt }).JALUR_PROMPT;
let janji: Promise<JalurPrompt | null> | null = null;

export function muatJalur(): Promise<JalurPrompt | null> {
  const siap = ada();
  if (siap) return Promise.resolve(siap);
  if (!janji) {
    janji = new Promise((selesai) => {
      const s = document.createElement('script');
      s.src = '/tools/jalur-prompt.js';
      s.onload = () => selesai(ada() ?? null);
      s.onerror = () => { janji = null; s.remove(); selesai(null); };
      document.head.appendChild(s);
    });
  }
  return janji;
}
