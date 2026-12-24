import React, { useEffect, useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import { TeacherProfile, ClassRoom, PrintConfig } from '../types';
import { getSavedPrintConfig } from '../utils/printConfig';
import { PrintConfigManualEditor } from './PrintConfigManualEditor';
import { ProfileSummaryColumn } from './profile/ProfileSummaryColumn';
import { ProfileEditForm } from './profile/ProfileEditForm';
import { useSimpanForm } from '../hooks/useSimpanForm';

interface ProfileViewProps {
  teacher: TeacherProfile;
  schoolName: string;
  classes: ClassRoom[];
  totalStudents: number;
  onUpdateTeacher: (updated: TeacherProfile) => unknown;
  onLogout: () => void;
  onShowToast: (title: string, desc: string) => void;
  activeClass?: ClassRoom | null;
  printConfig?: PrintConfig;
  onUpdatePrintConfig?: (config: PrintConfig) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  teacher,
  schoolName,
  classes,
  totalStudents,
  onUpdateTeacher,
  onLogout,
  onShowToast,
  activeClass,
  printConfig,
  onUpdatePrintConfig,
}) => {
  // Konfigurasi kop dokumen cetak
  const [currentPrintConfig, setCurrentPrintConfig] = useState<PrintConfig>(
    () => printConfig || getSavedPrintConfig(schoolName)
  );

  const handlePrintConfigChange = (updated: PrintConfig) => {
    setCurrentPrintConfig(updated);
    onUpdatePrintConfig?.(updated);
  };

  // Form profil (terkontrol); ikut diperbarui bila data profil berubah dari luar
  const [formData, setFormData] = useState<TeacherProfile>({ ...teacher });
  const [isSaved, setIsSaved] = useState(false);
  const { sibuk, simpan } = useSimpanForm(() => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  });
  const terakhir = useRef(teacher);
  useEffect(() => {
    const lama = terakhir.current;
    terakhir.current = teacher;
    setFormData((form) => (JSON.stringify(form) === JSON.stringify(lama) ? { ...teacher } : form));
  }, [teacher]);

  const handleInputChange = (field: keyof TeacherProfile, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    void simpan(() => onUpdateTeacher(formData));
  };

  return (
    <div className="space-y-6">
      {/* Header Banner - Vintage Postmodern Neobrutalist */}
      <div className="bg-white border border-[#e5e0da] rounded-2xl p-4 sm:p-6 shadow-sm relative overflow-hidden">
        {/* Decorative corner tag */}
        <div className="relative mb-3 w-fit max-w-full flex-wrap bg-[#ede9fe] border border-[#e5e0da] md:border-t-0 md:border-r-0 px-3.5 py-1.5 rounded-2xl md:absolute md:mb-0 md:top-0 md:right-0 md:rounded-none md:rounded-bl-2xl text-[11px] font-mono font-bold text-indigo-950 flex items-center gap-1.5 shadow-sm">
          <Flame className="w-3.5 h-3.5 text-orange-600 fill-orange-500" />
          <span>RUANG PENDIDIK</span>
          <span className="bg-slate-900 text-white px-2 py-0.2 rounded-full text-[10px]">
            {teacher.handle}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 sm:pt-0">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-slate-600 mb-1.5">
              <span className="whitespace-nowrap bg-[#fef9c3] text-amber-950 px-2.5 py-0.5 rounded-full border border-[#e5e0da] font-mono text-[11px] shadow-sm">
                IDENTITAS RESMI
              </span>
              <span>•</span>
              <span className="text-slate-600">{schoolName}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
              Profil dan kop cetak
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl font-medium">
              Data guru dan kop dokumen cetak.
            </p>
          </div>

        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <ProfileSummaryColumn teacher={teacher} classes={classes} totalStudents={totalStudents} />
        </div>

        <div className="lg:col-span-7 space-y-6">
          <ProfileEditForm
            formData={formData}
            isSaved={isSaved}
            sibuk={sibuk}
            onChange={handleInputChange}
            onSubmit={handleSaveProfile}
            onReset={() => setFormData({ ...teacher })}
          />

          {(activeClass || classes[0]) && (
            <PrintConfigManualEditor
              teacher={formData}
              schoolName={formData.school || schoolName}
              classes={classes}
              activeClass={(activeClass || classes[0]) as ClassRoom}
              printConfig={currentPrintConfig}
              onUpdatePrintConfig={handlePrintConfigChange}
              onShowToast={onShowToast}
            />
          )}
        </div>
      </div>

    </div>
  );
};
