import type { Tpl } from './templateTurunan';

export type Ringkas = { key: string; title: string; level: string; mapel: string; jenj: string; kelas: string; desc: string; konsep: string; cari: string };

const APP_EDITOR = ['quiz-studio', 'worksheet-studio', 'learning-media-studio'];

let semua: Promise<Tpl[]> | null = null;
const ambil = (): Promise<Tpl[]> => (semua ||= import('./templateTurunan').then(m => m.templateTurunan()).catch(e => { semua = null; throw e; }));

export const punyaTemplateEditor = (slug: string): boolean => APP_EDITOR.includes(slug);

export function pasangJembatanTemplate(): void {
  (window as unknown as { EDU_TEMPLATE?: unknown }).EDU_TEMPLATE = {
    daftar: (app: string): Promise<Ringkas[]> => APP_EDITOR.includes(app)
      ? ambil().then(l => l.filter(t => t.app === app).map(t => ({ key: t.key, title: t.title, level: t.level, mapel: t.mapel || '', jenj: t.jenj || '', kelas: t.kelas || '', desc: t.desc, konsep: t.konsep || '', cari: t.cari })))
      : Promise.resolve([]),
    muat: (key: string): Promise<Record<string, unknown> | null> => ambil().then(l => {
      const t = l.find(x => x.key === key);
      return t && APP_EDITOR.includes(t.app) ? JSON.parse(JSON.stringify({ app: t.app, ...t.muat() })) as Record<string, unknown> : null;
    }),
  };
}
