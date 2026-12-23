/* =====================================================================
   Motor de menús. A partir del perfil:
   1) descarta lo que no se puede comer (dieta, alergias, gustos) o lo cambia por otra cosa,
   2) ajusta las cantidades de cada plato a los objetivos de la persona,
   3) reparte los platos de la semana con variedad.
   Todo es determinista: misma persona y misma semana → mismo menú.
   ===================================================================== */
import { ALIMENTOS, CAMBIOS, CORTO, DIETAS } from '../datos/alimentos.js';
import { RECETAS, PRINCIPALES, DESAYUNOS, TENTEMPIES, DESPENSA_ALERGIA } from '../datos/recetas.js';

export const ORDEN = ['pre','desayuno','media','comida','merienda','cena'];
export const HUECOS = {pre:'Antes de entrenar', desayuno:'Desayuno', media:'Media mañana', comida:'Comida', merienda:'Merienda', cena:'Cena'};
const REPARTO = {
  3:{desayuno:.27, comida:.39, cena:.34},
  4:{desayuno:.25, comida:.33, merienda:.13, cena:.29},
  5:{desayuno:.21, media:.10, comida:.31, merienda:.11, cena:.27}
};
export const huecosDe = perfil => ORDEN.filter(h => h !== 'pre' && h in REPARTO[perfil.nComidas || 4]);

/* ---------- Qué se puede comer ---------- */
export function prohibidas(perfil){
  const s = new Set((DIETAS[perfil.dieta] || DIETAS.omnivora).fuera);
  for (const a of perfil.alergias || []) if (a !== 'lactosa') s.add(a);
  return s;
}
export function permitido(id, perfil, veto = prohibidas(perfil)){
  const a = ALIMENTOS[id];
  return !!a && !a.tags.some(t => veto.has(t)) && !(perfil.noGusta || []).includes(id);
}
/* Alergias de esta persona que algunas marcas de este producto llevan: se avisa para que mire la etiqueta. */
export function etiqueta(id, perfil){ const a = perfil.alergias || []; return ALIMENTOS[id] ? ALIMENTOS[id].ojo.filter(t => a.includes(t)) : []; }
/* Alternativa cuando un alimento no vale. null = el plato no se puede hacer. */
function sustituto(id, perfil, veto, usados){
  const vistos = new Set([id]); let cola = [...(CAMBIOS[id] || [])];
  while (cola.length){
    const x = cola.shift(); if (vistos.has(x)) continue; vistos.add(x);
    if (!usados.has(x) && permitido(x, perfil, veto)) return x;
    if (ALIMENTOS[x].tags.length) cola = cola.concat(CAMBIOS[x] || []);
  }
  return null;
}
/* Receta con los alimentos ya resueltos para esta persona, o null. */
export function adaptar(rid, perfil){
  const r = RECETAS[rid]; if (!r) return null;
  if (r.polvo && !perfil.polvo) return null;
  const veto = prohibidas(perfil), mapa = {}, ing = [];
  if (r.desp.some(x => (DESPENSA_ALERGIA[x] || []).some(t => veto.has(t)))) return null;
  const usados = new Set(r.ing.map(i => i.id).filter(id => permitido(id, perfil, veto)));
  for (const i of r.ing){
    let id = i.id;
    if (!permitido(id, perfil, veto)){ id = sustituto(id, perfil, veto, usados); if (!id) return null; usados.add(id); }
    const a = ALIMENTOS[i.id], b = ALIMENTOS[id];
    // Misma energía al cambiar pan por tortillas, avena por sarraceno…; en verduras y fruta, el mismo peso.
    let q = i.q;
    if (id !== i.id && !['fyv','lac'].includes(a.grupo)) q = i.q * Math.max(.5, Math.min(2, a.kcal / b.kcal));
    if (b.u && id !== i.id) q = Math.max(1, Math.round(q / b.u)) * b.u;
    mapa[i.id] = id; ing.push({id, q, papel:i.papel});
  }
  return {rid, receta:r, mapa, ing};
}

/* ---------- Cantidades ---------- */
const PASO = {prot:10, pesc:10, hid:5, fyv:10, lac:25, gra:5, desp:5};
const pasoDe = a => a.u ? (a.media ? a.u/4 : a.u) : a.paso || PASO[a.grupo] || 10;
const LIMITE = {p:[.5, 2], c:[.35, 2.4], g:[.3, 2.6], v:[.75, 1.25]};
export function macrosDe(items){
  const t = {kcal:0, p:0, g:0, hc:0};
  for (const {id, q} of items){ const a = ALIMENTOS[id]; t.kcal += a.kcal*q/100; t.p += a.p*q/100; t.g += a.g*q/100; t.hc += a.hc*q/100; }
  return t;
}
/* Busca, a saltos de cantidad que se puedan pesar en casa, la combinación más cercana al objetivo del plato. */
export function ajustar(adaptada, meta){
  const its = adaptada.ing.map(i => {
    const a = ALIMENTOS[i.id], paso = pasoDe(a), [lo, hi] = LIMITE[i.papel];
    let min = Math.max(paso, Math.ceil(i.q*lo/paso)*paso), max = Math.max(min, Math.floor(i.q*hi/paso)*paso);
    if (a.u && !a.media){ min = a.u * Math.max(1, Math.round(i.q*Math.max(lo,.5)/a.u)); max = Math.max(min, Math.min(a.max || 9, Math.floor(i.q*hi/a.u))*a.u); if (i.papel === 'v') min = max = Math.max(1, Math.round(i.q/a.u))*a.u; }
    if (a.id === 'aceite' && i.papel !== 'v') min = 5;
    if (i.papel === 'c' && !a.u) min = Math.min(max, Math.max(min, a.kcal > 200 ? 40 : 100)); // nada de «25 g de arroz»
    if (adaptada.receta.fijo) min = max = i.q;
    const q = Math.max(min, Math.min(max, Math.round(i.q/paso)*paso));
    return {id:i.id, q, base:i.q, paso, min, max, papel:i.papel, a};
  });
  const T = macrosDe(its);
  const coste = t => {
    const ek = (t.kcal - meta.kcal)/meta.kcal, ep = (t.p - meta.p)/meta.p, eg = (t.g - meta.g)/meta.g;
    const med = t.kcal / Math.max(1, baseKcal); let reg = 0;
    for (const i of its) if (i.papel !== 'v'){ const d = (i.q/i.base)/med - 1; reg += d*d; }
    return 40*ek*ek + (ep < 0 ? 12 : 3)*ep*ep + (eg > 0 ? 2.2 : 1.2)*eg*eg + .1*reg;
  };
  const baseKcal = macrosDe(adaptada.ing).kcal;
  let mejor = coste(T);
  const mueve = (i, d) => { const f = d*i.paso/100; i.q += d*i.paso; T.kcal += i.a.kcal*f; T.p += i.a.p*f; T.g += i.a.g*f; T.hc += i.a.hc*f; };
  for (let vuelta = 0; vuelta < 160; vuelta++){
    let elegido = null, val = mejor - 1e-7;
    for (const i of its) for (const d of [1, -1]){
      if (i.q + d*i.paso > i.max + 1e-6 || i.q + d*i.paso < i.min - 1e-6) continue;
      mueve(i, d); const c = coste(T); mueve(i, -d);
      if (c < val){ val = c; elegido = [[i, d]]; }
      // Intercambios: subir uno y bajar otro a la vez evita quedarse atascado entre saltos grandes (huevos, latas, piezas).
      for (const j of its){ if (j === i) continue;
        for (const e of [1, -1]){ if (j.q + e*j.paso > j.max + 1e-6 || j.q + e*j.paso < j.min - 1e-6) continue;
          mueve(i, d); mueve(j, e); const c2 = coste(T); mueve(j, -e); mueve(i, -d);
          if (c2 < val){ val = c2; elegido = [[i, d], [j, e]]; } } }
    }
    if (!elegido) break;
    for (const [i, d] of elegido) mueve(i, d);
    mejor = val;
  }
  return its.map(({id, q, papel}) => ({id, q:Math.round(q), papel}));
}

/* ---------- Texto de cantidades y pasos ---------- */
// el formateador se crea una vez: hacerlo en cada cifra era un tercio de lo que se tarda en montar el plan
const FORMATO = [0, 2].map(d => new Intl.NumberFormat('es-ES', {maximumFractionDigits:d}));
const nf = (n, d=2) => FORMATO[d ? 1 : 0].format(Number(n));
export function cantidad(id, q){
  const a = ALIMENTOS[id];
  if (a.u){
    const n = q/a.u;
    if (a.media){ const c = Math.round(n*4)/4, t = c === .25 ? '¼' : c === .5 ? '½' : c === .75 ? '¾' : nf(c); return `${t} (${Math.round(q)} g)`; }
    const k = Math.round(n);
    if (a.lata) return `${k} ${k === 1 ? a.un : a.uns} (${Math.round(q)} g)`;
    return id === 'huevo' ? String(k) : `${k} (≈ ${Math.round(q)} g)`;
  }
  return `${nf(q,0)} ${a.ml ? 'ml' : 'g'}`;
}
/* Para los pasos: «2 huevos», «150 g de pollo» (la receta ya pone el «de») */
function cantidadPaso(id, q){
  const a = ALIMENTOS[id];
  if (id === 'huevo'){ const k = Math.round(q/a.u); return `${k} ${k === 1 ? 'unidad' : 'unidades'}`; }
  if (a.u && a.media) return `${cantidad(id, q).replace(/ \(.*/, '')} unidad`;
  if (a.u && !a.lata){ const k = Math.round(q/a.u); return `${k} ${k === 1 ? 'unidad' : 'unidades'}`; }
  if (a.lata){ const k = Math.round(q/a.u); return `${k} ${k === 1 ? a.un : a.uns}`; }
  return cantidad(id, q);
}
const mayus = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const pulir = s => mayus(s.replace(/ y (i|hi)(?!e)/gi, (m, x) => ' e ' + x).replace(/unidades de (tortillas|huevo)/g, (m, x) => x === 'huevo' ? 'huevos' : x).replace(/1 unidad de huevo/g, '1 huevo').replace(/1 unidad de tortillas/g, '1 tortilla')
  .replace(/1 unidad de (?=[a-záéíóúñ])/g, '1 ').replace(/(\d) unidades de dátiles/g, '$1 dátiles').replace(/(\d) unidades de (\S+)/g, (m, n, x) => `${n} ${x}${/s$/.test(x) ? '' : /[aeiouáéíóú]$/.test(x) ? 's' : 'es'}`).replace(/([¼½¾\d,]+) unidad de /g, '$1 '));
export const nombrePlato = ad => pulir(ad.receta.n.replace(/\{(\w+)\}/g, (_, id) => CORTO[ad.mapa[id]]));
export function pasosDe(ad, items, raciones = 1){
  const q = {}; ad.ing.forEach((x, i) => { q[ad.receta.ing[i].id] = items[i].q * raciones; });
  return ad.receta.pasos.map(t => pulir(t.replace(/\{(\w+)#\}/g, (_, id) => cantidadPaso(ad.mapa[id], q[id])).replace(/\{(\w+)\}/g, (_, id) => CORTO[ad.mapa[id]])));
}

/* ---------- Plato listo para pintar ---------- */
const sinLactosa = perfil => (perfil.alergias || []).includes('lactosa');
export const nombreAlimento = (id, perfil, lang = 'es') => ALIMENTOS[id][lang] + (sinLactosa(perfil) && ALIMENTOS[id].tags.includes('lactosa') ? (lang === 'ca' ? ' sense lactosa' : ' sin lactosa') : '');
export function metaDe(hueco, obj, perfil){
  const f = REPARTO[perfil.nComidas || 4][hueco], c = obj.centro;
  return {kcal:c.kcal*f, p:c.p*f, g:c.g*f};
}
const memo = new Map();
export function plato(rid, hueco, perfil, obj, meta = null){
  if (!rid) return null;
  const m = meta || (hueco === 'pre' ? {kcal:110, p:1, g:1} : metaDe(hueco, obj, perfil));
  const clave = [rid, hueco, Math.round(m.kcal/8), Math.round(m.p), Math.round(m.g), perfil._huella].join('|');
  if (memo.has(clave)) return memo.get(clave);
  const ad = adaptar(rid, perfil); if (!ad) return null;
  const its = ajustar(ad, m), t = macrosDe(its);
  const pl = {
    rid, name:nombrePlato(ad), cat:ad.receta.cat, t:ad.receta.t, tp:!!ad.receta.tp, fz:!!ad.receta.fz, noche:!!ad.receta.noche, desp:ad.receta.desp, fish:its.some(i => ALIMENTOS[i.id].grupo === 'pesc'),
    items:its.map(i => ({id:i.id, n:nombreAlimento(i.id, perfil), txt:cantidad(i.id, i.q), q:i.q})),
    kcal:Math.round(t.kcal), p:Math.round(t.p), g:Math.round(t.g), hc:Math.round(t.hc),
    pasos:n => pasosDe(ad, its, n || 1)
  };
  if (memo.size > 3000) memo.clear();
  memo.set(clave, pl); return pl;
}
/* Platos de un día. La cena se lleva la diferencia para que el total cuadre. */
export function platosDia(ids, perfil, obj){
  const out = {}, tot = {kcal:0, p:0, g:0, hc:0};
  const suma = p => { if (p) for (const k in tot) tot[k] += p[k]; };
  for (const h of ORDEN){ if (h === 'cena' || !ids[h]) continue; out[h] = plato(ids[h], h, perfil, obj); suma(out[h]); }
  if (ids.cena){
    const c = obj.centro, base = metaDe('cena', obj, perfil), lim = (v, b, a, z) => Math.max(b*a, Math.min(b*z, v));
    out.cena = plato(ids.cena, 'cena', perfil, obj, {kcal:lim(c.kcal - tot.kcal, base.kcal, .7, 1.35), p:lim(c.p - tot.p, base.p, .6, 1.5), g:lim(c.g - tot.g, base.g, .45, 1.5)});
    suma(out.cena);
  }
  for (const k in tot) tot[k] = Math.round(tot[k]);
  return {platos:out, total:tot};
}

/* ---------- Azar con semilla ---------- */
export function semilla(txt){ let h = 2166136261; for (const c of String(txt)){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function azar(s){ let a = s >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- Candidatos ---------- */
const principalesDe = perfil => PRINCIPALES.map(r => r.id).filter(id => adaptar(id, perfil));
export function candidatos(hueco, perfil){
  if (hueco === 'desayuno') return DESAYUNOS.map(r => r.id).filter(id => adaptar(id, perfil));
  if (hueco === 'media' || hueco === 'merienda') return TENTEMPIES.map(r => r.id).filter(id => adaptar(id, perfil));
  const v = principalesDe(perfil), lado = v.filter(id => !RECETAS[id].solo || RECETAS[id].solo === hueco);
  return lado.length ? lado : v;
}
/* Coste aproximado de una ración, para el presupuesto ajustado */
export const costePlato = p => p.items.reduce((s, i) => { const a = ALIMENTOS[i.id]; return s + (a.eur||0) * i.q/1000 * (a.media ? 1.4 : 1); }, 0);
const proteinaDe = id => { const i = RECETAS[id].ing.find(x => x.papel === 'p'); return i ? ALIMENTOS[i.id].tags.filter(t => !['carne','gluten','leche','lactosa'].includes(t))[0] || i.id : 'otra'; };

/* ---------- Semana ----------
   wd: 1 lunes … 6 sábado, 0 domingo. fijos: {wd:{hueco:receta}} se respetan (días pasados o cambios a mano).
   anteriores: recetas de la semana pasada, para no repetir. diasPre: días con entreno a primera hora. */
export function generarSemana(perfil, obj, {lunes, semillaPerfil = 1, vuelta = 0, fijos = {}, anteriores = [], diasPre = []} = {}){
  const SEM = [1,2,3,4,5,6,0], hs = huecosDe(perfil), rnd = azar(semilla(`${semillaPerfil}|${lunes}|${vuelta}`));
  const baraja = a => { a = a.slice(); for (let i = a.length-1; i > 0; i--){ const j = Math.floor(rnd()*(i+1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const antes = new Set(anteriores);
  // Quien come de todo recibe pocos platos de tofu, soja o seitán: son un recurso, no la base.
  const veta = prohibidas(perfil), soloVeg = veta.has('carne') && veta.has('pescado');
  const raro = id => !soloVeg && RECETAS[id].ing.some(i => i.papel === 'p' && ['tofu','texturizada','tempeh','seitan','edamame','provegetal'].includes(i.id));
  const punt = id => rnd() + (antes.has(id) ? .8 : 0) + (raro(id) ? .7 : 0);
  const orden = a => a.map(id => [punt(id), id]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

  // Desayunos y meriendas: dos de cada, uno entre semana y otro el fin de semana (menos compra y menos líos).
  const buenos = (lista, h) => { const o = orden(lista); const ok = o.filter(id => { const p = plato(id, h, perfil, obj), m = metaDe(h, obj, perfil); return p && Math.abs(p.kcal - m.kcal)/m.kcal < .22 && p.p > m.p*.55; }); return ok.length ? ok.concat(o.filter(x => !ok.includes(x))) : o; };
  const des = buenos(candidatos('desayuno', perfil), 'desayuno'), ten = {};
  for (const h of ['media','merienda']) if (hs.includes(h)) ten[h] = buenos(candidatos(h, perfil), h);
  // Cada intento prueba otra pareja de desayunos y tentempiés, empezando por la que mejor encaja.
  const parejas = k => {
    const gira = (l, n) => l.length ? l.slice(n % l.length).concat(l.slice(0, n % l.length)) : l;
    const d = gira(des, k % 5), rap = d.filter(id => RECETAS[id].t <= 10), desA = rap[0] || d[0] || null, desB = d.find(id => id !== desA) || desA, A = {desayuno:desA}, B = {desayuno:desB}, usados = [];
    for (const h in ten){ const t = gira(ten[h], Math.floor(k/2) % 5); A[h] = t.find(x => !usados.includes(x) && RECETAS[x].t <= 12) || t.find(x => !usados.includes(x)) || t[0] || null; usados.push(A[h]); B[h] = t.find(x => !usados.includes(x)) || A[h]; usados.push(B[h]); }
    return {A, B};
  };

  const com = candidatos('comida', perfil), cen = candidatos('cena', perfil), max = perfil.maxMin || 45;
  const cabe = (id, wd) => RECETAS[id].t <= ([6,0].includes(wd) ? 60 : max);
  const hayPre = !!adaptar('pre', perfil);
  const poco = perfil.presupuesto === 'ajustado';

  let mejor = null, mejorP = Infinity;
  const intentos = 26;
  for (let k = 0; k < intentos; k++){
    const {A, B} = parejas(k), S = {};
    for (const wd of SEM) S[wd] = {...(diasPre.includes(wd) && hayPre ? {pre:'pre'} : {}), ...(wd === 6 || wd === 0 ? B : A), ...(fijos[wd] || {})};
    const cs = soloVeg ? baraja(com) : baraja(com).sort((x, y) => (raro(x) || RECETAS[x].cat === 'legumbre' && rnd() < .5) - (raro(y) || false)), ds = baraja(cen), uso = {};
    const pon = (wd, h, id) => { if (!S[wd][h]) S[wd][h] = id; };
    // Comidas. Con táper: dos platos de cocina, cada uno para dos días; el resto, distintos.
    const laborales = [1,2,3,4,5];
    if (perfil.taper){
      const tp = cs.filter(id => RECETAS[id].tp), fz = tp.filter(id => RECETAS[id].fz && !antes.has(id)), a = fz[0] || tp[0], b = fz.find(x => x !== a && proteinaDe(x) !== proteinaDe(a)) || tp.find(x => x !== a) || a;
      if (a){ [[1,a],[3,a],[2,b],[4,b]].forEach(([wd, id]) => pon(wd, 'comida', id)); const c = tp.find(x => x !== a && x !== b) || b; pon(5, 'comida', c); }
    }
    const cuenta = id => SEM.reduce((n, wd) => n + (S[wd].comida === id) + (S[wd].cena === id), 0);
    const elige = (lista, wd, h, otro) => { let mejorId = null, mp = Infinity;
      for (const id of lista){ let p = rnd()*1.2 + cuenta(id)*4 + (antes.has(id) ? 1.4 : 0) + (cabe(id, wd) ? 0 : 5) + (uso[proteinaDe(id)] || 0)*.7 + (raro(id) ? 1.6 : 0);
        if (otro && S[wd][otro] && proteinaDe(S[wd][otro]) === proteinaDe(id)) p += 2.2;
        if (p < mp){ mp = p; mejorId = id; } }
      if (mejorId) uso[proteinaDe(mejorId)] = (uso[proteinaDe(mejorId)] || 0) + 1; return mejorId; };
    for (const wd of SEM) if (!S[wd].comida) pon(wd, 'comida', elige(perfil.taper && laborales.includes(wd) ? cs.filter(id => RECETAS[id].tp) : cs, wd, 'comida', 'cena'));
    for (const wd of SEM) if (!S[wd].cena) pon(wd, 'cena', elige(ds, wd, 'cena', 'comida'));

    // Nota de la semana: que cuadren los números, que haya variedad y que no se dispare el precio.
    let p = 0, eur = 0; const rep = {}, prot = {};
    for (const wd of SEM){
      const {platos, total} = platosDia(S[wd], perfil, obj);
      for (const m of ['kcal','p','g']){ const [a, b] = obj[m], v = total[m]; if (v < a) p += 14 + 60*(a-v)/a; else if (v > b) p += 14 + 60*(v-b)/b; }
      for (const h of ['comida','cena']){ const id = S[wd][h]; if (!id) { p += 50; continue; } rep[id] = (rep[id]||0) + 1; const q = proteinaDe(id); prot[q] = (prot[q]||0) + 1; if (platos[h]) eur += costePlato(platos[h]); }
      if (S[wd].comida && proteinaDe(S[wd].comida) === proteinaDe(S[wd].cena)) p += 2;
    }
    for (const id in rep){ const tope = perfil.taper && RECETAS[id].tp ? 2 : 1; if (rep[id] > tope) p += 5*(rep[id] - tope); if (antes.has(id)) p += 1.5; }
    const nProt = k2 => prot[k2] || 0, veto = prohibidas(perfil);
    if (!veto.has('pescado') && nProt('pescado') < 2) p += 4*(2 - nProt('pescado'));
    const leg = SEM.reduce((n, wd) => n + ['comida','cena'].filter(h => S[wd][h] && RECETAS[S[wd][h]].cat === 'legumbre').length, 0); if (leg < 2) p += 3*(2 - leg); if (!soloVeg && leg > 4) p += 3*(leg - 4);
    p += 1.5 * SEM.reduce((n, wd) => n + ['comida','cena'].filter(h => S[wd][h] && raro(S[wd][h])).length, 0);
    if (nProt('ternera') + nProt('cerdo') > 4) p += 3*(nProt('ternera') + nProt('cerdo') - 4);
    p += eur * (poco ? .22 : .03);
    if (p < mejorP){ mejorP = p; mejor = S; }
  }
  // Último repaso: si un día se sale de los márgenes, se cambia la cena (o el tentempié) por la que mejor cuadre.
  const fuera = (ids) => { const {total} = platosDia(ids, perfil, obj); return ['kcal','p','g'].reduce((x, m) => x + Math.max(0, (obj[m][0]-total[m])/obj[m][0], (total[m]-obj[m][1])/obj[m][1]), 0); };
  for (const wd of SEM){
    let f = fuera(mejor[wd]); if (!f) continue;
    const libres = h => !(fijos[wd] || {})[h];
    const usadas = new Set(SEM.flatMap(x => [mejor[x].comida, mejor[x].cena]));
    const prueba = (h, lista) => { if (!f || !libres(h)) return; let mejorId = null, mp = f;
      for (const id of lista){ const v = fuera({...mejor[wd], [h]:id}) + (usadas.has(id) ? .012 : 0); if (v < mp - 1e-9){ mp = v; mejorId = id; } }
      if (mejorId){ mejor[wd][h] = mejorId; f = fuera(mejor[wd]); } };
    prueba('cena', cen.filter(id => cabe(id, wd)));
    for (const h in ten) prueba(h, ten[h]);
    if (!perfil.taper) prueba('comida', com.filter(id => cabe(id, wd)));
    prueba('desayuno', des);
    prueba('cena', cen);
  }
  for (const wd of SEM) for (const h of ORDEN) if (h !== 'pre' && !hs.includes(h)) delete mejor[wd][h];
  return mejor;
}

/* Alternativas a un plato, ordenadas por parecido en energía y proteína */
export function alternativas(rid, hueco, perfil, obj, ids){
  const actual = platosDia(ids, perfil, obj).platos[hueco];
  return candidatos(hueco, perfil).filter(id => id !== rid).map(id => {
    const d = platosDia({...ids, [hueco]:id}, perfil, obj), p = d.platos[hueco]; if (!p) return null;
    const fuera = ['kcal','p','g'].filter(m => d.total[m] < obj[m][0] || d.total[m] > obj[m][1]).length;
    return {id, plato:p, encaja:fuera === 0, dist:fuera*10 + (actual && actual.cat === p.cat ? 1 : 0) + Math.abs(d.total.kcal - obj.centro.kcal)/200};
  }).filter(Boolean).sort((a, b) => a.dist - b.dist);
}
