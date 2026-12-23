/* Pantalla ENTRENO: la semana, cada sesión y los cambios de ejercicio o de día. */
import { $, app, toast, openModal, closeModal, emptyState } from '../ui.js';
import { ICON, TIPO, DAY_NAMES, WEEK_ORDER, esc, hm, todayISO, addDays, mondayOf, weekday, longDate, parse, fmt, reloj } from '../util.js';
import { state, plan, cuidado, plannedFor, sesion, sesiones, semanaPlan, getDay, setOverride, olvidarSesiones, save, isSession, kindOf, summarize, inicio } from '../estado.js';
import { textoReps, opcionesEjercicio, cardioReal } from '../motor/entreno.js';
import { PATRONES, MATERIALES, EJERCICIOS } from '../datos/ejercicios.js';

let sel = null;
export const verEntreno = d => { sel = d; };
const min = s => s >= 60 ? `${fmt(s/60, 1)} min` : `${s} s`;

/* Agrupa los bloques repetidos («6 × 1 min fuerte + 1,5 min suave») para leerlos de un vistazo. */
function resumenBloques(bl){
  const out = []; for (let i = 0; i < bl.length; i++){ const a = bl[i], b = bl[i+1], n = x => x.t.replace(/ \(\d+ de \d+\)$/, '');
    if (b && a.tipo === 'fuerte'){ let k = 1; while (bl[i + 2*k] && n(bl[i + 2*k]) === n(a) && bl[i + 2*k + 1]) k++; if (k > 1){ out.push([`${k} veces: ${n(a).toLowerCase()} y ${b.t.toLowerCase()}`, `${min(a.seg)} + ${min(b.seg)}`]); i += 2*k - 1; continue; } }
    out.push([a.t, min(a.seg)]); }
  return out;
}
export function tarjetaSesion(id, d, {boton = true, titulo = true} = {}){
  const s = sesion(id, d), [c, ico] = TIPO[s.kind] || TIPO.otro, day = getDay(d), hecho = day && day.training.completed, futuro = d > todayISO();
  const nota = s.fase === 3 ? 'Semana suave: el plan afloja para que te recuperes.' : cardioReal(plan.P) !== plan.P.cardio && s.kind === 'cardio' ? 'Por tu rodilla, el plan usa caminar en lugar de correr.' : '';
  return `<section class="card ses" style="--c:var(${c})">${titulo ? `<div class="ses-h"><span class="cat">${ico}</span><div class="grow"><div class="eyebrow">${hecho ? 'Hecho ✓' : s.duration ? `${s.duration} min` : 'Hoy no toca'}</div><b>${esc(s.name)}</b><span class="small muted">${esc(s.title)}</span></div></div>` : ''}
    ${nota ? `<div class="banner info">${nota}</div>` : ''}
    ${boton && s.kind !== 'descanso' && !futuro ? `<button class="primary list-btn center" data-action="empezar" data-d="${d}" data-id="${id}">${ICON.play} ${hecho ? 'Repetir' : 'Empezar'}</button>` : ''}
    ${s.ex.length ? `<ol class="exs">${s.ex.map((x, i) => `<li><div class="grow"><b>${esc(x.n)}</b><small>${x.series} × ${esc(textoReps(x))} · descanso ${reloj(x.desc)} · ${esc(PATRONES[x.patron])}</small></div><button class="icon ghost" data-action="ej-cambiar" data-id="${id}" data-i="${i}" aria-label="Cambiar ${esc(x.n)}">${ICON.swap}</button></li>`).join('')}</ol>` : ''}
    ${(s.bloques || []).length ? `<ul class="ing blo">${resumenBloques(s.bloques).map(([t, v]) => `<li><span>${esc(t)}</span><b>${v}</b></li>`).join('')}</ul>` : ''}
    ${s.kind === 'descanso' ? '<p class="small muted">Si te apetece moverte, un paseo suave siempre cabe.</p>' : ''}</section>`;
}
export function subtitulo(){ const n = semanaPlan(sel || todayISO()) + 1, f = (n - 1) % 4; return cuidado() ? 'Movimiento suave' : `Semana ${n} de tu plan${f === 3 ? ' · suave' : ''}`; }
export function renderEntreno(){
  const hoy = todayISO(); if (!sel) sel = hoy; const lun = mondayOf(sel), d = sel, id = plannedFor(d), s = summarize(lun, addDays(lun, 6)), cuenta = k => cuidado() ? kindOf(k) !== 'descanso' : isSession(k), diasSem = WEEK_ORDER.map((_, i) => addDays(lun, i)).filter(x => x >= inicio()), planN = diasSem.filter(x => cuenta(plannedFor(x))).length, hechos = diasSem.filter(x => { const y = getDay(x); return y && y.training.completed && cuenta(y.training.type); }).length;
  $('view').innerHTML = `<section class="card"><div class="row between"><button class="icon" data-action="ent-sem" data-n="-7" aria-label="Semana anterior">${ICON.l}</button><div class="center"><b class="date">${lun === mondayOf(hoy) ? 'Esta semana' : `Semana del ${parse(lun).getDate()}/${parse(lun).getMonth() + 1}`}</b><div class="small muted">${planN ? `${hechos} de ${planN} ${planN === 1 ? 'sesión' : 'sesiones'}` : 'Sin entrenos fijados'}</div></div><button class="icon" data-action="ent-sem" data-n="7" aria-label="Semana siguiente">${ICON.r}</button></div>
    <div class="tira">${WEEK_ORDER.map(w => { const x = addDays(lun, (w + 6) % 7), p = plannedFor(x), k = kindOf(p), [c, ico] = TIPO[k], y = getDay(x), ok = y && y.training.completed; return `<button style="--c:var(${c})" class="${x === d ? 'on' : ''} ${ok ? 'ok' : ''} ${x === hoy ? 'hoy' : ''}" data-action="ent-dia" data-d="${x}" ><span>${DAY_NAMES[w].slice(0, 3)}</span>${ok ? `<i class="cat ok">${ICON.check}</i>` : `<i class="cat">${ico}</i>`}<b>${parse(x).getDate()}</b><em class="oculto">${x === hoy ? ', hoy' : ''}: ${esc(sesion(p, x).name)}${ok ? ', hecho' : ''}</em></button>`; }).join('')}</div></section>
  <div class="row between ses-t"><h3>${d === hoy ? 'Hoy' : longDate(d)}</h3><button class="ghost small" data-action="move" data-d="${d}">${ICON.swap} Mover o cambiar</button></div>
  ${tarjetaSesion(id, d)}
  ${cuidado() ? '<div class="banner info">Tu plan es solo movimiento suave. Antes de subir la intensidad, háblalo con tu médico.</div>' : `<section class="card"><h2>Cómo progresar</h2><ul class="todo" style="--c:var(--blue)"><li>Deja siempre 1 o 2 repeticiones de margen. La técnica manda.</li><li>Primero suma repeticiones. Cuando llegues arriba en todas las series, sube el peso o la dificultad.</li><li>Cada cuarta semana el cardio afloja para que te recuperes.</li><li>Molestia muscular, sí. Dolor en una articulación, no: para y cambia el ejercicio.</li></ul></section>`}
  <section class="card"><h2>Tu entreno</h2><div class="stat"><span>Material</span><b>${plan.P.material.length ? esc(plan.P.material.map(m => MATERIALES[m].split(' ')[0]).join(', ')) : 'Tu cuerpo'}</b></div><div class="stat"><span>Días y tiempo</span><b>${plan.P.dias.length} días · ${plan.P.minutos} min</b></div><div class="stat"><span>Hora prevista</span><b>${hm(plan.horas.entreno)}</b></div>${s.mins ? `<div class="stat"><span>Minutos esta semana</span><b>${s.mins}</b></div>` : ''}<button class="list-btn center" data-action="editar-paso" data-paso="entreno">Cambiar mi entreno</button></section>`;
}
const DISPONIBLES = d => Object.values(sesiones(d));
function moverHoja(d){
  const id = plannedFor(d), lun = mondayOf(d), dias = WEEK_ORDER.map((_, i) => addDays(lun, i)).filter(x => x !== d && x >= (d < todayISO() ? lun : todayISO()) && plannedFor(x) !== id), pasado = d < todayISO();
  openModal(`<h2>${longDate(d)}</h2><p class="small muted">Ahora toca: ${esc(sesion(id, d).name)}.</p>
    ${dias.length && !pasado ? `<h3>Intercambiar con otro día</h3>${dias.map(x => `<button class="list-btn" data-action="move-to" data-from="${d}" data-to="${x}">${DAY_NAMES[weekday(x)]} ${parse(x).getDate()} · <span class="muted">${esc(sesion(plannedFor(x), x).name)}</span></button>`).join('')}` : ''}
    <h3>Hacer otra cosa ese día</h3><div class="chipset">${DISPONIBLES(d).filter(s => s.id !== id).map(s => `<button class="chipb" data-action="move-set" data-d="${d}" data-id="${s.id}">${esc(s.name)}</button>`).join('')}</div>
    ${state.overrides[d] ? `<button class="list-btn center" data-action="move-reset" data-d="${d}">Volver a lo previsto</button>` : ''}<button class="ghost list-btn center" data-action="close">Cancelar</button>`);
}
function ejHoja(id, i){
  const x = sesion(id, sel || todayISO()).ex[i], ya = new Set(sesion(id, sel || todayISO()).ex.map(e => e.id)), ops = opcionesEjercicio(x.patron, {...plan.P, nivel:3}).filter(e => !ya.has(e.id)), tuyo = opcionesEjercicio(x.patron, plan.P), lista = ops.filter(e => tuyo.includes(e));
  openModal(`<h2>Cambiar ejercicio</h2><p class="small muted">Ahora: ${esc(x.n)} (${esc(PATRONES[x.patron])}).</p>
    ${lista.length ? lista.map(e => `<button class="alt" data-action="ej-poner" data-id="${id}" data-i="${i}" data-ej="${e.id}"><span class="grow"><b>${esc(e.n)}</b><small>${e.mat === 'nada' ? 'Sin material' : esc(MATERIALES[e.mat])} · ${['fácil','medio','difícil'][e.nivel-1]}</small></span></button>`).join('') : emptyState('No hay otra opción con tu material y nivel. Puedes cambiarlos en «Cambiar mi entreno».')}
    <button class="ghost list-btn center" data-action="close">Cancelar</button>`);
}
export const acciones = {
  'ent-dia':el => { sel = el.dataset.d; app.renderKeepScroll(); }, 'ent-sem':el => { const n = addDays(sel, +el.dataset.n); if (n > addDays(todayISO(), 56)) return; sel = n; app.renderKeepScroll(); },
  move:el => moverHoja(el.dataset.d), 'ver-sesion':el => { sel = el.dataset.d; app.setTab('entreno'); }, 'ver-sesiones':() => moverHoja(todayISO()),
  'move-to':el => { const {from, to} = el.dataset, a = plannedFor(from), b = plannedFor(to); setOverride(from, b); setOverride(to, a); save(); closeModal(); app.renderKeepScroll(); toast('Días intercambiados'); },
  'move-set':el => { setOverride(el.dataset.d, el.dataset.id); save(); closeModal(); app.renderKeepScroll(); toast('Cambiado'); },
  'move-reset':el => { setOverride(el.dataset.d, state.settings.week[weekday(el.dataset.d)]); save(); closeModal(); app.renderKeepScroll(); },
  'ej-cambiar':el => ejHoja(el.dataset.id, +el.dataset.i),
  'ej-poner':el => { const {id, i, ej} = el.dataset; (state.swaps[id] || (state.swaps[id] = {}))[i] = ej; olvidarSesiones(); save(); closeModal(); app.renderKeepScroll(); toast(`Ahora: ${EJERCICIOS[ej].n}`); }
};
