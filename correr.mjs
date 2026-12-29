// La batería contra el HTML final.
//   npm test                 todo
//   npm run unitarias        geometría, cálculos, archivos y azar, sin navegador
//   npm run navegador        de extremo a extremo, en un navegador de verdad
//   npm run anteriores       las pruebas que ya traía cada versión
// Antes mira que el equipo sirva. Deja resultados/RESULTADOS.md y resultados.json.
// Sale con 0 si todo pasó, 1 si algo falló o no se ejecutó, y 3 si el equipo no sirve (y entonces no prueba nada).
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { anteriores } from './anteriores.mjs';
import { ambiente, comprobar } from './entorno/comprobar.mjs';
import { deAmbiente } from './entorno/fallas.mjs';
import { FIJO } from './entorno/fijo.mjs';
import { AQUI, DATOS, FUENTE, HTML, RESULTADOS, sha } from './rutas.mjs';

const pide = process.argv[2] ?? 'todo', GRUPOS = ['unitarias', 'navegador', 'anteriores']; if (pide !== 'todo' && !GRUPOS.includes(pide)) { console.log(`Grupos: todo, ${GRUPOS.join(', ')}`); process.exit(2); }
if (!existsSync(HTML)) { console.log(`No está la aplicación: ${HTML}`); process.exit(2); }
Object.assign(process.env, { TZ: FIJO.zona, LANG: FIJO.idioma, LC_ALL: FIJO.idioma }); mkdirSync(RESULTADOS, { recursive: true });
// SOLO=palabras corre unas pocas, para mirar una falla: el informe dice que es parcial
const req = createRequire(import.meta.url), van = (g) => pide === 'todo' || pide === g, SOLO = process.env.SOLO, borrar = (f) => { if (existsSync(path.join(RESULTADOS, f))) writeFileSync(path.join(RESULTADOS, f), 'null'); }; for (const f of ['resultados.json', 'unitarias.json', 'navegador.json', 'azar-unitarias.json']) borrar(f);
const equipo = process.env.MF_COMPROBADO ? null : await comprobar(); if (equipo && !equipo.apto) { console.log('\nEl equipo NO sirve: no se corrió ninguna prueba. Lo que falta está arriba y en resultados/entorno.json.'); process.exit(3); }
const antes = sha(HTML), version = JSON.parse(readFileSync(path.join(FUENTE, 'package.json'), 'utf8')).version, inicio = new Date(), filas = [];
const correr = (args, cwd = AQUI) => new Promise((si) => { const h = spawn(process.execPath, args, { cwd, stdio: 'inherit', env: ambiente({ RESULTADOS }) }); h.on('exit', (c) => si(c ?? 1)); h.on('error', () => si(1)); });
const bin = (p, b) => path.join(path.dirname(req.resolve(`${p}/package.json`)), b), fresco = (f) => { const r = path.join(RESULTADOS, f); return existsSync(r) && JSON.parse(readFileSync(r, 'utf8')); };
/** estado: bien, mal, omitida o no ejecutada. Lo que no dejó resultado no se da por bueno. */
const limpio = (s) => s.replace(/\u001b\[[\d;]*m/g, ''), fila = (grupo, archivo, nombre, estado, seg = 0, porque = '', mas = {}) => filas.push({ grupo, archivo, nombre, estado, seg: Math.round(seg * 10) / 10, ...mas, ...(porque && { porque: limpio(porque).slice(0, 3000), ...(estado === 'mal' && { deAmbiente: deAmbiente(limpio(porque)) }) }) });

if (van('unitarias')) {
  console.log('\n==== Unitarias ===='); await correr([bin('vitest', 'vitest.mjs'), 'run', ...(SOLO ? ['-t', SOLO] : [])]); const r = fresco('unitarias.json');
  if (r) for (const f of r.testResults) { if (!f.assertionResults.length) fila('Unitarias', path.basename(f.name), 'el archivo entero', 'mal', 0, f.message || 'no hizo ninguna prueba'); for (const t of f.assertionResults) if (!SOLO || t.status === 'passed' || t.status === 'failed') fila('Unitarias', path.basename(f.name), t.fullName, t.status === 'passed' ? 'bien' : t.status === 'failed' ? 'mal' : 'omitida', (t.duration ?? 0) / 1000, t.failureMessages?.join(' ')); }
}
if (van('navegador')) {
  console.log('\n==== Navegador ===='); await correr([bin('@playwright/test', 'cli.js'), 'test', ...(SOLO ? ['-g', SOLO] : [])]); const r = fresco('navegador.json');
  const baja = (s, de) => { for (const q of s.specs ?? []) for (const t of q.tests) { const u = t.results.at(-1); fila('Navegador', path.basename(q.file), [...de, q.title].join(' › '), !u ? 'no ejecutada' : t.status === 'expected' && u.status === 'passed' ? 'bien' : t.status === 'skipped' ? 'omitida' : 'mal', (u?.duration ?? 0) / 1000, u?.errors?.map((e) => e.message).join('\n')); } for (const h of s.suites ?? []) baja(h, h.file === h.title ? de : [...de, h.title]); }; for (const s of (r && r.suites) || []) baja(s, []);
}
if (van('anteriores')) {
  console.log('\n==== Las que ya traía cada versión ===='); const dist = path.join(FUENTE, 'dist/index.html'), listo = path.join(FUENTE, 'listo/mueble-facil.html'), web = path.join(FUENTE, 'herramientas/web.mjs');
  mkdirSync(path.dirname(dist), { recursive: true }); copyFileSync(HTML, dist); if (sha(listo) !== antes) console.log(`✗ ${listo} no es el HTML que se prueba`);
  else { await correr([web], FUENTE); // la versión instalable no se guarda: se arma con este mismo HTML
    for (const f of await anteriores(SOLO && new RegExp(SOLO))) if (f.noEjecutada) fila('Anteriores', f.archivo, f.nombre, 'no ejecutada', 0, f.noEjecutada); else fila('Anteriores', f.archivo, f.nombre, f.mal || !f.bien ? 'mal' : f.saltadas ? 'omitida' : 'bien', f.seg, f.fallas.join(' · '), { comprobaciones: f.bien, ...(f.pasos?.length ? { partes: f.pasos } : {}) }); }
}
// Tiene que estar cada una de las que hay en el inventario, y ninguna más: una prueba que desaparece no puede pasar inadvertida.
const G = { unitarias: 'Unitarias', navegador: 'Navegador', anteriores: 'Anteriores' }, clave = (f) => `${f.grupo} · ${f.archivo} · ${f.nombre}`, hay = new Map(filas.map((f) => [clave(f), f])), debe = JSON.parse(readFileSync(path.join(DATOS, 'inventario.json'), 'utf8')).filter((f) => GRUPOS.some((g) => van(g) && G[g] === f.grupo));
if (!SOLO) for (const f of debe) { const r = hay.get(clave(f)); if (!r) fila(f.grupo, f.archivo, f.nombre, 'no ejecutada', 0, 'está en el inventario y no dejó resultado'); else if (r.estado === 'bien' && f.comprobaciones && r.comprobaciones !== f.comprobaciones) Object.assign(r, { estado: 'mal', porque: `hizo ${r.comprobaciones} comprobaciones y son ${f.comprobaciones}` }); }
const sobran = SOLO ? [] : [...hay.keys()].filter((k) => !debe.some((f) => clave(f) === k)), despues = sha(HTML), n = (e, g) => filas.filter((f) => f.estado === e && (!g || f.grupo === g)).length, grupos = [...new Set(filas.map((f) => f.grupo))], faltan = pide === 'todo' ? [] : GRUPOS.filter((g) => g !== pide), azarU = fresco('azar-unitarias.json');
const fall = path.join(RESULTADOS, 'fallidos'), guardados = existsSync(fall) ? readdirSync(fall) : [], pant = filas.filter((f) => /al azar por la pantalla/.test(f.nombre)), NO_CUBRE = readFileSync(path.join(AQUI, 'NO-CUBIERTO.md'), 'utf8').split('\n').filter((l) => l.startsWith('- ')), aparte = filas.filter((f) => f.deAmbiente);
const mal = n('mal') + n('no ejecutada') + n('omitida') + sobran.length + (antes === despues ? 0 : 1) + (filas.length ? 0 : 1), v = equipo?.navegador;
const md = `# Resultados de la regresión · Mueble Fácil ${version}

- **${mal ? 'CON FALLAS, OMITIDAS O SIN EJECUTAR' : 'Todo lo que se corrió pasó'}:** ${n('bien')} superadas, ${n('mal')} fallidas, ${n('omitida')} omitidas, ${n('no ejecutada')} no ejecutadas${SOLO ? `\n- **CORRIDA PARCIAL:** solo lo que dice «${SOLO}»` : `\n- El inventario pide ${debe.length} pruebas; ${sobran.length ? `sobran: ${sobran.join(', ')}` : 'no sobra ninguna'}`}
- Archivo probado: \`${path.basename(HTML)}\`
- SHA-256: \`${antes}\`${antes === despues ? ' (el mismo al empezar y al terminar)' : ` · **CAMBIÓ durante la prueba: ${despues}**`}
- Empezó: ${inicio.toISOString()} · duró ${Math.round((Date.now() - inicio) / 1000)} s
- Node ${process.version} · Playwright ${FIJO.playwright} · Chromium ${v?.version ?? FIJO.chromium} sin ventana · ${FIJO.zona} · un navegador a la vez
${v?.gl ? `- WebGL: ${v.gl.renderizador}\n` : ''}${aparte.length ? `- **${aparte.length} fallas parecen del equipo** (tiempo agotado o navegador caído). También cuentan como fallas.\n` : ''}${faltan.length ? `- **No se pidieron:** ${faltan.join(', ')}\n` : ''}${azarU && van('unitarias') ? `- Azar, cálculos: semillas ${azarU.semillas}; ${azarU.buenos} muebles buenos, ${azarU.frenados} frenados con explicación, ${azarU.fallidos} fallidos\n` : ''}${pant.length ? `- Azar, por la pantalla: ${pant.length} semillas (${pant.map((f) => f.nombre.match(/\d+$/)[0]).join(', ')}), ${pant.filter((f) => f.estado === 'mal').length} fallidas\n` : ''}- Casos fallidos guardados: ${guardados.length ? guardados.join(', ') : 'ninguno'}

| Grupo | Superadas | Fallidas | Omitidas | No ejecutadas |
|---|---:|---:|---:|---:|
${grupos.map((g) => `| ${g} | ${n('bien', g)} | ${n('mal', g)} | ${n('omitida', g)} | ${n('no ejecutada', g)} |`).join('\n')}
${grupos.includes('Anteriores') ? `\nEn «Anteriores» cada renglón es un programa con muchas comprobaciones adentro: ${filas.reduce((s, f) => s + (f.comprobaciones ?? 0), 0)} en total.\n` : ''}${filas.some((f) => f.estado !== 'bien') ? `\n## Lo que no pasó\n\n${filas.filter((f) => f.estado !== 'bien').map((f) => `- **${f.estado}** · ${f.archivo} · ${f.nombre}${f.porque ? `: ${f.porque.replace(/\s+/g, ' ').slice(0, 600)}` : ''}`).join('\n')}\n` : ''}
## Una por una

| | Prueba | Segundos |
|---|---|---:|
${filas.map((f) => `| ${{ bien: '✓', mal: '✗', omitida: 'omitida', 'no ejecutada': 'no ejecutada' }[f.estado]} | ${f.archivo} · ${f.nombre.replaceAll('|', '/')}${f.comprobaciones ? ` (${f.comprobaciones} comprobaciones)` : ''} | ${f.seg} |`).join('\n')}

## Lo que esta batería no cubre

${NO_CUBRE.join('\n')}
`;
writeFileSync(path.join(RESULTADOS, 'RESULTADOS.md'), md); writeFileSync(path.join(RESULTADOS, 'resultados.json'), JSON.stringify({ version, archivo: path.basename(HTML), sha256: antes, sha256Final: despues, inicio, segundos: Math.round((Date.now() - inicio) / 1000), parcial: SOLO ?? null, superadas: n('bien'), fallidas: n('mal'), omitidas: n('omitida'), noEjecutadas: n('no ejecutada'), sobran, noPedidas: faltan, comprobacionesAnteriores: filas.reduce((s, f) => s + (f.comprobaciones ?? 0), 0), azar: azarU, casosFallidos: guardados, filas }, null, 1));
console.log(`\n${n('bien')} superadas, ${n('mal')} fallidas, ${n('omitida')} omitidas, ${n('no ejecutada')} no ejecutadas\nSHA-256 ${antes}\nVer ${path.relative(process.cwd(), path.join(RESULTADOS, 'RESULTADOS.md'))}`); process.exit(mal ? 1 : 0);
