import React from 'react';
import { adalahFotoUnggahan } from '../utils/media';
import { IdentitasSekolahGuru } from '../types';

interface KopDokumenResmiProps {
  identitas?: Partial<IdentitasSekolahGuru>;
  className?: string;
}

export const KopDokumenResmi: React.FC<KopDokumenResmiProps> = ({
  identitas,
  className = '',
}) => {
  // Logo hanya dari unggahan perangkat (data URL); tautan luar tidak ditampilkan.
  const logoMentah = identitas?.logoUrl?.trim() || '';
  const logoUrl = adalahFotoUnggahan(logoMentah) ? logoMentah : '';
  const instansi1 = identitas?.instansiAtas1?.trim() || '';
  const instansi2 = identitas?.instansiAtas2?.trim() || '';
  const namaSekolah = identitas?.namaSekolah?.trim() || '';
  const akreditasi = identitas?.akreditasi?.trim() || '';
  const alamat = identitas?.alamatSekolah?.trim() || '';
  const email = identitas?.emailSekolah?.trim() || '';
  const website = identitas?.websiteSekolah?.trim() || '';
  const kontak = identitas?.kontakSekolah?.trim() || '';

  // Isian kosong tampil sebagai petunjuk abu-abu di layar dan TIDAK ikut tercetak.
  const Petunjuk: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span className="text-slate-400 italic font-normal normal-case tracking-normal print:hidden">{children}</span>
  );

  return (
    <div className={`w-full text-black font-sans select-none ${className}`}>
      {/* Centered Kop Cluster: Logo & Text are clustered together so the logo is not stranded far at the edge */}
      <div className="w-full max-w-[760px] mx-auto flex items-center justify-between gap-3 sm:gap-4 px-2 sm:px-4 pb-1">
        {/* Kiri: logo sekolah (unggahan guru) */}
        <div className="shrink-0 w-20 sm:w-22 flex items-center justify-center">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={namaSekolah ? `Logo ${namaSekolah}` : 'Logo sekolah'}
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain print:w-18 print:h-18"
              loading="eager"
            />
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400 text-center leading-tight print:hidden">
              Logo sekolah
            </div>
          )}
        </div>

        {/* Center: Official Text Hierarchy (Compact, neat line spacing) */}
        <div className="flex-1 text-center leading-tight">
          <h3 className="font-bold text-[11.5px] sm:text-[13px] md:text-[13.5px] uppercase tracking-wider text-black">
            {instansi1 || <Petunjuk>Instansi / yayasan (opsional)</Petunjuk>}
          </h3>
          <h4 className="font-bold text-[11.5px] sm:text-[13px] md:text-[13.5px] uppercase tracking-wide text-black mt-0.5">
            {instansi2 || <Petunjuk>Cabang / dinas (opsional)</Petunjuk>}
          </h4>
          <h1 className="font-black text-[15px] sm:text-[18px] md:text-[20px] uppercase tracking-tight text-black mt-0.5 font-sans">
            {namaSekolah || <Petunjuk>NAMA SEKOLAH</Petunjuk>}
          </h1>
          <div className="font-extrabold text-[11px] sm:text-[12.5px] md:text-[13px] uppercase text-black mt-0.5 tracking-[0.22em] sm:tracking-[0.25em]">
            {akreditasi || <Petunjuk>Status akreditasi (opsional)</Petunjuk>}
          </div>
          <p className="text-[9.5px] sm:text-[11px] font-normal text-black mt-0.5 leading-tight">
            {alamat || <Petunjuk>Alamat sekolah</Petunjuk>}
          </p>
          {email || website ? (
            <p className="text-[9.5px] sm:text-[11px] text-black leading-tight mt-0.5">
              {email && (
                <>
                  Email : <a href={`mailto:${email}`} className="text-blue-700 underline font-medium">{email}</a>
                </>
              )}
              {email && website ? ' ' : ''}
              {website && (
                <>
                  Website : <span className="font-normal">{website}</span>
                </>
              )}
            </p>
          ) : (
            <p className="text-[9.5px] sm:text-[11px] leading-tight mt-0.5 print:hidden">
              <Petunjuk>Email &amp; website (opsional)</Petunjuk>
            </p>
          )}
          {kontak ? (
            <p className="text-[9.5px] sm:text-[11px] font-normal text-black leading-tight mt-0.5">{kontak}</p>
          ) : (
            <p className="text-[9.5px] sm:text-[11px] leading-tight mt-0.5 print:hidden">
              <Petunjuk>Kode pos, telepon, fax (opsional)</Petunjuk>
            </p>
          )}
        </div>

        {/* Right: Invisible balance spacer of equal width so the text is mathematically centered */}
        <div className="shrink-0 w-20 sm:w-22 hidden sm:block" aria-hidden="true"></div>
      </div>

      {/* Official Indonesian Double Border: Thick Line (3px) + Space (2px) + Thin Line (1px) */}
      <div 
        className="w-full mt-1.5 mb-1.5 print:mt-1 print:mb-1 block clear-both"
        style={{
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        <div 
          className="w-full border-t-[3px] border-black print:border-black"
          style={{
            borderTop: '3px solid #000000',
            height: '0px',
            marginBottom: '2px',
          }}
        />
        <div 
          className="w-full border-t-[1px] border-black print:border-black"
          style={{
            borderTop: '1px solid #000000',
            height: '0px',
          }}
        />
      </div>
    </div>
  );
};
