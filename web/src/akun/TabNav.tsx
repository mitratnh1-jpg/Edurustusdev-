import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';

export type TabItem = { id: string; label: string };

export function TabNav({ items, active, onPick }: { items: TabItem[]; active: string; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });

  const geser = edge.left || edge.right;

  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdge({ left: el.scrollLeft > 2, right: el.scrollLeft < max - 2 });
  }, []);

  useEffect(() => {
    measure();
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, items.length]);

  useEffect(() => {
    const el = box.current;
    const t = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!el || !t) return;
    const a = t.offsetLeft - el.offsetLeft;
    if (a < el.scrollLeft) el.scrollTo({ left: a - 8 });
    else if (a + t.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollTo({ left: a + t.offsetWidth - el.clientWidth + 8 });
  }, [active, items.length, geser]);

  const shift = (dir: number) => {
    const el = box.current;
    if (el) el.scrollBy({ left: dir * Math.max(120, el.clientWidth * 0.7), behavior: 'smooth' });
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
    let i = items.findIndex(t => t.id === active);
    if (e.key in keys) i = (i + keys[e.key] + items.length) % items.length;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = items.length - 1;
    else return;
    e.preventDefault();
    onPick(items[i].id);
    box.current?.querySelectorAll<HTMLElement>('[role="tab"]')[i]?.focus();
  };

  return (
    <div className={`rt-tabnav mt-5${geser ? "" : " rt-tabnav-fit"}`}>
      <button type="button" className="rt-tabnav-arrow" aria-label="Geser tab ke kiri" disabled={!edge.left} onClick={() => shift(-1)}>‹</button>
      <div ref={box} role="tablist" aria-label="Bagian akun" className="rt-tabnav-list" onScroll={measure} onKeyDown={onKey}>
        {items.map(t => (
          <button key={t.id} role="tab" type="button" aria-selected={active === t.id} tabIndex={active === t.id ? 0 : -1} className="rt-tab shrink-0" onClick={() => onPick(t.id)}>{t.label}</button>
        ))}
      </div>
      <button type="button" className="rt-tabnav-arrow" aria-label="Geser tab ke kanan" disabled={!edge.right} onClick={() => shift(1)}>›</button>
    </div>
  );
}
