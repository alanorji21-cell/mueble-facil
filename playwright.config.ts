import { defineConfig } from '@playwright/test';
import path from 'node:path';
import { FIJO } from './entorno/fijo.mjs';
import { RESULTADOS } from './rutas.mjs';

export default defineConfig({
  testDir: './navegador', fullyParallel: true, workers: Number(process.env.TRABAJADORES ?? FIJO.trabajadores), timeout: 120_000, expect: { timeout: 15_000 },
  retries: 0, forbidOnly: true, // una prueba que pasa a la segunda no pasa
  outputDir: path.join(RESULTADOS, 'fallas'),
  reporter: [['list'], ['json', { outputFile: path.join(RESULTADOS, 'navegador.json') }], ['junit', { outputFile: path.join(RESULTADOS, 'navegador.xml') }], ['html', { outputFolder: path.join(RESULTADOS, 'navegador-html'), open: 'never' }]],
  // un navegador nuevo y sin nada en el camino, con el 3D dibujado por el procesador
  use: { browserName: 'chromium', screenshot: 'only-on-failure', trace: 'off', launchOptions: { args: FIJO.argumentos, ...(process.env.MF_SIN_NAVEGADOR ? { executablePath: '/no/hay/navegador' } : {}) } },
});
