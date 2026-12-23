// Pruebas del motor, sin navegador: node --test tests/motor.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, perfilAzar } from './perfiles.mjs';
const caja = new Map(); globalThis.localStorage = {getItem:k => caja.has(k) ? caja.get(k) : null, setItem:(k, v) => caja.set(k, String(v)), removeItem:k => caja.delete(k)};
const { ALIMENTOS, DIETAS } = await import('../js/datos/alimentos.js'), { EJERCICIOS } = await import('../js/datos/ejercicios.js');
const M = await import('../js/motor/menu.js'), N = await import('../js/motor/nutricion.js'), T = await import('../js/motor/entreno.js'), C = await import('../js/motor/compra.js'), P = await import('../js/motor/plan.js');
const E = await import('../js/estado.js'), { addDays, mondayOf, todayISO } = await import('../js/util.js'), { crearDemo } = await import('../js/demo.js');

const semanas = n => { const p = P.normalizar(perfilAzar(n)), d = P.derivar(p); return {p, d, S:M.generarSemana(d.P, d.obj, {lunes:'2026-12-21', semillaPerfil:n, diasPre:P.diasTemprano(d.P, d.semanaTipo)})}; };
const LOTE = Array.from({length:60}, (_, i) => semanas(i + 1));

test('60 personas distintas: nada prohibido en el plato, por dieta, alergia o gusto', () => {
  for (const {p, d, S} of LOTE) for (const dia of Object.values(S)) for (const pl of Object.values(M.platosDia(dia, d.P, d.obj).platos)) for (const it of pl.items){
    const a = ALIMENTOS[it.id], veto = [...DIETAS[p.dieta].fuera, ...p.alergias.filter(x => x !== 'lactosa')];
    assert.ok(!a.tags.some(t => veto.includes(t)), `${p.dieta}/${p.alergias}: ${pl.name} lleva ${a.es}`); assert.ok(!p.noGusta.includes(it.id), `${pl.name} lleva ${a.es}, que no gusta`); assert.ok(it.q > 0);
  }
});
test('Las recetas no nombran alimentos prohibidos en los pasos', () => {
  const PAL = {leche:/\b(leche(?! de coco)|queso|skyr|yogur griego|mozzarella|feta|mantequilla|nata)\b/i, huevo:/\bhuevos?\b/i, carne:/\b(pollo|pavo|ternera|lomo|jamón)\b/i, pescado:/\b(atún|salmón|merluza|bacalao|sardinas)\b/i, marisco:/\bgambas\b/i, soja:/\bsoja\b/i, cacahuete:/\bcacahuetes?\b/i, sesamo:/\b(sésamo|tahini|hummus)\b/i, miel:/\bmiel\b/i};
  for (const extra of [{dieta:'vegana'}, {dieta:'vegetariana'}, {alergias:['leche']}, {alergias:['huevo']}, {alergias:['soja']}, {alergias:['cacahuete']}, {alergias:['sesamo']}, {alergias:['pescado','marisco']}]){
    const d = P.derivar(P.normalizar({...BASE, polvo:true, ...extra})), veto = M.prohibidas(d.P);
    for (const h of M.huecosDe(d.P)) for (const c of M.candidatos(h, d.P)){ const pl = M.plato(c.id ?? c, h, d.P, d.obj); assert.ok(pl, `sin plato ${JSON.stringify(c)}`); const txt = [pl.name, ...pl.pasos(1), ...pl.pasos(3)].join(' · '); for (const v of veto) if (PAL[v]) assert.ok(!PAL[v].test(txt), `${JSON.stringify(extra)} → ${txt}`); assert.ok(!/[{}]|undefined|NaN/.test(txt), txt); }
  }
});
test('Energía y macros en rango casi siempre (≥ 97 % de los días)', () => {
  let dias = 0, mal = 0; for (const {d, S} of LOTE) for (const dia of Object.values(S)){ dias++; const t = M.platosDia(dia, d.P, d.obj).total; if (['kcal','p','g'].some(k => t[k] < d.obj[k][0] || t[k] > d.obj[k][1])) mal++; assert.ok(t.kcal > d.obj.kcal[0]*.9 && t.kcal < d.obj.kcal[1]*1.1, `kcal ${t.kcal} fuera de ${d.obj.kcal}`); }
  assert.ok(mal/dias <= .03, `${mal} de ${dias} días fuera de rango`);
});
test('El objetivo de energía nunca es peligroso', () => {
  for (let n = 1; n <= 1500; n++){ const p = P.normalizar(perfilAzar(n)), o = P.derivar(p).obj; for (const aj of [0, -450, 450]){ const q = P.derivar(p, aj).obj; assert.ok(q.centro.kcal >= q.suelo - 5 && q.centro.kcal >= 1200, `${n}: ${q.centro.kcal}`); }
    assert.ok(o.centro.p/p.peso <= 2.4 && o.centro.kcal < 5200 && o.agua >= 1.5 && o.agua <= 4, `${n}`); if (p.edad < 18 || N.imc(p) < 18.5) assert.notEqual(o.objetivo, 'perder', `perfil ${n}`); }
});
test('Con la salud delicada no hay calorías ni menú ni intensidad', () => {
  for (const s of Object.keys(N.SALUD)){ caja.clear(); E.ponerEstado(E.estadoInicial()); E.crearPerfil({...BASE, salud:[s], saludOk:true, ...(s === 'tca' ? {altura:null, peso:null, objetivo:''} : {})}); assert.equal(E.cuidado(), true); assert.equal(E.hayMenu(), false); assert.ok(Number.isFinite(E.plan.obj.agua)); assert.ok(Object.values(E.state.settings.week).every(x => ['paseo','movilidad','descanso'].includes(x))); E.recargar(); assert.ok(E.state.perfil, 'se conserva al reabrir'); }
});
test('Entreno: respeta días, material, molestias y nivel', () => {
  for (let n = 1; n <= 1200; n++){ const p = P.normalizar(perfilAzar(n)), sem = T.semanaEntreno(p), ses = T.sesionesDe(p, n % 8); for (const [wd, id] of Object.entries(sem)) if (!p.dias.includes(+wd)) assert.equal(id, 'descanso');
    for (const id of new Set(Object.values(sem))){ const s = ses[id]; assert.ok(s, id); assert.equal(new Set(s.ex.map(x => x.id)).size, s.ex.length); for (const x of s.ex){ const e = EJERCICIOS[x.id]; assert.ok(!e.no.some(l => p.lesiones.includes(l)), `${n}: ${e.n}`); assert.ok(e.mat === 'nada' || p.material.includes('gimnasio') || p.material.includes(e.mat), `${n}: ${e.n} pide ${e.mat}`); assert.ok(e.nivel <= p.nivel, `${n}: ${e.n} es de nivel ${e.nivel}`); } } }
});
test('Compra: suma lo de la semana, sin lo ya marcado, y el mensaje sirve para cualquiera', () => {
  caja.clear(); E.ponerEstado(E.estadoInicial()); E.crearPerfil({...BASE, saludOk:true}, {contacto:{name:'Marta', tel:'600 111 222'}}); const mon = addDays(mondayOf(todayISO()), 7), c = E.compra(mon), its = c.grupos.flatMap(g => g.items); assert.ok(its.length > 10 && c.eur > 15);
  const usados = new Set(Object.values(E.semanaPlatos(mon)).flatMap(d => Object.values(d.platos).flatMap(p => p.items.map(i => i.id)))); for (const i of its) assert.ok(usados.has(i.id), i.id); assert.equal(its.length, usados.size);
  const m = E.mensaje(mon); assert.match(m, /^Hola, Marta\./); assert.ok(!/mam[aá]|undefined|NaN/i.test(m)); E.state.shopChecks[mon] = {[its[0].id]:true}; assert.ok(!E.mensaje(mon).includes(its[0].texto)); assert.match(E.mensaje(mon, null), /^Hola/); assert.ok(!E.mensaje(mon, null).includes('Marta'));
  E.state.perfil.idiomaLista = 'ca'; assert.match(E.mensaje(mon), /PROTEÏNES|HIDRATS/); assert.equal(C.enlaceWhatsApp('a b', '600 111 222'), 'https://wa.me/34600111222?text=a%20b'); assert.equal(C.telefono('+44 7700 900123'), '447700900123'); assert.equal(C.telefono('123'), '');
});
test('Cambiar el perfil rehace lo que viene y no toca lo registrado', () => {
  caja.clear(); crearDemo(); const ayer = addDays(todayISO(), -1), antes = JSON.stringify(E.state.days[ayer]), comio = () => { const m = E.menuDia(ayer); return Object.entries(m.platos).map(([h, x]) => `${h}: ${x.name} ${x.kcal} ${x.items.map(i => i.txt)}`).join(' | ') + m.total.kcal; }, menuAyer = comio(), plan = E.plannedFor(ayer), pct = E.dayPct(ayer, E.state.days[ayer]);
  E.crearPerfil({...E.state.perfil, dieta:'vegana', dias:[0, 3], nComidas:3}); assert.equal(JSON.stringify(E.state.days[ayer]), antes); assert.equal(comio(), menuAyer); assert.equal(E.plannedFor(ayer), plan); assert.equal(E.dayPct(ayer, E.state.days[ayer]), pct);
  const man = E.menuDia(addDays(todayISO(), 1)); assert.equal(Object.keys(man.platos).filter(h => h !== 'pre').length, 3); for (const p of Object.values(man.platos)) for (const i of p.items) assert.ok(!ALIMENTOS[i.id].tags.some(t => ['carne','leche','huevo','pescado','marisco','miel'].includes(t)));
  const lun = mondayOf(todayISO()); for (const i of E.compra(lun).grupos.flatMap(g => g.items)) assert.ok(!ALIMENTOS[i.id].tags.includes('carne'), 'la compra no repite lo ya comido'); E.ponerEstado(JSON.parse(JSON.stringify(E.state))); assert.equal(comio(), menuAyer, 'y sobrevive a guardar y abrir');
});
test('Datos estropeados o a medias no rompen la app', () => {
  for (const malo of [null, 5, 'x', [], {}, {perfil:{}}, {perfil:{...BASE, edad:'abc', dias:'no', dieta:'rara', alergias:['nada']}, days:{'2026-01-01':null, zzz:{}, '2026-01-02':{sleep:3, meals:[], training:'x', habits:null, weight:'70,5'}}, weeks:7, contacts:'x', settings:null}]){ const s = E.migrate(malo); assert.equal(typeof s.days, 'object'); E.ponerEstado(malo); E.save(); E.recargar(); if (E.state.perfil){ E.menuDia(todayISO()); E.streaks(); E.summarize(addDays(todayISO(), -30), todayISO()); } }
  caja.clear(); E.ponerEstado(E.estadoInicial()); E.crearPerfil({...BASE, saludOk:true}); const a = JSON.stringify(E.state); E.ponerEstado(JSON.parse(a)); assert.equal(JSON.stringify(E.state), a, 'una copia se recupera idéntica');
});
test('Una copia manipulada no cuela código', () => {
  const x = '<img src=x onerror=alert(1)>', s = E.migrate({perfil:{...BASE, nombre:x, habitos:[{id:x, t:x, s:x}]}, creado:x, days:{[x]:{}, '2026-01-02':{training:{type:x, duration:x, rpe:x}, sleep:{bed:x, wake:x, hours:x, quality:x}, weight:x, req:{m:[x], h:[x]}}}, overrides:{'2026-01-02':x, [x]:'paseo'}, measurements:{'2026-01-02':{waist:x}, [x]:{}}, weeks:{'2025-12-29':{dias:{}, foto:{1:{platos:{comida:{name:x, kcal:x, cat:x, items:[{id:x}]}}, total:{kcal:x}}}}}, settings:{week:{0:x,1:x,2:x,3:x,4:x,5:x,6:x}, theme:x, ajuste:x, lastBackup:x}});
  const donde = []; (function mira(o, r){ for (const [k, v] of Object.entries(o)){ if (k.includes('<') || (typeof v === 'string' && v.includes('<'))) donde.push(r + k.slice(0, 12)); else if (v && typeof v === 'object') mira(v, r + k + '.'); } })(s, '');
  assert.deepEqual(donde.sort(), ['days.2026-01-02.req.h.0','perfil.habitos.0.id','perfil.habitos.0.s','perfil.habitos.0.t','perfil.nombre','weeks.2025-12-29.foto.1.platos.comida.cat','weeks.2025-12-29.foto.1.platos.comida.name'], 'solo quedan textos que la pantalla escapa');
});
test('Solo escribe en sus propias claves', () => { caja.clear(); caja.set('otra-app.v1', 'OTRA APP'); E.ponerEstado(E.estadoInicial()); E.crearPerfil({...BASE}); E.save(); assert.equal(caja.get('otra-app.v1'), 'OTRA APP'); assert.ok([...caja.keys()].filter(k => k !== 'otra-app.v1').every(k => k.startsWith('vektra.'))); });
