export const BARIS_PER_HALAMAN = 1000;

interface Halaman<T> {
  data: T[] | null;
  error: { message: string } | null;
}

export async function ambilSemua<T>(
  halaman: (dari: number, sampai: number) => PromiseLike<Halaman<T>>,
  pesan: string
): Promise<T[]> {
  const baris: T[] = [];
  for (let dari = 0; ; dari += BARIS_PER_HALAMAN) {
    const { data, error } = await halaman(dari, dari + BARIS_PER_HALAMAN - 1);
    if (error) {
      console.error('[hadir]', pesan, error);
      throw new Error(error.message || pesan);
    }
    baris.push(...(data || []));
    if (!data || data.length < BARIS_PER_HALAMAN) return baris;
  }
}
