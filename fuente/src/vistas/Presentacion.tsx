import { useEffect, useMemo, useState } from 'react';
import { cotizar, venceEl } from '../motor';
import { seleccionar, useEstado, useProyecto } from '../estado/tienda';
import { fecha, medida, pesos } from '../planos/formato';
import type { Frentes, OpcionesVista } from '../tres/escena';
import { colores, describir } from '../exportar/describir';
import { Marca } from './controles';
import { Vista3D } from './Vista3D';

/** Lo que ve el cliente: el diseño y nada más. */
export function Presentacion({ alCerrar }: { alCerrar(): void }) {
  const p = useProyecto();
  const unidad = useEstado((e) => e.unidad);
  const [frentes, setFrentes] = useState<Frentes>('cerrados'), [gira, setGira] = useState(false), [medidas, setMedidas] = useState(false), [lista, setLista] = useState(false), [valor, setValor] = useState(false);
  useEffect(() => {
    seleccionar(null);
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') alCerrar(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
  const op = useMemo<OpcionesVista>(() => ({ seleccion: null, medidas, materiales: true, frentes, presentacion: true, enCm: unidad === 'cm' }), [frentes, medidas, unidad]);
  const c = useMemo(() => cotizar(p), [p]);
  const sePuede = c.total > 0 && !c.conError.length && !c.sinPrecio.length && !c.sinLamina;
  return (
    <div className="presentacion">
      <Vista3D proyecto={p} opciones={op} girando={gira} alMirar={(f) => { setGira(false); setFrentes(f); }} />
      <div className="cartela">
        {p.taller?.logo && <img src={p.taller.logo} alt={p.taller.nombre || 'Logo del taller'} />}
        <h1>{p.nombre}</h1>{p.cliente.nombre && <p>{p.cliente.nombre}</p>}
        {valor && sePuede && <p className="valor"><b>{pesos(c.total)}</b><small>Válido hasta el {fecha(venceEl(new Date(), p.propuesta.validez).toISOString())}</small></p>}
      </div>
      {lista && <ul className="cartela lista">{p.modulos.map((m) => <li key={m.id}><strong>{m.nombre}</strong>{medidas && <span>{medida(m.ancho, unidad)} × {medida(m.alto, unidad)} × {medida(m.fondo, unidad)} {unidad}</span>}<small>{describir(m)} · {colores(m)}</small></li>)}</ul>}
      <div className="mandos">
        <Marca etiqueta="Abrir puertas" valor={frentes === 'abiertos'} alCambiar={(si) => setFrentes(si ? 'abiertos' : 'cerrados')} />
        <Marca etiqueta="Girar solo" valor={gira} alCambiar={setGira} />
        <Marca etiqueta="Medidas" valor={medidas} alCambiar={setMedidas} />
        <Marca etiqueta="Lista de muebles" valor={lista} alCambiar={setLista} />
        {sePuede && <Marca etiqueta="Valor" valor={valor} alCambiar={setValor} />}
        <button onClick={alCerrar}>Salir</button>
      </div>
    </div>
  );
}
