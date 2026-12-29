import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { FUENTE, RESULTADOS } from './rutas.mjs';
export default defineConfig({
  resolve: { alias: { '@motor': path.join(FUENTE, 'src/motor'), '@geometria': path.join(FUENTE, 'src/geometria') } },
  server: { fs: { strict: false } },
  test: { include: ['unitarias/**/*.test.ts'], testTimeout: 60_000, allowOnly: false, reporters: ['default', ['json', { outputFile: path.join(RESULTADOS, 'unitarias.json') }], ['junit', { outputFile: path.join(RESULTADOS, 'unitarias.xml') }]] },
});
