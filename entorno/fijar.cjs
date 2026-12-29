// Las pruebas anteriores abren cada una su navegador, a su manera. Esto se carga antes que ellas y arregla tres cosas del equipo. No cambia
// ninguna comprobación ni ningún margen:
// 1. Todas abren el mismo navegador, con el 3D dibujado por SwiftShader. Respeta a la que pide uno sin 3D.
// 2. La foto del 3D sale cuando ya se fue el letrero que tapa el dibujo («Quedó guardada como…», 5 segundos). La prueba espera un tiempo fijo:
//    en el equipo de referencia el letrero ya no está, pero en uno más rápido quedaba en la foto y la comparación fallaba. Se espera a que se
//    vaya, no un tiempo; si no se fuera nunca, la prueba falla.
// 3. El aviso de guardado se lee cuando la aplicación termina. Mientras trabaja dice «Guardando…»; la prueba miraba a los 600 ms fijos y, de
//    vez en cuando, aún iba por ahí. Ninguna prueba espera ese texto. Si la aplicación se quedara pegada en él, la prueba falla.
const Module = require('node:module'), cargar = Module._load, hechos = new WeakSet(), ARG = JSON.parse(process.env.MF_ARGUMENTOS ?? '[]');
const fija = (o = {}) => { const a = o.args ?? []; return { ...o, args: a.includes('--disable-3d-apis') ? a : [...new Set([...a, ...ARG])] }; };
const quieta = (p) => {
  const L = Object.getPrototypeOf(p.locator('body')); if (hechos.has(L)) return; hechos.add(L); const { screenshot, innerText } = L;
  L.screenshot = async function (...a) { if (String(this).includes('[data-vista="3d"] canvas')) await this.page().locator('.mensaje span').waitFor({ state: 'detached' }); return screenshot.apply(this, a); };
  L.innerText = async function (...a) { if (String(this) === "locator('.guardado')") await this.page().waitForFunction(() => document.querySelector('.guardado')?.textContent !== 'Guardando…'); return innerText.apply(this, a); };
};
const contexto = (c) => { c.on('page', quieta); return c; };
const vigila = (b) => { const { newContext, newPage } = b; b.newContext = async (...a) => contexto(await newContext.apply(b, a)); b.newPage = async (...a) => { const p = await newPage.apply(b, a); quieta(p); return p; }; return b; };
Module._load = function (id, ...r) {
  const m = cargar.call(this, id, ...r);
  if (id === 'playwright' && m.chromium && !hechos.has(m.chromium)) { const c = m.chromium, { launch, launchPersistentContext } = c; hechos.add(c); c.launch = async (o) => vigila(await launch.call(c, fija(o))); c.launchPersistentContext = async (d, o) => { const k = contexto(await launchPersistentContext.call(c, d, fija(o))); k.pages().forEach(quieta); return k; }; }
  return m;
};
