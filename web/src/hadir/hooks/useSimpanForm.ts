import { useCallback, useEffect, useRef, useState } from 'react';

export function useSimpanForm(onSelesai: () => void) {
  const [sibuk, setSibuk] = useState(false);
  const jalan = useRef(false);
  const terpasang = useRef(true);
  const selesai = useRef(onSelesai);
  selesai.current = onSelesai;
  useEffect(() => {
    terpasang.current = true;
    return () => {
      terpasang.current = false;
    };
  }, []);

  const simpan = useCallback(async (aksi: () => unknown) => {
    if (jalan.current) return;
    jalan.current = true;
    setSibuk(true);
    let hasil: unknown = false;
    try {
      hasil = await aksi();
    } catch (err) {
      console.warn('[hadir] Penyimpanan formulir gagal:', err);
    }
    jalan.current = false;
    if (!terpasang.current) return;
    setSibuk(false);
    if (hasil !== null && hasil !== false) selesai.current();
  }, []);

  return { sibuk, simpan };
}
