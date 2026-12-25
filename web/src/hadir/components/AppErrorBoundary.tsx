import React from 'react';
import { muatVersiBaru } from '../../lib/versiBaru';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Kesalahan tidak dikenal.',
    };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    console.error('[AppErrorBoundary] Render error:', error, errorInfo);
    void muatVersiBaru();
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f4f1ee] p-5">
        <section className="w-full max-w-md rounded-2xl border border-[#e5e0da] bg-white p-6 text-center shadow-xl">
          <h1 className="text-lg font-bold text-slate-900">Aplikasi mengalami kendala</h1>
          <p className="mt-2 text-sm font-medium leading-relaxed text-slate-600">
            Halaman tidak dapat ditampilkan dengan benar. Muat ulang aplikasi untuk mencoba lagi.
          </p>
          {import.meta.env.DEV && this.state.message && (
            <pre className="mt-4 max-h-32 overflow-auto rounded-xl bg-slate-100 p-3 text-left text-xs text-rose-800">
              {this.state.message}
            </pre>
          )}
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 rounded-2xl border border-[#e5e0da] bg-[#e0f2fe] px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm"
          >
            Muat Ulang
          </button>
        </section>
      </main>
    );
  }
}
