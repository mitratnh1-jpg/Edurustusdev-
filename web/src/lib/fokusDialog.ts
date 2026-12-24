const MODAL = '[aria-modal="true"]';
const BISA_FOKUS = 'a[href],button,input,select,textarea,iframe,summary,[tabindex],[contenteditable="true"]';
const TUTUP = '[data-tutup],.tombol-keluar,.btn.keluar,button[aria-label^="Tutup"]';

interface Terbuka { el: HTMLElement; pemicu: HTMLElement | null; disentuh: boolean }

const tampak = (el: HTMLElement): boolean => el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const diDalamModal = (el: Element | null): boolean => !!el?.closest(MODAL);

function daftarFokus(el: HTMLElement): HTMLElement[] {
  return [...el.querySelectorAll<HTMLElement>(BISA_FOKUS)].filter((x) => x.tabIndex >= 0 && !(x as HTMLButtonElement).disabled && tampak(x));
}

let terpasang = false;

export function pasangFokusDialog(opsi: { escape?: boolean } = {}): void {
  if (terpasang || typeof MutationObserver === 'undefined') return;
  terpasang = true;
  const tumpukan: Terbuka[] = [];
  let terakhir: HTMLElement | null = null, dijadwalkan = false;
  const atas = (): Terbuka | undefined => tumpukan[tumpukan.length - 1];

  const periksa = () => {
    dijadwalkan = false;
    const kini = [...document.querySelectorAll<HTMLElement>(MODAL)].filter(tampak);
    const tertutup = tumpukan.filter((d) => !kini.includes(d.el));
    for (const d of tertutup) tumpukan.splice(tumpukan.indexOf(d), 1);
    const baru = kini.filter((el) => !tumpukan.some((d) => d.el === el));
    for (const el of baru) {
      const pemicu = tertutup[0]?.pemicu && !(terakhir && tampak(terakhir)) ? tertutup[0].pemicu : terakhir;
      tumpukan.push({ el, pemicu: pemicu && !el.contains(pemicu) ? pemicu : null, disentuh: false });
      if (!el.contains(document.activeElement)) {
        if (!el.hasAttribute('tabindex')) { el.tabIndex = -1; el.style.outline = 'none'; }
        el.focus({ preventScroll: true });
      }
    }
    if (baru.length || !tertutup.length) return;
    const aktif = document.activeElement;
    if (aktif && aktif !== document.body && aktif.isConnected) return;
    const tujuan = tertutup.map((d) => d.pemicu).find((x) => x && tampak(x)) || atas()?.el;
    tujuan?.focus({ preventScroll: true });
  };
  const jadwalkan = () => { if (!dijadwalkan) { dijadwalkan = true; requestAnimationFrame(periksa); } };

  const ingat = (e: Event) => {
    const t = e.target instanceof HTMLElement ? e.target : null, el = t?.closest<HTMLElement>(BISA_FOKUS) || null;
    const d = atas();
    if (d && t && d.el.contains(t)) { if (e.type !== 'focusin' && !t.closest(TUTUP)) d.disentuh = true; }
    if (el && !el.matches(MODAL) && (!d || d.el.contains(el) || !diDalamModal(el))) terakhir = el;
  };
  document.addEventListener('focusin', ingat, true);
  document.addEventListener('click', ingat, true);
  document.addEventListener('input', ingat, true);

  document.addEventListener('keydown', (e) => {
    const d = atas();
    if (!d || e.defaultPrevented || !tampak(d.el)) return;
    if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const isi = daftarFokus(d.el), aktif = document.activeElement as HTMLElement | null;
      if (!isi.length) { e.preventDefault(); d.el.focus({ preventScroll: true }); return; }
      const awal = isi[0], akhir = isi[isi.length - 1], diLuar = !aktif || !d.el.contains(aktif);
      if (e.shiftKey ? diLuar || aktif === d.el || aktif === awal : diLuar || aktif === akhir) { e.preventDefault(); (e.shiftKey ? akhir : awal).focus(); }
      return;
    }
    if (e.key !== 'Escape' || opsi.escape === false || e.isComposing) return;
    setTimeout(() => {
      if (e.defaultPrevented || atas() !== d || !tampak(d.el)) return;
      const x = d.el.querySelector<HTMLElement>(TUTUP);
      if (!x) return;
      if (d.disentuh && d.el.querySelector('input:not([type="hidden"]),textarea,select')) x.focus();
      else x.click();
    }, 0);
  });

  new MutationObserver(jadwalkan).observe(document.documentElement, { childList: true, subtree: true });
  jadwalkan();
}
