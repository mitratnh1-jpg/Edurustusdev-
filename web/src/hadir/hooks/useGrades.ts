import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClassRoom, GradeRecord, Student } from '../types';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { newId } from './mutationUtils';
import { isiSel, nilaiKosong, type SelNilai } from '../services/antrean';
import { buildGradeDescription } from '../services/journalSync';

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

  /** Buat deskripsi rapor otomatis untuk seluruh nilai kelas aktif. */
  const generateAllDescriptions = useCallback(
    async (students: Student[]) => {
      const kkm = activeClass?.kkm || 75;
      catat(grades.map((g) => {
        const name = students.find((st) => st.id === g.studentId)?.nama || 'Murid';
        return { studentId: g.studentId, sel: { deskripsi: buildGradeDescription(name, g.formatif, kkm) } };
      }));
      await antrean?.kirim();
      showToast(
        'Deskripsi Merdeka Dibuat Otomatis',
        'Catatan capaian kompetensi berhasil digenerate untuk seluruh murid.'
      );
      return true;
    },
    [activeClass?.kkm, antrean, catat, grades, showToast]
  );

  /** Terapkan draf deskripsi dari Risk Scoring ke buku nilai. */
  const applyDescriptions = useCallback(
    async (descriptions: Map<string, string>) => {
      catat(grades
        .filter((g) => descriptions.has(g.studentId))
        .map((g) => ({ studentId: g.studentId, sel: { deskripsi: descriptions.get(g.studentId) as string } })));
      await antrean?.kirim();
      showToast('Deskripsi Draf Diterapkan', 'Draf deskripsi dari Analisis Prediktif telah ditautkan ke Buku Penilaian Rapor.');
      return true;
    },
    [antrean, catat, grades, showToast]
  );

  return {
    grades,
    isLoading: query.isLoading,
    updateGrade,
    generateAllDescriptions,
    applyDescriptions,
  };
}
