export type KelasDaftar = { k: string; n: [string, number][] };

const kunci = (id: string) => `edu.roster.${id}`;

export function kelasTersimpan(id: string): string[] {
  try {
    const d = JSON.parse(localStorage.getItem(kunci(id)) || '[]') as unknown;
    return Array.isArray(d) ? d.filter((x): x is string => typeof x === 'string').slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function simpanKelas(id: string, kelas: string[]): void {
  try {
    if (kelas.length) localStorage.setItem(kunci(id), JSON.stringify(kelas));
    else localStorage.removeItem(kunci(id));
  } catch {
    return;
  }
}
