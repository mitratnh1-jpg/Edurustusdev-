import React from 'react';
import { clearAllStored } from './rpp/utils/persistence';

interface State {
  error: Error | null;
}

/**
 * Pengaman tampilan: bila ada galat saat aplikasi dirender, tampilkan pesan dan jalan keluar
 * (muat ulang atau hapus data tersimpan) sebagai pengganti halaman kosong.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Perangkat Ajar: galat tampilan', error, info.componentStack);
  }

  private resetData = () => {
    try {
      clearAllStored();
    } catch {
      /* penyimpanan tidak tersedia */
    }
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ maxWidth: 520, margin: '12vh auto', padding: 24, fontFamily: 'system-ui, sans-serif', color: '#0d0d0e' }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>Aplikasi gagal ditampilkan</h1>
        <p style={{ fontSize: 14, lineHeight: 1.6, color: '#4b4b52' }}>
          Muat ulang halaman. Bila masih sama, data tersimpan di browser ini mungkin bermasalah: hapus data tersimpan
          lalu muat ulang (ekspor Excel dulu bila data masih diperlukan).
        </p>
        <pre style={{ fontSize: 12, background: '#f4f1ee', padding: 12, borderRadius: 8, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {String(this.state.error.message || this.state.error)}
        </pre>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => window.location.reload()} style={{ padding: '10px 14px', borderRadius: 7, border: '1px solid #0369A1', background: '#0369A1', color: '#fff', cursor: 'pointer' }}>
            Muat ulang
          </button>
          <button type="button" onClick={this.resetData} style={{ padding: '10px 14px', borderRadius: 7, border: '1px solid #e7a9a3', background: '#fff', color: '#9b1c12', cursor: 'pointer' }}>
            Hapus data tersimpan, lalu muat ulang
          </button>
        </div>
      </div>
    );
  }
}
