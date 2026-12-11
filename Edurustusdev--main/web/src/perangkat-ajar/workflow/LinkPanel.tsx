import React, { useState } from 'react';
import { Link2, ExternalLink, X } from 'lucide-react';
import { normalizeUrl, readLinks } from './bridge';
import type { MateriLinks, WorkflowUnit } from './types';

interface LinkPanelProps {
  unit: WorkflowUnit;
  onSave: (index: number, links: MateriLinks) => void;
}

const inputCls =
  'rt-input';

/**
 * Panel keluaran Langkah 3 (Materi, opsional). Guru menempelkan tautan slide materi yang sudah
 * dibuat dari prompt; tombol simpan menuliskannya ke Lampiran 1 (Materi) dan Lampiran 2 (LKPD) RPP unit ini.
 *
 * Komponen ini di-remount (lewat `key`) setiap kali tautan tersimpan berubah, sehingga isian
 * selalu mengikuti kondisi RPP terbaru tanpa efek samping.
 */
export const LinkPanel: React.FC<LinkPanelProps> = ({ unit, onSave }) => {
  const saved = readLinks(unit.modul);
  const [draft, setDraft] = useState<MateriLinks>(saved);

  const set = <K extends keyof MateriLinks>(k: K, v: string) => setDraft((d) => ({ ...d, [k]: v }));

  const materiUrl = draft.tautanMateri.trim();
  const lkpdUrl = draft.tautanLkpd.trim();
  const materiInvalid = materiUrl !== '' && normalizeUrl(materiUrl) === null;
  const lkpdInvalid = lkpdUrl !== '' && normalizeUrl(lkpdUrl) === null;
  const hasError = materiInvalid || lkpdInvalid;

  const dirty =
    draft.tautanMateri !== saved.tautanMateri ||
    draft.tautanLkpd !== saved.tautanLkpd;

  const linked = !!saved.tautanMateri.trim();

  const handleSave = () => {
    if (hasError) return;
    const tautanMateri = normalizeUrl(materiUrl) ?? '';
    const tautanLkpd = normalizeUrl(lkpdUrl) ?? '';
    onSave(unit.index, {
      tautanMateri,
      embedMateri: '',
      tautanLkpd,
      embedLkpd: '',
    });
  };

  const handleClear = () => {
    onSave(unit.index, { tautanMateri: '', embedMateri: '', tautanLkpd: '', embedLkpd: '' });
  };

  return (
    <section
      aria-labelledby="link-panel-title"
      className="rt-card overflow-hidden no-print"
    >
      <div className="bg-[#080B14] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
            <Link2 className="w-5 h-5 text-[#38BDF8]" />
          </div>
          <div>
            <h3 id="link-panel-title" className="font-semibold text-base text-white leading-tight">
              Hubungkan hasil materi ke RPP — Unit {unit.nomor}
            </h3>
            <p className="text-[11px] text-neutral-400">
              Tautan ini akan muncul otomatis di Lampiran RPP unit ini.
            </p>
          </div>
        </div>
        <span
          className={`rt-pill ${linked ? '!bg-[#e6f4fb] !border-[#38BDF8] !text-[#0369A1]' : ''}`}
        >
          {linked ? 'Terhubung ke RPP' : 'Belum terhubung'}
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <ol className="text-xs text-neutral-700 font-medium space-y-1 list-decimal pl-5">
          <li>Salin prompt induk di atas, tempel ke AI pilihan Anda, lalu minta hasilnya berupa satu blok HTML siap tempel.</li>
          <li>
            Terbitkan hasilnya sampai mendapat tautan (untuk Blogger, ikuti panduan di bagian atas halaman; GitHub
            Pages atau Cloudflare Pages juga bisa).
          </li>
          <li>Tempel tautannya di bawah ini, lalu simpan.</li>
        </ol>

        {/* Lampiran 1: Materi */}
        <div className="space-y-1.5">
          <label htmlFor="tautan-materi" className="text-xs font-black text-neutral-900 flex items-center gap-1.5">
            Tautan slide materi <span className="font-mono text-[10px] text-neutral-500">(Lampiran 1)</span>
          </label>
          <input
            id="tautan-materi"
            type="url"
            inputMode="url"
            className={`${inputCls} ${materiInvalid ? 'border-red-600 bg-red-50' : ''}`}
            placeholder="https://contoh.com/materi-unit-1.html"
            value={draft.tautanMateri}
            onChange={(e) => set('tautanMateri', e.target.value)}
            aria-invalid={materiInvalid}
            aria-describedby={materiInvalid ? 'tautan-materi-err' : undefined}
          />
          {materiInvalid && (
            <p id="tautan-materi-err" className="text-[11px] font-bold text-red-700">
              Tautan tidak valid. Gunakan alamat yang diawali http:// atau https://.
            </p>
          )}
        </div>

        {/* Lampiran 2: LKPD / Kuis */}
        <div className="space-y-1.5">
          <label htmlFor="tautan-lkpd" className="text-xs font-black text-neutral-900 flex items-center gap-1.5">
            Tautan LKPD / kuis <span className="font-mono text-[10px] text-neutral-500">(Lampiran 2, opsional)</span>
          </label>
          <input
            id="tautan-lkpd"
            type="url"
            inputMode="url"
            className={`${inputCls} ${lkpdInvalid ? 'border-red-600 bg-red-50' : ''}`}
            placeholder="Kosongkan bila LKPD tidak diubah"
            value={draft.tautanLkpd}
            onChange={(e) => set('tautanLkpd', e.target.value)}
            aria-invalid={lkpdInvalid}
            aria-describedby={lkpdInvalid ? 'tautan-lkpd-err' : undefined}
          />
          {lkpdInvalid && (
            <p id="tautan-lkpd-err" className="text-[11px] font-bold text-red-700">
              Tautan tidak valid. Gunakan alamat yang diawali http:// atau https://.
            </p>
          )}
        </div>

        <p className="text-[11px] text-neutral-600">
          Foto untuk Lampiran 1-3 (tangkapan layar materi, LKPD, atau rubrik) diunggah di Langkah 2 (RPP), bagian
          Media Lampiran, atau lewat Editor RPP. Foto disimpan di peramban ini dan ikut dicetak.
        </p>

        {linked && saved.tautanMateri && (
          <a
            href={saved.tautanMateri}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0369A1] hover:text-[#0284C7] underline break-all"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            Buka materi yang tersimpan
          </a>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSave}
            disabled={hasError || !dirty}
            className="rt-btn rt-btn-primary"
          >
            <Link2 className="w-4 h-4" />
            Simpan &amp; hubungkan ke RPP
          </button>

          {linked && (
            <button
              type="button"
              onClick={handleClear}
              className="rt-btn rt-btn-danger"
            >
              <X className="w-4 h-4" />
              Lepas tautan materi
            </button>
          )}

        </div>
      </div>
    </section>
  );
};
