type Ambil = <T>(path: string) => Promise<T>;

export async function semuaHasil<T extends { id: string }>(ambil: Ambil, id: string, saring: Record<string, string> = {}, kabar?: (n: number) => void): Promise<T[]> {
  const semua = new Map<string, T>();
  let dari = '';
  for (;;) {
    const q = new URLSearchParams({ ...saring, ...(dari ? { dari } : {}) }).toString();
    const d = await ambil<{ results?: T[]; lanjut?: string | null }>(`collectors/${id}/results${q ? '?' + q : ''}`);
    for (const r of d.results || []) if (!semua.has(r.id)) semua.set(r.id, r);
    if (!d.lanjut || d.lanjut === dari) return [...semua.values()];
    dari = d.lanjut;
    kabar?.(semua.size);
  }
}
