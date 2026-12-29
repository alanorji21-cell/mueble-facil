// Ampliación de la biblioteca: composiciones que se estudiaron en una lista de
// tipos de Nobilia y se construyen con las reglas de la Biblioteca paramétrica.
// De Nobilia salen la composición y sus proporciones; la caja, los espesores y
// los herrajes son los del taller. Ninguna reemplaza a un módulo existente.
import { DETRAS_DE_LA_GOLA, fila, LINEAS, rango, type FichaBiblioteca } from './biblioteca';
import { abierto, cajones, equipo, puertas, zona, type EnCatalogo } from './catalogo';
import type { AmbienteFamilia, Modulo } from './tipos';

export const VERSION_AMPLIACION = '2.1';
export interface Registro {
  /** El módulo de la biblioteca cuyas reglas usa. */
  familia: string;
  /** Tipo y página en la lista de Nobilia. */
  referencia: { tipo: string; pagina: number };
  /** Lo que se puede escoger, además del rango de medidas. */
  opciones: string;
  geometria: string;
  herrajes: string;
  /** Lo que hay que confirmar antes de fabricar. */
  confirmar?: string;
  version: string;
}
export type DeAmpliacion = EnCatalogo & { ficha: FichaBiblioteca; registro: Registro };

const con = (ambiente: AmbienteFamilia, categoria: string, tipo: Modulo['tipo'], comun: Partial<Modulo>) =>
  (codigo: string, clave: string, nombre: string, para: string, datos: Partial<Modulo>, r: Omit<Registro, 'version'>): DeAmpliacion =>
    ({ ...fila(ambiente, categoria, tipo, comun)(codigo, r.referencia.pagina, r.familia, clave, nombre, para, datos), registro: { ...r, version: VERSION_AMPLIACION } });

const bajo = con('Cocina', 'Bajos', 'base', LINEAS.bajo);
const conEquipo = con('Cocina', 'Estufa, horno y lavaplatos', 'base', LINEAS.bajo);
const torre = con('Cocina', 'Torres', 'torre', LINEAS.torre);
const alto = con('Cocina', 'Altos', 'aereo', LINEAS.alto);
const remate = con('Cocina', 'Remates', 'remate', { ...LINEAS.bajo, apertura: 'manija' });
const remateTorre = con('Cocina', 'Remates', 'remate', { ...LINEAS.torre, apertura: 'manija' });
const NEVERA = (ancho: [number, number]) => rango(ancho, [1600, 2400], [650, 900]);
const B = LINEAS.bajo.rango, T = LINEAS.torre.rango, A = LINEAS.alto.rango;
const ESTUFA = { enMeson: { ficha: 'gas_60', recorte: null }, ancho: 800, rango: { ...B, ancho: [600, 1200] as [number, number], fondo: [520, 700] as [number, number] } };

export const AMPLIACION: DeAmpliacion[] = [
  // ---------- 1. bases y gaveteros ----------
  bajo('AM01', 'am_cajonera_escalonada', 'Cajonera de tres altos', 'Un cajón bajito arriba y dos hondos', { ancho: 600, rango: { ...B, ancho: [300, 1200] }, zonas: [zona(cajones(3, null, { frentes: [285, 285, 141] }))] }, {
    familia: 'MI03', referencia: { tipo: 'UA', pagina: 3 }, opciones: 'Bandeja de cubiertos: sí o no', geometria: 'Los frentes guardan la proporción 285 : 285 : 141 en todo alto. Cada caja mide 53 menos que su sitio.', herrajes: '3 pares de riel; gola L y dos golas C' }),
  bajo('AM02', 'am_cajonera_dos_uno', 'Cajonera de dos bajitos y uno hondo', 'Dos cajones bajitos arriba y uno hondo abajo', { ancho: 600, rango: { ...B, ancho: [300, 1200] }, zonas: [zona(cajones(3, null, { frentes: [357, 177, 177] }))] }, {
    familia: 'MI03', referencia: { tipo: 'UD2SA', pagina: 3 }, opciones: 'Bandeja de cubiertos: sí o no', geometria: 'Frentes en proporción 357 : 177 : 177.', herrajes: '3 pares de riel; gola L y dos golas C' }),
  bajo('AM03', 'am_cajonera_cuatro', 'Cajonera de tres bajitos y uno hondo', 'Tres cajones bajitos y uno hondo abajo', { ancho: 600, rango: rango([300, 1200], [800, 1000], [450, 700]), zonas: [zona(cajones(4, null, { frentes: [285, 141, 141, 141] }))] }, {
    familia: 'MI03', referencia: { tipo: 'U3SA', pagina: 3 }, opciones: 'Bandeja de cubiertos: sí o no', geometria: 'Frentes en proporción 285 : 141 : 141 : 141. Empieza en 800 de alto: más bajito, la caja queda muy pequeña.', herrajes: '4 pares de riel; gola L y tres golas C' }),
  bajo('AM04', 'am_cajon_2p', 'Cajón corrido y dos puertas', 'Un cajón de lado a lado sobre dos puertas', { ancho: 800, rango: { ...B, ancho: [600, 1200] }, zonas: [zona(puertas(2, 1), cajones(1, 180 + DETRAS_DE_LA_GOLA))] }, {
    familia: 'MI04', referencia: { tipo: 'USG', pagina: 3 }, opciones: 'Entrepaños; bandeja de cubiertos', geometria: 'Como MI04, con dos puertas de A/2 − 4.', herrajes: '1 par de riel; 4 bisagras; gola L y gola C' }),
  bajo('AM05', 'am_2cajones_2p', 'Dos cajones y dos puertas', 'Dos cajones, uno al lado del otro, sobre dos puertas', { ancho: 900, rango: { ...B, ancho: [800, 1200] }, zonas: [zona(puertas(1, 1), cajones(1, 180 + DETRAS_DE_LA_GOLA)), zona(puertas(1, 1, { bisagra: 'der' }), cajones(1, 180 + DETRAS_DE_LA_GOLA))] }, {
    familia: 'MI04', referencia: { tipo: 'US', pagina: 3 }, opciones: 'Entrepaños de cada lado; bandeja de cubiertos', geometria: 'División H − 118 al centro; cada lado como MI04.', herrajes: '2 pares de riel; 4 bisagras; gola L y dos golas C' }),

  // ---------- 2. lavaplatos, cocción y lavavajillas ----------
  conEquipo('AM06', 'am_fregadero_fijo', 'Lavaplatos con frente fijo', 'Frente fijo donde baja la poceta y dos puertas', { ancho: 800, rango: { ...B, ancho: [800, 1200], fondo: [520, 700] }, enMeson: { ficha: 'sobreponer_80', recorte: null }, zonas: [zona(puertas(2, 0, { falso: 141 }))] }, {
    familia: 'MI05', referencia: { tipo: 'SPU', pagina: 4 }, opciones: 'Lavaplatos de su ficha', geometria: 'Frente fijo de 141 y puertas debajo; sin entrepaño, por la tubería.', herrajes: '4 bisagras; gola L y gola C' }),
  conEquipo('AM07', 'am_estufa_2hondos', 'Estufa con dos cajones hondos', 'Estufa de empotrar y dos cajones para ollas', { ...ESTUFA, zonas: [zona(cajones(2))] }, {
    familia: 'MI15', referencia: { tipo: 'KD2A', pagina: 4 }, opciones: 'Estufa de su ficha', geometria: 'Como MI15; el cajón de arriba baja lo que ocupa la estufa.', herrajes: '2 pares de riel; gola L y gola C', confirmar: 'El aire que pide la estufa por debajo, en su ficha' }),
  conEquipo('AM08', 'am_estufa_3', 'Estufa con tres cajones', 'Uno bajito arriba y dos hondos', { ...ESTUFA, rango: rango([600, 1200], [800, 1000], [520, 700]), zonas: [zona(cajones(3, null, { frentes: [285, 285, 177] }))] }, {
    familia: 'MI03', referencia: { tipo: 'KS2A', pagina: 4 }, opciones: 'Estufa de su ficha', geometria: 'Nobilia usa 141 arriba. Aquí es 177: con la estufa del taller, un frente de 141 no deja caja que sirva.', herrajes: '3 pares de riel; gola L y dos golas C', confirmar: 'El aire que pide la estufa por debajo, en su ficha' }),
  con('Cocina', 'Estufa, horno y lavaplatos', 'remate', LINEAS.bajo)('AM09', 'am_lavavajillas_panel', 'Frente para lavavajillas', 'Tapa un lavavajillas de los que llevan panel', { ancho: 600, remate: 'frenteEquipo', rango: { ...B, ancho: [450, 600] } }, {
    familia: 'MI06', referencia: { tipo: 'GSBD', pagina: 4 }, opciones: 'Para equipo de 45 o de 60', geometria: 'Un frente H − 152 × A − 4 y su zócalo; el hueco no lleva caja.', herrajes: 'Los del equipo; sin tornillería propia', confirmar: 'Alto y peso de frente, tornillos y zócalo que admite el equipo' }),

  // ---------- 3. esquinas ----------
  remate('AM10', 'am_rincon', 'Rincón cerrado de dos paredes', 'Separa los frentes de las dos paredes para que abran', { ancho: 650, fondo: 650, remate: 'rincon', rango: rango([600, 750], [700, 1000], [600, 750]) }, {
    familia: 'TR07', referencia: { tipo: 'UPE', pagina: 4 }, opciones: 'Medida por cada pared', geometria: 'Dos rellenos en ángulo de 72 vistos, con listón y zócalo por cada lado. Los muebles vecinos arrancan donde termina.', herrajes: 'Tornillos', confirmar: 'Los 72 alcanzan sin manija saliente; con manija, mida cuánto sale' }),

  // ---------- 4. torres ----------
  torre('AM11', 'am_torre_horno_3', 'Torre de horno con tres cajones', 'Dos cajones hondos y uno bajito, horno y puertas', { ancho: 600, rango: { ...T, ancho: [600, 1000], alto: [2000, 2500] }, zonas: [zona(cajones(3, 700, { frentes: [285, 285, 141] }), equipo('horno_electrico', 620), puertas(2, 1))] }, {
    familia: 'TL02', referencia: { tipo: 'GOS2A', pagina: 11 }, opciones: 'Horno de su ficha', geometria: 'Banco de 700 con frentes 285 : 285 : 141; lo demás como TL02.', herrajes: '3 pares de riel; 4 golas C', confirmar: 'Ventilación del horno' }),
  torre('AM12', 'am_torre_media', 'Media torre de horno', 'Más bajita que una torre: cajones, horno y puertas', { ancho: 600, alto: 1612, rango: { ...T, ancho: [600, 1000], alto: [1600, 1750] }, zonas: [zona(cajones(2, 400), equipo('horno_electrico', 620), puertas(2))] }, {
    familia: 'TL02', referencia: { tipo: 'GOS', pagina: 9 }, opciones: 'Horno de su ficha', geometria: 'Como TL02, con 1512 de caja más el zócalo de 100.', herrajes: '2 pares de riel; 4 bisagras; 3 golas C', confirmar: 'Ventilación del horno' }),
  torre('AM13', 'am_torre_cajones', 'Despensa con cajones adentro', 'Una puerta alta; por dentro cajones y repisas', { ancho: 600, apertura: 'push', rango: { ...T, ancho: [450, 600] }, zonas: [zona(cajones(4, 800, { tras: true }), puertas(1, 3))] }, {
    familia: 'TL06', referencia: { tipo: 'HI', pagina: 10 }, opciones: 'Cuántos cajones y repisas', geometria: 'Banco de 800 metido 80 por las bisagras, como ME07; puerta entera como TL06.', herrajes: '4 pares de riel; bisagras de la puerta; expulsores' }),

  // ---------- 5. altos ----------
  alto('AM14', 'am_alto_micro', 'Alto para microondas', 'Nicho para microondas de empotrar y puertas arriba', { ancho: 600, alto: 792, y: 1408, fondo: 450, rango: rango([600, 630], [720, 900], [440, 620]), zonas: [zona(equipo('microondas', 420), puertas(2))] }, {
    familia: 'MS13', referencia: { tipo: 'WM', pagina: 25 }, opciones: 'Microondas de su ficha', geometria: 'Caja de alto con nicho de 420, como el de TL03, y puertas encima.', herrajes: '4 bisagras; cuelgue para alto', confirmar: 'Peso del mueble cargado, ventilación y toma eléctrica' }),
  alto('AM15', 'am_botellero_alto', 'Botellero abierto', 'Angosto, con repisas fijas para botellas', { ancho: 150, rango: { ...A, ancho: [150, 200], alto: [600, 1100] }, zonas: [zona(abierto(4))] }, {
    familia: 'MS04', referencia: { tipo: 'WR 15', pagina: 23 }, opciones: 'Cuántas repisas', geometria: 'Alto abierto con repisas de F − 24.', herrajes: 'Soportes de entrepaño; cuelgue para alto' }),

  // ---------- 6. paneles y accesorios ----------
  remate('AM16', 'am_espalda', 'Panel de espalda para isla', 'Tapa por detrás los muebles de una isla', { ancho: 1200, alto: 880, fondo: 18, zocalo: 0, cubierta: 'ninguna', remate: 'respaldo', rango: rango([250, 1800], [700, 1000], [18, 18]) }, {
    familia: 'TR05', referencia: { tipo: 'RK', pagina: 4 }, opciones: 'Material de frente', geometria: 'Un tablero A × H con canto en los cuatro lados. Para en 1800: es lo que da una lámina con la veta parada.', herrajes: 'Tornillos desde adentro' }),
  con('Cocina', 'Remates', 'remate', { ...LINEAS.alto, apertura: 'manija' })('AM17', 'am_repisa', 'Repisa de pared', 'Una tabla colgada con soporte oculto', { ancho: 900, alto: 18, fondo: 250, y: 1500, remate: 'repisa', rango: rango([250, 1200], [18, 25], [150, 300]) }, {
    familia: 'MS04', referencia: { tipo: 'Wall shelf', pagina: 8 }, opciones: 'Material de frente', geometria: 'Un tablero A × F con canto en los cuatro lados. Nobilia llega a 2580; aquí para en 1200, porque no hay ficha del soporte.', herrajes: 'Soporte oculto', confirmar: 'Peso que aguantan el soporte y la pared' }),
  remateTorre('AM18', 'am_costado_nevera', 'Costado hondo para nevera', 'Tapa el lado de una nevera que sale más que los muebles', { ancho: 18, alto: 2100, fondo: 732, remate: 'panel', rango: NEVERA([18, 18]) }, {
    familia: 'TR06', referencia: { tipo: 'UWR', pagina: 8 }, opciones: 'Material de frente', geometria: 'Como TR06, pero de 650 a 900 de fondo; TR06 para en 650. Hasta 2400 de alto: es lo que da la lámina parada.', herrajes: 'Tornillos', confirmar: 'El fondo sale de los proyectos evaluados (732 y 742), no de Nobilia. Cómo se amarra al muro y al puente, y el aire que pide la nevera' }),
  remateTorre('AM19', 'am_relleno_nevera', 'Relleno hondo de torre', 'Ajusta contra el muro al lado de un costado hondo', { ancho: 50, alto: 2100, fondo: 732, remate: 'relleno', rango: NEVERA([30, 100]) }, {
    familia: 'TR07', referencia: { tipo: 'HPK20-1', pagina: 11 }, opciones: 'Material de frente', geometria: 'Como TR07 de torre, pero de 650 a 900 de fondo.', herrajes: 'Tornillos', confirmar: 'El desnivel del muro en la visita' }),
];
