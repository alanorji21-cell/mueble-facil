// Lo que comparten todos los PDF: letra, saltos de página, títulos y tablas.
import type { ReactElement } from 'react';
import { jsPDF } from 'jspdf';
import { dibujoAImagen } from './archivos';
import { dibujoAlPDF } from './vector';

export type RGB = [number, number, number];
export const VERDE: RGB = [35, 78, 68], TINTA: RGB = [34, 48, 45], GRIS: RGB = [107, 119, 115], BLANCO: RGB = [255, 255, 255];
export const M = 14, W = 210, H = 297;
export interface Columna { titulo: string; ancho: number; derecha?: boolean }

export class Documento {
  readonly d = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  y = M + 4;
  /** Sale en rojo en la parte de arriba de todas las páginas. */
  marca = '';
  constructor(private pie: string) { this.d.setProperties({ title: pie }); }
  letra(n: number, color: RGB = TINTA, negrita = false) { this.d.setFont('helvetica', negrita ? 'bold' : 'normal'); this.d.setFontSize(n); this.d.setTextColor(...color); }
  /** Lo que va arriba de cada hoja nueva. */
  alPasar: (() => void) | null = null;
  pagina() { this.d.addPage(); this.y = M + 4; this.alPasar?.(); }
  /** Pasa de página si lo que sigue no cabe entero. */
  sitio(alto: number) { if (this.y + alto > H - 16) this.pagina(); }
  titulo(s: string, junto = 14) {
    if (this.y > M + 5) this.y += 3;
    this.sitio(junto);
    this.letra(12.5, VERDE, true); this.d.text(this.d.splitTextToSize(s, W - 2 * M)[0], M, this.y);
    this.d.setDrawColor(...VERDE); this.d.setLineWidth(0.3); this.d.line(M, this.y + 2, W - M, this.y + 2);
    this.y += 8.5;
  }
  parrafo(s: string, n = 9.5, color: RGB = TINTA, negrita = false) {
    this.letra(n, color, negrita);
    const alto = n * 0.46;
    for (const l of this.d.splitTextToSize(s, W - 2 * M) as string[]) { this.sitio(alto); this.letra(n, color, negrita); this.d.text(l, M, this.y); this.y += alto; }
    this.y += 1.5;
  }
  tabla(cols: Columna[], filas: string[][], n = 8) {
    const alto = n * 0.44, encabezado = () => {
      this.d.setFillColor(238, 242, 239); this.d.rect(M, this.y - 3.6, W - 2 * M, 5.4, 'F');
      this.letra(n - 0.5, GRIS, true);
      let x = M; for (const c of cols) { this.d.text(c.titulo, c.derecha ? x + c.ancho - 1.5 : x + 1, this.y, c.derecha ? { align: 'right' } : {}); x += c.ancho; }
      this.y += 5.4;
    };
    this.sitio(14); encabezado();
    for (const f of filas) {
      this.letra(n);
      const celdas = f.map((s, i) => this.d.splitTextToSize(s, cols[i].ancho - 2.5) as string[]);
      const h = Math.max(...celdas.map((c) => c.length)) * alto + 1.8;
      if (this.y + h > H - 16) { this.pagina(); encabezado(); this.letra(n); }
      let x = M; celdas.forEach((c, i) => { this.d.text(c, cols[i].derecha ? x + cols[i].ancho - 1.5 : x + 1, this.y, cols[i].derecha ? { align: 'right' } : {}); x += cols[i].ancho; });
      this.d.setDrawColor(222, 226, 223); this.d.setLineWidth(0.15); this.d.line(M, this.y + h - alto - 0.4, W - M, this.y + h - alto - 0.4);
      this.y += h;
    }
    this.y += 4;
  }
  /** Un dibujo nuestro, tan grande como quepa sin pasar de altoMax. */
  async dibujo(que: ReactElement, altoMax: number, titulo?: string) {
    const i = await dibujoAImagen(que, 2000);
    const an = Math.min(W - 2 * M, altoMax / i.razon), al = an * i.razon;
    if (titulo) this.titulo(titulo, al + 12); else this.sitio(al);
    this.d.addImage(i.url, 'JPEG', (W - an) / 2, this.y - 2, an, al);
    this.y += al + 5;
  }
  /** Franja con el nombre del mueble, como en los planos de la versión anterior. */
  franja(s: string, derecha = '', chica = false) {
    const h = chica ? 6 : 9;
    this.d.setFillColor(242, 236, 224); this.d.rect(M, this.y - 4, W - 2 * M, h, 'F');
    const base = this.y - 4 + h / 2 + (chica ? 1.1 : 1.6);
    this.letra(chica ? 8.5 : 9.5, GRIS); const w = this.d.getTextWidth(derecha); if (derecha) this.d.text(derecha, W - M - 2, base, { align: 'right' });
    this.letra(chica ? 8.5 : 12, chica ? GRIS : TINTA, true); this.d.text((this.d.splitTextToSize(s, W - 2 * M - w - 8) as string[])[0], M + 2, base);
    this.y += h + (chica ? 1 : 2);
  }
  /** Un dibujo nuestro como líneas y texto, no como foto. */
  vector(que: ReactElement, altoMax: number, titulo?: string) {
    let puesto = false;
    const { h } = dibujoAlPDF(this.d, que, (r) => { const w = Math.min(W - 2 * M, altoMax / r); if (titulo) this.titulo(titulo, w * r + 12); else this.sitio(w * r); puesto = true; return { x: (W - w) / 2, y: this.y - 3, w }; });
    if (puesto) this.y += h + 3;
  }
  cerrar(): ArrayBuffer {
    const n = this.d.getNumberOfPages();
    for (let i = 1; i <= n; i++) { this.d.setPage(i); this.letra(8, GRIS); this.d.text(`${i} de ${n}`, W - M, H - 8, { align: 'right' }); this.d.text(this.d.splitTextToSize(this.pie, 150)[0], M, H - 8); if (this.marca) { this.letra(9, [176, 58, 40], true); this.d.text(this.marca, W / 2, 10, { align: 'center' }); } }
    return this.d.output('arraybuffer');
  }
}
