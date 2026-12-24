import React, { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';

interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'flexible' | 'compact';
  language?: string;
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  'timeout-callback'?: () => void;
  'error-callback'?: (errorCode?: string) => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no-window'));
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      script.remove();
      reject(new Error('turnstile-script-failed'));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export interface TurnstileHandle {
  reset: () => void;
}

interface TurnstileWidgetProps {
  siteKey: string;
  action?: string;
  onToken: (token: string | null) => void;
  onError?: (message: string) => void;
}

export const TurnstileWidget = forwardRef<TurnstileHandle, TurnstileWidgetProps>(
  ({ siteKey, action = 'login', onToken, onError }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);
    const onTokenRef = useRef(onToken);
    const onErrorRef = useRef(onError);

    useEffect(() => {
      onTokenRef.current = onToken;
      onErrorRef.current = onError;
    }, [onToken, onError]);

    useImperativeHandle(ref, () => ({
      reset: () => {
        onTokenRef.current(null);
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.reset(widgetIdRef.current);
          } catch {
          }
        }
      },
    }));

    useLayoutEffect(() => {
      const el = containerRef.current;
      if (el) el.style.minHeight = el.clientWidth < 300 ? '140px' : '65px';
    }, []);

    useEffect(() => {
      let cancelled = false;

      loadTurnstileScript()
        .then(() => {
          if (cancelled || !containerRef.current || !window.turnstile) return;
          const narrow = containerRef.current.clientWidth < 300;
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            action,
            theme: 'light',
            language: 'id',
            size: narrow ? 'compact' : 'flexible',
            callback: (token) => onTokenRef.current(token),
            'expired-callback': () => onTokenRef.current(null),
            'timeout-callback': () => onTokenRef.current(null),
            'error-callback': (code) => {
              onTokenRef.current(null);
              onErrorRef.current?.(
                `Verifikasi keamanan gagal${code ? ` (kode ${code})` : ''}. Muat ulang halaman lalu coba lagi.`
              );
            },
          });
        })
        .catch(() => {
          if (!cancelled) {
            onTokenRef.current(null);
            onErrorRef.current?.(
              'Verifikasi keamanan tidak dapat dimuat. Periksa koneksi internet atau pemblokir iklan, lalu muat ulang halaman.'
            );
          }
        });

      return () => {
        cancelled = true;
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
          }
        }
        widgetIdRef.current = null;
      };
    }, [siteKey, action]);

    return <div ref={containerRef} className="au-tsw" />;
  }
);

TurnstileWidget.displayName = 'TurnstileWidget';
