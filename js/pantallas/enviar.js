/* «Enviar a…»: a quién se manda la lista de la compra, con qué saludo y por dónde. */
import { $, app, toast, openModal, closeModal, copyText, compartir, inFrame } from '../ui.js';
import { ICON, esc } from '../util.js';
import { state, save, favorito, mensaje, saludoPara, idioma, textoAlergias } from '../estado.js';
import { enlaceWhatsApp, telefono, saludoBase } from '../motor/compra.js';

/* Botón principal: abre WhatsApp directamente si ya hay una persona elegida; si no, pregunta a quién. */
export function botonEnviar(mon){
  const f = favorito();
  return f ? `<div class="row enviar"><a class="btn wa grow" data-wa href="${esc(enlaceWhatsApp(mensaje(mon), f.tel))}" target="_blank" rel="noopener noreferrer">${ICON.wa}<span>Enviar a ${esc(f.name)}</span></a><button class="icon" data-action="enviar" data-mon="${mon}" aria-label="Cambiar a quién se envía">${ICON.down}</button></div>`
    : `<button class="wa list-btn center enviar" data-action="enviar" data-mon="${mon}">${ICON.wa} Enviar a…</button>`;
}
let H = null; // hoja abierta: {mon, quien, saludo, nuevo}
export function abrirEnviar(mon){ const f = favorito(); H = {mon, quien:f ? f.id : '', saludo:saludoPara(f), nuevo:!state.contacts.length}; pinta(); }
const quien = () => state.contacts.find(c => c.id === H.quien) || null;
/* Persona escrita en el formulario y aún sin guardar: el botón ya apunta a ella y se guarda al enviar. */
const escrita = () => { const n = $('env-nombre'), t = $('env-tel'); return H.nuevo && n && n.value.trim() ? {name:n.value.trim().slice(0, 40), tel:t.value.trim()} : null; };
export function escribirPersona(){ if (!H) return; const c = escrita() || quien(); if (!H.tocado){ H.saludo = saludoPara(c); $('env-saludo').value = H.saludo; } const b = $('env-wa'); if (b) b.querySelector('span').textContent = c ? `Enviar a ${c.name}` : 'Abrir WhatsApp'; enlaza(c); }
function enlaza(c){ const m = mensaje(H.mon, c, H.saludo), a = $('env-wa'), p = $('env-msg'); if (a) a.href = enlaceWhatsApp(m, c ? c.tel : ''); if (p) p.textContent = m; }
function pinta(){
  const c = quien(), msg = mensaje(H.mon, c, H.saludo), vacio = !msg;
  openModal(`<h2>Enviar a…</h2>
    <div class="contactos" role="radiogroup" aria-label="A quién se envía">
      ${state.contacts.map(x => `<div class="ct ${x.id === H.quien ? 'on' : ''}"><button role="radio" aria-checked="${x.id === H.quien}" data-action="env-quien" data-id="${esc(x.id)}"><span class="ava">${esc(x.name[0].toUpperCase())}</span><span class="grow"><b>${esc(x.name)}</b><small>${x.tel ? esc(x.tel) : 'Eliges el chat en WhatsApp'}</small></span></button><button class="icon ghost" data-action="env-quitar" data-id="${esc(x.id)}" aria-label="Quitar a ${esc(x.name)}">${ICON.x}</button></div>`).join('')}
      <div class="ct ${H.quien === '' ? 'on' : ''}"><button role="radio" aria-checked="${H.quien === ''}" data-action="env-quien" data-id=""><span class="ava">${ICON.wa}</span><span class="grow"><b>Elegir en WhatsApp</b><small>Se abre con la lista escrita y eliges el chat</small></span></button></div>
    </div>
    ${H.nuevo ? `<div class="nuevo"><div class="grid2"><label class="field"><span>Nombre</span><input id="env-nombre" autocomplete="off" maxlength="40" placeholder="Por ejemplo, Marta"></label><label class="field"><span>Teléfono (opcional)</span><input id="env-tel" type="tel" inputmode="tel" autocomplete="off" maxlength="24" placeholder="600 000 000"></label></div><button class="list-btn center" data-action="env-guardar">Guardar persona</button></div>` : `<button class="ghost small" data-action="env-nuevo">${ICON.plus} Añadir persona</button>`}
    <label class="field"><span>Saludo</span><textarea id="env-saludo" rows="2">${esc(H.saludo)}</textarea></label>
    ${state.perfil.alergias.length ? `<label class="check"><input type="checkbox" id="env-alergias" ${state.envio.alergias ? 'checked' : ''}><span><b>Avisar de mis alergias</b><span class="sub">Añade al mensaje: ${esc(textoAlergias('es'))}. Quien lo reciba lo verá.</span></span></label>` : ''}
    <details><summary class="small muted">Ver el mensaje completo</summary><pre class="list" id="env-msg">${esc(msg || 'No hay nada pendiente de comprar.')}</pre></details>
    ${vacio ? '<div class="banner ok">Lo tienes todo marcado: no queda nada por comprar.</div>' : `<a class="btn wa list-btn" id="env-wa" data-action="env-enviado" href="${esc(enlaceWhatsApp(msg, c ? c.tel : ''))}" target="_blank" rel="noopener noreferrer">${ICON.wa}<span>${c ? `Enviar a ${esc(c.name)}` : 'Abrir WhatsApp'}</span></a>
    <div class="row">${navigator.share && !inFrame ? `<button class="grow" data-action="env-share">${ICON.share} Otras apps</button>` : ''}<button class="grow" data-action="env-copiar">${ICON.copy} Copiar</button></div>`}
    <p class="small muted">El mensaje sale por WhatsApp o por la app que elijas, con sus propias condiciones. Añade solo a personas que sepan que tienes su número aquí.</p>
    <button class="ghost list-btn center" data-action="close">Cerrar</button>`);
}
/* El saludo escrito a mano se guarda con {nombre} para que sirva con cualquier persona. */
function guardarSaludo(){ const c = quien(), l = idioma(); let t = H.saludo.trim(); if (c) t = t.split(c.name).join('{nombre}'); if (t && t !== saludoBase(l, c ? '{nombre}' : '')) state.envio.saludo[l] = t; else if (c) delete state.envio.saludo[l]; }
const actual = () => mensaje(H.mon, quien(), H.saludo);
export function avisarAlergias(si){ if (!H) return; state.envio.alergias = si; save(); enlaza(escrita() || quien()); }
export function escribirSaludo(v){ if (!H) return; H.saludo = v; H.tocado = true; enlaza(escrita() || quien()); }
function guardarPersona({name, tel}){ const id = 'c' + Date.now(); state.contacts.push({id, name, tel:telefono(tel) ? tel : ''}); state.envio.fav = id; H.quien = id; H.nuevo = false; }
export const acciones = {
  enviar:el => abrirEnviar(el.dataset.mon),
  'env-quien':el => { const antes = quien(); guardarSaludo(); H.quien = el.dataset.id; const c = quien(); state.envio.fav = c ? c.id : null; save(); H.saludo = saludoPara(c); H.tocado = false; if (!antes && !c) return; pinta(); },
  'env-nuevo':() => { H.nuevo = true; pinta(); $('env-nombre').focus(); },
  'env-guardar':() => { const c = escrita(); if (!c){ toast('Escribe un nombre'); $('env-nombre').focus(); return; } if (c.tel && !telefono(c.tel)){ toast('Ese teléfono no parece correcto. Con prefijo si no es de España.'); $('env-tel').focus(); return; }
    guardarPersona(c); save(); if (!H.tocado) H.saludo = saludoPara(quien()); pinta(); app.renderKeepScroll(); },
  'env-quitar':el => { const c = state.contacts.find(x => x.id === el.dataset.id); state.contacts = state.contacts.filter(x => x !== c); if (state.envio.fav === el.dataset.id) state.envio.fav = null; if (H.quien === el.dataset.id){ H.quien = ''; H.saludo = saludoPara(null); } save(); pinta(); app.renderKeepScroll(); toast(`${c.name} ya no está en la lista`); },
  'env-enviado':() => { const c = escrita(); if (c) guardarPersona(c); guardarSaludo(); state.envio.fav = H.quien || null; save(); setTimeout(() => { closeModal(); app.renderKeepScroll(); }, 300); },
  'env-copiar':() => { guardarSaludo(); save(); copyText(actual(), 'Lista copiada'); },
  'env-share':() => { guardarSaludo(); save(); compartir({text:actual()}, () => copyText(actual(), 'Lista copiada')); }
};
