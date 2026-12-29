export const red1 = (v: number) => Math.round(v * 10) / 10;
export const suma = (v: number[]) => v.reduce((a, b) => a + b, 0);
/** Un número para leer: coma decimal, sin ceros de más. */
export const mm = (v: number) => String(red1(v)).replace('.', ',');
export const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
export const copiar = <T>(v: T): T => structuredClone(v);
