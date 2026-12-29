// Quién puede usar a quién. Así el motor se puede probar sin pantalla y nadie
// calcula medidas por su cuenta.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const src = new URL('../../src/', import.meta.url);
const PERMITE: Record<string, string[]> = {
  geometria: [], motor: ['geometria'], planos: ['motor', 'geometria'], tres: ['motor', 'geometria'],
  estado: ['motor', 'planos'], exportar: ['motor', 'geometria', 'planos', 'tres'], vistas: ['motor', 'geometria', 'planos', 'tres', 'estado', 'exportar'],
};
it.each(Object.keys(PERMITE))('%s solo usa lo que le toca', (carpeta) => {
  for (const f of readdirSync(new URL(`${carpeta}/`, src))) {
    const s = readFileSync(new URL(`${carpeta}/${f}`, src), 'utf8');
    for (const [, de] of s.matchAll(/(?:from|import\()\s*'([^']+)'/g)) {
      const otra = de.match(/^\.\.\/([a-z]+)/)?.[1];
      if (otra && otra !== 'activos') expect([`${carpeta}/${f}`, PERMITE[carpeta].includes(otra), otra]).toEqual([`${carpeta}/${f}`, true, otra]);
      if (['geometria', 'motor'].includes(carpeta)) expect([f, de.startsWith('.')]).toEqual([f, true]);
    }
    if (['geometria', 'motor'].includes(carpeta)) expect([f, /\b(document|window|localStorage)\./.test(s)]).toEqual([f, false]);
  }
});
