import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  HelpCircle,
  ClipboardCheck,
  X,
} from 'lucide-react';
import { Student, AttendanceRecord, GradeRecord, ClassRoom, RiskLevel, RiskPrediction, ActiveTab } from '../types';
import { computeRiskScore } from '../services/riskScoringService';
import { useSimpanForm } from '../hooks/useSimpanForm';

const PILIHAN: ('Semua' | RiskLevel)[] = ['Semua', 'Tinggi', 'Sedang', 'Rendah', 'Aman', 'Belum ada data'];
const WARNA: Record<RiskLevel, string> = {
  Tinggi: 'bg-[#fee2e2] text-rose-950',
  Sedang: 'bg-[#fef9c3] text-amber-950',
  Rendah: 'bg-[#e0f2fe] text-sky-950',
  Aman: 'bg-[#dcfce7] text-slate-900',
  'Belum ada data': 'bg-[#f4f1ee] text-slate-700',
};
const rata = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : '-');

interface RiskScoringViewProps {
  activeClass?: ClassRoom | null;
  students: Student[];
  attendanceRecords: AttendanceRecord[];
  grades: GradeRecord[];
  onApplyDescriptionsToGrades: (descriptionsMap: Map<string, string>) => unknown;
  onNavigateTab: (tab: ActiveTab) => void;
}

export const RiskScoringView: React.FC<RiskScoringViewProps> = ({
  activeClass,
  students,
  attendanceRecords,
  grades,
  onApplyDescriptionsToGrades,
  onNavigateTab,
}) => {
  const [filterRisk, setFilterRisk] = useState<'Semua' | RiskLevel>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const { sibuk, simpan } = useSimpanForm(() => undefined);
  const [showFormulaModal, setShowFormulaModal] = useState(false);

  // Map of studentId -> GradeRecord
  const gradesMap = useMemo(() => {
    const map = new Map<string, GradeRecord>();
    grades.forEach((g) => map.set(g.studentId, g));
    return map;
  }, [grades]);

  const classStudents = useMemo(() => {
    if (!activeClass) return [];
    return students.filter((s) => s.classId === activeClass.id);
  }, [students, activeClass?.id]);

  // Compute predictions for class students
  const predictions: RiskPrediction[] = useMemo(() => {
    if (!activeClass) return [];
    return classStudents.map((std) => {
      const g = gradesMap.get(std.id);
      return computeRiskScore(std, activeClass, attendanceRecords, g);
    });
  }, [classStudents, activeClass, attendanceRecords, gradesMap]);

  const riskStats = useMemo(() => {
    const hitung = (l: RiskLevel) => predictions.filter((p) => p.riskLevel === l).length;
    return {
      tinggi: hitung('Tinggi'),
      sedang: hitung('Sedang'),
      nilai: predictions.map((p) => p.nilai).filter((v): v is number => v !== null),
      kehadiran: predictions.map((p) => p.kehadiran).filter((v): v is number => v !== null),
    };
  }, [predictions]);

  // Filtered predictions
  const filteredPredictions = useMemo(() => {
    return [...predictions].sort((a, b) => b.riskScore - a.riskScore).filter((p) => {
      const matchRisk = filterRisk === 'Semua' || p.riskLevel === filterRisk;
      const matchSearch =
        searchQuery.trim() === '' ||
        p.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.nisn.includes(searchQuery);

      return matchRisk && matchSearch;
    });
  }, [predictions, filterRisk, searchQuery]);

  if (!activeClass) {
    return (
      <div className="p-6 rounded-2xl border border-[#e5e0da] bg-white font-bold">
        Pilih kelas terlebih dahulu.
      </div>
    );
  }
  const handleApplyAllDescriptions = () => {
    const map = new Map<string, string>();
    predictions.forEach((p) => {
      if (p.autoReportDescription) map.set(p.studentId, p.autoReportDescription);
    });
    void simpan(() => onApplyDescriptionsToGrades(map));
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#e5e0da] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#e0f2fe] border border-[#e5e0da] shadow-sm flex items-center justify-center shrink-0">
              <Users className="w-6 h-6 text-sky-950" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-600 mb-1">{activeClass.nama}</p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Murid perlu perhatian</h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 max-w-2xl font-medium">
                Membantu melihat murid yang mungkin perlu didampingi, dari nilai dan presensi yang sudah diisi. Ini bahan pertimbangan, keputusan tetap di tangan guru.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleApplyAllDescriptions}
              disabled={sibuk}
              className="px-3.5 py-2 rounded-2xl bg-[#0369a1] hover:bg-[#075985] text-white border border-[#e5e0da] shadow-sm text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
            >
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              <span>{sibuk ? 'Menyimpan...' : 'Isi catatan rapor'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowFormulaModal(true)}
              className="px-3 py-2 rounded-2xl bg-white hover:bg-[#f4f1ee] text-slate-900 border border-[#e5e0da] shadow-sm text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
              <span>Cara menghitung</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100">
          {[
            { judul: 'Perhatian tinggi', isi: `${riskStats.tinggi} murid`, ket: 'dampingi lebih dulu', warna: 'bg-[#fee2e2] text-rose-950' },
            { judul: 'Perhatian sedang', isi: `${riskStats.sedang} murid`, ket: 'pantau berkala', warna: 'bg-[#fef9c3] text-amber-950' },
            { judul: 'Rata-rata nilai akhir', isi: rata(riskStats.nilai), ket: `dari ${riskStats.nilai.length} murid yang dinilai`, warna: 'bg-[#e0f2fe] text-sky-950' },
            { judul: 'Rata-rata kehadiran', isi: riskStats.kehadiran.length ? `${rata(riskStats.kehadiran)}%` : '-', ket: `dari ${riskStats.kehadiran.length} murid yang dipresensi`, warna: 'bg-[#dcfce7] text-slate-900' },
          ].map((k) => (
            <div key={k.judul} className={`${k.warna} rounded-2xl p-3.5 border border-[#e5e0da] shadow-sm min-w-0`}>
              <span className="text-[11px] font-bold">{k.judul}</span>
              <p className="text-xl sm:text-2xl font-bold font-mono mt-0.5 break-words">{k.isi}</p>
              <span className="text-[11px] font-medium">{k.ket}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#e5e0da] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-slate-800 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-indigo-700" />
            Tingkat perhatian:
          </span>
          {PILIHAN.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={filterRisk === r}
              onClick={() => setFilterRisk(r)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer border border-[#e5e0da] ${
                filterRisk === r
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white hover:bg-[#f4f1ee] text-slate-700'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari murid atau NISN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-2xl bg-[#f4f1ee] border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:bg-white "
          />
        </div>
      </div>

      {/* Student Risk Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPredictions.length === 0 && (
          <p className="md:col-span-2 lg:col-span-3 bg-white rounded-2xl p-6 border border-[#e5e0da] text-sm font-medium text-slate-700 text-center">
            {predictions.length === 0 ? 'Kelas ini belum punya murid.' : 'Tidak ada murid yang cocok dengan pilihan ini.'}
          </p>
        )}
        {filteredPredictions.map((pred) => {
          return (
            <div
              key={pred.studentId}
              className="bg-white rounded-2xl p-4.5 border border-[#e5e0da] shadow-sm hover:-translate-y-0.5 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 leading-tight">
                      {pred.studentName}
                    </h3>
                    <p className="text-[10px] text-slate-600 font-mono mt-0.5 font-medium">
                      NISN: {pred.nisn || 'belum diisi'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-[#e5e0da] shadow-sm ${WARNA[pred.riskLevel]} shrink-0`}
                  >
                    {pred.riskLevel}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2 my-3 text-xs bg-[#f4f1ee] p-2.5 rounded-2xl border border-[#e5e0da]">
                  <div>
                    <dt className="text-[11px] text-slate-600 font-bold">Nilai akhir</dt>
                    <dd className="text-xl font-bold text-slate-950 font-mono">{pred.nilai ?? '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-600 font-bold">Kehadiran</dt>
                    <dd className="text-xl font-bold text-slate-950 font-mono">{pred.kehadiran === null ? '-' : `${pred.kehadiran}%`}</dd>
                  </div>
                </dl>

                {pred.keyFactors.length > 0 && (
                  <ul className="space-y-1 mb-3 list-disc pl-4">
                    {pred.keyFactors.map((f) => (
                      <li key={f} className="text-[11px] text-slate-700 leading-snug font-medium">{f}</li>
                    ))}
                  </ul>
                )}

                {/* Actionable recommendation */}
                <div className="bg-[#f4f1ee] p-2.5 rounded-2xl border border-[#e5e0da] text-[11px] text-slate-900 mb-3">
                  <span className="font-bold block mb-0.5">Saran</span>
                  <p className="leading-relaxed font-medium">{pred.suggestedAction}</p>
                </div>
              </div>

              {pred.autoReportDescription && (
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-700 block mb-1">
                  Contoh catatan rapor
                </span>
                <p className="text-[11px] text-slate-700 italic bg-[#f4f1ee] p-2 rounded-xl border border-[#e5e0da] leading-relaxed font-medium">
                  {pred.autoReportDescription}
                </p>
              </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Formula Modal */}
      {showFormulaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="hitung-judul">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl border border-[#e5e0da] space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 id="hitung-judul" className="font-bold text-base text-slate-900">Cara menghitung</h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowFormulaModal(false)}
                className="p-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              Setiap murid diberi angka 0 sampai 100. Semakin besar, semakin perlu diperhatikan.
            </p>
            <ul className="text-sm text-slate-700 leading-relaxed list-disc pl-5 space-y-1">
              <li>Nilai akhir di bawah KKM ({activeClass.kkm || 75}): mulai 35, bertambah 1,5 untuk setiap angka kekurangan, paling banyak 70.</li>
              <li>Alpa: dihitung dari bagian pertemuan yang alpa, paling banyak 60. Satu alpa dari 20 pertemuan bernilai 10.</li>
              <li>Sakit dan izin: baru dihitung bila lebih dari 10% pertemuan, paling banyak 15.</li>
              <li>Nilai formatif yang turun lebih dari 10 angka: paling banyak 10.</li>
            </ul>
            <p className="text-sm text-slate-700 leading-relaxed">
              Tinggi mulai 60, sedang mulai 35, rendah mulai 15. Hadir dan dispensasi dihitung masuk. Murid tanpa nilai dan tanpa presensi tidak diberi angka.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
