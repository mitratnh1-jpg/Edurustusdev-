/** Membaca teks polos dari file Word (.docx). Hasilnya dibaca oleh parseTeksTerpadu. */
export async function bacaTeksWord(file: File): Promise<string> {
  const modul: any = await import('mammoth/mammoth.browser.js');
  const mammoth = modul.extractRawText ? modul : modul.default;
  const arrayBuffer = await file.arrayBuffer();
  const hasil = await mammoth.extractRawText({ arrayBuffer });
  return String(hasil.value || '');
}

/**
 * Mengubah teks terpadu (lihat formatTerpadu.ts) menjadi file Word dan mengunduhnya.
 * "# Judul" menjadi judul bagian, "## Soal N" menjadi judul soal, "> teks" menjadi catatan miring,
 * dan "Nama: isi" ditulis dengan nama isian tebal.
 */
export async function unduhWordDariTeks(teks: string, namaFile: string, judulDokumen: string): Promise<void> {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');

  const run = (t: string, opsi: { bold?: boolean; italics?: boolean } = {}) =>
    new TextRun({ text: t, font: 'Calibri', size: 22, ...opsi });
  const para = (anak: InstanceType<typeof TextRun>[], after = 80) => new Paragraph({ children: anak, spacing: { after } });

  const anak: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: judulDokumen, font: 'Calibri', bold: true, size: 36 })],
    }),
  ];

  teks.replace(/\r\n?/g, '\n').split('\n').forEach((baris) => {
    const t = baris.replace(/\s+$/, '');
    if (!t.trim() || /^\s*-{3,}\s*$/.test(t)) return;

    if (/^\s*>/.test(t)) {
      const isi = t.replace(/^\s*>\s?/, '');
      if (isi) anak.push(para([run(isi, { italics: true })]));
      return;
    }
    const h2 = t.match(/^#\s+(.*)$/);
    if (h2) {
      anak.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 100 }, children: [new TextRun({ text: h2[1], font: 'Calibri', bold: true })] }));
      return;
    }
    const h3 = t.match(/^##\s+(.*)$/);
    if (h3) {
      anak.push(new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 240, after: 80 }, children: [new TextRun({ text: h3[1], font: 'Calibri', bold: true })] }));
      return;
    }
    const kv = t.match(/^([^:：]{1,34}):\s?(.*)$/);
    if (kv && !/^[A-E]\.\s/.test(t)) {
      anak.push(para([run(`${kv[1]}: `, { bold: true }), run(kv[2])]));
      return;
    }
    anak.push(para([run(t)]));
  });

  const doc = new Document({
    creator: 'Kisi-Kisi & Kartu Soal',
    title: judulDokumen,
    sections: [{ properties: {}, children: anak }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = namaFile;
  a.click();
  URL.revokeObjectURL(url);
}
