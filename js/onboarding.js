/* =====================================================================
   Cuestionario: crea el plan la primera vez y sirve también para editarlo.
   Cada paso: {id, t título, s ayuda, html(D), ok(D), si(D)}
   ===================================================================== */
import { APP, CLAVE_BORRADOR, LEGAL } from './config.js';
import { enlaceLegal } from './legal.js';
import { almacen } from './almacen.js';
import { $, app, toast, haptic, openModal, inFrame, esIOS, instalada } from './ui.js';
import { ICON, LOGO, TIPO, DAY_NAMES, WEEK_ORDER, esc, fmt, num, todayISO, addDays, mondayOf, parse, weekday, hm } from './util.js';
import { state, plan, crearPerfil, CATALOGO_HABITOS, habitosPorDefecto, menuDia, sesion, plannedFor, hayMenu, compra, semanaCompra, HUECOS, ORDEN, guardarAcuerdo, save, G } from './estado.js';
import { PERFIL_BASE, normalizar, opcionesMenu } from './motor/plan.js';
import { OBJETIVOS, TRABAJOS, SALUD, EDAD_MIN, EDAD_MAX } from './motor/nutricion.js';
import { MATERIALES, LESIONES, ESTILOS, CARDIOS } from './datos/ejercicios.js';
import { DIETAS, ALERGIAS, ALIMENTOS, POCO_QUERIDOS } from './datos/alimentos.js';
import { telefono } from './motor/compra.js';

let D = null, i = 0, edicion = null, instalar = null, buscar = '';
const caja = () => $('onb');
const cuida = D => D._cui === 'si' || D._cui === 'nc';

/* ---------- Piezas ---------- */
const op = (k, v, t, s = '', multi = false) => { const on = multi ? D[k].includes(v) : D[k] === v; return `<button type="button" class="op ${on ? 'on' : ''}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on}" data-o="${multi ? 'multi' : 'uno'}" data-k="${k}" data-v="${esc(JSON.stringify(v))}"><span class="grow"><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span><i class="marca">${ICON.check}</i></button>`; };
const chip = (k, v, t) => { const on = D[k].includes(v); return `<button type="button" class="chipb ${on ? 'on' : ''}" role="checkbox" aria-checked="${on}" data-o="multi" data-k="${k}" data-v="${esc(JSON.stringify(v))}">${esc(t)}</button>`; };
const segm = (k, ops) => `<div class="seg" role="radiogroup">${ops.map(([v, t]) => `<button type="button" role="radio" aria-checked="${D[k] === v}" class="${D[k] === v ? 'on' : ''}" data-o="uno" data-k="${k}" data-v="${esc(JSON.stringify(v))}">${esc(t)}</button>`).join('')}</div>`;
const grupo = (t, html, s = '') => `<fieldset class="gr"><legend>${esc(t)}</legend>${s ? `<p class="small muted">${esc(s)}</p>` : ''}${html}</fieldset>`;
const numero = (k, t, u, min, max, paso, def) => `<div class="nume"><label for="n-${k}">${esc(t)}</label><div class="nume-f"><button type="button" data-o="mas" data-k="${k}" data-d="${-paso}" aria-label="${esc(t)}: menos">−</button><span><input id="n-${k}" data-n="${k}" inputmode="decimal" value="${D[k] == null ? '' : String(D[k]).replace('.', ',')}" placeholder="${def}" data-min="${min}" data-max="${max}" data-def="${def}"><small>${u}</small></span><button type="button" data-o="mas" data-k="${k}" data-d="${paso}" aria-label="${esc(t)}: más">+</button></div><input type="range" tabindex="-1" aria-hidden="true" data-r="${k}" min="${min}" max="${max}" step="${paso}" value="${D[k] ?? def}"></div>`;
const casilla = (k, html) => `<label class="acuerdo ${D[k] ? 'on' : ''}"><input type="checkbox" data-c="${k}" ${D[k] ? 'checked' : ''}><span>${html}</span></label>`;
const aviso = (t, c = 'info') => `<div class="banner ${c}">${esc(t)}</div>`;
const entre = (v, a, b) => v != null && v >= a && v <= b;

/* Lo primero de todo: qué es la app, las condiciones y el permiso para los datos de salud, cada cosa con su casilla y sin marcar. */
const acuerdoHTML = () => `<ul class="hola-l"><li style="--c:var(--teal)"><span class="cat">${ICON.shield}</span><span><b>Tus datos se quedan en tu móvil</b><small>Sin cuentas y sin servidor. Nosotros no los vemos.</small></span></li><li style="--c:var(--amber)"><span class="cat">${ICON.info}</span><span><b>Es una guía general</b><small>La calcula una fórmula. No la revisa un médico, un dietista ni un entrenador, y no los sustituye.</small></span></li><li style="--c:var(--coral)"><span class="cat">${ICON.stop}</span><span><b>Si te encuentras mal, para</b><small>Dolor en el pecho, mareo o falta de aire: deja el ejercicio. Si no se pasa enseguida, llama al 112.</small></span></li></ul>
      ${casilla('_mayor', `Tengo 18 años o más y acepto las ${enlaceLegal('condiciones', 'condiciones de uso')}.`)}
      ${casilla('_salud', 'Doy mi permiso para que la app use mis datos de salud (peso, alergias, molestias, sueño) y monte con ellos mi plan, en este móvil. Puedo retirarlo cuando quiera en Ajustes.')}
      <p class="small muted">Qué se guarda y para qué: ${enlaceLegal('privacidad', 'política de privacidad')}. Quién está detrás: ${enlaceLegal('aviso', 'aviso legal')}.</p>`;

const PASOS = [
  {id:'acuerdo', alta:true, t:'Antes de empezar', s:'Tres cosas claras y dos permisos.', ok:D => D._mayor && D._salud, html:acuerdoHTML},
  {id:'tu', t:'¿Cómo te llamas?', s:'Con esto te saludamos y calculamos lo que necesitas.', ok:D => D.nombre.trim() && D.sexo && entre(D.edad, EDAD_MIN, EDAD_MAX),
    html:() => `<label class="field"><span>Tu nombre</span><input data-t="nombre" value="${esc(D.nombre)}" maxlength="30" autocomplete="given-name" placeholder="Nombre"></label>
      ${grupo('Sexo', `<div class="ops tres">${op('sexo', 'm', 'Mujer')}${op('sexo', 'h', 'Hombre')}${op('sexo', 'x', 'Prefiero no decirlo')}</div>`, 'Solo se usa en la fórmula de la energía.')}
      ${numero('edad', 'Edad', 'años', EDAD_MIN, EDAD_MAX, 1, 30)}<div id="edad-av">${D.edad != null && D.edad < EDAD_MIN ? aviso(`Esta app es para personas de ${EDAD_MIN} años o más.`, 'bad') : ''}</div>`},
  {id:'salud', t:'Tu salud, primero', s:'Así el plan no te propone nada que no te convenga.', ok:D => !!D._cui,
    html:() => `<div class="card lista-s"><h2>¿Te pasa algo de esto?</h2><ul class="puntos" style="--c:var(--coral)">${SALUD.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <div class="ops" role="radiogroup" aria-label="¿Te pasa algo de la lista?">${op('_cui', 'no', 'No, nada de la lista')}${op('_cui', 'si', 'Sí, algo de la lista', 'No hace falta decir qué. Tampoco lo guardamos.')}${op('_cui', 'nc', 'Prefiero no decirlo', 'Te haremos un plan suave')}</div>
      ${cuida(D) ? aviso('Tu plan irá sin calorías, sin menú y sin peso: hábitos, sueño, agua y movimiento suave. Antes de moverte más o de cambiar tu comida, háblalo con tu médico.') : ''}
      ${grupo('¿Te molesta algo al moverte?', `<div class="chipset">${Object.entries(LESIONES).map(([k, t]) => chip('lesiones', k, t)).join('')}</div>`, 'Quitamos los ejercicios que cargan esa zona.')}`},
  {id:'cuerpo', t:'Tu cuerpo hoy', s:'Es solo el punto de partida. Se queda en tu móvil.', si:D => !cuida(D), ok:D => entre(D.altura, 130, 220) && entre(D.peso, 35, 250), html:() => numero('altura', 'Altura', 'cm', 130, 220, 1, 170) + numero('peso', 'Peso', 'kg', 35, 200, .5, 70)},
  {id:'objetivo', t:'¿Qué quieres conseguir?', s:'Elige lo principal. Podrás cambiarlo cuando quieras.', si:D => !cuida(D), ok:D => !!D.objetivo, html:() => `<div class="ops" role="radiogroup">${Object.entries(OBJETIVOS).map(([k, o]) => op('objetivo', k, o.t, o.s)).join('')}</div>`},
  {id:'dia', t:'¿Cómo es tu día?', s:'Sirve para calcular cuánta energía gastas y colocar tus horas.', ok:D => !!D.trabajo, html:() => `<div class="ops" role="radiogroup">${Object.entries(TRABAJOS).map(([k, o]) => op('trabajo', k, o.t, o.s)).join('')}</div>
      <div class="grid2"><label class="field"><span>Me levanto a las</span><input type="time" data-t="despertar" value="${D.despertar}"></label><label class="field"><span>Me acuesto a las</span><input type="time" data-t="dormir" value="${D.dormir}"></label></div>`},
  {id:'entreno', t:'¿Cuándo puedes entrenar?', s:'Mejor pocos días que cumplas que muchos que no.', ok:D => D.dias.length > 0 && (cuida(D) || !!D.estilo),
    html:() => `${cuida(D) ? '' : `<div class="ops" role="radiogroup">${Object.entries(ESTILOS).map(([k, o]) => op('estilo', k, o.t, o.s)).join('')}</div>`}
      ${grupo('Días', `<div class="dias">${WEEK_ORDER.map(d => { const on = D.dias.includes(d); return `<button type="button" role="checkbox" aria-checked="${on}" aria-label="${DAY_NAMES[d]}" class="${on ? 'on' : ''}" data-o="multi" data-k="dias" data-v="${d}">${'DLMXJVS'[d]}</button>`; }).join('')}</div>`)}
      ${grupo('Tiempo por sesión', segm('minutos', [[20,'20 min'],[30,'30'],[45,'45'],[60,'60']]))}${grupo('Momento del día', segm('horaEntreno', [['manana','Mañana'],['mediodia','Mediodía'],['tarde','Tarde']]))}`},
  {id:'material', t:'¿Con qué cuentas?', s:'Si no tienes nada, no pasa nada: usamos tu peso.', si:D => !cuida(D), ok:D => !!D.nivel,
    html:() => `<div class="ops">${Object.entries(MATERIALES).map(([k, t]) => op('material', k, t, '', true)).join('')}</div>
      ${grupo('Tu nivel', `<div class="ops" role="radiogroup">${op('nivel', 1, 'Empiezo ahora', 'O llevo mucho tiempo parado')}${op('nivel', 2, 'Ya entreno', 'Conozco los ejercicios básicos')}${op('nivel', 3, 'Tengo experiencia', 'Más de dos años con constancia')}</div>`)}
      ${D.estilo !== 'fuerza' ? grupo('¿Qué cardio prefieres?', `<div class="chipset">${Object.entries(CARDIOS).map(([k, t]) => `<button type="button" role="radio" aria-checked="${D.cardio === k}" class="chipb ${D.cardio === k ? 'on' : ''}" data-o="uno" data-k="cardio" data-v="${esc(JSON.stringify(k))}">${t}</button>`).join('')}</div>`) + (D.cardio === 'correr' && D.lesiones.includes('rodilla') ? aviso('Con molestias de rodilla usaremos caminar en lugar de correr.') : '') : ''}`},
  {id:'dieta', t:'¿Cómo comes?', s:'Quitamos de tu menú lo que marques aquí.', si:D => !cuida(D), ok:() => true,
    html:() => `<div class="ops" role="radiogroup">${Object.entries(DIETAS).map(([k, o]) => op('dieta', k, o.t, o.s)).join('')}</div>${grupo('Alergias e intolerancias', `<div class="chipset">${Object.entries(ALERGIAS).map(([k, t]) => chip('alergias', k, t)).join('')}</div>`)}
      ${D.alergias.length ? aviso('La app quita esos alimentos, pero no puede ver trazas ni lo que añade cada marca. Lee siempre la etiqueta. Si tu alergia es grave, enséñale el menú a tu médico antes de seguirlo.') : ''}${D.dieta === 'vegana' ? aviso('Con una dieta vegana hace falta un suplemento de vitamina B12. Pregunta en tu centro de salud o a un dietista cuál y cuánto.') : ''}${pocas()}`},
  {id:'gustos', t:'¿Algo que no te guste?', s:'Lo cambiamos por otra cosa. Puedes no marcar nada.', si:D => !cuida(D), ok:() => true,
    html:() => { const q = buscar.trim().toLowerCase(), base = [...new Set([...POCO_QUERIDOS, ...D.noGusta])], ids = q ? Object.keys(ALIMENTOS).filter(id => id !== 'aceite' && ALIMENTOS[id].es.toLowerCase().includes(q)) : base; return `<label class="field"><span>Buscar otro alimento</span><input type="search" data-b value="${esc(buscar)}" placeholder="Por ejemplo, coco"></label><div class="chipset" id="gustos">${ids.map(id => chip('noGusta', id, ALIMENTOS[id].es)).join('') || '<p class="muted small">No lo encuentro: puede que no lo usemos.</p>'}</div>${pocas()}`; }},
  {id:'comidas', t:'¿Cómo te organizas?', s:'Para que el menú encaje con tu vida.', si:D => !cuida(D), ok:() => true,
    html:() => `${grupo('Comidas al día', segm('nComidas', [[3,'3'],[4,'4'],[5,'5']]))}${grupo('Entre semana, ¿comes de táper?', segm('taper', [[false,'No'],[true,'Sí']]))}${D.taper ? grupo('¿Cuándo cocinas los tápers?', segm('prepDia', [[6,'Sábado'],[0,'Domingo'],[null,'La noche antes']])) : ''}
      ${grupo('Tiempo máximo para cocinar', segm('maxMin', [[20,'20 min'],[30,'30 min'],[45,'45 min']]), 'De lunes a viernes.')}${grupo('Presupuesto', segm('presupuesto', [['ajustado','Ajustado'],['normal','Normal']]))}${grupo('¿Usas proteína en polvo?', segm('polvo', [[false,'No'],[true,'Sí']]))}`},
  {id:'habitos', t:'Tus hábitos', s:'Mejor pocos y todos los días que muchos a medias.', ok:D => D.habitos.length > 0 && D.habitos.length <= 8,
    html:() => { const mios = D.habitos.filter(h => !CATALOGO_HABITOS.some(c => c.id === h.id)); return `<div class="ops">${[...CATALOGO_HABITOS, ...mios].map(h => { const on = D.habitos.some(x => x.id === h.id); return `<button type="button" class="op ${on ? 'on' : ''}" role="checkbox" aria-checked="${on}" data-o="habito" data-v="${esc(h.id)}"><span class="grow"><b>${esc(h.t)}</b>${h.s ? `<small>${esc(h.s)}</small>` : ''}</span><i class="marca">${ICON.check}</i></button>`; }).join('')}</div><div class="row propio"><input id="hab-t" class="grow" maxlength="60" placeholder="Añade uno tuyo" aria-label="Hábito propio"><button type="button" data-o="hab-mas">Añadir</button></div>`; }},
  {id:'compra', t:'La compra', s:'Cada semana tendrás la lista hecha, para enviarla por WhatsApp.', si:D => !cuida(D), ok:D => edicion || D._quien === 'yo' || (D._quien === 'otra' && D._cn.trim() && (!D._ct.trim() || telefono(D._ct))),
    html:() => `${edicion ? '' : grupo('¿Quién hace la compra?', `<div class="ops" role="radiogroup">${op('_quien', 'yo', 'Yo')}${op('_quien', 'otra', 'Otra persona', 'Le enviarás la lista por WhatsApp')}</div>`) + (D._quien === 'otra' ? `<div class="grid2"><label class="field"><span>Su nombre</span><input data-t="_cn" value="${esc(D._cn)}" maxlength="40" autocomplete="off" placeholder="Nombre"></label><label class="field"><span>Teléfono (opcional)</span><input type="tel" inputmode="tel" data-t="_ct" value="${esc(D._ct)}" maxlength="24" autocomplete="off" placeholder="600 000 000"></label></div><p class="small muted">Sin teléfono también funciona: eliges el chat al enviar.</p>` : '')}
      ${grupo('Día de compra', `<div class="dias">${WEEK_ORDER.map(d => `<button type="button" role="radio" aria-checked="${D.diaCompra === d}" aria-label="${DAY_NAMES[d]}" class="${D.diaCompra === d ? 'on' : ''}" data-o="uno" data-k="diaCompra" data-v="${d}">${'DLMXJVS'[d]}</button>`).join('')}</div>`)}${grupo('Idioma de la lista', segm('idiomaLista', [['es','Castellano'],['ca','Català']]))}`}
];
/* Aviso cuando los filtros dejan muy poca variedad */
function pocas(){ const n = opcionesMenu(normalizar(D)), m = Math.min(...Object.values(n)), sin = Object.entries(n).find(([, v]) => v === 0);
  if (sin) return aviso(`Con todos estos filtros no nos queda nada para ${HUECOS[sin[0]].toLowerCase()}. Quita alguno de «No me gusta» o cambia el tipo de dieta.`, 'bad'); return m < 5 ? aviso('Con estos filtros habrá poca variedad: algunos platos se repetirán.', '') : ''; }
const hayPlatos = () => cuida(D) || Object.values(opcionesMenu(normalizar(D))).every(v => v > 0);
const visibles = () => PASOS.filter(p => !p.si || p.si(D));

/* ---------- Borrador ---------- */
const nuevo = () => ({...PERFIL_BASE, lesiones:[], dias:[], material:[], alergias:[], noGusta:[], habitos:[], horas:{}, _mayor:false, _salud:false, _cui:'', _quien:'', _cn:'', _ct:'', _hab:false});
const guarda = () => { if (!edicion) try{ almacen.setItem(CLAVE_BORRADOR, JSON.stringify({D, i, legal:LEGAL.version, t:Date.now()})); }catch(e){} };
const DIAS_BORRADOR = 7; // unas respuestas a medias no se quedan para siempre
const limpia = () => { try{ almacen.removeItem(CLAVE_BORRADOR); }catch(e){} };
const lee = () => { try{ const x = JSON.parse(almacen.getItem(CLAVE_BORRADOR) || 'null'); if (!x || !x.D) return null; if (x.legal !== LEGAL.version || !(Date.now() - x.t < DIAS_BORRADOR*864e5)){ limpia(); return null; } return x; }catch(e){ return null; } };

/* ---------- Pantallas ---------- */
function mostrar(html){ const el = caja(); el.innerHTML = html; el.classList.remove('hidden'); $('app').classList.add('hidden'); document.body.classList.add('con-onb'); const c = el.querySelector('.onb-b'); if (c) c.scrollTop = 0; const h = el.querySelector('h1'); if (h){ h.tabIndex = -1; h.focus({preventScroll:true}); } }
export function cerrarOnb(){ caja().classList.add('hidden'); caja().innerHTML = ''; $('app').classList.remove('hidden'); document.body.classList.remove('con-onb'); }
export const onbAbierto = () => !caja().classList.contains('hidden');

export function bienvenida(){
  edicion = null; const b = lee(), ios = esIOS && !instalada() && !inFrame;
  mostrar(`<div class="onb-b hola"><div class="hola-m">${LOGO}</div><h1>${APP.nombre}</h1><p class="lema">Tu dieta, tu entreno y tus hábitos. A tu medida, en 3 minutos.</p>
    <ul class="hola-l"><li style="--c:var(--amber)"><span class="cat">${ICON.pot}</span><span><b>Menú con cantidades</b><small>Según tu objetivo, tus gustos y tus alergias</small></span></li><li style="--c:var(--blue)"><span class="cat">${TIPO.fuerza[1]}</span><span><b>Entreno guiado</b><small>Con los días y el material que tengas</small></span></li><li style="--c:var(--teal)"><span class="cat">${ICON.wa}</span><span><b>Compra hecha</b><small>Y enviada por WhatsApp a quien tú digas</small></span></li></ul>
    ${ios ? `<div class="card inst"><h2>Primero, ponla en tu pantalla de inicio</h2><ol class="pasos"><li>Toca <b>Compartir</b> ${ICON.share} en Safari.</li><li>Elige <b>Añadir a pantalla de inicio</b>.</li><li>Ábrela desde el icono y crea tu plan.</li></ol><p class="small muted">Así tus datos se guardan en la app y no se pierden.</p></div>` : ''}
    ${G.soloMemoria && !inFrame ? '<div class="banner">Este navegador no deja guardar (quizá estás en modo privado). Puedes probar la app, pero al cerrar se perderá todo.</div>' : ''}
    ${instalar ? `<button class="list-btn center" data-o="instalar">Instalar la app en este móvil</button>` : ''}</div>
    <div class="onb-f col"><button class="${ios ? '' : 'primary'}" data-o="empezar">${b ? 'Seguir donde lo dejé' : ios ? 'Seguir en el navegador' : 'Crear mi plan'}</button>${b ? '<button data-o="de-cero">Empezar de cero</button>' : ''}<button class="${ios ? '' : 'ghost'}" data-o="demo">Ver un ejemplo</button><button class="ghost small" data-o="importar">Tengo una copia de mis datos</button><p class="small muted center pie-legal">${enlaceLegal('condiciones', 'Condiciones')} · ${enlaceLegal('privacidad', 'Privacidad')} · ${enlaceLegal('aviso', 'Aviso legal')}</p></div>`);
}
function pinta(mantener = false){
  const v = visibles(); i = Math.max(0, Math.min(v.length - 1, i)); const p = edicion ? PASOS.find(x => x.id === edicion.id) : v[i], y = mantener && caja().querySelector('.onb-b') ? caja().querySelector('.onb-b').scrollTop : 0, foco = mantener && document.activeElement && document.activeElement.dataset ? {...document.activeElement.dataset} : null;
  if (p.id === 'habitos' && !D._hab && !D.habitos.length){ D.habitos = habitosPorDefecto(D).map(h => ({...h})); D._hab = true; }
  if (cuida(D)){ D.estilo = D.estilo || 'salud'; D.nivel = D.nivel || 1; }
  const cuerpo = `<div class="onb-b"><h1>${esc(p.t)}</h1><p class="onb-s">${esc(p.s)}</p>${p.html()}</div>`;
  const html = `<div class="onb-t"><button class="icon ghost" data-o="${edicion ? 'cancelar' : 'atras'}" aria-label="${edicion ? 'Cancelar' : 'Atrás'}">${edicion ? ICON.x : ICON.l}</button>${edicion ? '<span class="grow center eyebrow">Tu perfil</span><span style="width:46px"></span>' : `<div class="onb-p" role="progressbar" aria-valuemin="1" aria-valuemax="${v.length}" aria-valuenow="${i+1}" aria-label="Paso ${i+1} de ${v.length}"><i style="width:${((i+1)/v.length*100).toFixed(1)}%"></i></div><span class="onb-n">${i+1}/${v.length}</span>`}</div>${cuerpo}<div class="onb-f"><button class="primary" data-o="sigue">${edicion ? 'Guardar cambios' : i === v.length - 1 ? 'Crear mi plan' : 'Continuar'}</button></div>`;
  if (mantener){ caja().innerHTML = html; caja().querySelector('.onb-b').scrollTop = y; if (foco){ const sel = Object.entries(foco).filter(([k]) => ['o','k','v','d','t','n'].includes(k)).map(([k, x]) => `[data-${k}="${CSS.escape(x)}"]`).join(''); const f = sel && caja().querySelector(sel); if (f) f.focus({preventScroll:true}); } } else mostrar(html);
  boton();
}
const pasoActual = () => edicion ? PASOS.find(x => x.id === edicion.id) : visibles()[i];
const valido = () => { const p = pasoActual(); return !!p.ok(D) && (!['dieta','gustos'].includes(p.id) || hayPlatos()); };
function boton(){ const b = caja().querySelector('[data-o="sigue"]'); if (b) b.classList.toggle('apagado', !valido()); }
const FALTA = {acuerdo:'Marca las dos casillas para seguir', tu:'Dinos tu nombre, sexo y edad', cuerpo:'Indica tu altura y tu peso', objetivo:'Elige un objetivo', salud:'Elige una de las tres respuestas', dia:'Elige cómo es tu día', entreno:'Elige qué quieres entrenar y al menos un día', material:'Elige tu nivel', habitos:'Elige entre 1 y 8 hábitos', compra:'Dinos quién compra (revisa el nombre y el teléfono)', dieta:'Con esos filtros no hay platos suficientes', gustos:'Con esos filtros no hay platos suficientes'};

async function crear(){
  const nombre = D.nombre.trim();
  mostrar(`<div class="onb-b creando" aria-live="polite"><div class="sp-mark">${LOGO}</div><h1>Montando tu plan</h1><ul>${['Calculando tu energía', cuida(D) ? 'Eligiendo hábitos' : 'Eligiendo platos que te gusten', 'Repartiendo tus entrenos', cuida(D) ? 'Preparando tu día' : 'Escribiendo la compra'].map((t, k) => `<li style="animation-delay:${k*.35}s">${ICON.check}${t}</li>`).join('')}</ul></div>`);
  await new Promise(r => setTimeout(r, 120)); const t0 = performance.now();
  crearPerfil(D, {contacto:D._quien === 'otra' && !cuida(D) ? {name:D._cn.trim(), tel:D._ct.trim()} : null, acuerdo:D._mayor && D._salud}); limpia();
  await new Promise(r => setTimeout(r, Math.max(0, (matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1700) - (performance.now() - t0)))); resultado(nombre);
}
function resultado(nombre){
  const o = plan.obj, hoy = todayISO(), dias = Array.from({length:7}, (_, k) => addDays(hoy, k)), H = {perder:'Déficit suave', ganar:'Un poco más de energía', mantener:'Mantener', habitos:'Mantener'}, m = menuDia(hoy).platos, m2 = menuDia(addDays(hoy, 1)).platos, muestra = [m2, m].find(x => Object.keys(x).length) || {}, esManana = muestra === m2;
  const c = hayMenu() ? compra(semanaCompra()) : null;
  mostrar(`<div class="onb-b res"><div class="eyebrow">Tu plan</div><h1>Listo, ${esc(nombre)}</h1>${o.aviso && hayMenu() ? aviso(o.aviso) : ''}
    ${hayMenu() ? `<section class="card res-k"><div class="kcal">${fmt(o.centro.kcal, 0)}<span>kcal al día</span></div><div class="legend3"><div class="lg" style="--c:var(--blue)"><span class="lbl"><span class="tag"></span>Proteína</span><b>${o.centro.p} g</b></div><div class="lg" style="--c:var(--amber)"><span class="lbl"><span class="tag"></span>Hidratos</span><b>${o.centro.hc} g</b></div><div class="lg" style="--c:var(--violet)"><span class="lbl"><span class="tag"></span>Grasa</span><b>${o.centro.g} g</b></div></div>
      <details><summary>Cómo lo hemos calculado</summary>${[['Tu cuerpo en reposo', o.bmr], ['Tu día a día', o.diario - o.bmr], ['Tus entrenos', o.entreno], [H[o.objetivo], o.delta]].map(([t, v], k) => `<div class="stat"><span>${t}</span><b>${k ? (v >= 0 ? '+' : '−') : ''}${fmt(Math.abs(v), 0)}</b></div>`).join('')}<p class="small muted">Es una estimación general (fórmula de Mifflin-St Jeor) y no la ha revisado un profesional sanitario. Con tu peso de 3 semanas, la app te dirá si hay que ajustarla.</p></details></section>` : aviso('Tu plan va sin calorías ni menú. Hábitos, descanso, agua y movimiento suave.')}
    <section class="card"><h2><span class="tag" style="--c:var(--blue)"></span>Tus próximos 7 días</h2><div class="res-s">${dias.map(d => { const s = sesion(plannedFor(d), d), [col, ico] = TIPO[s.kind]; return `<div style="--c:var(${col})"><span>${DAY_NAMES[weekday(d)].slice(0, 3)}</span><i class="cat">${ico}</i><small>${esc(s.name)}</small></div>`; }).join('')}</div></section>
    ${Object.keys(muestra).length ? `<section class="card"><h2><span class="tag" style="--c:var(--amber)"></span>${esManana ? 'Mañana comes' : 'Hoy comes'}</h2>${ORDEN.filter(h => muestra[h]).map(h => `<div class="res-m"><span class="eyebrow">${HUECOS[h]}</span><b>${esc(muestra[h].name)}</b></div>`).join('')}<p class="small muted">Si algo no te apetece, lo cambias con un toque.</p></section>` : ''}
    <section class="card"><div class="stat"><span>Agua</span><b>${fmt(o.agua, 2)} litros al día</b></div><div class="stat"><span>Sueño</span><b>${plan.sueno} horas o más</b></div>${c && c.eur ? `<div class="stat"><span>Primera compra</span><b>≈ ${c.eur} €</b></div>` : ''}</section></div>
    <div class="onb-f"><button class="primary" data-o="fin">Empezar</button></div>`);
}
/* Menores de 18: no se crea el plan y no queda nada guardado. */
function menor(){ limpia(); D = null; i = 0; mostrar(`<div class="onb-b hola"><div class="hola-m">${LOGO}</div><h1>Vektra es para mayores de 18 años</h1><p>Tu cuerpo aún está creciendo y necesita otras cuentas. Si quieres comer mejor o entrenar, habla con tu familia y con tu pediatra o médico.</p><p class="muted">No hemos guardado nada de lo que has escrito.</p></div><div class="onb-f col"><button data-o="volver">Volver al inicio</button></div>`); }
/* Quien ya tenía un plan y aún no ha aceptado las condiciones de ahora (o recupera una copia antigua). */
let gate = null;
export function instalarApp(){ if (!instalar) return; const e = instalar; e.prompt(); e.userChoice.finally(() => { instalar = null; G.instalar = false; app.renderKeepScroll(); }); }
export function pedirAcuerdo(seguir){ gate = seguir; edicion = null; D = nuevo(); pintaGate(); }
function pintaGate(){ const antes = state.legal, y = caja().querySelector('.onb-b') ? caja().querySelector('.onb-b').scrollTop : 0; mostrar(`<div class="onb-b"><h1>${antes ? 'Han cambiado las condiciones' : 'Antes de seguir'}</h1><p class="onb-s">${antes ? 'Léelas con calma. Tu plan y tus datos siguen como estaban.' : 'Necesitamos tu permiso para seguir usando tu plan.'}</p>${acuerdoHTML()}</div><div class="onb-f col"><button class="primary" data-o="gate-si">Aceptar y seguir</button><button class="ghost" data-o="gate-no">No acepto</button></div>`); caja().querySelector('.onb-b').scrollTop = y; caja().querySelector('[data-o="gate-si"]').classList.toggle('apagado', !(D._mayor && D._salud)); }

/* ---------- Edición desde Ajustes ---------- */
export function editarPaso(id, alCerrar = () => {}){ edicion = {id, alCerrar}; buscar = ''; D = {...nuevo(), ...JSON.parse(JSON.stringify(state.perfil)), _hab:true, _mayor:true, _salud:true, _cui:state.perfil.cuidado ? 'si' : 'no', _quien:'yo'}; pinta(); }
export const PERFIL_PASOS = () => PASOS.filter(p => !p.alta && (!p.si || p.si({...state.perfil, _cui:state.perfil.cuidado ? 'si' : 'no'}))).map(p => p.id);

let alDemo = () => {}, alFin = () => {};
export function initOnb({demo, fin}){
  alDemo = demo; alFin = fin; const el = caja();
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; G.instalar = true; if (onbAbierto() && el.querySelector('.hola')) bienvenida(); });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-o]'); if (!b) return; const o = b.dataset.o, k = b.dataset.k, v = b.dataset.v !== undefined && o !== 'habito' ? JSON.parse(b.dataset.v) : b.dataset.v;
    if (o === 'uno'){ D[k] = v; if (k === '_cui') D.cuidado = v !== 'no'; haptic(6); guarda(); pinta(true); }
    else if (o === 'multi'){ D[k] = D[k].includes(v) ? D[k].filter(x => x !== v) : [...D[k], v]; haptic(6); guarda(); pinta(true); }
    else if (o === 'mas'){ const n = el.querySelector(`[data-n="${k}"]`), act = D[k] ?? +n.dataset.def - (+b.dataset.d); D[k] = Math.max(+n.dataset.min, Math.min(+n.dataset.max, Math.round((act + (+b.dataset.d))*10)/10)); n.value = String(D[k]).replace('.', ','); el.querySelector(`[data-r="${k}"]`).value = D[k]; haptic(4); guarda(); boton(); if (k === 'edad') $('edad-av').innerHTML = ''; }
    else if (o === 'habito'){ const c = CATALOGO_HABITOS.find(h => h.id === v); D.habitos = D.habitos.some(h => h.id === v) ? D.habitos.filter(h => h.id !== v) : c ? [...D.habitos, {...c}] : D.habitos; guarda(); pinta(true); }
    else if (o === 'hab-mas'){ const t = $('hab-t').value.trim(); if (!t) return; if (D.habitos.length >= 8){ toast('Mejor no más de 8'); return; } D.habitos.push({id:'h' + Date.now(), t:t.slice(0, 60), s:''}); guarda(); pinta(true); }
    else if (o === 'atras'){ if (i === 0){ if (state.perfil){ cerrarOnb(); alFin(); } else bienvenida(); } else { i--; guarda(); buscar = ''; pinta(); } }
    else if (o === 'sigue'){ if (pasoActual().id === 'tu' && !edicion && D.edad != null && D.edad < EDAD_MIN){ menor(); return; } if (!valido()){ toast(FALTA[pasoActual().id] || 'Falta algo por elegir'); return; } haptic(10); buscar = '';
      if (edicion && edicion.id === 'salud' && state.perfil.cuidado && !cuida(D)){ edicion = null; D.objetivo = ''; D._quien = 'yo'; i = visibles().findIndex(p => p.id === 'cuerpo'); pinta(); toast('Completamos lo que falta de tu plan'); return; }
      if (edicion){ const f = edicion.alCerrar, h = JSON.stringify(state.perfil); D.horas = edicion.id === 'dia' ? {} : D.horas; crearPerfil(D); edicion = null; cerrarOnb(); f(); toast(h === JSON.stringify(state.perfil) ? 'Sin cambios' : 'Plan actualizado'); }
      else if (i === visibles().length - 1) crear(); else { i++; guarda(); pinta(); } }
    else if (o === 'cancelar'){ const f = edicion.alCerrar; edicion = null; cerrarOnb(); f(); }
    else if (o === 'volver') bienvenida();
    else if (o === 'gate-si'){ if (!(D._mayor && D._salud)){ toast(FALTA.acuerdo); return; } guardarAcuerdo(); save(); const f = gate; gate = null; cerrarOnb(); f(); }
    else if (o === 'gate-no') openModal(`<h2>Sin tu permiso la app no puede seguir</h2><p>Tu plan se hace con datos de salud. Puedes llevarte una copia y borrar lo que hay en este móvil, o volver y leerlo con calma.</p><button class="list-btn center" data-action="export-json">Hacer una copia</button><button class="danger list-btn center" data-action="retirar-si">Borrar mis datos</button><button class="ghost list-btn center" data-action="close">Volver</button>`);
    else if (o === 'empezar'){ const x = lee(); D = x ? {...nuevo(), ...x.D} : nuevo(); i = x ? x.i : 0; pinta(); }
    else if (o === 'de-cero'){ limpia(); D = nuevo(); i = 0; pinta(); }
    else if (o === 'demo') alDemo(); else if (o === 'importar') $('import-file').click(); else if (o === 'fin'){ cerrarOnb(); alFin(); }
    else if (o === 'instalar' && instalar){ instalar.prompt(); instalar.userChoice.finally(() => { instalar = null; G.instalar = false; if (el.querySelector('.hola')) bienvenida(); }); }
  });
  el.addEventListener('change', e => { const k = e.target.dataset.c; if (!k) return; D[k] = e.target.checked; e.target.closest('label').classList.toggle('on', D[k]); haptic(8); if (gate) caja().querySelector('[data-o="gate-si"]').classList.toggle('apagado', !(D._mayor && D._salud)); else { guarda(); boton(); } });
  el.addEventListener('input', e => { const x = e.target.dataset;
    if (x.t){ D[x.t] = e.target.value; guarda(); boton(); }
    else if (x.n){ const v = num(e.target.value); D[x.n] = v; const r = el.querySelector(`[data-r="${x.n}"]`); if (v != null) r.value = v; guarda(); boton(); if (x.n === 'edad') $('edad-av').innerHTML = v != null && v < EDAD_MIN && String(Math.trunc(v)).length >= 2 ? aviso(`Esta app es para personas de ${EDAD_MIN} años o más.`, 'bad') : ''; }
    else if (x.r){ D[x.r] = +e.target.value; el.querySelector(`[data-n="${x.r}"]`).value = String(D[x.r]).replace('.', ','); guarda(); boton(); if (x.r === 'edad') $('edad-av').innerHTML = ''; }
    else if (x.b !== undefined){ buscar = e.target.value; const t = document.createElement('div'); t.innerHTML = PASOS.find(p => p.id === 'gustos').html(); $('gustos').innerHTML = t.querySelector('#gustos').innerHTML; } });
  el.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); if (e.target.id === 'hab-t') el.querySelector('[data-o="hab-mas"]').click(); else e.target.blur(); });
}
export { mondayOf, parse, hm };
