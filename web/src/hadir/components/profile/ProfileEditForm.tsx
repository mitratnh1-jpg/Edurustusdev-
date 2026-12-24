import React from 'react';
import { CheckCircle2, Save, User } from 'lucide-react';
import { TeacherProfile } from '../../types';

interface ProfileEditFormProps {
  formData: TeacherProfile;
  isSaved: boolean;
  sibuk: boolean;
  onChange: (field: keyof TeacherProfile, value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
}

/** Formulir data kepegawaian pendidik (terkontrol; state dipegang ProfileView). */
export const ProfileEditForm: React.FC<ProfileEditFormProps> = ({
  formData,
  isSaved,
  sibuk,
  onChange: handleInputChange,
  onSubmit,
  onReset,
}) => (
      <div className="bg-white border border-[#e5e0da] rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#ede9fe] border border-[#e5e0da] shadow-sm flex items-center justify-center">
              <User className="w-5 h-5 text-indigo-900" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Data guru
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Nama, NIP, dan sekolah dipakai di dokumen cetak.
              </p>
            </div>
          </div>

          {isSaved && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#dcfce7] border border-[#e5e0da] text-xs font-bold text-slate-900 animate-bounce">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>Tersimpan!</span>
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Nama Pendidik */}
            <div>
              <label htmlFor="profil-name" className="block text-xs font-bold text-slate-800 mb-1.5">
                Nama Lengkap & Gelar *
              </label>
              <input id="profil-name"
                type="text"
                required
                value={formData.name}
                maxLength={200}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all"
              />
            </div>

            {/* Email Akun Belajar */}
            <div>
              <label htmlFor="profil-email" className="block text-xs font-bold text-slate-800 mb-1.5">
                Email untuk dokumen *
              </label>
              <input id="profil-email"
                type="email"
                required
                value={formData.email}
                maxLength={320}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all"
              />
            </div>

            {/* NIP */}
            <div>
              <label htmlFor="profil-nip" className="block text-xs font-bold text-slate-800 mb-1.5">
                NIP (Nomor Induk Pegawai)
              </label>
              <input id="profil-nip"
                type="text"
                value={formData.nip}
                maxLength={40}
                onChange={(e) => handleInputChange('nip', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none transition-all"
              />
            </div>

            {/* NUPTK */}
            <div>
              <label htmlFor="profil-nuptk" className="block text-xs font-bold text-slate-800 mb-1.5">
                NUPTK
              </label>
              <input id="profil-nuptk"
                type="text"
                value={formData.nuptk || ''}
                maxLength={40}
                onChange={(e) => handleInputChange('nuptk', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none transition-all"
              />
            </div>

            {/* Satuan Pendidikan */}
            <div>
              <label htmlFor="profil-school" className="block text-xs font-bold text-slate-800 mb-1.5">
                Satuan Pendidikan (Sekolah) *
              </label>
              <input id="profil-school"
                type="text"
                required
                value={formData.school}
                maxLength={200}
                onChange={(e) => handleInputChange('school', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all"
              />
            </div>

            {/* Mata Pelajaran Utama */}
            <div>
              <label htmlFor="profil-mapelutama" className="block text-xs font-bold text-slate-800 mb-1.5">
                Mata Pelajaran Utama
              </label>
              <input id="profil-mapelutama"
                type="text"
                value={formData.mapelUtama || ''}
                maxLength={120}
                onChange={(e) => handleInputChange('mapelUtama', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all"
              />
            </div>

            {/* Nomor Telepon / WhatsApp */}
            <div>
              <label htmlFor="profil-phone" className="block text-xs font-bold text-slate-800 mb-1.5">
                No. WhatsApp
              </label>
              <input id="profil-phone"
                type="text"
                value={formData.phone || ''}
                maxLength={40}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none transition-all"
              />
            </div>

            {/* Status Kepegawaian */}
            <div>
              <label htmlFor="profil-jabatan" className="block text-xs font-bold text-slate-800 mb-1.5">
                Jabatan / Status Kepegawaian
              </label>
              <input id="profil-jabatan"
                type="text"
                value={formData.jabatan || ''}
                maxLength={120}
                onChange={(e) => handleInputChange('jabatan', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Bio / Deskripsi Pendidik */}
          <div>
            <label htmlFor="profil-bio" className="block text-xs font-bold text-slate-800 mb-1.5">
              Bio Singkat
            </label>
            <textarea id="profil-bio"
              rows={3}
              maxLength={2000}
              value={formData.bio || ''}
              onChange={(e) => handleInputChange('bio', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-medium text-slate-900 focus:bg-white focus:outline-none transition-all resize-none"
              placeholder="Boleh dikosongkan"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onReset()}
              className="px-4 py-2.5 rounded-2xl bg-[#fee2e2] hover:bg-[#fca5a5] border border-[#e5e0da] shadow-sm text-xs font-bold text-rose-950 cursor-pointer"
            >
              Batalkan perubahan
            </button>
            <button
              type="submit"
              disabled={sibuk}
              className="disabled:opacity-60 px-5 py-2.5 rounded-2xl bg-[#e0f2fe] hover:bg-[#bae6fd] border border-[#e5e0da] shadow-sm text-xs font-bold text-slate-950 flex items-center gap-2 cursor-pointer transition-all"
            >
              <Save className="w-4 h-4 text-emerald-900" />
              <span>{sibuk ? 'Menyimpan...' : 'Simpan profil'}</span>
            </button>
          </div>
        </form>
      </div>
);
