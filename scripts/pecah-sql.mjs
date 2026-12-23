import fs from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const BATAS = 90_000, POTONG = 60_000;
const byte = s => Buffer.byteLength(s);

function nilai(teks) {
  const out = [];
  let kini = '', kutip = false, dalam = 0;
  for (const c of teks) {
    if (c === "'") kutip = !kutip;
    else if (!kutip && c === '(') dalam++;
    else if (!kutip && c === ')') dalam--;
    if (c === ',' && !kutip && !dalam) { out.push(kini); kini = ''; continue; }
    kini += c;
  }
  out.push(kini);
  return out;
}

function potong(isi) {
  const out = [];
  let kini = '', n = 0;
  for (const [m] of isi.matchAll(/''|\\[nr]|[^]/gu)) {
    const b = byte(m);
    if (n + b > POTONG) { out.push(kini); kini = ''; n = 0; }
    kini += m; n += b;
  }
  out.push(kini);
  return out;
}

export function pecahBaris(baris) {
  if (byte(baris) <= BATAS) return [baris];
  const m = /^INSERT INTO ("(?:[^"]|"")+") \(([^()]*)\) VALUES\(([^]*)\);$/.exec(baris);
  if (!m) return null;
  const kolom = m[2].split(','), isi = nilai(m[3]), tambahan = [];
  if (kolom.length !== isi.length) return null;
  const awal = isi.map((v, i) => {
    if (byte(v) <= POTONG / 4) return v;
    const p = /^((?:replace\()*)'([^]*?)'((?:,'\\[nr]',char\(1[03]\)\))*)$/.exec(v);
    if (!p) return v;
    const bagian = potong(p[2]);
    for (const b of bagian.slice(1)) tambahan.push(`UPDATE ${m[1]} SET ${kolom[i]}=${kolom[i]}||${p[1]}'${b}'${p[3]} WHERE rowid=(SELECT max(rowid) FROM ${m[1]});`);
    return tambahan.length ? `${p[1]}'${bagian[0]}'${p[3]}` : v;
  });
  const utama = `INSERT INTO ${m[1]} (${m[2]}) VALUES(${awal.join(',')});`;
  return [utama, ...tambahan].some(s => byte(s) > 99_000) ? null : [utama, ...tambahan];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [masuk, keluar] = process.argv.slice(2);
  if (!masuk || !keluar) { console.error('Pakai: node scripts/pecah-sql.mjs masuk.sql keluar.sql'); process.exit(2); }
  const tulis = fs.openSync(keluar, 'w');
  let dipecah = 0;
  const gagal = {};
  for await (const baris of createInterface({ input: fs.createReadStream(masuk), crlfDelay: Infinity })) {
    const hasil = pecahBaris(baris);
    if (!hasil) { const t = /^INSERT INTO ("?[^" (]+"?)/.exec(baris)?.[1] || 'lain'; gagal[t] = (gagal[t] || 0) + 1; }
    if (hasil && hasil.length > 1) dipecah++;
    fs.writeSync(tulis, (hasil || [baris]).join('\n') + '\n');
  }
  fs.closeSync(tulis);
  console.log(`Baris panjang yang dipecah: ${dipecah}`);
  if (Object.keys(gagal).length) { console.error('Tidak bisa dipecah (tabel: jumlah):', JSON.stringify(gagal)); process.exit(1); }
}
