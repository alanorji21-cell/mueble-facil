// Matriz de cobertura: vuelve a probar cada módulo y escribe el resultado.
// Uso: node pruebas/matriz.mjs   (deja docs/MATRIZ.json; el documento lo arma pruebas/matriz-documento.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
const raiz = path.resolve(import.meta.dirname, '..'), sal = path.join(tmpdir(), 'motor-matriz');
await build({ configFile: false, logLevel: 'error', root: raiz, build: { outDir: sal, emptyOutDir: true, copyPublicDir: false, minify: false, lib: { entry: 'src/motor/index.ts', formats: ['es'], fileName: 'motor' } } });
const M = await import(path.join(sal, 'motor.js'));
const fuente = JSON.parse(readFileSync(path.join(raiz, 'pruebas/biblioteca/fuente.json'), 'utf8'));
const mm = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Toda la cadena de un módulo a una medida. Devuelve piezas o el motivo por el que se rechaza. */
function prueba(m) {
  const p = M.proyectoNuevo({ nombre: 'x', ambiente: { ancho: 9000, fondo: 5000, alto: 3000 } });
  p.modulos = [m]; p.precios = { ...p.precios, manoObraModulo: 1000 };
  const a = M.armar(m), mal = a.avisos.filter((q) => q.nivel === 'error').map((q) => q.texto);
  if (mal.length) return { rechaza: mal[0] };
  const corte = a.piezas.filter((q) => !q.fueraDeCorte), cod = corte.map((q) => M.codigoPieza(m, q)).sort().join(), plan = M.planCorte(p), d = M.calcularDespiece(p), fallas = [];
  const si = (ok, t) => { if (!ok) fallas.push(t); };
  si(!M.primerCruce(a.piezas), 'piezas cruzadas');
  si(new Set(cod.split(',')).size === corte.length || !corte.length, 'piezas repetidas');
  si(M.piezasDelProyecto(p).map((q) => q.codigo).sort().join() === cod, 'despiece distinto del modelo');
  const fuera = plan.flatMap((q) => q.fuera).length;
  si(plan.flatMap((q) => [...q.hojas.flatMap((h) => h.puestas.map((y) => y.de.codigo)), ...q.fuera.map((y) => y.codigo)]).sort().join() === cod, 'plan de corte distinto');
  si(!M.verificarPlan(p, plan).filter((t) => !fuera || !/fuera|no cabe|lámina/i.test(t)).length, 'plan de corte mal');
  si(M.cotizar(p).accesorios.map((q) => q.nombre).sort().join() === d.accesorios.map((q) => q.nombre).sort().join(), 'herrajes distintos en la cotización');
  si(M.pasosArmado(m).flatMap((q) => q.codigos).sort().join() === cod, 'armado incompleto');
  const o = M.leerTextoProyecto(JSON.stringify(p)); const limpio = (x) => JSON.parse(JSON.stringify(x)); si(isDeepStrictEqual(limpio(M.calcularDespiece(o)), limpio(d)) && isDeepStrictEqual(limpio(o.modulos), limpio(p.modulos)), 'cambia al guardar y abrir');
  return { piezas: corte.length, herrajes: d.accesorios.length, fuera, fallas, avisos: a.avisos.map((q) => q.texto) };
}
const enMedida = (m, q) => { const r = m.rango; if (!r) return m; const v = ([a, b]) => Math.round(a + (b - a) * q); return { ...m, ancho: v(r.ancho), alto: v(r.alto) + (m.cubierta === 'ninguna' ? 0 : m.espesorCubierta), fondo: v(r.fondo) }; };
const v1 = new Set(M.FAMILIAS_V1.map((f) => f.id));
const fila = (clave) => {
  const f = M.FAMILIAS_BASE.find((q) => q.id === `base:${clave}`), m = M.moduloDeFamilia(f);
  return { nombre: f.nombre, estaba: v1.has(f.id), version: f.version, tamanos: Object.fromEntries([['dibujo', m], ['minima', enMedida(m, 0)], ['intermedia', enMedida(m, 0.5)], ['maxima', enMedida(m, 1)]].map(([k, q]) => [k, { talla: [q.ancho, q.alto, q.fondo].map(mm).join(' × '), ...prueba(q) }])) };
};
const biblioteca = fuente.map((f) => {
  const b = M.BIBLIOTECA_102.find((q) => q.ref === f.id && q.ficha.nombre === f.nombre), r = M.RESERVAS.find((q) => q.ref === f.id), p = M.PENDIENTES.find((q) => q.ref === f.id);
  const base = { codigo: f.id, suNombre: f.nombre, pagina: f.pagina, grupo: f.grupo, marcas: f.marcas };
  if (b) return { ...base, clase: 'receta', ...fila(b.p.clave) };
  return r ? { ...base, clase: 'reserva', nombre: M.FAMILIAS_BASE.find((q) => q.id === `base:${r.clave}`).nombre } : { ...base, clase: 'pendiente', falta: p.falta };
});
const ampliacion = M.AMPLIACION.map((q) => ({ codigo: q.ref, rango: q.p.modulo.rango, ...fila(q.p.clave), ...q.registro }));
const usados = new Set([...M.BIBLIOTECA_102.map((q) => q.p.clave), ...M.RESERVAS.map((q) => q.clave), ...M.AMPLIACION.map((q) => q.p.clave)]);
const otros = M.FAMILIAS_BASE.filter((f) => !usados.has(f.id.slice(5))).map((f) => ({ codigo: f.ref ?? '', clave: f.id.slice(5), ...fila(f.id.slice(5)) }));
const cuentas = { visibles: M.FAMILIAS_BASE.length, antes: M.FAMILIAS_V1.length, siguen: M.FAMILIAS_V1.filter((f) => M.FAMILIAS_BASE.some((q) => q.id === f.id)).length };
writeFileSync(path.join(raiz, 'docs/MATRIZ.json'), JSON.stringify({ cuentas, biblioteca, ampliacion, otros }, null, 1)); console.log(JSON.stringify(cuentas), otros.length, otros.map((q) => `${q.codigo}|${q.clave}|${q.nombre}`).join(' · '));
const l = [...biblioteca.filter((q) => q.clase === 'receta'), ...ampliacion, ...otros];
for (const q of l) for (const [k, t] of Object.entries(q.tamanos)) if (t.rechaza || t.fallas.length || t.fuera) console.log(q.codigo, q.nombre, k, t.talla, t.rechaza ?? '', t.fallas?.join() ?? '', t.fuera ? `fuera de lámina ${t.fuera}` : '');
