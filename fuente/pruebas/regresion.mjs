// La batería completa, por grupos. Deja la cuenta de bien, mal y no ejecutadas.
//   npm run regresion                    todo (unos 8 minutos)
//   npm run regresion -- motor           solo cálculos, sin navegador (segundos)
//   npm run regresion -- editor          sin las tres pruebas largas de antes (unos 3 minutos)
//   npm run regresion -- grupo=diagonal  solo lo que tenga esa palabra
//   SEMILLA=17 npm run regresion -- grupo=azar     repite un caso al azar;  SEMILLAS=3000 corre más
// Resultados: pruebas/salida-regresion/RESULTADOS.md y resultados.json. Los casos al azar que fallen: pruebas/regresion/fallidos/
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), APP = path.dirname(AQUI), SALIDA = path.join(AQUI, 'salida-regresion'), CLAVE = process.argv.slice(2), modo = CLAVE.find((q) => ['motor', 'editor'].includes(q)) ?? 'todo', filtro = CLAVE.find((q) => q.startsWith('grupo='))?.slice(6);
const malos = CLAVE.filter((q) => q !== modo && !q.startsWith('grupo=')); if (malos.length) { console.log(`No conozco: ${malos.join(', ')}`); process.exit(2); }
rmSync(SALIDA, { recursive: true, force: true }); mkdirSync(SALIDA, { recursive: true });
const sha = (f) => (existsSync(f) ? createHash('sha256').update(readFileSync(f)).digest('hex') : null), DIST = path.join(APP, 'dist/index.html'), LISTO = path.join(APP, 'listo/mueble-facil.html');
const UNITARIAS = [['1. Geometría y cálculos', 'geometria'], ['2. Relaciones paramétricas', 'relaciones'], ['3. Persistencia y migración', 'persistencia.'], ['3. Persistencia: igual que la 5.3.0', 'persistencia-530'], ['5. Correspondencia documental', 'documentos'], ['6. Bloqueos y aprobaciones', 'bloqueos'], ['Casos al azar', 'azar']];
const E = '4. Interfaz, de extremo a extremo', nav = (nombre, f, partes, o = {}) => partes.map((p) => ({ grupo: E, nombre: p ? `${nombre}: ${p}` : nombre, f, parte: p, ...o }));
const NAVEGADOR = [
  ...nav('diagonal', 'diagonal.cjs', ['costado', 'entrepano', 'invalida', 'aprobar', 'anterior']), ...nav('editor', 'editor.cjs', ['frentes', 'tableros', 'copias', 'avisos', 'cajonera']), ...nav('personalizado', 'personalizado.cjs', ['flujo', 'viejo', 'limites', 'celular']),
  ...nav('general', 'general.cjs', [null]), ...nav('confirmar', 'confirmar.cjs', [null]), ...nav('referencias', 'referencias.cjs', [null]), ...nav('planos', 'planos.cjs', [null], { args: ['CLN-F', 'KLA-F'].map((k) => path.join(AQUI, `datos/${k}.json`)), largo: true }), ...nav('visita de CLN-F y KLA-F', 'visita.cjs', [null], { args: ['CLN-F', 'KLA-F'], largo: true, sola: true }),
  // abren varios navegadores cada una: van solas
  ...nav('recorrido', 'recorrido.cjs', [null], { largo: true, sola: true }), ...nav('confianza', 'confianza.cjs', [null], { largo: true, sola: true }),
];
const MANUALES = ['Cortar, armar y medir un mueble con diagonal en un taller', 'Celular físico (aquí se imita su pantalla)', 'Safari y Firefox', 'Imprimir etiquetas y planos en papel', 'Que el canto escogido pegue bien en el borde diagonal'];
const filas = [], quiere = (n) => !filtro || n.toLowerCase().includes(filtro.toLowerCase());
const correr = (cmd, args, env, reg) => new Promise((si) => { const t = Date.now(), h = spawn(cmd, args, { cwd: APP, env: { ...process.env, ...env } }); let s = ''; h.stdout.on('data', (d) => { s += d; }); h.stderr.on('data', (d) => { s += d; }); const reloj = setTimeout(() => { s += '\n✗ pasó de 10 minutos'; h.kill('SIGKILL'); }, 600_000); h.on('close', (c) => { clearTimeout(reloj); writeFileSync(path.join(SALIDA, reg + '.txt'), s); si({ c, s, seg: (Date.now() - t) / 1000 }); }); });
const anotar = (f) => { filas.push(f); console.log(`${f.noEjecutada ? '–' : f.mal ? '✗' : '✓'} ${f.grupo} · ${f.nombre}: ${f.noEjecutada ? `no se ejecutó (${f.noEjecutada})` : `${f.bien} bien, ${f.mal} mal, ${f.seg.toFixed(0)} s`}`); (f.fallas ?? []).slice(0, 8).forEach((s) => console.log(`    ✗ ${s.slice(0, 400)}`)); };

async function motor() {
  const J = path.join(SALIDA, 'vitest.json'), azar = path.join(SALIDA, 'azar.json'), r = await correr('npx', ['vitest', 'run', '--reporter=json', `--outputFile=${J}`], { SALIDA_AZAR: azar }, 'vitest');
  if (!existsSync(J)) { anotar({ grupo: 'Motor', nombre: 'vitest', bien: 0, mal: 1, seg: r.seg, fallas: [r.s.slice(-400)] }); return; }
  const j = JSON.parse(readFileSync(J, 'utf8')).testResults.map((f) => ({ f: path.relative(AQUI, f.name), l: f.assertionResults, error: f.status === 'failed' && !f.assertionResults.length ? f.message : null, seg: (f.endTime - f.startTime) / 1000 }));
  const contar = (grupo, nombre, l) => { if (!quiere(`${grupo} ${nombre}`)) return; const q = l.flatMap((f) => f.l), fallas = [...q.filter((x) => x.status === 'failed').map((x) => `${x.fullName}: ${x.failureMessages[0]?.split('\n')[0]}`), ...l.flatMap((f) => (f.error ? [`${f.f}: ${f.error}`] : []))]; if (!q.length && !fallas.length) fallas.push('no hizo ninguna comprobación'); anotar({ grupo, nombre, bien: q.filter((x) => x.status === 'passed').length, mal: fallas.length, saltadas: q.filter((x) => !['passed', 'failed'].includes(x.status)).length, seg: l.reduce((s, f) => s + f.seg, 0), fallas }); };
  for (const [g, k] of UNITARIAS) contar(g, k.replace(/\.$/, ''), j.filter((f) => f.f.startsWith(`regresion/${k}`)));
  contar('Motor, pruebas de versiones anteriores', 'pruebas/motor', j.filter((f) => f.f.startsWith('motor/')));
}
async function una(q) {
  const reg = q.nombre.replace(/[^\wáéíóúñ-]+/g, '-'), r = await correr('node', [path.join(AQUI, q.f), ...(q.args ?? [])], { ...(q.parte ? { PARTE: q.parte } : {}), SALIDA: path.join(SALIDA, reg), ARCHIVO: '../dist/index.html' }, reg), m = [...r.s.matchAll(/(\d+) (?:comprobaciones )?bien, (\d+) mal/g)].at(-1), fallas = [...new Set(r.s.split('\n').filter((s) => /✗/.test(s)).map((s) => s.trim()))];
  // terminar sin comprobar nada también es una falla
  const bien = m ? Number(m[1]) : 0, mal = m ? Number(m[2]) : 0, nada = !bien && !mal; anotar({ grupo: q.grupo, nombre: q.nombre, bien, mal: (r.c || nada) && !mal ? 1 : mal, seg: r.seg, fallas: fallas.length ? fallas : nada ? ['no hizo ninguna comprobación'] : r.c ? [`terminó con código ${r.c}`] : [] });
}
async function navegador() {
  const falta = !existsSync(DIST) ? 'falta compilar: npm run build' : spawnSync('pdftotext', ['-v']).error ? 'falta pdftotext (poppler-utils)' : (() => { try { return spawnSync('node', ['-e', "require('playwright')"], { cwd: APP }).status ? 'falta Playwright' : ''; } catch { return 'falta Playwright'; } })();
  const porque = (q) => falta || (modo === 'motor' ? 'se pidió solo «motor»' : modo === 'editor' && q.largo ? 'se pidió solo «editor»' : quiere(`${q.grupo} ${q.nombre}`) ? '' : 'no está en el grupo pedido');
  const van = NAVEGADOR.filter((q) => !porque(q)); for (const q of NAVEGADOR) if (porque(q)) anotar({ grupo: q.grupo, nombre: q.nombre, noEjecutada: porque(q) });
  const cola = van.filter((q) => !q.sola); await Promise.all([0, 1].map(async () => { for (let q; (q = cola.shift());) await una(q); })); for (const q of van.filter((x) => x.sola)) await una(q);
}
const t0 = Date.now(); await motor(); await navegador();
const s = (k) => filas.reduce((t, f) => t + (f[k] ?? 0), 0), no = filas.filter((f) => f.noEjecutada), azar = existsSync(path.join(SALIDA, 'azar.json')) ? JSON.parse(readFileSync(path.join(SALIDA, 'azar.json'), 'utf8')) : null, D = path.join(AQUI, 'regresion/fallidos'), fallidos = existsSync(D) ? readdirSync(D) : [];
const total = { version: JSON.parse(readFileSync(path.join(APP, 'package.json'), 'utf8')).version, sha256: sha(DIST), esElEntregado: sha(DIST) === sha(LISTO), modo, filtro: filtro ?? null, bien: s('bien'), mal: s('mal'), saltadas: s('saltadas'), pruebasNoEjecutadas: no.length, manualesPendientes: MANUALES, azar, casosFallidosGuardados: fallidos, segundos: Math.round((Date.now() - t0) / 1000), filas };
writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify(total, null, 1));
writeFileSync(path.join(SALIDA, 'RESULTADOS.md'), `# Regresión de Mueble Fácil ${total.version}\n\n- Archivo probado: \`dist/index.html\`, SHA-256 \`${total.sha256}\` (${total.esElEntregado ? 'es el mismo de `listo/`' : 'NO es el de `listo/`'})\n- Comprobaciones: **${total.bien} bien, ${total.mal} mal, ${total.saltadas} saltadas**\n- Pruebas no ejecutadas: ${no.length}. Manuales pendientes: ${MANUALES.length}\n- Azar: ${azar ? `semillas ${azar.semillas}; ${azar.sin_errores} muebles buenos, ${azar.frenados} frenados con explicación, ${azar.diagonales} diagonales, ${azar.fallidos} fallidos` : 'sin datos'}. Casos fallidos guardados: ${fallidos.length ? fallidos.join(', ') : 'ninguno'}\n- Tiempo: ${total.segundos} s\n\n| Grupo | Prueba | Bien | Mal | Segundos |\n|---|---|---:|---:|---:|\n${filas.map((f) => (f.noEjecutada ? `| ${f.grupo} | ${f.nombre} | no ejecutada | ${f.noEjecutada} | |` : `| ${f.grupo} | ${f.nombre} | ${f.bien} | ${f.mal} | ${f.seg.toFixed(0)} |`)).join('\n')}\n${filas.some((f) => f.mal) ? `\n## Fallas\n\n${filas.flatMap((f) => (f.fallas ?? []).map((x) => `- ${f.nombre}: ${x}`)).join('\n')}\n` : ''}\n## Pruebas manuales pendientes\n\n${MANUALES.map((m) => `- ${m}`).join('\n')}\n`);
console.log(`\n${total.bien} bien, ${total.mal} mal, ${no.length} no ejecutadas, ${MANUALES.length} manuales pendientes, ${total.segundos} s\nVer ${path.relative(APP, SALIDA)}/RESULTADOS.md`); process.exit(total.mal ? 1 : 0);
