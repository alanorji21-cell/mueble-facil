import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

const nada = fileURLToPath(new URL('./src/exportar/nada.ts', import.meta.url));

// Todo queda en un solo index.html: se abre con doble clic, sin servidor.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  // jsPDF trae piezas para convertir páginas web que aquí no se usan
  resolve: { alias: { html2canvas: nada, dompurify: nada, canvg: nada } },
  build: { assetsInlineLimit: 10_000_000, chunkSizeWarningLimit: 6000 },
  test: { include: ['pruebas/motor/**/*.test.ts', 'pruebas/regresion/**/*.test.ts'] },
});
