import type { KelasDaftar } from '../lib/daftarMurid';
import { reqGuru } from './api';
import type { BarisLaporan, SoalLaporan } from './laporan';
import type { IdMisi } from './misiNusantara';

export interface RuangRow {
  id: string;
  game_id: string;
  title: string;
  status: 'waiting' | 'running' | 'finished' | 'closed';
  max_players: number;
  duration_min: number;
  created_at: string;
  started_at: string | null;
  ended_at: string | null;
  expires_at: string;
  nusantara: boolean;
  misi: string[];
}

export interface AksesRuang {
  kode: string;
  kunci: string;
}

export interface PesertaLaporan {
  nickname: string;
  class_name?: string;
  status: string;
  score: number;
  max_score?: number;
  missions_done: number;
  missions_total: number;
  misi?: string[];
  duration_sec: number;
  jawaban: BarisLaporan['jawaban'];
}

export interface LaporanRuangIsi {
  room: { id: string; title: string; status: string; created_at: string; ended_at?: string | null; misi?: string[] };
  soal: SoalLaporan[];
  peserta: PesertaLaporan[];
}

const alamat = (id: string, aksi: string) => `rooms/${encodeURIComponent(id)}/${aksi}`;

export const ruangHidup = (r: RuangRow) => (r.status === 'waiting' || r.status === 'running') && Date.parse(r.expires_at) > Date.now();
export const daftarRuangApi = () => reqGuru<{ rooms: RuangRow[] }>('rooms').then(d => d.rooms || []);
export const buatRuangApi = (isi: { gameId: string; duration_min: number; daftar: KelasDaftar[]; misi: IdMisi[] }) => reqGuru<AksesRuang & { id: string }>('rooms', isi);
export const aksesRuangApi = (id: string) => reqGuru<AksesRuang>(alamat(id, 'kunci'), {});
export const mulaiRuangApi = (id: string) => reqGuru<{ ok: boolean }>(alamat(id, 'start'), {});
export const akhiriRuangApi = (id: string) => reqGuru<{ ok: boolean; dikembalikan?: boolean }>(alamat(id, 'finish'), {});
export const laporanRuangApi = (id: string): Promise<LaporanRuangIsi> =>
  reqGuru<{ room: LaporanRuangIsi['room']; soal?: SoalLaporan[]; participants?: PesertaLaporan[] }>(alamat(id, 'report')).then(d => ({ room: d.room, soal: d.soal || [], peserta: d.participants || [] }));

type Baris = [number, string, string, 0 | 1, string[], number, number, number, number, number, number];

export interface MuridRuang {
  u: number;
  nama: string;
  kelas: string;
  online: boolean;
  misi: string[];
  dijawab: number;
  tepat: number;
  xp: number;
  selesai: number;
  waktu: number;
  diam: number;
  pada: number;
}

export interface KeadaanRuang {
  st: 'tunggu' | 'main' | 'jeda';
  sisa: number;
  pada: number;
  terkunci: boolean;
  kode: string;
  cap: number;
  misi: string[];
  soal: number;
  murid: MuridRuang[];
}

const bacaBaris = (b: Baris): MuridRuang => ({ u: b[0], nama: b[1], kelas: b[2], online: b[3] === 1, misi: b[4], dijawab: b[5], tepat: b[6], xp: b[7], selesai: b[8], waktu: b[9], diam: b[10], pada: Date.now() });

export const urutkanMurid = (m: MuridRuang[]) => [...m].sort((a, b) => b.misi.length - a.misi.length || b.xp - a.xp || (a.selesai || a.waktu) - (b.selesai || b.waktu) || b.tepat - a.tepat || a.u - b.u);

const DENYUT_MS = 55_000;
const MAKS_ULANG = 12;

export interface SambunganRuang {
  kirim: (isi: Record<string, unknown>) => boolean;
  tutup: () => void;
}

export function sambungRuang(akses: AksesRuang, mintaAkses: () => Promise<AksesRuang>, kabar: {
  keadaan: (ubah: (lama: KeadaanRuang | null) => KeadaanRuang | null) => void;
  putus: (ya: boolean) => void;
  akhir: () => void;
}): SambunganRuang {
  let ws: WebSocket | null = null;
  let kini = akses;
  let hidup = true;
  let gagal = 0;
  let jam = 0;
  let denyut = 0;

  const ulang = () => {
    if (!hidup) return;
    kabar.putus(true);
    if (++gagal > MAKS_ULANG) return kabar.akhir();
    jam = window.setTimeout(buka, Math.min(15_000, 1000 * 2 ** Math.min(gagal, 4)));
  };

  function terima(d: Record<string, unknown>) {
    if (d.t === 'end') {
      hidup = false;
      kabar.akhir();
    } else if (d.t === 'sg') {
      gagal = 0;
      kabar.putus(false);
      const inti = { st: d.st as KeadaanRuang['st'], sisa: Number(d.sisa), pada: Date.now(), terkunci: Boolean(d.ku) };
      if (Array.isArray(d.murid)) {
        const penuh: KeadaanRuang = { ...inti, kode: String(d.kode), cap: Number(d.cap), misi: d.misi as string[], soal: Number(d.soal), murid: (d.murid as Baris[]).map(bacaBaris) };
        kabar.keadaan(() => penuh);
      } else kabar.keadaan(l => (l ? { ...l, ...inti, murid: l.st === 'main' ? l.murid : l.murid.map(m => ({ ...m, pada: Date.now() })) } : l));
    } else if (d.t === 'u') {
      const m = bacaBaris(d.v as Baris);
      kabar.keadaan(l => (l ? { ...l, murid: [...l.murid.filter(x => x.u !== m.u), m] } : l));
    } else if (d.t === 'k') {
      kabar.keadaan(l => (l ? { ...l, murid: l.murid.filter(x => x.u !== d.u) } : l));
    }
  }

  function buka() {
    if (!hidup) return;
    const w = new WebSocket(`${window.location.origin.replace(/^http/, 'ws')}/api/ekspedisi/${kini.kode}?peran=guru`);
    ws = w;
    w.onopen = () => {
      w.send(JSON.stringify({ t: 'h', k: kini.kunci }));
      denyut = window.setInterval(() => { if (w.readyState === WebSocket.OPEN) w.send('ping'); }, DENYUT_MS);
    };
    w.onmessage = e => {
      if (e.data === 'pong' || ws !== w) return;
      try {
        terima(JSON.parse(String(e.data)) as Record<string, unknown>);
      } catch {
        return;
      }
    };
    w.onclose = e => {
      window.clearInterval(denyut);
      if (ws !== w || !hidup) return;
      ws = null;
      if (e.code === 4004) {
        hidup = false;
        kabar.akhir();
      } else if (e.code === 4003) {
        mintaAkses().then(a => { kini = a; ulang(); }).catch(() => { hidup = false; kabar.akhir(); });
      } else ulang();
    };
  }

  buka();
  return {
    kirim: isi => {
      if (!ws || ws.readyState !== WebSocket.OPEN) return false;
      ws.send(JSON.stringify(isi));
      return true;
    },
    tutup: () => {
      hidup = false;
      window.clearTimeout(jam);
      window.clearInterval(denyut);
      ws?.close();
      ws = null;
    },
  };
}
