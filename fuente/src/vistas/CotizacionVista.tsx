import { useMemo } from 'react';
import { acabadosSinMarcar, conConfiguracion, estadoTaller, material, textoImpuesto, quitarMarcas, sinMuestras, cotizar, equiposProyecto, nuevoId, suma, type Precios, type Renglon } from '../motor';
import { configuracionTaller, delTaller, recordarPrecios } from '../estado/guardado';
import { cambiar, decir, useProyecto, verEstado } from '../estado/tienda';
import { CampoNumero, CampoPlata, CampoTexto, Icono, Opciones } from './controles';
import { Ganancia, Impuestos, TransporteInstalacion } from './Comercial';
import { Equipos } from './Revision';
import { cifra, pesos } from '../planos/formato';

function poner(f: (p: Precios) => Partial<Precios>) {
  const antes = verEstado().proyecto!.precios;
  cambiar((q) => ({ ...q, precios: quitarMarcas(q.precios, { ...q.precios, ...f(q.precios) }) }));
  recordarPrecios(antes, verEstado().proyecto!.precios);
}

export function CotizacionVista() {
  const p = useProyecto();
  const c = useMemo(() => cotizar(p), [p]), quien = equiposProyecto(p), sinMarcar = useMemo(() => acabadosSinMarcar(p, configuracionTaller()), [p]);
  if (!p.modulos.length) return <main className="hoja"><p className="vacio">Todavía no hay muebles. Agregue uno en «Diseño» para calcular su valor.</p></main>;
  const cantos = (r: Renglon) => (v: number) => poner(() => ({ [r.clave]: v }));
  return (
    <main className="hoja dos-columnas cotizacion">
      <div>
        <h2>Precios</h2>
        <p className="nota">Las cantidades salen del diseño. Ponga lo que le cuesta a usted; los precios quedan guardados para el próximo proyecto.</p>
        {c.deMuestra.length > 0 && <div className="aviso error" data-muestra><b>{c.deMuestra.length} precios son de ejemplo, no de su taller.</b> Sirven para ver cómo funciona, no para cobrar. <button onClick={() => cambiar((q) => ({ ...q, precios: sinMuestras(q.precios) }))}>Quitar los de ejemplo</button></div>}
        <p><button onClick={() => { const antes = estadoTaller(p); cambiar((q) => conConfiguracion(q, delTaller())); decir(`Entraron los datos, precios y ajustes de su taller. Lo que no ha configurado quedó como estaba.${antes === 'aprobado' && estadoTaller(verEstado().proyecto!) !== 'aprobado' ? ' Este proyecto estaba aprobado: hay que aprobarlo otra vez.' : ''}`); }}>Usar la configuración de mi taller</button></p>
        {sinMarcar.length > 0 && <p className="aviso" data-sin-marcar>Este proyecto usa acabados que no marcó como disponibles en su taller: {sinMarcar.map((k) => material(k).nombre).join(', ')}.</p>}
        <Opciones etiqueta="El tablero se cobra" valor={p.ajustes.cobrar} opciones={[['area', 'Por lo que se usa, más desperdicio'], ['laminas', 'Por láminas completas']] as const} alCambiar={(cobrar) => cambiar((q) => ({ ...q, ajustes: { ...q.ajustes, cobrar } }))} />
        <Grupo titulo="Tableros (precio por lámina)" filas={c.materiales} alCambiar={(r) => (v) => poner((q) => ({ laminas: { ...q.laminas, [r.clave]: v } }))} />
        <Grupo titulo="Canto (precio por metro)" filas={c.cantos} alCambiar={cantos} />
        <Grupo titulo="Herrajes y accesorios" filas={c.accesorios} alCambiar={(r) => (v) => poner((q) => ({ accesorios: { ...q.accesorios, [r.clave]: v } }))} />
        <Grupo titulo="Equipos que pone el taller" filas={c.equipos} alCambiar={(r) => (v) => poner((q) => ({ accesorios: { ...q.accesorios, [r.clave]: v } }))} />
        {quien.length > 0 && <section className="grupo-precios"><Equipos equipos={quien} /></section>}
        <Grupo titulo="Mano de obra" filas={c.manoObra} alCambiar={cantos} />
        <section className="grupo-precios" data-parte="comercial"><h3>Transporte e instalación</h3><TransporteInstalacion p={p.precios} alCambiar={(x) => poner(() => x)} /></section>
        <section className="grupo-precios">
          <h3>Otros costos <small>{pesos(suma(c.extras.map((r) => r.total)))}</small></h3>
          {p.precios.extras.map((x) => {
            const cambia = (d: Partial<typeof x>) => poner((q) => ({ extras: q.extras.map((o) => (o.id === x.id ? { ...o, ...d } : o)) }));
            return (
              <div key={x.id} className="extra">
                <CampoTexto etiqueta="Qué es" valor={x.nombre} pista="Ej.: alquiler de andamio" alCambiar={(nombre) => cambia({ nombre })} />
                <CampoNumero etiqueta="Cantidad" valor={x.cantidad} min={0} max={100000} alCambiar={(cantidad) => cambia({ cantidad })} />
                <CampoPlata etiqueta="Valor de cada uno" valor={x.valor} max={1e10} alCambiar={(valor) => cambia({ valor })} />
                <button className="solo-icono peligro" aria-label={`Quitar ${x.nombre || 'este costo'}`} onClick={() => poner((q) => ({ extras: q.extras.filter((o) => o.id !== x.id) }))}><Icono de="borrar" /></button>
              </div>
            );
          })}
          <button onClick={() => poner((q) => ({ extras: [...q.extras, { id: nuevoId(), nombre: '', cantidad: 1, valor: 0 }] }))}>Agregar otro costo</button>
        </section>
      </div>
      <aside className="total">
        <h2>Cotización básica</h2>
        <dl>
          {([['Tableros', c.materiales], ['Canto', c.cantos], ['Herrajes y accesorios', c.accesorios], ...(c.equipos.length ? [['Equipos que pone el taller', c.equipos] as [string, Renglon[]]] : []), ['Mano de obra', c.manoObra], ['Otros costos', c.extras]] as [string, Renglon[]][]).map(([s, r]) => <div key={s}><dt>{s}</dt><dd>{pesos(suma(r.map((q) => q.total)))}</dd></div>)}
          <div className="suma"><dt>Costo</dt><dd>{pesos(c.costo)}</dd></div>
        </dl>
        <Ganancia p={p.precios} alCambiar={(x) => poner(() => x)} />
        <Impuestos p={p.precios} alCambiar={(x) => poner(() => x)} />
        <dl><div><dt>Ganancia</dt><dd>{pesos(c.ganancia)}</dd></div>{c.impuesto > 0 && <div><dt>Impuestos</dt><dd>{pesos(c.impuesto)}</dd></div>}<div className="gran-total"><dt>Valor estimado</dt><dd data-total>{pesos(c.total)}</dd></div></dl>
        <p className="nota">Es un valor aproximado, no una oferta definitiva. {textoImpuesto(p.precios.impuesto)}</p>
        {c.conError.length > 0 && <p className="aviso error">Este valor todavía no sirve: hay medidas por corregir en {c.conError.map((n) => `«${n}»`).join(', ')}.</p>}
        {c.sinLamina > 0 && <p className="aviso error">Hay {c.sinLamina} {c.sinLamina === 1 ? 'pieza que no sale' : 'piezas que no salen'} de la lámina y no {c.sinLamina === 1 ? 'está cobrada' : 'están cobradas'}. Mire «Plan de corte».</p>}
        {c.sinPrecio.length > 0 && <div className="aviso"><b>Falta el precio de:</b><ul>{c.sinPrecio.map((s) => <li key={s}>{s}</li>)}</ul>El valor real será mayor.</div>}
      </aside>
    </main>
  );
}

function Grupo({ titulo, filas, alCambiar }: { titulo: string; filas: Renglon[]; alCambiar(r: Renglon): (v: number) => void }) {
  if (!filas.length) return null;
  return (
    <section className="grupo-precios">
      <h3>{titulo} <small>{pesos(suma(filas.map((r) => r.total)))}</small></h3>
      {filas.map((r) => (
        <div key={r.clave} className={`precio${r.muestra ? ' muestra' : ''}`}>
          <span>{cifra(r.cantidad, 2)} {r.unidad === 'global' ? '' : r.unidad.length > 3 && r.cantidad !== 1 ? `${r.unidad}s` : r.unidad}</span>
          <CampoPlata etiqueta={r.nombre} ayuda={r.muestra ? 'Precio de ejemplo' : undefined} valor={r.precio} max={1e10} alCambiar={alCambiar(r)} />
          <output>{pesos(r.total)}</output>
        </div>
      ))}
    </section>
  );
}
