// La biblioteca del taller, con los códigos de la aplicación anterior
// (js/05-cocina-biblioteca.js y js/16-biblioteca-muebles.js). Los nueve muebles
// de plantillas.ts completan el catálogo. Medidas en milímetros.
import { CAMPANA, FICHAS } from './equipos';
import { nivelNuevo, plantilla, type Plantilla } from './plantillas';
import type { AmbienteFamilia, Modulo, Nivel, Zona } from './tipos';

export interface EnCatalogo { p: Plantilla; ambiente: AmbienteFamilia; categoria: string; ref: string }
type Datos = Partial<Modulo> & { ancho: number };

// ---------- lo que va por dentro (de abajo hacia arriba) ----------
export const zona = (...niveles: Nivel[]): Zona => ({ ancho: null, hueco: false, niveles });
export const zonaDe = (ancho: number, ...niveles: Nivel[]): Zona => ({ ancho, hueco: false, niveles });
export const puertas = (puertas_: 1 | 2, entrepanos = 0, q: Partial<Nivel> = {}) => nivelNuevo({ contenido: 'puertas', puertas: puertas_, entrepanos, ...q });
export const cajones = (n: number, alto: number | null = null, q: Partial<Nivel> = {}) => nivelNuevo({ contenido: 'cajones', cajones: n, alto, ...q });
export const abierto = (entrepanos = 0, alto: number | null = null, q: Partial<Nivel> = {}) => nivelNuevo({ entrepanos, alto, ...q });
export const equipo = (ficha: string, alto: number | null, q: Partial<Nivel> = {}) => nivelNuevo({ contenido: 'equipo', equipo: ficha, alto, ...q });
export const extraible = (cual: NonNullable<Nivel['extraible']>) => nivelNuevo({ contenido: 'extraible', extraible: cual });
const maletero = () => puertas(2, 0, { alto: 400 });

// ---------- las cajas de cada línea ----------
const BAJO = { alto: 900, fondo: 560, techo: 'amarres', cubierta: 'piedra' } as const;
const ALTO = { alto: 700, fondo: 320, y: 1500, apoyo: 'colgado', zocalo: 0, caja: 'tapas' } as const;
const TORRE = { alto: 2200, fondo: 580, apoyo: 'costados' } as const;
const CLOSET = { alto: 2400, fondo: 600, apoyo: 'costados', zocalo: 80 } as const;
const MUEBLE = { apoyo: 'costados', zocalo: 60, caja: 'tapas' } as const;
const BANO = { alto: 550, fondo: 460, y: 350, apoyo: 'colgado', zocalo: 0, techo: 'amarres', cubierta: 'piedra', trasero: 'ninguno', sifon: true } as const;
const LIBRERO = { alto: 2000, fondo: 300, apoyo: 'costados', zocalo: 80 } as const;
const SIN_TRASERO = { trasero: 'ninguno' } as const;

const de = (ambiente: AmbienteFamilia, categoria: string, tipo: Modulo['tipo'], comun: Partial<Modulo>) =>
  (ref: string, clave: string, nombre: string, para: string, datos: Datos): EnCatalogo =>
    ({ ref, ambiente, categoria, p: plantilla(clave, tipo, nombre, para, { alto: 900, fondo: 560, zonas: [zona(nivelNuevo())], ...comun, ...datos }) });

const bajo = de('Cocina', 'Bajos', 'base', BAJO);
const bajoEquipo = de('Cocina', 'Estufa, horno y lavaplatos', 'base', BAJO);
const esquina = de('Cocina', 'Esquinas', 'base', BAJO);
const alto = de('Cocina', 'Altos', 'aereo', ALTO);
const torre = de('Cocina', 'Torres', 'torre', TORRE);
const remate = de('Cocina', 'Remates', 'remate', {});
const suelto = (ref: string, clave: string, ficha: string, nombre: string, para: string, datos: Partial<Modulo> = {}): EnCatalogo => {
  const f = FICHAS[ficha];
  return de('Cocina', 'Electrodomésticos', 'equipo', { equipo: ficha, apoyo: 'costados', zocalo: 0, alto: f.alto, fondo: f.fondo })(ref, clave, nombre, para, { ancho: f.ancho, ...datos });
};
const closet = de('Alcoba', 'Clósets', 'closet', CLOSET);
const mesa = de('Alcoba', 'Mesas de noche', 'librero', { ...MUEBLE, alto: 550, fondo: 400 });
const comoda = de('Alcoba', 'Cómodas', 'librero', { ...MUEBLE, alto: 850, fondo: 450 });
const tv = de('Sala', 'Muebles de TV', 'tv', { alto: 500, fondo: 400, zocalo: 60, caja: 'tapas' });
const bano = de('Baño', 'Lavamanos', 'bano', BANO);
const banoAlmacen = de('Baño', 'Almacenamiento', 'bano', {});
const libro = de('Estudio', 'Bibliotecas', 'librero', LIBRERO);

const campana = (ficha: string) => ({ y: BAJO.alto + CAMPANA.desde, apoyo: 'colgado' as const, ancho: FICHAS[ficha].ancho });

export const CATALOGO: EnCatalogo[] = [
  // ---------- cocina: electrodomésticos ----------
  suelto('TL04', 'nevera', 'nevera', 'Nevera', 'Reserva el sitio de la nevera, con su medida'),
  suelto('TL04', 'nevecon', 'nevecon', 'Nevecón', 'Reserva el sitio de un nevecón de dos puertas'),
  suelto('EL06', 'estufa_piso', 'estufa_piso', 'Estufa de piso', 'Estufa con horno que va directo al piso'),
  suelto('MI06', 'lavavajillas', 'lavavajillas', 'Lavavajillas', 'Va suelto debajo del mesón', { alto: 900, fondo: 560, cubierta: 'piedra' }),
  suelto('', 'campana', 'campana_60', 'Campana de 60', 'De pared con chimenea, a 65 cm del mesón', campana('campana_60')),
  suelto('', 'campana_90', 'campana_90', 'Campana de 90', 'De pared con chimenea, a 65 cm del mesón', campana('campana_90')),
  suelto('', 'campana_slim', 'campana_slim_60', 'Campana bajo alacena', 'Delgada, debajo del alto sobre campana', campana('campana_slim_60')),

  // ---------- cocina: bajos con equipo ----------
  bajoEquipo('MI05', 'fregadero', 'Bajo de lavaplatos', 'Con lavaplatos, sin trasero ni entrepaños para la tubería', { ancho: 800, ...SIN_TRASERO, enMeson: { ficha: 'submontar_64', recorte: null }, zonas: [zona(puertas(2))] }),
  bajoEquipo('MI08', 'bajo_estufa', 'Bajo de estufa', 'Estufa de empotrar y dos puertas', { ancho: 800, enMeson: { ficha: 'gas_60', recorte: null }, zonas: [zona(puertas(2, 1))] }),
  bajoEquipo('MI08', 'bajo_estufa_cajones', 'Bajo de estufa con cajones', 'Estufa de empotrar y dos cajones para ollas', { ancho: 800, enMeson: { ficha: 'gas_60', recorte: null }, zonas: [zona(cajones(2))] }),
  bajoEquipo('MI07', 'horno_bajo', 'Horno debajo de la estufa', 'Horno de empotrar con la estufa encima', { ancho: 600, ...SIN_TRASERO, enMeson: { ficha: 'gas_60', recorte: null }, zonas: [zona(equipo('horno_electrico', null))] }),
  bajoEquipo('MI14', 'horno_puerta', 'Horno y puerta', 'Horno con panel, estufa encima y una puerta al lado', { ancho: 1050, ...SIN_TRASERO, enMeson: { ficha: 'gas_60', recorte: null }, zonas: [zonaDe(320, puertas(1, 1)), zona(equipo('horno_electrico', null))] }),

  // ---------- cocina: bajos ----------
  bajo('MI01', 'bajo_1p', 'Bajo de una puerta', 'Con un entrepaño', { ancho: 450, zonas: [zona(puertas(1, 1))] }),
  bajo('MI04', 'cajon_puertas', 'Cajón arriba y puertas', 'Un cajón para cubiertos y puertas abajo', { ancho: 600, zonas: [zona(puertas(2, 1), cajones(1, 150))] }),
  bajo('MI15', 'cajones_hondos', 'Cajones hondos', 'Dos cajones grandes', { ancho: 600, zonas: [zona(cajones(2))] }),
  bajo('MI16', 'cacerolero', 'Cacerolero', 'Ancho, para ollas y sartenes', { ancho: 800, zonas: [zona(cajones(3, null, { reparto: 'primeroBajo' }))] }),
  bajo('ME07', 'cajones_internos', 'Cajones detrás de la puerta', 'Por fuera una puerta, por dentro cajones', { ancho: 600, zonas: [zona(cajones(3, 500, { tras: true }), puertas(1))] }),
  bajo('MI09', 'canecas', 'Bajo de canecas', 'Extraíble para la basura', { ancho: 450, zonas: [zona(extraible('canecas'))] }),
  bajo('MI10', 'botellero', 'Botellero', 'Extraíble angosto para botellas', { ancho: 200, zonas: [zona(extraible('botellero'))] }),
  bajo('CF01', 'condimentero', 'Condimentero', 'Extraíble angosto, al lado de la estufa', { ancho: 200, zonas: [zona(extraible('condimentero'))] }),
  bajo('MI11', 'bandejero', 'Bandejero', 'Extraíble para bandejas y tablas', { ancho: 200, zonas: [zona(extraible('bandejero'))] }),
  bajo('MI12', 'bajo_abierto', 'Bajo abierto', 'Sin puertas, con un entrepaño', { ancho: 600, zonas: [zona(abierto(1))] }),
  bajo('MI17', 'servicio', 'Bajo de servicio', 'Sin trasero, para llaves, gas o tubería', { ancho: 600, ...SIN_TRASERO, zonas: [zona(puertas(2))] }),

  // ---------- cocina: esquinas ----------
  esquina('E03', 'esquina_ciega', 'Esquina ciega', 'Puerta a un lado; el otro lado lo tapa el mueble de la otra pared', { ancho: 1050, zonas: [zona(puertas(1, 0, { ciego: { lado: 'izq', ancho: 600 } }))] }),
  de('Cocina', 'Esquinas', 'remate', { ...BAJO, remate: 'tapon' })('E02', 'esquina_tapon', 'Esquina cerrada', 'Cierra el rincón cuando no se va a usar', { ancho: 600 }),
  de('Cocina', 'Esquinas', 'aereo', ALTO)('E03', 'esquina_ciega_alta', 'Esquina ciega alta', 'La misma esquina, en los muebles de arriba', { ancho: 800, zonas: [zona(puertas(1, 1, { ciego: { lado: 'izq', ancho: 380 } }))] }),

  // ---------- cocina: altos ----------
  alto('MS01', 'alto_1p', 'Alto de una puerta', 'Con un entrepaño', { ancho: 400, zonas: [zona(puertas(1, 1))] }),
  alto('MS03', 'alto_3p', 'Alto de tres puertas', 'Dos espacios: dos puertas y una', { ancho: 1200, zonas: [zona(puertas(2, 1)), zonaDe(382, puertas(1, 1))] }),
  alto('MS05', 'alto_entrepanos', 'Alto con dos entrepaños', 'Para vajilla y mercado', { ancho: 600, zonas: [zona(puertas(2, 2))] }),
  alto('MS05', 'alto_vidrio', 'Alto con puertas de vidrio', 'Vidrio con marco, para lo que se luce', { ancho: 800, zonas: [zona(puertas(2, 1, { vidrio: true }))] }),
  alto('MS04', 'alto_abierto', 'Alto abierto', 'Repisas a la vista', { ancho: 600, zonas: [zona(abierto(1))] }),
  alto('MS11', 'platero', 'Alto platero', 'Con platero detrás de las puertas', { ancho: 700, zonas: [zona(puertas(2, 0, { platero: true }))] }),
  alto('MS12', 'escurridor', 'Escurridor abierto', 'Platero a la vista, sobre el lavaplatos', { ancho: 600, zonas: [zona(abierto(0, null, { platero: true }))] }),
  alto('MS06', 'elevable', 'Puerta que sube', 'Una sola puerta que abre hacia arriba', { ancho: 600, zonas: [zona(puertas(1, 1, { sube: 'una' }))] }),
  alto('MS07', 'elevable_plegable', 'Puerta plegable que sube', 'Dos hojas que se doblan al subir', { ancho: 700, zonas: [zona(puertas(1, 1, { sube: 'plegable' }))] }),
  alto('MS08', 'elevable_paralelo', 'Puerta que sube derecha', 'Sube paralela al mueble; para altos bajitos', { ancho: 600, alto: 450, y: 1750, zonas: [zona(puertas(1, 0, { sube: 'paralelo' }))] }),
  alto('MS10', 'alto_campana', 'Alto sobre campana', 'Más bajito, para dejar el sitio de la campana', { ancho: 600, alto: 450, y: 1750, zonas: [zona(puertas(2))] }),
  alto('MS13', 'alto_nevera', 'Alto sobre nevera', 'Hondo, para llegar al frente de la nevera', { ancho: 800, alto: 350, fondo: 600, y: 1850, zonas: [zona(puertas(2))] }),
  alto('ME01', 'pequenos_equipos', 'Alto para cafetera', 'Nicho abierto abajo y puertas arriba', { ancho: 600, fondo: 350, zonas: [zona(abierto(0, 380), puertas(2))] }),

  // ---------- cocina: torres ----------
  torre('TL02', 'torre_horno', 'Torre de horno', 'Dos cajones, horno y puertas arriba', { ancho: 600, zonas: [zona(cajones(2, 450), equipo('horno_electrico', 600), puertas(2, 1))] }),
  torre('TL03', 'torre_horno_micro', 'Torre de horno y microondas', 'Cajones, horno, microondas y puertas', { ancho: 600, zonas: [zona(cajones(2, 450), equipo('horno_electrico', 600), equipo('microondas', 395), puertas(2, 1))] }),
  torre('TL08', 'torre_equipos', 'Torre de pequeños equipos', 'Cajones, nicho para cafetera y puertas', { ancho: 600, zonas: [zona(cajones(3, 700), abierto(0, 450), puertas(2, 1))] }),
  torre('TL06', 'torre_limpieza', 'Torre de limpieza', 'Alta por dentro, para escobas y aspiradora', { ancho: 500, zonas: [zona(abierto(0, 1500, { tras: true }), puertas(1))] }),

  // ---------- cocina: remates ----------
  remate('TR05', 'panel_bajo', 'Panel lateral', 'Costado visto al final de los bajos', { ...BAJO, ancho: 18, remate: 'panel' }),
  de('Cocina', 'Remates', 'remate', ALTO)('TR05', 'panel_alto', 'Panel lateral alto', 'Costado visto al final de los altos', { ancho: 18, remate: 'panel' }),
  remate('TR06', 'panel_torre', 'Panel de piso a techo', 'Cierra una torre o la nevera', { ...TORRE, ancho: 18, remate: 'panel' }),
  remate('TR07', 'relleno', 'Relleno contra pared', 'Ajusta la línea contra el muro', { ...BAJO, ancho: 50, remate: 'relleno' }),
  de('Cocina', 'Remates', 'remate', ALTO)('TR07', 'relleno_alto', 'Relleno alto', 'El mismo ajuste, en los altos', { ancho: 50, remate: 'relleno' }),
  remate('TR07', 'relleno_torre', 'Relleno de torre', 'El mismo ajuste, a todo el alto', { ...TORRE, ancho: 50, remate: 'relleno' }),
  de('Cocina', 'Remates', 'base', BAJO)('TR150', 'terminal', 'Terminal de 15', 'Angosto, con una puerta', { ancho: 150, zonas: [zona(puertas(1, 1))] }),
  de('Cocina', 'Remates', 'base', BAJO)('TR01', 'terminal_abierto', 'Terminal abierto', 'Repisas al final de la línea', { ancho: 200, zonas: [zona(abierto(2))] }),
  de('Cocina', 'Remates', 'aereo', ALTO)('TR08', 'terminal_alto', 'Terminal alto de 15', 'Angosto, con una puerta', { ancho: 150, zonas: [zona(puertas(1, 1))] }),

  // ---------- clósets ----------
  closet('CL01', 'colgador_largo', 'Colgador largo', 'Vestidos y abrigos', { ancho: 900, zonas: [zona(puertas(2, 0, { tubo: true }), maletero())] }),
  closet('CL02', 'colgador_doble', 'Doble colgador', 'Camisas arriba y pantalones abajo', { ancho: 900, zonas: [zona(abierto(0, 920, { tras: true, tubo: true }), puertas(2, 0, { tubo: true }), maletero())] }),
  closet('CL03', 'colgador_entrepanos', 'Colgador y entrepaños abajo', 'Chaquetas arriba, cajas abajo', { ancho: 900, zonas: [zona(abierto(1, 650, { tras: true }), puertas(2, 0, { tubo: true }), maletero())] }),
  closet('CL04', 'colgador_cajones', 'Colgador y cajones adentro', 'Los cajones quedan detrás de las puertas', { ancho: 900, zonas: [zona(cajones(3, 600, { tras: true }), puertas(2, 0, { tubo: true }), maletero())] }),
  closet('CL05', 'colgador_zapatera', 'Colgador y zapatera', 'Repisa de zapatos abajo', { ancho: 900, zonas: [zona(abierto(0, 250, { tras: true }), puertas(2, 0, { tubo: true }), maletero())] }),
  closet('CL06', 'cajones_afuera', 'Cajones por fuera y colgador', 'Los frentes de cajón quedan a la vista', { ancho: 800, zonas: [zona(cajones(3, 540), puertas(2, 0, { tubo: true }), maletero())] }),
  closet('CL07', 'zapatera_cajones', 'Zapatera, cajones y colgador', 'Todo detrás de las puertas', { ancho: 900, zonas: [zona(abierto(0, 250, { tras: true }), cajones(2, 400, { tras: true }), puertas(2, 0, { tubo: true }), maletero())] }),
  closet('CL09', 'closet_entrepanos', 'Clóset de entrepaños', 'Ropa doblada y cajas', { ancho: 900, zonas: [zona(puertas(2, 4), maletero())] }),
  closet('CL10', 'cajones_entrepanos', 'Cajones y entrepaños', 'Cuatro cajones adentro y ropa doblada', { ancho: 900, zonas: [zona(cajones(4, 800, { tras: true }), puertas(2, 2), maletero())] }),
  closet('CL10', 'vestidor_cajones', 'Vestidor abierto', 'Sin puertas: cajones abajo y repisas arriba', { ancho: 800, zonas: [zona(cajones(3, 600), abierto(4))] }),
  closet('CL15', 'zapatero', 'Zapatero', 'Entrepaños cada 22 cm', { ancho: 800, zonas: [zona(puertas(2, 7), maletero())] }),
  closet('CL08', 'dividido_entrepanos', 'Colgador y entrepaños', 'Dos espacios, lado a lado', { ancho: 1200, zonas: [zona(puertas(1, 0, { tubo: true }), puertas(1, 0, { alto: 400 })), zona(puertas(1, 4, { bisagra: 'der' }), puertas(1, 0, { alto: 400, bisagra: 'der' }))] }),
  closet('CL08', 'dividido_cajones', 'Cajones y colgador', 'Dos espacios, lado a lado', { ancho: 1200, zonas: [zona(cajones(4, 800, { tras: true }), puertas(1, 2), puertas(1, 0, { alto: 400 })), zona(puertas(1, 0, { tubo: true, bisagra: 'der' }), puertas(1, 0, { alto: 400, bisagra: 'der' }))] }),
  closet('CL08', 'dividido_doble', 'Doble colgador y largo', 'Dos espacios, lado a lado', { ancho: 1200, zonas: [zona(abierto(0, 920, { tras: true, tubo: true }), puertas(1, 0, { tubo: true }), puertas(1, 0, { alto: 400 })), zona(puertas(1, 0, { tubo: true, bisagra: 'der' }), puertas(1, 0, { alto: 400, bisagra: 'der' }))] }),

  // ---------- alcoba ----------
  mesa('HB03', 'noche_3', 'Mesa de noche de 3 cajones', 'Cajones a todo el alto', { ancho: 500, zonas: [zona(cajones(3))] }),
  mesa('HB02', 'noche_2', 'Mesa de noche de 2 cajones', 'Cajones a todo el alto', { ancho: 500, zonas: [zona(cajones(2))] }),
  mesa('HB04', 'noche_nicho', 'Mesa de noche con nicho', 'Un cajón arriba y espacio abierto abajo', { ancho: 500, zonas: [zona(abierto(), cajones(1, 150))] }),
  mesa('HB01', 'noche_puerta', 'Mesa de noche con puerta', 'Un cajón arriba y puerta abajo', { ancho: 500, zonas: [zona(puertas(1), cajones(1, 150))] }),
  mesa('HB05', 'noche_abierta', 'Mesa de noche abierta', 'Con un entrepaño', { ancho: 500, zonas: [zona(abierto(1))] }),
  comoda('HB06', 'comoda_6', 'Cómoda de 6 cajones', 'Dos columnas de tres', { ancho: 1200, zonas: [zona(cajones(3)), zona(cajones(3))] }),
  comoda('HB07', 'comoda_3', 'Cómoda de 3 cajones', 'Una columna', { ancho: 800, zonas: [zona(cajones(3))] }),
  comoda('HB08', 'comoda_puerta', 'Cómoda con cajones y puerta', 'Cajones a un lado, puerta al otro', { ancho: 1200, zonas: [zona(cajones(3)), zona(puertas(1, 1, { bisagra: 'der' }))] }),

  // ---------- sala ----------
  tv('TV01', 'tv_puertas', 'Mueble de TV con puertas', 'Con entrepaño por dentro', { ancho: 900, zonas: [zona(puertas(2, 1))] }),
  tv('TV02', 'tv_cajones', 'Mueble de TV con 2 cajones', 'Cajones a todo el ancho', { ancho: 800, zonas: [zona(cajones(2))] }),
  tv('TV03', 'tv_cajon_nicho', 'Mueble de TV con cajón y nicho', 'Espacio abierto para equipos y cajón', { ancho: 800, zonas: [zona(cajones(1, 150), abierto())] }),
  tv('TV04', 'tv_puerta_nicho', 'Puerta, nicho y puerta', 'Tres espacios iguales', { ancho: 1500, zonas: [zona(puertas(1, 1)), zona(abierto(1)), zona(puertas(1, 1, { bisagra: 'der' }))] }),
  tv('TV06', 'tv_cajones_nicho', 'Cajones y nicho', 'Dos espacios, lado a lado', { ancho: 1200, zonas: [zona(cajones(2)), zona(abierto(1))] }),
  tv('TV08', 'tv_abierto', 'Mueble de TV abierto', 'Para decodificador y consola', { ancho: 800, zonas: [zona(abierto(1))] }),

  // ---------- baño ----------
  bano('BA02', 'bano_cajones', 'Lavamanos con 2 cajones', 'El de arriba lleva corte para el sifón', { ancho: 800, zonas: [zona(cajones(2))] }),
  bano('BA03', 'bano_falso', 'Lavamanos con frente fijo y puertas', 'Frente fijo arriba, donde va la poceta', { ancho: 800, zonas: [zona(puertas(2, 0, { falso: 150 }))] }),
  bano('BA04', 'bano_doble', 'Doble lavamanos', 'Dos espacios, cada uno con su sifón', { ancho: 1400, zonas: [zona(puertas(2)), zona(puertas(2))] }),
  bano('BA08', 'bano_puertas_cajones', 'Lavamanos con puertas y cajones', 'Puertas donde va el sifón, cajones al lado', { ancho: 1000, zonas: [zona(puertas(2)), zonaDe(350, cajones(3))] }),
  banoAlmacen('BA06', 'bano_cajonero', 'Cajonero de baño', 'Tres cajones, sin poceta', { ancho: 400, alto: 550, fondo: 460, y: 350, apoyo: 'colgado', zocalo: 0, caja: 'tapas', zonas: [zona(cajones(3))] }),
  banoAlmacen('BA07', 'bano_abierto', 'Abierto para toallas', 'Repisas a la vista', { ancho: 400, alto: 550, fondo: 460, y: 350, apoyo: 'colgado', zocalo: 0, caja: 'tapas', zonas: [zona(abierto(1))] }),
  banoAlmacen('', 'bano_torre', 'Torre de baño', 'Angosta, para toallas y aseo', { ancho: 400, alto: 1800, fondo: 350, apoyo: 'costados', zocalo: 80, zonas: [zona(puertas(1, 4))] }),
  banoAlmacen('', 'bano_alto', 'Alto de baño', 'Colgado, encima del sanitario', { ancho: 600, alto: 700, fondo: 200, y: 1300, apoyo: 'colgado', zocalo: 0, caja: 'tapas', zonas: [zona(puertas(2, 2))] }),

  // ---------- bibliotecas y almacenamiento ----------
  libro('BI02', 'libro_puertas', 'Biblioteca con puertas abajo', 'Repisas arriba, puertas abajo', { ancho: 900, zonas: [zona(puertas(2, 1, { alto: 700 }), abierto(3))] }),
  libro('BI04', 'libro_dividida', 'Abierta y con puerta', 'Dos espacios, lado a lado', { ancho: 1000, zonas: [zona(abierto(5)), zona(puertas(1, 5, { bisagra: 'der' }))] }),
  libro('BI05', 'libro_cajones', 'Biblioteca con cajones abajo', 'Tres cajones y repisas', { ancho: 800, fondo: 350, zonas: [zona(cajones(3, 600), abierto(3))] }),
  libro('BI06', 'escobero', 'Escobero', 'Alto por dentro, con un entrepaño arriba', { ancho: 500, fondo: 400, zonas: [zona(abierto(0, 1450, { tras: true }), puertas(1))] }),
  libro('BI07', 'alacena', 'Despensa o alacena', 'Con puertas y entrepaños', { ancho: 900, fondo: 400, zonas: [zona(puertas(2, 4))] }),
  libro('BI08', 'zapatero_puertas', 'Zapatero con puertas', 'Entrepaños cada 20 cm', { ancho: 800, fondo: 350, alto: 1200, zonas: [zona(puertas(2, 4))] }),
  libro('BI09', 'cajonero', 'Cajonero', 'Cinco cajones', { ancho: 600, alto: 1100, fondo: 450, zonas: [zona(cajones(5))] }),
];
