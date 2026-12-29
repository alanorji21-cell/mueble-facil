// Los campos de holguras, reglas y marca: los mismos para un mueble y para los
// parámetros del taller.
import { luzMaximaEntrepano, MARCAS, type Holguras, type Marca as MarcaHerraje, type Reglas } from '../motor';
import { useEstado } from '../estado/tienda';
import { medida } from '../planos/formato';
import { CampoMedida, Lista, Marca } from './controles';

export function CamposHolguras({ h, alCambiar }: { h: Holguras; alCambiar(c: Partial<Holguras>): void }) {
  return (
    <div className="dos">
      <CampoMedida etiqueta="Borde de los frentes" valor={h.borde} min={0} max={10} paso={0.5} alCambiar={(borde) => alCambiar({ borde })} />
      <CampoMedida etiqueta="Entre dos frentes" valor={h.junta} min={1} max={12} paso={0.5} alCambiar={(junta) => alCambiar({ junta })} />
      <CampoMedida etiqueta="Riel, a cada lado" valor={h.rielLado} min={3} max={40} paso={0.5} alCambiar={(rielLado) => alCambiar({ rielLado })} />
      <CampoMedida etiqueta="Detrás del cajón" valor={h.rielFondo} min={0} max={100} paso={1} alCambiar={(rielFondo) => alCambiar({ rielFondo })} />
      <CampoMedida etiqueta="Entrepaño, a cada lado" valor={h.entrepanoLado} min={0} max={5} paso={0.5} alCambiar={(entrepanoLado) => alCambiar({ entrepanoLado })} />
      <CampoMedida etiqueta="Entrepaño metido" valor={h.entrepanoRetiro} min={0} max={100} paso={5} alCambiar={(entrepanoRetiro) => alCambiar({ entrepanoRetiro })} />
    </div>
  );
}

export function CamposReglas({ r, espesor, alCambiar }: { r: Reglas; espesor: number; alCambiar(c: Partial<Reglas>): void }) {
  const unidad = useEstado((e) => e.unidad);
  return (
    <>
      <div className="dos">
        <CampoMedida etiqueta="Entra en la ranura" valor={r.ranura} min={3} max={12} paso={1} alCambiar={(ranura) => alCambiar({ ranura })} />
        <CampoMedida etiqueta="Ancho de amarres" valor={r.amarre} min={40} max={200} alCambiar={(amarre) => alCambiar({ amarre })} />
        <CampoMedida etiqueta="Patas o apoyos cada" valor={r.apoyoCada} min={300} max={1500} paso={50} alCambiar={(apoyoCada) => alCambiar({ apoyoCada })} />
        <CampoMedida etiqueta="Tubo, bajo el tablero" valor={r.tuboBajoTablero} min={30} max={150} alCambiar={(tuboBajoTablero) => alCambiar({ tuboBajoTablero })} />
        <CampoMedida etiqueta="Cajón, sobre el borde de abajo del frente" valor={r.cajaBajoFrente} min={5} max={80} paso={5} alCambiar={(cajaBajoFrente) => alCambiar({ cajaBajoFrente })} />
        <CampoMedida etiqueta="Cajón, bajo el borde de arriba del frente" valor={r.cajaSobreFrente} min={5} max={80} paso={5} alCambiar={(cajaSobreFrente) => alCambiar({ cajaSobreFrente })} />
        <CampoMedida etiqueta="Avisar puerta de más de" valor={r.anchoPuertaMax} min={300} max={1200} alCambiar={(anchoPuertaMax) => alCambiar({ anchoPuertaMax })} />
        <CampoMedida etiqueta="Avisar cajón de más de" valor={r.anchoCajonMax} min={300} max={1500} alCambiar={(anchoCajonMax) => alCambiar({ anchoCajonMax })} />
      </div>
      <Marca etiqueta={`Luz del entrepaño según el tablero (${medida(luzMaximaEntrepano(espesor), unidad)} ${unidad})`} valor={r.luzEntrepano === null} alCambiar={(si) => alCambiar({ luzEntrepano: si ? null : luzMaximaEntrepano(espesor) })} />
      {r.luzEntrepano !== null && <CampoMedida etiqueta="Avisar entrepaño de más de" valor={r.luzEntrepano} min={300} max={2000} alCambiar={(luzEntrepano) => alCambiar({ luzEntrepano })} />}
    </>
  );
}

const ref = (m: MarcaHerraje) => MARCAS[m].ref;
/** Al escoger marca cambian las bisagras, el espacio del riel y las referencias. */
export function CampoMarca({ marca, alCambiar }: { marca: MarcaHerraje; alCambiar(m: MarcaHerraje): void }) {
  return <Lista etiqueta="Marca de herrajes" valor={marca} opciones={(Object.keys(MARCAS) as MarcaHerraje[]).map((k) => [k, MARCAS[k].nombre] as const)} alCambiar={alCambiar}
    ayuda={marca === 'ninguna' ? 'Sin marca, los herrajes salen con nombre corriente.' : `Bisagra ${ref(marca).recta} · Riel ${ref(marca).riel}. Confirme las referencias con su proveedor.`} />;
}
