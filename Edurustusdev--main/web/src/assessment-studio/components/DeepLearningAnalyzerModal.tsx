import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { DataMasterItem, DataSoalItem } from '../types';
import { X, CheckCircle2, BookOpen, Heart, Brain } from 'lucide-react';

interface DeepLearningAnalyzerModalProps {
  isOpen: boolean;
  onClose: () => void;
  masterList: DataMasterItem[];
  soalList: DataSoalItem[];
}

export const DeepLearningAnalyzerModal: React.FC<DeepLearningAnalyzerModalProps> = ({
  isOpen,
  onClose,
  masterList,
  soalList,
}) => {
  // Halaman di belakang tidak ikut bergulir saat jendela terbuka
  useEffect(() => {
    if (!isOpen) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = awal;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Compute distribution
  const total = masterList.length || 1;
  const mindful = masterList.filter(m => m.deepLearningDimension === 'Mindful Learning').length;
  const meaningful = masterList.filter(m => m.deepLearningDimension === 'Meaningful Learning').length;
  const joyful = masterList.filter(m => m.deepLearningDimension === 'Joyful Learning').length;

  const l1Lots = masterList.filter(m => m.levelKognitif === 'L1 (LOTS)').length;
  const l2Mots = masterList.filter(m => m.levelKognitif === 'L2 (MOTS)').length;
  const l3Hots = masterList.filter(m => m.levelKognitif === 'L3 (HOTS)').length;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 overscroll-contain bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="px-6 py-4 bg-obsidian text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
              <Brain className="w-5 h-5 text-sky" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base tracking-tight">Distribusi & Analitik Asesmen</h3>
                <span className="text-[10px] bg-sky text-obsidian font-black px-2 py-0.5 rounded-full">
                  Kemendikdasmen
                </span>
              </div>
              <p className="text-xs text-blue-200">
                Pendekatan Mindful Learning · Meaningful Learning · Joyful Learning
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          <div className="space-y-6">
              {/* 3 Pillars of Deep Learning Explanation */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-sky-600" />
                    <span className="font-extrabold text-sky-950 text-sm">Mindful Learning</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Pembelajaran berkesadaran di mana murid menyadari tujuan belajar, berpikir kritis, reflektif, serta mengevaluasi argumen dan fakta.
                  </p>
                  <div className="pt-2 border-t border-sky-200 flex items-baseline justify-between">
                    <span className="text-[11px] font-semibold text-sky-800">Jumlah Soal:</span>
                    <span className="font-black text-base text-sky-900">{mindful} ({Math.round((mindful/total)*100)}%)</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-emerald-600" />
                    <span className="font-extrabold text-emerald-950 text-sm">Meaningful Learning</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Pembelajaran bermakna yang kontekstual, menghubungkan materi dengan dunia nyata murid (kearifan lokal, etika kerja, kesehatan, dan profesi).
                  </p>
                  <div className="pt-2 border-t border-emerald-200 flex items-baseline justify-between">
                    <span className="text-[11px] font-semibold text-emerald-800">Jumlah Soal:</span>
                    <span className="font-black text-base text-emerald-900">{meaningful} ({Math.round((meaningful/total)*100)}%)</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-amber-600" />
                    <span className="font-extrabold text-amber-950 text-sm">Joyful Learning</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Pembelajaran menyenangkan yang menumbuhkan rasa ingin tahu, apresiasi estetika, dialog suportif antarteman, dan kolaborasi positif.
                  </p>
                  <div className="pt-2 border-t border-amber-200 flex items-baseline justify-between">
                    <span className="text-[11px] font-semibold text-amber-800">Jumlah Soal:</span>
                    <span className="font-black text-base text-amber-900">{joyful} ({Math.round((joyful/total)*100)}%)</span>
                  </div>
                </div>
              </div>

              {/* Cognitive Level Breakdown (HOTS, MOTS, LOTS) */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-800 text-sm">Distribusi Level Kognitif Asesmen (HOTS / MOTS / LOTS):</h4>
                
                {/* Visual Progress Bar */}
                <div className="h-5 rounded-full bg-slate-200 overflow-hidden flex shadow-inner">
                  <div 
                    style={{ width: `${(l1Lots/total)*100}%` }} 
                    className="bg-slate-500 h-full flex items-center justify-center text-[10px] text-white font-bold"
                    title={`L1 (LOTS): ${l1Lots} soal`}
                  >
                    {l1Lots > 2 && `${Math.round((l1Lots/total)*100)}%`}
                  </div>
                  <div 
                    style={{ width: `${(l2Mots/total)*100}%` }} 
                    className="bg-blue-600 h-full flex items-center justify-center text-[10px] text-white font-bold"
                    title={`L2 (MOTS): ${l2Mots} soal`}
                  >
                    {l2Mots > 2 && `${Math.round((l2Mots/total)*100)}%`}
                  </div>
                  <div 
                    style={{ width: `${(l3Hots/total)*100}%` }} 
                    className="bg-rose-500 h-full flex items-center justify-center text-[10px] text-white font-bold"
                    title={`L3 (HOTS): ${l3Hots} soal`}
                  >
                    {l3Hots > 2 && `${Math.round((l3Hots/total)*100)}%`}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center pt-2">
                  <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                    <span className="text-slate-500 text-[10px] block">L1 - Mengingat & Memahami (LOTS)</span>
                    <strong className="text-base font-black text-slate-700">{l1Lots} Soal</strong>
                    <span className="text-[10px] text-slate-400 block">({Math.round((l1Lots/total)*100)}%)</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                    <span className="text-blue-600 text-[10px] block font-semibold">L2 - Menerapkan / Aplikasi (MOTS)</span>
                    <strong className="text-base font-black text-blue-700">{l2Mots} Soal</strong>
                    <span className="text-[10px] text-blue-500 block">({Math.round((l2Mots/total)*100)}%)</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                    <span className="text-rose-600 text-[10px] block font-semibold">L3 - Menganalisis & Mengevaluasi (HOTS)</span>
                    <strong className="text-base font-black text-rose-700">{l3Hots} Soal</strong>
                    <span className="text-[10px] text-rose-500 block">({Math.round((l3Hots/total)*100)}%)</span>
                  </div>
                </div>

                <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg text-sky-950 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>
                    Sebaran ini dihitung dari Data Master ({masterList.length} baris). Periksa keseimbangannya: umumnya soal level aplikasi (MOTS) dominan, diperkuat penalaran kritis (HOTS saat ini {Math.round((l3Hots/total)*100)}%).
                  </span>
                </div>
              </div>
            </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Menyesuaikan filosofi Deep Learning Kemendikdasmen RI 2025/2026</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
