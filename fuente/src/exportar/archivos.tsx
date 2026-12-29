import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { ReactElement } from 'react';
import type { Proyecto } from '../motor';

export const nombreArchivo = (s: string, fin: string) =>
  `${s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'proyecto'}${fin}`;

export function descargar(contenido: BlobPart, tipo: string, nombre: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/** El proyecto completo en un archivo, para otro equipo o por si acaso. */
export const descargarCopia = (p: Proyecto) => descargar(JSON.stringify(p, null, 2), 'application/json', nombreArchivo(p.nombre, '.json'));

/** Convierte un dibujo de los nuestros en imagen, para el PDF. */
export async function dibujoAImagen(dibujo: ReactElement, ancho: number): Promise<{ url: string; razon: number }> {
  const caja = document.createElement('div');
  const raiz = createRoot(caja);
  flushSync(() => raiz.render(dibujo));
  const svg = caja.querySelector('svg')!;
  const [, , w, h] = svg.getAttribute('viewBox')!.split(' ').map(Number);
  const alto = Math.round((ancho * h) / w);
  svg.setAttribute('width', String(ancho));
  svg.setAttribute('height', String(alto));
  svg.removeAttribute('style');
  const texto = new XMLSerializer().serializeToString(svg);
  raiz.unmount();
  const i = new Image();
  i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(texto)}`;
  await i.decode();
  const c = document.createElement('canvas');
  c.width = ancho; c.height = alto;
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff';
  x.fillRect(0, 0, ancho, alto);
  x.drawImage(i, 0, 0, ancho, alto);
  return { url: c.toDataURL('image/jpeg', 0.92), razon: h / w };
}

/** Achica una foto para que quepa dentro del proyecto. */
export async function achicarImagen(f: Blob, lado = 480, transparente = false): Promise<string> {
  const i = await createImageBitmap(f);
  const k = Math.min(1, lado / Math.max(i.width, i.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k));
  const x = c.getContext('2d')!;
  if (!transparente) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(i, 0, 0, c.width, c.height);
  i.close();
  return transparente ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.82);
}

/** El color promedio de una foto, para los planos. */
export async function colorMedio(url: string): Promise<string> {
  const i = new Image();
  i.src = url;
  await i.decode();
  const c = document.createElement('canvas'), n = 32;
  c.width = c.height = n;
  const x = c.getContext('2d')!;
  x.drawImage(i, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data, s = [0, 0, 0];
  for (let k = 0; k < d.length; k += 4) for (const j of [0, 1, 2]) s[j] += d[k + j];
  return `#${s.map((v) => Math.round(v / (n * n)).toString(16).padStart(2, '0')).join('')}`;
}

/** Un cuadro de la foto de un acabado, para el PDF. */
export async function muestraJPEG(url: string): Promise<string> {
  const i = new Image();
  i.src = url;
  await i.decode();
  const c = document.createElement('canvas'), l = Math.min(i.width, i.height);
  c.width = c.height = 300;
  c.getContext('2d')!.drawImage(i, 0, 0, l, l, 0, 0, 300, 300);
  return c.toDataURL('image/jpeg', 0.85);
}
