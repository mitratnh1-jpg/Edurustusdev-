import * as Phaser from 'phaser';

type Gfx = Phaser.GameObjects.Graphics;
type Op = (g: Gfx) => void;

interface Potong {
  kx: number;
  ky: number;
  ops: Op[];
  gaya: string;
  gambar: Phaser.GameObjects.Image | null;
  tekstur: Phaser.Textures.DynamicTexture | null;
  pakai: number;
}

const UKURAN = 512;
const TEPI = 2;

export class LapisanStatis {
  private potong = new Map<string, Potong>();
  private isi: { warna: number; alfa: number } = { warna: 0xffffff, alfa: 1 };
  private garis: { tebal: number; warna: number; alfa: number } = { tebal: 1, warna: 0xffffff, alfa: 1 };
  private jalur: Op[] = [];
  private titik: number[] = [];
  private resolusi = 0;
  private sisa: Phaser.Textures.DynamicTexture[] = [];
  private kuas: Gfx | null = null;
  private seri = 0;
  private detak = 0;
  private static nomor = 0;

  constructor(private scene: Phaser.Scene, private kedalaman: number, private latar: number) {
    this.seri = LapisanStatis.nomor++;
  }

  get grafis(): Gfx {
    return this as unknown as Gfx;
  }

  get jumlahPotong(): number {
    return this.potong.size;
  }

  get memoriKb(): number {
    const sisi = Math.ceil((UKURAN + TEPI * 2) * (this.resolusi || 1));
    return Math.round((this.jumlahTerpanggang + this.sisa.length) * sisi * sisi * 4 / 1024);
  }

  get jumlahTerpanggang(): number {
    let n = 0;
    for (const p of this.potong.values()) if (p.gambar) n++;
    return n;
  }

  private gayaKini(): string {
    const i = this.isi;
    const l = this.garis;
    return `${i.warna},${i.alfa},${l.tebal},${l.warna},${l.alfa}`;
  }

  private rekam(x0: number, y0: number, x1: number, y1: number, ops: Op[]): void {
    const gaya = this.gayaKini();
    const isi = { ...this.isi };
    const garis = { ...this.garis };
    const gayaOp: Op = g => {
      g.fillStyle(isi.warna, isi.alfa);
      g.lineStyle(garis.tebal, garis.warna, garis.alfa);
    };
    const ax = Math.floor((x0 - TEPI) / UKURAN);
    const bx = Math.floor((x1 + TEPI) / UKURAN);
    const ay = Math.floor((y0 - TEPI) / UKURAN);
    const by = Math.floor((y1 + TEPI) / UKURAN);
    for (let kx = ax; kx <= bx; kx++) {
      for (let ky = ay; ky <= by; ky++) {
        const kunci = `${kx},${ky}`;
        let p = this.potong.get(kunci);
        if (!p) {
          p = { kx, ky, ops: [], gaya: '', gambar: null, tekstur: null, pakai: 0 };
          this.potong.set(kunci, p);
        }
        if (p.gaya !== gaya) {
          p.ops.push(gayaOp);
          p.gaya = gaya;
        }
        for (const op of ops) p.ops.push(op);
      }
    }
  }

  fillStyle(warna: number, alfa = 1): this {
    this.isi = { warna, alfa };
    return this;
  }

  lineStyle(tebal: number, warna: number, alfa = 1): this {
    this.garis = { tebal, warna, alfa };
    return this;
  }

  fillEllipse(x: number, y: number, w: number, h: number, halus?: number): this {
    this.rekam(x - w / 2, y - h / 2, x + w / 2, y + h / 2, [g => g.fillEllipse(x, y, w, h, halus)]);
    return this;
  }

  strokeEllipse(x: number, y: number, w: number, h: number, halus?: number): this {
    const t = this.garis.tebal;
    this.rekam(x - w / 2 - t, y - h / 2 - t, x + w / 2 + t, y + h / 2 + t, [g => g.strokeEllipse(x, y, w, h, halus)]);
    return this;
  }

  fillCircle(x: number, y: number, r: number): this {
    this.rekam(x - r, y - r, x + r, y + r, [g => g.fillCircle(x, y, r)]);
    return this;
  }

  fillRect(x: number, y: number, w: number, h: number): this {
    this.rekam(Math.min(x, x + w), Math.min(y, y + h), Math.max(x, x + w), Math.max(y, y + h), [g => g.fillRect(x, y, w, h)]);
    return this;
  }

  fillRoundedRect(x: number, y: number, w: number, h: number, r?: number): this {
    this.rekam(x, y, x + w, y + h, [g => g.fillRoundedRect(x, y, w, h, r)]);
    return this;
  }

  strokeRoundedRect(x: number, y: number, w: number, h: number, r?: number): this {
    const t = this.garis.tebal;
    this.rekam(x - t, y - t, x + w + t, y + h + t, [g => g.strokeRoundedRect(x, y, w, h, r)]);
    return this;
  }

  fillTriangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): this {
    this.rekam(Math.min(x1, x2, x3), Math.min(y1, y2, y3), Math.max(x1, x2, x3), Math.max(y1, y2, y3), [g => g.fillTriangle(x1, y1, x2, y2, x3, y3)]);
    return this;
  }

  lineBetween(x1: number, y1: number, x2: number, y2: number): this {
    const t = this.garis.tebal;
    this.rekam(Math.min(x1, x2) - t, Math.min(y1, y2) - t, Math.max(x1, x2) + t, Math.max(y1, y2) + t, [g => g.lineBetween(x1, y1, x2, y2)]);
    return this;
  }

  beginPath(): this {
    this.jalur = [g => g.beginPath()];
    this.titik = [];
    return this;
  }

  moveTo(x: number, y: number): this {
    this.jalur.push(g => g.moveTo(x, y));
    this.titik.push(x, y);
    return this;
  }

  lineTo(x: number, y: number): this {
    this.jalur.push(g => g.lineTo(x, y));
    this.titik.push(x, y);
    return this;
  }

  closePath(): this {
    this.jalur.push(g => g.closePath());
    return this;
  }

  private tutupJalur(akhir: Op, pad: number): this {
    if (this.titik.length < 2) return this;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let i = 0; i < this.titik.length; i += 2) {
      x0 = Math.min(x0, this.titik[i]);
      x1 = Math.max(x1, this.titik[i]);
      y0 = Math.min(y0, this.titik[i + 1]);
      y1 = Math.max(y1, this.titik[i + 1]);
    }
    this.rekam(x0 - pad, y0 - pad, x1 + pad, y1 + pad, [...this.jalur, akhir]);
    return this;
  }

  fillPath(): this {
    return this.tutupJalur(g => g.fillPath(), 0);
  }

  strokePath(): this {
    return this.tutupJalur(g => g.strokePath(), this.garis.tebal);
  }

  private panggang(p: Potong): void {
    const r = this.resolusi;
    const sisi = Math.ceil((UKURAN + TEPI * 2) * r);
    let dt = this.sisa.pop() || null;
    if (!dt) {
      dt = this.scene.textures.addDynamicTexture(`lapisan-${this.seri}-${this.detak}-${p.kx}-${p.ky}`, sisi, sisi);
      if (!dt) return;
    }
    if (!this.kuas) this.kuas = new Phaser.GameObjects.Graphics(this.scene);
    const g = this.kuas;
    g.clear();
    for (const op of p.ops) op(g);
    const x0 = p.kx * UKURAN - TEPI;
    const y0 = p.ky * UKURAN - TEPI;
    g.setScale(r);
    dt.clear();
    dt.fill(this.latar, 1);
    dt.draw(g, -x0 * r, -y0 * r);
    dt.render();
    g.clear();
    p.tekstur = dt;
    if (!p.gambar) p.gambar = this.scene.add.image(x0, y0, dt.key).setOrigin(0, 0).setDepth(this.kedalaman);
    else p.gambar.setTexture(dt.key).setVisible(true);
    p.gambar.setScale(1 / r);
  }

  private lepas(p: Potong): void {
    if (p.tekstur) this.sisa.push(p.tekstur);
    p.tekstur = null;
    p.gambar?.setVisible(false);
  }

  perbarui(cam: Phaser.Cameras.Scene2D.Camera, cx: number, cy: number): void {
    this.detak++;
    if (!this.resolusi) this.resolusi = Math.max(0.5, Math.min(1.25, cam.zoom));
    const setW = cam.width / cam.zoom / 2;
    const setH = cam.height / cam.zoom / 2;
    let aktif = 0;
    let calon: Potong | null = null;
    let jarakCalon = Infinity;
    const jangkau = UKURAN * 0.6;
    const ax = Math.floor((cx - setW - jangkau) / UKURAN);
    const bx = Math.floor((cx + setW + jangkau) / UKURAN);
    const ay = Math.floor((cy - setH - jangkau) / UKURAN);
    const by = Math.floor((cy + setH + jangkau) / UKURAN);
    for (let kx = ax; kx <= bx; kx++) {
      for (let ky = ay; ky <= by; ky++) {
        const p = this.potong.get(`${kx},${ky}`);
        if (!p) continue;
        p.pakai = this.detak;
        aktif++;
        if (p.tekstur) continue;
        const x0 = kx * UKURAN;
        const y0 = ky * UKURAN;
        const dx = Math.max(x0 - (cx + setW), cx - setW - (x0 + UKURAN), 0);
        const dy = Math.max(y0 - (cy + setH), cy - setH - (y0 + UKURAN), 0);
        if (dx <= UKURAN * 0.25 && dy <= UKURAN * 0.25) {
          this.panggang(p);
          continue;
        }
        const d = dx + dy;
        if (d < jarakCalon) {
          jarakCalon = d;
          calon = p;
        }
      }
    }
    if (calon) this.panggang(calon);
    let terpakai = 0;
    for (const p of this.potong.values()) if (p.tekstur) terpakai++;
    const batas = aktif + 6;
    if (terpakai <= batas) return;
    const tua = [...this.potong.values()].filter(p => p.tekstur && p.pakai !== this.detak).sort((a, b) => a.pakai - b.pakai);
    for (const p of tua) {
      if (terpakai <= batas) break;
      this.lepas(p);
      terpakai--;
    }
  }

  hancurkan(): void {
    for (const p of this.potong.values()) {
      p.gambar?.destroy();
      if (p.tekstur) this.sisa.push(p.tekstur);
    }
    for (const dt of this.sisa) dt.destroy();
    this.sisa = [];
    this.potong.clear();
    this.kuas?.destroy();
    this.kuas = null;
  }
}
