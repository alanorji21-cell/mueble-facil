// Lo que solo el taller puede decidir del valor: transporte, instalación,
// ganancia e impuestos. Igual en «Cotización» y en «Configuración inicial».
import { useState } from 'react';
import type { Precios } from '../motor';
import { CampoNumero, CampoPlata, Opciones } from './controles';

type Cambio = (c: Partial<Precios>) => void;
function SeCobra({ que, valor, alCambiar }: { que: string; valor: number | undefined; alCambiar(v: number): void }) {
  const [si, setSi] = useState(false), cobra = (valor ?? 0) > 0 || si;
  return (
    <div className="decision" data-decidido={valor !== undefined}>
      <Opciones<string> etiqueta={que} valor={cobra ? 'si' : valor === 0 ? 'no' : ''} opciones={[['si', 'Se cobra'], ['no', 'No se cobra aparte']] as const} alCambiar={(v) => { setSi(v === 'si'); if (v === 'no') alCambiar(0); }} />
      {cobra && <CampoPlata etiqueta={`Cuánto cobra: ${que.toLowerCase()}`} valor={valor ?? 0} min={1} max={1e10} alCambiar={alCambiar} />}
      {valor === undefined && <small className="rojo">Sin decidir.</small>}
    </div>
  );
}
export const TransporteInstalacion = ({ p, alCambiar }: { p: Precios; alCambiar: Cambio }) => (
  <>
    <SeCobra que="Transporte" valor={p.transporte} alCambiar={(transporte) => alCambiar({ transporte })} />
    <SeCobra que="Instalación" valor={p.instalacion} alCambiar={(instalacion) => alCambiar({ instalacion })} />
  </>
);
export const Ganancia = ({ p, alCambiar }: { p: Precios; alCambiar: Cambio }) => (
  <>
    <CampoNumero etiqueta="Ganancia sobre el costo" unidad="%" valor={p.margen} min={0} max={500} alCambiar={(margen) => alCambiar({ margen, margenDecidido: true })} />
    {!p.margenDecidido && <p className="aviso">{p.margen} % es el valor con que viene la aplicación. <button onClick={() => alCambiar({ margenDecidido: true })}>Confirmar {p.margen} %</button></p>}
  </>
);
export function Impuestos({ p, alCambiar }: { p: Precios; alCambiar: Cambio }) {
  const i = p.impuesto;
  return (
    <>
      <Opciones<string> etiqueta="Impuestos" valor={i?.como ?? ''} opciones={[['no', 'No lleva'], ['incluido', 'Ya van en mis precios'], ['suma', 'Se suman']] as const} alCambiar={(v) => alCambiar({ impuesto: { como: v as 'no', pct: i?.pct ?? 0 } })} />
      {i?.como === 'suma' && <CampoNumero etiqueta="Impuesto sobre el valor" unidad="%" valor={i.pct} min={0} max={100} paso={0.5} alCambiar={(pct) => alCambiar({ impuesto: { como: 'suma', pct } })} />}
      {i?.como === 'suma' && !(i.pct > 0) && <small className="rojo">Escriba el porcentaje.</small>}
      {!i && <small className="rojo">Sin decidir. Si no está seguro, pregúntele a su contador.</small>}
    </>
  );
}
