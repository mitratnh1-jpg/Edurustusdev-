import React from 'react';
import { KUNCI_LMS } from './simpanan';

interface State { error: Error | null }

/**
 * Pengaman tampilan Learning Media Studio. Tombol hapus hanya menghapus data studio ini
 * (kunci milik sendiri), bukan data Lesson Planner yang berbagi origin yang sama.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error, info: React.ErrorInfo) { console.error('Learning Media Studio: galat tampilan', error, info.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="max-w-xl mx-auto p-6 space-y-3">
        <h1 className="text-xl font-bold">Terjadi kendala saat menampilkan studio</h1>
        <p className="text-sm">Muat ulang halaman. Bila masih terjadi, hapus data studio ini (slide yang tersimpan di peramban akan hilang; Lesson Planner tidak terpengaruh).</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rt-btn rt-btn-primary" onClick={() => window.location.reload()}>Muat ulang</button>
          <button type="button" className="rt-btn rt-btn-danger" onClick={() => { try { localStorage.removeItem(KUNCI_LMS); } catch { /* abaikan */ } window.location.reload(); }}>Hapus data studio ini</button>
        </div>
      </div>
    );
  }
}
