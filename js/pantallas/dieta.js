/* Pantalla DIETA: menú, compra y tápers. */
import { $, app, toast, haptic, openModal, closeModal, emptyState } from '../ui.js';
import { ICON, catOf, esc, fmt, hm, todayISO, addDays, mondayOf, weekday, daysBetween, parse, weekRange, shortDate, DAY_NAMES, WEEK_ORDER, min1 } from '../util.js';
import { state, plan, cuidado, hayMenu, huecos, HUECOS, ORDEN, menuDia, nota, idsDe, cambiarPlato, regenerarSemana, limiteMenu, compra, semanaCompra, tachado, saveSoon, save, pasosTaper, tareasNoche, olvidarDias } from '../estado.js';
import { alternativas, etiqueta } from '../motor/menu.js';
import { ALERGIAS } from '../datos/alimentos.js';
import { openCook } from '../modos.js';
import { botonEnviar } from './enviar.js';

let vista = 'menu', sel = null, mon = null;
export const verDieta = (v, d = null) => { vista = v; sel = d || todayISO(); mon = null; };

const nombresAl = l => l.map(a => ALERGIAS[a].split(' (')[0].toLowerCase()).join(' ni ');
/* «Mira la etiqueta»: productos que algunas marcas hacen con algo a lo que esta persona es alérgica. */
const ojoTxt = l => l.length ? `Mira que no lleve ${nombresAl(l)}` : '';
export function macroCard(d){
  const t = menuDia(d).total, o = plan.obj; if (!t.kcal) return '';
  const filas = [['Energía', t.kcal, o.kcal, o.kcal[1]*1.18, 'kcal', '--amber'], ['Proteína', t.p, o.p, o.p[1]*1.25, 'g', '--blue'], ['Grasa', t.g, o.g, o.g[1]*1.25, 'g', '--violet']];
  return `<div class="macro"><div class="row between" style="align-items:flex-end"><div><div class="eyebrow">Total del día</div><div class="kcal">${fmt(t.kcal, 0)}<span>kcal</span></div></div><div class="small muted hc">${fmt(t.hc, 0)} g de hidratos<br>Objetivo <span style="white-space:nowrap">${fmt(o.kcal[0], 0)}–${fmt(o.kcal[1], 0)}</span></div></div>
    <div class="gauge">${filas.map(([l, v, [a, b], max, u, c]) => { const ok = v >= a && v <= b; return `<div class="gauge-row" style="--c:var(${c})"><span class="lbl">${l}</span><div class="gtrack" aria-hidden="true"><div class="band" style="left:${(a/max*100).toFixed(1)}%;width:${((b-a)/max*100).toFixed(1)}%"></div><div class="fillbar" style="width:${Math.min(100, v/max*100).toFixed(1)}%"></div></div><span class="val">${fmt(v, 0)}<small>${ok ? '<span class="ok-ico">✓</span> en rango' : `<span class="warn-ico">●</span> ${a}–${b} ${u}`}</small></span></div>`; }).join('')}</div></div>`;
}
export function timeline(d, {cambiar = false} = {}){
  const p = menuDia(d).platos, hs = ORDEN.filter(h => p[h]); if (!hs.length) return emptyState('No hay menú guardado para este día.');
  return `<div class="tl">${hs.map(h => { const x = p[h], [col, ico] = catOf(x);
    return `<div class="tl-item" style="--c:var(${col})"><div class="tl-time"><span class="cat">${ico}</span><b>${hm(plan.horas[h])}</b><span>${HUECOS[h]}</span></div>
      <div class="tl-card"><div class="row between" style="align-items:flex-start"><b class="tl-name">${esc(x.name)}</b>${x.fish ? '<span class="pill fish">Pescado</span>' : ''}</div>
        <details ${h === 'comida' || h === 'cena' ? 'open' : ''}><summary class="small muted">Ingredientes</summary><ul class="ing">${x.items.map(i => { const o = ojoTxt(etiqueta(i.id, plan.P)); return `<li><span>${esc(i.n)}${o ? `<small class="ojo">${esc(o)}</small>` : ''}</span><b>${esc(i.txt)}</b></li>`; }).join('')}</ul></details>
        <div class="row wrap chips"><span class="pill">${x.kcal} kcal</span><span class="pill">${x.p} g prot.</span><span class="pill prep">${esc(nota(d, h))}</span></div>
        <div class="row tl-acc">${x.pasos(1).length ? `<button class="small" data-action="cocinar" data-d="${d}" data-h="${h}">${ICON.pot} Receta</button>` : ''}${cambiar && h !== 'pre' ? `<button class="small" data-action="plato-cambiar" data-d="${d}" data-h="${h}">${ICON.swap} Cambiar</button>` : ''}</div></div></div>`; }).join('')}</div>`;
}
const pestanas = () => { const v = [['menu','Menú'],['compra','Compra']]; if (plan.P.taper) v.push(['tapers','Tápers']); return `<div class="segtabs" role="tablist" aria-label="Dieta">${v.map(([k, l]) => `<button role="tab" aria-selected="${vista === k}" class="${vista === k ? 'on' : ''}" data-action="diet-view" data-v="${k}">${l}</button>`).join('')}</div>`; };
export function subtitulo(){ if (cuidado()) return 'Comer bien, sin contar'; return `Semana del ${weekRange(vista === 'compra' ? mon || semanaCompra() : mondayOf(sel || todayISO()))}`; }
export function renderDieta(){
  if (!sel) sel = todayISO(); if (vista === 'tapers' && !(hayMenu() && plan.P.taper)) vista = 'menu';
  if (cuidado()){ $('view').innerHTML = guia() + listaManual(true); return; }
  $('view').innerHTML = pestanas() + ({menu:menuHTML, compra:compraHTML, tapers:tapersHTML})[vista]();
}
function menuHTML(){
  const hoy = todayISO(), d = sel, lun = mondayOf(d), chips = []; for (let x = hoy; x <= limiteMenu() && chips.length < 14; x = addDays(x, 1)) chips.push(x); if (!chips.includes(d)) chips.unshift(d);
  return `<div class="daychips">${chips.map(x => { const i = daysBetween(hoy, x); return `<button class="dchip ${x === d ? 'on' : ''}" data-action="diet-day" data-d="${x}" ${x === d ? 'aria-current="date"' : ''}><span>${i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : DAY_NAMES[weekday(x)].slice(0, 3)}</span><b>${parse(x).getDate()}</b></button>`; }).join('')}</div>
  <section class="card"><div class="row between"><h2>${DAY_NAMES[weekday(d)]} ${parse(d).getDate()}</h2><button class="ghost small" data-action="goto-day" data-d="${d}">Ver el día</button></div>${macroCard(d)}</section>
  <section class="card"><h2><span class="tag" style="--c:var(--amber)"></span>Comidas del día</h2>${timeline(d, {cambiar:d >= hoy})}</section>
  <section class="card"><h2>La semana de un vistazo</h2><div class="wk"><div class="wk-row wk-h"><span></span><span>Comida</span><span>Cena</span></div>
    ${WEEK_ORDER.map(w => { const x = addDays(lun, (w + 6) % 7), p = menuDia(x).platos; return `<button class="wk-row ${x === d ? 'on' : ''}" data-action="diet-day" data-d="${x}"><b>${DAY_NAMES[w].slice(0, 3)}</b><span>${esc((p.comida || {}).name || '—')}</span><span>${esc((p.cena || {}).name || '—')}</span></button>`; }).join('')}</div>
    ${addDays(lun, 6) >= hoy ? `<button class="list-btn center" data-action="semana-otra" data-mon="${lun}">${ICON.swap} Proponme otra semana</button>` : ''}</section>
  <section class="card"><h2>Tu dieta</h2><div class="stat"><span>Objetivo diario</span><b>${fmt(plan.obj.centro.kcal, 0)} kcal · ${plan.obj.centro.p} g prot.</b></div><button class="list-btn center" data-action="editar-paso" data-paso="dieta">Cambiar dieta, alergias o gustos</button><p class="small muted">Cantidades orientativas, calculadas con una fórmula. Con alergias, lee siempre la etiqueta: la app no puede ver trazas ni marcas.</p></section>`;
}
/* ---------- Cambiar un plato ---------- */
function cambiarHoja(d, h){
  const ids = idsDe(d), alt = alternativas(ids[h], h, plan.P, plan.obj, ids).slice(0, 14), a = menuDia(d).platos[h];
  openModal(`<h2>Cambiar ${min1(HUECOS[h])}</h2><p class="small muted">Ahora: ${esc(a.name)}. Las cantidades se ajustan solas a tu objetivo.</p>
    ${alt.length ? alt.map(x => { const [col, ico] = catOf(x.plato); return `<button class="alt" style="--c:var(${col})" data-action="plato-poner" data-d="${d}" data-h="${h}" data-id="${x.id}"><span class="cat">${ico}</span><span class="grow"><b>${esc(x.plato.name)}</b><small>${x.plato.kcal} kcal · ${x.plato.p} g prot. · ${x.plato.t} min${x.encaja ? '' : ' · se sale un poco del objetivo'}</small></span></button>`; }).join('') : emptyState('Con tus filtros no hay más opciones para este momento.')}
    <button class="ghost list-btn center" data-action="close">Cancelar</button>`);
}
/* ---------- Compra ---------- */
function compraHTML(){
  if (!mon) mon = semanaCompra(); const esta = mondayOf(todayISO()), prox = addDays(esta, 7), c = compra(mon), items = c.grupos.flatMap(g => g.items), hechos = items.filter(i => tachado(mon, i.id)).length;
  return `<div class="seg semsel" role="group" aria-label="Semana">${[[esta,'Esta semana'],[prox,'La que viene']].map(([m, l]) => `<button data-action="compra-sem" data-mon="${m}" class="${m === mon ? 'on' : ''}" aria-pressed="${m === mon}">${l}</button>`).join('')}</div>
  <section class="card"><div class="eyebrow">Del ${shortDate(c.desde)} al ${shortDate(c.hasta)}</div><div class="shop-total" style="margin-top:8px"><b>≈ ${c.eur} €</b><span class="small muted" id="shop-n">${hechos} de ${items.length}</span></div><div class="progress-line"><div id="shop-bar" style="width:${items.length ? Math.round(hechos/items.length*100) : 0}%"></div></div>
    <p class="small muted">Marca lo que ya tienes en casa: no se enviará.</p><div id="env-caja">${botonEnviar(mon)}</div></section>
  <section class="card" style="--c:var(--teal)">${c.grupos.map(g => `<h3>${esc(g.titulo[0] + g.titulo.slice(1).toLowerCase())}</h3>${g.items.map(i => { const on = tachado(mon, i.id); return `<label class="check ${on ? 'done' : ''}"><input type="checkbox" data-shop="${i.id}" ${on ? 'checked' : ''}><span><span class="txt">${esc(i.texto)}</span>${i.ojo.length ? `<span class="sub ojo">${esc(ojoTxt(i.ojo))}</span>` : ''}</span></label>`; }).join('')}`).join('')}
    ${c.basicos.length ? `<h3>Básicos</h3><p class="small">${esc(c.basicos.join(', '))}</p>` : ''}</section>
  ${listaManual()}<p class="small muted center">El precio es orientativo: cambia según la tienda y la zona.</p>`;
}
function listaManual(solo = false){
  return `<section class="card" style="--c:var(--violet)"><h2><span class="tag"></span>${solo ? 'Mi lista de la compra' : 'Añadir a la lista'}</h2>${state.extras.map((x, i) => `<div class="extra"><label class="check ${x.on ? 'done' : ''}"><input type="checkbox" data-extra="${i}" ${x.on ? 'checked' : ''}><span class="txt">${esc(x.t)}</span></label><button class="icon ghost" data-action="extra-del" data-i="${i}" aria-label="Quitar ${esc(x.t)}">${ICON.x}</button></div>`).join('')}
    <form class="row" id="extra-form"><input id="extra-t" class="grow" maxlength="80" placeholder="Café, papel de cocina…" aria-label="Producto"><button class="primary">Añadir</button></form>${solo ? `<div id="env-caja">${state.extras.some(x => !x.on) ? botonEnviar(mondayOf(todayISO())) : ''}</div>` : ''}</section>`;
}
export function marcarCompra(el){
  if (el.dataset.extra !== undefined){ const x = state.extras[+el.dataset.extra]; if (x) x.on = el.checked; }
  else { const w = state.shopChecks[mon] || (state.shopChecks[mon] = {}); if (el.checked) w[el.dataset.shop] = true; else delete w[el.dataset.shop]; for (const k of Object.keys(state.shopChecks)) if (k < addDays(mondayOf(todayISO()), -7)) delete state.shopChecks[k]; }
  el.closest('label').classList.toggle('done', el.checked); haptic(8); saveSoon();
  const t = [...document.querySelectorAll('[data-shop]')], n = t.filter(x => x.checked).length; if ($('shop-n')){ $('shop-n').textContent = `${n} de ${t.length}`; $('shop-bar').style.width = `${t.length ? Math.round(n/t.length*100) : 0}%`; if (t.length && n === t.length) toast('Compra completa ✓'); }
  if ($('env-caja')) $('env-caja').innerHTML = cuidado() && !state.extras.some(x => !x.on) ? '' : botonEnviar(cuidado() ? mondayOf(todayISO()) : mon);
}
export function anadirExtra(){ const i = $('extra-t'), t = i.value.trim(); if (!t) return; state.extras.push({t:t.slice(0, 80), on:false}); save(); app.renderKeepScroll(); $('extra-t').focus({preventScroll:true}); }
/* ---------- Tápers ---------- */
function tapersHTML(){
  const hoy = todayISO(), este = mondayOf(hoy), prox = addDays(este, 7), dia = plan.P.prepDia, fechaDe = m => addDays(m, dia === 6 ? -2 : -1), lun = dia === null ? este : fechaDe(este) >= hoy ? este : prox, pasos = pasosTaper(lun), noches = [];
  for (let d = hoy; d < addDays(hoy, 7); d = addDays(d, 1)){ const t = tareasNoche(d); if (t.length) noches.push({d, t}); }
  return `${pasos.length ? `<section class="card" style="--c:var(--amber)"><div class="eyebrow">${DAY_NAMES[dia]} ${shortDate(fechaDe(lun))}</div><h2>Cocinar para la semana</h2><p class="small muted">Dejas hechas las comidas de entre semana. Los primeros días, a la nevera. El resto, al congelador.</p><ol class="pasos">${pasos.map(t => `<li>${esc(t)}</li>`).join('')}</ol><button class="primary list-btn center" data-action="cocinar-tapers" data-mon="${lun}">${ICON.pot} Modo cocina</button></section>` : ''}
  <section class="card" style="--c:var(--violet)"><h2><span class="tag"></span>Noche a noche</h2>${noches.length ? noches.map(({d, t}) => `<div class="night"><h3>${d === hoy ? 'Esta noche' : `${DAY_NAMES[weekday(d)]} ${parse(d).getDate()}`}</h3>${t.map((x, i) => { const k = `n:${d}:${i}`, on = !!state.cookDone[k]; return `<label class="check ${on ? 'done' : ''}"><input type="checkbox" data-hecho="${k}" ${on ? 'checked' : ''}><span class="txt">${esc(x.t)}</span></label>`; }).join('')}</div>`).join('') : '<p class="muted">Nada que preparar.</p>'}</section>
  <section class="card"><h2>Para que no se estropee</h2><ul class="todo" style="--c:var(--teal)"><li>Enfría lo cocinado en menos de 2 horas y a la nevera.</li><li>En la nevera, 2 días como mucho. Lo demás, al congelador con la fecha.</li><li>Descongela en la nevera la noche antes, nunca en la encimera.</li><li>Recalienta hasta que humee.</li></ul></section>`;
}
/* ---------- Guía sin números (modo cuidado) ---------- */
function guia(){ return `<section class="card"><h2><span class="tag" style="--c:var(--teal)"></span>Un plato que funciona</h2><p>En tu caso no calculamos calorías ni cantidades. Es mejor que lo haga tu médico o dietista contigo.</p><div class="platazo" role="img" aria-label="Medio plato de verdura, un cuarto de proteína y un cuarto de hidratos"><span>Verdura<small>medio plato</small></span><span>Proteína<small>un cuarto</small></span><span>Hidratos<small>un cuarto</small></span></div>
    <ul class="todo" style="--c:var(--teal)"><li>Come a horas parecidas, sin saltarte comidas.</li><li>Fruta de postre y agua para beber.</li><li>Legumbres dos o tres veces por semana y pescado otras dos, si los comes.</li><li>Que haya sitio para lo que te gusta.</li></ul></section>`; }

export const acciones = {
  'diet-view':el => { vista = el.dataset.v; mon = null; app.render(); scrollTo(0, 0); }, 'diet-day':el => { sel = el.dataset.d; app.render(); scrollTo(0, 0); }, 'ir-compra':() => { verDieta('compra'); app.setTab('dieta'); },
  'compra-sem':el => { mon = el.dataset.mon; app.renderKeepScroll(); }, 'plato-cambiar':el => cambiarHoja(el.dataset.d, el.dataset.h),
  'plato-poner':el => { const {d, h, id} = el.dataset, antes = idsDe(d)[h]; cambiarPlato(d, h, id); closeModal(); app.renderKeepScroll(); toast('Plato cambiado', {t:'Deshacer', f:() => { cambiarPlato(d, h, antes); app.renderKeepScroll(); }}); },
  'semana-otra':el => { const m = el.dataset.mon, copia = JSON.stringify(state.weeks[m]); regenerarSemana(m); app.renderKeepScroll(); toast('Semana nueva lista', {t:'Deshacer', f:() => { state.weeks[m] = JSON.parse(copia); olvidarDias(); save(); app.renderKeepScroll(); }}); },
  'extra-del':el => { state.extras.splice(+el.dataset.i, 1); save(); app.renderKeepScroll(); },
  'cocinar-tapers':el => { const m = el.dataset.mon; openCook('Cocinar para la semana', () => pasosTaper(m), `p:${m}`); }
};
export { huecos };
