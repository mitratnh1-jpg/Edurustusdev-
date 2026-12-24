import { useEffect, useMemo, useState } from 'react';
import { bacaTautanEkspedisi, hashLengkap, hasilEkspedisi, JUDUL_EKSPEDISI, mainEkspedisi, pemainEkspedisi } from '../greenway3d';
import { namaMisi } from '../misiNusantara';
import { AngkaHasil, HalamanMurid, IsianIdentitas, rapikanIsian, TautanRusak } from './HalamanMurid';
import { KirimNilai, TujuanNilai } from './KirimNilai';

export function EkspedisiMuridView({ hash: alamat }: { hash: string }) {
  const [hash] = useState(() => hashLengkap(alamat));
  const data = useMemo(() => bacaTautanEkspedisi(hash), [hash]);
  useEffect(() => {
    if (hash !== alamat) window.history.replaceState(window.history.state, '', hash);
  }, [hash, alamat]);
  const [awal] = useState(pemainEkspedisi);
  const [angka] = useState(hasilEkspedisi);
  const [nama, setNama] = useState(awal.nama);
  const [kelas, setKelas] = useState(awal.kelas);
  const [gagal, setGagal] = useState(false);

  if (!data) return <TautanRusak />;

  const { kirim, kuis, misi } = data;
  const judul = kuis ? `${JUDUL_EKSPEDISI}: ${kuis.judul}` : JUDUL_EKSPEDISI;

  const identitas = { nama: rapikanIsian(nama, 60), kelas: rapikanIsian(kelas, 30) };
  const namaOk = identitas.nama.length >= 2;
  const main = () => { mainEkspedisi(hash, identitas.nama, identitas.kelas).then(ya => setGagal(!ya)); };

  return (
    <HalamanMurid>
      <section className="gs-card p-5 space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">Petualangan 3D</p>
        <h1 className="text-2xl font-extrabold leading-tight break-words">{judul}</h1>
        <p className="text-sm text-zinc-700">{misi ? `Misi dari guru: ${namaMisi(misi)}` : 'Balapan kart, candi, sungai, kapal, dan pulau'}, dengan {kuis ? `${kuis.missions.length} soal dari guru` : 'soal tentang Nusantara'} di sepanjang jalan.</p>
      </section>

      <section className="gs-card p-5 space-y-4" aria-labelledby="gs-ekspedisi">
        <h2 id="gs-ekspedisi" className="text-base font-bold">{angka ? 'Hasil kamu' : 'Isi identitas'}</h2>
        {angka && <AngkaHasil hasil={{ ...identitas, ...angka }} />}
        <IsianIdentitas nama={nama} kelas={kelas} onNama={setNama} onKelas={setKelas} />
        {!namaOk && <p className="text-xs text-zinc-600">Isi nama minimal 2 huruf agar nilai bisa dikenali guru.</p>}
        {angka && namaOk && <KirimNilai key={`${identitas.nama}|${identitas.kelas}`} kirim={kirim} judul={judul} jenis="Petualangan 3D" hasil={{ ...identitas, ...angka }} />}
        {!angka && <TujuanNilai kirim={kirim} />}
        <button type="button" disabled={!namaOk} onClick={main} className={`${angka ? 'gs-btn-secondary' : 'gs-btn-primary'} w-full py-2.5 text-sm disabled:opacity-50`}>
          {angka ? 'Lanjut bermain' : 'Mulai bermain'}
        </button>
        {gagal && <p role="alert" className="text-xs font-semibold text-red-700">Peramban ini menolak menyimpan data. Matikan mode penyamaran lalu coba lagi.</p>}
        <ul className="list-disc pl-4 text-xs text-zinc-600 space-y-1">
          <li>Tekan tombol merah Keluar di game kapan saja untuk melihat dan mengirim nilai.</li>
          <li>Kemajuan tersimpan di perangkat ini. Bila perangkat dipakai bergantian, pilih Perjalanan Baru di menu game sebelum mulai.</li>
          <li>Nilai dihitung di perangkat ini, jadi dipakai untuk latihan.</li>
        </ul>
      </section>
    </HalamanMurid>
  );
}
