// Perfiles de prueba: combinaciones de cuerpo, objetivo, dieta, alergias, gustos y logística.
import { azar } from '../js/motor/menu.js';
import { ALIMENTOS } from '../js/datos/alimentos.js';
export const BASE = {nombre:'Alex', sexo:'h', edad:32, altura:176, peso:76, objetivo:'mantener', cuidado:false, lesiones:[], trabajo:'mixto', despertar:'07:00', dormir:'23:00',
  estilo:'fuerza', dias:[1,3,5], minutos:45, horaEntreno:'tarde', material:['casa'], nivel:2, cardio:'correr', dieta:'omnivora', alergias:[], noGusta:[], polvo:false,
  nComidas:4, taper:false, prepDia:0, maxMin:45, presupuesto:'normal', idiomaLista:'es', diaCompra:6};
export function perfilAzar(n){
  const r = azar(n*7919 + 13), uno = a => a[Math.floor(r()*a.length)], varios = (a, p) => a.filter(() => r() < p);
  const sexo = uno(['h','m','x']), altura = Math.round(150 + r()*45), im = 18 + r()*17;
  const dias = varios([1,2,3,4,5,6,0], .55); while (dias.length < 2) { const d = uno([1,2,3,4,5,6,0]); if (!dias.includes(d)) dias.push(d); }
  return {...BASE, sexo, altura, edad:18 + Math.floor(r()*60), peso:Math.round(im*(altura/100)**2), objetivo:uno(['perder','ganar','mantener','habitos']), trabajo:uno(['sentado','mixto','pie','fisico']),
    estilo:uno(['fuerza','hibrido','cardio','salud']), dias, minutos:uno([20,30,45,60]), horaEntreno:uno(['manana','mediodia','tarde']), material:varios(['casa','barra','bandas','mancuernas','gimnasio'], .4), nivel:uno([1,2,3]), cardio:uno(['correr','bici','caminar','nadar']),
    lesiones:varios(['rodilla','hombro','lumbar','muneca'], .15), dieta:uno(['omnivora','omnivora','sincerdo','pescetariana','vegetariana','vegana']), alergias:varios(['gluten','lactosa','leche','huevo','pescado','marisco','frutos','cacahuete','soja','sesamo','apio','mostaza','sulfitos','altramuz'], .08),
    noGusta:varios(Object.keys(ALIMENTOS).filter(x => x !== 'aceite'), .06), polvo:r() < .3, nComidas:uno([3,4,4,5]), taper:r() < .5, prepDia:uno([0,6,null]), maxMin:uno([20,30,45]), presupuesto:uno(['ajustado','normal'])};
}
