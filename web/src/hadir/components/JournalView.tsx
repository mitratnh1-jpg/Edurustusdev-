import React, { useState, useMemo } from 'react';
import { JournalEntry, ClassRoom, TeacherProfile, PrintConfig } from '../types';
import { PrintableDocument } from './PrintableDocument';
import { JournalHeaderCard } from './journal/JournalHeaderCard';
import { JournalSummaryCards } from './journal/JournalSummaryCards';
import { JournalFilters } from './journal/JournalFilters';
import { JournalTable } from './journal/JournalTable';
import { NewJournalModal } from './journal/NewJournalModal';
import { EditJournalModal } from './journal/EditJournalModal';
import { buildJournalSheets } from './journal/journalExport';
import { useUnduhExcel } from '../hooks/useUnduhExcel';

interface JournalViewProps {
  journals: JournalEntry[];
  classes: ClassRoom[];
  teacher: TeacherProfile;
  onAddJournal: (entry: Omit<JournalEntry, 'id'>) => unknown;
  onUpdateJournal?: (entry: JournalEntry) => unknown;
  onDeleteJournal?: (id: string) => unknown;
  onSaveToCloud: () => void;
  schoolName: string;
  onSyncAttendance?: () => void;
  printConfig?: PrintConfig;
}

export const JournalView: React.FC<JournalViewProps> = ({
  journals,
  classes,
  teacher,
  onAddJournal,
  onUpdateJournal,
  onDeleteJournal,
  onSaveToCloud,
  schoolName,
  onSyncAttendance,
  printConfig,
}) => {
  const unduh = useUnduhExcel();
  const [filterClass, setFilterClass] = useState('Semua');
  const [filterMonth, setFilterMonth] = useState('Semua');
  const [filterSemester, setFilterSemester] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJournal, setEditingJournal] = useState<JournalEntry | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);

  const kelasDipilih = classes.find((c) => c.id === filterClass) ?? null;
  const pilihanBulan = useMemo(
    () => [...new Set(journals.map((j) => (j.tanggal || '').slice(0, 7)).filter((b) => /^\d{4}-\d{2}$/.test(b)))].sort().reverse(),
    [journals]
  );
  const pilihanSemester = useMemo(
    () => [...new Set(journals.map((j) => (j.semester || '').trim()).filter(Boolean))].sort().reverse(),
    [journals]
  );

  const filteredJournals = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return journals.filter((j) => {
      const matchClass = filterClass === 'Semua' || (j.classId ? j.classId === filterClass : j.className === kelasDipilih?.nama);
      const matchMonth = filterMonth === 'Semua' || (j.tanggal || '').startsWith(filterMonth);
      const matchSemester = filterSemester === 'Semua' || (j.semester || '').trim() === filterSemester;
      const matchSearch =
        searchQuery.trim() === '' ||
        j.materiKegiatan.toLowerCase().includes(q) ||
        j.className.toLowerCase().includes(q) ||
        String(j.pertemuanKe).toLowerCase().includes(q) ||
        `ke-${j.pertemuanKe}`.toLowerCase().includes(q);

      return matchClass && matchMonth && matchSemester && matchSearch;
    });
  }, [journals, filterClass, kelasDipilih?.nama, filterMonth, filterSemester, searchQuery]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <JournalHeaderCard
        schoolName={schoolName}
        filterClass={kelasDipilih?.nama ?? 'Semua'}
        onSaveToCloud={onSaveToCloud}
        onSyncAttendance={onSyncAttendance}
        onCreate={() => setIsModalOpen(true)}
        onExportCsv={() => unduh(`Agenda_Mengajar_${teacher.handle || 'Guru'}`, buildJournalSheets(filteredJournals))}
        onPrint={() => setShowPrintModal(true)}
      >
        <JournalSummaryCards filteredJournals={filteredJournals} />
        <JournalFilters
          classes={classes}
          filterClass={filterClass}
          onFilterClassChange={setFilterClass}
          pilihanBulan={pilihanBulan}
          pilihanSemester={pilihanSemester}
          filterMonth={filterMonth}
          onFilterMonthChange={setFilterMonth}
          filterSemester={filterSemester}
          onFilterSemesterChange={setFilterSemester}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      </JournalHeaderCard>

      {/* Main Table: Jurnal Mengajar */}
      <JournalTable
        filteredJournals={filteredJournals}
        onEdit={setEditingJournal}
        onDeleteJournal={onDeleteJournal}
      />

      {isModalOpen && (
        <NewJournalModal
          journals={journals}
          classes={classes}
          teacher={teacher}
          onClose={() => setIsModalOpen(false)}
          onAddJournal={onAddJournal}
        />
      )}

      {editingJournal && (
        <EditJournalModal
          journal={editingJournal}
          classes={classes}
          onClose={() => setEditingJournal(null)}
          onUpdateJournal={onUpdateJournal}
          onDeleteJournal={onDeleteJournal}
        />
      )}

      {/* Formal Printable Document */}
      <PrintableDocument
        type="journal"
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        activeClass={kelasDipilih}
        teacher={teacher}
        schoolName={schoolName}
        printConfig={printConfig}
        journals={filteredJournals}
      />
    </div>
  );
};
