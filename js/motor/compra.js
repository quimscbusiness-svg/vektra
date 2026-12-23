/* =====================================================================
   Lista de la compra y organización de la cocina a partir del menú.
   ===================================================================== */
import { ALIMENTOS, GRUPOS } from '../datos/alimentos.js';
import { DESPENSA } from '../datos/recetas.js';
import { nombreAlimento, etiqueta, ORDEN, HUECOS } from './menu.js';

const FORMATO = new Intl.NumberFormat('es-ES', {maximumFractionDigits:1}), nf = n => FORMATO.format(Number(n));
const T = {
  es:{docena:['1 docena','docenas'], media:'media docena', y:'y', necesitas:'usarás', dura:'si no te queda', titulo:'Compra de la semana', pesc:'Para la pescadería', basicos:'Básicos (si no te quedan)', presu:'Presupuesto aproximado', alergia:'Importante, mira las etiquetas. Alergias', del:'del', al:'al'},
  ca:{docena:['1 dotzena','dotzenes'], media:'mitja dotzena', y:'i', necesitas:'en faràs servir', dura:'si no te’n queda', titulo:'Compra de la setmana', pesc:'Per a la peixateria', basicos:'Bàsics (si no te’n queden)', presu:'Pressupost aproximat', alergia:'Important, mira les etiquetes. Al·lèrgies', del:'del', al:'al'}
};
const plural = (w, n) => { if (n === 1) return w; const m = w.match(/^(\S+)(.*)$/), p = m[1]; const x = {envàs:'envasos', pot:'pots', bote:'botes', paquet:'paquets', litre:'litres'}[p] || (/[aeiouáéó]$/.test(p) ? p + 's' : p + 'es'); return x + m[2]; };
const plurCa = (w, n) => { if (n === 1) return w; const m = w.match(/^(\S+)(.*)$/), p = m[1]; const x = {envàs:'envasos', bossa:'bosses', ampolla:'ampolles', llauna:'llaunes', bola:'boles'}[p] || p + 's'; return x + m[2]; };
const peso = (g, ml) => g >= 1000 ? `${nf(g/1000)} ${ml ? 'l' : 'kg'}` : `${Math.round(g)} ${ml ? 'ml' : 'g'}`;

/* total en gramos → texto de lo que hay que comprar */
export function lineaCompra(id, q, perfil, lang = 'es'){
  const a = ALIMENTOS[id], L = T[lang], n = nombreAlimento(id, perfil, lang), pl = lang === 'ca' ? plurCa : plural;
  if (a.docena){ const k = Math.ceil(q/a.u/6 - 1e-6), d = Math.floor(k/2); const t = [d ? (d === 1 ? L.docena[0] : `${d} ${L.docena[1]}`) : '', k % 2 ? L.media : ''].filter(Boolean).join(` ${L.y} `); return `${n}: ${t}`; }
  if (a.lata){ const k = Math.ceil(q/a.u - 1e-6); return `${n}: ${k} ${lang === 'ca' ? (k === 1 ? 'llauna' : 'llaunes') : (k === 1 ? 'lata' : 'latas')}`; }
  if (a.pack){ const [g, es, ca] = a.pack, k = Math.max(1, Math.ceil(q/g - .04)), env = lang === 'ca' ? ca : es, tam = /litr/.test(es) || /\d/.test(es) ? '' : ` ${lang === 'ca' ? 'de' : 'de'} ${peso(g, a.ml)}`;
    return `${n}: ${k} ${pl(env, k)}${tam}${a.dura ? ` (${L.dura})` : ''}`; }
  if (a.u) return `${n}: ${Math.ceil(q/a.u - 1e-6)}`;
  return `${n}: ${peso(Math.ceil(q/50 - 1e-6)*50, a.ml)}`;
}
const costeDe = (id, q) => { const a = ALIMENTOS[id]; const g = a.pack && !a.dura ? Math.max(1, Math.ceil(q/a.pack[0] - .04))*a.pack[0] : a.media ? Math.ceil(q/a.u)*a.u*1.4 : q; return (a.eur || 0)*g/1000; };

/* dias: lista de {platos} ya calculados (platosDia) */
export function listaCompra(dias, perfil, lang = 'es'){
  const tot = {}, bas = new Set();
  for (const d of dias) for (const h in d.platos){ const p = d.platos[h]; if (!p) continue; for (const i of p.items) tot[i.id] = (tot[i.id]||0) + i.q; (p.desp||[]).forEach(x => bas.add(x)); }
  const grupos = []; let eur = 0, eurPesc = 0;
  for (const g of Object.keys(GRUPOS)){
    const ids = Object.keys(tot).filter(id => ALIMENTOS[id].grupo === g).sort((a, b) => tot[b] - tot[a]); if (!ids.length) continue;
    ids.forEach(id => { const c = costeDe(id, tot[id]); eur += c; if (g === 'pesc') eurPesc += c; });
    grupos.push({id:g, titulo:GRUPOS[g][lang === 'ca' ? 1 : 0], items:ids.map(id => ({id, q:tot[id], texto:lineaCompra(id, tot[id], perfil, lang), dura:!!ALIMENTOS[id].dura, ojo:etiqueta(id, perfil)}))});
  }
  return {grupos, basicos:[...bas].map(x => DESPENSA[x][lang === 'ca' ? 1 : 0]).sort(), eur:Math.round(eur), eurPesc:Math.round(eurPesc)};
}

const SALUDO = {es:'Hola, {nombre}. Esta es la compra de la semana:', ca:'Hola, {nombre}. Aquesta és la compra de la setmana:'};
const SALUDO0 = {es:'Hola. Esta es la compra de la semana:', ca:'Hola. Aquesta és la compra de la setmana:'};
export const saludoBase = (lang, nombre) => (nombre ? SALUDO : SALUDO0)[lang === 'ca' ? 'ca' : 'es'].replace('{nombre}', nombre || '');
/* Mensaje para enviar. `quita(texto)` devuelve true si esa línea ya está comprada o en casa. */
export function mensajeCompra(lista, {lang = 'es', saludo, quita = () => false, alergias = ''} = {}){
  const L = T[lang], partes = [];
  for (const g of lista.grupos){ if (g.id === 'pesc') continue; const l = g.items.filter(i => !quita(i)).map(i => '- ' + i.texto); if (l.length) partes.push(`*${g.titulo}*\n${l.join('\n')}`); }
  const pe = lista.grupos.find(g => g.id === 'pesc'), pl = pe ? pe.items.filter(i => !quita(i)).map(i => '- ' + i.texto) : [];
  if (pl.length) partes.push(`*${L.pesc.toUpperCase()}*\n${pl.join('\n')}`);
  if (!partes.length) return '';
  if (lista.basicos.length) partes.push(`${L.basicos}: ${lista.basicos.join(', ')}.`);
  if (alergias) partes.push(`${L.alergia}: ${alergias}.`);
  partes.push(`${L.presu}: ${lista.eur} €`);
  return [saludo, ...partes].filter(Boolean).join('\n\n');
}
/* Teléfono en formato internacional para wa.me. Sin prefijo se entiende España. '' si no es válido. */
export function telefono(t){
  let s = String(t || '').trim(); const mas = /^\s*(\+|00)/.test(s); s = s.replace(/\D/g, ''); if (/^00/.test(String(t).trim())) s = s.replace(/^00/, '');
  if (!s) return ''; if (!mas && /^[6789]\d{8}$/.test(s)) s = '34' + s;
  return s.length >= 10 && s.length <= 15 ? s : '';
}
export const enlaceWhatsApp = (texto, tel) => `https://wa.me/${telefono(tel)}?text=${encodeURIComponent(texto)}`;

/* =====================================================================
   Cocina: qué se cocina de golpe, qué se congela y qué toca cada noche.
   semana: {wd:{platos}} · prepDia: 0 domingo, 6 sábado o null (sin meal prep)
   ===================================================================== */
const NOMBRE = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
export function tapersDe(semana, perfil){
  // Comidas de lunes a viernes que se llevan en táper.
  if (!perfil.taper) return [];
  return [1,2,3,4,5].map(wd => ({wd, plato:semana[wd] && semana[wd].platos.comida})).filter(x => x.plato);
}
/* Reglas de conservación: lo del meal prep aguanta 2 días en la nevera (lunes y martes); lo demás se congela
   si el plato lo permite y, si no, se cocina la noche antes. */
export function planTapers(semana, perfil){
  const conPrep = perfil.prepDia === 0 || perfil.prepDia === 6, nevera = perfil.prepDia === 6 ? 1 : 2;
  return tapersDe(semana, perfil).map(x => ({...x, modo: !conPrep ? 'noche' : x.wd <= nevera ? 'nevera' : x.plato.fz ? 'congelador' : 'noche'}));
}
export function pasosPrep(semana, perfil){
  const tp = planTapers(semana, perfil).filter(x => x.modo !== 'noche'), porPlato = new Map();
  for (const x of tp){ const k = x.plato.rid; if (!porPlato.has(k)) porPlato.set(k, {plato:x.plato, dias:[]}); porPlato.get(k).dias.push(x); }
  const pasos = [];
  for (const {plato, dias} of porPlato.values()){
    const n = dias.length; plato.pasos(n).forEach((t, i) => pasos.push(i === 0 ? `${plato.name} (${n} ${n === 1 ? 'ración' : 'raciones'}). ${t}` : t));
    const nev = dias.filter(d => d.modo === 'nevera').map(d => NOMBRE[d.wd]), con = dias.filter(d => d.modo === 'congelador').map(d => NOMBRE[d.wd]);
    const y = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length-1] : a[0];
    pasos.push(`Reparte en ${n} ${n === 1 ? 'táper' : 'tápers'} y deja que se enfríe (menos de 2 horas). ${nev.length ? `A la nevera: ${y(nev)}. ` : ''}${con.length ? `Al congelador, con la fecha: ${y(con)}.` : ''}`.trim());
  }
  return pasos;
}
/* Tareas de la noche anterior al día wd */
export function nocheAntes(semana, wd, perfil, entrenaPronto){
  const d = semana[wd]; if (!d) return []; const out = [], x = planTapers(semana, perfil).find(t => t.wd === wd);
  if (x && x.modo === 'congelador') out.push({t:`Pasa el táper del ${NOMBRE[wd]} (${x.plato.name.toLowerCase()}) del congelador a la nevera.`});
  if (x && x.modo === 'noche') out.push({t:`Cocina el táper de mañana: ${x.plato.name.toLowerCase()} (${x.plato.t} min).`, plato:x.plato});
  const des = d.platos.desayuno; if (des && des.noche) out.push({t:`Deja listo el desayuno: ${des.name.toLowerCase()}.`, plato:des});
  if (perfil.taper && wd >= 1 && wd <= 5) for (const h of ['media','merienda']) if (d.platos[h]) out.push({t:`Prepara para llevar: ${d.platos[h].name.toLowerCase()}.`});
  if (d.platos.cena && d.platos.cena.fish) out.push({t:'Mañana hay pescado para cenar: si lo tienes congelado, pásalo a la nevera.'});
  else if (!perfil.taper && d.platos.comida && d.platos.comida.fish) out.push({t:'Mañana hay pescado para comer: si lo tienes congelado, pásalo a la nevera.'});
  if (entrenaPronto) out.push({t:'Deja preparada la ropa de entreno.'});
  return out;
}
export function notaPlato(semana, wd, hueco, perfil){
  const p = semana[wd] && semana[wd].platos[hueco]; if (!p) return '';
  if (hueco === 'comida'){ const x = planTapers(semana, perfil).find(t => t.wd === wd); if (x) return x.modo === 'nevera' ? 'Táper · en la nevera' : x.modo === 'congelador' ? 'Táper · descongelado la noche antes' : 'Táper · hecho la noche antes'; }
  if (hueco === 'desayuno' && p.noche) return 'Montado la noche antes';
  return p.t <= 5 ? 'Al momento' : `Al momento (${p.t} min)`;
}
