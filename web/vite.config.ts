import { build, defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

// Panel admin (React) → /admin/. Lesson Planner (Perangkat Ajar Terpadu, React + Tailwind) → /tools/lesson-planner/. Assessment Studio (Kisi-Kisi & Kartu Soal, React + Tailwind) → /tools/assessment-studio/. Learning Media Studio (pembuat slide materi mandiri, memakai kode slide Lesson Planner) → /tools/learning-media-studio/.
// Situs publik dirender Worker (SSR) agar HTML-nya langsung berisi konten. Alat guru lain tetap berkas statis di public/tools.
const pemainGame = (): Plugin => ({
  name: 'rutusdev-pemain-game',
  apply: 'build',
  async closeBundle() {
    await build({
      configFile: false,
      root: __dirname,
      logLevel: 'warn',
      plugins: [react(), tailwindcss()],
      define: { 'process.env.NODE_ENV': JSON.stringify('production') },
      build: {
        outDir: resolve(__dirname, 'dist/tools/game-studio'),
        emptyOutDir: false,
        target: 'es2020',
        copyPublicDir: false,
        lib: { entry: resolve(__dirname, 'src/game-studio/pemain.tsx'), formats: ['iife'], name: 'RutusPemain', fileName: () => 'pemain.js' },
        rollupOptions: { output: { inlineDynamicImports: true } },
      },
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), pemainGame()],
  build: {
    outDir: 'dist', emptyOutDir: true, target: 'es2020', cssCodeSplit: true, chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: { admin: resolve(__dirname, 'admin/index.html'), lessonPlanner: resolve(__dirname, 'tools/lesson-planner/index.html'), assessmentStudio: resolve(__dirname, 'tools/assessment-studio/index.html'), learningMediaStudio: resolve(__dirname, 'tools/learning-media-studio/index.html'), gameStudio: resolve(__dirname, 'tools/game-studio/index.html'), hadir: resolve(__dirname, 'tools/hadir/index.html'),
        akun: resolve(__dirname, 'akun/index.html') },
      // pustaka Excel besar dipisah agar tidak ikut termuat di tempat lain
      output: { manualChunks: (id: string) => (id.includes('node_modules') ? (id.includes('xlsx') ? 'vendor-xlsx' : /node_modules\/(react|react-dom|scheduler)\//.test(id) ? 'vendor-react' : undefined) : undefined) },
    },
  },
  server: { fs: { allow: ['..'] }, proxy: { '/api': 'http://localhost:8787', '/media': 'http://localhost:8787' } },
});
