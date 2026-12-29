// Los datos esperados de migración salen de las versiones viejas DE VERDAD, abiertas en un navegador. La versión final no participa.
//   npm run esperados          compara lo que hay con lo que dan las versiones viejas (no escribe)
//   npm run esperados -- grabar   los vuelve a escribir
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
process.env.RESULTADOS ??= new URL('../.tmp/esperados', import.meta.url).pathname;
const { DATOS, sha, VERSIONES } = await import('../rutas.mjs'), { Juan } = await import('../navegador/juan.ts'), { sinSello } = await import('../navegador/sello.ts');
const grabar = process.argv.includes('grabar'), nav = await chromium.launch(), registro = {}; let mal = 0;
const poner = (f, t) => { const r = path.join(DATOS, f); mkdirSync(path.dirname(r), { recursive: true }); if (grabar) { writeFileSync(r, t); console.log('grabado', f); return; } const si = existsSync(r) && readFileSync(r, 'utf8') === t; if (!si) mal++; console.log(si ? 'igual' : 'DISTINTO', f); };

/** Un personalizado con de todo, hecho a mano en la 5.3.0. Ya existe: solo se rehace si falta. */
const FRENTES = path.join(DATOS, 'proyectos/personalizado-con-frentes-5.3.0.json');
if (!existsSync(FRENTES)) {
  const j = await Juan.llega(nav, 'frentes', { archivo: VERSIONES['5.3.0'] }); await j.proyecto('Con frentes, hecho en 5.3.0'); await j.mueble('Aparador anterior', { ancho: 1300, alto: 900, fondo: 450 });
  await j.agregar('división'); await j.izquierda(700); await j.agregar('puertas'); await j.agregar('cajones'); await j.agregar('entrepaño'); await j.escoger('Costado derecho'); await j.recorte({ uno: 60, otro: 90 }); await j.exportar(); writeFileSync(FRENTES, readFileSync(path.join(j.carpeta, 'proyecto.json'))); await j.adios();
}
for (const [v, nombre] of [['5.3.0', 'personalizado-5.3.0'], ['5.3.0', 'personalizado-con-frentes-5.3.0'], ['5.2.6', 'biblioteca-5.2.6']]) {
  const j = await Juan.llega(nav, nombre, { archivo: VERSIONES[v] }); await j.importar(path.join(DATOS, `proyectos/${nombre}.json`));
  poner(`esperados/${nombre}.csv`, await j.csv()); poner(`esperados/${nombre}.etiquetas.txt`, sinSello((await j.etiquetas()).join('\n')) + '\n'); poner(`esperados/${nombre}.taller.txt`, sinSello((await j.taller()).join('\n')) + '\n');
  registro[nombre] = { version: v, 'sha256 del HTML que lo generó': sha(VERSIONES[v]), 'sha256 del proyecto': sha(path.join(DATOS, `proyectos/${nombre}.json`)) }; await j.adios();
}
poner('esperados/ORIGEN.json', JSON.stringify(registro, null, 2) + '\n'); await nav.close(); process.exit(mal ? 1 : 0);
