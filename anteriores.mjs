// Las pruebas que ya traía cada versión, sin tocarlas: están en fuente/pruebas. Aquí solo se decide el orden. Son las mismas de
// fuente/pruebas/regresion.mjs, pero de a una. «recorrido» abría diez navegadores a la vez y «confianza» cuatro: en un equipo sin
// tarjeta gráfica cada uno esperaba al procesador más de lo que la prueba deja. Sus partes son independientes y aceptan el nombre de la que se quiere.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ambiente } from './entorno/comprobar.mjs';
import { AQUI, FUENTE, RESULTADOS } from './rutas.mjs';

const P = path.join(FUENTE, 'pruebas'), E = '4. Interfaz, de extremo a extremo', FIJAR = `--require ${JSON.stringify(path.join(AQUI, 'entorno/fijar.cjs'))}`, dato = (k) => path.join(P, `datos/${k}.json`);
const suelta = (f, nombre, args = []) => ({ nombre, f, pasos: [{ args }] }), partes = (f, l) => l.map((p) => ({ nombre: `${f}: ${p}`, f, pasos: [{ parte: p }] })), sucesivas = (f, l, salida) => ({ nombre: f, f, salida, pasos: l.map((p) => ({ args: [p], que: p })) });
const LISTA = [
  ...partes('diagonal', ['costado', 'entrepano', 'invalida', 'aprobar', 'anterior']), ...partes('editor', ['frentes', 'tableros', 'copias', 'avisos', 'cajonera']), ...partes('personalizado', ['flujo', 'viejo', 'limites', 'celular']),
  suelta('general', 'general'), suelta('confirmar', 'confirmar'), suelta('referencias', 'referencias'), suelta('planos', 'planos', [dato('CLN-F'), dato('KLA-F')]), suelta('visita', 'visita de CLN-F y KLA-F', ['CLN-F', 'KLA-F']),
  sucesivas('recorrido', ['principal', 'cadaMueble', 'biblioteca', 'cocina', 'cuartoLibre', 'taller', 'ampliacion', 'comercial', 'integrado', 'celular'], 'salida'),
  sucesivas('confianza', ['guardado', 'lleno', 'copia', 'importar', 'sin3D', 'propuesta', 'taller', 'fallo', 'sinInternet', 'juan', 'tableta', 'dañados', 'pestañas', 'registros1', 'registros2', 'registros3'], 'salida-confianza'),
];
/** Los diez minutos por programa son los de siempre. */
const correr = (args, env) => new Promise((si) => { const t = Date.now(), h = spawn(process.execPath, args, { cwd: FUENTE, env: ambiente(env) }); let s = ''; h.stdout.on('data', (d) => { s += d; }); h.stderr.on('data', (d) => { s += d; }); const r = setTimeout(() => { s += '\n✗ pasó de 10 minutos'; h.kill('SIGKILL'); }, 600_000); h.on('error', (e) => { s += `\n✗ ${e.message}`; }); h.on('close', (c) => { clearTimeout(r); si({ c, s, seg: (Date.now() - t) / 1000 }); }); });

/** Las partes que dice el propio programa, para que una nueva no se quede por fuera sin que nadie lo note. */
function partesDe(f) { const s = readFileSync(path.join(P, `${f}.cjs`), 'utf8'); return [...s.matchAll(/^ {2}(?:async )?['"]?([\p{L}\d]+)['"]?(?:\(nav\)|: ?(?:async )?\(nav\))/gmu)].map((m) => m[1]); }

export async function anteriores(solo) {
  const filas = [], D = path.join(RESULTADOS, 'anteriores'); mkdirSync(D, { recursive: true });
  const m = await correr(['pruebas/regresion.mjs', 'motor'], {}); writeFileSync(path.join(D, 'motor.txt'), m.s); const j = path.join(P, 'salida-regresion/resultados.json');
  if (!m.s || !existsSync(j)) filas.push({ archivo: '', nombre: 'motor', noEjecutada: 'no dejó resultado' }); else for (const f of JSON.parse(readFileSync(j, 'utf8')).filas.filter((x) => !x.noEjecutada)) filas.push({ archivo: f.grupo, nombre: f.nombre, bien: f.bien, mal: f.mal, saltadas: f.saltadas, seg: f.seg, fallas: f.fallas ?? [] });
  for (const q of LISTA) {
    if (solo && !solo.test(q.nombre)) continue; const r = { archivo: E, nombre: q.nombre, bien: 0, mal: 0, seg: 0, fallas: [], pasos: [] }, reg = q.nombre.replace(/[^\p{L}\d-]+/gu, '-');
    if (q.salida) { const hay = partesDe(q.f), van = q.pasos.map((x) => x.que), faltan = hay.filter((x) => !van.includes(x)); if (faltan.length) { r.mal++; r.fallas.push(`partes que no se piden: ${faltan.join(', ')}`); } }
    for (const x of q.pasos) {
      const s = await correr([path.join(P, `${q.f}.cjs`), ...(x.args ?? [])], { ...(x.parte ? { PARTE: x.parte } : {}), ...(q.salida ? {} : { SALIDA: path.join(P, 'salida-regresion', reg) }), ARCHIVO: '../dist/index.html', NODE_OPTIONS: FIJAR }), c = [...s.s.matchAll(/(\d+) (?:comprobaciones )?bien, (\d+) mal/g)].at(-1), malas = [...new Set(s.s.split('\n').filter((l) => /✗/.test(l)).map((l) => l.trim()))];
      writeFileSync(path.join(D, `${reg}${x.que ? `-${x.que}` : ''}.txt`), s.s); const bien = c ? Number(c[1]) : 0, mal = c ? Number(c[2]) : 0, nada = !bien && !mal;
      r.bien += bien; r.mal += (s.c || nada) && !mal ? 1 : mal; r.seg += s.seg; r.fallas.push(...(malas.length ? malas : nada ? [`${x.que ?? ''} no hizo ninguna comprobación`] : s.c ? [`terminó con código ${s.c}`] : [])); if (x.que) r.pasos.push({ parte: x.que, bien, mal, seg: Math.round(s.seg * 10) / 10 });
      if (q.salida && existsSync(path.join(P, q.salida))) cpSync(path.join(P, q.salida), path.join(D, `archivos-${reg}`, x.que), { recursive: true });
    }
    filas.push(r); console.log(`${r.mal ? '✗' : '✓'} ${q.nombre}: ${r.bien} bien, ${r.mal} mal, ${r.seg.toFixed(0)} s`); for (const f of r.fallas.slice(0, 8)) console.log(`    ${f.slice(0, 300)}`);
  }
  return filas;
}
