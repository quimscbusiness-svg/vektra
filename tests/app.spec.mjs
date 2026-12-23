// Pruebas en navegador con tamaño de móvil: npx playwright test --trace off
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { BASE } from './perfiles.mjs';

let errores = [], fuera = [];
test.beforeEach(async ({page, context}) => {
  errores = []; fuera = []; page.on('pageerror', e => errores.push(e.message)); page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  context.on('request', r => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.host !== 'localhost:4174') fuera.push(r.url()); });
});
test.afterEach(() => { expect(errores, 'errores en la consola').toEqual([]); expect(fuera, 'peticiones a otros sitios').toEqual([]); });

const tab = (page, t) => page.locator(`#tabs [data-tab=${t}]`).click();
const listo = page => expect(page.locator('#splash')).toHaveCount(0, {timeout:8000});
async function conPerfil(page, extra = {}, contacto = null, q = ''){
  await page.goto('/'); await page.waitForFunction(() => window.__tf);
  await page.evaluate(([p, c]) => { __tf.E.crearPerfil({...p, saludOk:true}, {contacto:c}); }, [{...BASE, ...extra}, contacto]); await page.goto('/index.html' + q); await page.waitForFunction(() => window.__tf); await listo(page);
}
const estado = page => page.evaluate(() => JSON.parse(localStorage.getItem('vektra.v1')));
const todos = [0,1,2,3,4,5,6];

test('Una persona nueva crea su plan paso a paso', async ({page}) => {
  await page.goto('/'); await listo(page); const o = page.locator('#onb'), sigue = o.locator('[data-o=sigue]'), T = t => o.getByText(t, {exact:true}).first().click();
  await T('Crear mi plan'); await sigue.click(); await expect(page.locator('#toast')).toContainText('nombre'); await expect(o.locator('.onb-n')).toHaveText('1/12');
  await page.fill('[data-t=nombre]', 'Lucía'); await T('Mujer'); await page.fill('[data-n=edad]', '15'); await sigue.click(); await expect(o.locator('.onb-n')).toHaveText('1/12'); await page.fill('[data-n=edad]', '29'); await sigue.click();
  await T('Nada de esto'); await o.locator('.acepto').click(); await sigue.click(); await page.fill('[data-n=altura]', '165'); await page.fill('[data-n=peso]', '62,5'); await sigue.click(); await T('Perder grasa'); await sigue.click();
  await page.reload(); await listo(page); await T('Seguir donde lo dejé'); await expect(o.locator('.onb-n')).toHaveText('5/12');
  await T('Casi siempre sentado'); await sigue.click(); await T('Fuerza y cardio'); for (const d of [1,3,5]) await o.locator(`.dias [data-v="${d}"]`).click(); await sigue.click();
  await T('Gomas elásticas'); await T('Ya entreno'); await sigue.click(); await T('Vegetariana'); await T('Frutos secos'); await sigue.click(); await T('Champiñones'); await sigue.click(); await sigue.click(); await sigue.click();
  await T('Otra persona'); await page.fill('[data-t=_cn]', 'Marc'); await page.fill('[data-t=_ct]', '600111222'); await expect(sigue).toHaveText('Crear mi plan'); await sigue.click();
  await expect(o.locator('h1')).toHaveText('Listo, Lucía'); await expect(o.locator('.res-k .kcal')).toContainText('kcal'); await o.locator('[data-o=fin]').click();
  await expect(page.locator('#subtitle')).toContainText('Lucía'); const s = await estado(page); expect(s.perfil).toMatchObject({peso:62.5, dieta:'vegetariana', alergias:['frutos'], noGusta:['champis'], dias:[1,3,5]}); expect(s.contacts[0].name).toBe('Marc');
  await tab(page, 'dieta'); await expect(page.locator('.tl-item')).toHaveCount(4); await page.reload(); await listo(page); await expect(page.locator('#onb')).toBeHidden(); await expect(page.locator('#subtitle')).toContainText('Lucía');
});
test('«Enviar a…»: sin nadie elegido pregunta; después va directo', async ({page}) => {
  await conPerfil(page, {}, null, '?tab=dieta&vista=compra'); const b = page.locator('.enviar').first(); await expect(b).toHaveText(/Enviar a…/); await expect(page.locator('body')).not.toContainText(/mam[aá]/i);
  await b.click(); await expect(page.locator('#env-wa')).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=Hola/); await page.fill('#env-nombre', 'Marta'); await page.fill('#env-tel', '612 345 678');
  await expect(page.locator('#env-wa')).toHaveText('Enviar a Marta'); await expect(page.locator('#env-wa')).toHaveAttribute('href', /wa\.me\/34612345678\?text=Hola%2C%20Marta/); await page.locator('[data-action=env-guardar]').click();
  await page.fill('#env-saludo', 'Marta, porfa, compra esto:'); await expect(page.locator('#env-wa')).toHaveAttribute('href', /text=Marta%2C%20porfa/); await page.evaluate(() => document.getElementById('env-wa').addEventListener('click', e => e.preventDefault())); await page.locator('#env-wa').click();
  const d = page.locator('.enviar a[data-wa]'); await expect(d).toHaveText('Enviar a Marta'); await expect(d).toHaveAttribute('href', /Marta%2C%20porfa/);
  const uno = page.locator('[data-shop]').first(), txt = await page.locator('.check:has([data-shop]) .txt').first().textContent(); await page.locator('.check:has([data-shop])').first().click(); await expect(uno).toBeChecked(); expect(decodeURIComponent(await page.locator('.enviar a').getAttribute('href'))).not.toContain(txt);
  await page.fill('#extra-t', 'Café & té'); await page.locator('#extra-form button').click(); expect(decodeURIComponent(await page.locator('.enviar a').getAttribute('href'))).toContain('Café & té');
  await page.locator('.enviar .icon').click(); await page.locator('[data-action=env-quien][data-id=""]').click(); await expect(page.locator('#env-wa')).toHaveText('Abrir WhatsApp'); await expect(page.locator('#env-saludo')).not.toHaveValue(/Marta/);
});
test('Entreno guiado: apunta series, cambia ejercicio y se marca hecho', async ({page}) => {
  await conPerfil(page, {dias:todos, material:['mancuernas']}); await page.evaluate(() => { const E = __tf.E, w = E.state.settings.week, d = new Date().getDay(); w[d] = 'fuerza-a'; E.save(); }); await page.reload(); await listo(page); await tab(page, 'entreno');
  const n0 = await page.locator('.exs li b').first().textContent(); await page.locator('[data-action=ej-cambiar]').first().click(); await page.locator('.alt').first().click(); await expect(page.locator('.exs li b').first()).not.toHaveText(n0);
  await page.locator('[data-action=empezar]').click(); const m = page.locator('#modo'); await expect(m).toBeVisible(); await m.locator('[data-reps="0"]').fill('9'); await m.locator('.tick').first().click(); await expect(m.locator('#descanso')).toBeVisible(); await m.locator('[data-m=desc-fin]').click(); await expect(m.locator('#descanso')).toBeHidden();
  await m.locator('[data-m=acabar]').click(); await m.locator('[data-v=bien]').click(); await page.fill('#fin-min', '38'); await m.locator('[data-m=guardar]').click(); await expect(m).toBeHidden(); await expect(page.locator('.tira .hoy.ok')).toHaveCount(1);
  const s = await estado(page), dia = Object.values(s.days)[0]; expect(dia.training).toMatchObject({completed:true, duration:38, rpe:'bien'}); expect(Object.values(dia.training.log)[0][0].reps).toBe(9);
  await tab(page, 'hoy'); await expect(page.locator('[data-f="training.completed"]')).toBeChecked();
});
test('Cocina: raciones, pasos y temporizador', async ({page}) => {
  await conPerfil(page); await tab(page, 'dieta'); await page.locator('[data-action=cocinar][data-h=comida]').click(); const m = page.locator('#modo'), antes = await m.locator('.cook-steps').innerText(); await m.locator('[data-m=rac][data-d="1"]').click(); await expect(m.locator('.raciones b')).toHaveText('2'); expect(await m.locator('.cook-steps').innerText()).not.toBe(antes);
  await m.locator('[data-m=done]').click(); await expect(m.locator('.cook-step').first()).toHaveClass(/done/); await page.keyboard.press('Escape'); await expect(m).toBeHidden();
});
test('Dieta: cambiar un plato y deshacer', async ({page}) => {
  await conPerfil(page); await tab(page, 'dieta'); const n = page.locator('.tl-name').nth(1), a = await n.textContent(); await page.locator('[data-action=plato-cambiar][data-h=comida]').click(); const nuevo = await page.locator('.alt b').first().textContent(); await page.locator('.alt').first().click(); await expect(n).toHaveText(nuevo); await page.locator('#toast button').click(); await expect(n).toHaveText(a);
  const sem = await page.locator('.wk').innerText(); await page.locator('[data-action=semana-otra]').click(); expect(await page.locator('.wk').innerText()).not.toBe(sem);
});
test('Hoy: marcar cosas se guarda y sube el porcentaje', async ({page}) => {
  await conPerfil(page); await page.locator('.check:has([data-f="meals.desayuno"])').click(); await page.locator('.glass').nth(3).click(); await page.locator('[data-action=sleep-target]').click(); await page.locator('[data-f=weight]').fill('75,8'); await expect(page.locator('#ring-pct')).not.toHaveText('0');
  await page.waitForTimeout(500); const d = Object.values((await estado(page)).days)[0]; expect(d.meals.desayuno).toBe(true); expect(d.waterMl).toBe(1000); expect(d.sleep.hours).toBe(8); expect(d.weight).toBe(75.8); await page.reload(); await listo(page); await expect(page.locator('[data-f="meals.desayuno"]')).toBeChecked();
});
test('El ejemplo no toca los datos propios', async ({page}) => {
  await page.goto('/'); await listo(page); await page.locator('[data-o=demo]').click(); await expect(page.locator('#demo-bar')).toBeVisible(); await expect(page.locator('#subtitle')).toContainText('Alex'); for (const t of ['dieta','entreno','calendario','progreso']) await tab(page, t); await expect(page.locator('#ch-weight')).toBeVisible();
  await page.reload(); await listo(page); await expect(page.locator('#demo-bar')).toBeVisible(); expect(await estado(page)).toBeNull(); await page.locator('#demo-bar button').click(); await expect(page.locator('#onb')).toBeVisible(); await expect(page.locator('[data-o=empezar]')).toHaveText('Crear mi plan'); expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});
test('Salud delicada: sin calorías ni menú en toda la app', async ({page}) => {
  await conPerfil(page, {salud:['tca'], altura:null, peso:null, objetivo:''}); for (const t of ['hoy','dieta','entreno','calendario','progreso']){ await tab(page, t); await expect(page.locator('#view')).not.toContainText(/kcal|calorías quem|NaN|undefined|Peso \(kg/); } await page.locator('.gear').click(); await expect(page.locator('.perfil')).not.toContainText('Altura');
  await tab(page, 'dieta'); await page.fill('#extra-t', 'Pan'); await page.locator('#extra-form button').click(); await expect(page.locator('.enviar').first()).toHaveText(/Enviar a…/);
});
test('Ajustes: editar el perfil, copia de seguridad y recuperarla', async ({page}) => {
  await conPerfil(page, {}, {name:'Marta', tel:''}); await page.locator('.gear').click(); await page.locator('[data-paso=objetivo]').click(); await page.locator('#onb').getByText('Ganar músculo').click(); await page.locator('[data-o=sigue]').click(); await expect(page.locator('#toast')).toContainText('Plan actualizado'); expect((await estado(page)).perfil.objetivo).toBe('ganar');
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('[data-action=export-json]').click()]), f = await d.path(), copia = JSON.parse(readFileSync(f, 'utf8')); expect(copia.perfil.nombre).toBe('Alex');
  await page.locator('[data-action=wipe]').click(); await page.fill('#wipe-t', 'borrar'); await page.locator('[data-action=wipe-si]').click(); await expect(page.locator('#onb')).toBeVisible(); await page.setInputFiles('#import-file', {name:'copia.json', mimeType:'application/json', buffer:readFileSync(f)}); await page.locator('[data-action=import-si]').click(); await expect(page.locator('#onb')).toBeHidden(); const s = await estado(page); expect(s.perfil).toEqual(copia.perfil); expect(s.contacts).toEqual(copia.contacts);
});
test('Funciona sin conexión y no borra las cachés de otra app', async ({page, context}) => {
  await page.goto('/'); await page.evaluate(() => caches.open('otra-app-v1').then(c => c.put('/x', new Response('hola')))); await conPerfil(page); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(async () => (await (await caches.open((await caches.keys()).find(k => k.startsWith('vektra-')))).keys()).length > 30);
  await page.reload(); await page.waitForFunction(() => navigator.serviceWorker.controller); await context.setOffline(true); await page.reload(); await listo(page); for (const t of ['dieta','entreno','calendario','progreso','hoy']) await tab(page, t); await expect(page.locator('#subtitle')).toContainText('Alex'); await context.setOffline(false);
  expect(await page.evaluate(() => caches.keys())).toContain('otra-app-v1'); // si otra app del dominio borra la nuestra, se rehace
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('vektra-')) await caches.delete(k); }); await page.reload(); await listo(page); await page.waitForFunction(async () => (await (await caches.open((await caches.keys()).find(k => k.startsWith('vektra-')))).keys()).length > 30); await context.setOffline(true); await page.reload(); await listo(page); await expect(page.locator('#subtitle')).toContainText('Alex'); await context.setOffline(false);
});
for (const [ancho, alto] of [[320, 568], [390, 844], [430, 932]]) test(`Nada se sale de la pantalla a ${ancho} px`, async ({page}) => {
  await page.setViewportSize({width:ancho, height:alto}); await conPerfil(page, {nombre:'Maximiliano José', taper:true, nComidas:5, dias:todos, estilo:'hibrido'}, {name:'Montserrat Fernández de la Fuente', tel:'600111222'});
  const mira = async donde => { const mal = await page.evaluate(() => { const w = innerWidth, out = []; for (const e of document.querySelectorAll('#view *, #sheet *, .onb *, #tabs *')){ const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1) && !e.closest('.daychips, .scroll-x, .cook-steps, svg, .tl-time')) out.push(e.tagName + '.' + e.className + ' ' + (e.textContent || '').slice(0, 30)); } for (const b of document.querySelectorAll('button, .btn')) if (b.offsetWidth && b.scrollWidth > b.clientWidth + 2) out.push('botón cortado: ' + b.textContent.trim().slice(0, 40)); return out.slice(0, 5); }); expect(mal, donde).toEqual([]); };
  for (const t of ['hoy','dieta','entreno','calendario','progreso']){ await tab(page, t); await mira(t); } await tab(page, 'dieta'); await page.locator('[data-action=diet-view][data-v=compra]').click(); await mira('compra'); await page.locator('.enviar .icon').click(); await mira('enviar'); await page.keyboard.press('Escape'); await page.locator('[data-action=diet-view][data-v=tapers]').click(); await mira('tápers'); await page.locator('.gear').click(); await mira('ajustes');
  for (const paso of ['tu','salud','cuerpo','entreno','material','gustos','comidas','compra']){ await page.locator(`[data-paso=${paso}]`).click(); await mira('paso ' + paso); await page.locator('[data-o=cancelar]').click(); }
});
test('Todo lo que se toca tiene nombre', async ({page}) => {
  await conPerfil(page, {dias:todos, taper:true}); const sin = async () => page.evaluate(() => [...document.querySelectorAll('button, a[href], input:not([type=hidden]):not(.hidden), textarea')].filter(e => e.offsetWidth && !e.closest('[aria-hidden=true]') && e.getAttribute('aria-hidden') !== 'true').filter(e => !(e.getAttribute('aria-label') || e.textContent.trim() || (e.labels && e.labels.length && e.labels[0].textContent.trim()))).map(e => e.outerHTML.slice(0, 120)));
  for (const t of ['hoy','dieta','entreno','calendario','progreso']){ await tab(page, t); expect(await sin(), t).toEqual([]); } await page.locator('.gear').click(); expect(await sin()).toEqual([]);
});
