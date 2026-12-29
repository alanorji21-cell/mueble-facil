// Lo que hace una persona en la aplicación: botones, casillas y archivos. Nada de aquí lee ni escribe el almacenamiento del navegador:
// lo guardado se comprueba recargando, y el diseño se conoce por la pantalla y por los archivos que la aplicación descarga.
import { expect, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { HTML, pagina, RESULTADOS } from '../rutas.mjs';
import { paginasPDF } from './pdf.ts';

export type Fila = { codigo: string; pieza: string; terminado: string; corte: string; canto: string };
export type Medidas = { ancho?: number; alto?: number; fondo?: number };
export type Componente = { id: string; n: number; clase: string; nombre: string; pos: { desde: string; valor: number | null } | null; lados: { de: string; a: string } | null; altos: { de: string; a: string } | null; operaciones: Record<string, unknown>[] };
export type Mueble = { id: string; nombre: string; codigo: string; tipo: string; ancho: number; alto: number; fondo: number; aMedida: { componentes: Componente[]; siguiente: number } };
export type Proyecto = { version: number; nombre: string; modulos: Mueble[]; aprobado?: unknown };
export type Papeles = { csv: string; pdf: string; paginas: string[]; etiquetas: string; hojas: string[] };

export const numero = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'));
export const lados = (t: string) => t.split(' × ').map(numero) as [number, number];
export const seguro = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const dos = (n: number) => String(n).padStart(2, '0');

export class Juan {
  readonly fallas: string[] = []; readonly p: Page; readonly contexto: BrowserContext; readonly carpeta: string; readonly url: string;
  private constructor(p: Page, contexto: BrowserContext, carpeta: string, url: string) {
    this.p = p; this.contexto = contexto; this.carpeta = carpeta; this.url = url;
    p.setDefaultTimeout(20_000); p.on('pageerror', (e) => this.fallas.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') this.fallas.push(m.text()); });
  }
  /** Una persona nueva: navegador limpio y sin internet. `evidencia` es la carpeta donde quedan sus archivos. */
  static async llega(nav: Browser, evidencia: string, o: { archivo?: string; contexto?: BrowserContext } = {}): Promise<Juan> {
    const c = o.contexto ?? await nav.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, acceptDownloads: true, offline: true });
    const d = path.join(RESULTADOS, 'evidencias', evidencia); mkdirSync(d, { recursive: true });
    const j = new Juan(await c.newPage(), c, d, pagina(o.archivo ?? HTML)); await j.p.goto(`${j.url}#/`);
    return j;
  }

  // ---------- pantalla ----------
  boton(n: string | RegExp, en: Page | Locator = this.p) { return en.getByRole('button', { name: n, exact: true }); }
  get panel() { return this.p.locator('.panel'); }
  /** Los muebles del proyecto, en la lista de la izquierda. */
  get muebles() { return this.p.locator('.muebles:not([aria-label]) button'); }
  get props() { return this.p.locator('.propiedades'); }
  get ventana() { return this.p.getByRole('dialog'); }
  componentes(n?: string) { const l = this.p.locator('[aria-label="Componentes del mueble"] button'); return n ? l.filter({ hasText: n }) : l; }
  async nombres() { return (await this.componentes().locator('strong').allInnerTexts()).map((s) => s.replace(/^M\d+-/, '')); }
  async errores() { return (await this.panel.locator('.aviso.error').allInnerTexts()).join(' | '); }
  /** Escribe y sale de la casilla, como con el tabulador. */
  async escribir(c: Locator, v: string | number) { await c.fill(String(v)); await c.press('Tab'); }
  /** Espera a que la propia aplicación diga que guardó. */
  async guardado() { await expect(this.p.locator('.guardado')).toHaveText('Guardado'); }
  async paso(n: 'Ambiente' | 'Diseño' | 'Corte' | 'Cotización' | 'Entregar') { await this.p.locator('.pasos-nav').getByText(n).click(); await this.p.locator('.pasos-nav [aria-current]').filter({ hasText: n }).waitFor(); }
  async foto(n: string, completa = false) { await this.p.screenshot({ path: path.join(this.carpeta, `${n}.png`), fullPage: completa }); }
  async recargar() { await this.guardado(); await this.p.reload(); await this.p.waitForSelector('.pasos-nav'); }
  async inicio() { await this.p.goto(`${this.url}#/`); await this.boton('Crear proyecto').first().waitFor(); }

  // ---------- proyectos y muebles ----------
  async proyecto(n: string) { await this.inicio(); await this.boton('Crear proyecto').first().click(); await this.ventana.getByLabel('Nombre del proyecto').fill(n); await this.boton('Crear proyecto', this.ventana).click(); await this.p.waitForSelector('.diseno'); }
  async mueble(nombre: string, m: Required<Medidas>, espesor = 18) {
    await this.boton('Crear mueble personalizado').click(); await this.escribir(this.ventana.getByLabel('Nombre o referencia'), nombre);
    for (const [k, v] of [['Ancho', m.ancho], ['Alto', m.alto], ['Fondo', m.fondo]] as const) await this.escribir(this.ventana.getByLabel(k, { exact: true }), v);
    await this.ventana.getByLabel('Espesor del tablero').selectOption(String(espesor)); await this.boton('Crear', this.ventana).click(); await this.componentes().first().waitFor(); await this.guardado();
  }
  /** Vuelve al diseño y abre el mueble de ese puesto en la lista. */
  async abrir(n = 0) { await this.paso('Diseño'); if (n || !(await this.componentes().count())) await this.muebles.nth(n).click(); await this.componentes().first().waitFor(); }
  async medir(m: Medidas) { for (const [k, v] of Object.entries(m)) await this.escribir(this.panel.getByLabel(k[0].toUpperCase() + k.slice(1), { exact: true }), v); await this.guardado(); }
  async escoger(n: string) { await this.componentes(n).first().click(); await this.props.waitFor(); }
  /** Agrega y devuelve su nombre como sale en la lista, p. ej. «Entrepaño 08». */
  async agregar(q: 'entrepaño' | 'división' | 'puertas' | 'cajones') { const antes = new Set(await this.nombres()); await this.boton(`Agregar ${q}`, this.panel).click(); await expect.poll(async () => (await this.nombres()).length).toBe(antes.size + 1); return (await this.nombres()).find((x) => !antes.has(x))!; }
  casilla(t: string | RegExp) { return this.props.locator('.campo', { hasText: t }).locator('input').first(); }
  async altura(v: number | string) { await this.escribir(this.casilla('De la base a su cara de abajo'), v); }
  async izquierda(v: number | string) { await this.escribir(this.casilla('Espacio que deja a la izquierda'), v); }
  async opcion(grupo: string, o: string) { await this.props.getByRole('group', { name: grupo }).getByRole('button', { name: o, exact: true }).click(); }

  // ---------- recortes y diagonales ----------
  async recorte(o: { esquina?: string; uno: number | string; otro: number | string; a?: number; b?: number }) {
    const f = this.props.locator('fieldset[data-operacion=rectangulo]').last(), n = await this.props.locator('fieldset[data-operacion=rectangulo]').count(); await this.boton('Agregar recorte rectangular', this.props).click(); await expect(this.props.locator('fieldset[data-operacion=rectangulo]')).toHaveCount(n + 1);
    if (o.esquina) await f.getByLabel('Se mide desde la esquina').selectOption({ label: o.esquina });
    const m = f.getByLabel(/^Mide /), d = f.getByLabel(/^Desde el borde/); await this.escribir(m.nth(0), o.uno); await this.escribir(m.nth(1), o.otro); if (o.a !== undefined) await this.escribir(d.nth(0), o.a); if (o.b !== undefined) await this.escribir(d.nth(1), o.b); await this.guardado();
  }
  async diagonal(o: { va?: string; esquina?: string; desde?: string; retira?: string; uno: number | string; otro: number | string }) {
    const l = this.props.locator('fieldset[data-operacion=diagonal]'), n = await l.count(); await this.boton('Agregar corte en diagonal', this.props).click(); await expect(l).toHaveCount(n + 1); const f = l.last();
    if (o.va) await f.getByLabel('Cómo va la diagonal').selectOption({ label: o.va });
    if (o.esquina) await f.getByLabel('Se mide desde la esquina').selectOption({ label: o.esquina });
    if (o.desde) await f.getByRole('group', { name: 'Se mide desde el borde' }).getByRole('button', { name: o.desde }).click();
    if (o.retira) await f.getByRole('group', { name: 'Se retira' }).getByRole('button', { name: o.retira }).click();
    await this.puntos(o.uno, o.otro);
  }
  async puntos(uno: number | string, otro: number | string) { await this.escribir(this.props.getByLabel(/^Punto 1/).last(), uno); await this.escribir(this.props.getByLabel(/^Punto 2/).last(), otro); await this.guardado(); }
  /** La figura del dibujo acotado, leída de sus coordenadas en milímetros: no de los textos. */
  async figura(codigo: string) {
    return this.p.locator(`[data-pieza-recortada="${codigo}"]`).first().evaluate((g) => {
      const l = g.getAttribute('d')!.split('Z').filter((s) => s.trim()).map((s) => s.replace('M', '').split('L').map((q) => q.trim().split(' ').map(Number) as [number, number]));
      const area = Math.abs(l.reduce((t, q) => t + q.reduce((s, [x, y], i) => { const [u, v] = q[(i + 1) % q.length]; return s + (x * v - u * y) / 2; }, 0), 0)), r1 = (v: number) => Math.round(v * 10) / 10;
      const svg = g.closest('svg')!;
      return { area, puntos: l[0].map(([x, y]) => `${r1(x)},${r1(y)}`).sort(), largos: [...svg.querySelectorAll('[data-largo-corte]')].map((e) => (e as SVGElement).dataset.largoCorte!), cotas: [...svg.querySelectorAll('text')].map((e) => e.textContent!) };
    });
  }

  // ---------- resultados ----------
  async lista(): Promise<Fila[]> { await this.paso('Corte'); await this.boton('Pieza por pieza').click(); return this.p.locator('.mueble-corte tbody tr').evaluateAll((l) => l.map((f) => { const [codigo, pieza, terminado, corte, canto] = [...f.children].map((c) => (c as HTMLElement).innerText.trim()); return { codigo, pieza, terminado, corte, canto }; })); }
  async precio() { await this.paso('Cotización'); return numero((await this.p.locator('.total').innerText()).match(/\$\s?([\d.]+)/)![1]); }
  /** Precio ficticio en todo lo que no tenga, para que haya costo. */
  async precios(v = 45000) { await this.paso('Cotización'); for (const c of await this.p.locator('.precio input').all()) if (await c.inputValue() === '0') { await c.fill(String(v)); await c.press('Enter'); } await this.guardado(); }
  async bajar(b: string, archivo: string) { const [d] = await Promise.all([this.p.waitForEvent('download', { timeout: 90_000 }), this.boton(b).first().click()]), f = path.join(this.carpeta, archivo); await d.saveAs(f); return f; }
  async exportar(archivo = 'proyecto.json') { await this.guardado(); await this.paso('Entregar'); const f = await this.bajar('Guardar copia (JSON)', archivo); return { archivo: f, proyecto: JSON.parse(readFileSync(f, 'utf8')) as Proyecto }; }
  async csv(archivo = 'corte.csv') { await this.paso('Entregar'); return readFileSync(await this.bajar('Descargar CSV (Excel)', archivo), 'utf8'); }
  async taller(archivo = 'taller.pdf') { await this.paso('Entregar'); return paginasPDF(await this.bajar('PDF para el taller', archivo)); }
  async etiquetas(archivo = 'etiquetas.pdf') { await this.paso('Entregar'); return paginasPDF(await this.bajar('Etiquetas', archivo)); }
  async papeles(suf = ''): Promise<Papeles> { const csv = await this.csv(`corte${suf}.csv`), paginas = await this.taller(`taller${suf}.pdf`), hojas = await this.etiquetas(`etiquetas${suf}.pdf`); return { csv, paginas, pdf: paginas.join(' '), hojas, etiquetas: hojas.join(' ') }; }
  async importar(archivo: string) {
    await this.inicio(); await this.p.getByLabel('Archivo del proyecto').setInputFiles(archivo); await this.p.locator('.diseno').or(this.boton('Entendido')).first().waitFor();
    const aviso = await this.boton('Entendido').count() ? await this.ventana.innerText() : ''; if (aviso) await this.boton('Entendido').click(); await this.p.waitForSelector('.diseno'); await this.guardado(); return aviso;
  }

  // ---------- plan y aprobación ----------
  /** Si hay plan de corte, y si no, por qué. */
  async plan() { await this.paso('Corte'); await this.boton('Plan de corte').click(); const l = this.p.locator('[data-plan]'); await l.first().waitFor(); return { estado: await l.first().getAttribute('data-plan'), texto: await this.p.locator('main').innerText(), laminas: await this.p.locator('.laminas').count() }; }
  /** Abre la ventana de aprobar y dice si deja o no. */
  async intentaAprobar() { await this.paso('Entregar'); await this.boton('Aprobar para el taller').click(); const t = await this.ventana.innerText(), puede = await this.boton('Aprobar', this.ventana).count() > 0; await this.boton(puede ? 'Cancelar' : 'Cerrar', this.ventana).click(); return { puede, texto: t }; }
  /** Lo que se contesta fuera de la ventana de aprobar. Todo es ficticio. */
  async anclar() { await this.paso('Entregar'); for (const h of await this.p.locator('[data-parte=anclajes] [role=group][aria-label^="Anclaje de"]').all()) { await this.boton('Definido', h).click(); await h.getByLabel('Muro o soporte').selectOption('Concreto'); for (const [k, v] of [['Quién lo definió', 'QA ficticio: Ana Prueba'], ['Con qué se fija', 'QA ficticio: solución de prueba'], ['Observaciones del anclaje', 'QA ficticio']]) await this.escribir(h.getByLabel(k), v); } await this.guardado(); }
  async cobrar() { await this.precios(); for (const q of ['Transporte', 'Instalación']) await this.boton('No se cobra aparte', this.p.getByRole('group', { name: q, exact: true })).click(); const b = this.p.getByRole('button', { name: /^Confirmar \d/ }); if (await b.count()) await b.click(); await this.p.getByRole('group', { name: 'Impuestos', exact: true }).getByRole('button', { name: 'No lleva' }).click(); await this.guardado(); }
  /** Llena la ventana de aprobar con respuestas de QA y aprueba. */
  async aprobar(respuesta = 'QA ficticio: sin canto, lijado') { await this.paso('Entregar'); await this.boton('Aprobar para el taller').click(); const d = this.ventana; for (const c of await d.locator('input[type=checkbox]').all()) await c.check(); for (const c of await d.locator('input:not([type=checkbox]), textarea').all()) await this.escribir(c, respuesta); await this.boton('Aprobar', d).click(); await this.guardado(); await expect(this.p.locator('.aviso.bien', { hasText: 'Aprobado para el taller' })).toBeVisible(); }
  async aprobado() { await this.paso('Entregar'); return await this.p.locator('.aviso.bien', { hasText: 'Aprobado para el taller' }).count() > 0; }
  async deshacer(n = 1) { for (let i = 0; i < n; i++) await this.boton('Deshacer').click(); await this.guardado(); }
  async rehacer(n = 1) { for (let i = 0; i < n; i++) await this.boton('Rehacer').click(); await this.guardado(); }
  async adios() { expect(this.fallas, 'la aplicación no dio errores').toEqual([]); await this.contexto.close(); }
}

// ---------- leer los documentos ----------
/** El CSV hecho tabla: un renglón por grupo de piezas y por cada sección. */
export function leerCSV(csv: string) {
  const partes = csv.replace(/^\uFEFF/, '').split(/\r?\n/), tabla = (titulo: string) => { const i = partes.findIndex((l) => l === titulo || l.startsWith(`${titulo};`)); if (i < 0) return [] as Record<string, string>[]; const cab = partes[i] === titulo ? i + 1 : i, nombres = partes[cab].split(';'), l: Record<string, string>[] = []; for (let k = cab + 1; k < partes.length && partes[k].trim(); k++) { const v = celdas(partes[k]); l.push(Object.fromEntries(nombres.map((n, q) => [n, v[q] ?? '']))); } return l; };
  return { encabezado: partes.slice(0, partes.indexOf('')), modulos: tabla('POR MÓDULO'), todo: tabla('TODO EL PROYECTO'), material: tabla('MATERIAL'), herrajes: tabla('HERRAJES Y ACCESORIOS') };
}
const celdas = (l: string) => { const r: string[] = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const x = l[i]; if (q) { if (x === '"' && l[i + 1] === '"') { c += '"'; i++; } else if (x === '"') q = false; else c += x; } else if (x === '"' && !c) q = true; else if (x === ';') { r.push(c); c = ''; } else c += x; } return [...r, c]; };
export const codigosCSV = (csv: string, parte: 'modulos' | 'todo' = 'modulos') => leerCSV(csv)[parte].flatMap((f) => f['Códigos'].split(' ').filter(Boolean));
export const cuantos = (csv: string, herraje: RegExp) => leerCSV(csv).herrajes.filter((h) => herraje.test(h['HERRAJES Y ACCESORIOS'])).reduce((s, h) => s + numero(h.Cantidad), 0);

/** Los tres papeles contra la lista de la pantalla: los mismos códigos, una vez cada uno, y las mismas medidas. */
export function coinciden(l: Fila[], d: Papeles, borrador = true) {
  const cod = l.map((f) => f.codigo), orden = [...cod].sort(); expect(cod.length, 'hay piezas').toBeGreaterThan(0); expect(new Set(cod).size, 'códigos sin repetir en pantalla').toBe(cod.length);
  for (const p of ['modulos', 'todo'] as const) expect(codigosCSV(d.csv, p).sort(), `CSV, ${p}: los mismos códigos, una sola vez`).toEqual(orden);
  for (const f of leerCSV(d.csv).modulos) { if (f.Pieza === 'SIN PIEZAS') { expect([f.Cantidad, f['Códigos']], `${f['Módulo']}: un equipo no tiene piezas`).toEqual(['0', '']); continue; } const c = f['Códigos'].split(' '); expect(Number(f.Cantidad), `CSV: cantidad de ${c}`).toBe(c.length); for (const k of c) { const q = l.find((x) => x.codigo === k)!; expect([`${f['Largo terminado (mm)']} × ${f['Ancho terminado (mm)']}`, `${f['Largo de corte (mm)']} × ${f['Ancho de corte (mm)']}`], `CSV: medidas de ${k}`).toEqual([q.terminado, q.corte]); } }
  const et = etiquetasDe(d.hojas); expect(et.map((e) => e.codigo).sort(), 'etiquetas: una por pieza').toEqual(orden);
  for (const e of et) { const q = l.find((x) => x.codigo === e.codigo)!; expect(e.texto, `etiqueta de ${e.codigo}`).toContain(`Terminada ${q.terminado}`); }
  for (const f of l) { expect(d.pdf, `PDF: está ${f.codigo}`).toMatch(new RegExp(`(^|\\s)${seguro(f.codigo)}(\\s|$|:|,)`)); expect(d.pdf, `PDF: terminada de ${f.codigo}`).toContain(f.terminado); expect(d.pdf, `PDF: corte de ${f.codigo}`).toContain(f.corte); }
  for (const [n, t] of [['CSV', d.csv], ['PDF', d.pdf], ['etiquetas', d.etiquetas]] as const) (borrador ? expect(t, `${n}: es BORRADOR`) : expect(t, `${n}: no es borrador`).not).toMatch(/BORRADOR/);
}
/** Parte las hojas de etiquetas en una por pieza. */
export function etiquetasDe(hojas: string[]) { return hojas.flatMap((h) => { const r = [...h.matchAll(/(?:^|\s)(M\d+-\d+(?:\.\d+)?(?:-\d+)?)\s(?=(?:(?!\sM\d+-\d).)*?Terminada )/g)]; return r.map((m, i) => ({ codigo: m[1], texto: h.slice(m.index!, r[i + 1]?.index ?? h.length) })); }); }
