import { useEffect, useRef, useState } from 'react';

type Gis = {
  accounts: { id: {
    initialize: (o: Record<string, unknown>) => void;
    renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    cancel: () => void;
  } };
};
declare global { interface Window { google?: Gis } }

const SRC = 'https://accounts.google.com/gsi/client';
let loading: Promise<Gis> | null = null;

function load(): Promise<Gis> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!loading) loading = new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = SRC; s.async = true;
    s.onload = () => window.google?.accounts?.id ? ok(window.google) : fail(new Error('gis'));
    s.onerror = () => { loading = null; fail(new Error('gis')); };
    document.head.appendChild(s);
  });
  return loading;
}

function randomNonce() {
  const b = new Uint8Array(32); crypto.getRandomValues(b);
  return Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
}

async function sha256(t: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return Array.from(new Uint8Array(d), x => x.toString(16).padStart(2, '0')).join('');
}

export function GoogleButton({ clientId, text, onToken, onFail }: { clientId: string; text: 'signin_with' | 'signup_with' | 'continue_with'; onToken: (token: string, nonce: string) => void; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef({ onToken, onFail });
  cb.current = { onToken, onFail };
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    let tunda = 0;
    let pantau: ResizeObserver | null = null;
    (async () => {
      try {
        const g = await load();
        const raw = randomNonce();
        const hashed = await sha256(raw);
        if (!live || !box.current) return;
        g.accounts.id.initialize({
          client_id: clientId,
          nonce: hashed,
          ux_mode: 'popup',
          auto_select: false,
          itp_support: true,
          use_fedcm_for_button: true,
          callback: (r: { credential?: string }) => r.credential ? cb.current.onToken(r.credential, raw) : cb.current.onFail(),
        });
        const el = box.current;
        let lebar = 0;
        const gambar = () => {
          const w = Math.max(200, Math.min(400, Math.floor(el.clientWidth || 320)));
          if (!live || w === lebar) return;
          lebar = w;
          el.replaceChildren();
          g.accounts.id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'rectangular', text, logo_alignment: 'center', width: w, locale: 'id' });
        };
        gambar();
        pantau = new ResizeObserver(() => { clearTimeout(tunda); tunda = window.setTimeout(gambar, 150); });
        pantau.observe(el);
        setReady(true);
      } catch {
        if (live) cb.current.onFail();
      }
    })();
    return () => { live = false; clearTimeout(tunda); pantau?.disconnect(); window.google?.accounts?.id?.cancel(); };
  }, [clientId, text]);

  return <div className="au-gis" aria-busy={!ready}><div ref={box} /></div>;
}
