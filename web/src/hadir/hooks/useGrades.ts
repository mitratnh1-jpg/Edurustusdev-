import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClassRoom, GradeRecord, Student } from '../types';
import { belumTermuat } from '../lib/statusMuat';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { newId } from './mutationUtils';
import { isiSel, nilaiKosong, type SelNilai } from '../services/antrean';
import { buildGradeDescription } from '../services/journalSync';
import { hitungNilai } from '../utils/nilaiAkhir';

const EMPTY_GRADES: GradeRecord[] = [];
const SEGAR_MS = 30_000;

export function replaceGrades(list: GradeRecord[], incoming: GradeRecord[]): GradeRecord[] {
  const next = [...list];
  incoming.forEach((g) => {
    const idx = next.findIndex((x) => x.studentId === g.studentId && x.classId === g.classId);
    if (idx >= 0) next[idx] = g;
    else next.push(g);
  });
  return next;
}

/** Nilai untuk SATU kelas; lazy per kelas aktif & tab yang membutuhkannya. */
export function useGrades(activeClass: ClassRoom | null, enabled = true) {
  const { scope, repo, antrean } = useDataSource();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const s = scope ?? 'anon';
  const classId = activeClass?.id ?? '';
  const key = useMemo(() => queryKeys.grades(s, classId), [s, classId]);

  const query = useQuery<GradeRecord[]>({
    queryKey: key,
    queryFn: () => repo!.grades.listByClass(classId),
    enabled: Boolean(scope && repo && classId && enabled),
    meta: { label: 'data nilai' },
    refetchOnWindowFocus: (q) => (Date.now() - q.state.dataUpdatedAt > SEGAR_MS ? 'always' : false),
  });
  const grades = query.data ?? EMPTY_GRADES;

  const catat = useCallback(
    (isi: { studentId: string; sel: SelNilai }[]) => {
      if (!antrean || !classId || !isi.length) return;
      const waktu = new Date().toISOString();
      const kini = new Map((queryClient.getQueryData<GradeRecord[]>(key) ?? []).map((g) => [g.studentId, g]));
      const butir = isi.map(({ studentId, sel }) => {
        const sebelum = kini.get(studentId);
        return { studentId, sel, waktu, sebelum, id: sebelum?.id ?? newId() };
      });
      antrean.nilai(classId, butir);
      queryClient.setQueryData<GradeRecord[]>(key, (prev) =>
        replaceGrades(
          prev ?? [],
          butir.map((b) => ({ ...isiSel(b.sebelum ?? nilaiKosong(b.id, classId, b.studentId, waktu), b.sel), updatedAt: waktu }))
        )
      );
    },
    [antrean, classId, queryClient, key]
  );

  const updateGrade = useCallback(
    (studentId: string, sel: SelNilai) => catat([{ studentId, sel }]),
    [catat]
  );

  const terapkanDeskripsi = useCallback(
    async (deskripsi: Map<string, string>): Promise<boolean> => {
      const kini = () => new Map((queryClient.getQueryData<GradeRecord[]>(key) ?? []).map((g) => [g.studentId, (g.deskripsi || '').trim()]));
      const tulis = async (isi: [string, string][]) => {
        catat(isi.map(([studentId, teks]) => ({ studentId, sel: { deskripsi: teks } })));
        await antrean?.kirim();
      };
      const lama = kini();
      const calon = [...deskripsi].filter(([id, teks]) => teks && lama.has(id) && lama.get(id) !== teks);
      const kosong = calon.filter(([id]) => !lama.get(id));
      const terisi = calon.filter(([id]) => lama.get(id));
      if (!calon.length) {
        const ada = [...deskripsi.values()].some(Boolean);
        showToast(ada ? 'Catatan sudah sesuai' : 'Belum ada nilai', ada ? 'Semua murid yang sudah dinilai punya catatan.' : 'Isi nilai dulu, lalu buat catatannya.');
        return ada;
      }
      if (kosong.length) await tulis(kosong);

      const ganti = async () => {
        const sebelum = kini();
        const sasaran = terisi.filter(([id, teks]) => sebelum.has(id) && sebelum.get(id) !== teks);
        if (!sasaran.length || !window.confirm(`Ganti catatan ${sasaran.length} murid yang sudah ada dengan catatan otomatis?`)) return;
        await tulis(sasaran);
        showToast('Catatan diganti', `Catatan ${sasaran.length} murid diganti.`, {
          label: 'Urungkan',
          onClick: () => {
            const sesudah = kini();
            void tulis(sasaran.filter(([id, teks]) => sesudah.get(id) === teks).map(([id]) => [id, sebelum.get(id) || '']));
          },
        });
      };
      showToast(
        kosong.length ? `Catatan ${kosong.length} murid diisi` : 'Catatan yang ada tidak diubah',
        terisi.length ? `${terisi.length} murid sudah punya catatan sendiri, jadi dibiarkan.` : 'Baca lagi sebelum dipakai di rapor.',
        terisi.length ? { label: 'Ganti yang sudah ada', onClick: () => void ganti() } : undefined
      );
      return true;
    },
    [antrean, catat, key, queryClient, showToast]
  );

  const generateAllDescriptions = useCallback(
    (students: Student[]) => {
      const kkm = activeClass?.kkm || 75;
      const nama = new Map(students.map((st) => [st.id, st.nama]));
      return terapkanDeskripsi(new Map(grades.map((g) => [
        g.studentId,
        buildGradeDescription(nama.get(g.studentId) || 'Murid', hitungNilai(g, activeClass?.formatifCount)?.akhir, kkm),
      ])));
    },
    [activeClass?.kkm, activeClass?.formatifCount, grades, terapkanDeskripsi]
  );

  return {
    grades,
    isLoading: query.isLoading,
    gagal: belumTermuat(query),
    updateGrade,
    generateAllDescriptions,
    applyDescriptions: terapkanDeskripsi,
  };
}
