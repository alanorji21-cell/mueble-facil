// Rehace aplicacion/SHA256.txt y MANIFIESTO.sha256: la huella de cada archivo del repositorio, para saber que nada cambió ni antes ni después de probar.
//   npm run empaquetar        (lee lo que git conoce o está por agregar; corra después de cualquier cambio)
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AQUI, HTML, sha } from '../rutas.mjs';
writeFileSync(path.join(AQUI, 'aplicacion/SHA256.txt'), `${sha(HTML)}  ${path.basename(HTML)}\n`);
// ultima-corrida se escribe después de probar: no puede estar en el manifiesto que esa corrida revisa
const l = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: AQUI, maxBuffer: 1e8 }).toString().split('\0').filter((f) => f && f !== 'MANIFIESTO.sha256' && !f.startsWith('ultima-corrida/') && existsSync(path.join(AQUI, f))).sort();
writeFileSync(path.join(AQUI, 'MANIFIESTO.sha256'), `${l.map((f) => `${sha(path.join(AQUI, f))}  ${f}`).join('\n')}\n`); console.log(`${l.length} archivos en MANIFIESTO.sha256`);
