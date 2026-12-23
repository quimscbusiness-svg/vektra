/* =====================================================================
   Motor de entreno: reparte la semana y monta cada sesión según objetivo,
   días, tiempo, material, nivel y molestias.
   ===================================================================== */
import { EJERCICIOS, CALENTAR, MOVILIDAD } from '../datos/ejercicios.js';
import { modoCuidado, objetivoSeguro } from './nutricion.js';

const ORDEN_WD = [1,2,3,4,5,6,0];
const pos = wd => (wd + 6) % 7;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const tipoDe = id => { const t = String(id || 'descanso').split('-')[0]; return ['fuerza','cardio','movilidad','paseo','descanso'].includes(t) ? t : 'otro'; };

/* Con molestias de rodilla no se programa correr. */
export const cardioReal = p => p.cardio === 'correr' && (p.lesiones || []).includes('rodilla') ? 'caminar' : p.cardio || 'caminar';

function combinaciones(a, k){ if (k === 0) return [[]]; if (a.length < k) return []; const [x, ...r] = a; return combinaciones(r, k-1).map(c => [x, ...c]).concat(combinaciones(r, k)); }
/* Elige k días lo más separados posible (la semana es circular). */
function separados(dias, k){
  if (k <= 0) return []; if (k >= dias.length) return dias.slice();
  let mejor = null, mp = -1;
  for (const c of combinaciones(dias, k)){ const s = c.map(pos).sort((a, b) => a - b); let min = 7; for (let i = 0; i < s.length; i++) min = Math.min(min, i === s.length-1 ? s[0] + 7 - s[i] : s[i+1] - s[i]);
    const v = min*10 + (k === 1 ? 0 : 1/(1 + Math.max(...s) - Math.min(...s))); if (v > mp){ mp = v; mejor = c; } }
  return mejor;
}

/* {1:'fuerza-a', 2:'descanso', …} */
export function semanaEntreno(p){
  const dias = ORDEN_WD.filter(d => (p.dias || []).includes(d)), n = dias.length, out = {}; ORDEN_WD.forEach(d => { out[d] = 'descanso'; });
  if (!n) return out;
  if (modoCuidado(p)){ dias.forEach((d, i) => { out[d] = i % 2 ? 'movilidad' : 'paseo'; }); return out; }
  let f = 0, c = 0; const nv = p.nivel || 1;
  if (p.estilo === 'fuerza'){ f = Math.min(n, [0, n >= 5 ? 4 : 3, 4, 5][nv]); c = 0; }
  else if (p.estilo === 'hibrido'){ f = Math.min(Math.ceil(n/2), 3); c = Math.min(n - f, nv === 1 ? 2 : 3); }
  else if (p.estilo === 'cardio'){ f = n >= 5 ? 2 : n >= 3 ? 1 : 0; c = Math.min(n - f, nv === 1 ? 3 : 4); }
  else { f = Math.min(2, Math.ceil(n/2)); c = Math.min(n - f, 2); }
  const df = separados(dias, f), resto = dias.filter(d => !df.includes(d)), letras = ['a','b','c','d','e'];
  df.sort((a, b) => pos(a) - pos(b)).forEach((d, i) => { out[d] = 'fuerza-' + letras[i]; });
  const dc = separados(resto, c).sort((a, b) => pos(a) - pos(b));
  if (dc.length){
    const largo = dc.find(d => d === 6) ?? dc.find(d => d === 0) ?? dc[dc.length-1];
    dc.forEach(d => { out[d] = 'cardio-suave'; });
    if (dc.length >= 2) out[largo] = 'cardio-largo';
    if (dc.length >= 3 || (dc.length === 2 && p.estilo === 'cardio' && nv >= 2)){ const s = dc.filter(d => d !== largo).sort((a, b) => Math.abs(pos(b) - pos(largo)) - Math.abs(pos(a) - pos(largo)))[0]; out[s] = 'cardio-series'; }
  }
  let k = 0; for (const d of resto) if (!dc.includes(d)) out[d] = (p.estilo === 'salud' ? k++ % 2 === 0 : k++ % 2 === 1) ? 'paseo' : 'movilidad';
  return out;
}

/* ---------- Fuerza ---------- */
const PLANT = {
  completo:[
    ['rodilla','empuje','tiron','cadera','core','vertical','gemelo','biceps'],
    ['zancada','vertical','dominada','empuje','core','cadera','triceps','gemelo'],
    ['cadera','tiron','empuje','rodilla','core','dominada','vertical','triceps']],
  torso:[['empuje','tiron','vertical','dominada','core','triceps','biceps','empuje'], ['dominada','vertical','tiron','empuje','core','biceps','triceps','tiron']],
  pierna:[['rodilla','cadera','zancada','gemelo','core','cadera','core'], ['zancada','cadera','rodilla','core','gemelo','cadera','core']],
  empuje:[['empuje','vertical','empuje','triceps','core','vertical','triceps']],
  tiron:[['dominada','tiron','biceps','core','tiron','biceps','core']]
};
const TITULO = {completo:'Cuerpo completo', torso:'Tren superior', pierna:'Tren inferior', empuje:'Pecho, hombro y tríceps', tiron:'Espalda y bíceps'};
const ESQUEMA = {1:[['completo',0]], 2:[['completo',0],['completo',1]], 3:[['completo',0],['completo',1],['completo',2]], 4:[['torso',0],['pierna',0],['torso',1],['pierna',1]], 5:[['empuje',0],['pierna',0],['tiron',0],['torso',1],['pierna',1]]};
const REEMPLAZO = {dominada:['tiron'], vertical:['empuje','triceps'], empuje:['vertical','triceps'], zancada:['rodilla','cadera'], rodilla:['cadera','gemelo'], cadera:['gemelo','core'], triceps:['biceps','core'], biceps:['tiron'], gemelo:['core'], tiron:['dominada'], core:[]};
const PRINCIPAL = new Set(['rodilla','zancada','cadera','empuje','vertical','tiron','dominada']);
const LIGEROS = new Set(['lateral_manc','lateral_botellas','y_suelo']);
const tiene = (p, mat) => mat === 'nada' || (p.material || []).includes(mat) || ((p.material || []).includes('gimnasio') && mat !== 'nada');
const VALOR = {gimnasio:3, mancuernas:2.6, barra:2.6, bandas:1.6, nada:.6};

export function opcionesEjercicio(patron, p){
  const nv = p.nivel || 1, mal = new Set(p.lesiones || []);
  return Object.values(EJERCICIOS).filter(e => e.patron === patron && tiene(p, e.mat) && e.nivel <= nv && !e.no.some(z => mal.has(z)))
    .sort((a, b) => ((nv - a.nivel)*1.3 - VALOR[a.mat]) - ((nv - b.nivel)*1.3 - VALOR[b.mat]));
}
function elige(patron, p, usados, enSesion){
  const vistos = new Set(), cola = [patron];
  while (cola.length){
    const q = cola.shift(); if (vistos.has(q)) continue; vistos.add(q);
    const o = opcionesEjercicio(q, p).filter(e => !enSesion.has(e.id));
    // Variar está bien, pero no a costa de bajar mucho el nivel o el material.
    const nota = e => ((p.nivel || 1) - e.nivel)*1.3 - VALOR[e.mat];
    const nuevo = o.filter(e => nota(e) - nota(o[0]) < 1.25).find(e => !usados.has(e.id)) || o[0];
    if (nuevo) return nuevo;
    cola.push(...(REEMPLAZO[q] || []));
  }
  return null;
}
function prescribe(e, p, obj, corto){
  const nv = p.nivel || 1, pri = PRINCIPAL.has(e.patron) && !LIGEROS.has(e.id);
  if (e.uni === 'seg' || e.uni === 'segl') return {reps:[[20,30],[30,45],[40,60]][nv-1], desc:corto ? 30 : 45};
  const peso = !['nada'].includes(e.mat);
  let reps = !pri ? [10,15] : obj === 'ganar' ? (peso ? [8,12] : [8,15]) : obj === 'perder' ? [10,15] : peso ? [6,10] : [8,15];
  if (nv === 1 && pri) reps = [Math.max(8, reps[0]), Math.max(12, reps[1])];
  return {reps, desc:corto ? (pri ? 60 : 40) : pri ? (obj === 'perder' ? 75 : 105) : 60};
}
const segSerie = x => (x.uni === 'seg' ? x.reps[1] : x.uni === 'segl' ? x.reps[1]*2 : x.uni === 'lado' ? x.reps[1]*5 : x.reps[1]*3) + x.desc;
export const duracionDe = ex => Math.round(ex.reduce((s, x) => s + x.series*segSerie(x) + 20, 0)/60 + 6);

function sesionesFuerza(p, k){
  const {objetivo} = objetivoSeguro(p), suave = p.estilo === 'salud', min = p.minutos || 45, corto = min <= 30, usados = new Set(), out = {};
  (ESQUEMA[k] || []).forEach(([tipo, v], i) => {
    const letra = 'abcde'[i], enSesion = new Set(), ex = [], quieto = PLANT[tipo][v % PLANT[tipo].length];
    const mete = pat => { const e = elige(pat, p, usados, enSesion); if (!e) return false; enSesion.add(e.id); usados.add(e.id); ex.push({id:e.id, n:e.n, patron:e.patron, uni:e.uni, clave:e.clave, mat:e.mat, series:suave ? 2 : 3, ...prescribe(e, p, objetivo, corto)}); return true; };
    let j = 0; while (j < quieto.length && ex.length < 4) mete(quieto[j++]);
    while (j < quieto.length && ex.length < 8 && duracionDe(ex) + 5 < min) { if (!mete(quieto[j++])) continue; }
    // Ajuste fino al tiempo disponible: series arriba o abajo.
    for (let t = 0; t < 12 && duracionDe(ex) > min; t++){ const c = [...ex].reverse().find(x => x.series > 2) || null; if (c) c.series--; else if (ex.length > 4) enSesion.delete(ex.pop().id); else if (ex.some(x => x.desc > 45)) ex.forEach(x => { x.desc = Math.max(45, x.desc - 15); }); else if (ex.length > 3) ex.pop(); else break; }
    if (!suave && (p.nivel || 1) >= 2) for (const x of ex) if (PRINCIPAL.has(x.patron) && x.series === 3){ x.series = 4; if (duracionDe(ex) > min){ x.series = 3; break; } }
    out['fuerza-' + letra] = {id:'fuerza-' + letra, kind:'fuerza', name:`Fuerza ${letra.toUpperCase()}`, title:TITULO[tipo], duration:min, ex, calentar:CALENTAR};
  });
  return out;
}

/* ---------- Cardio ---------- */
const NOM = {
  correr:{suave:'Carrera suave', series:'Series', largo:'Carrera larga', ritmo:'Ritmo al que puedas hablar', fuerte:'Rápido', rec:'Trota suave o camina'},
  bici:{suave:'Bici suave', series:'Intervalos en bici', largo:'Ruta larga en bici', ritmo:'Pedaleo cómodo, puedes hablar', fuerte:'Fuerte', rec:'Pedaleo suave'},
  caminar:{suave:'Caminata rápida', series:'Caminata con cuestas', largo:'Caminata larga', ritmo:'Paso alegre, algo de calor', fuerte:'Cuesta o paso muy rápido', rec:'Paso normal'},
  nadar:{suave:'Nado continuo', series:'Series en piscina', largo:'Nado largo', ritmo:'Cómodo, respirando bien', fuerte:'Rápido', rec:'Descansa en el borde'}
};
/* semana: 0 = primera semana de plan. Sube poco a poco y cada cuarta semana afloja. */
export function sesionCardio(id, p, semana = 0){
  const m = cardioReal(p), N = NOM[m], nv = p.nivel || 1, min = p.minutos || 45, fase = semana % 4, sube = [1, 1.05, 1.1, .85][fase], cual = id.split('-')[1];
  const B = []; const pon = (t, seg, tipo, s='') => B.push({t, seg:Math.round(seg/10)*10, tipo, s});
  let titulo = N.ritmo, total = Math.round(min*sube);
  if (cual === 'largo') total = Math.round(Math.min(min*1.35, min + 25)*sube);
  if (m === 'correr' && nv === 1 && cual !== 'series'){ // andar y trotar
    const trote = Math.min(60 + 30*semana, 480), anda = Math.max(120 - 15*semana, 60);
    pon('Camina para calentar', 300, 'suave'); let t = 300; const fin = total*60 - 240;
    while (t + trote + anda <= fin || B.length < 5){ pon('Trota suave', trote, 'fuerte', 'Si no puedes hablar, baja el ritmo'); pon('Camina', anda, 'suave'); t += trote + anda; }
    pon('Camina para terminar', 240, 'suave'); titulo = `Alterna ${trote >= 60 ? (trote/60).toLocaleString('es-ES') + ' min' : trote + ' s'} de trote y ${(anda/60).toLocaleString('es-ES')} min andando`;
  } else if (cual === 'series'){
    const [f, r] = nv === 1 ? [45, 105] : nv === 2 ? [60, 90] : [120, 90], disp = total*60 - 780, reps = clamp(Math.floor(disp/(f+r)), 4, nv === 3 ? 10 : 12);
    pon('Calentamiento suave', 480, 'suave'); for (let i = 1; i <= reps; i++){ pon(`${N.fuerte} (${i} de ${reps})`, f, 'fuerte'); pon(N.rec, r, 'suave'); } pon('Vuelta a la calma', 300, 'suave');
    titulo = `${reps} × ${f >= 60 ? f/60 + ' min' : f + ' s'} fuerte`;
  } else {
    pon('Empieza muy suave', 300, 'suave'); pon(N.suave, (total - 8)*60, 'medio', N.ritmo); pon('Baja el ritmo', 180, 'suave');
  }
  return {id, kind:'cardio', name:N[cual] || N.suave, title:titulo, duration:Math.round(B.reduce((s, b) => s + b.seg, 0)/60), bloques:B, fase, ex:[]};
}

/* Todas las sesiones de una persona. `cambios` = {sesión:{posición:ejercicio}} elegidos a mano. */
export function sesionesDe(p, semana = 0, cambios = {}){
  const sem = semanaEntreno(p), ids = Object.values(sem), k = new Set(ids.filter(x => tipoDe(x) === 'fuerza')).size, cuidado = modoCuidado(p), min = p.minutos || 45;
  const S = {
    ...sesionesFuerza(p, Math.max(k, cuidado ? 0 : 1)),
    'cardio-suave':sesionCardio('cardio-suave', p, semana), 'cardio-series':sesionCardio('cardio-series', p, semana), 'cardio-largo':sesionCardio('cardio-largo', p, semana),
    movilidad:{id:'movilidad', kind:'movilidad', name:'Movilidad', title:'Articulaciones sueltas y respiración', duration:12, ex:[], bloques:MOVILIDAD.map(([t, seg, s]) => ({t, seg, s, tipo:'suave'}))},
    paseo:{id:'paseo', kind:'paseo', name:'Paseo', title:'A paso cómodo, mejor con luz natural', duration:clamp(min, 20, 40), ex:[], bloques:[{t:'Paseo', seg:clamp(min, 20, 40)*60, tipo:'suave', s:'Paso cómodo'}]},
    descanso:{id:'descanso', kind:'descanso', name:'Descanso', title:'El cuerpo mejora cuando descansa', duration:0, ex:[], bloques:[]}
  };
  if (cuidado) for (const id of Object.keys(S)) if (['fuerza','cardio'].includes(S[id].kind)) delete S[id];
  const {objetivo} = objetivoSeguro(p);
  for (const [sid, c] of Object.entries(cambios || {})) if (S[sid]) for (const [i, eid] of Object.entries(c)){ const e = EJERCICIOS[eid], x = S[sid].ex[i]; if (!e || !x || !opcionesEjercicio(e.patron, p).includes(e)) continue; S[sid].ex[i] = {...x, id:e.id, n:e.n, patron:e.patron, uni:e.uni, clave:e.clave, mat:e.mat, ...prescribe(e, p, objetivo, min <= 30)}; }
  return S;
}
export const textoReps = x => x.uni === 'seg' ? `${x.reps[0]}–${x.reps[1]} s` : x.uni === 'segl' ? `${x.reps[0]}–${x.reps[1]} s por lado` : x.uni === 'lado' ? `${x.reps[0]}–${x.reps[1]} por lado` : `${x.reps[0]}–${x.reps[1]}`;

/* Progresión doble: primero repeticiones, después carga. ultima = [{reps, kg}] de la última vez. */
export function consejoCarga(x, ultima){
  if (!ultima || !ultima.length) return x.mat === 'nada' ? 'Primera vez: para cuando te queden 2 repeticiones buenas.' : 'Primera vez: elige un peso que te deje 2 repeticiones de margen.';
  const r = ultima.map(s => +s.reps || 0).filter(Boolean); if (!r.length) return '';
  const kg = Math.max(0, ...ultima.map(s => +s.kg || 0)), todas = r.length >= x.series && r.every(v => v >= x.reps[1]);
  if (todas) return kg ? `La última vez completaste todo con ${kg.toLocaleString('es-ES')} kg. Sube un poco el peso.` : x.uni.startsWith('seg') ? 'La última vez aguantaste todo. Suma 5 segundos.' : 'La última vez completaste todo. Baja más lento o pasa a una versión más difícil.';
  if (r.some(v => v < x.reps[0])) return 'La última vez se quedó corto: mantén o baja un poco la dificultad.';
  return `Última vez: ${r.join(', ')}${kg ? ` con ${kg.toLocaleString('es-ES')} kg` : ''}. Intenta una repetición más.`;
}
