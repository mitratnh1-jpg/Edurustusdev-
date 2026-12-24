export function nomorWa(teks?: string | null): string {
  const mentah = (teks || '').trim();
  if (!mentah || /[a-z]/i.test(mentah)) return '';
  let angka = mentah.replace(/\D/g, '');
  if (angka.startsWith('00')) angka = angka.slice(2);
  else if (angka.startsWith('0')) angka = `62${angka.slice(1)}`;
  else if (!mentah.startsWith('+') && angka.startsWith('8')) angka = `62${angka}`;
  if (angka.startsWith('620')) angka = `62${angka.slice(3)}`;
  if (angka.startsWith('62')) return /^628\d{7,12}$/.test(angka) ? angka : '';
  return mentah.startsWith('+') || mentah.startsWith('00') ? (/^[1-9]\d{7,14}$/.test(angka) ? angka : '') : '';
}
