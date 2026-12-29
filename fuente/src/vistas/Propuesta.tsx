import { useState } from 'react';
import { CONDICIONES_EJEMPLO, faltasPropuesta, planosCliente, planosElegidos, TALLER_VACIO, tomas, type Propuesta as Datos, type Taller } from '../motor';
import { guardarTaller, tallerGuardado } from '../estado/guardado';
import { cambiar, decir, useProyecto } from '../estado/tienda';
import { descargar, nombreArchivo } from '../exportar/archivos';
import { CampoNumero, CampoTexto, Marca } from './controles';
import { DatosTaller, LogoTaller } from './DatosTaller';

/** Todo lo que lleva la propuesta comercial, y el botón que la hace. */
export function Propuesta() {
  const p = useProyecto();
  const q = p.propuesta, taller = p.taller ?? tallerGuardado() ?? TALLER_VACIO;
  const [ocupado, setOcupado] = useState(false);
  const vacio = !p.modulos.length;
  const poner = (c: Partial<Datos>) => cambiar((o) => ({ ...o, propuesta: { ...o.propuesta, ...c } }));
  const empresa = (c: Partial<Taller>) => {
    const n = { ...taller, ...c };
    cambiar((o) => ({ ...o, taller: n }));
    if (!guardarTaller(n)) decir('Los datos quedaron en este proyecto, pero no hay espacio para recordarlos en otros.');
  };
  const listo = { ...p, taller }, faltan = vacio ? [] : faltasPropuesta(listo);
  const planos = planosElegidos(p);
  const alternar = (l: string[], id: string, si: boolean) => (si ? [...l, id] : l.filter((x) => x !== id));
  const hacer = async () => {
    setOcupado(true);
    try {
      const { crearPDF } = await import('../exportar/pdf');
      const r = await crearPDF(listo);
      descargar(r.archivo, 'application/pdf', nombreArchivo(p.nombre, r.borrador ? '-propuesta-BORRADOR.pdf' : '-propuesta.pdf'));
      if (r.sin3D) decir('Este equipo no pudo hacer las imágenes en 3D: la propuesta salió con los planos, que tienen las mismas medidas.');
    } catch (e) { console.error(e); decir('No se pudo hacer el PDF. Intente de nuevo.'); }
    setOcupado(false);
  };
  return (
    <section className="propuesta">
      <h3>Propuesta para el cliente</h3>
      <div className="columnas">
        <div>
          <h4>Su taller</h4>
          <LogoTaller taller={taller} alCambiar={empresa} />
          <DatosTaller taller={taller} alCambiar={empresa} />
          <p className="nota">Se recuerdan para los próximos proyectos en este equipo.</p>
        </div>
        <div>
          <h4>Texto</h4>
          <CampoTexto etiqueta="Presentación" varias max={1200} valor={q.presentacion} pista="Ej.: Según lo conversado, le proponemos…" alCambiar={(presentacion) => poner({ presentacion })} />
          <CampoTexto etiqueta="Condiciones" varias max={2000} valor={q.condiciones} pista="Forma de pago, tiempo de entrega, qué incluye y qué no" alCambiar={(condiciones) => poner({ condiciones })} />
          {!q.condiciones && <button onClick={() => poner({ condiciones: CONDICIONES_EJEMPLO })}>Poner unas de ejemplo para cambiarlas</button>}
          {q.condiciones.includes('__') && <p className="aviso">En las condiciones quedó un espacio «__» por llenar.</p>}
          <CampoNumero etiqueta="La propuesta vale por" unidad="días" entero min={1} max={365} valor={q.validez} alCambiar={(validez) => poner({ validez })} />
        </div>
        <div>
          <h4>Imágenes del diseño</h4>
          <p className="nota">Salen del modelo en 3D, con sus medidas y colores. Para otra, guárdela con «Guardar vista» en «Diseño». Si no marca ninguna, la portada lleva el dibujo de frente.</p>
          <div className="marcas" role="group" aria-label="Imágenes de la propuesta">{tomas(p).map((t) => <Marca key={t.id} etiqueta={t.nombre} valor={q.imagenes.includes(t.id)} alCambiar={(si) => poner({ imagenes: alternar(q.imagenes, t.id, si) })} />)}</div>
          <h4>Planos</h4>
          <div className="marcas" role="group" aria-label="Planos de la propuesta">{planosCliente(p).map((t) => <Marca key={t.id} etiqueta={t.nombre} valor={planos.includes(t.id)} alCambiar={(si) => poner({ planos: alternar(planos, t.id, si) })} />)}</div>
        </div>
      </div>
      <div className="fila-final">
        <Marca etiqueta="Mostrar el valor" valor={q.precio} alCambiar={(precio) => poner({ precio })} />
        <Marca etiqueta="Mostrar medidas y detalles técnicos" valor={q.tecnico} alCambiar={(tecnico) => poner({ tecnico })} />
        <button className="principal" disabled={vacio || ocupado} onClick={hacer}>{ocupado ? 'Preparando…' : faltan.length ? 'Descargar borrador' : 'Descargar propuesta'}</button>
      </div>
      {faltan.length > 0 && <div className="aviso"><b>Le falta para estar completa:</b><ul>{faltan.map((s) => <li key={s}>{s}</li>)}</ul>Mientras tanto sale marcada como BORRADOR.</div>}
    </section>
  );
}
