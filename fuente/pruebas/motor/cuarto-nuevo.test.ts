import { expect, it } from 'vitest';
import { ambienteNuevo, nuevaAbertura, nuevoObstaculo, nuevoPunto, revisarCuarto, type Esquina } from '../../src/motor';

it.each([null, 'fondo-izquierda', 'fondo-derecha', 'entrada-derecha', 'entrada-izquierda'] as (Esquina | null)[])('lo que se agrega nace bien puesto (%s)', (esquina) => {
  const a = ambienteNuevo({ ancho: 3000, fondo: 2800, alto: 2400, entrante: esquina && { esquina, ancho: 1000, fondo: 900 } });
  for (const t of ['puerta', 'ventana', 'puerta', 'ventana'] as const) a.aberturas.push(nuevaAbertura(a, t));
  for (const t of ['columna', 'viga', 'otro', 'columna'] as const) a.obstaculos.push(nuevoObstaculo(a, t));
  for (const t of ['electricidad', 'agua', 'desague'] as const) a.puntos.push(nuevoPunto(a, t));
  expect(revisarCuarto(a)).toEqual([]);
  expect(new Set(a.obstaculos.map((o) => o.nombre)).size).toBe(4);
});
