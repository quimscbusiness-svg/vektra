// La app dentro del móvil instalado (con un puente de mentira): npx playwright test instalada --trace off
import { test, expect } from '@playwright/test';
import { BASE } from './perfiles.mjs';
import { nativoFalso } from './nativo-falso.mjs';

let errores = [];
const pone = (page, plataforma = 'android') => page.addInitScript(([src, p]) => {
  const guardado = JSON.parse(sessionStorage.getItem('__movil') || '{}'); const N = window.VektraNativo = eval('(' + src + ')')(p, new Map(Object.entries(guardado.mapa || {}))); N.cola = guardado.cola || []; N.n = guardado.n || 0; N.sitio = ''; N.destino = () => { const s = sessionStorage.getItem('__sitio') || ''; sessionStorage.removeItem('__sitio'); return s; };
  addEventListener('pagehide', () => sessionStorage.setItem('__movil', JSON.stringify({mapa:Object.fromEntries(N.mapa), cola:N.cola, n:N.n})));
}, [String(nativoFalso), plataforma]);
test.use({bypassCSP:true, serviceWorkers:'block'});
test.beforeEach(async ({page}) => { errores = []; page.on('pageerror', e => errores.push(e.message)); page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); }); });
test.afterEach(() => expect(errores).toEqual([]));
const listo = async page => { await page.waitForFunction(() => window.__tf); await expect(page.locator('#splash')).toHaveCount(0, {timeout:8000}); };
async function entra(page, extra = {}, plataforma){ await pone(page, plataforma); await page.goto('/'); await listo(page); await page.evaluate(p => { __tf.E.crearPerfil(p, {acuerdo:true}); }, {...BASE, ...extra}); await page.reload(); await listo(page); }
const N = (page, f, ...a) => page.evaluate(f, ...a), hoy = page => N(page, () => Object.keys(VektraNativo.resumen.dias)[0]);
const todos = [0,1,2,3,4,5,6];

test('Un toque en el widget se ve al momento con la app abierta', async ({page}) => {
  await entra(page); const d = await hoy(page); await expect(page.locator('.glass.on')).toHaveCount(0);
  await N(page, d => { VektraNativo.toca({k:'agua', d, ml:250}, {k:'comida', d, id:'desayuno', v:true}); __vektra.toques(); }, d); await expect(page.locator('.glass.on')).toHaveCount(1); await expect(page.locator('[data-f="meals.desayuno"]')).toBeChecked();
  await page.locator('.glass').nth(3).click(); await expect.poll(() => N(page, d => VektraNativo.resumen.dias[d].agua.ml, d)).toBe(1000); expect(await N(page, () => VektraNativo.cola.length)).toBe(0); expect(await N(page, () => localStorage.length)).toBe(0);
});
test('Lo tocado con la app cerrada está al abrirla, una sola vez', async ({page}) => {
  await entra(page); const d = await hoy(page); await N(page, d => VektraNativo.toca({k:'agua', d, ml:250}, {k:'agua', d, ml:250}, {k:'sueno', d, bed:'23:15', wake:'07:15'}), d);
  await page.reload(); await listo(page); await expect(page.locator('.glass.on')).toHaveCount(2); await expect(page.locator('#sleep-hours')).toHaveText('8 h'); await page.reload(); await listo(page); await expect(page.locator('.glass.on')).toHaveCount(2);
});
test('No molesta a quien está escribiendo', async ({page}) => {
  await entra(page); const d = await hoy(page), n = page.locator('[data-f=notes]'); await n.fill('Hoy bien'); await N(page, d => { VektraNativo.toca({k:'agua', d, ml:250}); __vektra.toques(); }, d); await expect(n).toBeFocused(); await n.pressSequentially(' y mucho'); await expect(n).toHaveValue('Hoy bien y mucho');
  await page.waitForTimeout(500); const s = await N(page, () => JSON.parse(VektraNativo.leer('vektra.v1'))); expect(s.days[d].waterMl).toBe(250); expect(s.days[d].notes).toBe('Hoy bien y mucho');
});
test('El widget abre la app en su sitio y «atrás» vuelve paso a paso', async ({page}) => {
  await entra(page, {dias:todos}); const atras = () => N(page, () => __vektra.atras());
  await N(page, () => sessionStorage.setItem('__sitio', 'entreno')); await page.reload(); await listo(page); await expect(page.locator('#modo')).toBeVisible(); expect(await atras()).toBe(true); await expect(page.locator('#modo')).toBeHidden(); expect(await atras()).toBe(true); await expect(page.locator('#title')).toHaveText('Hoy'); expect(await atras()).toBe(false);
  await N(page, () => __vektra.abrir('compra')); await expect(page.locator('#shop-n')).toBeVisible(); await N(page, () => __vektra.abrir('enviar')); await expect(page.locator('#env-wa')).toBeVisible(); expect(await atras()).toBe(true); await expect(page.locator('#modal')).not.toHaveClass(/open/); await N(page, () => __vektra.abrir('<img>')); await expect(page.locator('#title')).toHaveText('Hoy');
  await page.locator('.gear').click(); await page.locator('[data-legal=privacidad]').click(); await expect(page.locator('#lector')).toBeVisible(); expect(await atras()).toBe(true); await expect(page.locator('#lector')).toBeHidden(); await page.locator('[data-paso=habitos]').click(); await expect(page.locator('#onb')).toBeVisible(); await atras(); await expect(page.locator('#onb')).toBeHidden();
});
test('Ajustes: poner widgets, ocultar detalles, copia y vibración pasan por el móvil', async ({page}) => {
  await entra(page); await page.locator('[data-action=ver-widgets]').click(); const c = page.locator('#card-widgets'); await expect(c.locator('.wfila')).toHaveCount(7); await c.locator('[data-id=agua]').click(); expect(await N(page, () => VektraNativo.pide.some(x => x[0] === 'ponerWidget' && x[1] === 'agua'))).toBe(true);
  await c.locator('.check').click(); expect(await N(page, () => Object.values(VektraNativo.resumen.dias).every(x => x.comidas.every(y => y.n === '')))).toBe(true); await expect(page.locator('[data-action=instalar],[data-action=check-update],[data-action=compartir-app]')).toHaveCount(0);
  await page.locator('[data-action=export-json]').first().click(); await page.locator('[data-action=copia-abierta]').click(); const g = await N(page, () => VektraNativo.pide.find(x => x[0] === 'guardarArchivo')); expect(g[1]).toMatch(/^vektra-copia-.*\.json$/); expect(JSON.parse(g[3]).perfil.nombre).toBe(BASE.nombre);
  await page.locator('#tabs [data-tab=hoy]').click(); await expect(page.locator('[data-action=ver-widgets]')).toHaveCount(0); await page.locator('.glass').first().click(); expect(await N(page, () => VektraNativo.pide.some(x => x[0] === 'vibrar'))).toBe(true);
});
test('iPhone: explica cómo poner los widgets', async ({page}) => { await entra(page, {}, 'ios'); await page.locator('.gear').click(); await expect(page.locator('#card-widgets')).toContainText('Añadir widget'); await expect(page.locator('[data-action=widget-poner]')).toHaveCount(0); });
