import type { KelasDaftar } from './daftarMurid';

export type ModulNilai = typeof import('../akun/nilaiHadir');
export type ModulAkun = typeof import('../akun/lib');

let siap: Promise<{ nh: ModulNilai; lib: ModulAkun }> | null = null;

export function muatHadir(): Promise<{ nh: ModulNilai; lib: ModulAkun }> {
  if (!siap) {
    siap = (async () => {
      if (!window.SADIRA_PRO_CONFIG) {
        await new Promise<void>((ok, gagal) => {
          const s = document.createElement('script');
          s.src = '/tools/sadira/pro/config.js';
          s.onload = () => ok();
          s.onerror = () => gagal(new Error('Konfigurasi akun belum bisa dimuat.'));
          document.head.appendChild(s);
        });
      }
      const [nh, lib] = await Promise.all([import('../akun/nilaiHadir'), import('../akun/lib')]);
      return { nh, lib };
    })();
    siap.catch(() => {
      siap = null;
    });
  }
  return siap;
}

export async function masukHadir(): Promise<{ nh: ModulNilai; lib: ModulAkun; uid: string }> {
  const m = await muatHadir();
  if (!m.lib.configured) throw new Error('Masuk ke akun Rutusdev Edu untuk menyambungkan nilai ke Hadir.');
  const { data } = await m.lib.db().auth.getSession();
  if (!data.session) throw new Error('Sesi akun berakhir. Buka Akun lalu masuk lagi.');
  return { ...m, uid: data.session.user.id };
}

export async function daftarDariHadir(ids: string[]): Promise<KelasDaftar[]> {
  if (!ids.length) return [];
  const { nh, lib } = await masukHadir();
  const daftar = await nh.daftarMurid(lib.db(), ids);
  if (!daftar.length) throw new Error('Kelas yang dicentang belum punya daftar murid. Isi daftar murid di Hadir dulu.');
  return daftar;
}
