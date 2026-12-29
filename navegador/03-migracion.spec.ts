import { expect, test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATOS, sha, VERSIONES } from '../rutas.mjs';
import { Juan, leerCSV } from './juan.ts';
import { conCambiosDe540, sinSello } from './sello.ts';

const dato = (f: string) => readFileSync(path.join(DATOS, f), 'utf8');
const ORIGEN = JSON.parse(dato('esperados/ORIGEN.json')) as Record<string, Record<string, string>>;
for (const [nombre, v] of [['personalizado-5.3.0', '5.3.0'], ['personalizado-con-frentes-5.3.0', '5.3.0'], ['biblioteca-5.2.6', '5.2.6']] as const) test(`${nombre}: los documentos son los que daba la ${v}`, async ({ browser }) => {
  expect(ORIGEN[nombre]['sha256 del HTML que lo generó'], 'los esperados salieron de esa versión').toBe(sha(VERSIONES[v]));
  const j = await Juan.llega(browser, `03-migracion-${nombre}`); expect(await j.importar(path.join(DATOS, `proyectos/${nombre}.json`)), 'entra sin ajustes').toBe('');
  const csv = await j.csv(), viejo = dato(`esperados/${nombre}.csv`), a = leerCSV(csv), b = leerCSV(viejo);
  await test.step('pieza por pieza y campo por campo', () => {
    for (const p of ['modulos', 'todo'] as const) { expect(a[p].length, `${p}: renglones`).toBe(b[p].length); b[p].forEach((f, i) => { for (const [k, x] of Object.entries(f)) expect(a[p][i][k], `${p}, renglón ${i + 1} (${f['Códigos']}), «${k}»`).toBe(x); expect(Object.keys(a[p][i]), 'ninguna columna de más').toEqual(Object.keys(f)); }); }
    expect(a.material, 'materiales').toEqual(b.material); expect(a.herrajes, 'herrajes').toEqual(b.herrajes);
  });
  await test.step('el CSV completo, renglón por renglón', () => { expect(sinSello(csv).split(/\r?\n/)).toEqual(sinSello(viejo).split(/\r?\n/)); });
  await test.step('etiquetas y carpeta del taller: planos, trabajos, herrajes, pasos y plan de corte', async () => {
    const et = sinSello((await j.etiquetas()).join('\n')) + '\n', ta = sinSello((await j.taller()).join('\n')) + '\n'; writeFileSync(path.join(j.carpeta, 'taller.txt'), ta);
    // un recorte por proyecto personalizado; en el de biblioteca no se permite ninguna diferencia
    const q = conCambiosDe540(dato(`esperados/${nombre}.etiquetas.txt`), dato(`esperados/${nombre}.taller.txt`), viejo); expect(q.cambios, 'cuántas diferencias permitidas hubo').toEqual(nombre.startsWith('biblioteca') ? { etiqueta: 0, dibujo: 0, plan: 0 } : { etiqueta: 1, dibujo: 1, plan: 1 }); expect(et.split('\n')).toEqual(q.etiquetas.split('\n')); expect(ta.split('\n')).toEqual(q.taller.split('\n'));
  });
  await j.adios();
});

test('actualizar en el mismo computador: lo guardado por la 5.3.0 lo abre la versión final', async ({ browser }) => {
  // la misma persona, el mismo navegador: primero usa la vieja, después abre el archivo nuevo
  const v = await Juan.llega(browser, '03-actualizar', { archivo: VERSIONES['5.3.0'] }); await v.proyecto('Guardado en 5.3.0'); await v.mueble('Repisa vieja', { ancho: 1000, alto: 1200, fondo: 380 }); await v.agregar('entrepaño'); await v.altura(450); await v.recorte({ uno: 90, otro: 70 }); const l = await v.lista(), csv = await v.csv('corte-5.3.0.csv');
  const n = await Juan.llega(browser, '03-actualizar', { contexto: v.contexto }); await n.p.locator('.proyectos a', { hasText: 'Guardado en 5.3.0' }).click(); await n.p.waitForSelector('.pasos-nav'); expect(await n.lista()).toEqual(l); expect(sinSello(await n.csv('corte-final.csv'))).toBe(sinSello(csv)); expect(v.fallas).toEqual([]); await n.adios();
});

test('un archivo dañado o de otra cosa no entra ni borra lo que hay', async ({ browser }) => {
  const j = await Juan.llega(browser, '03-archivo-malo'); await j.proyecto('El bueno'); await j.mueble('Bueno', { ancho: 900, alto: 900, fondo: 400 }); await j.inicio(); const hay = await j.p.locator('.proyectos li').count();
  for (const [n, t] of [['cortado.json', dato('proyectos/personalizado-5.3.0.json').slice(0, 3000)], ['otra-cosa.json', '{"hola":1}'], ['vacio.json', '']]) { const f = path.join(j.carpeta, n); writeFileSync(f, t); await j.inicio(); await j.p.getByLabel('Archivo del proyecto').setInputFiles(f); await expect(j.p.getByText(/no (se pudo|es|sirve|parece|tiene)|dañad/i).first(), `${n}: lo dice`).toBeVisible(); await expect(j.p.locator('.proyectos li')).toHaveCount(hay); }
  await j.p.locator('.proyectos a', { hasText: 'El bueno' }).click(); await j.p.waitForSelector('.pasos-nav'); expect((await j.lista()).length).toBeGreaterThan(5); await j.adios();
});
