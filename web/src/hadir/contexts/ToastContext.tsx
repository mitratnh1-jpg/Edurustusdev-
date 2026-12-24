import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { setQueryErrorHandler } from '../lib/queryClient';

interface ToastAction {
  label: string;
  onClick: () => void;
}

type ShowToast = (title: string, desc: string, action?: ToastAction) => void;

interface ToastContextValue {
  showToast: ShowToast;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TOAST_DURATION_MS = 3200;
const TOAST_AKSI_MS = 9000;

/**
 * Satu-satunya tempat notifikasi toast. Hook data (mutation/query) memakai
 * `useToast()` sehingga App.tsx tidak perlu meneruskan `showToast` ke mana-mana.
 */
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<{ title: string; desc: string; action?: ToastAction } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback<ShowToast>((title, desc, action) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ title, desc, action });
    timerRef.current = setTimeout(() => setToast(null), action ? TOAST_AKSI_MS : TOAST_DURATION_MS);
  }, []);

  // Error dari useQuery (lewat QueryCache.onError) ikut tampil sebagai toast.
  useEffect(() => {
    setQueryErrorHandler((title, desc) => showToast(title, desc));
    return () => {
      setQueryErrorHandler(null);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [showToast]);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <div role="status" className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm z-50 bg-white text-slate-900 px-4 py-3 rounded-2xl shadow-sm border border-[#e5e0da] flex items-start gap-3 animate-in slide-in-from-top duration-200">
          <div className="p-1 rounded-xl bg-[#dcfce7] border border-[#e5e0da] text-emerald-900 mt-0.5">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold">{toast.title}</h4>
            <p className="text-[11px] text-slate-600 mt-0.5 font-medium">{toast.desc}</p>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  const { onClick } = toast.action!;
                  setToast(null);
                  onClick();
                }}
                className="mt-1.5 px-3 py-1.5 rounded-xl bg-[#0369a1] hover:bg-[#0284c7] text-white text-xs font-bold cursor-pointer"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
