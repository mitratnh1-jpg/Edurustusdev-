import { Component, type ErrorInfo, type ReactNode } from 'react';
import { muatVersiBaru } from '../lib/versiBaru';

export class Batas extends Component<{ children: ReactNode }, { gagal: boolean }> {
  state = { gagal: false };
  static getDerivedStateFromError() { return { gagal: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('Akun: galat tampilan', error, info.componentStack); void muatVersiBaru(); }
  render() {
    if (!this.state.gagal) return this.props.children;
    return (
      <section role="alert" className="rt-card p-5">
        <h2 className="text-lg font-semibold">Bagian ini gagal ditampilkan</h2>
        <p className="mt-1 text-sm text-neutral-700">Koneksi terputus atau ada versi baru halaman ini. Data Anda tidak berubah. Muat ulang halaman, atau pilih tab lain.</p>
        <button type="button" className="rt-btn rt-btn-primary mt-3" onClick={() => window.location.reload()}>Muat ulang</button>
      </section>
    );
  }
}
