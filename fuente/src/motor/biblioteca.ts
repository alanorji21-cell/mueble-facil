// Biblioteca paramétrica de Mueble Fácil (102 módulos). Es la especificación:
// códigos, rangos y composición salen de ella, y `linea` hace que armado.ts use
// sus fórmulas. Son la versión 2 de cada familia; las de la versión 1 siguen en
// catalogo.ts y plantillas.ts para los proyectos que ya las usaron.
import { abierto, cajones, equipo, extraible, puertas, zona, zonaDe, type EnCatalogo } from './catalogo';
import { nivelNuevo, plantilla } from './plantillas';
import { REGLAS_TALLER } from './reglas';
import type { AmbienteFamilia, Modulo, Nivel } from './tipos';

export const VERSION_BIBLIOTECA = '2.0';
/** `nombre`: como la llama la biblioteca. Ninguna está aprobada para fabricar: eso lo hace el taller. */
export interface FichaBiblioteca { pagina: number; nombre: string }
export type DeBiblioteca = EnCatalogo & { ficha: FichaBiblioteca };

type Rango = NonNullable<Modulo['rango']>;
type Par = [number, number];
export const rango = (ancho: Par, alto: Par, fondo: Par): Rango => ({ ancho, alto, fondo });
/** El nivel de arriba de un bajo llega hasta el mesón; el cajón usa lo que queda debajo de la gola. */
export const DETRAS_DE_LA_GOLA = 52;
const ANCHO: Par = [150, 1200];

const HOLGURAS = { borde: 2, junta: 4, rielLado: 13.5, rielFondo: 27, entrepanoLado: 0, entrepanoRetiro: 0 };
const COMUN = { caja: 'tapas', fondoCajon: 'grueso', holguras: HOLGURAS, reglas: { ...REGLAS_TALLER, amarre: 100 } } as const;
/** El alto incluye el mesón: 880 de la biblioteca + 20. */
export const LINEAS = {
  bajo: { ...COMUN, caja: 'costados', linea: 'bajo', alto: 900, fondo: 560, techo: 'amarres', cubierta: 'piedra', trasero: 'ninguno', apertura: 'gola', rango: rango(ANCHO, [700, 1000], [450, 700]) },
  alto: { ...COMUN, linea: 'alto', alto: 700, fondo: 320, y: 1500, apoyo: 'colgado', zocalo: 0, apertura: 'larga', rango: rango(ANCHO, [300, 1100], [250, 620]) },
  torre: { ...COMUN, linea: 'torre', alto: 2200, fondo: 580, apertura: 'gola', rango: rango([400, 1000], [1600, 2500], [450, 650]) },
  mueble: { ...COMUN, linea: 'mueble', trasero: 'embutido', espesorTrasero: 18, zocalo: 0 },
  bano: { ...COMUN, linea: 'bano', alto: 500, fondo: 450, y: 350, apoyo: 'colgado', trasero: 'embutido', espesorTrasero: 18, zocalo: 0, rango: rango([300, 1800], [300, 900], [300, 600]) },
} satisfies Record<string, Partial<Modulo>>;
const CLOSET = { ...LINEAS.mueble, apoyo: 'costados', alto: 2400, fondo: 600, maletero: { alto: 391, puertas: 2 }, rango: rango([400, 1500], [2000, 2800], [300, 700]) } satisfies Partial<Modulo>;
const LIBRO = { ...LINEAS.mueble, apoyo: 'costados', ancho: 800, alto: 2000, fondo: 400, rango: rango([300, 2400], [300, 2600], [200, 700]) } satisfies Partial<Modulo>;
const MESA = { ...LINEAS.mueble, ancho: 500, alto: 600, fondo: 400, rango: rango([300, 700], [200, 750], [250, 500]) } satisfies Partial<Modulo>;
const COMODA = { ...LINEAS.mueble, ancho: 1200, alto: 850, fondo: 480, rango: rango([800, 1800], [600, 1200], [300, 600]) } satisfies Partial<Modulo>;
const TV = { ...LINEAS.mueble, ancho: 600, alto: 500, fondo: 400, rango: rango([200, 2400], [300, 2350], [300, 500]) } satisfies Partial<Modulo>;

type Datos = Partial<Modulo> & { ancho: number };
/** Una fila de la biblioteca. El nombre es el que ya se conocía en la aplicación; el suyo va en la ficha. */
export const fila = (ambiente: AmbienteFamilia, categoria: string, tipo: Modulo['tipo'], comun: Partial<Modulo>) =>
  (ref: string, pagina: number, suNombre: string, clave: string, nombre: string, para: string, datos: Partial<Modulo>): DeBiblioteca => {
    const { rango: r, holguras, maletero, reglas, ...d } = { alto: 900, fondo: 560, zonas: [zona(nivelNuevo())], ...comun, ...datos } as Datos & { alto: number; fondo: number; zonas: Modulo['zonas'] };
    // cada receta con su copia: ninguna comparte listas con otra
    const suyo = { ...d, ...(holguras ? { holguras: { ...holguras } } : {}), ...(reglas ? { reglas: { ...reglas } } : {}), ...(maletero ? { maletero: { ...maletero } } : {}), rango: r ? rango([...r.ancho], [...r.alto], [...r.fondo]) : null };
    return { ref, ambiente, categoria, ficha: { pagina, nombre: suNombre }, p: plantilla(clave, tipo, nombre, para, suyo) };
  };

const bajo = fila('Cocina', 'Bajos', 'base', LINEAS.bajo);
const conEquipo = fila('Cocina', 'Estufa, horno y lavaplatos', 'base', LINEAS.bajo);
const esquina = fila('Cocina', 'Esquinas', 'base', LINEAS.bajo);
const alto = fila('Cocina', 'Altos', 'aereo', LINEAS.alto);
const torre = fila('Cocina', 'Torres', 'torre', LINEAS.torre);
const remate = (comun: Partial<Modulo>, donde = 'Remates') => fila('Cocina', donde, 'remate', { ...comun, apertura: 'manija' });
const finDeLinea = fila('Cocina', 'Remates', 'base', LINEAS.bajo);
const closet = fila('Alcoba', 'Clósets', 'closet', CLOSET);
const mesa = fila('Alcoba', 'Mesas de noche', 'librero', MESA);
const comoda = fila('Alcoba', 'Cómodas', 'librero', COMODA);
const cama = fila('Alcoba', 'Camas', 'cama', { ...LINEAS.mueble, alto: 350, fondo: 1460 });
const tv = fila('Sala', 'Muebles de TV', 'tv', TV);
const bano = fila('Baño', 'Lavamanos', 'bano', { ...LINEAS.bano, ancho: 600, sifon: true });
const banoSeco = fila('Baño', 'Almacenamiento', 'bano', { ...LINEAS.bano, ancho: 600 });
const libro = fila('Estudio', 'Bibliotecas', 'librero', LIBRO);

const tras = (n: Nivel): Nivel => ({ ...n, tras: true });
const der = { bisagra: 'der' } as const;
const tubo = { tubo: true } as const;
const sup = LINEAS.alto.rango, inf = LINEAS.bajo.rango, tor = LINEAS.torre.rango;

export const BIBLIOTECA_102: DeBiblioteca[] = [
  // ---------- cocina: bajos ----------
  bajo('MI01', 4, 'Bajo 1 puerta', 'bajo_1p', 'Bajo de una puerta', 'Con un entrepaño', { ancho: 450, zonas: [zona(puertas(1, 1))] }),
  bajo('MI02', 4, 'Bajo 2 puertas', 'base', 'Módulo base', 'Cocina o lavandería, con puertas y mesón', { ancho: 800, zonas: [zona(puertas(2, 1))] }),
  bajo('MI03', 5, 'Cajonero', 'cajonera', 'Cajonera', 'Base de cocina con tres cajones', { ancho: 600, zonas: [zona(cajones(3))] }),
  bajo('MI04', 5, 'Cajones y puerta', 'cajon_puertas', 'Cajón arriba y puerta', 'Un cajón para cubiertos y puerta abajo', { ancho: 600, zonas: [zona(puertas(1, 1), cajones(1, 180 + DETRAS_DE_LA_GOLA))] }),
  bajo('ME07', 6, 'Gavetas interiores', 'cajones_internos', 'Cajones detrás de la puerta', 'Por fuera puertas, por dentro cajones', { ancho: 600, zonas: [zona(tras(cajones(3)), puertas(2, 0, { alto: 150 }))] }),
  bajo('MI15', 7, 'Cajones profundos', 'cajones_hondos', 'Cajones hondos', 'Dos cajones grandes', { ancho: 600, zonas: [zona(cajones(2))] }),
  bajo('MI16', 7, 'Cacerolero', 'cacerolero', 'Cacerolero', 'Ancho, para ollas y sartenes', { ancho: 800, zonas: [zona(cajones(2))] }),
  conEquipo('MI05', 8, 'Fregadero', 'fregadero', 'Bajo de lavaplatos', 'Con lavaplatos de sobreponer; sin entrepaño, para la tubería', { ancho: 800, enMeson: { ficha: 'sobreponer_80', recorte: null }, zonas: [zona(puertas(2))] }),
  conEquipo('MI07', 9, 'Horno bajo cubierta', 'horno_bajo', 'Horno debajo de la estufa', 'Horno de empotrar contra el mesón, con la estufa encima', { ancho: 600, enMeson: { ficha: 'gas_60', recorte: null }, zonas: [zona(equipo('horno_electrico', null))] }),
  conEquipo('MI14', 9, 'Horno + puerta', 'horno_puerta', 'Horno y puerta', 'Horno con panel y una puerta al lado', { ancho: 1050, fondo: 580, zonas: [zonaDe(323, puertas(1, 1)), zona(equipo('horno_electrico', null, { panel: true }))] }),
  conEquipo('MI08', 10, 'Bajo placa', 'bajo_estufa', 'Bajo de estufa', 'Estufa de empotrar y dos puertas', { ancho: 800, enMeson: { ficha: 'gas_60', recorte: null }, zonas: [zona(puertas(2))] }),
  bajo('MI09', 11, 'Canecas', 'canecas', 'Bajo de canecas', 'Extraíble para la basura', { ancho: 450, zonas: [zona(extraible('canecas'))] }),
  bajo('MI10', 11, 'Botellero', 'botellero', 'Botellero', 'Extraíble angosto para botellas', { ancho: 200, zonas: [zona(extraible('botellero'))] }),
  bajo('MI11', 12, 'Bandejero', 'bandejero', 'Bandejero', 'Extraíble para bandejas y tablas', { ancho: 200, zonas: [zona(extraible('bandejero'))] }),
  bajo('MI12', 12, 'Bajo abierto', 'bajo_abierto', 'Bajo abierto', 'Sin puertas, con dos entrepaños', { ancho: 600, zonas: [zona(abierto(2))] }),
  bajo('MI17', 13, 'Bajo de servicio', 'servicio', 'Bajo de servicio', 'Vacío, para llaves, gas o tubería', { ancho: 600, zonas: [zona(puertas(2))] }),
  esquina('E03', 15, 'Esquina ciega', 'esquina_ciega', 'Esquina ciega', 'Puerta de 45 a un lado; el otro lado lo tapa el mueble de la otra pared', { ancho: 1050, rango: { ...inf, ancho: [800, 1100] }, zonas: [zona(puertas(1, 1, { ...der, ciego: { lado: 'izq', ancho: 596, puerta: 446 } }))] }),
  remate(LINEAS.bajo, 'Esquinas')('E02', 14, 'Esquina cerrada (tapón)', 'esquina_tapon', 'Esquina cerrada', 'Cierra el rincón cuando no se va a usar', { ancho: 580, remate: 'tapon', rango: { ...inf, ancho: [300, 800] } }),
  finDeLinea('TR150', 15, 'Terminal 150', 'terminal', 'Terminal de 15', 'Angosto, con una puerta', { ancho: 150, rango: { ...inf, ancho: [150, 150] }, zonas: [zona(puertas(1, 1))] }),
  finDeLinea('TR01', 16, 'Terminal abierto', 'terminal_abierto', 'Terminal abierto', 'Repisas al final de la línea', { ancho: 200, zonas: [zona(abierto(2))] }),
  remate(LINEAS.bajo)('TR14', 16, 'Barra desayunador', 'barra', 'Barra desayunador', 'Mesón para sentarse, contra el muro y con ménsulas', { ancho: 900, fondo: 450, remate: 'barra', rango: { ...inf, ancho: [400, 2400] } }),
  remate(LINEAS.bajo)('TR12', 16, 'Panel de listones', 'listones', 'Panel de listones', 'Tapa un muro, una columna o la espalda de una isla', { ancho: 600, alto: 880, fondo: 36, zocalo: 0, cubierta: 'ninguna', remate: 'listones', rango: rango([100, 2400], [700, 1000], [36, 36]) }),
  remate(LINEAS.bajo)('TR13', 17, 'Cabecera de repisas curvas', 'cabecera', 'Cabecera de repisas curvas', 'Repisas abiertas en una punta de la isla', { ancho: 318, remate: 'cabecera', rango: { ...inf, ancho: [200, 450] } }),
  remate(LINEAS.bajo)('TR05', 17, 'Panel lateral bajo', 'panel_bajo', 'Panel lateral', 'Costado visto al final de los bajos', { ancho: 18, remate: 'panel', rango: { ...inf, ancho: [18, 18] } }),
  remate(LINEAS.bajo)('TR07', 17, 'Relleno contra pared', 'relleno', 'Relleno contra pared', 'Ajusta la línea contra el muro', { ancho: 50, remate: 'relleno', rango: { ...inf, ancho: [30, 100] } }),

  // ---------- cocina: altos ----------
  alto('MS01', 18, 'Alto 1 puerta', 'alto_1p', 'Alto de una puerta', 'Con un entrepaño', { ancho: 400, zonas: [zona(puertas(1, 1))] }),
  alto('MS02', 18, 'Alto 2 puertas', 'aereo', 'Módulo aéreo', 'Va colgado encima del mesón', { ancho: 800, zonas: [zona(puertas(2, 1))] }),
  alto('MS03', 19, 'Alto 3 puertas', 'alto_3p', 'Alto de tres puertas', 'Dos espacios: dos puertas y una', { ancho: 900, zonas: [zona(puertas(2, 1)), zona(puertas(1, 1, der))] }),
  alto('MS05', 19, 'Alto con entrepaños', 'alto_entrepanos', 'Alto con dos entrepaños', 'Para vajilla y mercado', { ancho: 600, zonas: [zona(puertas(2, 2))] }),
  alto('MS04', 20, 'Alto abierto', 'alto_abierto', 'Alto abierto', 'Repisas a la vista', { ancho: 600, zonas: [zona(abierto(1))] }),
  alto('MS12', 20, 'Escurridor abierto', 'escurridor', 'Escurridor abierto', 'Platero a la vista, sobre el lavaplatos', { ancho: 600, zonas: [zona(abierto(0, null, { platero: true }))] }),
  alto('MS06', 21, 'Elevable de una pieza', 'elevable', 'Puerta que sube', 'Una sola puerta que abre hacia arriba', { ancho: 600, alto: 720, y: 1480, zonas: [zona(puertas(1, 1, { sube: 'una' }))] }),
  alto('MS07', 21, 'Elevable plegable', 'elevable_plegable', 'Puerta plegable que sube', 'Dos hojas que se doblan al subir', { ancho: 700, alto: 720, y: 1480, zonas: [zona(puertas(1, 1, { sube: 'plegable' }))] }),
  alto('MS08', 22, 'Elevable paralelo', 'elevable_paralelo', 'Puerta que sube derecha', 'Sube paralela al mueble; para altos bajitos', { ancho: 600, alto: 450, y: 1750, zonas: [zona(puertas(1, 0, { sube: 'paralelo' }))] }),
  alto('ME01', 22, 'Estación pequeños equipos', 'pequenos_equipos', 'Alto para cafetera', 'Una puerta que sube con pistón; pida una toma eléctrica adentro', { ancho: 600, alto: 720, y: 1480, fondo: 350, zonas: [zona(puertas(1, 0, { sube: 'piston' }))] }),
  alto('MS10', 23, 'Alto para campana', 'alto_campana', 'Alto sobre campana', 'Abierto y más bajito, para dejar el sitio de la campana', { ancho: 600, alto: 500, y: 1700, zonas: [zona(abierto())] }),
  alto('MS13', 23, 'Alto sobre nevera', 'alto_nevera', 'Alto sobre nevera', 'Hondo, para llegar al frente de la nevera', { ancho: 800, alto: 400, y: 1800, fondo: 600, zonas: [zona(puertas(2))] }),
  alto('MS11', 24, 'Alto platero', 'platero', 'Alto platero', 'Con platero detrás de las puertas', { ancho: 700, zonas: [zona(puertas(2, 0, { platero: true }))] }),
  fila('Cocina', 'Remates', 'aereo', LINEAS.alto)('TR08', 24, 'Terminal superior 150', 'terminal_alto', 'Terminal alto de 15', 'Angosto, con una puerta', { ancho: 150, rango: { ...sup, ancho: [150, 150] }, zonas: [zona(puertas(1, 1))] }),
  remate(LINEAS.alto)('TR05', 25, 'Panel lateral alto', 'panel_alto', 'Panel lateral alto', 'Costado visto al final de los altos', { ancho: 18, remate: 'panel', rango: { ...sup, ancho: [18, 18] } }),
  remate(LINEAS.alto)('TR07', 25, 'Relleno alto', 'relleno_alto', 'Relleno alto', 'El mismo ajuste, en los altos', { ancho: 50, remate: 'relleno', rango: { ...sup, ancho: [30, 100] } }),
  remate(LINEAS.alto, 'Esquinas')('E02', 25, 'Esquina alta cerrada', 'esquina_tapon_alta', 'Esquina alta cerrada', 'Cierra el rincón de los altos', { ancho: 320, remate: 'tapon', rango: { ...sup, ancho: [200, 500] } }),
  fila('Cocina', 'Esquinas', 'aereo', LINEAS.alto)('E03', 26, 'Esquina alta ciega', 'esquina_ciega_alta', 'Esquina ciega alta', 'La misma esquina, en los muebles de arriba', { ancho: 800, rango: { ...sup, ancho: [600, 1000] }, zonas: [zona(puertas(1, 1, { ...der, ciego: { lado: 'izq', ancho: 396, puerta: 396 } }))] }),

  // ---------- cocina: torres ----------
  torre('TL01', 26, 'Torre despensa', 'torre', 'Torre', 'Despensa o mueble alto', { ancho: 600, zonas: [zona(puertas(2, 3, { alto: 1330 }), puertas(2, 1))] }),
  torre('TL06', 27, 'Torre de limpieza', 'torre_limpieza', 'Torre de limpieza', 'Alta por dentro, para escobas y aspiradora', { ancho: 500, apertura: 'push', zonas: [zona(puertas(1, 2, { posiciones: [1500, 1780] }))] }),
  torre('TL02', 28, 'Torre horno', 'torre_horno', 'Torre de horno', 'Dos cajones, horno y puertas arriba', { ancho: 600, zonas: [zona(cajones(2, 400), equipo('horno_electrico', 620), puertas(2, 1))] }),
  torre('TL03', 29, 'Torre horno + microondas', 'torre_horno_micro', 'Torre de horno y microondas', 'Cajones, horno, microondas y puerta', { ancho: 600, zonas: [zona(cajones(2, 550), equipo('horno_electrico', 620), equipo('microondas', 420), puertas(1))] }),
  torre('TL05', 30, 'Nevera + almacenamiento', 'torre_nevera', 'Torre de nevera con alacena', 'Hueco para la nevera y puerta que sube arriba. Pida la ventilación en la ficha de la nevera', { ancho: 900, fondo: 600, zonas: [zona(abierto(0, 1646), puertas(1, 0, { sube: 'piston' }))] }),
  torre('TL08', 31, 'Torre pequeños equipos', 'torre_equipos', 'Torre de pequeños equipos', 'Cajones, nicho para cafetera y puertas', { ancho: 600, zonas: [zona(cajones(2, 700), abierto(0, 450), puertas(2, 1))] }),
  remate(LINEAS.torre)('TR06', 31, 'Panel lateral piso a techo', 'panel_torre', 'Panel de piso a techo', 'Cierra una torre o la nevera', { ancho: 18, alto: 2100, remate: 'panel', rango: { ...tor, ancho: [18, 18] } }),
  remate(LINEAS.torre)('TR07', 32, 'Relleno de torre', 'relleno_torre', 'Relleno de torre', 'El mismo ajuste, a todo el alto', { ancho: 50, alto: 2100, remate: 'relleno', rango: { ...tor, ancho: [30, 100] } }),

  // ---------- clósets ----------
  closet('CL01', 33, 'Colgador largo', 'colgador_largo', 'Colgador largo', 'Vestidos y abrigos', { ancho: 800, zonas: [zona(puertas(2, 0, tubo))] }),
  closet('CL02', 33, 'Doble colgador', 'colgador_doble', 'Doble colgador', 'Camisas arriba y pantalones abajo', { ancho: 800, zonas: [zona(puertas(2, 0, { ...tubo, tubos: 2 }))] }),
  closet('CL03', 34, 'Colgador + entrepaños abajo', 'colgador_entrepanos', 'Colgador y entrepaños abajo', 'Chaquetas arriba, cajas abajo', { ancho: 800, zonas: [zona(puertas(2, 2, { ...tubo, posiciones: [300, 620] }))] }),
  closet('CL05', 34, 'Colgador + zapatera', 'colgador_zapatera', 'Colgador y zapatera', 'Repisa de zapatos abajo', { ancho: 800, zonas: [zona(tras(abierto(0, 250)), puertas(2, 0, tubo))] }),
  closet('CL07', 35, 'Zapatera + gavetas + colgador', 'zapatera_cajones', 'Zapatera, cajones y colgador', 'Todo detrás de las puertas', { ancho: 800, zonas: [zona(tras(abierto(0, 250)), tras(cajones(2, 400)), puertas(2, 1, { ...tubo, posiciones: [250] }))] }),
  closet('CL04', 36, 'Colgador + gavetas', 'colgador_cajones', 'Colgador y cajones adentro', 'Los cajones quedan detrás de las puertas', { ancho: 800, zonas: [zona(tras(cajones(3, 600)), puertas(2, 0, tubo))] }),
  closet('CL10', 37, 'Gavetas + entrepaños', 'cajones_entrepanos', 'Cajones y entrepaños', 'Cuatro cajones adentro y ropa doblada', { ancho: 800, zonas: [zona(tras(cajones(4, 800)), puertas(2, 3))] }),
  closet('CL06', 38, 'Gavetas por fuera + colgador', 'cajones_afuera', 'Cajones por fuera y colgador', 'Los frentes de cajón quedan a la vista', { ancho: 800, zonas: [zona(cajones(3, 540), puertas(2, 0, tubo))] }),
  closet('CL10', 38, 'Gavetas + entrepaños — Banco de gavetas abierto (vestidor)', 'vestidor_cajones', 'Vestidor abierto', 'Cajones abajo, repisas a la vista y maletero', { ancho: 800, zonas: [zona(cajones(3, 600), abierto(4))] }),
  closet('CL09', 39, 'Entrepaños', 'closet_entrepanos', 'Clóset de entrepaños', 'Ropa doblada y cajas', { ancho: 800, zonas: [zona(puertas(2, 5))] }),
  closet('CL15', 39, 'Zapatero', 'zapatero', 'Zapatero', 'Entrepaños cada 22 cm', { ancho: 800, zonas: [zona(puertas(2, 8))] }),
  closet('CL08', 40, 'Colgador | entrepaños', 'dividido_entrepanos', 'Colgador y entrepaños', 'Dos espacios, lado a lado', { ancho: 800, rango: { ...CLOSET.rango, ancho: [800, 1500] }, zonas: [zona(puertas(1, 0, tubo)), zona(puertas(1, 5, der))] }),
  closet('CL08', 40, 'Gavetas | colgador', 'dividido_cajones', 'Cajones y colgador', 'Dos espacios, lado a lado', { ancho: 800, rango: { ...CLOSET.rango, ancho: [800, 1500] }, zonas: [zona(tras(cajones(4, 800)), puertas(1, 3)), zona(puertas(1, 0, { ...tubo, ...der }))] }),
  closet('CL08', 41, 'Doble colgador | largo', 'dividido_doble', 'Doble colgador y largo', 'Dos espacios, lado a lado', { ancho: 800, rango: { ...CLOSET.rango, ancho: [800, 1500] }, zonas: [zona(puertas(1, 0, { ...tubo, tubos: 2 })), zona(puertas(1, 0, { ...tubo, ...der }))] }),

  // ---------- alcoba ----------
  mesa('HB03', 42, '3 gavetas', 'noche_3', 'Mesa de noche de 3 cajones', 'Cajones a todo el alto', { zonas: [zona(cajones(3))] }),
  mesa('HB02', 42, '2 gavetas', 'noche_2', 'Mesa de noche de 2 cajones', 'Cajones a todo el alto', { zonas: [zona(cajones(2))] }),
  comoda('HB06', 43, '6 gavetas en 2 columnas', 'comoda_6', 'Cómoda de 6 cajones', 'Dos columnas de tres', { zonas: [zona(cajones(3)), zona(cajones(3))] }),
  comoda('HB07', 43, '3 gavetas en columna', 'comoda_3', 'Cómoda de 3 cajones', 'Una columna', { rango: { ...COMODA.rango, ancho: [300, 1800] }, zonas: [zona(cajones(3))] }),
  mesa('HB04', 44, 'Gaveta + nicho abierto', 'noche_nicho', 'Mesa de noche con nicho', 'Un cajón arriba y espacio abierto abajo', { zonas: [zona(abierto(), cajones(1, 150))] }),
  mesa('HB01', 44, 'Gaveta + puerta', 'noche_puerta', 'Mesa de noche con puerta', 'Un cajón arriba y puerta abajo', { zonas: [zona(puertas(1, 1), cajones(1, 180))] }),
  comoda('HB08', 45, 'Gavetas | puerta', 'comoda_puerta', 'Cómoda con cajones y puerta', 'Cajones a un lado, puerta al otro', { zonas: [zona(cajones(3)), zona(puertas(1, 1, der))] }),
  mesa('HB05', 45, 'Abierta con entrepaño', 'noche_abierta', 'Mesa de noche abierta', 'Con un entrepaño', { zonas: [zona(abierto(1))] }),
  cama('HB09', 46, 'Cama con gaveta por cada lado', 'cama_cajon', 'Cama con cajón', 'La biblioteca despieza un solo cajón; el del otro lado está pendiente', { ancho: 970, rango: rango([300, 2100], [200, 2500], [300, 2100]), zonas: [zona(cajones(1))] }),
  cama('HB10', 46, 'Cama baúl', 'cama_baul', 'Cama baúl', 'Caja abierta al frente; la tapa que abre no está en la biblioteca', { ancho: 1500, rango: rango([1500, 2100], [200, 2500], [300, 2100]), zonas: [zona(abierto())] }),

  // ---------- sala ----------
  tv('TV01', 47, 'Puertas', 'tv_puertas', 'Mueble de TV con puertas', 'Con entrepaño por dentro', { zonas: [zona(puertas(2, 1))] }),
  tv('TV08', 47, 'Nicho abierto', 'tv_abierto', 'Mueble de TV abierto', 'Para decodificador y consola', { zonas: [zona(abierto(1))] }),
  tv('TV02', 48, '2 gavetas', 'tv_cajones', 'Mueble de TV con 2 cajones', 'Cajones a todo el ancho', { zonas: [zona(cajones(2))] }),
  tv('TV03', 48, 'Gaveta + nicho', 'tv_cajon_nicho', 'Mueble de TV con cajón y nicho', 'Espacio abierto para equipos y cajón', { zonas: [zona(cajones(1, 150), abierto())] }),
  tv('TV04', 49, 'Puerta | nicho | puerta', 'tv_puerta_nicho', 'Puerta, nicho y puerta', 'Tres espacios iguales', { ancho: 1200, rango: { ...TV.rango, ancho: [1200, 2400] }, zonas: [zona(puertas(1, 1)), zona(abierto(1)), zona(puertas(1, 1, der))] }),
  tv('TV06', 49, 'Gavetas | nicho', 'tv_cajones_nicho', 'Cajones y nicho', 'Dos espacios, lado a lado', { ancho: 900, rango: { ...TV.rango, ancho: [900, 2400] }, zonas: [zona(cajones(2)), zona(abierto(1))] }),

  // ---------- baño ----------
  bano('BA01', 50, 'Lavamanos con puertas', 'bano', 'Mueble de baño', 'Colgado con cola de pato; sin entrepaño, para el sifón', { zonas: [zona(puertas(2))] }),
  bano('BA02', 50, 'Lavamanos con 2 gavetas', 'bano_cajones', 'Lavamanos con 2 cajones', 'El de arriba lleva corte para el sifón', { zonas: [zona(cajones(2))] }),
  bano('BA03', 51, 'Gaveta + puertas', 'bano_falso', 'Lavamanos con cajón y puertas', 'Cajón arriba, con corte para el sifón, y puertas abajo', { zonas: [zona(puertas(2), cajones(1, 180))] }),
  bano('BA04', 51, 'Doble lavamanos', 'bano_doble', 'Doble lavamanos', 'Dos espacios, cada uno con su sifón', { ancho: 1000, rango: { ...LINEAS.bano.rango, ancho: [1000, 1800] }, zonas: [zona(puertas(1)), zona(puertas(1, 0, der))] }),
  banoSeco('BA06', 52, 'Gavetero', 'bano_cajonero', 'Cajonero de baño', 'Tres cajones, sin poceta', { zonas: [zona(cajones(3))] }),
  banoSeco('BA07', 52, 'Abierto para toallas', 'bano_abierto', 'Abierto para toallas', 'Repisas a la vista', { zonas: [zona(abierto(1))] }),
  bano('BA08', 53, 'Puertas | gavetas', 'bano_puertas_cajones', 'Lavamanos con puerta y cajones', 'Puerta donde va el sifón, cajones al lado', { ancho: 800, rango: { ...LINEAS.bano.rango, ancho: [800, 1800] }, zonas: [zona(puertas(1)), zona(cajones(3))] }),

  // ---------- bibliotecas ----------
  libro('BI01', 54, 'Biblioteca abierta', 'librero', 'Librero', 'Estantería abierta para libros', { zonas: [zona(abierto(5))] }),
  libro('BI02', 54, 'Biblioteca + puertas abajo', 'libro_puertas', 'Biblioteca con puertas abajo', 'Repisas arriba, puertas abajo', { rango: { ...LIBRO.rango, alto: [1200, 2600] }, zonas: [zona(puertas(2, 0, { alto: 800 }), abierto(3))] }),
  libro('BI07', 55, 'Despensa / alacena', 'alacena', 'Despensa o alacena', 'Con puertas y entrepaños', { zonas: [zona(puertas(2, 5))] }),
  libro('BI08', 55, 'Zapatero con puertas', 'zapatero_puertas', 'Zapatero con puertas', 'Entrepaños cada 20 cm', { zonas: [zona(puertas(2, 9))] }),
  libro('BI06', 56, 'Escobero / aseo', 'escobero', 'Escobero', 'Alto por dentro, con un entrepaño arriba', { zonas: [zona(puertas(1, 1, { posiciones: [1600] }))] }),
  libro('BI05', 56, 'Gavetas abajo + abierto', 'libro_cajones', 'Biblioteca con cajones abajo', 'Tres cajones y repisas', { rango: { ...LIBRO.rango, alto: [1000, 2600] }, zonas: [zona(cajones(3, 600), abierto(3))] }),
  libro('BI09', 57, 'Gavetero', 'cajonero', 'Cajonero', 'Dos cajones abajo y espacio abierto', { zonas: [zona(cajones(2, 400), abierto())] }),
  libro('BI04', 57, 'Abierto | puertas', 'libro_dividida', 'Abierta y con puerta', 'Dos espacios, lado a lado', { rango: { ...LIBRO.rango, ancho: [800, 2400] }, zonas: [zona(abierto(5)), zona(puertas(1, 5, der))] }),
];

/** Los que son sitio para un aparato: no llevan piezas y siguen como estaban. */
export const RESERVAS: { ref: string; pagina: number; nombre: string; clave: string }[] = [
  { ref: 'MI06', pagina: 8, nombre: 'Lavavajillas', clave: 'lavavajillas' },
  { ref: 'EL06', pagina: 10, nombre: 'Estufa de piso', clave: 'estufa_piso' },
  { ref: 'TL04', pagina: 29, nombre: 'Torre nevera', clave: 'nevera' },
];
/** La propia biblioteca deja su despiece sin terminar: no se ofrecen. */
export const PENDIENTES: { ref: string; pagina: number; nombre: string; falta: string }[] = [
  { ref: 'E01', pagina: 13, nombre: 'Esquina en L', falta: 'La biblioteca dice «puerta plegable pendiente» y no da medidas de los dos brazos.' },
  { ref: 'E04', pagina: 14, nombre: 'Esquina diagonal 45°', falta: 'La lista de piezas no trae la puerta a 45° ni las medidas de los dos brazos.' },
  { ref: 'CL23', pagina: 41, nombre: 'Esquina en L', falta: 'La biblioteca da una sola medida (100 × 100 × 240, con un módulo de 60 a cada lado), sin fórmulas, y dice «pendiente: barra en L y entrepaño en L».' },
];
