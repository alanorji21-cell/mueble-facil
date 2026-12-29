// Arma dist-web/: la misma aplicación para publicarla en una página e instalarla en la tableta.
//   npm run build && npm run web      (después se sube la carpeta dist-web completa)
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const R = path.resolve(import.meta.dirname, '..'), D = path.join(R, 'dist-web');
rmSync(D, { recursive: true, force: true }); mkdirSync(D);
copyFileSync(path.join(R, 'dist/index.html'), path.join(D, 'index.html'));
const serie = createHash('sha256').update(readFileSync(path.join(D, 'index.html'))).digest('hex').slice(0, 12);
for (const n of [192, 512]) copyFileSync(path.join(R, `herramientas/icono-${n}.png`), path.join(D, `icono-${n}.png`));
writeFileSync(path.join(D, 'manifest.webmanifest'), JSON.stringify({
  name: 'Mueble fácil', short_name: 'Mueble fácil', lang: 'es', start_url: './', scope: './', display: 'standalone', background_color: '#f4f5f2', theme_color: '#234e44',
  icons: [192, 512].map((n) => ({ src: `icono-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
}, null, 1));
writeFileSync(path.join(D, 'sw.js'), `// Guarda la aplicación en el equipo. Los proyectos no pasan por aquí.
const CAJA = 'mueble-facil-${serie}', TODO = ['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CAJA).then((c) => c.addAll(TODO)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('mueble-facil-') && k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const copia = r.clone(); void caches.open(CAJA).then((c) => c.put('./', copia)); }
      return r;
    }).catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
`);
console.log('dist-web lista ·', serie);
