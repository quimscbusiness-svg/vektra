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
  await page.evaluate(([p, c]) => { __tf.E.crearPerfil(p, {contacto:c, acuerdo:true}); }, [{...BASE, ...extra}, contacto]); await page.goto('/index.html' + q); await page.waitForFunction(() => window.__tf); await listo(page);
}
const estado = page => page.evaluate(() => JSON.parse(localStorage.getItem('vektra.v1')));
const todos = [0,1,2,3,4,5,6];

test('Una persona nueva crea su plan paso a paso', async ({page}) => {
  await page.goto('/'); await listo(page); const o = page.locator('#onb'), sigue = o.locator('[data-o=sigue]'), T = t => o.getByText(t, {exact:true}).first().click();
  await T('Crear mi plan'); await expect(o.locator('.acuerdo input:checked')).toHaveCount(0); await sigue.click(); await expect(page.locator('#toast')).toContainText('casillas'); await o.locator('[data-c=_mayor]').check(); await sigue.click(); await expect(o.locator('.onb-n')).toHaveText('1/13'); await o.locator('[data-c=_salud]').check(); await sigue.click();
  await sigue.click(); await expect(page.locator('#toast')).toContainText('nombre'); await expect(o.locator('.onb-n')).toHaveText('2/13');
  await page.fill('[data-t=nombre]', 'Lucía'); await T('Mujer'); await page.fill('[data-n=edad]', '29'); await sigue.click();
  await sigue.click(); await expect(page.locator('#toast')).toContainText('respuestas'); await T('No, nada de la lista'); await sigue.click(); await page.fill('[data-n=altura]', '165'); await page.fill('[data-n=peso]', '62,5'); await sigue.click(); await T('Perder grasa'); await sigue.click();
  await page.reload(); await listo(page); await T('Seguir donde lo dejé'); await expect(o.locator('.onb-n')).toHaveText('6/13');
  await T('Casi siempre sentado'); await sigue.click(); await T('Fuerza y cardio'); for (const d of [1,3,5]) await o.locator(`.dias [data-v="${d}"]`).click(); await sigue.click();
  await T('Gomas elásticas'); await T('Ya entreno'); await sigue.click(); await T('Vegetariana'); await T('Frutos secos'); await sigue.click(); await T('Champiñones'); await sigue.click(); await sigue.click(); await sigue.click();
  await T('Otra persona'); await page.fill('[data-t=_cn]', 'Marc'); await page.fill('[data-t=_ct]', '600111222'); await expect(sigue).toHaveText('Crear mi plan'); await sigue.click();
  await expect(o.locator('h1')).toHaveText('Listo, Lucía'); await expect(o.locator('.res-k .kcal')).toContainText('kcal'); await o.locator('[data-o=fin]').click();
  await expect(page.locator('#subtitle')).toContainText('Lucía'); const s = await estado(page); expect(s.perfil).toMatchObject({peso:62.5, dieta:'vegetariana', alergias:['frutos'], noGusta:['champis'], dias:[1,3,5], cuidado:false}); expect(s.contacts[0].name).toBe('Marc'); expect(s.legal.version).toBe(await page.evaluate(() => __tf.legal)); expect(Object.keys(s.perfil).filter(k => k.startsWith('_') || k === 'salud')).toEqual([]);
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
  await conPerfil(page, {cuidado:true, altura:null, peso:null, objetivo:''}); for (const t of ['hoy','dieta','entreno','calendario','progreso']){ await tab(page, t); await expect(page.locator('#view')).not.toContainText(/kcal|calorías quem|NaN|undefined|Peso \(kg/); } await page.locator('.gear').click(); await expect(page.locator('.perfil').first()).not.toContainText('Altura');
  await tab(page, 'dieta'); await page.fill('#extra-t', 'Pan'); await page.locator('#extra-form button').click(); await expect(page.locator('.enviar').first()).toHaveText(/Enviar a…/);
});
test('Ajustes: editar el perfil, copia de seguridad y recuperarla', async ({page}) => {
  await conPerfil(page, {}, {name:'Marta', tel:''}); await page.locator('.gear').click(); await page.locator('[data-paso=objetivo]').click(); await page.locator('#onb').getByText('Ganar músculo').click(); await page.locator('[data-o=sigue]').click(); await expect(page.locator('#toast')).toContainText('Plan actualizado'); expect((await estado(page)).perfil.objetivo).toBe('ganar');
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('[data-action=export-json]').click().then(() => page.locator('[data-action=copia-abierta]').click())]), f = await d.path(), copia = JSON.parse(readFileSync(f, 'utf8')); expect(copia.perfil.nombre).toBe('Alex');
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
  const mira = async donde => { const mal = await page.evaluate(() => { const w = innerWidth, out = []; for (const e of document.querySelectorAll('#view *, #sheet *, .onb *, #tabs *')){ const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1) && !e.closest('.daychips, .scroll-x, .cook-steps, svg, .tl-time')) out.push(e.tagName + '.' + e.className + ' ' + (e.textContent || '').slice(0, 30)); } for (const b of document.querySelectorAll('button, .btn')) if (b.offsetWidth && b.scrollWidth > b.clientWidth + 2) out.push('botón cortado: ' + b.textContent.trim().slice(0, 40)); for (const i of document.querySelectorAll('button svg, a svg')) if (i.getBoundingClientRect().width > 60) out.push('icono gigante: ' + i.parentElement.textContent.trim().slice(0, 40)); return out.slice(0, 5); }); expect(mal, donde).toEqual([]); };
  for (const t of ['hoy','dieta','entreno','calendario','progreso']){ await tab(page, t); await mira(t); } await tab(page, 'dieta'); await page.locator('[data-action=diet-view][data-v=compra]').click(); await mira('compra'); await page.locator('.enviar .icon').click(); await mira('enviar'); await page.keyboard.press('Escape'); await page.locator('[data-action=diet-view][data-v=tapers]').click(); await mira('tápers'); await page.locator('.gear').click(); await mira('ajustes');
  for (const paso of ['tu','salud','cuerpo','entreno','material','gustos','comidas','compra']){ await page.locator(`[data-paso=${paso}]`).click(); await mira('paso ' + paso); await page.locator('[data-o=cancelar]').click(); }
});
test('Todo lo que se toca tiene nombre', async ({page}) => {
  await conPerfil(page, {dias:todos, taper:true}); const sin = async () => page.evaluate(() => [...document.querySelectorAll('button, a[href], input:not([type=hidden]):not(.hidden), textarea')].filter(e => e.offsetWidth && !e.closest('[aria-hidden=true]') && e.getAttribute('aria-hidden') !== 'true').filter(e => !(e.getAttribute('aria-label') || e.textContent.trim() || (e.labels && e.labels.length && e.labels[0].textContent.trim()))).map(e => e.outerHTML.slice(0, 120)));
  for (const t of ['hoy','dieta','entreno','calendario','progreso']){ await tab(page, t); expect(await sin(), t).toEqual([]); } await page.locator('.gear').click(); expect(await sin()).toEqual([]);
});
/* ---------- Legal, privacidad y seguridad ---------- */
const xss = '"><img src=x onerror="window.__malo=1"><script>window.__malo=1</script>';
test('Menor de 18: no hay plan y no queda nada guardado', async ({page}) => {
  await page.goto('/'); await listo(page); const o = page.locator('#onb'); await o.locator('[data-o=empezar]').click(); await o.locator('[data-c=_mayor]').check(); await o.locator('[data-c=_salud]').check(); await o.locator('[data-o=sigue]').click(); await page.fill('[data-t=nombre]', 'Leo'); await o.getByText('Hombre', {exact:true}).click(); await page.fill('[data-n=edad]', '16'); await o.locator('[data-o=sigue]').click();
  await expect(o.locator('h1')).toContainText('mayores de 18'); expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]); await page.reload(); await listo(page); await expect(o.locator('[data-o=empezar]')).toHaveText('Crear mi plan');
});
test('Los textos legales se leen dentro de la app y como página suelta', async ({page}) => {
  await page.goto('/'); await listo(page); await page.locator('.pie-legal [data-legal=privacidad]').click(); const l = page.locator('#lector'); await expect(l).toBeVisible(); await expect(l.locator('#privacidad h2')).toBeInViewport(); await l.locator('nav a[href="#salud"]').click(); await expect(l.locator('#salud h2')).toBeInViewport(); await page.keyboard.press('Escape'); await expect(l).toBeHidden(); await expect(page.locator('[data-o=empezar]')).toBeVisible();
  await page.goto('/legal.html#condiciones'); await expect(page.locator('#condiciones h2')).toBeInViewport(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.locator('a[href="./"]').first().click(); await listo(page); await expect(page.locator('[data-o=empezar]')).toBeVisible();
});
test('Sin permiso vigente la app no enseña el plan; se puede aceptar o borrar', async ({page}) => {
  await conPerfil(page); await page.evaluate(() => { __tf.state.legal = {version:'0.1', fecha:'2026-01-01'}; __tf.E.save(); }); await page.reload(); await listo(page); const o = page.locator('#onb'); await expect(o.locator('h1')).toHaveText('Han cambiado las condiciones'); await o.locator('[data-o=gate-si]').click(); await expect(o).toBeVisible();
  await o.locator('[data-c=_mayor]').check(); await o.locator('[data-c=_salud]').check(); await o.locator('[data-o=gate-si]').click(); await expect(o).toBeHidden(); await expect(page.locator('#subtitle')).toContainText('Alex'); expect((await estado(page)).legal.version).toBe(await page.evaluate(() => __tf.legal));
  await page.evaluate(() => { __tf.state.legal = null; __tf.E.save(); }); await page.reload(); await listo(page); await o.locator('[data-o=gate-no]').click(); await page.locator('[data-action=retirar-si]').click(); await expect(o.locator('[data-o=empezar]')).toHaveText('Crear mi plan'); expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});
test('Retirar el permiso borra todo de este móvil', async ({page}) => {
  await conPerfil(page, {}, {name:'Marta', tel:''}); await page.evaluate(() => { localStorage.setItem('vektra.v1.dañado', 'x'); localStorage.setItem('otra-app', 'x'); }); await page.locator('.gear').click(); await page.locator('[data-action=retirar]').click(); await page.locator('[data-action=retirar-si]').click(); await expect(page.locator('#onb')).toBeVisible();
  await page.waitForTimeout(700); expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([['otra-app'], []]); await page.reload(); await listo(page); await expect(page.locator('[data-o=empezar]')).toHaveText('Crear mi plan');
});
test('Copia con contraseña: sale cerrada y se recupera entera', async ({page}) => {
  await conPerfil(page, {}, {name:'Marta', tel:''}); await page.locator('.gear').click(); await page.locator('[data-action=export-json]').click(); await page.fill('#copia-k', 'corta'); await page.locator('#copia-form button').click(); await expect(page.locator('#copia-err')).toContainText('8'); await page.fill('#copia-k', 'cuatro gatos verdes'); await page.fill('#copia-k2', 'cuatro gatos verdes');
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#copia-form button').click()]), b = readFileSync(await d.path()); expect(b.toString()).not.toMatch(/Alex|Marta|peso/); await page.locator('[data-action=wipe]').click(); await page.fill('#wipe-t', 'BORRAR'); await page.locator('[data-action=wipe-si]').click(); await expect(page.locator('#onb')).toBeVisible();
  await page.setInputFiles('#import-file', {name:'c.json', mimeType:'application/json', buffer:b}); await page.fill('#copia-k', 'otra cosa'); await page.locator('#copia-abrir button').click(); await expect(page.locator('#copia-err')).toContainText('no es esa'); await page.fill('#copia-k', 'cuatro gatos verdes'); await page.locator('#copia-abrir button').click(); await page.locator('[data-action=import-si]').click(); await expect(page.locator('#onb')).toBeHidden(); expect((await estado(page)).contacts[0].name).toBe('Marta');
});
test('Una copia con código malicioso no ejecuta nada', async ({page}) => {
  await conPerfil(page, {alergias:['soja'], taper:true}, {name:'Marta', tel:''}); const s = await estado(page); let n = 0; const ids = /^(cocina|menu|vegana|vegetariana)$/;
  const ensucia = (o, r = '') => { for (const [k, v] of Object.entries(o)){ if (v && typeof v === 'object') ensucia(v, r + '.' + k); else if (typeof v === 'string' && !/^\d{4}-\d\d-\d\d$|^\d\d:\d\d$/.test(v) && !/legal|dieta|estilo|sexo|objetivo|trabajo|horaEntreno|cardio|dias\.|\.rid|theme|settings\.week/.test(r + '.' + k) && !ids.test(v)){ o[k] = v + xss; n++; } } }; ensucia(s);
  s.perfil.nombre = 'A' + xss; s.contacts[0] = {id:xss, name:xss, tel:xss}; s.envio = {fav:xss, saludo:{[xss]:xss}, alergias:xss}; s.perfil.habitos = [{id:xss, t:xss, s:xss}, {id:'a', t:xss, s:xss}]; s.shopExtras = {[Object.keys(s.weeks)[0]]:[{id:xss, t:xss, on:true}]}; const hoy = new Date().toLocaleDateString('sv-SE'); s.days[hoy] = {notes:xss, training:{type:xss, log:{[xss]:[{reps:xss, kg:xss}]}, rpe:xss}, weight:xss, meals:{[xss]:true}, req:{m:[xss], h:[xss]}}; s.measurements = {[hoy]:{waist:xss}}; expect(n).toBeGreaterThan(5);
  await page.locator('.gear').click(); await page.setInputFiles('#import-file', {name:'c.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(s))}); await page.locator('[data-action=import-si]').click(); if (await page.locator('#onb [data-o=gate-si]').isVisible()) throw new Error('no debía pedir permiso');
  for (const t of ['hoy','dieta','entreno','calendario','progreso']) await tab(page, t); await tab(page, 'dieta'); for (const v of ['tapers','compra']) await page.locator(`[data-action=diet-view][data-v=${v}]`).click(); await page.locator('.enviar .icon, button.enviar').first().click(); await page.keyboard.press('Escape'); await page.locator('.gear').click(); await page.reload(); await listo(page); await page.waitForTimeout(300);
  expect(await page.evaluate(() => [window.__malo, document.querySelectorAll('img[src=x], #view script, #sheet script').length])).toEqual([undefined, 0]);
});
test('La política de seguridad bloquea código ajeno y conexiones fuera', async ({page}) => {
  await conPerfil(page); const r = await page.evaluate(async () => { const v = []; document.addEventListener('securitypolicyviolation', e => v.push(e.effectiveDirective)); const s = document.createElement('script'); s.textContent = 'window.__malo=1'; document.body.append(s); const i = new Image(); i.src = 'https://ejemplo.invalid/x.png'; let f = 'pasa'; try{ await fetch('https://ejemplo.invalid/'); }catch(e){ f = 'bloqueada'; } await new Promise(x => setTimeout(x, 200)); return {f, malo:window.__malo, v:[...new Set(v)].sort()}; });
  errores = []; fuera = []; expect(r).toEqual({f:'bloqueada', malo:undefined, v:['connect-src','img-src','script-src-elem']});
});
test.describe('Sin service worker', () => { test.use({serviceWorkers:'block'});
test('Ni siquiera un archivo propio puede ejecutar texto como código', async ({page}) => {
  await page.route('**/js/prueba.js', r => r.fulfill({contentType:'text/javascript', body:"window.__ev = 'pasa'; try{ (0, eval)('1'); }catch(e){ window.__ev = 'bloqueado'; }"})); await conPerfil(page); await page.evaluate(() => { const s = document.createElement('script'); s.src = 'js/prueba.js'; document.body.append(s); }); await page.waitForFunction(() => window.__ev); expect(await page.evaluate(() => window.__ev)).toBe('bloqueado'); errores = [];
}); test('Aviso de seguridad: sale el texto y pide actualizar si la versión es vieja', async ({page}) => {
  await page.route('**/aviso.json', r => r.fulfill({json:{minima:'99.0.0', id:'x', texto:'<b>Hola</b>'}})); await conPerfil(page); const a = page.locator('#aviso-seg'); await expect(a).toBeVisible(); await expect(a.locator('p')).toHaveText('<b>Hola</b>'); await expect(a.locator('button')).toHaveText('Actualizar ahora');
}); });
test('Freno por peso bajo: avisa y cambia el plan', async ({page}) => {
  await conPerfil(page, {objetivo:'perder', altura:176, peso:66}); await page.evaluate(() => { const E = __tf.E, d = new Date(); d.setDate(d.getDate() - 1); E.ensureDay(d.toLocaleDateString('sv-SE')).weight = 61.4; E.save(); }); await page.locator('[data-f=weight]').fill('61,2'); await expect(page.locator('#toast')).toContainText('deja de recortar'); await expect(page.locator('#view')).toContainText('habla con tu médico'); await tab(page, 'progreso'); await expect(page.locator('#view')).toContainText('peso bajo');
});
const AXE = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
for (const tema of ['light','dark']) test(`Accesibilidad WCAG 2.1 AA, tema ${tema}`, async ({browser}) => {
  test.slow(); const ctx = await browser.newContext({bypassCSP:true, viewport:{width:390, height:844}, colorScheme:tema, reducedMotion:'reduce', baseURL:'http://localhost:4174'}), page = await ctx.newPage(), mal = [];
  const mira = async donde => { await page.waitForTimeout(80); await page.evaluate(AXE + ';0'); const r = await page.evaluate(() => axe.run(document, {runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(x => x.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ') + (n.any[0] && n.any[0].data && n.any[0].data.contrastRatio ? ` ${n.any[0].data.contrastRatio} ${n.any[0].data.fgColor}/${n.any[0].data.bgColor}` : '')).join(' | ')}`))); if (r.length) mal.push([donde, ...r]); };
  await page.goto('/'); await listo(page); await mira('bienvenida'); await page.locator('[data-o=empezar]').click(); await mira('acuerdo'); await page.goto('/legal.html'); await mira('legal');
  await conPerfil(page, {taper:true, alergias:['sulfitos','soja'], dias:todos}, {name:'Marta', tel:'600111222'}); for (const t of ['hoy','dieta','entreno','calendario','progreso']){ await tab(page, t); await mira(t); }
  await tab(page, 'dieta'); for (const v of ['compra','tapers']){ await page.locator(`[data-action=diet-view][data-v=${v}]`).click(); await mira(v); if (v === 'compra'){ await page.locator('.enviar .icon').click(); await mira('enviar'); await page.keyboard.press('Escape'); } }
  await page.locator('.gear').click(); await mira('ajustes'); for (const p of ['tu','salud','cuerpo','objetivo','entreno','material','gustos','comidas','compra']){ await page.locator(`[data-paso=${p}]`).click(); await mira('paso ' + p); await page.locator('[data-o=cancelar]').click(); } await page.locator('[data-action=export-json]').click(); await mira('copia'); await page.keyboard.press('Escape');
  await tab(page, 'dieta'); await page.locator('[data-action=diet-view][data-v=menu]').click(); await page.locator('[data-action=cocinar]').first().click(); await mira('cocina'); await page.keyboard.press('Escape'); await tab(page, 'entreno'); await page.locator('[data-action=empezar]').click(); await mira('entreno guiado'); await ctx.close(); expect(mal).toEqual([]);
});
