// Las unitarias corren sobre el código fuente. Esto prueba que ese código ES el del HTML que se entrega: se compila aquí mismo y se comparan las huellas.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { expect, it } from 'vitest';
import { AQUI, FUENTE, HTML, sha } from '../rutas.mjs';
it('el código de las unitarias compila exactamente al HTML probado', () => {
  const vite = path.join(path.dirname(createRequire(path.join(FUENTE, 'package.json')).resolve('vite/package.json')), 'bin/vite.js'), d = mkdtempSync(path.join(AQUI, '.compilado-'));
  try { execFileSync(process.execPath, [vite, 'build', '--outDir', d, '--emptyOutDir'], { cwd: FUENTE, stdio: 'pipe', env: { ...process.env, NODE_ENV: 'production', VITEST: undefined } as NodeJS.ProcessEnv }); expect(sha(path.join(d, 'index.html'))).toBe(sha(HTML)); } finally { rmSync(d, { recursive: true, force: true }); }
});
