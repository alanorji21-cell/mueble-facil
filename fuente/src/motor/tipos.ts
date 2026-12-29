// Todas las medidas van en milímetros.

export type TipoModulo = 'base' | 'aereo' | 'torre' | 'closet' | 'librero' | 'escritorio' | 'tv' | 'bano' | 'cama' | 'equipo' | 'remate' | 'personalizado';
export type Apoyo = 'costados' | 'patas' | 'colgado';
export type Trasero = 'ninguno' | 'sobrepuesto' | 'ranurado' | 'embutido';

/** Un tramo de un espacio, entre dos tableros horizontales. */
/** El nicho de una nevera. null: todavía no se tiene la ficha. */
export interface NichoNevera {
  /** 'piso': sin base ni zócalo debajo. 'elevada': encima de la base, porque alguien lo escogió. */
  modo: 'piso' | 'elevada';
  porque: string;
  ancho: number | null; alto: number | null; fondo: number | null;
  /** Aire que pide la ficha. */
  arriba: number | null; lados: number | null; atras: number | null;
}
export interface Nivel {
  /** Alto libre; null = se reparte lo que sobra. */
  alto: number | null;
  contenido: 'abierto' | 'puertas' | 'cajones' | 'equipo' | 'extraible';
  puertas: 1 | 2;
  bisagra: 'izq' | 'der';
  cajones: number;
  reparto: 'iguales' | 'primeroBajo';
  /** Altos de los frentes de cajón, de abajo a arriba. Se conserva la proporción si el mueble cambia de alto. */
  frentes?: number[];
  /** Dos tubos, uno debajo del otro. */
  tubos?: 2;
  /** Altura del centro de cada barra desde el piso terminado, de arriba a abajo. null o sin poner: sale de la regla del taller. */
  barras?: (number | null)[];
  /** Bandeja de cubiertos en el cajón de arriba. */
  cubertero?: boolean;
  entrepanos: number;
  /** Altura de la cara de abajo de cada entrepaño, desde el piso del nivel; null = repartidos. */
  posiciones: number[] | null;
  tubo: boolean;
  /** No tiene frente propio: lo tapa la puerta del nivel de encima. */
  tras?: boolean;
  /** Las puertas suben en vez de abrir de lado. */
  sube?: Sube;
  vidrio?: boolean;
  /** Alto de un frente fijo encima de las puertas. */
  falso?: number;
  /** Frente fijo a un lado: es lo que tapa el mueble de la otra pared en una esquina. */
  ciego?: { lado: 'izq' | 'der'; ancho: number; /** Si viene, manda el ancho de la puerta y el frente fijo toma el resto. */ puerta?: number };
  /** Ficha del equipo que va en este nivel. */
  equipo?: string;
  /** Tablero con calado alrededor del equipo, aunque quepa sin él. */
  panel?: boolean;
  extraible?: Extraible;
  platero?: boolean;
  nevera?: NichoNevera;
}
/** 'piston': abatible hacia arriba con pistón a gas. */
export type Sube = 'una' | 'plegable' | 'paralelo' | 'piston';
/** Reglas de la Biblioteca paramétrica que construyen el mueble. */
export type Linea = 'bajo' | 'alto' | 'torre' | 'mueble' | 'bano';
/** 'gola': perfil en vez de manija. 'larga': la puerta baja del borde y se toma por debajo. */
export type Apertura = 'manija' | 'push' | 'gola' | 'larga';
export type Extraible = 'canecas' | 'botellero' | 'bandejero' | 'condimentero';
export type Marca = 'ninguna' | 'bonuit' | 'blum' | 'hettich' | 'hafele' | 'alsada';
export type Remate = 'panel' | 'relleno' | 'tapon' | 'barra' | 'listones' | 'cabecera' | 'rincon' | 'frenteEquipo' | 'respaldo' | 'repisa';
/** Estufa o lavaplatos metido en el mesón. */
/** Lo que decidió el responsable para que el mueble no se venga encima. */
export interface Anclaje {
  definido: boolean;
  muro: string;
  /** Herraje o solución, con sus palabras. */
  solucion: string;
  observaciones: string;
  responsable: string;
  /** La pared para la que se definió: en otra hay que volver a mirarlo. */
  pared: string;
}

/** Lo que lleva el mueble donde hay agua. */
export interface ZonaHumeda {
  /** Qué piezas van en tablero resistente a la humedad. */
  rh: 'pendiente' | 'no' | 'base' | 'caja' | 'todo';
  base: 'pendiente' | 'si' | 'no';
  recortes: 'pendiente' | 'si' | 'no';
  sellador: string;
  protector: 'pendiente' | 'ninguno' | 'aluminio' | 'otro';
  otro: string;
  alcance: string;
  observaciones: string;
}

/** Quién pone un equipo. */
export type Suministro = 'fabrica' | 'taller' | 'cliente' | 'no' | 'pendiente';

export interface EnMeson {
  ficha: string;
  /** Medidas del recorte, si no son las de la ficha. */
  recorte: { ancho: number; fondo: number } | null;
}

/** Un espacio entre dos tableros verticales. */
export interface Zona {
  /** Luz del espacio; null = se reparte lo que sobra. */
  ancho: number | null;
  /** Hueco para las piernas: sin base, sin fondo y sin frentes. */
  hueco: boolean;
  /** De abajo a arriba, separados por un entrepaño fijo. */
  niveles: Nivel[];
}

export interface Holguras {
  /** Del borde del mueble al borde del frente. */
  borde: number;
  /** Entre dos frentes vecinos. */
  junta: number;
  /** De cada lado del cajón, para el riel. */
  rielLado: number;
  /** Detrás del cajón. */
  rielFondo: number;
  /** De cada lado del entrepaño. */
  entrepanoLado: number;
  /** Cuánto se mete el entrepaño desde el frente. */
  entrepanoRetiro: number;
}

/** Lo que cada taller hace a su manera. Va con el mueble. */
export interface Reglas {
  /** Lo que entra un tablero delgado en cada ranura. */
  ranura: number;
  /** Ancho de amarres y refuerzos. */
  amarre: number;
  /** Un apoyo o un par de patas más cada tanto. */
  apoyoCada: number;
  tuboBajoTablero: number;
  /** La caja del cajón arranca esto encima del borde del frente… */
  cajaBajoFrente: number;
  /** …y termina esto debajo. */
  cajaSobreFrente: number;
  /** Desde qué luz se avisa que el entrepaño se cuelga; null = según el espesor. */
  luzEntrepano: number | null;
  anchoPuertaMax: number;
  anchoCajonMax: number;
}
/** Medidas entre las que se puede hacer. */
export interface Rango { ancho: [number, number]; alto: [number, number]; fondo: [number, number] }

export type AmbienteFamilia = 'Cocina' | 'Alcoba' | 'Sala' | 'Estudio' | 'Baño' | 'Otro';
export interface Familia {
  id: string;
  version: number;
  nombre: string;
  ambiente: AmbienteFamilia;
  categoria: string;
  descripcion: string;
  /** Código del catálogo del taller: MI05, CL02… */
  ref?: string;
  /** Foto de referencia, pequeña y dentro del mismo archivo. */
  imagen: string | null;
  varianteDe: string | null;
  propia: boolean;
  modulo: Omit<Modulo, 'id' | 'familia' | 'codigo'>;
  modificada: string;
}

export interface Modulo {
  id: string;
  /** M1, M2…: con esto empiezan los códigos de sus piezas. No cambia al borrar otros. */
  codigo: string;
  /** De qué familia y versión salió. */
  familia: { id: string; version: number; nombre: string } | null;
  tipo: TipoModulo;
  nombre: string;
  ancho: number;
  /** Alto total, con zócalo y cubierta. */
  alto: number;
  /** Fondo del mueble, sin contar puertas. */
  fondo: number;
  /** Esquina de la huella en el ambiente y altura desde el piso. */
  x: number;
  y: number;
  z: number;
  giro: Giro;
  espesor: number;
  espesorFrente: number;
  apoyo: Apoyo;
  zocalo: number;
  retiroZocalo: number;
  /** 'costados': base y tapa entre los costados. 'tapas': base y tapa completas. */
  caja: 'costados' | 'tapas';
  techo: 'tapa' | 'amarres';
  cubierta: 'ninguna' | 'tablero' | 'piedra';
  espesorCubierta: number;
  vueloCubierta: number;
  trasero: Trasero;
  espesorTrasero: number;
  fondoCajon: 'delgado' | 'grueso';
  materialCaja: string;
  materialFrente: string;
  vetaFrente: 'vertical' | 'horizontal';
  apertura: Apertura;
  holguras: Holguras;
  reglas: Reglas;
  rango: Rango | null;
  zonas: Zona[];
  /** Se construye con las reglas de la Biblioteca paramétrica. Sin esto, como en la aplicación 3.0. */
  linea?: Linea;
  /** Puertas de lado a lado encima de todos los espacios. */
  maletero?: { alto: number; puertas: 1 | 2 };
  enMeson?: EnMeson | null;
  /** Quién pone cada equipo del mueble; lo que no está aquí está pendiente. */
  suministro?: Record<string, Suministro>;
  anclaje?: Anclaje;
  humeda?: ZonaHumeda;
  /** Va encima de una tubería: los cajones necesitan corte para el sifón. */
  sifon?: boolean;
  /** Un trabajo que la aplicación no sabe hacer (recorte, curva, espejo…), dicho por una persona. Mientras esté, no se fabrica con estos papeles. */
  especial?: string;
  /** Cambia tablas, medidas de riel y referencias. */
  marca?: Marca;
  /** Solo en los muebles de tipo «equipo»: su ficha. */
  equipo?: string;
  /** Solo en los de tipo «remate». */
  remate?: Remate;
  /** Solo en los de tipo «personalizado»: sus tableros y cómo se relacionan. */
  aMedida?: AMedida;
}

// ---------- mueble personalizado ----------
export type ClaseComponente = 'costadoIzq' | 'costadoDer' | 'piso' | 'techo' | 'trasero' | 'zocalo' | 'division' | 'entrepano' | 'puertas' | 'cajones';
/** Dónde va un tablero. 'inicio': a tantos mm de la izquierda o de abajo; 'fin': de la derecha o de arriba; 'parte': en porcentaje del espacio. Sin valor, falta la medida. */
export interface Posicion { desde: 'inicio' | 'fin' | 'parte'; valor: number | null }
/** De qué tablero a qué tablero llega, por identificador. 'suelo': hasta el suelo. */
export interface Entre { de: string; a: string }
export type Extremo = 'inicio' | 'fin';
export interface Recorte {
  id: string; tipo: 'rectangulo';
  /** La esquina de la pieza desde donde se mide. */
  desde: { a: Extremo; b: Extremo };
  /** Distancia del borde de la pieza al recorte. */
  a: number | null; b: number | null;
  ancho: number | null; alto: number | null;
}
/**
 * Un corte recto de un borde a otro. Lo dicen dos puntos, que se quedan en su borde al cambiar el tamaño de la pieza.
 * 'esquina': desde la esquina «desde», «a» mm por un borde y «b» mm por el otro.
 * 'a' y 'b': cruza la pieza en ese sentido; «a» y «b» son la distancia del borde de referencia al corte, donde empieza y donde termina.
 */
export interface Diagonal {
  id: string; tipo: 'diagonal'; forma: 'esquina' | 'a' | 'b';
  desde: { a: Extremo; b: Extremo };
  a: number | null; b: number | null;
  /** Qué se quita: lo que está del lado de la esquina o del borde de referencia, o lo demás. */
  retira: 'cerca' | 'lejos';
}
/** Una operación que la aplicación no sabe hacer. Se guarda como vino y bloquea: nunca se cambia por otra. */
export interface NoSoportada { id: string; tipo: string; datos: Record<string, unknown> }
export type Operacion = Recorte | Diagonal | NoSoportada;
export interface Componente {
  /** No cambia nunca. */
  id: string;
  /** El número de su código: M1-07. No se vuelve a usar al borrarlo. */
  n: number;
  clase: ClaseComponente;
  /** Vacío = el de su clase. */
  nombre: string;
  /** null = el del mueble. */
  espesor: number | null;
  material: string | null;
  /** Divisiones, de lado a lado; entrepaños, de abajo a arriba. */
  pos: Posicion | null;
  /** Entrepaños, puertas y cajones: tableros de los lados. */
  lados: Entre | null;
  /** Divisiones, puertas y cajones: tableros de abajo y de arriba. */
  altos: Entre | null;
  /** Lo que se mete desde el frente; null = la regla del taller. */
  retiro: number | null;
  /** Solo entrepaños: atornillado, o suelto sobre soportes. */
  fijo: boolean;
  hojas: 1 | 2;
  bisagra: 'izq' | 'der';
  cuantos: number;
  reparto: 'iguales' | 'primeroBajo';
  operaciones: Operacion[];
}
export interface AMedida { siguiente: number; componentes: Componente[] }
/** Un recorte rectangular ya puesto en su pieza. */
export interface RectanguloPieza {
  tipo: 'rectangulo';
  id: string; /** R1, R2… dentro de la pieza. */ clave: string; texto: string;
  /** El volumen que se quita, en el mueble. */ caja: Caja3D;
  /** Hacia dónde da la cara de la pieza. */ cara: 'x' | 'y' | 'z';
  desde: Recorte['desde']; a: number; b: number; ancho: number; alto: number;
  /** En la pieza acostada: x a lo largo desde su punta a2, y a lo ancho desde su borde l2. */ enPieza: { x: number; y: number; w: number; h: number };
}
/** Una diagonal ya puesta en su pieza. Los puntos van en la cara de la pieza, desde su borde de inicio en cada sentido. */
export interface DiagonalPieza {
  tipo: 'diagonal';
  id: string; /** D1, D2… dentro de la pieza. */ clave: string; texto: string;
  /** Lo mismo en una línea, para la etiqueta y el plan. */ corto: string;
  cara: 'x' | 'y' | 'z';
  forma: Diagonal['forma']; desde: Diagonal['desde']; a: number; b: number; retira: Diagonal['retira'];
  /** De p a q; queda lo que está a la izquierda. */ p: [number, number]; q: [number, number];
  /** Lo que se quita. */ quitado: [number, number][];
  /** Cuánto mide el corte. */ largo: number;
}
export type RecortePieza = RectanguloPieza | DiagonalPieza;

import type { Caja3D } from '../geometria/cajas';
import type { Forma, Giro } from '../geometria/planta';
export type { Caja3D, Giro };

export type RolPieza =
  | 'costado' | 'base' | 'tapa' | 'amarre' | 'division' | 'entrepano' | 'cierre' | 'zocalo' | 'apoyoZocalo'
  | 'trasero' | 'refuerzo' | 'faldon' | 'puerta' | 'frenteCajon'
  | 'cajonCostado' | 'cajonFrente' | 'cajonAtras' | 'cajonFondo' | 'cubierta'
  | 'frenteFijo' | 'panelEquipo' | 'separador' | 'panel' | 'liston' | 'gola' | 'colaPato';

/** l1 y l2: los dos bordes largos; a1 y a2: las dos puntas. */
export interface Cantos { l1: boolean; l2: boolean; a1: boolean; a2: boolean }

export interface Pieza {
  id: string;
  rol: RolPieza;
  nombre: string;
  /** El largo va con la veta cuando el material la tiene. */
  largo: number;
  ancho: number;
  espesor: number;
  material: string;
  cantos: Cantos;
  caja: Caja3D;
  /** Hacia dónde corre el largo (y la veta). */
  eje: 'x' | 'y' | 'z';
  zona: number | null;
  /** Es un frente o algo a la vista: lleva canto grueso. */
  vista: boolean;
  /** Va metida en ranuras: se cruza a propósito con sus vecinas. */
  enRanura?: boolean;
  /** No es de tablero: se ve, pero no entra en la lista de corte. */
  fueraDeCorte?: boolean;
  /** Cómo se abre. Las piezas de un mismo cajón comparten `cajon`. */
  abre?: { como: 'puerta'; bisagra: 'izq' | 'der' } | { como: 'sube'; modo: Sube; hoja: 0 | 1 } | { como: 'cajon'; cajon: string; recorrido: number };
  manija?: { x: number; y: number; sentido: 'vertical' | 'horizontal'; largo: number };
  /** Se corta el rectángulo completo y después se le quita esto. */
  recortes?: RecortePieza[];
  /** Trabajos que la aplicación no sabe hacer o que están mal: la pieza no se corta todavía. */
  sinHacer?: string[];
}

/** tapado: queda detrás de puertas. */
export interface Tubo {
  x: number; y: number; z: number; largo: number; zona: number; tapado: boolean;
  /** B1, B2… en todo el mueble. */ clave: string;
  /** Nivel al que pertenece, desde abajo: 0 es el primero. */ nivel: number;
  /** Cuál es dentro de su nivel, de arriba a abajo. */ numero: number;
  /** Altura del centro desde el piso terminado. */ piso: number;
  /** Lo que queda libre debajo. */ libre: number;
  /** La altura la escribió alguien; si no, sale de la regla. */ escrita: boolean;
}

/** Pata niveladora: centro y alto. */
export interface Pata { x: number; z: number; alto: number }

export interface Accesorio { nombre: string; cantidad: number; unidad: 'und' | 'par' | 'm²' | 'm' }

export type TipoEquipo = 'cubierta' | 'estufa_piso' | 'horno' | 'microondas' | 'campana' | 'lavaplatos' | 'lavavajillas' | 'nevera';
/** Lo que no fabrica el taller, pero ocupa sitio. */
export interface EquipoArmado { tipo: TipoEquipo | Extraible | 'platero'; nombre: string; caja: Caja3D; cajon?: string; tapado?: boolean }

export interface Aviso { nivel: 'error' | 'aviso'; texto: string; /** El componente de un mueble personalizado. */ componente?: string }

export interface ZonaCalculada {
  x0: number; x1: number; y0: number; y1: number;
  /** Espacios libres de abajo a arriba, para acotar. */
  huecos: { y0: number; y1: number }[];
  niveles: { y0: number; y1: number; huecos: { y0: number; y1: number }[] }[];
}

export interface Armado {
  piezas: Pieza[];
  tubos: Tubo[];
  patas: Pata[];
  accesorios: Accesorio[];
  avisos: Aviso[];
  zonas: ZonaCalculada[];
  equipos: EquipoArmado[];
  /** Piezas que quedaron en el mismo sitio sin un corte definido: con esto no se aprueba para cortar. */
  cruces: string[];
  /** Piezas que se achicaron para que pase la gola, con el ancho que tendrían sin ella. */
  ajustes: { id: string; ancho: number }[];
  /** Calados, recortes y medidas por confirmar: van a la carpeta del taller. */
  notas: string[];
  /** De esas notas, las que hay que contestar para aprobar. «pide»: el dato que la aplicación no tiene. */
  confirmar: { texto: string; pide?: string }[];
}

export interface Abertura {
  id: string;
  tipo: 'puerta' | 'ventana';
  pared: string;
  /** Desde la esquina izquierda de la pared, mirándola de frente. */
  desde: number;
  ancho: number;
  alto: number;
  /** Del piso al borde de abajo; las puertas van en cero. */
  alfeizar: number;
  apertura: 'adentro' | 'afuera' | 'corrediza';
  bisagra: 'izq' | 'der';
}
export interface Obstaculo { id: string; tipo: 'columna' | 'viga' | 'otro'; nombre: string; x: number; z: number; y: number; ancho: number; fondo: number; alto: number }
export interface Punto { id: string; tipo: 'electricidad' | 'agua' | 'desague' | 'gas'; pared: string; desde: number; altura: number }
export interface Ambiente extends Forma { alto: number; aberturas: Abertura[]; obstaculos: Obstaculo[]; puntos: Punto[] }

export interface Ajustes {
  laminaLargo: number;
  laminaAncho: number;
  refilado: number;
  cantoCaja: number;
  cantoFrente: number;
  /** Lo que se come la hoja de la sierra en cada corte. */
  sierra: number;
  /** Excepciones: «id del mueble|nombre de la pieza» → si se puede girar en la lámina. */
  girar: Record<string, boolean>;
  /** Cómo se cobra el tablero: por área más desperdicio o por láminas completas del plan de corte. */
  cobrar: 'area' | 'laminas';
  /** Porcentaje de material que se pierde al cortar. */
  desperdicio: number;
}

export interface ExtraCotizacion { id: string; nombre: string; cantidad: number; valor: number }

export interface Precios {
  /** Por lámina; la clave es «material|espesor». */
  laminas: Record<string, number>;
  cantoCajaMetro: number;
  cantoFrenteMetro: number;
  /** Por unidad; la clave es el nombre del accesorio. */
  accesorios: Record<string, number>;
  manoObraModulo: number;
  manoObraFija: number;
  extras: ExtraCotizacion[];
  /** Ganancia, en porcentaje sobre el costo. */
  margen: number;
  /** Los que siguen siendo los del proyecto de ejemplo. */
  muestra?: string[];
  /** Lo que cobra por cada uno; 0 es «no lo cobro». Sin poner: no se ha decidido. */
  transporte?: number;
  instalacion?: number;
  /** Alguien confirmó la ganancia: no es la que trae la aplicación. */
  margenDecidido?: true;
  impuesto?: Impuesto;
}
/** 'suma': se agrega ese porcentaje al valor. */
export interface Impuesto { como: 'no' | 'incluido' | 'suma'; pct: number }

export interface Cliente { nombre: string; telefono: string; direccion: string }

/** Un color o madera agregado por el taller. */
export interface Acabado { clave: string; nombre: string; color: string; veta: boolean; imagen: string | null }
/** Desde dónde se mira, guardado por el usuario. «razon» es ancho ÷ alto de la pantalla en que se guardó. */
export interface VistaGuardada { id: string; nombre: string; ojo: [number, number, number]; mira: [number, number, number]; razon: number; frentes: 'cerrados' | 'abiertos' | 'ocultos' }
export interface Taller { nombre: string; nit: string; telefono: string; correo: string; direccion: string; web: string; logo: string | null }
export interface Propuesta {
  presentacion: string;
  condiciones: string;
  /** Días. */
  validez: number;
  imagenes: string[];
  /** null: el de arriba y los de cada pared con muebles. */
  planos: string[] | null;
  precio: boolean;
  tecnico: boolean;
}

export interface Revision { clave: string; cuando: string; nota: string }

export interface Proyecto {
  version: 5;
  id: string;
  nombre: string;
  cliente: Cliente;
  notas: string;
  ambiente: Ambiente;
  modulos: Modulo[];
  /** Las versiones de familia usadas aquí, completas. */
  familias: Familia[];
  /** Los acabados propios que se usan aquí, completos. */
  acabados: Acabado[];
  vistas: VistaGuardada[];
  taller: Taller | null;
  propuesta: Propuesta;
  ajustes: Ajustes;
  precios: Precios;
  /** El taller lo aprobó para cortar, y cómo estaba entonces. «definido»: confirmó lo que los planos no traen. «respuestas»: qué contestó a cada cosa por confirmar. */
  aprobado: { cuando: string; huella: string; definido?: boolean; respuestas?: Record<string, string> } | null;
  /** Huecos y cortes del mesón que alguien miró y dio por buenos. */
  revisiones?: Revision[];
  /** Marca y referencia de los herrajes que usa el taller. */
  referencias?: Partial<Record<string, string>>;
  /** El proyecto de muestra: nunca da una propuesta definitiva ni se aprueba. */
  ejemplo?: true;
  creado: string;
  modificado: string;
}
