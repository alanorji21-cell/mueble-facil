// Dice, criterio por criterio, si el ciclo se puede cerrar. Lee lo que dejaron las corridas; no vuelve a probar nada, salvo las huellas de los archivos.
//   npm run verificar
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FIJO } from './entorno/fijo.mjs';
import { AQUI, HTML, RESULTADOS, sha } from './rutas.mjs';
const lee = (f) => { try { return JSON.parse(readFileSync(path.join(RESULTADOS, f), 'utf8')); } catch { return null; } }, e = lee('entorno.json'), r = lee('resultados.json'), f = lee('fuego.json'), l = [], mira = (que, hay, bien) => l.push({ que, hay: String(hay), bien: !!bien });
const M = path.join(AQUI, 'MANIFIESTO.sha256'), cambiados = existsSync(M) ? readFileSync(M, 'utf8').trim().split('\n').map((s) => [s.slice(0, 64), s.slice(66)]).filter(([h, a]) => !existsSync(path.join(AQUI, a)) || sha(path.join(AQUI, a)) !== h).map(([, a]) => a) : null;
mira('El HTML final es el acordado, después de todo', existsSync(HTML) ? sha(HTML) : 'no está', existsSync(HTML) && sha(HTML) === FIJO.sha256);
mira('Los archivos del paquete son los entregados, también el código y las pruebas', cambiados === null ? 'no hay MANIFIESTO.sha256' : cambiados.length ? `cambiaron: ${cambiados.join(', ')}` : 'todos iguales', cambiados?.length === 0);
mira('El equipo es el de referencia', e ? (e.apto ? `Node ${FIJO.node}, Chromium ${FIJO.chromium}, WebGL por ${FIJO.webgl}, ${FIJO.zona}` : e.comprobaciones.filter((q) => !q.bien).map((q) => `${q.que}: ${q.hay}`).join('; ')) : 'no se comprobó', e?.apto);
mira(`${FIJO.pruebas} pruebas ejecutadas y superadas`, r ? `${r.superadas} superadas, ${r.fallidas} fallidas` : 'no se corrieron', r && r.superadas === FIJO.pruebas && !r.fallidas && r.filas.length === FIJO.pruebas && !r.sobran.length && !r.parcial && !r.noPedidas.length);
mira('0 omitidas y 0 no ejecutadas', r ? `${r.omitidas} omitidas, ${r.noEjecutadas} no ejecutadas` : 'no se corrieron', r && !r.omitidas && !r.noEjecutadas);
mira('Se probó ese mismo HTML', r ? r.sha256 : '—', r?.sha256 === FIJO.sha256 && r.sha256Final === FIJO.sha256 && f?.sha256 === FIJO.sha256);
mira('Fuego: la línea base pasó limpia', f ? `${f.lineaBase.unitarias.superadas + f.lineaBase.navegador.superadas} superadas` : 'no se corrió', f?.lineaBase.limpia);
for (const k of ['medida', 'etiqueta', 'csv', 'aprobacion', 'archivo']) { const d = f?.defectos.find((q) => q.defecto === k); mira(`Fuego: «${d?.que ?? k}» detectado por una falla nueva y propia de ese defecto`, d ? `${d.veredicto}; ${d.firma.filter((q) => q.sintoma).length} de ${d.firma.length} con el síntoma; repetidas ${d.repetida?.conDefecto && d.repetida?.sinDefecto ? 'igual' : 'no'}` : 'no se corrió', d?.bien && d.veredicto === 'detectado' && d.firmasAjenas.length === 0 && d.firma.every((q) => q.sintoma && q.estabaBien && !q.deAmbiente)); }
for (const [k, debe] of [['neutro', 'no detectado'], ['ambiente', 'no concluyente']]) { const d = f?.defectos.find((q) => q.defecto === k); mira(`Fuego, control «${k}»: no se cuenta como detección`, d?.veredicto ?? 'no se corrió', d?.bien && d.veredicto === debe); }
mira('Fuego no tocó el original', f ? (f.originalIntacto ? 'intacto' : 'cambió') : 'no se corrió', f?.originalIntacto);
const si = l.every((q) => q.bien); console.log('\n==== ¿Se cierra el ciclo? ===='); for (const q of l) console.log(`${q.bien ? '✓' : '✗'} ${q.que}: ${q.hay}`); console.log(si ? '\nSE CUMPLEN TODOS LOS CRITERIOS.' : `\nNO SE CIERRA: ${l.filter((q) => !q.bien).length} criterios sin cumplir.`);
writeFileSync(path.join(RESULTADOS, 'VERIFICACION.md'), `# ¿Se cierra el ciclo?\n\n**${si ? 'Sí: se cumplen todos los criterios.' : 'No.'}** ${new Date().toISOString()}\n\n| | Criterio | Lo que hay |\n|---|---|---|\n${l.map((q) => `| ${q.bien ? '✓' : '✗'} | ${q.que} | ${q.hay} |`).join('\n')}\n`); process.exit(si ? 0 : 1);
