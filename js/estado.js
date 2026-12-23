/* =====================================================================
   Estado de la app: guardado, plan derivado, días y resúmenes.
   Todo vive en el móvil de la persona (almacen.js). Nada sale de aquí.
   ===================================================================== */
import { CLAVE, CLAVE_DEMO, CLAVE_MODO, LEGAL, PREFIJO } from './config.js';
import { almacen, nativo } from './almacen.js';
import { addDays, mondayOf, todayISO, weekday, daysBetween, num, pad, hm } from './util.js';
import { normalizar, derivar, diasTemprano, completo } from './motor/plan.js';
import { generarSemana, platosDia, huecosDe, HUECOS, ORDEN } from './motor/menu.js';
import { RECETAS } from './datos/recetas.js';
import { ALIMENTOS, ALERGIAS, ALERGIAS_CA } from './datos/alimentos.js';
import { sesionesDe, semanaEntreno, tipoDe } from './motor/entreno.js';
import { consejoCalorias, imc } from './motor/nutricion.js';
import { listaCompra, mensajeCompra, saludoBase, nocheAntes, pasosPrep, notaPlato } from './motor/compra.js';

export const GLASS_ML = 250;
export const CATALOGO_HABITOS = [
  ['movilidad','Movilidad (5 min)','Hombros, cadera y espalda'], ['luz','Luz natural','Sal a la calle al poco de levantarte'], ['cafeina','Sin cafeína por la tarde','Café, té, cola y energéticas'],
  ['preparar','Preparar el día siguiente','Ropa y comida, antes de acostarte'], ['pasos','Caminar 30 minutos','Seguidos o repartidos'], ['verdura','Verdura en la comida y la cena','Media bandeja o medio plato'],
  ['pantallas','Sin pantallas antes de dormir','La última media hora'], ['respirar','Respirar 5 minutos','Lento, por la nariz'], ['leer','Leer 10 minutos','Algo que te guste'], ['alcohol','Día sin alcohol',''], ['suplementos','Mis suplementos','Los que ya tomas']
].map(([id, t, s]) => ({id, t, s}));
export const habitosPorDefecto = p => { const s = ['luz','movilidad', p.objetivo === 'habitos' ? 'verdura' : 'preparar', p.trabajo === 'sentado' ? 'pasos' : 'cafeina']; if (p.objetivo === 'perder' && !s.includes('pasos')) s.push('pasos'); return CATALOGO_HABITOS.filter(h => s.includes(h.id)); };

export function estadoInicial(){
  return {version:1, legal:null, freno:false, perfil:null, creado:null, semilla:0, days:{}, measurements:{}, overrides:{}, weeks:{}, swaps:{}, shopChecks:{}, extras:[], cookDone:{}, celebrated:null, contacts:[], toques:null,
    envio:{fav:null, saludo:{}, alergias:false}, settings:{week:null, ajuste:0, theme:'auto', splash:true, haptics:true, sonido:true, reminders:true, lastBackup:null, wdiscreto:false, wvisto:false}};
}
/* Un archivo importado puede traer cualquier cosa: aquí solo pasa lo que se espera, con su tipo. */
function limpiaFoto(f){
  const out = {}, n = v => Math.round(Number(v) || 0), t = (v, k) => String(v ?? '').slice(0, k);
  for (const wd of ['0','1','2','3','4','5','6']){ const m = f[wd]; if (!m || !m.platos || !m.total) continue; const platos = {}; for (const h of ORDEN){ const x = m.platos[h]; if (x) platos[h] = {rid:t(x.rid, 40), name:t(x.name, 90), cat:t(x.cat, 20), t:n(x.t), tp:!!x.tp, fz:!!x.fz, noche:!!x.noche, fish:!!x.fish, desp:[], items:(Array.isArray(x.items) ? x.items : []).filter(i => i && ALIMENTOS[i.id]).map(i => ({id:i.id, n:t(i.n, 60), txt:t(i.txt, 40), q:n(i.q)})), kcal:n(x.kcal), p:n(x.p), g:n(x.g), hc:n(x.hc)}; }
    out[wd] = {platos, total:{kcal:n(m.total.kcal), p:n(m.total.p), g:n(m.total.g), hc:n(m.total.hc)}}; }
  return out;
}
const obj = (v, d = {}) => v && typeof v === 'object' && !Array.isArray(v) ? v : d;
export function migrate(s){
  s = obj(s); const b = estadoInicial(), solo = (base, x) => Object.fromEntries(Object.keys(base).map(k => [k, x[k] === undefined ? base[k] : x[k]])), out = {...solo(b, s), settings:solo(b.settings, obj(s.settings)), envio:solo(b.envio, obj(s.envio))};
  const l = obj(s.legal, null); out.legal = l && /^[\d.]{1,8}$/.test(l.version || '') && /^\d{4}-\d{2}-\d{2}$/.test(l.fecha || '') ? {version:l.version, fecha:l.fecha} : null; out.freno = !!s.freno; out.envio.alergias = !!out.envio.alergias; out.semilla = Number(out.semilla) >>> 0;
  for (const k of ['splash','haptics','sonido','reminders','wdiscreto','wvisto']) out.settings[k] = !!out.settings[k];
  out.perfil = s.perfil ? normalizar(s.perfil) : null; if (out.perfil && !completo(out.perfil)) out.perfil = null;
  out.days = {}; for (const [k, v] of Object.entries(obj(s.days))) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) out.days[k] = normalizeDay(v);
  for (const k of ['measurements','overrides','weeks','swaps','shopChecks','cookDone']) out[k] = obj(s[k]);
  const FECHA = /^\d{4}-\d{2}-\d{2}$/, SES = x => typeof x === 'string' && /^[a-z-]{1,20}$/.test(x);
  for (const [k, w] of Object.entries(out.weeks)){ if (!FECHA.test(k) || !w || !w.dias || typeof w.dias !== 'object'){ delete out.weeks[k]; continue; } if (w.foto) w.foto = limpiaFoto(w.foto); }
  for (const [k, id] of Object.entries(out.overrides)) if (!FECHA.test(k) || !SES(id)) delete out.overrides[k];
  for (const [k, m] of Object.entries(out.measurements)) if (!FECHA.test(k) || !m || typeof m !== 'object') delete out.measurements[k]; else out.measurements[k] = Object.fromEntries(['waist','hip','chest','arm','thigh'].map(x => [x, num(m[x])]));
  out.contacts = (Array.isArray(s.contacts) ? s.contacts : []).filter(c => c && c.id && c.name).map(c => ({id:String(c.id), name:String(c.name).slice(0, 40), tel:String(c.tel || '').slice(0, 24)}));
  out.extras = (Array.isArray(s.extras) ? s.extras : []).filter(x => x && x.t).map(x => ({t:String(x.t).slice(0, 80), on:!!x.on}));
  out.envio.saludo = obj(out.envio.saludo);
  if (!out.contacts.some(c => c.id === out.envio.fav)) out.envio.fav = null;
  const w = obj(out.settings.week, null); out.settings.week = w && [0,1,2,3,4,5,6].every(d => SES(w[d])) ? w : out.perfil ? semanaEntreno(out.perfil) : null;
  out.settings.ajuste = Math.max(-450, Math.min(450, Number(out.settings.ajuste) || 0));
  if (!FECHA.test(out.creado || '')) out.creado = null; if (!FECHA.test(out.settings.lastBackup || '')) out.settings.lastBackup = null; if (!['auto','light','dark'].includes(out.settings.theme)) out.settings.theme = 'auto';
  if (out.perfil && !out.creado) out.creado = Object.keys(out.days).sort()[0] || todayISO();
  const q = obj(s.toques, null); out.toques = q && typeof q.origen === 'string' && Number.isInteger(q.n) && q.n >= 0 ? {origen:q.origen.slice(0, 40), n:q.n} : null;
  out.version = 1; return out;
}

/* ---------- Guardado ---------- */
export const G = {ok:true, soloMemoria:false, demo:false, ultimo:null, sucio:false, alGuardar:() => {}, alFallar:() => {}, trasGuardar:() => {}};
try { G.demo = almacen.getItem(CLAVE_MODO) === 'demo'; } catch(e){}
export const claveActiva = () => G.demo ? CLAVE_DEMO : CLAVE;
function leer(){
  try{ almacen.setItem(CLAVE + '.test', '1'); almacen.removeItem(CLAVE + '.test'); const raw = almacen.getItem(claveActiva()); return raw ? migrate(JSON.parse(raw)) : estadoInicial(); }
  catch(e){ let hay = false; try{ hay = !!almacen.getItem(claveActiva()); }catch(e2){} if (hay){ try{ almacen.setItem(claveActiva() + '.dañado', almacen.getItem(claveActiva())); }catch(e3){} } else { G.ok = false; G.soloMemoria = true; } return estadoInicial(); }
}
export let state = leer();
export function ponerEstado(s){ state = migrate(s); recalcular(); return state; }
export function recargar(){ state = leer(); recalcular(); }
let timer = null, pedido = false;
export function save(){
  clearTimeout(timer); G.sucio = false;
  if (G.soloMemoria) return false;
  try{
    almacen.setItem(claveActiva(), JSON.stringify(state)); G.ultimo = new Date(); G.alGuardar(`Guardado · ${pad(G.ultimo.getHours())}:${pad(G.ultimo.getMinutes())}`);
    if (!pedido && navigator.storage && navigator.storage.persist){ pedido = true; navigator.storage.persist().catch(() => {}); }
    G.trasGuardar(); return true;
  }catch(e){ G.ok = false; G.alFallar(); return false; }
}
export function saveSoon(){ G.sucio = true; G.alGuardar('Guardando…'); clearTimeout(timer); timer = setTimeout(save, 300); }

/* ---------- Plan derivado del perfil ---------- */
export let plan = null;           // {P, cuidado, obj, horas, semanaTipo, sueno}
let memoSes = new Map(), memoDia = new Map();
export function recalcular(){ memoSes = new Map(); memoDia = new Map(); plan = state.perfil ? derivar(state.perfil, state.settings.ajuste, state.freno) : null; if (plan && !state.settings.week) state.settings.week = {...plan.semanaTipo}; }
recalcular();
export const cuidado = () => !!(plan && plan.cuidado);

/* ---------- Condiciones y permiso para los datos de salud ---------- */
export const acuerdoHecho = () => !!state.legal && state.legal.version === LEGAL.version;
export function guardarAcuerdo(){ state.legal = {version:LEGAL.version, fecha:todayISO()}; }
/* Borra todo lo que la app ha guardado en este móvil, también borradores, restos y lo que enseñan los widgets. */
export function borrarTodo(){
  clearTimeout(timer); G.sucio = false; G.demo = false;
  for (const s of ['localStorage','sessionStorage']) try{ const a = globalThis[s]; for (const k of Object.keys(a)) if (k.startsWith(PREFIJO)) a.removeItem(k); }catch(e){}
  if (nativo) nativo.vaciar();
  state = estadoInicial(); recalcular();
}

/* ---------- Freno de seguridad: si el peso apuntado baja demasiado, el plan deja de recortar energía ---------- */
function ultimosPesos(){ const hoy = todayISO(); return Object.keys(state.days).filter(d => d <= hoy && d >= addDays(hoy, -20) && state.days[d].weight != null).sort().slice(-2).map(d => state.days[d].weight); }
const todosBajo = (p, tope) => { const v = ultimosPesos(); return !!p.altura && v.length === 2 && v.every(w => imc({altura:p.altura, peso:w}) < tope); }; // dos pesajes seguidos: uno solo puede ser un error al escribir
export const pesoMuyBajo = () => !!state.perfil && !cuidado() && todosBajo(state.perfil, 18.5);
export function vigilarPeso(){
  if (!plan || cuidado() || state.freno || state.perfil.objetivo !== 'perder' || !todosBajo(state.perfil, 20)) return false;
  congelarMenus(); state.freno = true; state.settings.ajuste = Math.max(0, state.settings.ajuste); recalcular(); rehacerMenus(); save(); return true;
}

/* ---------- Entreno ---------- */
export const semanaPlan = d => Math.max(0, Math.floor(daysBetween(mondayOf(state.creado || todayISO()), mondayOf(d)) / 7));
export function sesiones(d = todayISO()){ const s = semanaPlan(d); if (!memoSes.has(s)) memoSes.set(s, sesionesDe(plan.P, s, state.swaps)); return memoSes.get(s); }
export const olvidarSesiones = () => { memoSes = new Map(); };
export const plannedFor = d => state.overrides[d] || (state.settings.week || {})[weekday(d)] || 'descanso';
const NOMBRES = {fuerza:'Fuerza', cardio:'Cardio', movilidad:'Movilidad', paseo:'Paseo', descanso:'Descanso', otro:'Actividad'};
export function sesion(id, d){ const s = plan && sesiones(d)[id]; return s || {id, kind:tipoDe(id), name:NOMBRES[tipoDe(id)], title:'', duration:0, ex:[], bloques:[]}; }
export const kindOf = tipoDe;
export const isSession = id => ['fuerza','cardio'].includes(tipoDe(id));
export function setOverride(d, id){ if (id === state.settings.week[weekday(d)]) delete state.overrides[d]; else state.overrides[d] = id; const day = state.days[d]; if (day && !day.training.completed) day.training.type = id; }
/* Foto de los menús ya pasados: si cambia el perfil o el objetivo, lo que se comió se queda como estaba. */
export function congelarMenus(){
  if (!hayMenu()) return; const hoy = todayISO();
  for (const [mon, w] of Object.entries(state.weeks)) for (let i = 0; i < 7; i++){ const d = addDays(mon, i), wd = weekday(d); if (d >= hoy || (w.foto && w.foto[wd])) continue; const m = menuDia(d); if (Object.keys(m.platos).length) (w.foto || (w.foto = {}))[wd] = JSON.parse(JSON.stringify(m)); }
}
/* Los días pasados conservan lo que tenían planificado aunque cambie la semana. */
export function congelarPasado(){ congelarMenus(); const s = inicio(); if (!s) return; for (let d = s; d < todayISO(); d = addDays(d, 1)) if (!state.overrides[d]) state.overrides[d] = state.settings.week[weekday(d)]; }
/* Última vez que se hizo un ejercicio, antes del día d */
export function ultimaVez(exId, d){ for (const k of Object.keys(state.days).sort().reverse()){ if (k >= d) continue; const l = state.days[k].training.log[exId]; if (l && l.some(x => x && x.reps)) return {d:k, series:l}; } return null; }

/* ---------- Menú ---------- */
const SEMANAS_DELANTE = 2;
export const huecos = () => plan ? huecosDe(plan.P) : [];
export const hayMenu = () => !!plan && !plan.cuidado;
export const limiteMenu = () => addDays(mondayOf(todayISO()), 7*(SEMANAS_DELANTE + 1) - 1);
function diasPre(){ return diasTemprano(plan.P, state.settings.week || plan.semanaTipo); }
export function crearSemana(mon, fijos = {}, vuelta = 0){
  const prev = state.weeks[addDays(mon, -7)], anteriores = prev ? [...new Set(Object.values(prev.dias).flatMap(x => Object.values(x)))].filter(x => x !== 'pre') : [];
  state.weeks[mon] = {vuelta, dias:generarSemana(plan.P, plan.obj, {lunes:mon, semillaPerfil:state.semilla, vuelta, fijos, anteriores, diasPre:diasPre()})};
  for (const k of Object.keys(state.weeks).sort().slice(0, -10)) delete state.weeks[k];
  memoDia = new Map(); saveSoon(); return state.weeks[mon];
}
export function semanaMenu(mon){
  if (!hayMenu()) return null;
  if (state.weeks[mon]) return state.weeks[mon];
  const actual = mondayOf(todayISO()); if (mon < actual || mon > addDays(actual, 7*SEMANAS_DELANTE)) return null;
  return crearSemana(mon);
}
export const olvidarDias = () => { memoDia = new Map(); };
export function idsDe(d){ const w = semanaMenu(mondayOf(d)); return (w && w.dias[weekday(d)]) || null; }
const VACIO = {platos:{}, total:{kcal:0, p:0, g:0, hc:0}};
export function menuDia(d){
  const w = hayMenu() ? state.weeks[mondayOf(d)] : null, foto = w && w.foto && w.foto[weekday(d)], ids = foto ? null : idsDe(d);
  if (foto){ const k = 'foto' + d; if (!memoDia.has(k)) memoDia.set(k, {total:foto.total, platos:Object.fromEntries(Object.entries(foto.platos).map(([h, x]) => [h, {...x, pasos:() => []}]))}); return memoDia.get(k); }
  if (!ids) return VACIO;
  const k = d + JSON.stringify(ids); if (!memoDia.has(k)){ const ok = {}; for (const h of ORDEN) if (ids[h] && RECETAS[ids[h]]) ok[h] = ids[h]; memoDia.set(k, platosDia(ok, plan.P, plan.obj)); }
  return memoDia.get(k);
}
export const semanaPlatos = mon => { const o = {}; for (let i = 0; i < 7; i++){ const d = addDays(mon, i); o[weekday(d)] = menuDia(d); } return o; };
/* Si alguien empieza a media semana, esa semana aún no tiene tápers hechos: se cocinan la noche antes. */
const perfilSemana = mon => plan.P.taper && plan.P.prepDia !== null && state.creado && state.creado > addDays(mon, plan.P.prepDia === 6 ? -2 : -1) ? {...plan.P, prepDia:null} : plan.P;
export const nota = (d, h) => notaPlato(semanaPlatos(mondayOf(d)), weekday(d), h, perfilSemana(mondayOf(d)));
export function cambiarPlato(d, h, rid){ const w = semanaMenu(mondayOf(d)); if (!w) return; w.dias[weekday(d)] = {...w.dias[weekday(d)], [h]:rid}; w.tocada = true; olvidarDias(); save(); }
/* Rehace el menú desde hoy (lo pasado se queda igual). */
export function rehacerMenus(){
  olvidarDias(); if (!hayMenu()) return;
  const hoy = todayISO(), mon = mondayOf(hoy), w = state.weeks[mon], fijos = {};
  if (w) for (let d = mon; d < hoy; d = addDays(d, 1)) fijos[weekday(d)] = w.dias[weekday(d)];
  for (const k of Object.keys(state.weeks)) if (k > mon) delete state.weeks[k];
  const n = crearSemana(mon, fijos, (w ? w.vuelta : 0) + 1); if (w && w.foto) n.foto = w.foto; olvidarDias();
}
export function regenerarSemana(mon){
  const hoy = todayISO(), w = state.weeks[mon], fijos = {};
  if (w && mon <= hoy) for (let d = mon; d < hoy && d <= addDays(mon, 6); d = addDays(d, 1)) fijos[weekday(d)] = w.dias[weekday(d)];
  const n = crearSemana(mon, fijos, (w ? w.vuelta : 0) + 1); if (w && w.foto) n.foto = w.foto; olvidarDias();
}

/* ---------- Cocina y compra ---------- */
export const tareasNoche = d => { const tm = addDays(d, 1); if (!hayMenu() || !idsDe(tm)) return []; return nocheAntes(semanaPlatos(mondayOf(tm)), weekday(tm), perfilSemana(mondayOf(tm)), plan.P.horaEntreno === 'manana' && isSession(plannedFor(tm))); };
export const pasosTaper = mon => hayMenu() && plan.P.taper && perfilSemana(mon).prepDia !== null && semanaMenu(mon) ? pasosPrep(semanaPlatos(mon), plan.P) : [];
export const idioma = () => state.perfil && state.perfil.idiomaLista === 'ca' ? 'ca' : 'es';
export function compra(mon){
  if (!hayMenu() || !semanaMenu(mon)) return {grupos:[], basicos:[], eur:0, eurPesc:0, desde:mon, hasta:addDays(mon, 6)};
  let desde = state.creado && state.creado > mon && state.creado <= addDays(mon, 6) ? state.creado : mon; const dias = [], foto = state.weeks[mon].foto || {};
  while (desde < addDays(mon, 6) && foto[weekday(desde)]) desde = addDays(desde, 1); // tras cambiar el perfil, solo lo que queda por comer
  for (let d = desde; d <= addDays(mon, 6); d = addDays(d, 1)) dias.push(menuDia(d));
  return {...listaCompra(dias, plan.P, idioma()), desde, hasta:addDays(mon, 6)};
}
export const lunes = mondayOf;
export const semanaCompra = (hoy = todayISO()) => { const mon = mondayOf(hoy); return daysBetween(hoy, addDays(mon, 6)) < 3 ? addDays(mon, 7) : mon; };
export const tachado = (mon, id) => !!(state.shopChecks[mon] && state.shopChecks[mon][id]);
export const favorito = () => state.contacts.find(c => c.id === state.envio.fav) || null;
export const saludoPara = c => { const l = idioma(), t = state.envio.saludo[l]; return t ? t.replace('{nombre}', c ? c.name : '').replace(/ +([,.!])/g, '$1').replace(/, *([.!])/g, '$1') : saludoBase(l, c ? c.name : ''); };
export const textoAlergias = (lang = idioma()) => (state.perfil ? state.perfil.alergias : []).map(a => lang === 'ca' ? ALERGIAS_CA[a] : ALERGIAS[a].split(' (')[0].toLowerCase()).join(', ');
export function mensaje(mon, c = favorito(), saludo = null){
  const L = compra(mon), lang = idioma(), ex = state.extras.filter(x => !x.on);
  let t = mensajeCompra(L, {lang, saludo:saludo ?? saludoPara(c), quita:i => tachado(mon, i.id), alergias:state.envio.alergias ? textoAlergias(lang) : ''});
  if (ex.length){ const bloque = `*${lang === 'ca' ? 'TAMBÉ' : 'TAMBIÉN'}*\n${ex.map(x => '- ' + x.t).join('\n')}`; t = t ? t + '\n\n' + bloque : (saludo ?? saludoPara(c)) + '\n\n' + bloque; }
  return t;
}

/* ---------- Días ---------- */
export const requisitos = () => ({m:hayMenu() || cuidado() ? huecosDe(plan.P) : [], h:(state.perfil ? state.perfil.habitos : []).map(h => h.id), w:Math.round((plan ? plan.obj.agua : 2)*1000), s:plan ? plan.sueno : 7});
export function blankDay(){ return {sleep:{bed:'', wake:'', hours:null, quality:null}, meals:{}, waterMl:0, training:{type:'', completed:false, duration:null, log:{}, rpe:null, notes:''}, habits:{}, weight:null, notes:'', sick:false, req:null}; }
export function normalizeDay(v){
  const b = blankDay(); v = obj(v); const t = obj(v.training), marcas = o => Object.fromEntries(Object.entries(obj(o)).filter(([, x]) => x === true));
  const log = {}; for (const [k, l] of Object.entries(obj(t.log))) if (Array.isArray(l)) log[k] = l.slice(0, 12).map(x => ({reps:num(x && x.reps), kg:num(x && x.kg)}));
  const r = obj(v.req, null);
  const sl = obj(v.sleep), hh = x => /^\d{1,2}:\d{2}$/.test(x || '') ? x : ''; return {sleep:{bed:hh(sl.bed), wake:hh(sl.wake), hours:sl.hours == null ? null : num(sl.hours), quality:[1,2,3,4,5].includes(sl.quality) ? sl.quality : null}, meals:marcas(v.meals), waterMl:Math.max(0, Math.min(6000, Math.round(Number(v.waterMl) || 0))), training:{type:/^[a-z-]{1,20}$/.test(t.type || '') ? t.type : '', completed:!!t.completed, duration:t.duration == null ? null : num(t.duration), rpe:['facil','bien','duro'].includes(t.rpe) ? t.rpe : null, notes:String(t.notes || ''), log}, habits:marcas(v.habits),
    weight:v.weight == null ? null : num(v.weight), notes:String(v.notes || ''), sick:!!v.sick, req:r && Array.isArray(r.m) && Array.isArray(r.h) ? {m:r.m.filter(h => ORDEN.includes(h)), h:r.h.map(String), w:Number(r.w) || 2000, s:Number(r.s) || 7} : null};
}
export const getDay = d => state.days[d] || null;
export function ensureDay(d){ if (!state.days[d]){ const day = blankDay(); day.training.type = plannedFor(d); state.days[d] = day; } const day = state.days[d]; if (!day.req || d === todayISO()) day.req = requisitos(); return day; }
export const reqDe = (d, day) => (d !== todayISO() && day && day.req) || requisitos();
export const inicio = () => { const k = Object.keys(state.days).sort()[0] || null, c = state.creado; return k && c ? (k < c ? k : c) : k || c; };
export function sleepHours(bed, wake){ if (!bed || !wake) return null; const [bh, bm] = bed.split(':').map(Number), [wh, wm] = wake.split(':').map(Number), a = bh*60 + bm; let b = wh*60 + wm; if (b <= a) b += 1440; return Math.round((b - a)/60*100)/100; }

export function dayParts(d, day){
  const r = reqDe(d, day), comidas = r.m.map(k => !!day.meals[k]), habitos = [day.waterMl >= r.w - 125].concat(r.h.map(k => !!day.habits[k])), cuerpo = [day.sleep.hours != null && day.sleep.hours >= r.s];
  if (tipoDe(plannedFor(d)) !== 'descanso') cuerpo.push(!!day.training.completed);
  return {comidas, habitos, cuerpo};
}
export function dayItems(d, day){ const p = dayParts(d, day), a = [...p.comidas, ...p.habitos, ...p.cuerpo]; return {done:a.filter(Boolean).length, total:a.length}; }
export const dayPct = (d, day) => { const {done, total} = dayItems(d, day); return total ? done/total : 0; };
export function dayStatus(d){
  const hoy = todayISO(); if (d > hoy) return 'futuro';
  const day = getDay(d); if (day && day.sick) return 'baja';
  if (!day){ if (d === hoy) return 'pendiente'; const s = inicio(); return !s || d < s ? 'sindatos' : 'fallado'; }
  const p = dayPct(d, day); if (p >= .8) return 'completo'; if (d === hoy) return 'encurso'; return p >= .4 ? 'parcial' : 'fallado';
}
export const STATUS_LABEL = {completo:'Completo', parcial:'A medias', fallado:'Flojo', baja:'Día de baja', sindatos:'Sin datos', pendiente:'Por registrar', encurso:'En curso', futuro:'Futuro'};

/* ---------- Resúmenes ---------- */
export function summarize(from, to){
  const s = {days:0, sick:0, meals:{}, mealsDone:0, mealsAll:0, planned:0, done:0, mins:0, sleepSum:0, sleepN:0, short:0, weights:[], allHabits:0, completo:0, parcial:0, fallado:0, longest:0, pctSum:0, water:0, logged:0};
  const start = inicio(); if (!start) return s;
  const a = from > start ? from : start, hoy = todayISO(), b = to < hoy ? to : hoy; let run = 0;
  for (let d = a; d <= b; d = addDays(d, 1)){
    const st = dayStatus(d); if (st === 'baja'){ s.sick++; continue; } if (['pendiente','encurso','sindatos'].includes(st)) continue;
    const day = getDay(d) || blankDay(), r = reqDe(d, day), p = dayParts(d, day);
    s.days++; if (getDay(d)) s.logged++; s[st]++;
    if (st === 'completo'){ run++; s.longest = Math.max(s.longest, run); } else run = 0;
    r.m.forEach((k, i) => { const x = s.meals[k] || (s.meals[k] = [0, 0]); x[1]++; s.mealsAll++; if (p.comidas[i]){ x[0]++; s.mealsDone++; } });
    if (p.habitos[0]) s.water++; if (p.habitos.every(Boolean)) s.allHabits++;
    if (isSession(plannedFor(d))) s.planned++;
    if (day.training.completed){ if (isSession(day.training.type)) s.done++; s.mins += Number(day.training.duration) || 0; }
    if (day.sleep.hours != null){ s.sleepSum += day.sleep.hours; s.sleepN++; if (day.sleep.hours < r.s) s.short++; }
    if (day.weight != null) s.weights.push(day.weight);
    s.pctSum += dayPct(d, day);
  }
  s.mealsPct = s.mealsAll ? Math.round(s.mealsDone/s.mealsAll*100) : null; s.sleepAvg = s.sleepN ? s.sleepSum/s.sleepN : null; s.adherence = s.days ? Math.round(s.pctSum/s.days*100) : null;
  const w = s.weights; s.wFirst = w.length ? w[0] : null; s.wLast = w.length ? w[w.length-1] : null; s.wMean = w.length ? w.reduce((x, y) => x + y, 0)/w.length : null; s.wMin = w.length ? Math.min(...w) : null; s.wMax = w.length ? Math.max(...w) : null;
  return s;
}
export function streaks(){ const s = inicio(); if (!s) return {current:0, record:0}; let run = 0, record = 0; for (let d = s; d <= todayISO(); d = addDays(d, 1)){ const st = dayStatus(d); if (['baja','pendiente','encurso'].includes(st)) continue; if (st === 'completo'){ run++; record = Math.max(record, run); } else run = 0; } return {current:run, record}; }
export function weeklyWeights(n){ const out = []; let mon = mondayOf(todayISO()); for (let i = 0; i < n; i++){ const v = []; for (let j = 0; j < 7; j++){ const x = getDay(addDays(mon, j)); if (x && x.weight != null) v.push(x.weight); } out.unshift({mon, avg:v.length ? v.reduce((a, b) => a + b, 0)/v.length : null, n:v.length}); mon = addDays(mon, -7); } return out; }
export const consejo = () => consejoCalorias(plan.obj.objetivo, weeklyWeights(6).filter(x => x.avg != null).map(x => x.avg), state.perfil.peso);

/* ---------- Alta y cambios de perfil ---------- */
export function crearPerfil(perfil, {contacto = null, acuerdo = false} = {}){
  const nuevo = !state.perfil; perfil = normalizar(perfil); if (acuerdo) guardarAcuerdo();
  if (!perfil.habitos.length) perfil.habitos = habitosPorDefecto(perfil);
  if (nuevo){ state.creado = todayISO(); state.semilla = (Date.now() ^ Math.floor(Math.random()*1e9)) >>> 0; } else congelarPasado();
  const antes = state.perfil, frenaba = state.freno; state.perfil = perfil; state.freno = !perfil.cuidado && perfil.objetivo === 'perder' && todosBajo(perfil, 20);
  const cambiaEntreno = !antes || ['dias','estilo','nivel','minutos','cuidado','cardio','lesiones'].some(k => JSON.stringify(antes[k]) !== JSON.stringify(perfil[k]));
  if (cambiaEntreno){ state.settings.week = semanaEntreno(perfil); state.swaps = {}; for (const d of Object.keys(state.overrides)) if (d >= todayISO()) delete state.overrides[d]; }
  else if (JSON.stringify(antes.material) !== JSON.stringify(perfil.material)) state.swaps = {};
  if (contacto && contacto.name){ const id = 'c' + Date.now(); state.contacts.push({id, name:contacto.name, tel:contacto.tel || ''}); state.envio.fav = id; }
  recalcular(); const hoy = state.days[todayISO()]; if (hoy && !hoy.training.completed) hoy.training.type = plannedFor(todayISO());
  const come = ['dieta','alergias','noGusta','polvo','nComidas','taper','prepDia','maxMin','presupuesto','peso','altura','edad','sexo','objetivo','trabajo','cuidado','horaEntreno'];
  if (cambiaEntreno || frenaba !== state.freno || come.some(k => JSON.stringify(antes[k]) !== JSON.stringify(perfil[k]))) rehacerMenus();
  save();
}
export { HUECOS, ORDEN, hm };
