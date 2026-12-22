export type Sensitivitas = 'pelan' | 'sedang' | 'cepat';

export interface PengaturanKamera {
  sensitivitas: Sensitivitas;
  ikut: boolean;
}

export const SENSITIVITAS: Record<Sensitivitas, { label: string; nilai: number }> = {
  pelan: { label: 'Pelan', nilai: 0.6 },
  sedang: { label: 'Sedang', nilai: 1 },
  cepat: { label: 'Cepat', nilai: 1.6 },
};

const KUNCI = 'rutusdev.game-studio.pulau-kamera.v1';

export function bacaPengaturanKamera(): PengaturanKamera {
  const sentuh = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  try {
    const isi = JSON.parse(localStorage.getItem(KUNCI) || '{}');
    return {
      sensitivitas: isi?.sensitivitas === 'pelan' || isi?.sensitivitas === 'cepat' ? isi.sensitivitas : 'sedang',
      ikut: typeof isi?.ikut === 'boolean' ? isi.ikut : sentuh,
    };
  } catch {
    return { sensitivitas: 'sedang', ikut: sentuh };
  }
}

export function simpanPengaturanKamera(p: PengaturanKamera): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(p));
  } catch {
    return;
  }
}
