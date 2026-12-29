// ¿Este equipo sirve para correr la batería? Se mira ANTES de probar, para que una falla del equipo no parezca una falla de la aplicación.
//   npm run comprobar
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { AQUI, HTML, RESULTADOS, sha } from '../rutas.mjs';
import { FIJO } from './fijo.mjs';

const req = createRequire(import.meta.url);
/** El mismo entorno para cada prueba, venga de donde venga. NAVEGADOR se quita: a una de las anteriores le alarga las esperas. */
export const ambiente = (mas = {}) => { const e = { ...process.env, TZ: FIJO.zona, LANG: FIJO.idioma, LC_ALL: FIJO.idioma, MF_ARGUMENTOS: JSON.stringify(FIJO.argumentos), ...mas }; delete e.NAVEGADOR; return e; };

/** Dibuja de verdad en 3D y lee el color que quedó: que el navegador diga que tiene WebGL no basta. */
async function navegador() {
  const { chromium } = req('@playwright/test'), b = await chromium.launch({ args: FIJO.argumentos });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 1000 } }), gl = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null; const d = g.getExtension('WEBGL_debug_renderer_info'), x = new Uint8Array(4); g.clearColor(0.2, 0.4, 0.6, 1); g.clear(g.COLOR_BUFFER_BIT); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, x); return { dibuja: [...x].join() === '51,102,153,255', renderizador: String(g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER)), version: String(g.getParameter(g.VERSION)) }; });
    const t = Date.now(); await p.goto(pathToFileURL(HTML).href); await p.getByText('Ejemplo: apartaestudio').first().click(); await p.locator('.diseno canvas').first().waitFor({ timeout: 60_000 }); const abre = Date.now() - t;
    return { version: b.version(), gl, abre, zona: await p.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone), agente: await p.evaluate(() => navigator.userAgent) };
  } finally { await b.close(); }
}
/** Los procesadores que de verdad se pueden usar: Docker puede dar menos de los que se ven. */
const nucleos = () => {
  const n = (f) => { try { return readFileSync(`/sys/fs/cgroup/${f}`, 'utf8').trim().split(' ').map(Number); } catch { return []; } }, [q2, p2] = n('cpu.max'), [q1] = n('cpu/cpu.cfs_quota_us'), [p1] = n('cpu/cpu.cfs_period_us');
  return Math.min(os.availableParallelism(), q2 > 0 ? q2 / p2 : Infinity, q1 > 0 ? q1 / p1 : Infinity);
};
export async function comprobar({ callado = false } = {}) {
  const l = [], mira = (que, hay, debe, si = hay === debe) => l.push({ que, hay: String(hay), debe: String(debe), bien: !!si }), linea = (c, a) => { const r = spawnSync(c, a, { encoding: 'utf8' }); return r.error ? '' : `${r.stdout}${r.stderr}`.trim(); };
  mira('Node', process.versions.node, FIJO.node); mira('npm', linea('npm', ['-v']), FIJO.npm); mira('Zona horaria', new Intl.DateTimeFormat('es', { timeZone: process.env.TZ }).resolvedOptions().timeZone, FIJO.zona); mira('Idioma', process.env.LC_ALL ?? '', FIJO.idioma);
  const candado = JSON.parse(readFileSync(path.join(AQUI, 'package-lock.json'), 'utf8')).packages, malas = Object.entries(candado).filter(([k, v]) => { if (!k) return false; const f = path.join(AQUI, k, 'package.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).version !== v.version : !v.optional; }).map(([k]) => k);
  mira('Dependencias iguales al candado', malas.length ? `distintas: ${malas.join(', ')}` : 'todas', 'todas'); mira('Playwright', req('@playwright/test/package.json').version, FIJO.playwright); mira('pdftotext', linea('pdftotext', ['-v']).match(/version ([\d.]+)/)?.[1] ?? 'no está', FIJO.pdftotext);
  mira('Procesadores', nucleos(), `${FIJO.nucleos} o más`, nucleos() >= FIJO.nucleos);
  mira('HTML final, SHA-256', existsSync(HTML) ? sha(HTML) : 'no está', process.env.MF_SHA ?? FIJO.sha256);
  let n = null;
  try { n = await navegador(); mira('Chromium', n.version, FIJO.chromium); mira('WebGL 2 dibuja', n.gl ? (n.gl.dibuja ? 'sí' : 'no: el color salió mal') : 'no: no hay WebGL 2', 'sí'); mira('Quién dibuja', n.gl?.renderizador ?? 'nadie', `contiene ${FIJO.webgl}`, n.gl?.renderizador.includes(FIJO.webgl)); mira('Zona horaria del navegador', n.zona, FIJO.zona); }
  catch (e) { mira('Chromium', `no abre: ${e.message.split('\n')[0]}`, FIJO.chromium); }
  const r = { apto: l.every((q) => q.bien), fecha: new Date().toISOString(), comprobaciones: l, equipo: { sistema: `${os.type()} ${os.release()} ${os.arch()}`, distribucion: existsSync('/etc/os-release') ? readFileSync('/etc/os-release', 'utf8').match(/PRETTY_NAME="(.*)"/)?.[1] : '', procesador: os.cpus()[0]?.model, nucleos: nucleos(), memoriaGB: Math.round(os.totalmem() / 2 ** 30), contenedor: existsSync('/.dockerenv') }, navegador: n };
  if (!callado) { console.log('\n==== El equipo ===='); for (const q of l) console.log(`${q.bien ? '✓' : '✗'} ${q.que}: ${q.hay}${q.bien ? '' : ` (debe ser ${q.debe})`}`); if (n) console.log(`  la aplicación abre con el 3D en ${n.abre} ms · ${r.equipo.nucleos} núcleos, ${r.equipo.memoriaGB} GB`); }
  mkdirSync(RESULTADOS, { recursive: true }); writeFileSync(path.join(RESULTADOS, 'entorno.json'), JSON.stringify(r, null, 1)); return r;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const r = await comprobar(); console.log(r.apto ? '\nEl equipo sirve.' : '\nEl equipo NO sirve: las pruebas no se corren así.'); process.exit(r.apto ? 0 : 3); }
