import * as THREE from 'three';
import { material, sinRH } from '../motor';

const FOTOS = import.meta.glob('../activos/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const fotoDe = (clave: string): string | undefined => material(clave).imagen ?? FOTOS[`../activos/${sinRH(clave)}.jpg`];

const imagenes = new Map<string, Promise<HTMLImageElement | null>>();
function imagen(clave: string): Promise<HTMLImageElement | null> {
  let p = imagenes.get(clave);
  if (!p) {
    p = new Promise((ok) => {
      const url = fotoDe(clave);
      if (!url) { ok(null); return; }
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null); // queda el color liso
      i.src = url;
    });
    imagenes.set(clave, p);
  }
  return p;
}

/** Un material por acabado y por escena. La foto entra apenas carga. */
export class Acabados {
  private porClave = new Map<string, THREE.MeshStandardMaterial>();
  private cargas: Promise<void>[] = [];
  constructor(private alCargar: () => void) {}

  dar(clave: string): THREE.MeshStandardMaterial {
    const ya = this.porClave.get(clave);
    if (ya) return ya;
    const d = clave === 'neutro' ? { color: '#e4e0d6', foto: false } : material(clave);
    const m = new THREE.MeshStandardMaterial({ color: d.color, roughness: clave === 'piedra' ? 0.3 : 0.65 });
    if (clave === 'vidrio') Object.assign(m, { transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });
    this.porClave.set(clave, m);
    if (d.foto) {
      this.cargas.push(imagen(clave).then((i) => {
        if (!i) return;
        const t = new THREE.Texture(i);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
        t.anisotropy = 4;
        t.needsUpdate = true;
        m.map = t;
        m.color.set('#ffffff');
        m.needsUpdate = true;
        this.alCargar();
      }));
    }
    return m;
  }
  async listos() { await Promise.all(this.cargas); }
  soltar() { this.porClave.forEach((m) => { m.map?.dispose(); m.dispose(); }); }
}
