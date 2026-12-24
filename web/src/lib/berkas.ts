export class GalatBerkas extends Error {}

export function pesanBerkas(e: unknown, cadangan: string): string {
  if (e instanceof GalatBerkas) return e.message;
  if (typeof console !== 'undefined') console.warn('berkas', e);
  return cadangan;
}
