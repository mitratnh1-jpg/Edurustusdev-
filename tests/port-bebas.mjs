import { createServer } from 'node:net';

export const portBebas = () => new Promise((selesai, gagal) => {
  const s = createServer();
  s.once('error', gagal);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => selesai(port)); });
});
