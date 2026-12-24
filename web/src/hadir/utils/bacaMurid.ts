export interface BarisMurid {
  nisn: string;
  nama: string;
  gender: 'L' | 'P';
  genderAda: boolean;
  kontakOrtu: string;
  catatan: string;
  baris: number;
}

export interface HasilBacaMurid {
  murid: BarisMurid[];
  dilewati: number[];
  nisnDiabaikan: number[];
}

type Kolom = 'nisn' | 'nis' | 'nama' | 'gender' | 'kontakWali' | 'kontak' | 'catatan';

const BUKAN_NAMA_MURID = /\b(ayah|ibu|wali|ortu|orang tua|kelas|rombel|sekolah|panggilan|mapel|guru)\b/;
const kata = (v: string) => v.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function jenisKolom(sel: string): Kolom | null {
  const h = kata(sel);
  if (!h || h.length > 40) return null;
  if (/\bnisn\b|\binduk (siswa|murid) nasional\b/.test(h)) return 'nisn';
  if (/^(l p|lp|p l|jk|j k|gender|kelamin|jenis kelamin|jns kelamin|sex)$|\bjenis kelamin\b/.test(h)) return 'gender';
  if (/\b(hp|wa|whatsapp|whatsap|kontak|telepon|telpon|telp|tlp|handphone|ponsel)\b/.test(h)) {
    return /\b(ayah|ibu|wali|ortu|orang tua)\b/.test(h) ? 'kontakWali' : 'kontak';
  }
  if (/^(nis|nipd|no induk|nomor induk|nis lokal|(no|nomor) induk (siswa|murid))$/.test(h)) return 'nis';
  if (!BUKAN_NAMA_MURID.test(h) && /^(nama|name)\b|^(murid|siswa|peserta didik)$/.test(h)) return 'nama';
  if (/^(catatan|ket|keterangan)\b/.test(h)) return 'catatan';
  return null;
}

function bacaGender(sel: string): 'L' | 'P' | null {
  const v = sel.toUpperCase().replace(/[^A-Z]/g, '');
  if (/^(L|LK|LAKI|LAKILAKI|PRIA|M|MALE)$/.test(v)) return 'L';
  if (/^(P|PR|PEREMPUAN|WANITA|F|FEMALE)$/.test(v)) return 'P';
  return null;
}

const angkaSaja = (sel: string) => /^[+(]?[\d\s().-]+$/.test(sel);

function bacaNisn(sel: string, nisn: boolean): string {
  if (!angkaSaja(sel)) return '';
  const d = sel.replace(/\D/g, '');
  if (d.length < 8 || d.length > 12) return '';
  return nisn && d.length < 10 ? d.padStart(10, '0') : d;
}

function bacaKontak(sel: string): string {
  const v = sel.trim();
  return /^8\d{8,11}$/.test(v) ? `0${v}` : v;
}

const tampakTelepon = (sel: string) => angkaSaja(sel) && /^(?:(?:62|0)8\d{7,11}|8\d{10,11})$/.test(sel.replace(/\D/g, ''));
const bersih = (v: unknown) => {
  const s = v === undefined || v === null ? '' : String(v).replace(/\s+/g, ' ').trim();
  return /^[-–—]+$/.test(s) ? '' : s;
};

function pemisah(teks: string): string | null {
  if (teks.includes('\t')) return '\t';
  const baris = teks.split(/\r?\n/).filter((l) => l.trim()).slice(0, 20).map((l) => l.replace(/"[^"]*"/g, ''));
  const hitung = (c: string) => baris.reduce((n, l) => n + l.split(c).length - 1, 0);
  const titikKoma = hitung(';');
  const koma = hitung(',');
  if (!titikKoma && !koma) return null;
  return titikKoma >= koma ? ';' : ',';
}

export function bacaTabel(teks: string): string[][] {
  const isi = teks.replace(/^\uFEFF/, '');
  const p = pemisah(isi);
  if (!p) return isi.split(/\r?\n/).map((l) => l.trim().split(/\s{2,}/));
  const hasil: string[][] = [];
  let baris: string[] = [];
  let sel = '';
  let kutip = false;
  for (let i = 0; i < isi.length; i++) {
    const c = isi[i];
    if (kutip) {
      if (c !== '"') sel += c;
      else if (isi[i + 1] === '"') { sel += '"'; i++; }
      else kutip = false;
    } else if (c === '"' && sel === '' && isi.indexOf('"', i + 1) > 0) kutip = true;
    else if (c === p) { baris.push(sel); sel = ''; }
    else if (c === '\n') { baris.push(sel); hasil.push(baris); baris = []; sel = ''; }
    else if (c !== '\r') sel += c;
  }
  if (sel || baris.length) { baris.push(sel); hasil.push(baris); }
  return hasil;
}

export function tabelKeTeks(tabel: unknown[][]): string {
  return tabel.map((b) => b.map((v) => String(v ?? '').replace(/["\t\r\n]+/g, ' ')).join('\t')).join('\n');
}

export function teksSel(mentah: unknown, tampil: unknown): string {
  if (typeof mentah === 'number' && /e\+?\d+$/i.test(String(tampil ?? ''))) return String(mentah);
  return String(tampil ?? mentah ?? '');
}

export function bacaMurid(teks: string): HasilBacaMurid {
  const hasil: HasilBacaMurid = { murid: [], dilewati: [], nisnDiabaikan: [] };
  if (!teks.trim()) return hasil;
  const tabel = bacaTabel(teks).map((b, i) => ({ sel: b.map(bersih), no: i + 1 })).filter((b) => b.sel.some(Boolean));

  const letak: Partial<Record<Kolom, number>> = {};
  let mulai = 0;
  let judul = '';
  for (let i = 0; i < Math.min(tabel.length, 12); i++) {
    const kolom = tabel[i].sel.map(jenisKolom);
    const jenis = new Set(kolom.filter(Boolean));
    if (!kolom.includes('nama') || (jenis.size < 2 && tabel[i].sel.filter(Boolean).length > 2)) continue;
    if (tabel[i].sel.length === 1 && i > 0) continue;
    kolom.forEach((k, idx) => { if (k && letak[k] === undefined) letak[k] = idx; });
    mulai = i + 1;
    judul = kata(tabel[i].sel[letak.nama!]);
    break;
  }

  for (const { sel, no } of tabel.slice(mulai)) {
    if (mulai && kata(sel[letak.nama!] || '') === judul) continue;
    let nama = '';
    let nisnMentah = '';
    let kolomNisn = false;
    let jk = '';
    let kontak = '';
    let catatan = '';
    if (mulai) {
      const ambil = (k: Kolom) => (letak[k] === undefined ? '' : sel[letak[k]!] || '');
      nama = ambil('nama');
      kolomNisn = Boolean(ambil('nisn'));
      nisnMentah = ambil('nisn') || (letak.nisn === undefined ? ambil('nis') : '');
      jk = ambil('gender');
      kontak = ambil('kontakWali') || ambil('kontak');
      catatan = ambil('catatan');
    } else {
      sel.forEach((v, idx) => {
        if (!v || (idx === 0 && sel.length > 1 && /^\d{1,3}\.?$/.test(v))) return;
        if (!kontak && tampakTelepon(v)) kontak = v;
        else if (!nisnMentah && bacaNisn(v, false)) nisnMentah = v;
        else if (!jk && bacaGender(v)) jk = v;
        else if (!nama && /\p{L}{2}/u.test(v)) nama = v;
      });
      nama = nama.replace(/^\d{1,3}[.)]\s+/, '');
    }
    if (!/\p{L}/u.test(nama)) { hasil.dilewati.push(no); continue; }
    const nisn = bacaNisn(nisnMentah, kolomNisn);
    if (kolomNisn && !nisn) hasil.nisnDiabaikan.push(no);
    const gender = bacaGender(jk);
    hasil.murid.push({ nama, nisn, gender: gender ?? 'L', genderAda: Boolean(gender), kontakOrtu: bacaKontak(kontak), catatan, baris: no });
  }
  return hasil;
}
