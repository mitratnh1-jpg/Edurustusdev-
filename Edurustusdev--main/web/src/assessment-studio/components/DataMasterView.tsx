import { OPSI_BENTUK_TES, parseBentukTes } from '../utils/bentukTes';
import React, { useState, useEffect, useRef } from 'react';
import { DataMasterItem, DeepLearningDimension, LevelKognitif } from '../types';
import { Search, Plus, Trash2, Edit3, Check } from 'lucide-react';

interface DataMasterViewProps {
  masterList: DataMasterItem[];
  onUpdateMasterList: (newList: DataMasterItem[]) => void;
}

const levelOptions: LevelKognitif[] = ['L1 (LOTS)', 'L2 (MOTS)', 'L3 (HOTS)'];
const deepLearningOptions: DeepLearningDimension[] = ['Mindful Learning', 'Meaningful Learning', 'Joyful Learning'];
const kesukaranOptions: DataMasterItem['tingkatKesukaran'][] = ['Mudah', 'Sedang', 'HOTS / Sukar'];

const inputCls =
  'w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500';

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block">
    <span className="block text-sm font-bold text-slate-700 mb-1">{label}</span>
    {children}
  </label>
);

export const DataMasterView: React.FC<DataMasterViewProps> = ({ masterList, onUpdateMasterList }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedElemen, setSelectedElemen] = useState<string>('ALL');
  const [editingNo, setEditingNo] = useState<number | null>(null);
  const [buffer, setBuffer] = useState<Partial<DataMasterItem>>({});
  const editorRef = useRef<HTMLDivElement | null>(null);

  // Saran elemen diambil dari data yang ada, jadi cocok untuk semua mata pelajaran
  const elemenOptions = Array.from(new Set(masterList.map((m) => m.elemen).filter(Boolean)));

  const q = searchTerm.trim().toLowerCase();
  const filtered = masterList.filter((m) => {
    const cocokCari =
      !q ||
      m.materi.toLowerCase().includes(q) ||
      m.indikatorSoal.toLowerCase().includes(q) ||
      m.ipk.toLowerCase().includes(q) ||
      m.capaianPembelajaran.toLowerCase().includes(q) ||
      String(m.no) === q;
    const cocokElemen = selectedElemen === 'ALL' || m.elemen === selectedElemen;
    return cocokCari && cocokElemen;
  });

  useEffect(() => {
    if (editingNo !== null) editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [editingNo]);

  const startEdit = (item: DataMasterItem) => {
    setEditingNo(item.no);
    setBuffer({ ...item });
  };

  const cancelEdit = () => {
    setEditingNo(null);
    setBuffer({});
  };

  const saveEdit = () => {
    onUpdateMasterList(masterList.map((m) => (m.no === editingNo ? ({ ...m, ...buffer } as DataMasterItem) : m)));
    cancelEdit();
  };

  const addRow = () => {
    const nextNo = masterList.length > 0 ? Math.max(...masterList.map((m) => m.no)) + 1 : 1;
    const baru: DataMasterItem = {
      no: nextNo,
      elemen: masterList[masterList.length - 1]?.elemen || '',
      capaianPembelajaran: masterList[0]?.capaianPembelajaran || '',
      ipk: '',
      materi: '',
      indikatorSoal: '',
      bentukTes: 'Pilihan Ganda',
      levelKognitif: 'L2 (MOTS)',
      deepLearningDimension: 'Mindful Learning',
      tingkatKesukaran: 'Sedang',
    };
    setSearchTerm('');
    setSelectedElemen('ALL');
    onUpdateMasterList([...masterList, baru]);
    startEdit(baru);
  };

  const deleteRow = (no: number) => {
    if (!window.confirm(`Hapus baris No. ${no}?`)) return;
    onUpdateMasterList(masterList.filter((m) => m.no !== no).map((m, i) => ({ ...m, no: i + 1 })));
    if (editingNo === no) cancelEdit();
  };

  const renderEditor = (no: number) => (
    <div ref={editorRef} className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 space-y-3">
      <h3 className="font-black text-slate-900">Ubah Baris No. {no}</h3>

      <Field label="Elemen / Aspek">
        <input
          list="daftar-elemen"
          value={buffer.elemen || ''}
          onChange={(e) => setBuffer({ ...buffer, elemen: e.target.value })}
          className={inputCls}
          placeholder="Ketik atau pilih elemen"
        />
        <datalist id="daftar-elemen">
          {elemenOptions.map((e) => (
            <option key={e} value={e} />
          ))}
        </datalist>
      </Field>

      <Field label="Capaian Pembelajaran (CP)">
        <textarea rows={3} value={buffer.capaianPembelajaran || ''} onChange={(e) => setBuffer({ ...buffer, capaianPembelajaran: e.target.value })} className={inputCls} />
      </Field>
      <Field label="Tujuan / Indikator Pencapaian (IPK)">
        <textarea rows={2} value={buffer.ipk || ''} onChange={(e) => setBuffer({ ...buffer, ipk: e.target.value })} className={inputCls} />
      </Field>
      <Field label="Materi">
        <input value={buffer.materi || ''} onChange={(e) => setBuffer({ ...buffer, materi: e.target.value })} className={inputCls} />
      </Field>
      <Field label="Indikator Soal">
        <textarea rows={2} value={buffer.indikatorSoal || ''} onChange={(e) => setBuffer({ ...buffer, indikatorSoal: e.target.value })} className={inputCls} />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Bentuk Tes">
          <select value={parseBentukTes(buffer.bentukTes)[0] || ''} onChange={(e) => setBuffer({ ...buffer, bentukTes: e.target.value })} className={inputCls}>
            <option value="">— Pilih bentuk soal —</option>
            {OPSI_BENTUK_TES.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Level Kognitif">
          <select value={buffer.levelKognitif} onChange={(e) => setBuffer({ ...buffer, levelKognitif: e.target.value as LevelKognitif })} className={inputCls}>
            {levelOptions.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </Field>
        <Field label="Dimensi Deep Learning">
          <select value={buffer.deepLearningDimension} onChange={(e) => setBuffer({ ...buffer, deepLearningDimension: e.target.value as DeepLearningDimension })} className={inputCls}>
            {deepLearningOptions.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Tingkat Kesukaran">
          <select value={buffer.tingkatKesukaran} onChange={(e) => setBuffer({ ...buffer, tingkatKesukaran: e.target.value as DataMasterItem['tingkatKesukaran'] })} className={inputCls}>
            {kesukaranOptions.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </Field>
      </div>

      <div className="flex gap-2 justify-end pt-1">
        <button onClick={cancelEdit} className="px-4 py-2.5 bg-white border border-slate-300 text-slate-700 font-bold text-sm rounded-xl min-h-11">
          Batal
        </button>
        <button onClick={saveEdit} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl flex items-center gap-1.5 min-h-11">
          <Check className="w-4 h-4" />
          <span>Simpan</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-slate-900">2. Data Master</h1>
          <p className="text-sm text-slate-600">
            Capaian pembelajaran, materi, dan indikator untuk setiap nomor soal ({masterList.length} baris).
          </p>
        </div>
        <button onClick={addRow} className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 min-h-11">
          <Plus className="w-4 h-4" />
          <span>Tambah Baris</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Cari materi, indikator, atau nomor"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`${inputCls} pl-9`}
          />
        </div>
        <select value={selectedElemen} onChange={(e) => setSelectedElemen(e.target.value)} className={`${inputCls} sm:w-60`} aria-label="Filter elemen">
          <option value="ALL">Semua elemen</option>
          {elemenOptions.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      <p className="text-xs text-slate-500">Menampilkan {filtered.length} dari {masterList.length} baris</p>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-sm text-slate-500">
            Tidak ada baris yang cocok.
          </div>
        )}
        {filtered.map((item) =>
          editingNo === item.no ? (
            <React.Fragment key={item.no}>{renderEditor(item.no)}</React.Fragment>
          ) : (
            <article key={item.no} className="bg-white border border-line rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-lg bg-sky-100 text-sky-800 font-black flex items-center justify-center shrink-0">
                  {item.no}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 leading-snug">{item.materi || <em className="text-slate-400">Materi belum diisi</em>}</h3>
                  <p className="text-sm text-slate-600 mt-1 leading-snug">{item.indikatorSoal || <em className="text-slate-400">Indikator belum diisi</em>}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2 text-xs font-semibold">
                    {item.elemen && <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">{item.elemen}</span>}
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">{item.levelKognitif}</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">{item.deepLearningDimension}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 justify-end mt-3 pt-3 border-t border-slate-100">
                <button onClick={() => startEdit(item)} className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-sm rounded-lg flex items-center gap-1.5 min-h-10">
                  <Edit3 className="w-4 h-4" />
                  <span>Edit</span>
                </button>
                <button onClick={() => deleteRow(item.no)} className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-sm rounded-lg flex items-center gap-1.5 min-h-10">
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus</span>
                </button>
              </div>
            </article>
          )
        )}
      </div>
    </div>
  );
};
