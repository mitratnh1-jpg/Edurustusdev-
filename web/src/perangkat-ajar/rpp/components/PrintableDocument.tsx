import { tautanLogo } from '../utils/logo';
import React from 'react';
import {
  SchoolIdentity,
  AlurTujuanPembelajaranItem,
  ModulAjarData,
  LampiranMedia,
} from '../types';
import { CheckCircle2, CheckSquare, Square, Printer, Info, Edit3, Code2, ExternalLink, Table, Layers } from 'lucide-react';
import { ReadableColumnPoints } from './ReadableColumnPoints';
import { FormattedInstruction } from './FormattedInstruction';
import { getLangkahKegiatanAwal } from '../utils/kegiatanAwal';
import { labelMitra } from '../utils/jenjang';
import { parseJenis, parseSoal } from '../../materi/utils/soalLatihan';
import { parseRefleksi, parseRubrik, pecahDaftar } from '../../materi/utils/rubrikRefleksi';
import { parseApersepsi, parseMateriLampiran } from '../../materi/utils/apersepsiMateri';
import { untukCetak } from '../../materi/utils/slideKaya';
import { adaIsiLkpd, parseLkpd } from '../../materi/utils/lkpd';
import { LkpdCetak } from './LkpdCetak';
import { PenilaianProses } from './PenilaianProses';
import { standarProses, tigaPengalaman, type ButirLabel } from '../utils/standarProses';
import { LampiranHtml } from './LampiranHtml';
import { adaIsiHtml, normalisasiSrcGambar } from '../utils/lampiranHtml';
import { kolomRekap, rubrikAdaTabel } from '../utils/rubrikEdit';
import { NAMA_BAWAAN, judulDokumen, type PilihanNama } from '../utils/namaDokumen';
import { gayaWarna, type PaletCetak, type TemplatCetak } from '../utils/templatCetak';

/** Gambar media: unggahan (data URL) lebih dulu, lalu tautan (mis. Google Drive). */
const srcMedia = (m: LampiranMedia): string => m.dataUrl || normalisasiSrcGambar(m.url || '');

/** Jumlah baris kosong pada tabel rekap Lampiran 4 (diisi tangan setelah dicetak). */
const JUMLAH_BARIS_REKAP = 30;

export interface PrintableDocumentProps {
  identity: SchoolIdentity;
  atpList: AlurTujuanPembelajaranItem[];
  modulAjarList: ModulAjarData[];
  documentMode?: 'atp_only' | 'modul_selected' | 'lampiran_selected' | 'modul_all' | 'both_separate' | 'penilaian_proses';
  selectedModulIndex?: number;
  activeFilter?: 'all' | 'atp' | 'modul' | 'all_modul' | 'lkpd';
  activeModulIndex?: number;
  watermarkOpacity?: number;
  templat?: TemplatCetak;
  warna?: PaletCetak | null;
  nama?: PilihanNama;
  onOpenRppEditor?: (initialTab?: 'desain' | 'sintaks' | 'eksplorasi' | 'asesmen' | 'lampiran') => void;
}

export const PrintableDocument: React.FC<PrintableDocumentProps> = ({
  identity,
  atpList,
  modulAjarList,
  documentMode = 'atp_only',
  selectedModulIndex = 0,
  activeFilter,
  activeModulIndex,
  watermarkOpacity = 0.5,
  templat = 'standar',
  warna = null,
  nama = NAMA_BAWAAN,
  onOpenRppEditor,
}) => {
  // Logo kop & watermark mengikuti identitas. Tanpa logo (atau alamat rusak) = dicetak tanpa gambar
  const { judul: judulRpp, singkat: sebutanRpp } = judulDokumen(nama);
  const [brokenLogo, setBrokenLogo] = React.useState<string | null>(null);
  const customLogo = identity.logoSekolah && identity.logoSekolah !== brokenLogo ? tautanLogo(identity.logoSekolah) : '';
  const schoolLogoUrl = customLogo;
  const watermarkUrl = customLogo;

  // Bidang identitas yang tidak diisi (kosong atau "-") tidak ditampilkan di dokumen
  const terisi = (v?: string | null): boolean => !!v && v.trim() !== '' && v.trim() !== '-';
  const gabung = (bagian: (string | false | undefined | null)[], pemisah = ', '): string =>
    bagian
      .filter((b): b is string => typeof b === 'string' && terisi(b))
      .map((b) => b.trim())
      .join(pemisah);
  const satuanPendidikan = gabung([identity.schoolName, identity.kabupaten]);
  const faseKelas = gabung(
    [terisi(identity.fase) && `Fase ${identity.fase}`, terisi(identity.kelas) && `Kelas ${identity.kelas}`],
    ' / '
  );
  const labelIdGuru = identity.jenisIdGuru ?? 'NBM/NIP';
  const labelIdKepsek = identity.jenisIdKepalaSekolah ?? 'NBM/NIP';
  const idRow = (label: string, value: string) =>
    terisi(value) ? (
      <div className="rpp-id-row grid grid-cols-[130px_14px_1fr] items-start p-2">
        <span className="font-bold text-neutral-800">{label}</span>
        <span className="font-bold text-center text-neutral-900">:</span>
        <span className="font-semibold text-neutral-900 pl-1">{value}</span>
      </div>
    ) : null;

  const effectiveMode = documentMode || (activeFilter === 'atp' ? 'atp_only' : activeFilter === 'modul' ? 'modul_selected' : activeFilter === 'all_modul' ? 'modul_all' : 'both_separate');
  const safeIndex = Math.min(
    selectedModulIndex !== undefined ? selectedModulIndex : (activeModulIndex || 0),
    Math.max(0, modulAjarList.length - 1)
  );

  const showAtp = effectiveMode === 'atp_only' || effectiveMode === 'both_separate';
  const showSingleRpp = effectiveMode === 'modul_selected';
  const showLampiranOnly = effectiveMode === 'lampiran_selected';
  const showAllRpp = effectiveMode === 'modul_all' || effectiveMode === 'both_separate';

  const selectedModul = modulAjarList[safeIndex] || modulAjarList[0];

  // Official School Kop Surat (matching official letterhead in landscape ratio)
  // Kop (dan garis ganda di bawahnya) hanya muncul bila ada logo atau minimal satu bidang kop yang terisi.
  const adaIsiKop =
    !!schoolLogoUrl ||
    [
      identity.majelisLine1,
      identity.majelisLine2,
      identity.schoolName,
      identity.statusAkreditasi,
      identity.alamatLengkap,
      identity.email,
      identity.website,
      identity.kodePos,
      identity.telepon,
      identity.fax,
    ].some((v) => terisi(v));
  const renderKopSurat = () => identity.tanpaKop || !adaIsiKop ? null : (
    <div className="dok-kop border-b-[3px] border-black pb-2 text-center mb-5 page-break-inside-avoid">
      <div className="flex items-center justify-between gap-4">
        {schoolLogoUrl && (
          <div className="w-24 h-24 shrink-0 flex items-center justify-center">
            <img
              src={schoolLogoUrl}
              alt={`Logo ${identity.schoolName}`}
              className="w-20 h-20 object-contain"
              referrerPolicy="no-referrer"
              onError={() => identity.logoSekolah && setBrokenLogo(identity.logoSekolah)}
            />
          </div>
        )}

        <div className="flex-1 text-center font-sans">
          {terisi(identity.majelisLine1) && (
            <h4 className="text-xs sm:text-sm font-black tracking-widest text-neutral-900 uppercase leading-tight">
              {identity.majelisLine1}
            </h4>
          )}
          {terisi(identity.majelisLine2) && (
            <h5 className="text-xs sm:text-sm font-black tracking-wider text-neutral-900 uppercase leading-tight mt-0.5">
              {identity.majelisLine2}
            </h5>
          )}
          {terisi(identity.schoolName) && (
            <h1 className="font-black text-xl sm:text-2xl md:text-3xl text-neutral-950 uppercase tracking-tight mt-0.5 leading-none">
              {identity.schoolName}
            </h1>
          )}
          {terisi(identity.statusAkreditasi) && (
            <div className="text-xs sm:text-sm font-black tracking-[0.25em] text-neutral-900 uppercase my-1">
              {identity.statusAkreditasi}
            </div>
          )}
          {terisi(identity.alamatLengkap) && (
            <p className="text-[11px] sm:text-xs text-neutral-800 font-semibold leading-tight">
              {identity.alamatLengkap}
            </p>
          )}
          {(terisi(identity.email) || terisi(identity.website)) && (
            <p className="text-[10px] sm:text-[11px] text-neutral-800 font-medium leading-tight mt-0.5">
              {terisi(identity.email) && (
                <>
                  Email : <span className="underline">{identity.email}</span>
                </>
              )}
              {terisi(identity.email) && terisi(identity.website) && ' '}
              {terisi(identity.website) && (
                <>
                  Website : <span className="underline">{identity.website}</span>
                </>
              )}
            </p>
          )}
          {(terisi(identity.kodePos) || terisi(identity.telepon) || terisi(identity.fax)) && (
            <p className="text-[10px] sm:text-[11px] text-neutral-800 font-medium leading-tight">
              {gabung(
                [
                  terisi(identity.kodePos) && `Kode Pos. ${identity.kodePos}`,
                  terisi(identity.telepon) && `Telp. ${identity.telepon}`,
                  terisi(identity.fax) && `Fax. ${identity.fax}`,
                ],
                ' '
              )}
            </p>
          )}
        </div>

        {/* Spacer to balance left logo and keep center school letterhead typography perfectly centered (right header icon removed) */}
        <div className="w-24 hidden md:block shrink-0" aria-hidden="true" />
      </div>
      {/* Official double rule below kop */}
      <div className="dok-kop-garis mt-2 border-b-[2.5px] border-black"></div>
      <div className="dok-kop-garis mt-[2px] border-b-[1px] border-black"></div>
    </div>
  );

  // Kotak judul dokumen: dipakai sama persis oleh ATP dan RPP agar tata letak header seragam
  const renderHeaderDokumen = (judul: string, subjudul?: string) => (
    <div className="dok-judul text-center py-2 bg-amber-100/70 border-2 border-black rounded-xl shadow-[3px_3px_0px_#000]">
      <span className="text-[10px] font-black tracking-widest uppercase text-amber-900 block">
        DOKUMEN PERANGKAT AJAR KURIKULUM MERDEKA
      </span>
      <h2 className="font-display font-black text-lg sm:text-xl text-neutral-900 uppercase [overflow-wrap:anywhere]">{judul}</h2>
      {subjudul && (
        <h3 className="font-black text-xs sm:text-sm text-neutral-900 uppercase tracking-wider">{subjudul}</h3>
      )}
      {(terisi(identity.mataPelajaran) || faseKelas) && (
        <p className="text-xs font-bold text-neutral-700 mt-0.5">
          {gabung(
            [terisi(identity.mataPelajaran) && `MATA PELAJARAN: ${identity.mataPelajaran.toUpperCase()}`, faseKelas.toUpperCase()],
            ' · '
          )}
        </p>
      )}
      {(terisi(identity.tahunPelajaran) || satuanPendidikan) && (
        <p className="text-[11px] font-semibold text-neutral-600">
          {gabung([terisi(identity.tahunPelajaran) && `Tahun Ajaran ${identity.tahunPelajaran}`, satuanPendidikan], ' · ')}
        </p>
      )}
    </div>
  );

  // Lembar Pengesahan Resmi Dokumen (Sesuai Kurikulum Merdeka)
  const renderTandaTanganPengesahan = (contextTitle: string) => (
    <div className="mt-8 pt-4 border-t-2 border-black page-break-inside-avoid print-signature-block">
      <div className="text-center font-bold text-xs uppercase tracking-wider text-neutral-800 mb-1 [overflow-wrap:anywhere]">
        LEMBAR PENGESAHAN {contextTitle.toUpperCase()}
      </div>
      <p className="text-[11px] text-neutral-700 leading-relaxed text-center max-w-2xl mx-auto mb-5">
        Disahkan dan dinyatakan berlaku sebagai panduan resmi pelaksanaan pembelajaran
        {terisi(identity.schoolName) && (
          <>
            {' '}
            di <strong>{identity.schoolName}</strong>
          </>
        )}
        {terisi(identity.tahunPelajaran) && <> untuk Tahun Ajaran {identity.tahunPelajaran}</>}.
      </p>

      <div className="grid grid-cols-2 gap-8 text-xs text-neutral-900 pt-2 max-w-4xl mx-auto">
        <div className="text-center">
          <p className="font-medium text-neutral-600">Mengetahui,</p>
          <p className="font-extrabold text-neutral-900 mt-0.5">
            Kepala{terisi(identity.schoolName) ? ` ${identity.schoolName}` : ''}
          </p>
          <div className="h-24"></div>
          {terisi(identity.namaKepalaSekolah) && (
            <p className="font-black underline text-sm">{identity.namaKepalaSekolah}</p>
          )}
          {terisi(identity.nipKepalaSekolah) && (
            <p className="text-[11px] font-mono text-neutral-600">
              {labelIdKepsek}. {identity.nipKepalaSekolah}
            </p>
          )}
        </div>

        <div className="text-center">
          <p className="font-medium text-neutral-600">
            {gabung([identity.tempatPenyusunan, identity.tanggalPenyusunan]) || '\u00A0'}
          </p>
          <p className="font-extrabold text-neutral-900 mt-0.5">Guru Pengampu</p>
          <div className="h-24"></div>
          {terisi(identity.namaGuru) && <p className="font-black underline text-sm">{identity.namaGuru}</p>}
          {terisi(identity.nipGuru) && (
            <p className="text-[11px] font-mono text-neutral-600">
              {labelIdGuru}. {identity.nipGuru}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  // Gambar / thumbnail video unggahan manual (Lampiran 1-3)
  const renderMediaGrid = (items: LampiranMedia[] | undefined, target: LampiranMedia['target']) => {
    const milik = (items || []).filter((m) => m.target === target);
    const list = milik.filter((m) => m.jenis !== 'tautan' && srcMedia(m));
    const tautan = milik.filter((m) => m.jenis === 'tautan' && m.tautan);
    if (list.length === 0 && tautan.length === 0) return null;
    return (
      <>
      {tautan.length > 0 && (
        <div className="space-y-1">
          <p className="font-bold text-xs">Tautan Web / Blog</p>
          <ul className="list-disc pl-5 space-y-0.5">
            {tautan.map((m) => (
              <li key={m.id}>
                {m.keterangan && <span className="font-semibold">{m.keterangan}: </span>}
                <a href={m.tautan} target="_blank" rel="noopener noreferrer" className="font-mono text-blue-700 underline break-all">{m.tautan}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 pt-1">
        {list.map((m) => (
          <figure key={m.id} className="border border-black p-1.5 bg-white page-break-inside-avoid m-0">
            <div className="relative bg-neutral-50">
              <img src={srcMedia(m)} alt={m.keterangan || 'Lampiran media'} className="w-full max-h-64 object-contain" referrerPolicy="no-referrer" />
              {m.jenis === 'video' && (
                <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                  <span className="w-12 h-12 rounded-full bg-black/70 text-white flex items-center justify-center text-lg pl-1">
                    ▶
                  </span>
                </span>
              )}
            </div>
            {(m.keterangan || (m.jenis === 'video' && m.tautan)) && (
              <figcaption className="pt-1 text-[10px] leading-snug">
                {m.keterangan && <div className="font-semibold text-neutral-900">{m.keterangan}</div>}
                {m.jenis === 'video' && m.tautan && (
                  <a
                    href={m.tautan}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-blue-700 underline break-all"
                  >
                    {m.tautan}
                  </a>
                )}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
      </>
    );
  };


  // Lampiran 3: rubrik penilaian. Kosong = tidak dicetak sama sekali (hanya pengingat di layar).
  const renderRubrikLampiran = (modul: ModulAjarData, daftar: ReturnType<typeof parseRubrik>) => {
    const lampiran = modul.rppFormat.lampiran;
    const adaTabel = rubrikAdaTabel(modul.rppFormat.rubrikPenilaian);
    const adaNama = daftar.length > 0;
    const adaHtml = adaIsiHtml(lampiran.embedCodeRubrik);
    const adaMedia = (lampiran.media || []).some((m) => m.target === 'rubrik');
    if (!adaNama && !adaHtml && !adaMedia) {
      return (
        <div className="no-print border-2 border-dashed border-amber-500 bg-amber-50 p-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Lampiran 3 (Rubrik Penilaian) belum diisi</strong>, jadi tidak ikut tercetak. Isi lewat kolom Excel &quot;Rubrik Penilaian&quot; atau editor.
          </span>
          {onOpenRppEditor && (
            <button onClick={() => onOpenRppEditor('lampiran')} className="px-2.5 py-1 bg-amber-300 hover:bg-amber-200 text-black text-[11px] font-black rounded border border-black">
              Isi rubrik
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="border border-black p-4 bg-white space-y-3 text-xs print-lampiran-section">
        <div className="dok-lampiran-kepala border-b border-black pb-1 page-break-inside-avoid">
          <span className="text-[10px] font-mono text-neutral-500 font-bold">Lampiran 3</span>
          <h5 className="font-bold text-xs uppercase text-neutral-900">Rubrik Penilaian</h5>
        </div>
        {adaTabel &&
          daftar
            .filter((rb) => rb.baris.length > 0)
            .map((rb, rbIdx) => (
              <div key={rbIdx} className="space-y-1.5">
                <h6 className="font-bold text-neutral-900">
                  {daftar.length > 1 ? `${rbIdx + 1}. ` : ''}
                  {rb.nama}
                </h6>
                <div className="border border-black overflow-hidden rpp-table-wrap">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-100 border-b border-black font-bold">
                        <th className="p-1.5 border-r border-black w-10 text-center">No</th>
                        <th className="p-1.5 border-r border-black text-left w-40">Aspek yang Dinilai</th>
                        {rb.level.map((lv, lIdx) => (
                          <th key={lIdx} className={`p-1.5 text-left ${lIdx < rb.level.length - 1 ? 'border-r border-black' : ''}`}>
                            {lv}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-300">
                      {rb.baris.map((br, brIdx) => (
                        <tr key={brIdx}>
                          <td className="p-1.5 border-r border-neutral-300 text-center font-bold align-top">{brIdx + 1}.</td>
                          <td className="p-1.5 border-r border-neutral-300 font-bold align-top">{br.aspek}</td>
                          {br.skor.map((sk, skIdx) => (
                            <td key={skIdx} className={`p-1.5 align-top ${skIdx < br.skor.length - 1 ? 'border-r border-neutral-300' : ''}`}>
                              {sk}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
        {daftar.filter((rb) => rb.baris.length === 0).map((rb, i) => (
          <p key={i} className="font-semibold text-neutral-900">Jenis rubrik: {rb.nama}</p>
        ))}
        {/* HTML Lampiran 3 (Kode Embed Rubrik / editor manual) */}
        <LampiranHtml html={lampiran.embedCodeRubrik} />
        {renderMediaGrid(lampiran.media, 'rubrik')}
      </div>
    );
  };

  // Lampiran 4: tabel rekap nilai kosong (diisi tangan). Kolom = aspek rubrik Lampiran 3, jadi selalu selaras.
  const renderRekapLampiran = (modul: ModulAjarData) => {
    const { kolom, total } = kolomRekap(modul.rppFormat.rubrikPenilaian);
    const adaAspek = kolom.length > 0;
    return (
      <div className="border border-black p-4 bg-white space-y-3 text-xs print-lampiran-section">
        <div className="dok-lampiran-kepala border-b border-black pb-1 page-break-inside-avoid">
          <span className="text-[10px] font-mono text-neutral-500 font-bold">Lampiran 4</span>
          <h5 className="font-bold text-xs uppercase text-neutral-900">
            Instrumen Rekapitulasi Nilai Murid{adaAspek ? ' (Mengacu pada Rubrik Lampiran 3)' : ''}
          </h5>
        </div>
        <div className="border border-black overflow-hidden rpp-table-wrap">
          <table className="w-full text-[10px] border-collapse text-center">
            <thead>
              <tr className="bg-neutral-100 border-b border-black font-bold">
                <th className="p-1 border-r border-black w-8">No</th>
                <th className="p-1 border-r border-black text-left w-56">Nama Murid</th>
                {adaAspek ? (
                  <>
                    {kolom.map((k, i) => (
                      <th key={i} className="p-1 border-r border-black">
                        {k.aspek} (1-{k.maks})
                      </th>
                    ))}
                    <th className="p-1 border-r border-black w-16">Total Skor</th>
                    <th className="p-1 w-16">Nilai Akhir</th>
                  </>
                ) : (
                  <>
                    <th className="p-1 border-r border-black w-24">Skor</th>
                    <th className="p-1 border-r border-black w-24">Nilai Akhir</th>
                    <th className="p-1 w-40">Keterangan</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-300">
              {Array.from({ length: JUMLAH_BARIS_REKAP }, (_, i) => (
                <tr key={i} className="h-6">
                  <td className="p-1 border-r border-neutral-300 font-bold">{i + 1}</td>
                  <td className="p-1 border-r border-neutral-300"></td>
                  {adaAspek ? (
                    <>
                      {kolom.map((_k, j) => (
                        <td key={j} className="p-1 border-r border-neutral-300"></td>
                      ))}
                      <td className="p-1 border-r border-neutral-300"></td>
                      <td className="p-1"></td>
                    </>
                  ) : (
                    <>
                      <td className="p-1 border-r border-neutral-300"></td>
                      <td className="p-1 border-r border-neutral-300"></td>
                      <td className="p-1"></td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {adaAspek && (
          <div className="text-[11px] font-mono text-neutral-700">Rumus Penilaian: Nilai Akhir = (Total Skor / Skor Maksimal {total}) x 100</div>
        )}
      </div>
    );
  };

  // Render Full Lampiran Section (Used under Lembar Pengesahan and for standalone Lampiran tab)
  const renderLampiranContent = (modul: ModulAjarData, index: number) => {
    const lampiran = modul.rppFormat.lampiran;
    // Rubrik hanya dari kolom Excel "Rubrik Penilaian" atau editor (tanpa isi bawaan).
    const rubrikDaftar = parseRubrik(modul.rppFormat.rubrikPenilaian);
    // Isi LKPD dari kolom Excel "LKPD ..." / editor RPP
    const lkpd = parseLkpd(modul.rppFormat.lkpdIsi);
    const lkpdAda = adaIsiLkpd(lkpd);

    return (
      <div className="space-y-6 print-lampiran-document">
        <div className="text-center pb-2 print-lampiran-heading">
          <span className="text-[10px] font-black uppercase tracking-widest text-neutral-500 block">
            DOKUMEN PENDUKUNG PEMBELAJARAN
          </span>
          <h4 className="font-display font-black text-base uppercase text-neutral-950">
            LAMPIRAN {sebutanRpp.toUpperCase()} PENDEKATAN DEEP LEARNING
          </h4>
          <p className="text-xs text-neutral-600">
            Unit {index + 1}: {modul.judulMateri}{satuanPendidikan ? ` · ${satuanPendidikan}` : ''}
          </p>
        </div>

        {/* Lampiran 1: Materi Pembelajaran (Diletakkan di atas LKPD sesuai instruksi) */}
        <div className="border border-black p-4 bg-white space-y-3 text-xs print-lampiran-section">
          <div className="dok-lampiran-kepala border-b border-black pb-1.5 page-break-inside-avoid">
            <div>
              <span className="text-[10px] font-mono text-neutral-500 font-bold">Lampiran 1</span>
              <h5 className="font-bold text-xs uppercase text-neutral-900">
                Materi Pembelajaran: {lampiran.bahanBacaan.judul}
              </h5>
            </div>
          </div>

          {lampiran.bahanBacaan.tautan && lampiran.bahanBacaan.tautan !== 'https://guru.kemdikbud.go.id/' && (
          <div className="p-3 bg-blue-50/70 border border-blue-300 rounded-lg space-y-1">
            <span className="font-bold text-blue-950 text-xs flex items-center gap-1.5">
              <span>🔗 Tautan Materi Pembelajaran (Klik untuk Membuka):</span>
            </span>
            <a
                href={lampiran.bahanBacaan.tautan}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 hover:text-blue-900 underline font-mono text-xs break-all font-semibold inline-flex items-center gap-1"
              >
                <span>{lampiran.bahanBacaan.tautan}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
          </div>
          )}

          {/* Materi lampiran (kolom Excel "Materi Lampiran"); sama dengan slide Materi di HTML */}
          {untukCetak(parseMateriLampiran(modul.rppFormat.materiLampiran)).length > 0 && (
            <div className="space-y-1">
              <p className="font-bold text-xs">Materi</p>
              <ul className="list-disc pl-5 space-y-0.5 leading-relaxed">
                {untukCetak(parseMateriLampiran(modul.rppFormat.materiLampiran)).map((m, i) => {
                  const k = /^(.{1,40}?):\s+(.+)$/.exec(m);
                  return (
                    <li key={i}>
                      {k ? (
                        <>
                          <strong>{k[1]}:</strong> {k[2]}
                        </>
                      ) : (
                        m
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Jenis kegiatan & soal latihan (dari kolom Excel) */}
          {(parseJenis(modul.rppFormat.jenisKegiatan).length > 0 || parseSoal(modul.rppFormat.soalLatihan).length > 0) && (
            <div className="space-y-2">
              {parseJenis(modul.rppFormat.jenisKegiatan).length > 0 && (
                <div>
                  <p className="font-bold text-xs">Jenis Kegiatan</p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {parseJenis(modul.rppFormat.jenisKegiatan).map((j, i) => (
                      <li key={i}>{j}</li>
                    ))}
                  </ul>
                </div>
              )}
              {parseSoal(modul.rppFormat.soalLatihan).length > 0 && (
                <div>
                  <p className="font-bold text-xs">Soal Latihan</p>
                  <ol className="list-decimal pl-5 space-y-1">
                    {parseSoal(modul.rppFormat.soalLatihan).map((q, i) => (
                      <li key={i}>
                        {q.q}
                        {q.audio && <span className="block italic text-[11px]">Naskah audio (dibacakan guru atau suara komputer): {q.audio}</span>}
                        {q.tipe === 'bs' && <span> (Benar / Salah)</span>}
                        {q.tipe === 'pgk' && <span> (jawaban lebih dari satu)</span>}
                        {(q.tipe === 'isian' || q.tipe === 'uraian') && <span className="block">Jawaban: ........................................</span>}
                        {q.tipe === 'jodoh' && (
                          <div className="grid grid-cols-2 gap-x-6 pl-2">
                            <ol className="list-decimal pl-5">
                              {q.pasangan.map(([a], j) => <li key={j}>{a}</li>)}
                            </ol>
                            <ol className="list-[lower-alpha] pl-5">
                              {q.pasangan.map(([, b]) => b).sort((x, y) => x.localeCompare(y)).map((b, j) => <li key={j}>{b}</li>)}
                            </ol>
                          </div>
                        )}
                        {(q.tipe === 'pg' || q.tipe === 'pgk') && (
                          <ol className="list-[upper-alpha] pl-5">
                            {q.opsi.map((o, j) => (
                              <li key={j}>{o}</li>
                            ))}
                          </ol>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* Kolom Input Kode Script HTML / Embed Materi */}
          {/* HTML Lampiran 1 (Kode Embed Materi / editor manual): tercetak langsung, gambar Google Drive ikut tampil */}
          <LampiranHtml html={lampiran.bahanBacaan.embedCode} />
          {renderMediaGrid(lampiran.media, 'materi')}
        </div>

        {/* Lampiran 2: LKPD. Isi dari kolom Excel "LKPD ..."; tanpa isi, hanya judul, tautan, dan foto. */}
        <div className="border border-black p-4 bg-white space-y-3 text-xs print-lampiran-section">
          <div className="dok-lampiran-kepala border-b border-black pb-1.5">
            <div>
              <span className="text-[10px] font-mono text-neutral-500 font-bold">Lampiran 2</span>
              <h5 className="font-bold text-xs uppercase text-neutral-900">
                LKPD (Lembar Kerja Murid): {lampiran.lkpd.judul}
              </h5>
            </div>
          </div>

          {lkpdAda && <LkpdCetak lkpd={lkpd} />}

          {lampiran.lkpd.tautan && !lampiran.lkpd.tautan.includes('1sample-lkpd') && (
          <div className="p-3 bg-emerald-50/70 border border-emerald-300 rounded-lg space-y-1">
            <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
              <span>🔗 Tautan LKPD Digital (Klik untuk Membuka):</span>
            </span>
            <a
                href={lampiran.lkpd.tautan}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 hover:text-emerald-900 underline font-mono text-xs break-all font-semibold inline-flex items-center gap-1"
              >
                <span>{lampiran.lkpd.tautan}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
          </div>
          )}

          {/* Dibawahnya Kolom Kode Embed LKPD */}
          {/* HTML Lampiran 2 (Kode Embed LKPD / editor manual) */}
          <LampiranHtml html={lampiran.lkpd.embedCode} />
          {renderMediaGrid(lampiran.media, 'lkpd')}
        </div>

        {/* Lampiran 3: rubrik penilaian (tanpa isi bawaan: dari Excel/AI atau editor manual) */}
        {renderRubrikLampiran(modul, rubrikDaftar)}

        {/* Lampiran 4: rekap nilai murid; kolomnya mengikuti aspek rubrik */}
        {renderRekapLampiran(modul)}
      </div>
    );
  };

  // Render RPP Pendekatan Deep Learning strictly adhering to official format in Landscape F4
  const barisStandar = (judul: string, butir: ButirLabel[]) => (
    <tr className="border-t border-black">
      <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">{judul}</td>
      <td className="p-2.5 text-neutral-800 space-y-1">
        {butir.map((b) => (
          <div key={b.label} className="rpp-kv">
            <span className="font-bold text-neutral-800">{b.label}</span>
            <span className="font-bold text-center text-neutral-900">:</span>
            <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={b.isi} badgeStyle="number" badgeColor="neutral" /></div>
          </div>
        ))}
      </td>
    </tr>
  );

  const renderRppDeepLearning = (modul: ModulAjarData, index: number, isMultiPrint = false) => {
    const rpp = modul.rppFormat;
    const pMendalam = rpp.perencanaanMendalam;
    const ident = pMendalam.identifikasi;
    const desain = pMendalam.desainPembelajaran;
    const langkah = rpp.pengalamanBelajar;
    const langkahAwal = getLangkahKegiatanAwal(langkah, modul.judulMateri);
    const asesmen = rpp.asesmen;
    const lampiran = rpp.lampiran;
    const sp = standarProses(modul, identity);
    const alami = tigaPengalaman(langkah.kegiatanInti);
    // Bila guru memilih bentuk refleksi tanpa 3-2-1, blok 3-2-1 bawaan tidak dicetak
    const daftarRefleksi = parseRefleksi(rpp.bentukRefleksi);
    const pakai321 = daftarRefleksi.length === 0 || daftarRefleksi.some((rf) => /3\s*[-–]\s*2\s*[-–]\s*1/.test(rf.nama));

    return (
      <div key={modul.id} className={`relative space-y-6 print-rpp-document ${isMultiPrint && index > 0 ? 'page-break-before pt-6' : ''}`}>
        {renderKopSurat()}

        {/* Quick Table Editor Action (Screen only) */}
        {onOpenRppEditor && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-amber-100/80 border-2 border-black rounded-xl no-print shadow-[2px_2px_0px_#000]">
            <div className="flex items-center gap-2 text-xs font-black text-neutral-900">
              <Table className="w-4 h-4 text-black" />
              <span>Editor Tabel & Sintaks Deep Learning (Unit {index + 1})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenRppEditor('sintaks')}
                className="neo-btn px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-black text-xs font-black rounded-lg border border-black flex items-center gap-1 shadow-[1px_1px_0px_#000]"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Opsi Sintaks PjBL/PBL</span>
              </button>
              <button
                onClick={() => onOpenRppEditor('lampiran')}
                className="neo-btn px-2.5 py-1 bg-emerald-400 hover:bg-emerald-300 text-black text-xs font-black rounded-lg border border-black flex items-center gap-1 shadow-[1px_1px_0px_#000]"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Input Embed & Lampiran</span>
              </button>
              <button
                onClick={() => onOpenRppEditor('desain')}
                className="neo-btn px-2.5 py-1 bg-white hover:bg-neutral-100 text-black text-xs font-bold rounded-lg border border-black flex items-center gap-1 shadow-[1px_1px_0px_#000]"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Kolom RPP</span>
              </button>
            </div>
          </div>
        )}

        {/* Header RPP: tata letak sama dengan ATP. Judul unit tidak diulang karena sudah ada di Lingkup Materi */}
        {renderHeaderDokumen(judulRpp.toUpperCase(), 'PENDEKATAN DEEP LEARNING (MINDFUL, MEANINGFUL, JOYFUL LEARNING)')}

        {/* A. IDENTITAS - 2-Kolom Landscape dengan Titik Dua yang Selaras Sempurna */}
        <div className="space-y-1.5">
          <h4 className="dok-bagian font-black text-xs uppercase text-neutral-900 flex items-center gap-1.5">
            <span>A. Identitas</span>
          </h4>
          <div className="border border-black overflow-hidden rpp-box bg-white">
            <div className="rpp-id-grid grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-black text-xs">
              {/* Kolom Kiri */}
              <div className="divide-y divide-neutral-200">
                {idRow('Satuan Pendidikan', satuanPendidikan)}
                {idRow('Program Keahlian', identity.programKeahlian)}
                {idRow('Konsentrasi Keahlian', identity.konsentrasiKeahlian)}
                {idRow('Mata Pelajaran', identity.mataPelajaran)}
                {idRow('Guru Pengampu', identity.namaGuru)}
              </div>

              {/* Kolom Kanan */}
              <div className="divide-y divide-neutral-200">
                {idRow('Fase / Kelas', faseKelas)}
                {idRow('Semester', identity.semester)}
                {idRow('Tahun Ajaran', identity.tahunPelajaran)}
                <div className="rpp-id-row grid grid-cols-[130px_14px_1fr] items-start p-2">
                  <span className="font-bold text-neutral-800">Alokasi Waktu (JP)</span>
                  <span className="font-bold text-center text-neutral-900">:</span>
                  <span className="font-mono font-bold text-neutral-900 pl-1">{modul.alokasiWaktuMateri || rpp.identitasTabel.waktuJp || '18 JP'}</span>
                </div>
              </div>
            </div>
            {/* Lingkup Materi: satu baris penuh agar judul panjang tidak merusak dua kolom di atasnya */}
            <div className="rpp-id-full rpp-id-row grid grid-cols-[130px_14px_1fr] items-start p-2 border-t border-black text-xs">
              <span className="font-bold text-neutral-800">Lingkup Materi</span>
              <span className="font-bold text-center text-neutral-900">:</span>
              <span className="font-black text-neutral-950 pl-1">{modul.judulMateri}</span>
            </div>
          </div>
        </div>

        {/* B. PERENCANAAN PEMBELAJARAN MENDALAM */}
        <div className="space-y-4">
          <h4 className="dok-bagian font-black text-xs uppercase text-neutral-900 flex items-center gap-1.5">
            <span>B. Perencanaan Pembelajaran Mendalam (Deep Learning)</span>
          </h4>

          {/* 1. Identifikasi */}
          <div className="space-y-2 pl-4">
            <h5 className="font-bold text-xs text-neutral-900">1. Identifikasi Kesiapan dan Karakteristik</h5>
            <div className="border border-black overflow-hidden rpp-table-wrap bg-white text-xs">
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-black">
                    <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                      a. Identifikasi Kesiapan Murid
                    </td>
                    <td className="p-2.5 text-neutral-800 space-y-1.5">
                      <div className="rpp-kv">
                        <span className="font-bold text-neutral-800">Minat</span>
                        <span className="font-bold text-center text-neutral-900">:</span>
                        <span className="text-neutral-900 pl-1">{ident.kesiapanPesertaDidik.minat}</span>
                      </div>
                      <div className="rpp-kv">
                        <span className="font-bold text-neutral-800">Cara Belajar</span>
                        <span className="font-bold text-center text-neutral-900">:</span>
                        <span className="text-neutral-900 pl-1">{ident.kesiapanPesertaDidik.caraBelajar}</span>
                      </div>
                      <div className="rpp-kv">
                        <span className="font-bold text-neutral-800">Lingkungan Tempat Tinggal</span>
                        <span className="font-bold text-center text-neutral-900">:</span>
                        <span className="text-neutral-900 pl-1">{ident.kesiapanPesertaDidik.lingkunganTempatTinggal}</span>
                      </div>
                      {terisi(rpp.kondisiKelas) && (
                        <div className="rpp-kv">
                          <span className="font-bold text-neutral-800">Kondisi Kelas</span>
                          <span className="font-bold text-center text-neutral-900">:</span>
                          <span className="text-neutral-900 pl-1">{rpp.kondisiKelas}</span>
                        </div>
                      )}
                      {terisi(rpp.deskripsiPembelajaran) && (
                        <div className="rpp-kv">
                          <span className="font-bold text-neutral-800">Gambaran Pembelajaran</span>
                          <span className="font-bold text-center text-neutral-900">:</span>
                          <span className="text-neutral-900 pl-1">{rpp.deskripsiPembelajaran}</span>
                        </div>
                      )}
                    </td>
                  </tr>

                  <tr className="border-b border-black">
                    <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                      b. Karakteristik Materi Pelajaran
                    </td>
                    <td className="p-2.5 text-neutral-800 space-y-2">
                      <p>{ident.karakteristikMateri.deskripsiMateri}</p>
                      <p className="font-semibold text-neutral-900">Karakteristik materi adalah sebagai berikut:</p>
                      <ReadableColumnPoints
                        content={ident.karakteristikMateri.poinKarakteristik}
                        badgeColor="neutral"
                        badgeStyle="number"
                        className="space-y-1"
                      />
                      <div className="pt-1.5 border-t border-neutral-200 space-y-1">
                        <div className="rpp-kv">
                          <span className="font-bold text-neutral-800">Bersifat Konseptual & Aplikatif</span>
                          <span className="font-bold text-center text-neutral-900">:</span>
                          <span className="text-neutral-900 pl-1">{ident.karakteristikMateri.sifatMateri.konseptualDanAplikatif}</span>
                        </div>
                        <div className="rpp-kv">
                          <span className="font-bold text-neutral-800">Menumbuhkan Berpikir Ilmiah</span>
                          <span className="font-bold text-center text-neutral-900">:</span>
                          <span className="text-neutral-900 pl-1">{ident.karakteristikMateri.sifatMateri.kemampuanBerpikirIlmiah}</span>
                        </div>
                      </div>
                    </td>
                  </tr>

                  <tr>
                    <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                      c. Dimensi Profil Lulusan (Pancasila)
                    </td>
                    <td className="p-2.5">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          {ident.dimensiProfilLulusan.keimananKetakwaan ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-neutral-400" />}
                          <span>Keimanan & ketakwaan</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {ident.dimensiProfilLulusan.kesehatan ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-neutral-400" />}
                          <span>Kesehatan</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {ident.dimensiProfilLulusan.kemandirian ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-neutral-400" />}
                          <span>Kemandirian</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {ident.dimensiProfilLulusan.bernalarKritis ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-neutral-400" />}
                          <span>Bernalar kritis</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {ident.dimensiProfilLulusan.kolaborasi ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-neutral-400" />}
                          <span>Kolaborasi</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {ident.dimensiProfilLulusan.komunikasi ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-neutral-400" />}
                          <span>Komunikasi</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {ident.dimensiProfilLulusan.kreativitas ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-neutral-400" />}
                          <span>Kreativitas</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {ident.dimensiProfilLulusan.kewargaan ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-neutral-400" />}
                          <span>Kewargaan</span>
                        </div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Desain Pembelajaran */}
          <div className="space-y-2 pl-4">
            <h5 className="font-bold text-xs text-neutral-900">2. Desain Pembelajaran Terpadu</h5>
            <div className="border border-black overflow-hidden rpp-table-wrap bg-white text-xs">
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-black">
                    <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                      a. Capaian Pembelajaran (CP)
                    </td>
                    <td className="p-2.5 text-neutral-800 leading-relaxed">
                      {desain.capaianPembelajaran}
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                      b. Lintas Disiplin Ilmu
                    </td>
                    <td className="p-2.5 text-neutral-800">
                      {desain.lintasDisiplinIlmu}
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                      c. Tujuan Pembelajaran
                    </td>
                    <td className="p-2.5 text-neutral-800">
                      <p className="font-semibold mb-1.5 text-neutral-900">Murid mampu:</p>
                      <ReadableColumnPoints
                        content={desain.tujuanPembelajaran}
                        badgeColor="amber"
                        badgeStyle="number"
                        className="space-y-1.5"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                      d. Topik Pembelajaran Kontekstual
                    </td>
                    <td className="p-2.5 text-neutral-800">
                      <ReadableColumnPoints
                        content={desain.topikKontekstual}
                        badgeColor="blue"
                        badgeStyle="number"
                        className="space-y-1"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-neutral-300">
                    <td colSpan={2} className="dok-label p-2.5 font-bold bg-neutral-50/70 text-neutral-900">
                      e. Kerangka Pembelajaran
                    </td>
                  </tr>
                  <tr className="border-b border-neutral-300">
                    <td className="dok-label w-56 py-2.5 pr-2.5 pl-7 font-semibold align-top bg-neutral-50/70 border-r border-black text-neutral-900">
                      1) Praktik Pedagogik
                    </td>
                    <td className="p-2.5 text-neutral-800 space-y-1">
                      <p>{desain.kerangkaPembelajaran.praktikPedagogik.pbl}</p>
                      <p>{desain.kerangkaPembelajaran.praktikPedagogik.pjbl}</p>
                      {pecahDaftar(rpp.pendekatanBahasa).length > 0 && (
                        <div className="pt-1 border-t border-neutral-200">
                          <p className="font-bold text-neutral-900">Pendekatan Bahasa:</p>
                          <ReadableColumnPoints content={pecahDaftar(rpp.pendekatanBahasa)} badgeStyle="number" badgeColor="neutral" className="space-y-1" />
                        </div>
                      )}
                    </td>
                  </tr>
                  <tr className="border-b border-neutral-300">
                    <td className="dok-label w-56 py-2.5 pr-2.5 pl-7 font-semibold align-top bg-neutral-50/70 border-r border-black text-neutral-900">
                      2) Kemitraan Pembelajaran
                    </td>
                    <td className="p-2.5 text-neutral-800 space-y-2.5">
                      <div className="bg-neutral-50/60 p-2 rounded-lg border border-neutral-200">
                        <div className="flex items-start gap-1.5 mb-1.5">
                          <span className="inline-flex items-center justify-center shrink-0 mt-[1px] font-mono font-bold text-[10px] min-w-[18px] h-[18px] rounded bg-purple-100 text-purple-950 border border-purple-300 print:border-black print:bg-neutral-100 print:text-black">
                            1
                          </span>
                          <strong className="text-neutral-900">
                            {labelMitra(identity)} ({desain.kerangkaPembelajaran.kemitraanPembelajaran.mitraIndustri.nama})
                          </strong>
                        </div>
                        <ul className="list-disc pl-6 space-y-0.5 text-xs text-neutral-800">
                          {desain.kerangkaPembelajaran.kemitraanPembelajaran.mitraIndustri.peran.map((pr, i) => (
                            <li key={i}>{pr}</li>
                          ))}
                          <li><strong>Terkait PBL:</strong> {desain.kerangkaPembelajaran.kemitraanPembelajaran.mitraIndustri.terkaitPbl}</li>
                        </ul>
                      </div>
                      <div className="bg-neutral-50/60 p-2 rounded-lg border border-neutral-200">
                        <div className="flex items-start gap-1.5 mb-1.5">
                          <span className="inline-flex items-center justify-center shrink-0 mt-[1px] font-mono font-bold text-[10px] min-w-[18px] h-[18px] rounded bg-purple-100 text-purple-950 border border-purple-300 print:border-black print:bg-neutral-100 print:text-black">
                            2
                          </span>
                          <strong className="text-neutral-900">Orang Tua / Wali Murid</strong>
                        </div>
                        <ul className="list-disc pl-6 space-y-0.5 text-xs text-neutral-800">
                          {desain.kerangkaPembelajaran.kemitraanPembelajaran.orangTuaWali.peran.map((pr, i) => (
                            <li key={i}>{pr}</li>
                          ))}
                          <li><strong>Terkait Metode Belajar:</strong> {desain.kerangkaPembelajaran.kemitraanPembelajaran.orangTuaWali.terkaitMetode}</li>
                        </ul>
                      </div>
                      <div className="bg-neutral-50/60 p-2 rounded-lg border border-neutral-200">
                        <div className="flex items-start gap-1.5 mb-1.5">
                          <span className="inline-flex items-center justify-center shrink-0 mt-[1px] font-mono font-bold text-[10px] min-w-[18px] h-[18px] rounded bg-purple-100 text-purple-950 border border-purple-300 print:border-black">3</span>
                          <strong className="text-neutral-900">Rekan Guru</strong>
                        </div>
                        <ul className="list-disc pl-6 space-y-0.5 text-xs text-neutral-800"><li>{sp.rekanGuru}</li></ul>
                      </div>
                    </td>
                  </tr>
                  <tr className="border-b border-neutral-300">
                    <td className="dok-label w-56 py-2.5 pr-2.5 pl-7 font-semibold align-top bg-neutral-50/70 border-r border-black text-neutral-900">
                      3) Lingkungan Belajar
                    </td>
                    <td className="p-2.5 text-neutral-800 space-y-1.5">
                      {terisi(rpp.saranaPrasarana) && (
                        <div className="rpp-kv">
                          <span className="font-bold text-neutral-800">Sarana Prasarana</span>
                          <span className="font-bold text-center text-neutral-900">:</span>
                          <span className="text-neutral-900 pl-1">{rpp.saranaPrasarana}</span>
                        </div>
                      )}
                      <div className="rpp-kv">
                        <span className="font-bold text-neutral-800">Ruang Fisik</span>
                        <span className="font-bold text-center text-neutral-900">:</span>
                          <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={desain.kerangkaPembelajaran.lingkunganBelajar.ruangFisik} badgeStyle="number" badgeColor="neutral" className="space-y-1" /></div>
                      </div>
                      <div className="rpp-kv">
                        <span className="font-bold text-neutral-800">Ruang Virtual</span>
                        <span className="font-bold text-center text-neutral-900">:</span>
                          <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={desain.kerangkaPembelajaran.lingkunganBelajar.ruangVirtual} badgeStyle="number" badgeColor="neutral" className="space-y-1" /></div>
                      </div>
                      <div className="rpp-kv">
                        <span className="font-bold text-neutral-800">Budaya Belajar</span>
                        <span className="font-bold text-center text-neutral-900">:</span>
                          <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={desain.kerangkaPembelajaran.lingkunganBelajar.budayaBelajar} badgeStyle="number" badgeColor="neutral" className="space-y-1" /></div>
                      </div>
                      <div className="mt-2 pt-1 border-t border-neutral-200 space-y-1">
                        <p className="font-semibold text-neutral-900 mb-0.5">Penerapan nyata budaya belajar berupa:</p>
                        <div className="pl-4 space-y-1">
                        <div className="rpp-kv">
                          <span className="font-semibold text-neutral-700">Ruang Fisik</span>
                          <span className="text-center font-bold">:</span>
                          <div className="text-neutral-800 pl-1"><ReadableColumnPoints content={desain.kerangkaPembelajaran.lingkunganBelajar.penerapanNyataBudaya.ruangFisik} badgeStyle="number" badgeColor="neutral" /></div>
                        </div>
                        <div className="rpp-kv">
                          <span className="font-semibold text-neutral-700">Ruang Virtual</span>
                          <span className="text-center font-bold">:</span>
                          <div className="text-neutral-800 pl-1"><ReadableColumnPoints content={desain.kerangkaPembelajaran.lingkunganBelajar.penerapanNyataBudaya.ruangVirtual} badgeStyle="number" badgeColor="neutral" /></div>
                        </div>
                        <div className="rpp-kv">
                          <span className="font-semibold text-neutral-700">Budaya Belajar</span>
                          <span className="text-center font-bold">:</span>
                          <div className="text-neutral-800 pl-1"><ReadableColumnPoints content={desain.kerangkaPembelajaran.lingkunganBelajar.penerapanNyataBudaya.budayaBelajar} badgeStyle="number" badgeColor="neutral" /></div>
                        </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td className="dok-label w-56 py-2.5 pr-2.5 pl-7 font-semibold align-top bg-neutral-50/70 border-r border-black text-neutral-900">
                      4) Pemanfaatan Teknologi
                    </td>
                    <td className="p-2.5 text-neutral-800 space-y-1.5">
                      {([['Digital', desain.kerangkaPembelajaran.pemanfaatanDigital], ['Nondigital', sp.nondigital]] as [string, string[]][]).map(([label, isi]) => (
                        <div key={label} className="rpp-kv">
                          <span className="font-bold text-neutral-800">{label}</span>
                          <span className="font-bold text-center text-neutral-900">:</span>
                          <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={isi} badgeStyle="number" badgeColor="blue" className="space-y-1" /></div>
                        </div>
                      ))}
                    </td>
                  </tr>
                  {barisStandar('f. Saling Memuliakan', sp.mulia)}
                  {barisStandar('g. Suasana Belajar', sp.suasana)}
                  {barisStandar('h. Peran Guru', sp.peran)}
                  {sp.pkl && (
                    <tr className="border-t border-black">
                      <td className="dok-label w-56 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">i. Kaitan dengan PKL</td>
                      <td className="p-2.5 text-neutral-800">{sp.pkl}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* 3. PENGALAMAN BELAJAR (LANGKAH-LANGKAH DEEP LEARNING) */}
        <div className="space-y-3">
          <h4 className="dok-bagian font-black text-xs uppercase text-neutral-900 flex items-center gap-1.5">
            <span>3. Pengalaman Belajar (Sintaks Pendekatan Deep Learning)</span>
          </h4>
          <h5 className="font-bold text-xs text-neutral-900 pl-4">a. Langkah-langkah Pembelajaran</h5>

          <div className="border border-black overflow-hidden rpp-table-wrap bg-white text-xs ml-4">
            <table className="w-full border-collapse rpp-learning-steps-table">
              <tbody>
                <tr className="border-b border-black">
                  <td className="dok-label w-48 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                    Kegiatan Awal
                    <br />
                    <span className="font-normal text-[11px] text-neutral-600">(berkesadaran-bermakna)</span>
                  </td>
                  <td className="p-2.5 text-neutral-800 align-top">
                    {onOpenRppEditor && (
                      <div className="flex justify-end mb-1 no-print">
                        <button
                          onClick={() => onOpenRppEditor('sintaks')}
                          className="neo-btn px-2 py-0.5 bg-emerald-300 hover:bg-emerald-200 text-black text-[10px] font-black rounded border border-black flex items-center gap-1 shadow-[1px_1px_0px_#000]"
                          title="Ubah langkah Kegiatan Awal secara manual (atau isi lewat kolom Kegiatan Awal pada Excel)"
                        >
                          <Edit3 className="w-2.5 h-2.5" />
                          <span>✏️ Ubah Kegiatan Awal</span>
                        </button>
                      </div>
                    )}
                    {langkahAwal.length > 0 ? (
                      <ol className="list-decimal list-outside pl-6 space-y-0.5 leading-relaxed">
                        {langkahAwal.map((item, i) => (
                          <li key={i} className="pl-1">
                            {item}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <span className="text-neutral-500">–</span>
                    )}
                    {untukCetak(parseApersepsi(rpp.apersepsiPemantik)).length > 0 && (
                      <div className="mt-2 pt-2 border-t border-dashed border-neutral-400">
                        <p className="font-bold">Apersepsi dan Pertanyaan Pemantik</p>
                        <ul className="list-disc list-outside pl-6 space-y-0.5 leading-relaxed">
                          {untukCetak(parseApersepsi(rpp.apersepsiPemantik)).map((item, i) => (
                            <li key={i} className="pl-1">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </td>
                </tr>

                <tr className="border-b border-black">
                  <td className="dok-label w-48 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                    Kegiatan Inti
                    <br />
                    <span className="font-normal text-[11px] text-neutral-600">(bermakna, menggembirakan)</span>
                  </td>
                  <td className="p-2.5 text-neutral-800 space-y-3">
                    <div>
                      <p className="font-bold text-neutral-900 mb-1">a. Memahami (bermakna-menggembirakan)</p>
                      <div className="pl-4">
                      <FormattedInstruction
                        text={alami.memahami}
                        className="mb-2"
                      />

                      {langkah.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi && (
                        <div className="my-2 border border-black max-w-lg">
                          <div className="bg-amber-100 font-bold p-1.5 border-b border-black text-[11px] flex items-center justify-between gap-2">
                            <span>{langkah.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi.judul}</span>
                            {onOpenRppEditor && (
                              <button
                                onClick={() => onOpenRppEditor('eksplorasi')}
                                className="neo-btn px-2 py-0.5 bg-amber-300 hover:bg-amber-200 text-black text-[10px] font-black rounded border border-black flex items-center gap-1 shadow-[1px_1px_0px_#000] no-print shrink-0"
                                title="Ubah tabel ini secara manual atau upload Excel"
                              >
                                <Edit3 className="w-2.5 h-2.5" />
                                <span>✏️ Ubah Manual / Upload Excel</span>
                              </button>
                            )}
                          </div>
                          <table className="w-full text-center text-[11px]">
                            <thead>
                              <tr className="bg-neutral-100 border-b border-black font-bold">
                                <th className="p-1 border-r border-black w-1/2">
                                  {langkah.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi.kolom[0]}
                                </th>
                                <th className="p-1 w-1/2">
                                  {langkah.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi.kolom[1]}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-200">
                              {langkah.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi.data.map(([c1, c2], rIdx) => (
                                <tr key={rIdx}>
                                  <td className="p-1.5 border-r border-neutral-300 font-semibold text-neutral-900 text-left align-top leading-relaxed">
                                    <ReadableColumnPoints content={c1} badgeColor="amber" />
                                  </td>
                                  <td className="p-1.5 text-neutral-900 text-left align-top leading-relaxed">
                                    <ReadableColumnPoints content={c2} badgeColor="emerald" />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <p className="font-semibold text-neutral-900 mt-2">
                        Setelah diskusi kelompok dan kelas, guru menyimpulkan hasil temuan:
                      </p>
                      <div className="mt-1">
                        <ReadableColumnPoints
                          content={langkah.kegiatanInti.memahamiBermaknaMenggembirakan.rangkumanTemuan}
                          badgeColor="amber"
                          badgeStyle="number"
                          className="space-y-1"
                        />
                      </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-neutral-200">
                      <p className="font-bold text-neutral-900 mb-1">b. Mengaplikasi (bermakna-menggembirakan)</p>
                      <div className="pl-4">
                        <FormattedInstruction text={alami.mengaplikasi} />
                        <FormattedInstruction
                          text={langkah.kegiatanInti.merefleksiBerkesadaranBermakna.penguatanKonsep}
                          className="mt-1.5 !text-neutral-700"
                        />
                      </div>
                    </div>
                    <div className="pt-2 border-t border-neutral-200">
                      <p className="font-bold text-neutral-900 mb-1">c. Merefleksi (berkesadaran-bermakna)</p>
                      <div className="pl-4"><FormattedInstruction text={alami.merefleksi} /></div>
                    </div>
                  </td>
                </tr>

                <tr>
                  <td className="dok-label w-48 p-2.5 font-bold align-top bg-neutral-50/70 border-r border-black">
                    Kegiatan Penutup
                  </td>
                  <td className="p-2.5 text-neutral-800 space-y-2">
                    {pakai321 && (
                    <div>
                      <p className="font-semibold text-neutral-900 mb-1">
                        • Refleksi individu (Teknik Kaizen 3-2-1):
                      </p>
                      <div className="space-y-1.5 pl-4 text-xs">
                        <div className="flex items-start gap-2">
                          <span className="inline-flex items-center justify-center font-mono font-bold text-[10px] min-w-[20px] h-[18px] px-1 rounded bg-purple-100 text-purple-950 border border-purple-300 shrink-0 mt-[1px] select-none print:border-black print:bg-neutral-100 print:text-black">
                            3
                          </span>
                          <span className="flex-1">{langkah.kegiatanPenutup.refleksiIndividu321.tigaHalPenting}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="inline-flex items-center justify-center font-mono font-bold text-[10px] min-w-[20px] h-[18px] px-1 rounded bg-purple-100 text-purple-950 border border-purple-300 shrink-0 mt-[1px] select-none print:border-black print:bg-neutral-100 print:text-black">
                            2
                          </span>
                          <span className="flex-1">{langkah.kegiatanPenutup.refleksiIndividu321.duaPertanyaan}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="inline-flex items-center justify-center font-mono font-bold text-[10px] min-w-[20px] h-[18px] px-1 rounded bg-purple-100 text-purple-950 border border-purple-300 shrink-0 mt-[1px] select-none print:border-black print:bg-neutral-100 print:text-black">
                            1
                          </span>
                          <span className="flex-1">{langkah.kegiatanPenutup.refleksiIndividu321.satuHalMenarik}</span>
                        </div>
                      </div>
                    </div>
                    )}
                    {parseRefleksi(rpp.bentukRefleksi).length > 0 && (
                      <div>
                        <p className="font-semibold text-neutral-900 mb-1">• Bentuk refleksi yang dipakai:</p>
                        <ul className="list-disc pl-7 space-y-0.5 text-xs">
                          {parseRefleksi(rpp.bentukRefleksi).map((rf, i) => (
                            <li key={i}>
                              <strong>{rf.nama}</strong>
                              {rf.cara ? `: ${rf.cara}` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="rpp-kv pt-1">
                      <span className="font-semibold text-neutral-800">• Kesimpulan dan Penguatan</span>
                      <span className="font-bold text-center text-neutral-900">:</span>
                      <FormattedInstruction text={langkah.kegiatanPenutup.kesimpulanDanPenguatan} className="pl-1" />
                    </div>
                    <div className="rpp-kv">
                      <span className="font-semibold text-neutral-800">• Rencana Tindak Lanjut</span>
                      <span className="font-bold text-center text-neutral-900">:</span>
                      <FormattedInstruction text={langkah.kegiatanPenutup.tindakLanjut} className="pl-1" />
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 4. ASESMEN PEMBELAJARAN */}
        <div className="space-y-4">
          <h4 className="dok-bagian font-black text-xs uppercase text-neutral-900 flex items-center gap-1.5">
            <span>4. Asesmen Pembelajaran</span>
          </h4>

          {/* Ringkasan Asesmen dengan Titik Dua Selaras */}
          <div className="border border-black overflow-hidden rpp-box bg-white text-xs">
            <div className="divide-y divide-neutral-200">
              <div className="rpp-kv p-2">
                <span className="font-bold text-neutral-800">Asesmen Awal (Diagnostik)</span>
                <span className="font-bold text-center text-neutral-900">:</span>
                <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={asesmen.ringkasan.asesmenAwal} badgeStyle="number" badgeColor="neutral" /></div>
              </div>
              <div className="rpp-kv p-2">
                <span className="font-bold text-neutral-800">Asesmen Proses (Formatif)</span>
                <span className="font-bold text-center text-neutral-900">:</span>
                <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={asesmen.ringkasan.asesmenProses} badgeStyle="number" badgeColor="neutral" /></div>
              </div>
              <div className="rpp-kv p-2">
                <span className="font-bold text-neutral-800">Asesmen Akhir (Sumatif)</span>
                <span className="font-bold text-center text-neutral-900">:</span>
                <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={asesmen.ringkasan.asesmenAkhir} badgeStyle="number" badgeColor="neutral" /></div>
              </div>
            </div>
          </div>

          {/* a. Asesmen Awal Detail */}
          <div className="space-y-1.5 pl-4">
            <h5 className="font-bold text-xs text-neutral-900">a. Asesmen Awal: Instrumen Penilaian Awal Pembelajaran</h5>
            <div className="grid grid-cols-[80px_16px_1fr] text-[11px] items-start text-neutral-700">
              <span className="font-semibold">Tujuan</span>
              <span className="font-bold text-center">:</span>
              <span className="pl-1 italic">{asesmen.asesmenAwalInstrumen.tujuan}</span>
            </div>
            <div className="border border-black overflow-hidden rpp-table-wrap bg-white max-w-2xl">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-neutral-100 border-b border-black font-bold">
                    <th className="p-1.5 border-r border-black w-10 text-center">No</th>
                    <th className="p-1.5 border-r border-black">Daftar Pertanyaan Pemantik</th>
                    <th className="p-1.5 border-r border-black w-16 text-center">Ya</th>
                    <th className="p-1.5 w-16 text-center">Tidak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {asesmen.asesmenAwalInstrumen.daftarPertanyaan.map((q) => (
                    <tr key={q.no}>
                      <td className="p-1.5 border-r border-neutral-300 text-center font-bold">{q.no}</td>
                      <td className="p-1.5 border-r border-neutral-300">{q.pertanyaan}</td>
                      <td className="p-1.5 border-r border-neutral-300 text-center"></td>
                      <td className="p-1.5 text-center"></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-[80px_16px_1fr] text-[11px] items-start text-neutral-600">
              <span className="font-semibold">Evaluasi</span>
              <span className="font-bold text-center">:</span>
              <span className="pl-1">{asesmen.asesmenAwalInstrumen.tujuanEvaluasi}</span>
            </div>
          </div>

          {/* b. Asesmen Proses */}
          <div className="space-y-1.5 text-xs pl-4">
            <h5 className="font-bold text-xs text-neutral-900">b. Asesmen Proses (Formatif)</h5>
            <div className="border border-black overflow-hidden rpp-box bg-white p-2.5 divide-y divide-neutral-200">
              <div className="flex items-start gap-2 py-1.5">
                <span className="inline-flex items-center justify-center font-mono font-bold text-[10px] min-w-[18px] h-[18px] rounded bg-emerald-100 text-emerald-950 border border-emerald-400 shrink-0 mt-[1px] select-none print:border-black print:bg-neutral-100 print:text-black">
                  1
                </span>
                <div className="grid grid-cols-[110px_16px_1fr] items-start flex-1 min-w-0">
                  <span className="font-bold text-neutral-800">Diskusi</span>
                  <span className="font-bold text-center text-neutral-900">:</span>
                  <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={asesmen.asesmenProsesDetail.diskusi} badgeStyle="number" badgeColor="emerald" /></div>
                </div>
              </div>
              <div className="flex items-start gap-2 py-1.5">
                <span className="inline-flex items-center justify-center font-mono font-bold text-[10px] min-w-[18px] h-[18px] rounded bg-emerald-100 text-emerald-950 border border-emerald-400 shrink-0 mt-[1px] select-none print:border-black print:bg-neutral-100 print:text-black">
                  2
                </span>
                <div className="grid grid-cols-[110px_16px_1fr] items-start flex-1 min-w-0">
                  <span className="font-bold text-neutral-800">Presentasi</span>
                  <span className="font-bold text-center text-neutral-900">:</span>
                  <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={asesmen.asesmenProsesDetail.presentasi} badgeStyle="number" badgeColor="emerald" /></div>
                </div>
              </div>
              <div className="flex items-start gap-2 py-1.5">
                <span className="inline-flex items-center justify-center font-mono font-bold text-[10px] min-w-[18px] h-[18px] rounded bg-emerald-100 text-emerald-950 border border-emerald-400 shrink-0 mt-[1px] select-none print:border-black print:bg-neutral-100 print:text-black">
                  3
                </span>
                <div className="grid grid-cols-[110px_16px_1fr] items-start flex-1 min-w-0">
                  <span className="font-bold text-neutral-800">Unjuk Kerja</span>
                  <span className="font-bold text-center text-neutral-900">:</span>
                  <div className="text-neutral-900 pl-1"><ReadableColumnPoints content={asesmen.asesmenProsesDetail.unjukKerja} badgeStyle="number" badgeColor="emerald" /></div>
                </div>
              </div>
            </div>
          </div>

          {/* c. ASESMEN SUMATIF */}
          <div className="space-y-3 pt-2 pl-4">
            <h5 className="font-black text-xs text-neutral-900 uppercase">c. Asesmen Sumatif (Akhir Pembelajaran)</h5>
            <FormattedInstruction
              text={asesmen.asesmenSumatifDetail.pengantar}
              labelTebal
              className="text-xs text-neutral-800"
            />

            {/* Sikap Spiritual & Sosial in 2 columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="border border-black p-3 bg-white">
                <h6 className="font-bold text-neutral-900 mb-1">1) Penilaian Sikap Spiritual</h6>
                <div className="space-y-1 mb-2 text-[11px]">
                  <div className="grid grid-cols-[130px_16px_1fr] items-start">
                    <span className="font-semibold text-neutral-700">Teknik Penilaian</span>
                    <span className="font-bold text-center">:</span>
                    <span className="text-neutral-900 pl-1">{asesmen.asesmenSumatifDetail.sikapSpiritual.teknik}</span>
                  </div>
                  <div className="grid grid-cols-[130px_16px_1fr] items-start">
                    <span className="font-semibold text-neutral-700">Instrumen</span>
                    <span className="font-bold text-center">:</span>
                    <span className="text-neutral-900 pl-1">{asesmen.asesmenSumatifDetail.sikapSpiritual.instrumen}</span>
                  </div>
                  <div className="grid grid-cols-[130px_16px_1fr] items-start">
                    <span className="font-semibold text-neutral-700">Nama Murid</span>
                    <span className="font-bold text-center">:</span>
                    <span className="text-neutral-400 pl-1">........................................</span>
                  </div>
                </div>

                <table className="w-full text-[10px] border border-black border-collapse text-center">
                  <thead>
                    <tr className="bg-neutral-100 border-b border-black font-bold">
                      <th className="p-1 border-r border-black w-8">No.</th>
                      <th className="p-1 border-r border-black text-left">Indikator</th>
                      <th className="p-1 border-r border-black w-8">SL</th>
                      <th className="p-1 border-r border-black w-8">SR</th>
                      <th className="p-1 border-r border-black w-8">KD</th>
                      <th className="p-1 w-8">TP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {asesmen.asesmenSumatifDetail.sikapSpiritual.indikator.map((ind, i) => (
                      <tr key={i}>
                        <td className="p-1 border-r border-neutral-300 font-bold">{i + 1}</td>
                        <td className="p-1 border-r border-neutral-300 text-left">{ind}</td>
                        <td className="p-1 border-r border-neutral-300"></td>
                        <td className="p-1 border-r border-neutral-300"></td>
                        <td className="p-1 border-r border-neutral-300"></td>
                        <td className="p-1"></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border border-black p-3 bg-white">
                <h6 className="font-bold text-neutral-900 mb-1">2) Penilaian Sikap Sosial</h6>
                <div className="space-y-1 mb-2 text-[11px]">
                  <div className="grid grid-cols-[130px_16px_1fr] items-start">
                    <span className="font-semibold text-neutral-700">Teknik Penilaian</span>
                    <span className="font-bold text-center">:</span>
                    <span className="text-neutral-900 pl-1">{asesmen.asesmenSumatifDetail.sikapSosial.teknik}</span>
                  </div>
                  <div className="grid grid-cols-[130px_16px_1fr] items-start">
                    <span className="font-semibold text-neutral-700">Instrumen</span>
                    <span className="font-bold text-center">:</span>
                    <span className="text-neutral-900 pl-1">{asesmen.asesmenSumatifDetail.sikapSosial.instrumen}</span>
                  </div>
                  <div className="grid grid-cols-[130px_16px_1fr] items-start">
                    <span className="font-semibold text-neutral-700">Nama Murid</span>
                    <span className="font-bold text-center">:</span>
                    <span className="text-neutral-400 pl-1">........................................</span>
                  </div>
                </div>

                <table className="w-full text-[10px] border border-black border-collapse text-center">
                  <thead>
                    <tr className="bg-neutral-100 border-b border-black font-bold">
                      <th className="p-1 border-r border-black w-8">No.</th>
                      <th className="p-1 border-r border-black text-left">Indikator</th>
                      <th className="p-1 border-r border-black w-8">SL</th>
                      <th className="p-1 border-r border-black w-8">SR</th>
                      <th className="p-1 border-r border-black w-8">KD</th>
                      <th className="p-1 w-8">TP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {asesmen.asesmenSumatifDetail.sikapSosial.indikator.map((ind, i) => (
                      <tr key={i}>
                        <td className="p-1 border-r border-neutral-300 font-bold">{i + 1}</td>
                        <td className="p-1 border-r border-neutral-300 text-left">{ind}</td>
                        <td className="p-1 border-r border-neutral-300"></td>
                        <td className="p-1 border-r border-neutral-300"></td>
                        <td className="p-1 border-r border-neutral-300"></td>
                        <td className="p-1"></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Rubrik penilaian: tanpa isi bawaan; tabel lengkap ada di Lampiran 3 */}
            {parseRubrik(rpp.rubrikPenilaian).length > 0 && (
              <p className="text-xs text-neutral-800 mt-3">
                <span className="font-bold">3) Rubrik Penilaian:</span>{' '}
                {parseRubrik(rpp.rubrikPenilaian)
                  .map((rb) => `${rb.nama}${rb.baris.length ? ` (${rb.baris.map((b) => b.aspek).join(', ')})` : ''}`)
                  .join('; ')}
                . Tabel rubrik pada Lampiran 3 dan rekap nilai pada Lampiran 4.
              </p>
            )}
          </div>
          <div className="space-y-1.5 pt-2 pl-4">
            <h5 className="font-bold text-xs text-neutral-900">d. Keselarasan Tujuan, Teknik, dan Instrumen</h5>
            <div className="border border-black overflow-hidden rpp-table-wrap bg-white">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-neutral-100 border-b border-black font-bold">
                    <th className="p-1.5 border-r border-black w-10 text-center">TP</th>
                    <th className="p-1.5 border-r border-black text-left">Tujuan Pembelajaran</th>
                    <th className="p-1.5 border-r border-black text-left w-1/4">Teknik Asesmen</th>
                    <th className="p-1.5 text-left w-1/4">Instrumen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {sp.selaras.map((b, i) => (
                    <tr key={i}>
                      <td className="p-1.5 border-r border-neutral-300 text-center font-bold align-top">{i + 1}</td>
                      <td className="p-1.5 border-r border-neutral-300 align-top">{b.tp}</td>
                      <td className="p-1.5 border-r border-neutral-300 align-top">{b.teknik}</td>
                      <td className="p-1.5 align-top">{b.instrumen}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* F. PENGAYAAN DAN REMEDIAL */}
        <div className="space-y-2">
          <h4 className="dok-bagian font-black text-xs uppercase text-neutral-900 flex items-center gap-1.5">
            <span>F. Pengayaan dan Remedial</span>
          </h4>
          <div className="border border-black p-3 bg-white text-xs divide-y divide-neutral-200">
            <div className="rpp-kv py-1.5">
              <span className="font-bold text-neutral-800">Program Pengayaan</span>
              <span className="font-bold text-center text-neutral-900">:</span>
              <span className="text-neutral-900 pl-1 leading-relaxed">{rpp.pengayaanDanRemedial.pengayaan}</span>
            </div>
            <div className="rpp-kv py-1.5">
              <span className="font-bold text-neutral-800">Program Remedial</span>
              <span className="font-bold text-center text-neutral-900">:</span>
              <span className="text-neutral-900 pl-1 leading-relaxed">{rpp.pengayaanDanRemedial.remedial}</span>
            </div>
          </div>
        </div>

        {/* G. REFLEKSI GURU DAN MURID */}
        <div className="space-y-3">
          <h4 className="dok-bagian font-black text-xs uppercase text-neutral-900 flex items-center gap-1.5">
            <span>G. Refleksi Guru dan Murid</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pl-4">
            <div className="border border-black p-3 bg-white space-y-2">
              <h5 className="font-bold text-neutral-900">1. Refleksi Pendidik (Jurnal Refleksi Diri)</h5>
              <div className="border border-black overflow-hidden rpp-table-wrap">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-neutral-100 border-b border-black font-bold">
                      <th className="p-1 border-r border-black w-8">No</th>
                      <th className="p-1 border-r border-black text-left">Aspek Yang Direfleksikan</th>
                      <th className="p-1 text-left">Deskripsi Refleksi Guru</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {rpp.refleksiGuruDanPesertaDidik.refleksiGuru.map((rg) => (
                      <tr key={rg.no}>
                        <td className="p-1 border-r border-neutral-300 text-center font-bold">{rg.no}</td>
                        <td className="p-1 border-r border-neutral-300 font-medium">{rg.aspek}</td>
                        <td className="p-1">{rg.refleksi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border border-black p-3 bg-white space-y-2">
              <h5 className="font-bold text-neutral-900">2. Refleksi Murid (Angket Pemahaman)</h5>
              <div className="border border-black overflow-hidden rpp-table-wrap">
                <table className="w-full text-xs border-collapse text-center">
                  <thead>
                    <tr className="bg-neutral-100 border-b border-black font-bold">
                      <th className="p-1 border-r border-black w-8">No</th>
                      <th className="p-1 border-r border-black text-left">Kompetensi Yang Dipelajari</th>
                      <th className="p-1 border-r border-black w-10">😃</th>
                      <th className="p-1 border-r border-black w-10">😐</th>
                      <th className="p-1 w-10">🙁</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {rpp.refleksiGuruDanPesertaDidik.refleksiPesertaDidik.angketEmoticon.map((ae) => (
                      <tr key={ae.no}>
                        <td className="p-1 border-r border-neutral-300 font-bold">{ae.no}</td>
                        <td className="p-1 border-r border-neutral-300 text-left">{ae.kompetensi}</td>
                        <td className="p-1 border-r border-neutral-300"></td>
                        <td className="p-1 border-r border-neutral-300"></td>
                        <td className="p-1"></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {(rpp.refleksiGuruDanPesertaDidik.refleksiPesertaDidik.pertanyaanJurnal?.length > 0 ||
            rpp.refleksiGuruDanPesertaDidik.hasilTindakLanjut?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {rpp.refleksiGuruDanPesertaDidik.refleksiPesertaDidik.pertanyaanJurnal?.length > 0 && (
                <div className="border border-black p-3 bg-white space-y-1.5">
                  <h5 className="font-bold text-neutral-900">Jurnal Refleksi Murid</h5>
                  <ol className="list-decimal pl-5 space-y-1">
                    {rpp.refleksiGuruDanPesertaDidik.refleksiPesertaDidik.pertanyaanJurnal.map((q, i) => (
                      <li key={i}>
                        {q}
                        <span className="block text-neutral-400">........................................................</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {rpp.refleksiGuruDanPesertaDidik.hasilTindakLanjut?.length > 0 && (
                <div className="border border-black p-3 bg-white space-y-1.5">
                  <h5 className="font-bold text-neutral-900">Hasil dan Tindak Lanjut</h5>
                  <ReadableColumnPoints content={rpp.refleksiGuruDanPesertaDidik.hasilTindakLanjut} badgeStyle="number" badgeColor="neutral" className="space-y-1" />
                </div>
              )}
            </div>
          )}

          {parseRefleksi(rpp.bentukRefleksi).length > 0 && (
            <div className="border border-black p-3 bg-white space-y-2 text-xs">
              <h5 className="font-bold text-neutral-900">3. Bentuk Refleksi Pilihan Guru</h5>
              <ul className="list-disc pl-5 space-y-0.5">
                {parseRefleksi(rpp.bentukRefleksi).map((rf, i) => (
                  <li key={i}>
                    <strong>{rf.nama}</strong>
                    {rf.cara ? `: ${rf.cara}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Lembar Pengesahan Resmi di Atas Lampiran (Sesuai Regulasi dan Permintaan) */}
        {renderTandaTanganPengesahan(`${sebutanRpp} DEEP LEARNING: ${modul.judulMateri}`)}

        {/* LAMPIRAN-LAMPIRAN RESMI: Masuk ke Halaman Baru di Bawah Lembar Pengesahan */}
        <div className="space-y-6 pt-6 border-t-2 border-black page-break-before break-before-page">
          {renderLampiranContent(modul, index)}
        </div>
      </div>
    );
  };

  return (
    <div data-templat={templat === 'standar' ? undefined : templat} data-warna={warna ? '' : undefined} style={warna ? gayaWarna(warna) : undefined} className="rt-paper relative bg-white rounded-xl p-4 sm:p-8 md:p-10 mx-auto max-w-7xl border border-[#e5e0da] shadow-[0_6px_24px_rgba(0,0,0,0.05)] print-container overflow-hidden">
      {/* Background Watermark (hanya bila logo diisi; saat cetak diulang di setiap halaman) */}
      {watermarkUrl && (
        <div
          className="rt-watermark pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
          style={{ opacity: watermarkOpacity }}
          aria-hidden="true"
        >
          <img
            src={watermarkUrl}
            alt=""
            className="w-[550px] h-[550px] object-contain select-none max-w-none transform -rotate-12"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      <div className="relative z-10 space-y-10">
        {effectiveMode === 'penilaian_proses' && <PenilaianProses identity={identity} kop={renderKopSurat} judul={renderHeaderDokumen} />}
        {/* DOKUMEN 1: ALUR TUJUAN PEMBELAJARAN (ATP) */}
        {showAtp && (
          <section className="space-y-4">
            {renderKopSurat()}

            {renderHeaderDokumen('ALUR TUJUAN PEMBELAJARAN (ATP)')}

            {/* Identitas ATP Tabel - 2-Kolom Landscape dengan Titik Dua yang Selaras */}
            <div className="border border-black overflow-hidden rpp-box bg-white text-xs">
              <div className="rpp-id-grid grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-black">
                <div className="divide-y divide-neutral-200">
                  {idRow('Satuan Pendidikan', satuanPendidikan)}
                  {idRow('Program Keahlian', identity.programKeahlian)}
                  {idRow('Konsentrasi Keahlian', identity.konsentrasiKeahlian)}
                  {idRow('Mata Pelajaran', identity.mataPelajaran)}
                </div>

                <div className="divide-y divide-neutral-200">
                  {idRow('Fase / Kelas', faseKelas)}
                  {idRow('Semester', identity.semester)}
                  {idRow('Tahun Ajaran', identity.tahunPelajaran)}
                  {idRow('Guru Pengampu', identity.namaGuru)}
                </div>
              </div>
            </div>

            {/* Matriks Tabel ATP - Proposional untuk Kertas Landscape F4 */}
            <div className="atp-table-wrap rpp-table-wrap overflow-x-auto border-2 border-black rounded-xl bg-white shadow-[3px_3px_0px_#000]">
              <table className="atp-table w-full text-left text-[11px] border-collapse table-fixed min-w-[1100px]">
                <colgroup>
                  <col style={{ width: '6%' }} />
                  <col style={{ width: '9%' }} />
                  <col style={{ width: '13%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '15%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '5%' }} />
                  <col style={{ width: '16%' }} />
                </colgroup>
                <thead>
                  <tr className="bg-amber-200 border-b-2 border-black text-neutral-900 font-black">
                    <th className="p-2 border-r border-black text-center">Kode</th>
                    <th className="p-2 border-r border-black">Elemen</th>
                    <th className="p-2 border-r border-black">Capaian Pembelajaran (CP)</th>
                    <th className="p-2 border-r border-black">Lingkup Materi</th>
                    <th className="p-2 border-r border-black">Tujuan Pembelajaran (TP)</th>
                    <th className="p-2 border-r border-black">Alur Pembelajaran (ATP)</th>
                    <th className="p-2 border-r border-black">Dimensi Profil Lulusan</th>
                    <th className="p-2 border-r border-black text-center">JP</th>
                    <th className="p-2">Rencana Asesmen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/30">
                  {atpList.map((item, idx) => (
                    <tr key={item.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-amber-50/30'}>
                      <td className="p-2 border-r border-black font-mono font-bold text-center text-amber-900 align-top">
                        {item.kodeTp}
                      </td>
                      <td className="p-2 border-r border-black font-bold text-neutral-900 align-top">
                        {item.elemen}
                      </td>
                      <td className="p-2 border-r border-black text-neutral-700 leading-snug align-top">
                        <ReadableColumnPoints content={item.capaianPembelajaran} badgeColor="neutral" />
                      </td>
                      <td className="p-2 border-r border-black font-semibold text-neutral-800 align-top">
                        <ReadableColumnPoints content={item.lingkupMateri} badgeColor="neutral" />
                      </td>
                      <td className="p-2 border-r border-black text-neutral-900 leading-snug align-top">
                        <ReadableColumnPoints content={item.tujuanPembelajaran} badgeColor="amber" />
                      </td>
                      <td className="p-2 border-r border-black text-neutral-700 leading-snug align-top">
                        <ReadableColumnPoints content={item.alurTujuanPembelajaran} badgeColor="emerald" />
                      </td>
                      <td className="p-2 border-r border-black text-neutral-800 align-top">
                        <ul className="list-disc pl-4 space-y-0.5 break-words">
                          {item.profilPelajarPancasila.map((ppp, pIdx) => (
                            <li key={pIdx} className="leading-snug">{ppp}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="p-2 border-r border-black font-mono font-bold text-center align-top text-neutral-900">
                        {item.alokasiWaktuJp} JP
                      </td>
                      <td className="atp-asesmen-cell p-2 text-neutral-800 align-top">
                        <div className="space-y-2">
                          {[
                            {
                              key: 'diag',
                              label: 'Diagnostik',
                              text: item.asesmenRencana.diagnostik,
                              badge: 'bg-neutral-100 text-neutral-900 border-neutral-400',
                            },
                            {
                              key: 'form',
                              label: 'Formatif',
                              text: item.asesmenRencana.formatif,
                              badge: 'bg-amber-100 text-amber-950 border-amber-400',
                            },
                            {
                              key: 'sum',
                              label: 'Sumatif',
                              text: item.asesmenRencana.sumatif,
                              badge: 'bg-blue-100 text-blue-950 border-blue-400',
                            },
                          ].map((a) => (
                            <div key={a.key} className="atp-asesmen-item">
                              <span
                                className={`inline-block font-mono font-bold text-[9px] leading-none uppercase tracking-wide px-1.5 py-[3px] rounded border select-none print:border-black print:bg-neutral-100 print:text-black ${a.badge}`}
                              >
                                {a.label}
                              </span>
                              <p className="mt-1 text-[10.5px] leading-snug text-neutral-800 break-words">
                                {a.text || '-'}
                              </p>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Rangkaian Alur Linear */}
            <div className="dok-alur p-3 bg-emerald-50/70 border-2 border-black rounded-xl">
              <h5 className="font-extrabold text-xs uppercase tracking-wider text-emerald-950 mb-1.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Rangkaian Alur Linear Pembelajaran{terisi(identity.fase) ? ` (Fase ${identity.fase})` : ''}</span>
              </h5>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {atpList.map((item, i) => (
                  <React.Fragment key={item.id}>
                    <div className="dok-alur-kartu bg-white border-2 border-black rounded-lg px-2 py-1 shadow-[2px_2px_0px_#000]">
                      <span className="font-mono font-bold text-amber-800 mr-1">{item.kodeTp}</span>
                      <span className="font-medium text-neutral-800">{item.lingkupMateri}</span>
                    </div>
                    {i < atpList.length - 1 && (
                      <span className="font-black text-neutral-400">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Tanda Tangan Pengesahan di bawah Dokumen ATP */}
            {renderTandaTanganPengesahan('ALUR TUJUAN PEMBELAJARAN (ATP)')}
          </section>
        )}

        {/* DOKUMEN 2: RPP PENDEKATAN DEEP LEARNING (Unit Materi Terpilih) */}
        {showSingleRpp && selectedModul && (
          <section className="space-y-6">
            {renderRppDeepLearning(selectedModul, safeIndex, false)}
          </section>
        )}

        {/* DOKUMEN 3: LAMPIRAN & RUBRIK SAJA (Unit Materi Terpilih) */}
        {showLampiranOnly && selectedModul && (
          <section className="space-y-6">
            {renderKopSurat()}
            {renderLampiranContent(selectedModul, safeIndex)}
          </section>
        )}

        {/* DOKUMEN 3: SEMUA RPP TERPISAH BERURUTAN */}
        {showAllRpp && (
          <section className={`space-y-8 ${showAtp ? 'page-break-before pt-8 border-t-[3px] border-black' : ''}`}>
            {modulAjarList.map((modul, idx) => renderRppDeepLearning(modul, idx, true))}
          </section>
        )}
      </div>
    </div>
  );
};

export default PrintableDocument;
