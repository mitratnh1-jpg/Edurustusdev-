import React, { useEffect, useState } from 'react';
import { Eye, Printer } from 'lucide-react';
import { PrintableDocument } from '../../rpp/components/PrintableDocument';
import { UnitPicker } from '../UnitPicker';
import { StepNav } from '../StepNav';
import { StepHero } from './StepHero';
import type { Workspace } from '../useWorkspace';
import { clearPageRule, setPageRule } from '../pageRule';
import { PilihNamaDokumen } from '../PilihNamaDokumen';
import { PilihTemplatCetak } from '../PilihTemplatCetak';
import { cetakAndroid, isApp } from '../../../lib/appMode';
import { bacaTemplat, bacaWarna, paletWarna, simpanTemplat, simpanWarna, type TemplatCetak, type WarnaCetak } from '../../rpp/utils/templatCetak';
import { bacaNama, simpanNama, type PilihanNama } from '../../rpp/utils/namaDokumen';
import { modePro } from '../TautanMurid';

type Mode = Workspace['documentMode'];

/** Ukuran kertas cetak. Lanskap = bawaan F4. Potret dan A4 untuk printer/PDF yang tidak punya F4. */
type Kertas = 'f4-landscape' | 'f4-portrait' | 'a4-landscape' | 'a4-portrait';

const KERTAS: { id: Kertas; label: string; size: string; margin: string; nama: string }[] = [
  { id: 'f4-landscape', label: 'F4 Lanskap', size: '330mm 215mm', margin: '8mm 12mm', nama: 'Folio / F4, Lanskap' },
  { id: 'f4-portrait', label: 'F4 Potret', size: '215mm 330mm', margin: '10mm 12mm', nama: 'Folio / F4, Potret' },
  { id: 'a4-landscape', label: 'A4 Lanskap', size: '297mm 210mm', margin: '8mm 12mm', nama: 'A4, Lanskap' },
  { id: 'a4-portrait', label: 'A4 Potret', size: '210mm 297mm', margin: '10mm 12mm', nama: 'A4, Potret' },
];

const KUNCI_KERTAS = 'rpp-generator:v1:kertas';

const bacaKertas = (): Kertas => {
  try {
    const v = window.localStorage.getItem(KUNCI_KERTAS) as Kertas | null;
    if (v && KERTAS.some((k) => k.id === v)) return v;
  } catch {
    /* penyimpanan diblokir: pakai bawaan */
  }
  return 'f4-landscape';
};

const PILIHAN: { id: Mode; judul: string; deskripsi: string; perUnit: boolean }[] = [
  { id: 'atp_only', judul: 'ATP', deskripsi: 'Alur Tujuan Pembelajaran saja.', perUnit: false },
  { id: 'modul_selected', judul: 'RPP + Lampiran', deskripsi: 'RPP lengkap, lembar pengesahan, dan Lampiran 1-4 untuk satu unit.', perUnit: true },
  { id: 'lampiran_selected', judul: 'Lampiran saja', deskripsi: 'Hanya Lampiran 1-4 untuk satu unit.', perUnit: true },
  { id: 'modul_all', judul: 'Semua RPP', deskripsi: 'RPP lengkap seluruh unit, berurutan.', perUnit: false },
  { id: 'both_separate', judul: 'ATP + Semua RPP', deskripsi: 'ATP diikuti RPP seluruh unit dalam satu cetakan.', perUnit: false },
  { id: 'penilaian_proses', judul: 'Penilaian Proses', deskripsi: 'Empat lembar untuk satu semester: refleksi diri guru, penilaian sesama guru, penilaian kepala sekolah, dan survei murid.', perUnit: false },
];

/** Langkah 4: satu-satunya halaman untuk preview dan cetak. */
export const CetakStep: React.FC<{ ws: Workspace }> = ({ ws }) => {
  const pilihan = PILIHAN.find((p) => p.id === ws.documentMode) ?? PILIHAN[1];
  const [kertas, setKertas] = useState<Kertas>(bacaKertas);
  const [templat, setTemplat] = useState<TemplatCetak>(bacaTemplat);
  const pilihTemplat = (id: TemplatCetak) => {
    setTemplat(id);
    simpanTemplat(id);
  };
  const [nama, setNama] = useState<PilihanNama>(bacaNama);
  const pilihNama = (p: PilihanNama) => {
    setNama(p);
    simpanNama(p);
  };
  const pro = modePro();
  const [warna, setWarna] = useState<WarnaCetak>(bacaWarna);
  const pilihWarna = (id: WarnaCetak) => {
    setWarna(id);
    simpanWarna(id);
  };
  const app = isApp();
  const android = cetakAndroid();
  const kertasAktif = KERTAS.find((k) => k.id === kertas) ?? KERTAS[0];

  // Ukuran kertas dipasang lewat @page; atribut data-paper dipakai CSS untuk menyesuaikan huruf dan tabel
  useEffect(() => {
    document.documentElement.setAttribute('data-paper', android ? 'android' : kertas);
    if (android) return () => document.documentElement.removeAttribute('data-paper');
    try {
      window.localStorage.setItem(KUNCI_KERTAS, kertas);
    } catch {
      /* abaikan */
    }
    return () => document.documentElement.removeAttribute('data-paper');
  }, [kertas]);

  // @page dipasang lewat CSSOM (bukan <style>) agar lolos CSP situs
  useEffect(() => {
    const k = KERTAS.find((x) => x.id === kertas) ?? KERTAS[0];
    if (android) setPageRule('auto', 'portrait', '10mm 12mm');
    else setPageRule(k.size, k.id.endsWith('landscape') ? 'landscape' : 'portrait', k.margin);
    return clearPageRule;
  }, [kertas]);
  const unitNo = ws.safeModulIndex + 1;

  const labelCetak = pilihan.perUnit ? `Cetak ${pilihan.judul} Unit ${unitNo}` : `Cetak ${pilihan.judul}`;

  if (ws.units.length === 0) {
    return (
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <div className="rt-card p-6 text-center space-y-3">
          <h2 className="font-semibold text-xl">Belum ada dokumen untuk dicetak</h2>
          <p className="text-sm text-neutral-600">Isi identitas dan unggah Excel ATP dan RPP di Langkah 1 terlebih dahulu.</p>
          <button type="button" onClick={() => ws.goToStep('atp')} className="rt-btn rt-btn-primary">
            Ke Langkah 1: ATP
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-5 space-y-5">
        <StepHero langkah="Langkah 4 dari 4 · Preview & Cetak" judul="Periksa dokumen, lalu cetak">
          Pilih dokumen yang ingin dicetak, periksa tampilannya di bawah, lalu tekan tombol cetak {app ? 'di atas dokumen' : 'di bilah bawah'}.
          Semua pengaturan cetak ada di halaman ini.
        </StepHero>

        {/* Pengaturan cetak */}
        <section className="rt-card no-print p-4 space-y-4" aria-label="Pengaturan cetak">
          <div className="space-y-2">
            <span className="rt-label block">1 · Dokumen</span>
            <div role="group" aria-label="Pilih dokumen" className="flex flex-wrap gap-2">
              {PILIHAN.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={ws.documentMode === p.id}
                  onClick={() => ws.setDocumentMode(p.id)}
                  className="rt-tab"
                >
                  {p.judul}
                </button>
              ))}
            </div>
            <p className="text-xs text-neutral-600">{pilihan.deskripsi}</p>
            {pilihan.id !== 'atp_only' && pilihan.id !== 'penilaian_proses' && <PilihNamaDokumen nilai={nama} onPilih={pilihNama} />}
          </div>

          {pilihan.perUnit && (
            <div className="space-y-2">
              <span className="rt-label block">2 · Unit</span>
              <UnitPicker
                units={ws.units}
                activeIndex={ws.safeModulIndex}
                onSelect={(i) => ws.setSelectedModulIndex(i)}
              />
            </div>
          )}

          <div className="space-y-2 pt-3 border-t border-[#e5e0da]">
            <span className="rt-label block">3 · Templat</span>
            <PilihTemplatCetak nilai={templat} onPilih={pilihTemplat} {...(pro && { warna, onWarna: pilihWarna })} />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-3 border-t border-[#e5e0da]">
            <label className="flex items-center gap-3 text-xs text-neutral-700">
              <span className="rt-label">Watermark {Math.round(ws.watermarkOpacity * 100)}%</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={ws.watermarkOpacity}
                onChange={(e) => ws.setWatermarkOpacity(Number(e.target.value))}
                className="w-32 accent-[#0369A1]"
                aria-label="Kepekatan watermark"
              />
            </label>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#e5e0da]">
            <span className="rt-label block">4 · Kop surat</span>
            <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer w-fit">
              <input
                type="checkbox"
                checked={!!ws.identity.tanpaKop}
                onChange={(e) => ws.handleSaveIdentity({ ...ws.identity, tanpaKop: e.target.checked })}
                className="w-4 h-4 accent-[#0369A1]"
              />
              <span>Cetak tanpa kop surat (garis kop ikut hilang)</span>
            </label>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#e5e0da]">
            <span className="rt-label block">5 · Ukuran kertas</span>
            {android ? (
              <p className="text-xs text-neutral-600">
                Dokumen otomatis menyesuaikan kertas dan orientasi yang dipilih di jendela cetak. ATP paling nyaman dibaca dalam orientasi lanskap.
              </p>
            ) : (
              <>
                <div role="group" aria-label="Ukuran kertas" className="flex flex-wrap gap-2">
                  {KERTAS.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      aria-pressed={kertas === k.id}
                      onClick={() => setKertas(k.id)}
                      className="rt-tab"
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-neutral-600">
                  Dicetak sebagai {kertasAktif.nama} ({kertasAktif.size.replace(' ', ' × ')}). Di jendela cetak, pilih ukuran kertas yang sama.
                </p>
              </>
            )}
          </div>

          <details className="rounded-lg bg-[#f8f6f3] border border-[#e5e0da] px-3 py-2 text-xs text-neutral-700">
            <summary className="cursor-pointer font-medium text-neutral-900">Cara mengatur kertas di jendela cetak</summary>
            <ol className="list-decimal pl-5 mt-2 space-y-1 leading-relaxed">
              <li>{app ? 'Tekan tombol cetak di atas dokumen.' : 'Tekan tombol cetak di bawah (atau Ctrl + P).'}</li>
              <li>Tujuan: pilih printer, atau <b>Simpan sebagai PDF</b>.</li>
              {android ? (
                <li>Buka panah ke bawah di bagian atas, lalu pilih ukuran kertas dan orientasi. Dokumen menyesuaikan sendiri.</li>
              ) : (
                <>
                  <li>Tata letak (orientasi): samakan dengan pilihan di atas, <b>{kertas.endsWith('landscape') ? 'Lanskap' : 'Potret'}</b>.</li>
                  <li>
                    Ukuran kertas: <b>{kertas.startsWith('f4') ? 'Folio / F4' : 'A4'}</b>.
                    {kertas.startsWith('f4') ? ' Jika tidak ada, pilih Legal.' : ''}
                  </li>
                </>
              )}
              <li>Aktifkan <b>Grafik latar belakang</b> agar warna templat, watermark, dan garis tercetak.</li>
            </ol>
          </details>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <span className="flex items-center gap-2">
            <Eye className="w-4 h-4 shrink-0 text-[#0369A1]" />
            <span className="rt-label">Preview · tampilan sama dengan hasil cetak</span>
          </span>
          {app && (
            <button type="button" onClick={() => window.print()} className="rt-btn rt-btn-primary">
              {labelCetak}
              <Printer className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="rt-preview-scroll">
        <PrintableDocument
          identity={ws.identity}
          atpList={ws.currentAtpList}
          modulAjarList={ws.currentModulAjarList}
          selectedModulIndex={ws.safeModulIndex}
          documentMode={ws.documentMode}
          watermarkOpacity={ws.watermarkOpacity}
          templat={templat}
          nama={nama}
          warna={pro ? paletWarna(warna) : null}
        />
        </div>
      </main>

      <StepNav
        hint="Periksa preview di atas. Ada yang perlu diubah? Kembali ke Langkah 2 (RPP) atau Langkah 3 (Materi, opsional)."
        backLabel="Kembali ke RPP"
        onBack={() => ws.goToStep('rpp')}
        nextLabel={app ? undefined : labelCetak}
        nextIcon={<Printer className="w-4 h-4" />}
        onNext={() => window.print()}
      />
    </div>
  );
};
