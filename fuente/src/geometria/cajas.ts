// Geometría pura: cajas alineadas con los ejes. No sabe de muebles.
export interface Caja3D { x: number; y: number; z: number; dx: number; dy: number; dz: number }

export const seCruzan = (a: Caja3D, b: Caja3D, tol: number) =>
  a.x + a.dx - b.x > tol && b.x + b.dx - a.x > tol &&
  a.y + a.dy - b.y > tol && b.y + b.dy - a.y > tol &&
  a.z + a.dz - b.z > tol && b.z + b.dz - a.z > tol;
