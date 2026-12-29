// Los ajustes de lo que no es una caja: equipos sueltos y remates.
import { ESPESORES, FICHAS, fichasDe, limitesDe, material, mm, type Modulo, type Remate } from '../motor';
import { CampoMedida, Lista, Opciones } from './controles';
import { Bloque, Muestras } from './EditorModulo';

type Poner = (c: Partial<Modulo>) => void;

export function Talla({ m, talla, nota, sinAncho }: { m: Modulo; talla: Poner; nota: string; sinAncho?: boolean }) {
  const L = limitesDe(m);
  return (
    <Bloque titulo="Medidas" abierto>
      <div className="tres">
        {!sinAncho && <CampoMedida etiqueta="Ancho" valor={m.ancho} min={L.ancho[0]} max={L.ancho[1]} alCambiar={(ancho) => talla({ ancho })} />}
        <CampoMedida etiqueta="Alto" valor={m.alto} min={L.alto[0]} max={L.alto[1]} alCambiar={(alto) => talla({ alto })} />
        <CampoMedida etiqueta="Fondo" valor={m.fondo} min={L.fondo[0]} max={L.fondo[1]} alCambiar={(fondo) => talla({ fondo })} />
      </div>
      <p className="nota">{nota}</p>
    </Bloque>
  );
}

export function EditorEquipo({ m, talla }: { m: Modulo; talla: Poner }) {
  const f = FICHAS[m.equipo ?? ''];
  const otros = f ? fichasDe(f.tipo) : [];
  const conMeson = m.cubierta !== 'ninguna';
  return (
    <>
      {otros.length > 1 && (
        <Bloque titulo="Qué equipo es" abierto>
          <Lista etiqueta="Equipo" valor={m.equipo!} opciones={otros.map(([k, q]) => [k, q.nombre] as const)} alCambiar={(equipo: string) => { const q = FICHAS[equipo]; talla({ equipo, ancho: q.ancho, ...(conMeson ? {} : { alto: q.alto, fondo: q.fondo }) }); }} />
        </Bloque>
      )}
      <Talla m={m} talla={talla} nota={conMeson ? 'El alto incluye el mesón que le pasa por encima.' : 'Ponga las medidas del equipo que de verdad se va a instalar, con el aire que pida su ficha.'} />
    </>
  );
}

export function EditorRemate({ m, poner, talla }: { m: Modulo; poner: Poner; talla: Poner }) {
  const panel = m.remate === 'panel', tapon = m.remate === 'tapon', relleno = m.remate === 'relleno', cabecera = m.remate === 'cabecera', z = m.zonas[0];
  const nota: Partial<Record<Remate, string>> = {
    panel: 'El panel cubre también el canto de las puertas de al lado.', tapon: 'El rincón que queda sin usar.', relleno: 'Deje el relleno un poco más ancho: se recorta contra la pared.',
    barra: 'Deje 60 cm por puesto.', cabecera: 'Va en la punta de la isla.', rincon: 'Ancho y fondo se miden desde el rincón, por cada pared.', frenteEquipo: 'Use las medidas de la ficha del lavavajillas.', respaldo: 'El ancho es el de toda la espalda de la isla.',
  };
  return (
    <>
      <Talla m={m} talla={talla} sinAncho={panel} nota={nota[m.remate ?? 'tapon'] ?? ''} />
      <Bloque titulo="Material y color" abierto>
        {tapon ? <Muestras etiqueta="Tapón" valor={m.materialCaja} alCambiar={(materialCaja) => poner({ materialCaja })} /> : <Muestras etiqueta="Remate" valor={m.materialFrente} alCambiar={(materialFrente) => poner({ materialFrente })} />}
        {!tapon && material(m.materialFrente).veta && <p className="nota">La veta corre de arriba a abajo.</p>}
        {m.remate === 'frenteEquipo' && <Opciones etiqueta="Los bajos de al lado llevan" valor={m.apertura === 'gola' ? 'gola' : 'manija'} opciones={[['gola', 'Gola'], ['manija', 'Manija']] as const} alCambiar={(apertura) => poner({ apertura })} />}
        {tapon || cabecera ? <Opciones etiqueta={tapon ? 'El rincón queda a la' : 'La isla queda a la'} valor={z.niveles[0].bisagra} opciones={[['izq', 'Izquierda'], ['der', 'Derecha']] as const} alCambiar={(bisagra) => poner({ zonas: [{ ...z, niveles: [{ ...z.niveles[0], bisagra }] }] })} />
          : (panel || relleno) && <Lista etiqueta="Espesor del tablero" valor={m.espesorFrente} opciones={ESPESORES.map((e) => [e, `${mm(e)} mm`] as const)} alCambiar={(espesorFrente) => talla({ espesorFrente, ...(panel ? { ancho: espesorFrente, ...(m.rango ? { rango: { ...m.rango, ancho: [espesorFrente, espesorFrente] as [number, number] } } : {}) } : {}) })} />}
      </Bloque>
    </>
  );
}
