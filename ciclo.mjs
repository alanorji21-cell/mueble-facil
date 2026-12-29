// Todo, de principio a fin: el equipo, las 117, la prueba de fuego y el veredicto. Cada paso corre aunque el anterior falle, menos si el equipo no sirve.
import { spawnSync } from 'node:child_process';
import { chmodSync, readdirSync } from 'node:fs';
import { AQUI, RESULTADOS } from './rutas.mjs';
const paso = (f) => spawnSync(process.execPath, [f], { cwd: AQUI, stdio: 'inherit' }).status ?? 1; let c = paso('correr.mjs'); if (c !== 3) { paso('herramientas/fuego.mjs'); c = paso('verificar.mjs'); }
// en un contenedor los archivos quedan de «root»: que quien lo corrió pueda leerlos y borrarlos
if (process.getuid?.() === 0) for (const d of [RESULTADOS, ...readdirSync(RESULTADOS, { recursive: true, withFileTypes: true }).map((x) => `${x.parentPath}/${x.name}`)]) chmodSync(d, 0o777);
process.exit(c);
