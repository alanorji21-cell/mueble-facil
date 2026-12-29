import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { mm } from '../motor';
import { unidos, useBorrador } from '../estado/borradores';
import { useEstado } from '../estado/tienda';
import { leerNumero, medida } from '../planos/formato';

interface PropsNumero { etiqueta: string; valor: number; min?: number; max?: number; paso?: number; ayuda?: string; unidad?: string; entero?: boolean; alCambiar(v: number): void }

/**
 * Un número que solo se aplica si es válido; si no, dice por qué. El mensaje
 * se quita al escribir y no al salir: si se quitara al salir, movería el botón
 * que se está tocando y el clic se perdería.
 */
function Numero({ etiqueta, valor, min = 0, max = 1e9, paso = 1, ayuda, unidad, entero, alCambiar, ver, leer }: PropsNumero & { ver(v: number): string; leer(s: string): number | null }) {
  const id = useId();
  const [texto, setTexto] = useState<string | null>(null);
  const [mal, setMal] = useState('');
  useEffect(() => { setMal(''); }, [valor]);
  const aplicar = (s: string) => {
    const v = leer(s);
    setTexto(null);
    if (v === null || v < min - 1e-6 || v > max + 1e-6 || (entero && !Number.isInteger(v))) {
      const rango = max < 1e8 ? `Va de ${ver(min)} a ${ver(max)}${unidad ? ` ${unidad}` : ''}.` : `Debe ser ${ver(min)} o más.`;
      setMal(`«${s.trim() || 'vacío'}» no sirve. ${rango} Sigue en ${ver(valor)}.`);
      return;
    }
    setMal('');
    if (Math.abs(v - valor) > 1e-6) alCambiar(v);
  };
  // si la página se cierra con la medida escrita y sirve, entra; si no sirve, queda la de antes
  useBorrador(texto !== null, () => {
    const v = texto === null ? null : leer(texto);
    if (v !== null && v >= min - 1e-6 && v <= max + 1e-6 && (!entero || Number.isInteger(v)) && Math.abs(v - valor) > 1e-6) alCambiar(v);
  });
  const tecla = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { aplicar(e.currentTarget.value); e.currentTarget.select(); }
    if (e.key === 'Escape') { setTexto(null); setMal(''); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const v = Math.min(max, Math.max(min, (leer(e.currentTarget.value) ?? valor) + (e.key === 'ArrowUp' ? paso : -paso)));
      setTexto(null); setMal('');
      if (v !== valor) alCambiar(v);
    }
  };
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <span className={`entrada${mal ? ' mal' : ''}`}>
        <input id={id} inputMode="decimal" autoComplete="off" value={texto ?? ver(valor)} aria-invalid={!!mal} aria-describedby={mal || ayuda ? `${id}-a` : undefined}
          onFocus={(e) => e.currentTarget.select()} onChange={(e) => { setTexto(e.target.value); setMal(''); }} onKeyDown={tecla}
          onBlur={(e) => { if (texto !== null) aplicar(e.currentTarget.value); }} />
        {unidad && <span className="unidad">{unidad}</span>}
      </span>
      {(mal || ayuda) && <small id={`${id}-a`} className={mal ? 'rojo' : ''} role={mal ? 'alert' : undefined}>{mal || ayuda}</small>}
    </div>
  );
}

/** Medida: por dentro en milímetros, en pantalla en la unidad elegida. */
export function CampoMedida(p: Omit<PropsNumero, 'unidad'>) {
  const u = useEstado((e) => e.unidad);
  const k = u === 'cm' ? 10 : 1;
  return <Numero paso={10} {...p} unidad={u} ver={(v) => medida(v, u)} leer={(s) => { const v = leerNumero(s); return v === null ? null : Math.round(v * k * 100) / 100; }} />;
}
/** Una medida que puede faltar: vacía quiere decir «no la sé todavía», no cero. */
export function CampoFicha({ etiqueta, valor, max, alCambiar }: { etiqueta: string; valor: number | null; max: number; alCambiar(v: number | null): void }) {
  const u = useEstado((e) => e.unidad), id = useId(), [t, setT] = useState<string | null>(null), [mal, setMal] = useState('');
  const aplicar = () => {
    if (t === null) return;
    const v = t.trim() ? leerNumero(t) : null, n = v === null ? null : Math.round(v * (u === 'cm' ? 10 : 1) * 100) / 100;
    setT(null);
    if (t.trim() && (n === null || n < 0 || n > max)) { setMal(`«${t.trim()}» no sirve. Va de 0 a ${medida(max, u)}.`); return; }
    setMal(''); if (n !== valor) alCambiar(n);
  };
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <span className={`entrada${mal ? ' mal' : ''}`}><input id={id} inputMode="decimal" autoComplete="off" placeholder="Falta" value={t ?? (valor === null ? '' : medida(valor, u))} onChange={(e) => { setT(e.target.value); setMal(''); }} onKeyDown={(e) => { if (e.key === 'Enter') aplicar(); }} onBlur={aplicar} /><span className="unidad">{u}</span></span>
      {mal && <small className="rojo" role="alert">{mal}</small>}
    </div>
  );
}
/** Una medida que entra como se escribe: si no cuadra, lo dice el mueble con sus razones. Vacía: falta. */
export function CampoLibre({ etiqueta, valor, unidad, ayuda, alCambiar }: { etiqueta: string; valor: number | null; unidad?: '%'; ayuda?: string; alCambiar(v: number | null): void }) {
  const u = useEstado((e) => e.unidad), id = useId(), [t, setT] = useState<string | null>(null), [mal, setMal] = useState('');
  const k = !unidad && u === 'cm' ? 10 : 1, ver = (v: number) => (unidad ? mm(v) : medida(v, u)), leer = (s: string) => { const v = leerNumero(s); return v === null ? null : Math.round(v * k * 100) / 100; };
  const aplicar = () => {
    if (t === null) return;
    const v = t.trim() ? leer(t) : null;
    setT(null);
    if (t.trim() && v === null) { setMal(`«${t.trim()}» no es un número. ${valor === null ? 'Sigue faltando' : `Sigue en ${ver(valor)}`}.`); return; }
    setMal(''); if (v !== valor) alCambiar(v);
  };
  useBorrador(t !== null, aplicar);
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <span className={`entrada${mal ? ' mal' : ''}`}><input id={id} inputMode="text" autoComplete="off" placeholder="Falta" value={t ?? (valor === null ? '' : ver(valor))} aria-describedby={mal || ayuda ? `${id}-a` : undefined} onFocus={(e) => e.currentTarget.select()} onChange={(e) => { setT(e.target.value); setMal(''); }} onKeyDown={(e) => { if (e.key === 'Enter') aplicar(); if (e.key === 'Escape') setT(null); }} onBlur={aplicar} /><span className="unidad">{unidad ?? u}</span></span>
      {(mal || ayuda) && <small id={`${id}-a`} className={mal ? 'rojo' : ''} role={mal ? 'alert' : undefined}>{mal || ayuda}</small>}
    </div>
  );
}
export const CampoNumero = (p: PropsNumero) => <Numero {...p} ver={mm} leer={leerNumero} />;
export const CampoPlata = (p: Omit<PropsNumero, 'unidad'>) =>
  <Numero paso={1000} {...p} unidad="$" ver={(v) => new Intl.NumberFormat('es-CO').format(v)} leer={leerNumero} />;

/** Texto que entra al proyecto mientras se escribe, sin llenar la lista de «Deshacer». */
export function useTexto(valor: string, alCambiar: (v: string) => void) {
  const [t, poner] = useState<string | null>(null);
  const racha = useRef<object>({}), puesto = useRef<string | null>(null);
  const hay = t !== null && t !== puesto.current && t !== valor;
  const aplicar = () => { if (t === null || t === puesto.current || t === valor) return; puesto.current = t; unidos(racha.current, () => alCambiar(t)); };
  useBorrador(hay, aplicar);
  useEffect(() => { if (!hay) return; const r = setTimeout(aplicar, 400); return () => clearTimeout(r); });
  return {
    t,
    setT(v: string) { if (t === null) { racha.current = {}; puesto.current = null; } poner(v); },
    cerrar() { aplicar(); poner(null); },
  };
}

export function CampoTexto({ etiqueta, valor, alCambiar, tipo = 'text', varias, pista, foco, max = 200 }: { etiqueta: string; valor: string; alCambiar(v: string): void; tipo?: string; varias?: boolean; pista?: string; foco?: boolean; max?: number }) {
  const id = useId();
  const { t, setT, cerrar } = useTexto(valor, alCambiar);
  const comun = { id, value: t ?? valor, placeholder: pista, maxLength: max, autoFocus: foco, onChange: (e: { target: { value: string } }) => setT(e.target.value), onBlur: cerrar };
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <span className="entrada">{varias ? <textarea rows={3} {...comun} /> : <input type={tipo} {...comun} onKeyDown={(e) => { if (e.key === 'Enter') cerrar(); }} />}</span>
    </div>
  );
}

export function Pasos({ etiqueta, valor, min = 0, max, alCambiar }: { etiqueta: string; valor: number; min?: number; max: number; alCambiar(v: number): void }) {
  return (
    <div className="campo fila" role="group" aria-label={etiqueta}>
      <span className="etiqueta">{etiqueta}</span>
      <span className="pasos">
        <button type="button" aria-label={`Quitar: ${etiqueta}`} disabled={valor <= min} onClick={() => alCambiar(valor - 1)}>−</button>
        <output>{valor}</output>
        <button type="button" aria-label={`Agregar: ${etiqueta}`} disabled={valor >= max} onClick={() => alCambiar(valor + 1)}>+</button>
      </span>
    </div>
  );
}

export function Opciones<T extends string | number>({ etiqueta, valor, opciones, alCambiar, oculta }: { etiqueta: string; valor: T; opciones: readonly (readonly [T, string])[]; alCambiar(v: T): void; oculta?: boolean }) {
  return (
    <div className="campo" role="group" aria-label={etiqueta}>
      {!oculta && <span className="etiqueta">{etiqueta}</span>}
      <span className="opciones">
        {opciones.map(([v, s]) => <button type="button" key={String(v)} aria-pressed={v === valor} onClick={() => { if (v !== valor) alCambiar(v); }}>{s}</button>)}
      </span>
    </div>
  );
}

export function Lista<T extends string | number>({ etiqueta, valor, opciones, alCambiar, ayuda }: { etiqueta: string; valor: T; opciones: readonly (readonly [T, string])[]; alCambiar(v: T): void; ayuda?: string }) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <span className="entrada"><select id={id} value={String(valor)} onChange={(e) => alCambiar(opciones.find(([v]) => String(v) === e.target.value)![0])}>
        {opciones.map(([v, s]) => <option key={String(v)} value={String(v)}>{s}</option>)}
      </select></span>
      {ayuda && <small>{ayuda}</small>}
    </div>
  );
}

export function Marca({ etiqueta, valor, alCambiar }: { etiqueta: string; valor: boolean; alCambiar(v: boolean): void }) {
  return <label className="marca"><input type="checkbox" checked={valor} onChange={(e) => alCambiar(e.target.checked)} />{etiqueta}</label>;
}

export function Dialogo({ titulo, children, alCerrar }: { titulo: string; children: ReactNode; alCerrar(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); alCerrar(); }} onMouseDown={(e) => { if (e.target === ref.current) alCerrar(); }}>
      <div className="dialogo"><h2 id={id}>{titulo}</h2>{children}</div>
    </dialog>
  );
}

const TRAZOS = {
  atras: 'M14 5l-7 7 7 7', deshacer: 'M9 7L4 12l5 5M4 12h10a5 5 0 010 10h-2', rehacer: 'M15 7l5 5-5 5M20 12H10a5 5 0 000 10h2',
  duplicar: 'M9 9h11v11H9zM5 15H4V4h11v1', borrar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', girar: 'M20 12a8 8 0 11-3-6.2M20 3v5h-5',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6', cerrar: 'M6 6l12 12M18 6L6 18', abrir: 'M4 20V6h6l2 3h8v11z',
} as const;
export const Icono = ({ de }: { de: keyof typeof TRAZOS }) =>
  <svg className="icono" viewBox="0 0 24 24" aria-hidden="true"><path d={TRAZOS[de]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
