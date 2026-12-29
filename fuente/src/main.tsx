import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './vistas/App';
import './estilos.css';

// publicada en una página: se instala y sigue sirviendo sin internet
if (window.location.protocol.startsWith('http') && 'serviceWorker' in navigator && import.meta.env.PROD) {
  const l = document.createElement('link');
  l.rel = 'manifest'; l.href = './manifest.webmanifest';
  document.head.append(l);
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* sigue sirviendo con internet */ }); });
}
void navigator.storage?.persist?.().catch(() => false); // que el navegador no borre los proyectos por falta de espacio

createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>);
