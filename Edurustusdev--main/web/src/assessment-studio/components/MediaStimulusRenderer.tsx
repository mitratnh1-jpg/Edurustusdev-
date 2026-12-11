import React from 'react';
import { DataSoalItem } from '../types';
import { adalahFotoUnggahan } from '../utils/media';

interface MediaStimulusRendererProps {
  soal: DataSoalItem;
  mode?: 'screen' | 'print' | 'both';
  className?: string;
  hideInPrint?: boolean;
}

/** Menampilkan foto stimulus soal. Hanya foto unggahan (tersimpan di browser) yang ditampilkan. */
export const MediaStimulusRenderer: React.FC<MediaStimulusRendererProps> = ({
  soal,
  className = '',
  hideInPrint = false,
}) => {
  const { mediaUrl, mediaCaption } = soal;
  if (soal.mediaType !== 'image' || !adalahFotoUnggahan(mediaUrl)) return null;

  return (
    <div className={`my-2 text-center break-inside-avoid ${hideInPrint ? 'print:hidden' : ''} ${className}`}>
      <div className="space-y-1 max-w-full">
        <div className="inline-block max-w-full">
          <img
            src={mediaUrl}
            alt={mediaCaption || `Foto stimulus soal ${soal.no}`}
            className="max-h-52 max-w-full sm:max-w-md mx-auto object-contain rounded-lg border border-slate-200 shadow-2xs print:border-none print:shadow-none print:max-h-32 print:max-w-[260px]"
          />
        </div>
        {mediaCaption && (
          <p className="text-[10px] sm:text-[11px] font-semibold text-slate-600 italic mt-1 print:text-[9.5px] print:text-slate-800 print:mt-0.5">
            {mediaCaption}
          </p>
        )}
      </div>
    </div>
  );
};
