// Lo que se está escribiendo y todavía no ha entrado al proyecto.
// Sin esto, la barra diría «Guardado» con texto en la pantalla que nadie guardó.
import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';

const vivos = new Set<() => void>();
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

/** Mete al proyecto todo lo que esté a medio escribir. Lo que no sirve se queda afuera. */
export const aplicarBorradores = () => [...vivos].forEach((f) => f());
export const useEscribiendo = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => vivos.size > 0);

/** Lo que se escribe de corrido en una casilla se deshace de una vez. */
let union: object | null = null;
export const unionActual = () => union;
export function unidos(quien: object, f: () => void) { union = quien; try { f(); } finally { union = null; } }

/** Mientras `hay` sea cierto, `aplicar` se llama al cerrar, al recargar y si la casilla desaparece. */
export function useBorrador(hay: boolean, aplicar: () => void) {
  const ultimo = useRef(aplicar);
  ultimo.current = aplicar;
  useLayoutEffect(() => {
    if (!hay) return;
    const f = () => ultimo.current();
    vivos.add(f); avisar();
    let quitado = false;
    return () => { if (quitado) return; quitado = true; vivos.delete(f); f(); avisar(); };
  }, [hay]);
}
