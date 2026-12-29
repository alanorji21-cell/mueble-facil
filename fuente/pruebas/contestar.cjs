// Lo que en la vida real contesta una persona, por la pantalla: nada se escribe
// por debajo. Lo usan todas las pruebas que terminan en un documento definitivo.
const guardado = (p) => p.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado');
const irAPaso = async (p, q) => { await p.locator('.pasos-nav').getByText(q).click(); await p.locator('.pasos-nav [aria-current]').filter({ hasText: q }).waitFor(); };
const escribir = async (campo, v) => { await campo.fill(v); await campo.press('Tab'); };

/** En «Entregar»: huecos, equipos y zona húmeda. */
async function revisar(p, { equipos = 'cliente', nota = 'Se habló con el cliente' } = {}) {
  const r = p.locator('.revision');
  for (let i = 0; i < 20 && await r.getByRole('button', { name: 'Ya lo revisé: va así' }).count(); i++) {
    await escribir(r.getByLabel('Por qué va así').first(), nota); await r.getByRole('button', { name: 'Ya lo revisé: va así' }).first().click(); await p.waitForTimeout(60);
  }
  const l = r.locator('[data-parte=equipos] select');
  for (let i = 0; i < await l.count(); i++) await l.nth(i).selectOption(equipos);
  for (const h of await r.locator('[data-parte=humeda] [role=group][aria-label^="Zona húmeda de"]').all()) {
    await h.getByLabel('Tablero RH').selectOption('base');
    for (const s of ['Sellar la base', 'Sellar los recortes']) await h.getByRole('group', { name: s }).getByRole('button', { name: /^Sí/ }).click();
    await escribir(h.getByLabel('Con qué se sella'), 'Silicona neutra que usa el taller');
    await h.getByLabel('Protector de la base').selectOption('aluminio');
    await escribir(h.getByLabel('Alcance para el taller'), 'Sellar cantos antes de armar; el sifón lo conecta el plomero');
  }
  await guardado(p);
}
/** En «Entregar»: el anclaje de todos, como si lo dijera el responsable. */
async function anclar(p) {
  const l = p.locator('[data-parte=anclajes] [role=group][aria-label^="Anclaje de"]');
  for (const h of await l.all()) {
    await h.getByRole('button', { name: 'Definido', exact: true }).click(); await h.getByLabel('Muro o soporte').selectOption('Concreto');
    await escribir(h.getByLabel('Quién lo definió'), 'Ana Ruiz, instaladora (ficticia)'); await escribir(h.getByLabel('Con qué se fija'), 'Solución de prueba escrita por la responsable');
    await escribir(h.getByLabel('Observaciones del anclaje'), 'Revisar tubería antes de perforar');
  }
  await guardado(p);
}
/** En «Cotización»: transporte, instalación, ganancia e impuestos. */
async function comercial(p, { transporte = '', instalacion = '' } = {}) {
  for (const [q, v] of [['Transporte', transporte], ['Instalación', instalacion]]) {
    await p.getByRole('group', { name: q, exact: true }).getByRole('button', { name: v ? 'Se cobra' : 'No se cobra aparte', exact: true }).click();
    if (v) await escribir(p.getByLabel(`Cuánto cobra: ${q.toLowerCase()}`), v);
  }
  const b = p.getByRole('button', { name: /^Confirmar \d/ }); if (await b.count()) await b.click();
  await p.getByRole('group', { name: 'Impuestos', exact: true }).getByRole('button', { name: 'No lleva' }).click();
  await guardado(p);
}
async function precios(p, v = '45000') { for (const e of await p.locator('.precio input').all()) if (await e.inputValue() === '0') { await e.fill(v); await e.press('Enter'); } await guardado(p); }
/** Todo, dejando la pantalla en «Entregar». */
async function contestarTodo(p, o = {}) { await irAPaso(p, 'Entregar'); await revisar(p, o); await anclar(p); await irAPaso(p, 'Cotización'); await precios(p); await comercial(p, o); await irAPaso(p, 'Entregar'); }
module.exports = { guardado, irAPaso, escribir, revisar, anclar, comercial, precios, contestarTodo };
