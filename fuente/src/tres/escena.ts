// El cuarto en 3D. No calcula medidas: dibuja las piezas que entrega el motor.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { armar, cajaMundo, contorno, contornoPieza, dibujoEquipo, fondoTotal, huella, mm, paredDe, paredes, puntoEnPared, type Modulo, type Pieza, type Proyecto, type Toma, type VistaGuardada, vistaDesde } from '../motor';
import { Acabados } from './texturas';

export type Frentes = 'cerrados' | 'abiertos' | 'ocultos';
export interface OpcionesVista { seleccion: string | null; medidas: boolean; materiales: boolean; frentes: Frentes; presentacion: boolean; enCm: boolean }
export interface Eventos { alTocar(id: string | null): void; alEmpezar(id: string): void; alMover(id: string, x: number, z: number): void; alSoltar(): void }

/** De 0, cerrado, a 1, abierto. */
type Movil = (t: number) => void;
interface Nodo { clave: string; grupo: THREE.Group; moviles: Movil[]; frentes: THREE.Object3D[] }

const FOTO_MM = 900; // cuánto mide en la realidad el ancho de cada foto de lámina

/** La pieza con sus recortes: el borde de su cara, llevado al grueso del tablero. */
export function geometriaRecortada(p: Pieza): THREE.BufferGeometry {
  const q = contornoPieza(p)!, c = p.caja, n = q.cara, medio = { x: c.x + c.dx / 2, y: c.y + c.dy / 2, z: c.z + c.dz / 2 };
  const puntos = q.lineas.map((l) => l.map(([a, b]) => new THREE.Vector2(a - medio[q.a], b - medio[q.b])));
  const formas = puntos.filter((l) => THREE.ShapeUtils.area(l) > 0).map((l) => new THREE.Shape(l));
  // los huecos vienen en el otro sentido: van en el pedazo que los contiene, y siempre hay uno solo
  puntos.filter((l) => THREE.ShapeUtils.area(l) < 0).forEach((l) => formas[0]?.holes.push(new THREE.Path(l)));
  const g = new THREE.ExtrudeGeometry(formas, { depth: c[`d${n}`], bevelEnabled: false }).toNonIndexed(), pos = g.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2), v = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < pos.count; i++) { v[q.a] = pos.getX(i); v[q.b] = pos.getY(i); v[n] = pos.getZ(i) - c[`d${n}`] / 2; pos.setXYZ(i, v.x, v.y, v.z); }
  // si al cambiar de ejes la pieza quedó al revés, se voltean los triángulos
  const vuelta = new THREE.Vector3(q.a === 'x' ? 1 : 0, q.a === 'y' ? 1 : 0, q.a === 'z' ? 1 : 0).cross(new THREE.Vector3(q.b === 'x' ? 1 : 0, q.b === 'y' ? 1 : 0, q.b === 'z' ? 1 : 0))[n] < 0;
  if (vuelta) for (let i = 0; i < pos.count; i += 3) { const [x, y, z] = [pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1)]; pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2)); pos.setXYZ(i + 2, x, y, z); }
  g.computeVertexNormals();
  const otro = p.eje === q.a ? q.b : q.a;
  for (let i = 0; i < pos.count; i++) { const w = { x: pos.getX(i), y: pos.getY(i), z: pos.getZ(i) }; uv[2 * i] = (w[otro] + w[n]) / FOTO_MM; uv[2 * i + 1] = w[p.eje] / (FOTO_MM * 1.115); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function geometriaPieza(p: Pieza): THREE.BufferGeometry {
  if (p.recortes?.length) return geometriaRecortada(p);
  const { dx, dy, dz } = p.caja;
  const g = new THREE.BoxGeometry(dx, dy, dz);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  let azar = 0;
  for (const c of p.id + Math.round(dx + dy)) azar = (azar * 31 + c.charCodeAt(0)) % 997;
  const ou = azar / 997, ov = (azar * 7 % 997) / 997;
  const ejes: [('x' | 'y' | 'z'), ('x' | 'y' | 'z')][] = [['z', 'y'], ['z', 'y'], ['x', 'z'], ['x', 'z'], ['x', 'y'], ['x', 'y']];
  const d = { x: dx, y: dy, z: dz };
  for (let cara = 0; cara < 6; cara++) {
    const [eu, ev] = ejes[cara];
    for (let k = cara * 4; k < cara * 4 + 4; k++) {
      const u = uv.getX(k) * d[eu], v = uv.getY(k) * d[ev];
      // en la foto la veta va de abajo a arriba
      const [a, b] = p.eje === eu ? [v, u] : [u, v];
      uv.setXY(k, a / FOTO_MM + ou, b / (FOTO_MM * 1.115) + ov);
    }
  }
  return g;
}

export class Escena {
  readonly lienzo: HTMLCanvasElement;
  private r: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(38, 1, 50, 60000);
  private control: OrbitControls;
  private acabados = new Acabados(() => this.pedir());
  private lineas = new THREE.LineBasicMaterial({ color: '#2b2620', transparent: true, opacity: 0.35 });
  private metal = new THREE.MeshStandardMaterial({ color: '#3a3a3c', metalness: 0.7, roughness: 0.35 });
  private cromo = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.9, roughness: 0.25 });
  private piso = new THREE.MeshStandardMaterial({ color: '#cfc8bb', roughness: 0.9 });
  private muro = new THREE.MeshStandardMaterial({ color: '#f1eee7', roughness: 1, emissive: '#f1eee7', emissiveIntensity: 0.22 });
  private hoja = new THREE.MeshStandardMaterial({ color: '#c9b99d', roughness: 0.8 });
  private vidrio = new THREE.MeshStandardMaterial({ color: '#cfe4ee', roughness: 0.2, emissive: '#cfe4ee', emissiveIntensity: 0.45 });
  private marco = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  private obstaculo = new THREE.MeshStandardMaterial({ color: '#dcd8cf', roughness: 1 });
  private puntos = { electricidad: new THREE.MeshBasicMaterial({ color: '#c98a00' }), agua: new THREE.MeshBasicMaterial({ color: '#2f77a8' }), desague: new THREE.MeshBasicMaterial({ color: '#5f6b66' }), gas: new THREE.MeshBasicMaterial({ color: '#b3402e' }) };
  private sol = new THREE.DirectionalLight('#fff6e8', 1.7);
  private cuarto = new THREE.Group();
  private muebles = new THREE.Group();
  private cotas = new THREE.Group();
  private nodos = new Map<string, Nodo>();
  private claveCuarto = '';
  private claveCotas = '';
  private proyecto: Proyecto | null = null;
  private op: OpcionesVista = { seleccion: null, medidas: false, materiales: true, frentes: 'cerrados', presentacion: false, enCm: false };
  private cuadro = 0;
  private vivo = true;
  private medidor: ResizeObserver;
  private entorno: THREE.WebGLRenderTarget;
  private apertura = 0;
  /** Ancho ÷ alto con que se guardó la vista que se mira: en una pantalla más angosta se aleja para que quepa lo mismo. */
  private razon: number | null = null;
  private tapan = new Set<string>();

  constructor(private caja: HTMLElement, ev?: Eventos, alPerder?: () => void) {
    this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    if (alPerder) this.r.domElement.addEventListener('webglcontextlost', () => { if (this.vivo) alPerder(); });
    this.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.toneMapping = THREE.NeutralToneMapping;
    this.r.toneMappingExposure = 1;
    this.lienzo = this.r.domElement;
    this.lienzo.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none';
    caja.appendChild(this.lienzo);

    const pm = new THREE.PMREMGenerator(this.r);
    this.entorno = pm.fromScene(new RoomEnvironment(), 0.04);
    pm.dispose();
    this.escena.environment = this.entorno.texture;
    this.escena.environmentIntensity = 0.42;
    this.escena.background = new THREE.Color('#e6e9e6');
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0004;
    this.sol.shadow.normalBias = 4;
    this.escena.add(this.sol, this.sol.target, new THREE.HemisphereLight('#ffffff', '#c9beab', 0.55), this.cuarto, this.muebles, this.cotas);

    this.control = new OrbitControls(this.camara, this.lienzo);
    this.control.enableDamping = false;
    this.control.maxPolarAngle = Math.PI / 2 - 0.02;
    this.control.minDistance = 400;
    this.control.maxDistance = 25000;
    this.control.addEventListener('change', () => this.pedir());
    this.control.addEventListener('start', () => { if (this.tapan.size) { this.tapan.clear(); this.mostrar(); } });

    this.medidor = new ResizeObserver(() => this.medir());
    this.medidor.observe(caja);
    this.medir();
    if (ev) this.escucharPuntero(ev);
  }

  private proporcion(r: number) { this.camara.aspect = r; this.camara.zoom = this.razon ? Math.min(1, r / this.razon) : 1; }
  private mostrar() { this.nodos.forEach((n, id) => { n.grupo.visible = !this.tapan.has(id); }); this.pedir(); }

  private medir() {
    const w = Math.max(1, this.caja.clientWidth), h = Math.max(1, this.caja.clientHeight);
    this.r.setSize(w, h, false);
    this.proporcion(w / h);
    this.camara.updateProjectionMatrix();
    this.pedir();
  }

  private pedir() {
    if (this.cuadro || !this.vivo) return;
    this.cuadro = requestAnimationFrame(() => { this.cuadro = 0; this.pintar(); });
  }
  private pintar() {
    if (!this.vivo) return;
    const meta = this.op.frentes === 'abiertos' ? 1 : 0;
    if (Math.abs(meta - this.apertura) > 0.001) {
      this.apertura += (meta - this.apertura) * 0.22;
      if (Math.abs(meta - this.apertura) < 0.01) this.apertura = meta;
      this.ponerApertura();
      this.pedir();
    }
    if (this.control.autoRotate) { this.control.update(); this.pedir(); }
    this.r.render(this.escena, this.camara);
  }
  private ponerApertura() {
    this.nodos.forEach((n) => n.moviles.forEach((m) => m(this.apertura)));
  }

  actualizar(p: Proyecto, op: OpcionesVista) {
    const nuevo = this.proyecto?.id !== p.id;
    this.proyecto = p;
    this.op = op;
    this.armarCuarto(p);
    const vivos = new Set<string>();
    for (const m of p.modulos) {
      vivos.add(m.id);
      const { x: _x, z: _z, giro: _g, nombre: _n, ...forma } = m;
      const clave = JSON.stringify([forma, op.materiales]);
      let n = this.nodos.get(m.id);
      if (!n || n.clave !== clave) {
        if (n) this.quitar(n);
        n = this.armarMueble(m, clave);
        this.nodos.set(m.id, n);
        this.muebles.add(n.grupo);
      }
      this.ubicar(n.grupo, m);
      n.grupo.visible = !this.tapan.has(m.id);
      n.frentes.forEach((f) => { f.visible = op.frentes !== 'ocultos'; });
    }
    this.nodos.forEach((n, id) => { if (!vivos.has(id)) { this.quitar(n); this.nodos.delete(id); } });
    this.ponerApertura();
    this.armarCotas(p);
    if (nuevo) this.encuadrar();
    this.pedir();
  }

  private ubicar(g: THREE.Group, m: Modulo) {
    const f = fondoTotal(m);
    g.rotation.y = (m.giro * Math.PI) / 180;
    // la esquina trasera izquierda del mueble, según el giro
    const [x, z] = m.giro === 0 ? [m.x, m.z] : m.giro === 90 ? [m.x, m.z + m.ancho] : m.giro === 180 ? [m.x + m.ancho, m.z + f] : [m.x + f, m.z];
    g.position.set(x, m.y, z);
  }

  private armarMueble(m: Modulo, clave: string): Nodo {
    const grupo = new THREE.Group();
    grupo.userData.id = m.id;
    const nodo: Nodo = { clave, grupo, moviles: [], frentes: [] };
    const a = armar(m);
    if (!a.piezas.length && !a.equipos.length) {
      const [w, h, d] = [m.ancho, m.alto, m.fondo].map((v) => Math.min(6000, Math.max(50, Number.isFinite(v) ? v : 50)));
      const g = new THREE.BoxGeometry(w, h, d);
      const caja = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b3402e', transparent: true, opacity: 0.35 }));
      caja.position.set(w / 2, h / 2, d / 2);
      grupo.add(caja);
      return nodo;
    }
    const cajones = new Map<string, THREE.Group>();
    let hojaDeArriba: THREE.Group | null = null;
    for (const p of a.piezas) {
      const c = p.caja;
      const g = geometriaPieza(p);
      const malla = new THREE.Mesh(g, this.acabados.dar(this.op.materiales ? p.material : 'neutro'));
      malla.castShadow = malla.receiveShadow = true;
      malla.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), this.lineas));
      malla.position.set(c.x + c.dx / 2, c.y + c.dy / 2, c.z + c.dz / 2);
      let padre: THREE.Object3D = grupo;
      if (p.abre?.como === 'puerta') {
        const eje = new THREE.Group();
        const izq = p.abre.bisagra === 'izq';
        eje.position.set(izq ? c.x : c.x + c.dx, 0, c.z);
        malla.position.x -= eje.position.x;
        malla.position.z -= eje.position.z;
        grupo.add(eje);
        padre = eje;
        nodo.moviles.push((t) => { eje.rotation.y = t * (izq ? -1.75 : 1.75); });
        nodo.frentes.push(eje);
      } else if (p.abre?.como === 'sube') {
        // gira desde su borde de arriba; en la plegable, la segunda hoja cuelga de la primera
        const { modo, hoja } = p.abre, eje = new THREE.Group(), tope = c.y + c.dy;
        const encima: THREE.Group | null = hoja === 1 ? hojaDeArriba : null;
        eje.position.set(0, encima ? tope - encima.userData.tope : tope, encima ? 0 : c.z);
        eje.userData.tope = tope;
        malla.position.y -= tope;
        malla.position.z -= c.z;
        (encima ?? grupo).add(eje);
        padre = eje;
        if (hoja === 0) { hojaDeArriba = eje; nodo.frentes.push(eje); }
        if (modo === 'paralelo') nodo.moviles.push((t) => { eje.position.y = tope + t * c.dy * 0.92; eje.position.z = c.z + Math.min(1, t * 4) * 70; });
        else { const giro = modo === 'una' ? -1.75 : hoja === 0 ? -1.6 : 2.6; nodo.moviles.push((t) => { eje.rotation.x = t * giro; }); }
      } else if (p.abre?.como === 'cajon') {
        let q = cajones.get(p.abre.cajon);
        if (!q) {
          q = new THREE.Group();
          cajones.set(p.abre.cajon, q);
          grupo.add(q);
          const k = Number(p.abre.cajon.split('-')[2]);
          const g = q, sale = p.abre.recorrido * Math.max(0.25, 1 - k * 0.27);
          nodo.moviles.push((t) => { g.position.z = t * sale; });
        }
        padre = q;
        if (p.rol === 'frenteCajon') nodo.frentes.push(malla);
      }
      padre.add(malla);
      if (p.manija) {
        const { x, y, sentido, largo } = p.manija;
        const barra = new THREE.Mesh(sentido === 'vertical' ? new THREE.BoxGeometry(10, largo, 10) : new THREE.BoxGeometry(largo, 10, 10), this.metal);
        barra.castShadow = true;
        barra.position.set(x - (c.x + c.dx / 2), y - (c.y + c.dy / 2), c.dz / 2 + 24);
        malla.add(barra);
        for (const s of [-1, 1]) {
          const pie = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 24), this.metal);
          pie.position.copy(barra.position);
          pie.position.z -= 12;
          pie.position[sentido === 'vertical' ? 'y' : 'x'] += s * largo * 0.38;
          malla.add(pie);
        }
      }
    }
    for (const q of a.equipos) {
      const padre = (q.cajon && cajones.get(q.cajon)) || grupo;
      for (const t of dibujoEquipo(q)) {
        const g = t.redondo ? new THREE.CylinderGeometry(t.dx / 2, t.dx / 2, t.dy, 28) : new THREE.BoxGeometry(t.dx, t.dy, t.dz);
        const malla = new THREE.Mesh(g, this.deEquipo(t.color));
        malla.position.set(t.x + t.dx / 2, t.y + t.dy / 2, t.z + t.dz / 2);
        malla.castShadow = malla.receiveShadow = true;
        padre.add(malla);
      }
    }
    for (const t of a.tubos) {
      const tubo = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, t.largo, 20), this.cromo);
      tubo.rotation.z = Math.PI / 2;
      tubo.position.set(t.x + t.largo / 2, t.y, t.z);
      tubo.castShadow = true;
      grupo.add(tubo);
    }
    for (const q of a.patas) {
      const pata = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, q.alto, 16), this.metal);
      pata.position.set(q.x, q.alto / 2, q.z);
      grupo.add(pata);
    }
    return nodo;
  }

  private colores = new Map<string, THREE.MeshStandardMaterial>();
  /** Los equipos son de acero y vidrio: brillan más que un tablero. */
  private deEquipo(color: string) {
    let m = this.colores.get(color);
    if (!m) { m = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.35 }); this.colores.set(color, m); }
    return m;
  }

  private quitar(n: Nodo) {
    n.grupo.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) o.geometry.dispose(); });
    n.grupo.removeFromParent();
  }

  private armarCuarto(p: Proyecto) {
    const a = p.ambiente, { ancho, fondo, alto } = a;
    const clave = JSON.stringify(a);
    if (clave === this.claveCuarto) return;
    this.claveCuarto = clave;
    vaciar(this.cuarto);
    const poner = (g: THREE.BufferGeometry, mat: THREE.Material, padre: THREE.Object3D, x = 0, y = 0, z = 0, rx = 0, ry = 0) => {
      const q = new THREE.Mesh(g, mat);
      q.position.set(x, y, z); q.rotation.set(rx, ry, 0); q.receiveShadow = true;
      padre.add(q);
      return q;
    };
    const plano = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
    const esquinas = contorno(a);
    poner(new THREE.ShapeGeometry(new THREE.Shape(esquinas.map((q) => new THREE.Vector2(q.x, -q.z)))), this.piso, this.cuarto, 0, 0, 0, -Math.PI / 2);
    // los muros solo se ven por dentro: el que queda entre la cámara y los muebles desaparece
    for (const w of paredes(a)) {
      const g = new THREE.Group();
      g.position.set(w.x, 0, w.z);
      g.rotation.y = (w.giro * Math.PI) / 180;
      this.cuarto.add(g);
      const forma = new THREE.Shape([[0, 0], [w.largo, 0], [w.largo, alto], [0, alto]].map(([x, y]) => new THREE.Vector2(x, y)));
      for (const o of a.aberturas.filter((q) => q.pared === w.id)) {
        const [x0, x1, y0, y1] = [Math.max(1, o.desde), Math.min(w.largo - 1, o.desde + o.ancho), Math.max(1, o.alfeizar), Math.min(alto - 1, o.alfeizar + o.alto)];
        if (x1 <= x0 || y1 <= y0) continue;
        forma.holes.push(new THREE.Path([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map(([x, y]) => new THREE.Vector2(x, y))));
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, prof = 8, vidrio = o.tipo === 'ventana';
        poner(plano(dx, dy), vidrio ? this.vidrio : this.hoja, g, cx, cy, -prof);
        const marco = vidrio ? [[cx, cy, 30, dy], [cx, y0 + 15, dx, 30], [cx, y1 - 15, dx, 30], [x0 + 15, cy, 30, dy], [x1 - 15, cy, 30, dy]] : [[o.bisagra === 'izq' ? x1 - 80 : x0 + 80, Math.min(1000, cy), 25, 120]];
        for (const [x, y, dw, dh] of marco) poner(plano(dw, dh), vidrio ? this.marco : this.metal, g, x, y, -prof + 4);
      }
      poner(new THREE.ShapeGeometry(forma), this.muro, g);
      for (const q of a.puntos.filter((v) => v.pared === w.id)) poner(new THREE.CircleGeometry(45, 24), this.puntos[q.tipo], g, q.desde, q.altura, 3);
    }
    for (const o of a.obstaculos) {
      const g = new THREE.BoxGeometry(o.ancho, o.alto, o.fondo);
      const q = poner(g, this.obstaculo, this.cuarto, o.x + o.ancho / 2, o.y + o.alto / 2, o.z + o.fondo / 2);
      q.castShadow = true;
      q.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), this.lineas));
    }
    this.cuarto.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(esquinas.map((q) => new THREE.Vector3(q.x, 1, q.z))), new THREE.LineBasicMaterial({ color: '#9a958a' })));
    const lado = Math.max(ancho, fondo, alto);
    this.sol.position.set(ancho * 0.25, alto + lado * 0.9, fondo + lado * 0.45);
    this.sol.target.position.set(ancho / 2, 0, fondo / 2);
    const s = this.sol.shadow.camera;
    s.left = s.bottom = -lado; s.right = s.top = lado; s.near = 100; s.far = lado * 4;
    s.updateProjectionMatrix();
  }

  private armarCotas(p: Proyecto) {
    const { seleccion, medidas, enCm, presentacion } = this.op;
    const clave = JSON.stringify([medidas, enCm, presentacion, seleccion, p.ambiente, p.modulos.map((m) => [m.id, m.x, m.y, m.z, m.giro, m.ancho, m.alto, m.fondo, fondoTotal(m)])]);
    if (clave === this.claveCotas) return;
    this.claveCotas = clave;
    vaciar(this.cotas);
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const texto = (v: number) => (enCm ? `${mm(v / 10)} cm` : `${mm(v)}`);
    const cota = (a: THREE.Vector3, b: THREE.Vector3, v: number, fuerte: boolean) => {
      const color = fuerte ? '#9a5b00' : '#33423e';
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color, depthTest: false }));
      l.renderOrder = 5;
      const s = letrero(texto(v), color);
      s.position.copy(a).add(b).multiplyScalar(0.5);
      this.cotas.add(l, s);
    };
    for (const m of p.modulos) {
      const sel = m.id === seleccion && !presentacion;
      if (!sel && !medidas) continue;
      const nodo = this.nodos.get(m.id);
      if (!nodo) continue;
      nodo.grupo.updateMatrixWorld();
      const L = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(nodo.grupo.matrixWorld);
      const f = fondoTotal(m) + 30;
      if (sel) {
        const h = huella(m);
        const marco = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(h.dx + 8, m.alto + 8, h.dz + 8)), new THREE.LineBasicMaterial({ color: '#e08a00', depthTest: false }));
        marco.position.set(m.x + h.dx / 2, m.y + m.alto / 2, m.z + h.dz / 2);
        marco.renderOrder = 4;
        this.cotas.add(marco);
      }
      if (medidas) {
        cota(L(0, m.alto + 40, f), L(m.ancho, m.alto + 40, f), m.ancho, sel);
        if (sel || p.modulos.length === 1) {
          cota(L(m.ancho + 40, 0, f), L(m.ancho + 40, m.alto, f), m.alto, sel);
          cota(L(m.ancho + 40, m.alto + 20, 0), L(m.ancho + 40, m.alto + 20, m.fondo), m.fondo, sel);
        }
      }
    }
    if (medidas) {
      const a = p.ambiente;
      cota(V(0, 5, a.fondo + 120), V(a.ancho, 5, a.fondo + 120), a.ancho, false);
      cota(V(-120, 5, 0), V(-120, 5, a.fondo), a.fondo, false);
    }
  }

  verCamara(): Pick<VistaGuardada, 'ojo' | 'mira' | 'razon'> {
    const l = (v: THREE.Vector3): [number, number, number] => [Math.round(v.x), Math.round(v.y), Math.round(v.z)];
    return { ojo: l(this.camara.position), mira: l(this.control.target), razon: Math.round((this.razon ?? this.camara.aspect) * 1000) / 1000 };
  }
  /** Una cámara lista («esquina», «pared:fondo»…) o una vista guardada. */
  mirar(c: Toma['camara']) {
    if (typeof c === 'string') { this.encuadrar(c); return; }
    this.tapan.clear(); this.mostrar();
    this.razon = c.razon;
    this.control.target.set(...c.mira);
    this.camara.position.set(...c.ojo);
    this.medir();
    this.control.update();
  }

  /** Pone la cámara para que se vea todo. */
  encuadrar(desde: string = 'esquina') {
    if (!this.proyecto) return;
    this.razon = null; this.tapan.clear();
    this.proporcion(this.camara.aspect);
    this.camara.updateProjectionMatrix();
    const pared = desde.startsWith('pared:') ? paredes(this.proyecto.ambiente).find((q) => `pared:${q.id}` === desde) : undefined;
    const { ancho, fondo, alto } = this.proyecto.ambiente;
    const sel = this.proyecto.modulos.find((m) => m.id === this.op.seleccion);
    const caja = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(ancho, alto, fondo));
    if (sel && desde !== 'esquina') {
      const h = huella(sel);
      caja.set(new THREE.Vector3(sel.x, sel.y, sel.z), new THREE.Vector3(sel.x + h.dx, sel.y + sel.alto, sel.z + h.dz)).expandByScalar(300);
    }
    if (pared) {
      const [a, b] = [puntoEnPared(pared, 0, 0), puntoEnPared(pared, pared.largo, 650)];
      caja.makeEmpty().expandByPoint(new THREE.Vector3(a[0], 0, a[1])).expandByPoint(new THREE.Vector3(b[0], alto, b[1]));
      // lo que está lejos de esa pared quedaría en primer plano, tapando
      for (const m of this.proyecto.modulos) if (paredDe(m, this.proyecto.ambiente).id !== pared.id && vistaDesde(pared, cajaMundo(m)).d > 700) this.tapan.add(m.id);
    }
    this.mostrar();
    const centro = caja.getCenter(new THREE.Vector3());
    const g = ((pared?.giro ?? 0) * Math.PI) / 180;
    const dir = (pared ? new THREE.Vector3(Math.sin(g), 0.06, Math.cos(g))
      : { frente: new THREE.Vector3(0, 0.06, 1), arriba: new THREE.Vector3(0, 1, 0.02), derecha: new THREE.Vector3(1, 0.1, 0.02) }[desde] ?? this.haciaDonde()).normalize();
    const der = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize(), arr = new THREE.Vector3().crossVectors(dir, der);
    const puntos: THREE.Vector3[] = [];
    const esquinas = (c: THREE.Box3, sirve: (v: THREE.Vector3) => boolean = () => true) => {
      for (const x of [c.min.x, c.max.x]) for (const y of [c.min.y, c.max.y]) for (const z of [c.min.z, c.max.z]) { const v = new THREE.Vector3(x, y, z); if (sirve(v)) puntos.push(v); }
    };
    // los muros de este lado no se ven: sus puntas de arriba no cuentan
    esquinas(caja, (v) => !!pared || (!!sel && desde !== 'esquina') || v.y === 0 || (v.x - centro.x) * dir.x + (v.z - centro.z) * dir.z < 0);
    if (desde === 'esquina') this.nodos.forEach((n) => { n.grupo.updateMatrixWorld(true); esquinas(new THREE.Box3().setFromObject(n.grupo)); });
    const tv = Math.tan((this.camara.fov * Math.PI) / 360), th = tv * this.camara.aspect;
    let d = 0;
    // se acerca y se centra hasta que todo cabe justo
    for (let k = 0; k < 6; k++) {
      d = 0;
      for (const p of puntos) { const v = p.clone().sub(centro); d = Math.max(d, v.dot(dir) + Math.max(Math.abs(v.dot(der)) / th, Math.abs(v.dot(arr)) / tv)); }
      const sx: number[] = [], sy: number[] = [];
      for (const p of puntos) { const v = p.clone().sub(centro), f = d - v.dot(dir); sx.push(v.dot(der) / f); sy.push(v.dot(arr) / f); }
      const medio = (l: number[]) => (Math.max(...l) + Math.min(...l)) / 2;
      if (k < 5) centro.addScaledVector(der, medio(sx) * d).addScaledVector(arr, medio(sy) * d);
    }
    this.control.target.copy(centro);
    this.camara.position.copy(centro).addScaledVector(dir, d * 1.07);
    this.control.update();
    this.pedir();
  }
  /** De qué esquina mirar: desde donde menos muebles tapen. */
  private haciaDonde() {
    const ms = this.proyecto!.modulos;
    const peso = (g: number) => ms.filter((m) => m.giro === g).reduce((s, m) => s + m.ancho * m.alto, 0);
    // si al fondo le falta una esquina, se mira desde el otro lado para que su pared no tape
    const e = this.proyecto!.ambiente.entrante?.esquina;
    const derecha = e === 'fondo-derecha' ? false : e === 'fondo-izquierda' ? true : peso(90) >= peso(270);
    return new THREE.Vector3(derecha ? 0.55 : -0.55, 0.5, peso(180) > peso(0) ? -1 : 1);
  }

  girarSola(si: boolean) {
    this.control.autoRotate = si;
    this.control.autoRotateSpeed = 0.8;
    this.pedir();
  }

  /** Una foto de un solo color es una foto que no salió. */
  private vacia(): boolean {
    const c = document.createElement('canvas');
    c.width = c.height = 24;
    const x = c.getContext('2d')!;
    x.drawImage(this.lienzo, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    for (let i = 4; i < d.length; i++) if (Math.abs(d[i] - d[i % 4]) > 6) return false;
    return true;
  }

  async foto(ancho: number, alto: number): Promise<string> {
    await this.acabados.listos();
    this.apertura = this.op.frentes === 'abiertos' ? 1 : 0;
    this.ponerApertura();
    const r = this.r.getPixelRatio();
    this.r.setPixelRatio(1);
    this.r.setSize(ancho, alto, false);
    this.proporcion(ancho / alto);
    this.camara.updateProjectionMatrix();
    this.r.render(this.escena, this.camara);
    if (this.r.getContext().isContextLost() || this.vacia()) throw new Error('El 3D no entregó la imagen.');
    const url = this.lienzo.toDataURL('image/jpeg', 0.92);
    this.r.setPixelRatio(r);
    this.medir();
    return url;
  }

  private escucharPuntero(ev: Eventos) {
    const rayo = new THREE.Raycaster();
    const punto = new THREE.Vector2();
    let inicio: { x: number; y: number; id: string | null; arrastra: boolean; dx: number; dz: number; plano: THREE.Plane; movio: boolean } | null = null;
    const apuntar = (e: PointerEvent) => {
      const c = this.lienzo.getBoundingClientRect();
      punto.set(((e.clientX - c.left) / c.width) * 2 - 1, -((e.clientY - c.top) / c.height) * 2 + 1);
      rayo.setFromCamera(punto, this.camara);
    };
    const tocado = () => {
      const visible = (o: THREE.Object3D | null): boolean => !o || (o.visible && visible(o.parent));
      const t = rayo.intersectObjects(this.muebles.children, true).find((i) => i.object instanceof THREE.Mesh && visible(i.object));
      let o: THREE.Object3D | null = t?.object ?? null;
      while (o && !o.userData.id) o = o.parent;
      return t && o ? { id: o.userData.id as string, p: t.point } : null;
    };
    // en captura: hay que decidir antes de que la cámara empiece a girar
    this.lienzo.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) { inicio = null; return; }
      apuntar(e);
      const t = tocado();
      const m = t && this.proyecto?.modulos.find((q) => q.id === t.id);
      const arrastra = !!m && t!.id === this.op.seleccion && !this.op.presentacion;
      inicio = {
        x: e.clientX, y: e.clientY, id: t?.id ?? null, arrastra, movio: false,
        dx: m ? t!.p.x - m.x : 0, dz: m ? t!.p.z - m.z : 0, plano: new THREE.Plane(new THREE.Vector3(0, 1, 0), t ? -t.p.y : 0),
      };
      if (arrastra) { this.control.enabled = false; this.lienzo.setPointerCapture(e.pointerId); }
    }, { capture: true });
    this.lienzo.addEventListener('pointermove', (e) => {
      if (!inicio || !e.isPrimary) return;
      if (!inicio.movio && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 5) {
        inicio.movio = true;
        if (inicio.arrastra) ev.alEmpezar(inicio.id!);
      }
      if (!inicio.arrastra || !inicio.movio) return;
      apuntar(e);
      const q = rayo.ray.intersectPlane(inicio.plano, new THREE.Vector3());
      if (q) ev.alMover(inicio.id!, q.x - inicio.dx, q.z - inicio.dz);
    });
    const fin = (e: PointerEvent) => {
      if (!inicio || !e.isPrimary) return;
      const q = inicio;
      inicio = null;
      this.control.enabled = true;
      if (q.arrastra && q.movio) ev.alSoltar();
      else if (!q.movio && e.type === 'pointerup') ev.alTocar(q.id);
    };
    this.lienzo.addEventListener('pointerup', fin);
    this.lienzo.addEventListener('pointercancel', fin);
  }

  destruir() {
    this.vivo = false;
    cancelAnimationFrame(this.cuadro);
    this.medidor.disconnect();
    this.control.dispose();
    this.nodos.forEach((n) => this.quitar(n));
    vaciar(this.cuarto); vaciar(this.cotas);
    this.acabados.soltar();
    this.entorno.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
    this.lienzo.remove();
  }
}

function vaciar(g: THREE.Group) {
  g.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Line) (o.geometry as THREE.BufferGeometry).dispose();
    if (o instanceof THREE.Sprite) { o.material.map?.dispose(); o.material.dispose(); }
  });
  g.clear();
}

function letrero(texto: string, color: string): THREE.Sprite {
  const c = document.createElement('canvas');
  const x = c.getContext('2d')!;
  const letra = '600 44px system-ui, sans-serif';
  x.font = letra;
  c.width = Math.ceil(x.measureText(texto).width) + 28;
  c.height = 60;
  x.font = letra;
  x.fillStyle = 'rgba(255,255,255,.92)';
  x.beginPath(); x.roundRect(0, 0, c.width, c.height, 12); x.fill();
  x.fillStyle = color;
  x.textBaseline = 'middle'; x.textAlign = 'center';
  x.fillText(texto, c.width / 2, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, toneMapped: false }));
  s.scale.set((0.024 * c.width) / c.height, 0.024, 1);
  s.renderOrder = 6;
  return s;
}

/** Imágenes del modelo del proyecto, sin depender de lo que haya en pantalla. */
export async function fotografiar(p: Proyecto, tomas: Pick<Toma, 'camara' | 'frentes'>[], ancho = 1600, alto = 1000): Promise<string[]> {
  const caja = document.createElement('div');
  caja.style.cssText = `position:fixed;left:-9999px;top:0;width:${ancho / 2}px;height:${alto / 2}px`;
  document.body.appendChild(caja);
  let e: Escena | null = null;
  try {
    e = new Escena(caja);
    const fotos: string[] = [];
    for (const t of tomas) {
      e.actualizar(p, { seleccion: null, medidas: false, materiales: true, frentes: t.frentes, presentacion: true, enCm: false });
      e.mirar(t.camara);
      fotos.push(await e.foto(ancho, alto));
    }
    return fotos;
  } finally { e?.destruir(); caja.remove(); }
}
