/* =====================================================================
   Modos a pantalla completa: cocina (pasos con temporizador) y entreno
   (series con descanso, o bloques cronometrados para cardio y movilidad).
   ===================================================================== */
import { $, app, toast, quitaToast, haptic, beep, prepararSonido, pantallaEncendida, confeti } from './ui.js';
import { esc, pad, reloj, num, fmt, ICON, reduceMotion, todayISO } from './util.js';
import { state, saveSoon, save, ensureDay, sesion, ultimaVez } from './estado.js';
import { textoReps, consejoCarga } from './motor/entreno.js';
import { ALIMENTOS } from './datos/alimentos.js';

const PARA = '<p class="para">' + ICON.stop + '<span>Para si notas dolor en el pecho, mareo o falta de aire. Si no se pasa enseguida, llama al 112.</span></p>';

let modo = null; // {tipo:'cocina'|'entreno', …}
const caja = () => $('modo');
function abrir(html, etiqueta){ const el = caja(); if (el.classList.contains('hidden')) quitaToast(); el.innerHTML = html; el.setAttribute('aria-label', etiqueta); el.classList.remove('hidden'); document.body.style.overflow = 'hidden'; $('app').inert = true; prepararSonido(); pantallaEncendida(true); }
function cerrar(){ if (!modo) return; clearInterval(modo.tick); Object.values(modo.timers || {}).forEach(t => clearInterval(t.again)); modo = null; const el = caja(); el.classList.add('hidden'); el.innerHTML = ''; document.body.style.overflow = ''; $('app').inert = false; pantallaEncendida(false); app.renderKeepScroll(); }
export const modoAbierto = () => !!modo;
export const cerrarModo = () => cerrar();

/* ================= Cocina ================= */
/* Seguridad en la cocina según lo que lleve el plato (criterios generales de las agencias de seguridad alimentaria). */
export function avisoCocina(ids){
  const t = ids.flatMap(id => ALIMENTOS[id] ? [...ALIMENTOS[id].tags, ALIMENTOS[id].grupo, id] : []), out = [];
  if (t.includes('ave') || t.includes('cerdo') || t.includes('picada')) out.push('La carne, hecha por dentro y sin zonas rosas.');
  if (t.includes('huevo')) out.push('El huevo, bien cuajado.');
  if (t.includes('pesc')) out.push('El pescado, hecho hasta el centro. Si lo quieres poco hecho, congélalo antes al menos 5 días.');
  return out.length ? out.join(' ') + ' Lava manos, tabla y cuchillo después de tocar crudo.' : '';
}
export function openCook(title, pasosDe, prefix, {raciones = 0, aviso = ''} = {}){
  const steps = pasosDe(raciones || 1); if (!steps.length){ toast('Este plato no tiene pasos'); return; }
  modo = {tipo:'cocina', title, pasosDe, steps, prefix, raciones, aviso, idx:0, timers:{}, tick:setInterval(tickCocina, 250)};
  pintaCocina();
}
function pintaCocina(){
  const {title, steps, prefix, raciones, aviso} = modo;
  abrir(`<div class="cook-top"><div><div class="eyebrow">Modo cocina</div><b>${esc(title)}</b></div><button class="icon" data-m="close" aria-label="Cerrar modo cocina">${ICON.x}</button></div>
    ${raciones ? `<div class="raciones"><span class="small muted">Raciones</span><button data-m="rac" data-d="-1" aria-label="Una ración menos" ${raciones <= 1 ? 'disabled' : ''}>−</button><b>${raciones}</b><button data-m="rac" data-d="1" aria-label="Una ración más" ${raciones >= 8 ? 'disabled' : ''}>+</button></div>` : ''}
    ${aviso ? `<p class="para">${ICON.info}<span>${esc(aviso)}</span></p>` : ''}
    <div class="cook-steps" id="cook-steps" tabindex="0" role="group" aria-label="Pasos">${steps.map((t, i) => { const k = `${prefix}:${i}`, m = [...t.matchAll(/(\d+)\s*min\b/g)].map(x => +x[1]).filter(x => x > 0 && x <= 180);
      return `<article class="cook-step ${state.cookDone[k] ? 'done' : ''}" data-i="${i}"><div class="n">${pad(i+1)}</div><p>${esc(t)}</p>${m.length ? `<div class="timer">${m.map((x, j) => `<button data-m="timer" data-i="${i}" data-j="${j}" data-min="${x}">▶ ${pad(x)}:00</button>`).join('')}</div>` : ''}</article>`; }).join('')}</div>
    <div class="cook-dots" id="cook-dots">${steps.map((_, i) => `<i class="${i === modo.idx ? 'on' : ''} ${state.cookDone[`${prefix}:${i}`] ? 'ok' : ''}"></i>`).join('')}</div>
    <div class="cook-nav"><button data-m="prev">Anterior</button><button class="primary" data-m="done">Hecho ✓</button><button data-m="next">Siguiente</button></div>`, 'Modo cocina');
  const sc = $('cook-steps'); sc.scrollLeft = modo.idx * sc.clientWidth;
  sc.addEventListener('scroll', () => { const i = Math.round(sc.scrollLeft / sc.clientWidth); if (modo && i !== modo.idx){ modo.idx = i; puntos(); } }, {passive:true});
}
function puntos(){ document.querySelectorAll('#cook-dots i').forEach((d, i) => { d.classList.toggle('on', i === modo.idx); d.classList.toggle('ok', !!state.cookDone[`${modo.prefix}:${i}`]); }); }
function irPaso(i){ modo.idx = Math.max(0, Math.min(modo.steps.length-1, i)); const sc = $('cook-steps'); sc.scrollTo({left:modo.idx*sc.clientWidth, behavior:reduceMotion() ? 'auto' : 'smooth'}); puntos(); }
function tickCocina(){ const now = Date.now();
  for (const t of Object.values(modo.timers)){ const b = document.querySelector(`[data-m="timer"][data-i="${t.i}"][data-j="${t.j}"]`); if (!b || t.state !== 'run') continue; const left = Math.max(0, Math.round((t.end - now)/1000)); b.textContent = `❚❚ ${pad(Math.floor(left/60))}:${pad(left%60)}`;
    if (left <= 0){ t.state = 'ring'; b.className = 'ring'; b.textContent = '¡Listo! Toca para parar'; beep(3); haptic([200,100,200]); t.again = setInterval(() => { beep(2); haptic([200,100,200]); }, 4000); } } }
function tocaTimer(b){ const i = +b.dataset.i, j = +b.dataset.j, m = +b.dataset.min, id = `${i}-${j}`, t = modo.timers[id] || (modo.timers[id] = {i, j, left:m*60, state:'idle'});
  if (t.state === 'idle' || t.state === 'pause'){ t.end = Date.now() + t.left*1000; t.state = 'run'; b.className = 'run'; haptic(10); }
  else if (t.state === 'run'){ t.left = Math.max(0, Math.round((t.end - Date.now())/1000)); t.state = 'pause'; b.className = ''; b.textContent = `▶ ${pad(Math.floor(t.left/60))}:${pad(t.left%60)}`; }
  else { clearInterval(t.again); delete modo.timers[id]; b.className = ''; b.textContent = `▶ ${pad(m)}:00`; } }

/* ================= Entreno ================= */
export function openEntreno(d, id){
  const s = sesion(id, d); if (!s.ex.length && !(s.bloques || []).length){ toast('Hoy toca descansar'); return; }
  const day = ensureDay(d); day.training.type = id; saveSoon();
  modo = {tipo:'entreno', d, s, t0:Date.now(), fase:s.ex.length ? 'ex' : 'bloques', i:0, desc:null, tick:setInterval(tickEntreno, 250)};
  if (s.ex.length){ const p = s.ex.findIndex(x => (day.training.log[x.id] || []).filter(y => y && y.reps).length < x.series); modo.i = Math.max(0, p); }
  else iniciaBloques(s.bloques, false);
  pintaEntreno();
}
function iniciaBloques(bl, calentando){ modo.fase = 'bloques'; modo.calentando = calentando; modo.bl = bl; modo.b = 0; modo.left = bl[0].seg; modo.run = false; }
const cabecera = (t, s) => `<div class="cook-top"><div><div class="eyebrow">${esc(t)}</div><b>${esc(s)}</b></div><button class="icon" data-m="close" aria-label="Salir del entreno">${ICON.x}</button></div>`;
function pintaEntreno(){
  if (modo.fase === 'fin') return pintaFin();
  if (modo.fase === 'bloques') return pintaBloques();
  const {s, d, i} = modo, x = s.ex[i], day = ensureDay(d), log = day.training.log[x.id] || [], prev = ultimaVez(x.id, d), hechas = log.filter(y => y && y.reps).length, esSeg = x.uni.startsWith('seg'), conPeso = x.mat !== 'nada' || /mochila|botellas/.test(x.n);
  const base = n => (log[n] && log[n].reps) || (prev && prev.series[n] && prev.series[n].reps) || x.reps[1 - (n > 0 ? 1 : 0)] || x.reps[0], kg = n => log[n] && log[n].kg != null ? log[n].kg : prev && prev.series[n] && prev.series[n].kg != null ? prev.series[n].kg : n > 0 && log[n-1] && log[n-1].kg != null ? log[n-1].kg : '';
  abrir(`${cabecera(`${s.name} · ${i+1} de ${s.ex.length}`, s.title)}
    <div class="tr-prog" aria-hidden="true">${s.ex.map((y, k) => `<i class="${k === i ? 'on' : ''} ${(day.training.log[y.id] || []).filter(z => z && z.reps).length >= y.series ? 'ok' : ''}"></i>`).join('')}</div>
    <div class="tr-body">
      ${i === 0 && !hechas ? `<button class="tr-cal" data-m="calentar">${ICON.play}<span><b>Calentar primero</b><small>4 minutos guiados</small></span></button>` : ''}
      ${i === 0 && !hechas ? PARA : ''}
      <h2 class="tr-n">${esc(x.n)}</h2>
      <p class="tr-meta"><b>${x.series} × ${esc(textoReps(x))}</b> · descanso ${reloj(x.desc)}</p>
      <p class="tr-clave">${esc(x.clave)}</p>
      <div class="banner info">${esc(consejoCarga(x, prev && prev.series))}</div>
      <div class="series"><div class="sr sr-h"><span>Serie</span><span>${esSeg ? 'Segundos' : 'Reps'}</span><span>${conPeso ? 'Kg' : ''}</span><span></span></div>
      ${Array.from({length:Math.max(x.series, log.length)}, (_, n) => { const ok = !!(log[n] && log[n].reps); return `<div class="sr ${ok ? 'ok' : n === hechas ? 'now' : ''}"><b>${n+1}</b><input inputmode="numeric" aria-label="${esSeg ? 'Segundos' : 'Repeticiones'} de la serie ${n+1}" data-reps="${n}" value="${base(n)}">${conPeso ? `<input inputmode="decimal" aria-label="Kilos de la serie ${n+1}" data-kg="${n}" value="${String(kg(n)).replace('.', ',')}" placeholder="0">` : '<span></span>'}<button data-m="serie" data-n="${n}" class="tick ${ok ? 'on' : ''}" aria-label="${ok ? 'Desmarcar' : 'Marcar'} serie ${n+1}" aria-pressed="${ok}">${ICON.check}</button></div>`; }).join('')}</div>
      <button class="ghost center list-btn" data-m="masserie">Añadir una serie</button>
    </div>
    <div class="descanso hidden" id="descanso"><span class="eyebrow">Descanso</span><b id="desc-t">0:00</b><button data-m="desc-mas">+15 s</button><button class="primary" data-m="desc-fin">Saltar</button></div>
    <div class="cook-nav"><button data-m="ex-prev" ${i === 0 ? 'disabled' : ''}>Anterior</button><button class="primary" data-m="ex-next">${i === s.ex.length-1 ? 'Terminar' : 'Siguiente'}</button><button data-m="acabar">Acabar</button></div>`, 'Modo entreno');
  pintaDescanso();
}
function pintaDescanso(){ const el = $('descanso'); if (!el || !modo) return; const on = !!modo.desc; el.classList.toggle('hidden', !on); if (on) $('desc-t').textContent = reloj(Math.max(0, Math.ceil((modo.desc - Date.now())/1000))); }
function marcaSerie(n){
  const x = modo.s.ex[modo.i], day = ensureDay(modo.d), log = day.training.log[x.id] || (day.training.log[x.id] = []), ya = log[n] && log[n].reps;
  while (log.length <= n) log.push({reps:null, kg:null});
  if (ya) log[n] = {reps:null, kg:log[n].kg}; else { const r = document.querySelector(`[data-reps="${n}"]`), k = document.querySelector(`[data-kg="${n}"]`), v = num(r.value); if (!v){ toast('Escribe cuántas has hecho'); r.focus(); return; } log[n] = {reps:Math.round(v), kg:k ? num(k.value) : null}; }
  haptic(12); saveSoon(); const hechas = log.filter(y => y && y.reps).length;
  modo.desc = !ya && !(modo.i === modo.s.ex.length-1 && hechas >= x.series) ? Date.now() + x.desc*1000 : null;
  const y = document.querySelector('.tr-body').scrollTop; pintaEntreno(); document.querySelector('.tr-body').scrollTop = y;
  if (!ya && hechas === x.series && modo.i < modo.s.ex.length-1) toast('Ejercicio completo. Descansa y sigue.');
}
/* ---------- Bloques cronometrados ---------- */
function pintaBloques(){
  const {bl, b, calentando, s} = modo, x = bl[b], total = bl.reduce((a, y) => a + y.seg, 0), R = 130, C = 2*Math.PI*R;
  abrir(`${cabecera(calentando ? 'Calentamiento' : s.name, calentando ? 'Prepara el cuerpo' : s.title)}
    <div class="blk" data-tipo="${x.tipo || 'suave'}"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="${R}" class="p"/><circle cx="150" cy="150" r="${R}" class="f" id="blk-r" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0" transform="rotate(-90 150 150)"/></svg>
      <div class="blk-c"><span class="eyebrow">${b+1} de ${bl.length}</span><b id="blk-t">${reloj(modo.left)}</b><span class="small muted" id="blk-tot"></span></div></div>
    <div class="blk-txt" aria-live="polite"><h2>${esc(x.t)}</h2><p>${esc(x.s || '')}</p><p class="small muted">${bl[b+1] ? `Después: ${esc(bl[b+1].t)}` : 'Último bloque'}</p></div>${b === 0 ? PARA : ''}
    <div class="cook-nav"><button data-m="blk-prev" ${b === 0 ? 'disabled' : ''}>Anterior</button><button class="primary" data-m="blk-play" id="blk-play">${modo.run ? 'Pausa' : 'Empezar'}</button><button data-m="blk-next">${bl[b+1] ? 'Saltar' : 'Terminar'}</button></div>
    ${calentando ? '' : '<button class="ghost center" data-m="acabar">Ya lo he hecho</button>'}`, calentando ? 'Calentamiento guiado' : 'Modo entreno');
  modo.total = total; pintaReloj();
}
function pintaReloj(){ const x = modo.bl[modo.b], t = $('blk-t'); if (!t) return; t.textContent = reloj(Math.max(0, Math.ceil(modo.left))); const C = 2*Math.PI*130; $('blk-r').style.strokeDashoffset = (C*(1 - Math.max(0, modo.left)/x.seg)).toFixed(1); const queda = modo.bl.slice(modo.b+1).reduce((a, y) => a + y.seg, 0) + modo.left; $('blk-tot').textContent = `Quedan ${reloj(Math.max(0, Math.ceil(queda)))}`; }
function cambiaBloque(n){ if (n >= modo.bl.length){ if (modo.calentando){ modo.fase = 'ex'; modo.calentando = false; beep(2); pintaEntreno(); } else termina(); return; } modo.b = Math.max(0, n); modo.left = modo.bl[modo.b].seg; modo.end = Date.now() + modo.left*1000; pintaBloques(); }
function tickEntreno(){
  if (modo.desc){ pintaDescanso(); if (Date.now() >= modo.desc){ modo.desc = null; beep(2); haptic([120,60,120]); pintaDescanso(); } }
  if (modo.fase === 'bloques' && modo.run){ const antes = Math.ceil(modo.left); modo.left = (modo.end - Date.now())/1000; const ahora = Math.ceil(modo.left); if (ahora !== antes && ahora > 0 && ahora <= 3) beep(1, 660);
    if (modo.left <= 0){ // si el móvil ha estado bloqueado, avanza los bloques que tocaban
      let sobra = -modo.left, n = modo.b + 1; while (n < modo.bl.length && sobra >= modo.bl[n].seg){ sobra -= modo.bl[n].seg; n++; } beep(2, 990); haptic([150,60,150]); cambiaBloque(n); if (modo && modo.fase === 'bloques'){ modo.end = Date.now() + (modo.left - sobra)*1000; modo.left -= sobra; } } else pintaReloj(); }
}
/* ---------- Final ---------- */
function termina(){ modo.fase = 'fin'; modo.desc = null; modo.run = false; const day = ensureDay(modo.d), real = Math.round((Date.now() - modo.t0)/60000); modo.min = day.training.duration || (real >= 5 && real <= 180 ? real : modo.s.duration) || null; pintaFin(); }
function pintaFin(){
  const day = ensureDay(modo.d), logs = modo.s.ex.map(x => day.training.log[x.id] || []), series = logs.flat().filter(x => x && x.reps).length, vol = logs.flat().reduce((a, x) => a + (x && x.reps && x.kg ? x.reps*x.kg : 0), 0);
  abrir(`${cabecera('Entreno', modo.s.name)}<div class="tr-body tr-fin"><div class="fin-ok">${ICON.check}</div><h2 class="tr-n">Buen trabajo</h2><p class="muted">${series ? `${series} ${series === 1 ? 'serie' : 'series'}${vol ? ` · ${fmt(vol, 0)} kg movidos` : ''}` : esc(modo.s.title)}</p>
    <label class="field"><span>Minutos</span><input inputmode="numeric" id="fin-min" value="${modo.min ?? ''}"></label>
    <div class="field"><span>¿Cómo ha ido?</span><div class="seg" id="fin-rpe">${[['facil','Fácil'],['bien','Bien'],['duro','Duro']].map(([k, l]) => `<button data-m="rpe" data-v="${k}" class="${(modo.rpe || day.training.rpe) === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <label class="field"><span>Notas</span><textarea id="fin-notas" placeholder="Sensaciones, molestias…">${esc(day.training.notes)}</textarea></label></div>
    <div class="cook-nav dos"><button data-m="volver">Volver</button><button class="primary" data-m="guardar">Guardar entreno</button></div>`, 'Fin del entreno');
}
function guardarFin(){ const day = ensureDay(modo.d), v = num($('fin-min').value); day.training.completed = true; day.training.type = modo.s.id; day.training.duration = v ? Math.max(1, Math.min(600, Math.round(v))) : null; day.training.rpe = modo.rpe || day.training.rpe || null; day.training.notes = $('fin-notas').value.trim(); save(); haptic([12,40,12]); cerrar(); confeti(); toast('Entreno guardado 💪'); }

export function initModos(){
  caja().addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b || !modo) return; const a = b.dataset.m;
    if (a === 'close'){ cerrar(); return; }
    if (modo.tipo === 'cocina'){
      if (a === 'prev') irPaso(modo.idx - 1); else if (a === 'next') irPaso(modo.idx + 1); else if (a === 'timer') tocaTimer(b);
      else if (a === 'rac'){ modo.raciones = Math.max(1, Math.min(8, modo.raciones + (+b.dataset.d))); modo.steps = modo.pasosDe(modo.raciones); Object.values(modo.timers).forEach(t => clearInterval(t.again)); modo.timers = {}; pintaCocina(); }
      else if (a === 'done'){ const k = `${modo.prefix}:${modo.idx}`; if (state.cookDone[k]) delete state.cookDone[k]; else state.cookDone[k] = true; document.querySelector(`.cook-step[data-i="${modo.idx}"]`).classList.toggle('done', !!state.cookDone[k]); haptic(12); saveSoon(); puntos(); if (state.cookDone[k]){ if (modo.idx < modo.steps.length-1) irPaso(modo.idx + 1); else if (modo.steps.every((_, i) => state.cookDone[`${modo.prefix}:${i}`])) toast('¡A comer! 👏'); } }
      return;
    }
    if (a === 'serie') marcaSerie(+b.dataset.n);
    else if (a === 'masserie'){ const x = modo.s.ex[modo.i], log = ensureDay(modo.d).training.log, l = log[x.id] || (log[x.id] = []); while (l.length < x.series) l.push({reps:null, kg:null}); if (l.length < 10) l.push({reps:null, kg:null}); saveSoon(); pintaEntreno(); }
    else if (a === 'ex-prev'){ modo.i--; modo.desc = null; pintaEntreno(); }
    else if (a === 'ex-next'){ modo.desc = null; if (modo.i >= modo.s.ex.length-1) termina(); else { modo.i++; pintaEntreno(); } }
    else if (a === 'desc-mas'){ modo.desc = (modo.desc || Date.now()) + 15000; pintaDescanso(); }
    else if (a === 'desc-fin'){ modo.desc = null; pintaDescanso(); }
    else if (a === 'acabar') termina();
    else if (a === 'calentar'){ iniciaBloques(modo.s.calentar.map(([t, seg]) => ({t, seg, tipo:'suave'})), true); modo.run = true; modo.end = Date.now() + modo.left*1000; pintaEntreno(); }
    else if (a === 'blk-play'){ modo.run = !modo.run; if (modo.run) modo.end = Date.now() + modo.left*1000; haptic(10); b.textContent = modo.run ? 'Pausa' : 'Seguir'; }
    else if (a === 'blk-next') cambiaBloque(modo.b + 1); else if (a === 'blk-prev') cambiaBloque(modo.b - 1);
    else if (a === 'rpe'){ modo.rpe = b.dataset.v; $('fin-rpe').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }
    else if (a === 'volver'){ modo.fase = modo.s.ex.length ? 'ex' : 'bloques'; if (!modo.s.ex.length && !modo.bl) iniciaBloques(modo.s.bloques, false); pintaEntreno(); }
    else if (a === 'guardar') guardarFin();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modo) cerrar(); });
}
