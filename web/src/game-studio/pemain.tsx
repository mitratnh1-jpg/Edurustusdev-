import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import css from './index.css?inline';
import { StudentLinkView } from './components/StudentLinkView';

const gaya = document.createElement('style');
gaya.textContent = css;
document.head.appendChild(gaya);

let data: unknown = null;
try {
  data = JSON.parse(document.getElementById('rutus-game-data')?.textContent || 'null');
} catch {
  data = null;
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <StudentLinkView raw={data} offline />
    </StrictMode>,
  );
}
