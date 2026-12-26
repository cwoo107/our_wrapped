import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { App } from './app/App';

// Give the display face a moment to arrive so the first thing anyone sees is not Georgia.
const fonts = Promise.all(['900 40px "Fraunces Variable"', 'italic 900 40px "Fraunces Variable"', '500 16px "Instrument Sans Variable"'].map((f) => document.fonts.load(f)));
void Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))])
  .catch(() => undefined)
  .then(() =>
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );
