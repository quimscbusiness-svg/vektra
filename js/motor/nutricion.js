/* =====================================================================
   Objetivos de cada persona: energía, macros, agua y ritmo de peso.
   Fórmula de Mifflin-St Jeor + actividad diaria + entrenos previstos.
   Son estimaciones de partida: la app las corrige con el peso real.
   ===================================================================== */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r10 = v => Math.round(v/10)*10;

export const OBJETIVOS = {
  perder:{t:'Perder grasa', s:'Bajar poco a poco, a un ritmo prudente'},
  ganar:{t:'Ganar músculo', s:'Subir de peso despacio y entrenar fuerza'},
  mantener:{t:'Mantenerme y rendir más', s:'Mismo peso, más forma'},
  habitos:{t:'Crear buenos hábitos', s:'Comer mejor, moverme y dormir bien'}
};
export const TRABAJOS = {
  sentado:{t:'Casi siempre sentado', s:'Oficina, estudio, conducir', f:1.38},
  mixto:{t:'Un poco de todo', s:'Sentado y de pie, algún paseo', f:1.48},
  pie:{t:'De pie casi todo el día', s:'Tienda, hostelería, docencia', f:1.6},
  fisico:{t:'Trabajo físico', s:'Obra, almacén, campo', f:1.75}
};
/* Situaciones en las que la app se queda en un plan suave. Se enseñan todas juntas y solo se guarda sí o no,
   nunca cuál: así no hay ningún diagnóstico en el móvil. */
export const SALUD = [
  'Embarazo, lactancia o parto en los últimos 6 meses',
  'Diabetes, o medicación para el azúcar o la tensión',
  'Enfermedad del corazón, riñón, hígado o pulmón',
  'Dolor en el pecho, mareos o desmayos al hacer esfuerzo',
  'Trastorno alimentario, ahora o antes',
  'Operación o lesión reciente, o tu médico te ha pedido que no hagas ejercicio o que sigas una dieta concreta'
];
export const EDAD_MIN = 18, EDAD_MAX = 90;

export const imc = p => p.peso / Math.pow(p.altura/100, 2);
/* Con alguna de estas situaciones la app no calcula dieta ni carga de entreno: se queda en hábitos, sueño y movilidad. */
export const modoCuidado = p => !!p.cuidado;

/* Objetivo real tras los límites de seguridad. Devuelve también el porqué, para explicarlo en pantalla. */
export function objetivoSeguro(p){
  const b = imc(p);
  if (p.freno && p.objetivo === 'perder') return {objetivo:'mantener', aviso:'Has llegado a un peso bajo para tu altura. Por seguridad, tu plan ya no recorta energía: ahora la mantiene. Si has bajado sin buscarlo o te cuesta parar, habla con tu médico.'};
  if (p.objetivo === 'perder' && b < 20) return {objetivo:'mantener', aviso:'Tu peso ya es bajo para tu altura, así que tu plan no recorta energía: la mantiene.'};
  if (b < 18.5 && p.objetivo !== 'ganar') return {objetivo:'ganar', aviso:'Tu peso está por debajo de lo recomendado para tu altura. Tu plan suma un poco de energía. Te recomendamos comentarlo con tu médico.'};
  return {objetivo:p.objetivo, aviso:''};
}

export function metabolismoBasal(p){
  const base = 10*p.peso + 6.25*p.altura - 5*p.edad;
  return base + (p.sexo === 'h' ? 5 : p.sexo === 'm' ? -161 : -78);
}
/* kcal por kg y hora por encima del reposo */
const GASTO = {fuerza:4, cardio:{correr:7.5, bici:5.5, nadar:5.5, caminar:3}, movilidad:1.5, descanso:0};
export function gastoEntreno(p, sesiones){
  let kcal = 0;
  for (const s of sesiones || []) kcal += (s.kind === 'cardio' ? GASTO.cardio[p.cardio] ?? 5 : GASTO[s.kind] ?? 0) * p.peso * (s.duration||0) / 60;
  return kcal / 7;
}

export function objetivos(p, sesionesSemana, ajuste = 0){
  const {objetivo, aviso} = objetivoSeguro(p);
  const bmr = metabolismoBasal(p);
  const diario = bmr * (TRABAJOS[p.trabajo] || TRABAJOS.mixto).f;
  const entreno = gastoEntreno(p, sesionesSemana);
  const mantener = diario + entreno;
  const delta = objetivo === 'perder' ? -Math.min(mantener*0.18, 550) : objetivo === 'ganar' ? clamp(mantener*0.1, 150, 300) : 0;
  if (p.freno) ajuste = Math.max(0, ajuste);
  const suelo = Math.max(p.sexo === 'h' ? 1500 : 1300, bmr * 1.05);
  const kcal = r10(clamp(mantener + delta + ajuste, suelo, 4500));

  // Proteína sobre un peso de referencia, para no pasarse cuando hay mucho peso de más.
  const m2 = Math.pow(p.altura/100, 2), tope = 25*m2;
  const ref = p.peso > tope ? tope + 0.25*(p.peso - tope) : p.peso;
  const verde = p.dieta === 'vegana' || p.dieta === 'vegetariana';
  const gkg = {perder:verde ? 1.7 : 1.9, ganar:verde ? 1.7 : 1.9, mantener:1.6, habitos:1.4}[objetivo];
  const prot = Math.round(clamp(ref*gkg, kcal*0.14/4, kcal*0.28/4));
  const grasa = Math.round(kcal*0.29/9);
  const hc = Math.round((kcal - prot*4 - grasa*9)/4);
  const agua = clamp(Math.round(p.peso*0.035/0.25)*0.25, 1.75, 3.25);
  const ritmo = objetivo === 'perder' ? [-0.03, -0.012] : objetivo === 'ganar' ? [0.006, 0.015] : [-0.008, 0.008]; // parte del peso al mes
  return {
    objetivo, aviso, bmr:Math.round(bmr), diario:Math.round(diario), entreno:Math.round(entreno), mantener:Math.round(mantener), delta:Math.round(kcal - mantener - ajuste), ajuste, suelo:Math.ceil(suelo),
    centro:{kcal, p:prot, g:grasa, hc},
    kcal:[r10(kcal*0.96), r10(kcal*1.04)],
    p:[Math.round(prot*0.88), Math.round(prot*1.3)],
    g:[Math.round(kcal*0.2/9), Math.round(kcal*0.38/9)],
    agua, ritmo:[+(p.peso*ritmo[0]).toFixed(1), +(p.peso*ritmo[1]).toFixed(1)]
  };
}

/* Regla de ajuste con las medias semanales de peso (de más antigua a más reciente). */
export function consejoCalorias(objetivo, medias, peso){
  const f = (n, d=2) => Number(n).toLocaleString('es-ES', {maximumFractionDigits:d});
  if (medias.length < 3) return {nivel:'info', cambio:0, texto:'Pésate 2 o 3 veces por semana. Con 3 semanas de datos, aquí verás si conviene ajustar la comida.'};
  const [a, b, c] = medias.slice(-3), semana = c - b, dos = c - a, pct = semana/peso*100;
  if (objetivo === 'perder'){
    if (pct < -1) return {nivel:'bad', cambio:150, texto:`Has bajado ${f(-semana)} kg esta semana: es demasiado rápido. Conviene comer 150 kcal más al día. Si no lo buscabas o te encuentras mal, habla con tu médico.`};
    if (dos > -0.002*peso) return {nivel:'warn', cambio:-150, texto:`En 2 semanas la media ha cambiado ${f(dos)} kg. Si has seguido el plan, prueba con 150 kcal menos al día.`};
    return {nivel:'ok', cambio:0, texto:`Media semanal: ${f(b,1)} → ${f(c,1)} kg. Buen ritmo: sigue igual.`};
  }
  if (objetivo === 'ganar'){
    if (pct > 0.75) return {nivel:'bad', cambio:-150, texto:`Has subido ${f(semana)} kg esta semana: más de lo necesario. Conviene quitar 150 kcal al día.`};
    if (dos <= 0.0015*peso) return {nivel:'warn', cambio:150, texto:`En 2 semanas la media ha cambiado ${f(dos)} kg: el peso no se mueve. Conviene sumar 150 kcal al día.`};
    return {nivel:'ok', cambio:0, texto:`Media semanal: ${f(b,1)} → ${f(c,1)} kg. Buen ritmo: sigue igual.`};
  }
  if (Math.abs(dos) > 0.012*peso) return {nivel:'warn', cambio:dos > 0 ? -150 : 150, texto:`En 2 semanas has ${dos > 0 ? 'subido' : 'bajado'} ${f(Math.abs(dos))} kg. Para mantenerte, prueba con 150 kcal ${dos > 0 ? 'menos' : 'más'} al día.`};
  return {nivel:'ok', cambio:0, texto:`Media semanal: ${f(b,1)} → ${f(c,1)} kg. Te mantienes: sigue igual.`};
}
