import { gambarPro, unggahGambarPro } from './TautanMurid';

/**
 * Kompres gambar unggahan di browser sebelum disimpan, supaya penyimpanan lokal (localStorage)
 * tidak cepat penuh. Hasil: JPEG dengan sisi terpanjang maksimal `maxSide` piksel.
 */
export const BATAS_FILE_MB = 8;

export async function fileToCompressedDataUrl(file: File, maxSide = 1000, quality = 0.78): Promise<string> {
  if (gambarPro()) return unggahGambarPro(file);
  if (!file.type.startsWith('image/')) throw new Error('Berkas bukan gambar. Pilih file JPG, PNG, atau WebP.');
  if (file.size > BATAS_FILE_MB * 1024 * 1024) throw new Error(`Ukuran gambar melebihi ${BATAS_FILE_MB} MB.`);

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
      el.src = url;
    });
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser tidak mendukung pengolahan gambar.');
    ctx.fillStyle = '#ffffff'; // PNG transparan → latar putih
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
