import { useState } from 'react';
import { estadoTaller, faltasDiseno, faltasTaller, contestada, huellaTaller, pendientesTaller, preguntasTaller, queCambio, tomas } from '../motor';
import { fechaHora } from '../planos/formato';
import { cambiar, decir, useProyecto } from '../estado/tienda';
import { descargar, descargarCopia, nombreArchivo } from '../exportar/archivos';
import { fotografiar } from '../tres/escena';
import { Dialogo, Lista, Marca } from './controles';
import { Propuesta } from './Propuesta';
import { Revision } from './Revision';
import { bajarCSV, bajarTaller } from './Corte';

export function Entrega() {
  const p = useProyecto();
  const [ocupado, setOcupado] = useState<'' | 'imagen' | 'taller'>(''), [cual, setCual] = useState('general');
  const vacio = !p.modulos.length, malos = vacio ? [] : faltasDiseno(p);
  const taller = estadoTaller(p), [aprueba, setAprueba] = useState(false);
  const camaras = tomas(p), toma = camaras.find((t) => t.id === cual) ?? camaras[0];
  const hacer = async (que: 'imagen' | 'taller', f: () => Promise<void>) => {
    setOcupado(que);
    try { await f(); } catch (e) { console.error(e); decir('No se pudo hacer la imagen en este equipo.'); }
    setOcupado('');
  };
  const imagen = () => hacer('imagen', async () => {
    const [url] = await fotografiar(p, [toma], 1920, 1200);
    descargar(await (await fetch(url)).blob(), 'image/jpeg', nombreArchivo(p.nombre, '.jpg'));
  });
  return (
    <main className="hoja">
      <h2>Entregar</h2>
      {malos.length > 0 && (
        <div className="aviso error"><b>Antes de entregar, corrija esto en «Diseño»:</b><ul>
          {malos.map((s) => <li key={s}>{s}</li>)}
        </ul></div>
      )}
      <Revision />
      <Propuesta />
      <div className="entregas">
        <section>
          <h3>Lista para el taller</h3>
          <p>Planos, piezas con su código, herrajes, armado y plan de corte. Aparte, las etiquetas y la lista para Excel.</p>
          {taller === 'aprobado' ? <p className="aviso bien">Aprobado para el taller el {fechaHora(p.aprobado!.cuando)}.</p>
            : <p className="aviso">{taller === 'cambio' ? `${queCambio(p)} después de aprobar: apruébelo otra vez.` : 'Todavía no está aprobado para cortar.'} Mientras tanto todo sale marcado como BORRADOR.</p>}
          <span className="acciones">
            {taller !== 'aprobado' && <button className="principal" disabled={vacio} onClick={() => setAprueba(true)}>Aprobar para el taller</button>}
            <button disabled={vacio || !!ocupado} onClick={() => hacer('taller', () => bajarTaller(p, 'taller'))}>{ocupado === 'taller' ? 'Preparando…' : 'PDF para el taller'}</button>
            <button disabled={vacio} onClick={() => void bajarTaller(p, 'etiquetas')}>Etiquetas</button>
            <button disabled={vacio} onClick={() => bajarCSV(p)}>Descargar CSV (Excel)</button>
          </span>
        </section>
        <section>
          <h3>Imagen del diseño</h3>
          <p>La vista en 3D, lista para enviar por WhatsApp.</p>
          <Lista etiqueta="Desde dónde" valor={toma.id} opciones={camaras.map((t) => [t.id, t.nombre] as const)} alCambiar={(v: string) => setCual(v)} />
          <button disabled={vacio || !!ocupado} onClick={imagen}>{ocupado === 'imagen' ? 'Preparando…' : 'Descargar imagen'}</button>
        </section>
        <section>
          <h3>Copia del proyecto</h3>
          <p>Un archivo para guardar aparte o abrir en otro equipo con «Importar proyecto».</p>
          <button onClick={() => descargarCopia(p)}>Guardar copia (JSON)</button>
        </section>
      </div>
      {aprueba && <Aprobar alCerrar={() => setAprueba(false)} />}
      {vacio && <p className="vacio">Agregue al menos un mueble para poder entregar.</p>}
    </main>
  );
}

const DEFINIDO = 'Ya definí en el taller lo que los planos no traen';
const REVISAR = ['Volví a medir el cuarto y coincide', 'Tengo las fichas de los equipos y herrajes que voy a instalar', 'El cliente aprobó el diseño y los colores'];
function Aprobar({ alCerrar }: { alCerrar(): void }) {
  const p = useProyecto(), faltas = faltasTaller(p), pendiente = pendientesTaller(p), marcas = pendiente.length ? [...REVISAR, DEFINIDO] : REVISAR;
  const preguntas = preguntasTaller(p), [ya, setYa] = useState<string[]>([]), [dicho, setDicho] = useState<Record<string, string>>({});
  const decirDe = (k: string, v: string | null) => setDicho(({ [k]: _, ...q }) => (v === null ? q : { ...q, [k]: v }));
  return (
    <Dialogo titulo="Aprobar para el taller" alCerrar={alCerrar}>
      {faltas.length > 0 ? <div className="aviso error"><b>Todavía no se puede. Primero corrija:</b><ul>{faltas.map((s) => <li key={s}>{s}</li>)}</ul></div> : <>
        <p>Desde aquí los documentos salen sin la marca de borrador. La aplicación revisa medidas y cuentas; lo que sigue solo lo puede confirmar usted:</p>
        {pendiente.length > 0 && <div className="aviso"><b>Los planos no traen, porque la aplicación no tiene la regla:</b><ul>{pendiente.map((q) => <li key={q.texto}>{q.texto} <small>({q.codigos.join(', ')})</small></li>)}</ul></div>}
        {preguntas.length > 0 && <div className="preguntas" role="group" aria-label="Confirme en estos muebles"><b>Confirme en estos muebles:</b>{preguntas.map((q) => (q.pide
          ? <label key={q.texto} className="pregunta">{q.texto} <small>({q.codigos.join(', ')})</small><b>{q.pide}</b><span className="entrada"><input aria-label={q.pide} maxLength={200} value={dicho[q.texto] ?? ''} onChange={(e) => decirDe(q.texto, e.target.value)} /></span></label>
          : <Marca key={q.texto} etiqueta={`${q.texto} (${q.codigos.join(', ')})`} valor={q.texto in dicho} alCambiar={(si) => decirDe(q.texto, si ? '' : null)} />))}</div>}
        <div className="marcas">{marcas.map((s) => <Marca key={s} etiqueta={s} valor={ya.includes(s)} alCambiar={(si) => setYa(si ? [...ya, s] : ya.filter((x) => x !== s))} />)}</div>
        <p className="nota">Los muebles de la biblioteca no están certificados: si es la primera vez que arma uno, corte primero uno de prueba. Si después cambia el diseño o la referencia de un herraje, hay que aprobar otra vez.</p>
      </>}
      <div className="botones fin">
        <button onClick={alCerrar}>{faltas.length ? 'Cerrar' : 'Cancelar'}</button>
        {!faltas.length && <button className="principal" disabled={ya.length < marcas.length || preguntas.some((q) => !contestada(q, dicho))} onClick={() => { cambiar((q) => ({ ...q, aprobado: { cuando: new Date().toISOString(), huella: huellaTaller(q), definido: true, ...(preguntas.length ? { respuestas: dicho } : {}) } })); alCerrar(); decir('Quedó aprobado para el taller.'); }}>Aprobar</button>}
      </div>
    </Dialogo>
  );
}
