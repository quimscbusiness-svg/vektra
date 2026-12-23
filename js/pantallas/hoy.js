/* Pantalla HOY: qué toca ahora y las casillas del día. */
import { $, app, toast, haptic, confeti, seg } from '../ui.js';
import { ICON, TIPO, catOf, esc, fmt, hm, longDate, todayISO, addDays, weekday, daysBetween, mondayOf, num, DAY_NAMES, reduceMotion, min1 } from '../util.js';
import { state, plan, cuidado, hayMenu, huecos, HUECOS, menuDia, nota, tareasNoche, plannedFor, sesion, kindOf, getDay, ensureDay, blankDay, dayItems, dayParts, reqDe, sleepHours, saveSoon, save, vigilarPeso, pesoMuyBajo, GLASS_ML, compra, semanaCompra, tachado, G, limiteMenu } from '../estado.js';
import { openCook, openEntreno, avisoCocina } from '../modos.js';
import { botonEnviar } from './enviar.js';
import { macroCard, timeline } from './dieta.js';
import { tarjetaSesion } from './entreno.js';
import { nativo } from '../almacen.js';

export let sel = todayISO();
export const verDia = d => { sel = d; };
let actuado = false, mostrado = 0;

function anillos(d, day){ const p = dayParts(d, day), c = a => ({done:a.filter(Boolean).length, total:a.length});
  return [{key:'meals', label:'Comidas', color:'--amber', ...c(p.comidas)}, {key:'habits', label:'Hábitos', color:'--teal', ...c(p.habitos)}, {key:'body', label:p.cuerpo.length > 1 ? 'Entreno y sueño' : 'Sueño', short:p.cuerpo.length > 1 ? 'Cuerpo' : 'Sueño', color:'--blue', ...c(p.cuerpo)}]; }
/* Tres flechas que se llenan de abajo arriba: comidas, hábitos y cuerpo. */
const FLECHA = 'M0 170L74.5 21H53.5L64 0H109V54H94L36 170Z';
function vectores(r){ return `<svg viewBox="0 0 221 170" role="img" aria-label="Progreso del día"><defs>${r.map((_, i) => `<clipPath id="vk-${i}"><path transform="translate(${i*56} 0)" d="${FLECHA}"/></clipPath>`).join('')}</defs>${r.map((x, i) => `<g clip-path="url(#vk-${i})"><rect x="${i*56}" width="109" height="170" fill="var(--track)"/><rect id="ring-${x.key}" class="prog" x="${i*56}" width="109" height="170" fill="var(${x.color})"/></g>`).join('')}</svg>`; }
function cuenta(el, to){ if (!el) return; const from = mostrado; mostrado = to; if (reduceMotion() || from === to){ el.textContent = to; return; } const t0 = performance.now(); const paso = t => { const k = Math.min(1, (t - t0)/500), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from)*e); if (k < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); }

const ahora = () => { const n = new Date(); return n.getHours()*60 + n.getMinutes(); };
function avisos(d, day){
  const out = [];
  if (day && day.sick) out.push(['info','Día de baja: no cuenta como fallo ni rompe la racha. Descansa y, si no mejoras, consulta a un médico.']);
  if (day && day.sleep.hours != null && day.sleep.hours < 6 && !['descanso','paseo','movilidad'].includes(kindOf(plannedFor(d)))) out.push(['bad','Has dormido menos de 6 h. Hoy va mejor un paseo o movilidad que un entreno duro.', d === todayISO() && !day.training.completed ? '<button class="small" data-action="suave-hoy">Cambiar por un paseo</button>' : '']);
  if (d === todayISO() && state.freno) out.push(['info', plan.obj.aviso]);
  else if (d === todayISO() && pesoMuyBajo()) out.push(['info','Tu peso está por debajo de lo recomendado para tu altura. Coméntalo con tu médico, sobre todo si has bajado sin buscarlo.']);
  if (d !== todayISO() || !state.settings.reminders) return out;
  const m = ahora(), H = plan.horas, r = reqDe(d, day);
  if (m >= H.despertar && m < H.despertar + 300 && !(day && day.sleep.wake)) out.push(['warn','Apunta cómo has dormido esta noche.']);
  const cama = H.dormir < 300 ? H.dormir + 1440 : H.dormir, mm = m < 300 ? m + 1440 : m;
  if (mm >= cama - 45 && mm < cama && r.h.includes('preparar') && !(day && day.habits.preparar)) out.push(['warn','Deja listo lo de mañana y ve cerrando el día.']);
  else if (mm >= cama - 15 && mm < cama + 120) out.push(['warn',`Toca dormir: tu hora es las ${hm(H.dormir)}.`]);
  return out;
}
function siguiente(){
  const hoy = todayISO(), m = ahora(), H = plan.horas, day = getDay(hoy) || blankDay();
  for (const h of huecos()){ const p = menuDia(hoy).platos[h]; if (p && !day.meals[h] && m <= H[h] + 60) return {d:hoy, h, p, t:H[h], falta:H[h] - m}; }
  const tm = addDays(hoy, 1), h = huecos()[0], p = menuDia(tm).platos[h]; return p ? {d:tm, h, p, t:H[h], manana:true} : null;
}
function tarjetaSiguiente(){
  if (!hayMenu()) return ''; const n = siguiente(); if (!n) return ''; const [col] = catOf(n.p);
  const cuando = n.manana ? 'Mañana' : n.falta <= 0 ? 'Ahora' : n.falta < 60 ? `En ${n.falta} min` : `En ${Math.floor(n.falta/60)} h ${n.falta%60 ? n.falta%60 + ' min' : ''}`;
  return `<section class="card next" style="--c:var(${col})"><div class="when"><b>${hm(n.t)}</b><span>${esc(HUECOS[n.h])}</span></div>
    <div class="what"><span class="eyebrow">Siguiente comida · ${cuando}</span><b>${esc(n.p.name)}</b><span class="small muted">${esc(nota(n.d, n.h))} · ${n.p.kcal} kcal</span></div>
    <button class="next-go" data-action="cocinar" data-d="${n.d}" data-h="${n.h}">${ICON.pot} Cómo se hace</button></section>`;
}
function tarjetaNoche(d){
  const t = tareasNoche(d); if (!t.length) return '';
  return `<section class="card" style="--c:var(--violet)"><h2><span class="tag"></span>Esta noche</h2>${t.map((x, i) => { const k = `n:${d}:${i}`, on = !!state.cookDone[k]; return `<label class="check ${on ? 'done' : ''}"><input type="checkbox" data-hecho="${k}" ${on ? 'checked' : ''}><span class="txt">${esc(x.t)}</span></label>`; }).join('')}</section>`;
}
function tarjetaCompra(d){
  if (!hayMenu()) return ''; const wd = weekday(d), dia = state.perfil.diaCompra; if (wd !== dia && (wd + 1) % 7 !== dia) return '';
  const mon = semanaCompra(), c = compra(mon), n = c.grupos.flatMap(g => g.items).filter(i => !tachado(mon, i.id)).length; if (!n) return '';
  return `<section class="card" style="--c:var(--wa)"><div class="row between"><h2><span class="tag"></span>${wd === dia ? 'Hoy toca comprar' : 'Mañana toca comprar'}</h2><span class="pill">≈ ${c.eur} €</span></div><p class="small muted">${n} productos para la semana del ${mon.slice(8) | 0}/${mon.slice(5, 7) | 0}.</p>${botonEnviar(mon)}<button class="list-btn center" data-action="ir-compra">Ver la lista</button></section>`;
}
function agua(d, day){
  const meta = reqDe(d, day).w, n = Math.round(day.waterMl/GLASS_ML), vasos = Math.max(6, Math.min(18, Math.ceil(meta/GLASS_ML)));
  return `<div class="water" style="--c:var(--teal)"><div class="water-head"><span><b id="water-l">${fmt(day.waterMl/1000, 2)}<small> L</small></b> <span class="small muted">de ${fmt(meta/1000, 2)} L</span></span><span class="small muted">Vasos de 250 ml</span></div>
    <div class="glasses" role="group" aria-label="Agua: toca hasta el vaso que has bebido">${Array.from({length:vasos}, (_, i) => `<button class="glass ${i < n ? 'on' : ''}" data-action="water" data-n="${i+1}" aria-label="${fmt((i+1)*GLASS_ML/1000, 2)} litros" aria-pressed="${i < n}">${ICON.glass}</button>`).join('')}</div></div>`;
}

export function renderHoy(){
  const d = sel, hoy = todayISO(), view = $('view'); if (d > hoy){ renderFuturo(d); return; }
  const day = getDay(d) || blankDay(), id = plannedFor(d), s = sesion(id, d), r = anillos(d, day), req = reqDe(d, day), platos = menuDia(d).platos, [tc, ti] = TIPO[s.kind] || TIPO.otro; mostrado = 0;
  const habitos = state.perfil.habitos.filter(h => req.h.includes(h.id));
  view.innerHTML = `
  <section class="card hero"><div class="row between"><button class="icon" data-action="day-prev" aria-label="Día anterior">${ICON.l}</button><div class="center">${d === hoy ? '' : '<div class="small muted">Editando otro día</div>'}<b class="date">${longDate(d)}</b></div><button class="icon" data-action="day-next" aria-label="Día siguiente">${ICON.r}</button></div>
    <div class="vect"><div><span class="big"><span id="ring-pct">0</span><small>%</small></span><span class="muted" id="ring-sub"></span></div>${vectores(r)}</div>
    <div class="legend3">${r.map(x => `<div class="lg" style="--c:var(${x.color})"><span class="lbl"><span class="tag"></span>${x.short || x.label}</span><b id="lg-${x.key}">${x.done}/${x.total}</b></div>`).join('')}</div>
    ${d !== hoy ? '<button class="ghost list-btn center" data-action="day-today">Volver a hoy</button>' : ''}<div id="banners"></div></section>
  ${d === hoy ? tarjetaSiguiente() : ''}
  <section class="card ses" style="--c:var(${tc})"><div class="ses-h"><span class="cat">${ti}</span><div class="grow"><div class="eyebrow">${day.training.completed ? 'Entreno hecho ✓' : s.kind === 'descanso' ? 'Hoy' : `Entreno${s.duration ? ` · ${s.duration} min` : ''}${s.kind === 'fuerza' || s.kind === 'cardio' ? ` · ${hm(plan.horas.entreno)}` : ''}`}</div><b>${esc(s.name)}</b><span class="small muted">${esc(s.title)}</span></div></div>
    ${s.kind === 'descanso' ? '<button class="list-btn center" data-action="ver-sesiones">Hacer algo suave</button>' : `<div class="row"><button class="primary grow" data-action="empezar" data-d="${d}">${ICON.play} ${day.training.completed ? 'Repetir' : 'Empezar'}</button><button data-action="ver-sesion" data-id="${id}" data-d="${d}">Ver</button></div>`}
    ${s.kind === 'descanso' ? '' : `<label class="check"><input type="checkbox" data-f="training.completed" ${day.training.completed ? 'checked' : ''}><span><b>Entreno completado</b>${day.training.completed && day.training.duration ? `<span class="sub">${day.training.duration} min${day.training.rpe ? ` · ${{facil:'fácil', bien:'bien', duro:'duro'}[day.training.rpe]}` : ''}</span>` : '<span class="sub">Se marca solo al terminar el modo entreno</span>'}</span></label>`}
  </section>
  ${d === hoy ? tarjetaNoche(d) + tarjetaCompra(d) : ''}
  ${nativo && d === hoy && !G.demo && !state.settings.wvisto ? `<section class="card" style="--c:var(--accent)"><h2><span class="tag"></span>Apunta sin abrir la app</h2><p class="small muted">Pon un widget en tu pantalla de inicio: el agua, las comidas o el entreno, con un toque.</p><div class="row"><button class="primary grow" data-action="ver-widgets">Ver los widgets</button><button data-action="widgets-no">Ahora no</button></div></section>` : ''}
  ${req.m.length ? `<div class="card" style="--c:var(--amber)"><h2><span class="tag"></span>Comidas</h2>${req.m.map(h => { const p = platos[h], c = p ? catOf(p)[0] : '--amber'; return `<label class="check" style="--c:var(${c})"><input type="checkbox" data-f="meals.${h}" ${day.meals[h] ? 'checked' : ''}><span><b>${HUECOS[h]}</b> <span class="muted small">${hm(plan.horas[h])}</span><span class="sub">${p ? esc(p.name) : cuidado() ? 'Come tranquilo, sin contar' : 'Sin menú guardado'}</span></span></label>`; }).join('')}</div>` : ''}
  <div class="card" style="--c:var(--teal)"><h2><span class="tag"></span>Agua y hábitos</h2>${agua(d, day)}${habitos.map(h => `<label class="check"><input type="checkbox" data-f="habits.${esc(h.id)}" ${day.habits[h.id] ? 'checked' : ''}><span><b>${esc(h.t)}</b><span class="sub">${esc(h.s)}</span></span></label>`).join('')}<button class="ghost small" data-action="editar-paso" data-paso="habitos">${ICON.edit} Cambiar hábitos</button></div>
  <div class="card" style="--c:var(--blue)"><div class="row between"><h2><span class="tag"></span>Sueño</h2><button class="ghost small" data-action="sleep-target">Usar ${hm(plan.horas.dormir)}–${hm(plan.horas.despertar)}</button></div>
    <div class="grid2"><label class="field"><span>Me acosté</span><input type="time" data-f="sleep.bed" value="${esc(day.sleep.bed)}"></label><label class="field"><span>Me levanté</span><input type="time" data-f="sleep.wake" value="${esc(day.sleep.wake)}"></label></div>
    <p>Horas dormidas: <b id="sleep-hours">—</b> <span class="small muted">· objetivo ${req.s} h o más</span></p>
    <div class="field"><span>¿Cómo has dormido?</span>${seg('quality', [[1,'Fatal'],[2,'Mal'],[3,'Normal'],[4,'Bien'],[5,'Genial']], day.sleep.quality)}</div></div>
  <div class="card" style="--c:var(--violet)"><h2><span class="tag"></span>${cuidado() ? 'Notas' : 'Peso y notas'}</h2>
    ${cuidado() ? '' : `<label class="field"><span>Peso (kg, opcional: mejor en ayunas)</span><input inputmode="decimal" data-f="weight" data-num value="${day.weight != null ? String(day.weight).replace('.', ',') : ''}" placeholder="—"></label>`}
    <label class="field"><span>Notas del día</span><textarea data-f="notes" placeholder="Energía, hambre, ánimo…">${esc(day.notes)}</textarea></label>
    <label class="check"><input type="checkbox" data-f="sick" ${day.sick ? 'checked' : ''}><span><b>Hoy estoy de baja</b><span class="sub">No cuenta en los porcentajes ni rompe la racha</span></span></label></div>`;
  requestAnimationFrame(() => requestAnimationFrame(refrescar));
}
function renderFuturo(d){
  const n = daysBetween(todayISO(), d), id = plannedFor(d), m = menuDia(d), t = n === 1 ? tareasNoche(addDays(d, -1)) : [];
  $('view').innerHTML = `<section class="card hero"><div class="row between"><button class="icon" data-action="day-prev" aria-label="Día anterior">${ICON.l}</button><div class="center"><div class="small muted">${n === 1 ? 'Mañana' : `Dentro de ${n} días`}</div><b class="date">${longDate(d)}</b></div><button class="icon" data-action="day-next" aria-label="Día siguiente">${ICON.r}</button></div>
    ${hayMenu() ? macroCard(d) : ''}<button class="ghost list-btn center" data-action="day-today">Volver a hoy</button></section>
  ${tarjetaSesion(id, d, {boton:false})}
  ${t.length ? `<section class="card" style="--c:var(--violet)"><h2><span class="tag"></span>Esta noche</h2><ul class="todo">${t.map(x => `<li>${esc(x.t)}</li>`).join('')}</ul></section>` : ''}
  ${hayMenu() ? `<section class="card"><h2><span class="tag" style="--c:var(--amber)"></span>Comidas</h2>${timeline(d)}</section>` : ''}<p class="small muted center">Podrás marcarlo cuando llegue el día.</p>`;
}
export function refrescar(){
  if (app.tab !== 'hoy' || sel > todayISO() || !$('ring-pct')) return;
  const day = getDay(sel) || blankDay(), {done, total} = dayItems(sel, day), p = total ? Math.round(done/total*100) : 0;
  cuenta($('ring-pct'), p); $('ring-sub').textContent = `${done} de ${total}`;
  anillos(sel, day).forEach(r => { const el = $('ring-' + r.key); if (!el) return; el.style.transform = `translateY(${((1 - (r.total ? r.done/r.total : 0))*100).toFixed(1)}%)`; $('lg-' + r.key).textContent = `${r.done}/${r.total}`; });
  $('sleep-hours').textContent = day.sleep.hours != null ? fmt(day.sleep.hours, 2) + ' h' : '—';
  const b = $('banners'), html = avisos(sel, getDay(sel)).map(([lv, t, x]) => `<div class="banner ${lv}">${esc(t)}${x || ''}</div>`).join(''); if (b && b.innerHTML !== html) b.innerHTML = html;
  if (actuado && sel === todayISO() && p >= 80 && state.celebrated !== sel && !day.sick){ state.celebrated = sel; saveSoon(); haptic([12,40,12]); toast('Día cerrado 💪'); confeti(); }
}
let tPeso = 0; // espera a que se termine de escribir el peso
export function campo(el){
  const day = ensureDay(sel), f = el.dataset.f, v = el.type === 'checkbox' ? el.checked : el.dataset.num !== undefined ? num(el.value) : el.value, [a, b] = f.split('.'); actuado = true;
  if (f === 'weight' && v != null && (v < 30 || v > 300)) return;
  if (b){ if ((a === 'meals' || a === 'habits') && !v) delete day[a][b]; else day[a][b] = v; } else day[a] = v;
  if (el.type === 'checkbox') haptic(v ? 12 : 6);
  if (a === 'sleep') day.sleep.hours = sleepHours(day.sleep.bed, day.sleep.wake);
  if (f === 'training.completed'){ day.training.type = plannedFor(sel); if (v && !day.training.duration) day.training.duration = sesion(day.training.type, sel).duration || null; }
  if (f === 'weight') clearTimeout(tPeso), tPeso = setTimeout(() => { if (vigilarPeso()){ toast('Tu plan deja de recortar energía'); if (app.tab === 'hoy') app.renderKeepScroll(); } }, 1500);
  saveSoon(); if (f === 'sick' || f === 'training.completed') app.renderKeepScroll(); else refrescar();
}
export const acciones = {
  'day-prev':() => { sel = addDays(sel, -1); app.render(); if (sel >= todayISO()) scrollTo(0, 0); },
  'day-next':() => { if (sel < (hayMenu() ? limiteMenu() : addDays(todayISO(), 14))){ sel = addDays(sel, 1); app.render(); scrollTo(0, 0); } else toast('Más adelante aún no hay plan'); },
  'day-today':() => { sel = todayISO(); app.render(); scrollTo(0, 0); },
  water:el => { const day = ensureDay(sel), n = +el.dataset.n, cur = Math.round(day.waterMl/GLASS_ML), next = n === cur ? n - 1 : n; actuado = true; day.waterMl = next*GLASS_ML; document.querySelectorAll('.glass').forEach((g, i) => { g.classList.toggle('on', i < next); g.setAttribute('aria-pressed', i < next); }); $('water-l').innerHTML = `${fmt(day.waterMl/1000, 2)}<small> L</small>`; haptic(8); saveSoon(); refrescar(); },
  quality:el => { const day = ensureDay(sel), q = +el.dataset.v; day.sleep.quality = day.sleep.quality === q ? null : q; el.parentElement.querySelectorAll('button').forEach(b => { const on = +b.dataset.v === day.sleep.quality; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); saveSoon(); },
  'sleep-target':() => { const day = ensureDay(sel), f = m => { const [h, x] = hm(m).split(':'); return `${h.padStart(2, '0')}:${x}`; }; day.sleep.bed = f(plan.horas.dormir); day.sleep.wake = f(plan.horas.despertar); day.sleep.hours = sleepHours(day.sleep.bed, day.sleep.wake); actuado = true; saveSoon(); app.renderKeepScroll(); },
  empezar:el => openEntreno(el.dataset.d || sel, el.dataset.id || plannedFor(el.dataset.d || sel)),
  cocinar:el => { const {d, h} = el.dataset, p = menuDia(d).platos[h]; if (p) openCook(p.name, p.pasos, `c:${d}:${h}:${p.rid}`, {raciones:1, aviso:avisoCocina(p.items.map(i => i.id))}); },
  'ver-widgets':() => { state.settings.wvisto = true; save(); app.setTab('ajustes'); const c = $('card-widgets'); if (c) c.scrollIntoView({block:'start'}); },
  'widgets-no':() => { state.settings.wvisto = true; save(); app.renderKeepScroll(); toast('Los tienes en Ajustes → Widgets'); },
  'suave-hoy':() => { state.overrides[sel] = 'paseo'; ensureDay(sel).training.type = 'paseo'; save(); app.renderKeepScroll(); toast('Hoy, paseo'); }
};
export { min1, DAY_NAMES, mondayOf, G };
