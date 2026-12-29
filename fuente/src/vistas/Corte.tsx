import { useMemo, useState } from 'react';
import {
  armar, cajonesDe, calcularDespiece, claveGiro, codigoPieza, despieceCSV, estadoTaller, material, mm, mecanizados, nombreCantos, pasosArmado, planBloqueado, trabajosDespues, piezasDeModulo, planCorte, porDefinir, sitioPieza, suma, textoCantos, verificarPlan, type Ajustes, type FilaCorte, type Modulo, type Proyecto,
} from '../motor';
import { cambiar, decir, useProyecto } from '../estado/tienda';
import { descargar, nombreArchivo } from '../exportar/archivos';
import { CampoMedida, CampoNumero, Opciones } from './controles';
import { cifra } from '../planos/formato';
import { CajonSeparado, coloresPaso, FiguraPaso, LaminaMueble, LaminaSeparadas, numeroPieza, separadasAparte } from '../planos/Armado';
import { PiezaRecortada } from '../planos/Recorte';
import { PlanoLamina } from '../planos/Taller';

const sello = (p: Proyecto) => (estadoTaller(p) === 'aprobado' ? '' : '-BORRADOR');
export const bajarCSV = (p: Proyecto) => descargar(despieceCSV(p), 'text/csv;charset=utf-8', nombreArchivo(p.nombre, `-lista-de-corte${sello(p)}.csv`));

/** Baja un PDF del taller; dice si algo falló. */
export async function bajarTaller(p: Proyecto, que: 'taller' | 'etiquetas') {
  try {
    const x = await import('../exportar/taller');
    descargar(que === 'taller' ? await x.pdfTaller(p) : x.pdfEtiquetas(p), 'application/pdf', nombreArchivo(p.nombre, `-${que}${sello(p)}.pdf`));
  } catch (e) { console.error(e); decir('No se pudo hacer el PDF. Intente de nuevo.'); }
}

type Ver = 'modulo' | 'total' | 'piezas' | 'plan' | 'armado';
export function Corte() {
  const p = useProyecto();
  const d = useMemo(() => calcularDespiece(p), [p]);
  const [ver, setVer] = useState<Ver>('modulo'), [ocupado, setOcupado] = useState(false);
  const ajuste = (c: Partial<typeof p.ajustes>) => cambiar((q) => ({ ...q, ajustes: { ...q.ajustes, ...c } }));
  const a = p.ajustes;
  if (!p.modulos.length) return <main className="hoja"><p className="vacio">Todavía no hay muebles. Agregue uno en «Diseño» y aquí aparece su lista de corte.</p></main>;
  const fabricados = p.modulos.filter((m) => m.tipo !== 'equipo');
  const conError = d.porModulo.filter((x) => x.avisos.some((q) => q.nivel === 'error'));
  return (
    <main className="hoja">
      <div className="titulo-fila">
        <h2>Lista de corte</h2>
        <Opciones oculta etiqueta="Cómo ver la lista" valor={ver} opciones={[['modulo', 'Por mueble'], ['total', 'Todo junto'], ['piezas', 'Pieza por pieza'], ['plan', 'Plan de corte'], ['armado', 'Planos y armado']] as const} alCambiar={(v: Ver) => setVer(v)} />
        <span className="hueco" />
        <button onClick={() => bajarCSV(p)}>Descargar CSV (Excel)</button>
        <button onClick={() => void bajarTaller(p, 'etiquetas')}>Etiquetas</button>
        <button className="principal" disabled={ocupado} onClick={async () => { setOcupado(true); await bajarTaller(p, 'taller'); setOcupado(false); }}>{ocupado ? 'Preparando…' : 'PDF para el taller'}</button>
      </div>
      <p className="nota">Medidas en milímetros. «Terminado» es la pieza con el canto pegado; «Corte» ya descuenta el canto. La veta corre a lo largo.</p>
      {conError.length > 0 && <p className="aviso error">No corte todavía: hay medidas por corregir en {conError.map((x) => `«${x.modulo.nombre}»`).join(', ')}.</p>}
      {ver === 'total' && <Tabla filas={d.total} conDonde />}
      {ver === 'piezas' && fabricados.map((m) => <PiezaPorPieza key={m.id} m={m} a={a} alGirar={(k, si) => ajuste({ girar: { ...a.girar, [k]: si } })} />)}
      {ver === 'plan' && <Plan p={p} />}
      {ver === 'armado' && fabricados.map((m) => <Armado key={m.id} m={m} />)}
      {ver === 'modulo' && d.porModulo.map((x) => (
        <section key={x.modulo.id} className="mueble-corte">
          <h3><span className="codigo">{x.modulo.codigo}</span> {x.modulo.nombre} <small>{mm(x.modulo.ancho)} × {mm(x.modulo.alto)} × {mm(x.modulo.fondo)} mm</small></h3>
          {x.avisos.map((q) => <p key={q.texto} className={`aviso ${q.nivel}`}>{q.texto}</p>)}
          {x.notas.length > 0 && <ul className="notas">{x.notas.map((s) => <li key={s}>{s}</li>)}</ul>}
          {x.filas.length > 0 && <Tabla filas={x.filas} />}
        </section>
      ))}
      <div className="dos-columnas resumen">
        <section>
          <h2>Material</h2>
          <table><thead><tr><th>Tablero</th><th className="n">Espesor</th><th className="n">Área</th><th className="n">Láminas aprox.</th></tr></thead>
            <tbody>{d.materiales.map((r) => <tr key={r.clave}><td>{r.material}</td><td className="n">{cifra(r.espesor)} mm</td><td className="n">{cifra(r.area, 2)} m²</td><td className="n">{cifra(r.laminas)}</td></tr>)}
              <tr><td>Canto delgado ({cifra(a.cantoCaja, 2)} mm)</td><td /><td className="n">{cifra(d.cantoCaja)} m</td><td /></tr>
              <tr><td>Canto grueso ({cifra(a.cantoFrente, 2)} mm)</td><td /><td className="n">{cifra(d.cantoFrente)} m</td><td /></tr></tbody></table>
          <p className="nota">Estas láminas salen del área más el desperdicio. Las que de verdad se gastan están en «Plan de corte».</p>
          <h3>Lámina y cantos del taller</h3>
          <div className="tres">
            <CampoMedida etiqueta="Largo de lámina" valor={a.laminaLargo} min={500} max={6000} alCambiar={(laminaLargo) => ajuste({ laminaLargo })} />
            <CampoMedida etiqueta="Ancho de lámina" valor={a.laminaAncho} min={500} max={6000} alCambiar={(laminaAncho) => ajuste({ laminaAncho })} />
            <CampoMedida etiqueta="Refilado, los dos lados" valor={a.refilado} min={0} max={200} paso={5} alCambiar={(refilado) => ajuste({ refilado })} />
            <CampoNumero etiqueta="Corte de la sierra" unidad="mm" valor={a.sierra} min={0} max={20} paso={0.5} alCambiar={(sierra) => ajuste({ sierra })} />
            <CampoNumero etiqueta="Canto delgado" unidad="mm" valor={a.cantoCaja} min={0} max={5} paso={0.05} alCambiar={(cantoCaja) => ajuste({ cantoCaja })} />
            <CampoNumero etiqueta="Canto grueso" unidad="mm" valor={a.cantoFrente} min={0} max={5} paso={0.5} alCambiar={(cantoFrente) => ajuste({ cantoFrente })} />
            <CampoNumero etiqueta="Desperdicio" unidad="%" valor={a.desperdicio} min={0} max={100} alCambiar={(desperdicio) => ajuste({ desperdicio })} />
          </div>
        </section>
        <section>
          <h2>Herrajes y accesorios</h2>
          <table><thead><tr><th>Qué</th><th className="n">Cantidad</th></tr></thead>
            <tbody>{d.accesorios.map((x) => <tr key={x.nombre}><td>{x.nombre}</td><td className="n">{cifra(x.cantidad, 2)} {x.unidad}</td></tr>)}</tbody></table>
          <p className="nota">Tornillos y pegante no están en la cuenta.</p>
        </section>
      </div>
    </main>
  );
}

function Tabla({ filas, conDonde }: { filas: FilaCorte[]; conDonde?: boolean }) {
  return (
    <div className="desliza" tabIndex={0} role="region" aria-label="Tabla de piezas">
      <table>
        <thead><tr><th>Pieza</th><th className="n">Cant.</th><th className="n">Largo terminado</th><th className="n">Ancho terminado</th><th className="n">Espesor</th><th>Material</th><th>Veta</th><th>Canto</th><th className="n">Corte</th><th>Códigos</th>{conDonde && <th>Va en</th>}</tr></thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i} className={f.aviso || f.sinHacer ? 'mal' : ''}>
              <td>{f.nombre}{f.aviso && <small className="rojo">{f.aviso}</small>}{f.sinHacer?.map((s) => <small key={s} className="rojo">No cortar: lleva {s}, sin resolver.</small>)}{f.recortes?.map((s) => <small key={s} data-recorte-fila="">{s}. Se hace después de cortar el rectángulo.</small>)}</td><td className="n"><b>{f.cantidad}</b></td><td className="n">{mm(f.largo)}</td><td className="n">{mm(f.ancho)}</td><td className="n">{mm(f.espesor)}</td>
              <td>{f.material}</td><td>{f.veta}</td><td>{textoCantos(f.cantos)}</td><td className="n">{mm(f.corteLargo)} × {mm(f.corteAncho)}</td><td className="codigos">{f.codigos.join(' ')}</td>
              {conDonde && <td>{f.donde.map((q) => `${q.modulo} (${q.cantidad})`).join(', ')}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PiezaPorPieza({ m, a, alGirar }: { m: Modulo; a: Ajustes; alGirar(clave: string, si: boolean): void }) {
  const l = piezasDeModulo(m, a);
  return (
    <section className="mueble-corte">
      <h3><span className="codigo">{m.codigo}</span> {m.nombre}</h3>
      <div className="desliza" tabIndex={0} role="region" aria-label={`Piezas de ${m.nombre}`}><table>
        <thead><tr><th>Código</th><th>Pieza</th><th className="n">Terminada</th><th className="n">Corte</th><th className="n">Espesor</th><th>Material</th><th>Canto en</th><th>Se puede girar en la lámina</th></tr></thead>
        <tbody>{l.map((q) => (
          <tr key={q.codigo}><td><b>{q.codigo}</b></td><td>{q.pieza.nombre}{q.pieza.sinHacer?.map((s) => <small key={s} className="rojo"><br />No cortar: lleva {s}.</small>)}{q.pieza.recortes?.map((r) => <small key={r.id}><br />{r.clave}: {r.texto}.</small>)}</td><td className="n">{mm(q.pieza.largo)} × {mm(q.pieza.ancho)}</td><td className="n">{mm(q.corteLargo)} × {mm(q.corteAncho)}</td><td className="n">{mm(q.pieza.espesor)}</td>
            <td>{material(q.pieza.material).nombre}</td><td>{nombreCantos(q.pieza, m)}</td>
            <td><label className="marca"><input type="checkbox" checked={q.gira} aria-label={`Girar ${q.codigo}`} onChange={(e) => alGirar(claveGiro(m.id, q.pieza), e.target.checked)} />{q.gira ? 'Sí' : 'No'}{q.gira && material(q.pieza.material).veta ? ' (la veta puede quedar atravesada)' : ''}</label></td></tr>
        ))}</tbody>
      </table></div>
      <p className="nota">El permiso de girar vale para todas las piezas con ese nombre en este mueble.</p>
    </section>
  );
}

function Plan({ p }: { p: Proyecto }) {
  const plan = planCorte(p), mal = useMemo(() => verificarPlan(p, plan), [p, plan]), a = p.ajustes;
  const n = suma(plan.map((g) => suma(g.hojas.map((h) => h.puestas.length)))), bloqueo = planBloqueado(p), recortadas = trabajosDespues(plan).length > 0, conDiagonal = trabajosDespues(plan).some((q) => q.clave.startsWith('D'));
  if (bloqueo.length) return <div className="aviso error" role="alert" data-plan="bloqueado"><b>No hay plan de corte. Corrija esto primero:</b><ul>{bloqueo.map((s) => <li key={s}>{s}</li>)}</ul></div>;
  return (
    <>
      <p className="nota">Lámina de {mm(a.laminaLargo)} × {mm(a.laminaAncho)}, {mm(a.refilado / 2)} de refilado por lado y {mm(a.sierra)} de sierra. Todos los cortes van de lado a lado. En amarillo, las piezas giradas.</p>
      {mal.length ? <div className="aviso error" role="alert"><b>No use este plan: no coincide con la lista de corte.</b><ul>{mal.map((s) => <li key={s}>{s}</li>)}</ul></div>
        : <p className="aviso bien" data-plan="bien">Revisado contra la lista de corte: {n} {n === 1 ? 'pieza acomodada' : 'piezas acomodadas'}, cada una una sola vez y con su medida.</p>}
      {recortadas && <div className="aviso" data-despues=""><p>Las piezas con {conDiagonal ? 'recorte o diagonal' : 'recorte'} se cortan primero como un rectángulo completo. Lo que está a rayas se quita después; ese pedazo no se cuenta como retal.</p><ul>{trabajosDespues(plan).map((q) => <li key={q.codigo + q.clave}><b>{q.codigo} {q.clave}:</b> {q.texto}</li>)}</ul></div>}
      {plan.map((g) => {
        const total = g.piezas + g.retales + g.perdido;
        return (
          <section key={g.clave} data-material={g.clave}>
            <h3>{g.material} de {mm(g.espesor)} mm: {g.hojas.length} {g.hojas.length === 1 ? 'lámina' : 'láminas'}</h3>
            {total > 0 && <p className="nota">Piezas {cifra(g.piezas, 2)} m² ({Math.round((100 * g.piezas) / total)} %) · retales que sirven {cifra(g.retales, 2)} m² · se pierden {cifra(g.perdido, 2)} m².{!!g.quitado && ` De las piezas se quitan después ${cifra(g.quitado, 3)} m², que no son retal.`}</p>}
            {g.fuera.map((q) => <p key={q.codigo} className="aviso error">{q.codigo} ({q.pieza.nombre}, {mm(q.corteLargo)} × {mm(q.corteAncho)}) no sale de esta lámina.</p>)}
            <div className="laminas">{g.hojas.map((h, i) => <figure key={i}><PlanoLamina hoja={h} a={a} titulo={`${g.material}, lámina ${i + 1}`} /><figcaption>Lámina {i + 1} de {g.hojas.length} · se usa el {Math.round(h.aprovechado * 100)} %</figcaption></figure>)}</div>
          </section>
        );
      })}
    </>
  );
}

/** Lo mismo que la carpeta en PDF: vistas, piezas separadas y una figura por paso. */
function Armado({ m }: { m: Modulo }) {
  const pasos = pasosArmado(m), piezas = armar(m).piezas, falta = porDefinir(m), mec = mecanizados(m), hayCajon = cajonesDe(m, piezas).length > 0;
  return (
    <section className="mueble-corte">
      <h3><span className="codigo">{m.codigo}</span> {m.nombre} <small>{mm(m.ancho)} × {mm(m.alto)} × {mm(m.fondo)} mm</small></h3>
      <div className="plano-armado"><LaminaMueble m={m} /></div>
      {separadasAparte(m) && <div className="plano-armado"><LaminaSeparadas m={m} /></div>}
      {piezas.filter((q) => q.recortes).map((q) => <div key={q.id} className="plano-recorte"><PiezaRecortada p={q} codigo={codigoPieza(m, q)} /></div>)}
      {hayCajon && <div className="plano-cajon"><CajonSeparado m={m} /></div>}
      {mec.map((q) => <p key={q.texto} className="nota">{q.texto} {q.codigos.length > 0 && `Piezas: ${q.codigos.join(', ')}.`}</p>)}
      <ol className="pasos-armado">{pasos.map((q, i) => { const color = coloresPaso(m, q.piezas, q.cajon === 'suelto'); return (
        <li key={q.titulo}><FiguraPaso m={m} i={i} /><div><b>Paso {i + 1} de {pasos.length}: {q.titulo}</b><p>{q.texto}</p>
          <ul>{q.piezas.filter((p) => !p.fueraDeCorte).map((p) => <li key={p.id}><i style={{ background: color.get(p) }}>{numeroPieza(m, p)}</i>{codigoPieza(m, p)} {[p.nombre, sitioPieza(p, m, piezas)].filter(Boolean).join(', ')} · {mm(p.largo)} × {mm(p.ancho)}</li>)}{q.detalles.map((s) => <li key={s}>{s}</li>)}</ul>
          {q.herrajes.length > 0 && <small>Herrajes: {q.herrajes.join(', ')}</small>}</div></li>); })}</ol>
      {falta.length > 0 && <div className="aviso"><b>Falta definir en el taller:</b><ul>{falta.map((s) => <li key={s}>{s}</li>)}</ul></div>}
    </section>
  );
}
