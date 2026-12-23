/* Ejemplo con datos inventados: una persona ficticia con cinco semanas de historia. */
import { addDays, todayISO, weekday, mondayOf } from './util.js';
import { azar } from './motor/menu.js';
import { state, plan, ponerEstado, estadoInicial, crearPerfil, crearSemana, blankDay, requisitos, plannedFor, sesion, recalcular, save } from './estado.js';
import { kindOf } from './estado.js';

export const PERFIL_DEMO = {nombre:'Alex', sexo:'x', edad:34, altura:172, peso:75, objetivo:'perder', salud:[], saludOk:true, lesiones:[], trabajo:'sentado', despertar:'07:00', dormir:'23:00', estilo:'hibrido', dias:[1,3,5], minutos:45, horaEntreno:'tarde',
  material:['mancuernas','bandas'], nivel:2, cardio:'correr', dieta:'omnivora', alergias:[], noGusta:['berenjena'], polvo:false, nComidas:4, taper:true, prepDia:0, maxMin:30, presupuesto:'normal', idiomaLista:'es', diaCompra:6};
export function crearDemo(){
  ponerEstado(estadoInicial()); const w = weekday(todayISO()); // el ejemplo siempre enseña un día con entreno
  crearPerfil({...PERFIL_DEMO, dias:[w, (w + 1) % 7, (w + 3) % 7, (w + 5) % 7]}, {contacto:{name:'Marta', tel:''}});
  const hoy = todayISO(), r = azar(2024), ini = addDays(mondayOf(hoy), -28); state.creado = ini; state.semilla = 7;
  const sem = state.settings.week; if (!sem[w].startsWith('fuerza')){ const f = [1,2,3,4,5,6,0].find(x => sem[x].startsWith('fuerza')); [sem[w], sem[f]] = [sem[f], sem[w]]; }
  recalcular(); state.weeks = {};
  for (let m = ini; m <= mondayOf(hoy); m = addDays(m, 7)) crearSemana(m);
  const vez = {};
  for (let d = ini, n = 0; d < hoy; d = addDays(d, 1), n++){
    const racha = d >= addDays(hoy, -6); if (r() < .04 && !racha) continue;
    const day = blankDay(), id = plannedFor(d), s = sesion(id, d), flojo = r() < .18 && !racha, si = p => { const x = r(); return racha ? x < .985 : x < (flojo ? p*.55 : p); }; day.req = requisitos(); day.training.type = id;
    for (const h of day.req.m) if (si(.93)) day.meals[h] = true; for (const h of day.req.h) if (si(.87)) day.habits[h] = true;
    day.waterMl = Math.round((flojo ? 1400 + r()*700 : racha ? 2750 : 2250 + r()*750)/250)*250;
    const dur = (racha ? 7.1 : 6.4) + r()*(racha ? 1 : 1.7); day.sleep = {bed:'23:15', wake:'07:00', hours:Math.round(dur*4)/4, quality:1 + Math.min(4, Math.floor(r()*2.5 + (dur > 7 ? 2 : 1)))};
    if ([1,3,5].includes(weekday(d))) day.weight = Math.round((75.9 - n*.045 + (r() - .5)*.7)*10)/10;
    if (kindOf(id) !== 'descanso' && si(.9)){ day.training.completed = true; day.training.duration = Math.max(10, s.duration + Math.round((r() - .5)*8)); day.training.rpe = ['facil','bien','bien','duro'][Math.floor(r()*4)];
      for (const x of s.ex){ const v = vez[x.id] = (vez[x.id] || 0) + 1, kg = x.mat === 'mancuernas' ? 10 + Math.floor(v/2)*2 : null; day.training.log[x.id] = Array.from({length:x.series}, (_, k) => ({reps:Math.min(x.reps[1], x.reps[0] + v - (k > 1 ? 1 : 0)), kg})); } }
    state.days[d] = day;
  }
  state.measurements[ini] = {waist:86, hip:100, chest:98, arm:31, thigh:56}; state.measurements[addDays(ini, 14)] = {waist:85.2, hip:99.5, chest:98, arm:31.2, thigh:55.8};
  recalcular(); save(); return plan;
}
