/* =====================================================================
   Une los motores: de un perfil sale el plan completo.
   ===================================================================== */
import { objetivos, modoCuidado, EDAD_MIN, EDAD_MAX, OBJETIVOS, TRABAJOS } from './nutricion.js';
import { DIETAS, ALERGIAS, ALIMENTOS } from '../datos/alimentos.js';
import { MATERIALES, LESIONES, ESTILOS, CARDIOS } from '../datos/ejercicios.js';
import { semanaEntreno, sesionesDe, tipoDe } from './entreno.js';
import { candidatos, huecosDe } from './menu.js';

export const PERFIL_BASE = {
  nombre:'', sexo:'', edad:null, altura:null, peso:null, objetivo:'', cuidado:null, lesiones:[],
  trabajo:'', despertar:'07:00', dormir:'23:00', estilo:'', dias:[], minutos:45, horaEntreno:'tarde', material:[], nivel:0, cardio:'caminar',
  dieta:'omnivora', alergias:[], noGusta:[], polvo:false, nComidas:4, taper:false, prepDia:0, maxMin:30, presupuesto:'normal',
  habitos:[], idiomaLista:'es', diaCompra:6, horas:{}
};
const en = (o, v, d) => Object.prototype.hasOwnProperty.call(o, v) ? v : d;
const nume = (v, a, b, d) => { const n = Number(v); return Number.isFinite(n) && v !== null && v !== '' ? Math.max(a, Math.min(b, n)) : d; };
const hora = (v, d) => /^\d{1,2}:\d{2}$/.test(v || '') ? v.padStart(5, '0') : d;
/* Deja cualquier perfil (guardado, importado o a medias) en un formato seguro. */
export function normalizar(x){
  x = x && typeof x === 'object' ? x : {};
  const p = Object.fromEntries(Object.entries(PERFIL_BASE).map(([k, v]) => [k, x[k] === undefined ? v : x[k]])), lista = (v, o) => Array.isArray(v) ? [...new Set(v)].filter(k => Object.prototype.hasOwnProperty.call(o, k)) : [];
  // Del prototipo: allí se guardaba qué situación de salud era. Ahora solo queda si hace falta un plan suave.
  const cuidado = Array.isArray(x.salud) && x.cuidado === undefined ? x.salud.length > 0 : p.cuidado === null ? null : !!p.cuidado;
  return {...p, nombre:String(p.nombre || '').trim().slice(0, 30), sexo:['h','m','x'].includes(p.sexo) ? p.sexo : '', edad:nume(p.edad, EDAD_MIN, EDAD_MAX, null), altura:cuidado ? null : nume(p.altura, 130, 220, null), peso:cuidado ? null : nume(p.peso, 35, 250, null),
    objetivo:en(OBJETIVOS, p.objetivo, ''), cuidado, lesiones:lista(p.lesiones, LESIONES), trabajo:en(TRABAJOS, p.trabajo, ''), despertar:hora(p.despertar, '07:00'), dormir:hora(p.dormir, '23:00'),
    estilo:en(ESTILOS, p.estilo, ''), dias:Array.isArray(p.dias) ? [...new Set(p.dias.map(Number))].filter(d => d >= 0 && d <= 6) : [], minutos:nume(p.minutos, 15, 90, 45), horaEntreno:['manana','mediodia','tarde'].includes(p.horaEntreno) ? p.horaEntreno : 'tarde',
    material:lista(p.material, MATERIALES), nivel:[1,2,3].includes(p.nivel) ? p.nivel : 0, cardio:en(CARDIOS, p.cardio, 'caminar'), dieta:en(DIETAS, p.dieta, 'omnivora'), alergias:lista(p.alergias, ALERGIAS), noGusta:lista(p.noGusta, ALIMENTOS).filter(id => id !== 'aceite'),
    polvo:!!p.polvo, nComidas:[3,4,5].includes(p.nComidas) ? p.nComidas : 4, taper:!!p.taper, prepDia:p.prepDia === null ? null : [0,6].includes(p.prepDia) ? p.prepDia : 0, maxMin:nume(p.maxMin, 15, 60, 30), presupuesto:p.presupuesto === 'ajustado' ? 'ajustado' : 'normal',
    habitos:Array.isArray(p.habitos) ? p.habitos.filter(h => h && h.id && h.t).map(h => ({id:String(h.id), t:String(h.t).slice(0, 60), s:String(h.s || '').slice(0, 90)})) : [], idiomaLista:p.idiomaLista === 'ca' ? 'ca' : 'es', diaCompra:nume(p.diaCompra, 0, 6, 6), horas:Object.fromEntries(Object.entries(p.horas && typeof p.horas === 'object' ? p.horas : {}).filter(([k, v]) => /^[a-z]{2,12}$/.test(k) && /^\d{1,2}:\d{2}$/.test(v)))};
}
/* En el plan suave no se piden objetivo, altura ni peso: no hacen falta. */
export const completo = p => !!(p && p.sexo && p.edad && p.trabajo && p.estilo && p.nivel && (p.cuidado ? true : p.altura && p.peso && p.objetivo));
/* ¿Hay platos suficientes con estas restricciones? Devuelve los huecos con pocas opciones. */
export function opcionesMenu(p){ const q = conHuella(p), out = {}; for (const h of huecosDe(q)) out[h] = candidatos(h, q).length; return out; }

export const conHuella = p => ({...p, _huella:[p.dieta, p.alergias.join(), p.noGusta.join(), p.polvo, p.nComidas].join('|')});
/* freno: el peso apuntado ha bajado a una zona de riesgo (lo decide estado.js) y el plan deja de recortar energía. */
export function derivar(perfil, ajuste = 0, freno = false){
  const P = {...conHuella(perfil), freno}, cuidado = modoCuidado(P), semanaTipo = semanaEntreno(P), base = sesionesDe(P, 0);
  const obj = objetivos(cuidado ? {...P, altura:P.altura ?? 170, peso:P.peso ?? 65, objetivo:'habitos'} : P, Object.values(semanaTipo).map(id => base[id]).filter(Boolean), cuidado ? 0 : ajuste);
  return {P, cuidado, semanaTipo, obj, horas:horasDe(P), sueno:7};
}
export const diasTemprano = (P, semanaTipo) => P.horaEntreno === 'manana' ? Object.keys(semanaTipo).map(Number).filter(d => ['fuerza','cardio'].includes(tipoDe(semanaTipo[d]))) : [];

/* Horario orientativo del día, a partir de cuándo se levanta y se acuesta. Se puede cambiar a mano. */
export function horasDe(p){
  const m = t => { const [h, i] = t.split(':').map(Number); return h*60 + i; }, w = m(p.despertar); let b = m(p.dormir); if (b <= w) b += 1440;
  const dia = b - w, normal = w >= 240 && w <= 660, r = v => Math.round(v/15)*15;
  const desayuno = r(w + (p.horaEntreno === 'manana' ? 90 : 40)), comida = normal ? r(Math.max(810, Math.min(900, w + 420))) : r(w + dia*.42), cena = r(Math.min(normal ? 1290 : b, b - 120));
  const base = {pre:r(w + 15), desayuno, media:r((desayuno + comida)/2), comida, merienda:r((comida + cena)/2), cena, entreno:p.horaEntreno === 'manana' ? r(w + 30) : p.horaEntreno === 'mediodia' ? r(comida - 75) : r(Math.min(comida + 300, cena - 90)), dormir:b % 1440, despertar:w};
  for (const [k, v] of Object.entries(p.horas || {})) if (k in base && /^\d{1,2}:\d{2}$/.test(v)) base[k] = m(v);
  return base;
}
