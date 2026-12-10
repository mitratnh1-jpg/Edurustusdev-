import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Hanya panel admin (React) yang dibangun Vite → /admin/. Situs publik dirender Worker (SSR) agar HTML-nya langsung berisi konten.
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, rollupOptions: { input: { admin: resolve(__dirname, 'admin/index.html') } } },
  server: { fs: { allow: ['..'] }, proxy: { '/api': 'http://localhost:8787', '/media': 'http://localhost:8787' } },
});
