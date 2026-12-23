/* =====================================================================
   Widgets del móvil (solo en la app instalada).
   Ida: cada vez que se guarda algo, la app deja un resumen de los próximos días para que los widgets lo pinten.
   Vuelta: cada toque en un widget es una línea en una cola del móvil; aquí se aplica al estado, una sola vez.
   El resumen lleva hasta qué toque se ha aplicado y el móvil quita de la cola justo esos. Nada sale del teléfono.
   ===================================================================== */
import { LEGAL } from './config.js';
import { nativo } from './almacen.js';
import { addDays, mondayOf, todayISO } from './util.js';
import { state, plan, G, cuidado, acuerdoHecho, menuDia, HUECOS, plannedFor, sesion, kindOf, getDay, ensureDay, blankDay, reqDe, sleepHours, save, compra, semanaCompra, tachado, GLASS_ML } from './estado.js';

/* Los que se pueden poner, en el orden en que se enseñan. Los mismos nombres usan las apps de Android y iPhone. */
export const WIDGETS = [
  ['dia','Mi día','Todo lo de hoy en una lista: lo marcas y listo'], ['agua','Agua','Un toque, un vaso'], ['comidas','Comidas','Qué toca ahora y qué llevas comido'],
  ['habitos','Hábitos','Tus casillas del día'], ['entreno','Entreno','La sesión de hoy: empezar o darla por hecha'], ['sueno','Sueño','Me acuesto, me levanto y cómo has dormido'], ['compra','Compra','La lista, para tacharla en la tienda']
].map(([id, t, s]) => ({id, t, s}));

export const DIAS = 14; // días que se preparan por adelantado: los widgets siguen aunque no se abra la app
const FECHA = /^\d{4}-\d{2}-\d{2}$/, HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function dia(d){
  const day = getDay(d) || blankDay(), r = reqDe(d, day), platos = menuDia(d).platos, id = plannedFor(d), s = sesion(id, d), oculto = !!state.settings.wdiscreto;
  return {
    agua:{ml:day.waterMl, meta:r.w}, baja:day.sick,
    comidas:r.m.map(h => ({h, t:HUECOS[h], m:plan.horas[h] % 1440, n:!oculto && platos[h] ? platos[h].name : '', on:!!day.meals[h]})),
    habitos:state.perfil.habitos.filter(h => r.h.includes(h.id)).map(h => ({id:h.id, t:h.t, on:!!day.habits[h.id]})),
    entreno:{tipo:kindOf(id), t:s.name, s:oculto ? '' : s.title || '', min:s.duration || 0, m:plan.horas.entreno % 1440, on:!!day.training.completed},
    sueno:{bed:day.sleep.bed, wake:day.sleep.wake, h:day.sleep.hours, q:day.sleep.quality, meta:r.s}, compra:semanaCompra(d)
  };
}
function lista(mon){ const c = compra(mon); return {grupos:c.grupos.map(g => ({t:g.titulo[0] + g.titulo.slice(1).toLowerCase(), items:g.items.map(i => ({id:i.id, t:i.texto, on:tachado(mon, i.id)}))}))}; }

/* Lo que ven los widgets. Sin plan o sin permiso vigente no llevan ningún dato: solo invitan a abrir la app. */
export function resumen(){
  const base = {v:1, legal:LEGAL.version, hasta:state.toques};
  if (!state.perfil || !plan) return {...base, estado:'vacio'};
  if (!acuerdoHecho()) return {...base, estado:'permiso'};
  const hoy = todayISO(), dias = {}, compras = {};
  for (let i = 0; i < DIAS; i++){ const d = addDays(hoy, i); dias[d] = dia(d); }
  for (const x of Object.values(dias)) if (!compras[x.compra]) compras[x.compra] = lista(x.compra);
  return {...base, estado:'listo', cuidado:cuidado(), vaso:GLASS_ML, cama:plan.horas.dormir % 1440, dias, compras, extras:state.extras.map(x => ({t:x.t, on:x.on}))};
}

let ultimo = '';
export function publicar(){
  if (!nativo || G.demo) return;
  try{ const t = JSON.stringify(resumen()); if (t === ultimo) return; nativo.publicar(t); ultimo = t; }catch(e){ console.warn('widgets', e.message); }
}

/* ---------- Un toque ---------- */
const HACER = {
  agua(x, day){ const ml = Number(x.ml); if (!Number.isInteger(ml) || !ml || Math.abs(ml) > 1000) return false; day.waterMl = Math.max(0, Math.min(6000, day.waterMl + ml)); },
  comida(x, day){ if (!reqDe(x.d, day).m.includes(x.id)) return false; if (x.v) day.meals[x.id] = true; else delete day.meals[x.id]; },
  habito(x, day){ if (!state.perfil.habitos.some(h => h.id === x.id)) return false; if (x.v) day.habits[x.id] = true; else delete day.habits[x.id]; },
  entreno(x, day){ day.training.type = plannedFor(x.d); day.training.completed = !!x.v; if (x.v && !day.training.duration) day.training.duration = sesion(day.training.type, x.d).duration || null; },
  sueno(x, day){ let ok = false; for (const k of ['bed','wake']) if (HORA.test(x[k] || '')){ day.sleep[k] = x[k]; ok = true; } if (!ok) return false; day.sleep.hours = sleepHours(day.sleep.bed, day.sleep.wake); },
  calidad(x, day){ if (![1,2,3,4,5].includes(x.q)) return false; day.sleep.quality = x.q; }
};
function compraToque(x){
  if (x.k === 'extra'){ const e = state.extras.find(y => y.t === x.t && y.on !== !!x.v); if (!e) return false; e.on = !!x.v; return true; }
  if (!FECHA.test(x.mon || '') || mondayOf(x.mon) !== x.mon || !/^[a-zA-Z0-9_-]{1,40}$/.test(x.id || '')) return false;
  const w = state.shopChecks[x.mon] || (state.shopChecks[x.mon] = {}); if (x.v) w[x.id] = true; else delete w[x.id]; return true;
}
/* Aplica la cola. Cada toque lleva un número que solo sube; se recuerda el último para no contarlo dos veces aunque la app se cierre a medias. */
export function aplicarToques(cola){
  if (G.demo || !plan || !acuerdoHecho() || !cola || !Array.isArray(cola.lista) || !cola.lista.length) return 0;
  const origen = String(cola.origen || '').slice(0, 40), hoy = todayISO(); let n = state.toques && state.toques.origen === origen ? state.toques.n : 0, hechos = 0;
  for (const x of [...cola.lista].sort((a, b) => a.n - b.n)){
    if (!x || !Number.isInteger(x.n) || x.n <= n) continue; n = x.n;
    if (x.k === 'compra' || x.k === 'extra'){ if (compraToque(x)) hechos++; continue; }
    if (!Object.hasOwn(HACER, x.k) || !FECHA.test(x.d || '') || x.d > addDays(hoy, 1) || x.d < addDays(hoy, -400)) continue;
    if (HACER[x.k](x, ensureDay(x.d)) !== false) hechos++;
  }
  if (!state.toques || state.toques.origen !== origen || state.toques.n !== n){ state.toques = {origen, n}; save(); }
  return hechos;
}
export function recoger(){ if (!nativo) return 0; try{ const t = nativo.toques(); return t ? aplicarToques(JSON.parse(t)) : 0; }catch(e){ console.warn('widgets', e.message); return 0; } }
export const ponerWidget = id => !!nativo && nativo.ponerWidget(id) !== false;
