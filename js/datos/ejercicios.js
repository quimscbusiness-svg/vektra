/* =====================================================================
   Ejercicios. [nombre, patrón, material, nivel (1–3), zonas que carga, unidad, clave técnica]
   material: nada · barra · bandas · mancuernas · gimnasio
   zonas: rodilla, hombro, lumbar, muneca → no se proponen si la persona tiene esa molestia
   ===================================================================== */
const E = {
  /* Pierna: rodilla */
  silla:['Sentarse y levantarse de una silla','rodilla','nada',1,'','reps','Baja despacio, en 3 segundos, y levántate sin impulso.'],
  sentadilla:['Sentadilla sin peso','rodilla','nada',1,'rodilla','reps','Talones en el suelo y rodillas en la línea de los pies.'],
  sentadilla_mochila:['Sentadilla con mochila cargada','rodilla','nada',2,'rodilla','reps','Mochila pegada al pecho y espalda recta.'],
  sentadilla_pausa:['Sentadilla con pausa de 3 segundos','rodilla','nada',2,'rodilla','reps','Para abajo sin perder la tensión.'],
  pistol_caja:['Sentadilla a una pierna sobre silla','rodilla','nada',3,'rodilla','lado','Siéntate con control y sube con la misma pierna.'],
  goblet:['Sentadilla con mancuerna al pecho','rodilla','mancuernas',1,'rodilla','reps','Codos por dentro de las rodillas al bajar.'],
  sentadilla_banda:['Sentadilla con goma','rodilla','bandas',1,'rodilla','reps','Pisa la goma y empuja el suelo.'],
  sentadilla_barra:['Sentadilla con barra','rodilla','gimnasio',2,'rodilla lumbar','reps','Coge aire, aprieta el abdomen y baja con control.'],
  prensa:['Prensa de piernas','rodilla','gimnasio',1,'rodilla','reps','No despegues la zona lumbar del respaldo.'],
  /* Pierna: zancadas */
  zancada_atras:['Zancada hacia atrás','zancada','nada',1,'rodilla','lado','Paso largo y tronco recto.'],
  subida_silla:['Subida a un escalón o silla','zancada','nada',1,'rodilla','lado','Empuja con el pie de arriba, sin impulso.'],
  bulgara:['Sentadilla búlgara','zancada','nada',2,'rodilla','lado','Pie trasero en una silla; baja en vertical.'],
  bulgara_manc:['Sentadilla búlgara con mancuernas','zancada','mancuernas',2,'rodilla','lado','Hombros atrás y peso en el talón delantero.'],
  zancada_manc:['Zancadas con mancuernas','zancada','mancuernas',1,'rodilla','lado','Paso amplio y rodilla estable.'],
  zancada_lateral:['Zancada lateral','zancada','nada',2,'rodilla','lado','Lleva la cadera atrás y la otra pierna recta.'],
  /* Pierna: cadera */
  puente:['Puente de glúteos','cadera','nada',1,'','reps','Aprieta arriba 1 segundo, sin arquear la espalda.'],
  puente_una:['Puente de glúteos a una pierna','cadera','nada',2,'','lado','Cadera nivelada todo el tiempo.'],
  femoral_desliz:['Curl femoral deslizante','cadera','nada',2,'','reps','Talones sobre un paño; cadera arriba al estirar.'],
  hip_thrust:['Empuje de cadera con hombros en el sofá','cadera','nada',1,'','reps','Barbilla al pecho y glúteos apretados arriba.'],
  hip_thrust_barra:['Empuje de cadera con barra','cadera','gimnasio',2,'','reps','Pausa de 1 segundo arriba.'],
  rumano_manc:['Peso muerto rumano con mancuernas','cadera','mancuernas',1,'lumbar','reps','Cadera atrás y espalda larga; nota el estiramiento detrás del muslo.'],
  rumano_banda:['Peso muerto rumano con goma','cadera','bandas',1,'lumbar','reps','Pisa la goma y empuja la cadera hacia delante.'],
  rumano_una:['Peso muerto a una pierna','cadera','nada',2,'lumbar','lado','Cuerpo en línea, como una balanza.'],
  peso_muerto:['Peso muerto con barra','cadera','gimnasio',2,'lumbar','reps','Barra pegada al cuerpo y abdomen firme.'],
  curl_femoral:['Curl femoral en máquina','cadera','gimnasio',1,'','reps','Baja en 3 segundos.'],
  /* Empuje */
  flex_pared:['Flexiones en la pared o encimera','empuje','nada',1,'','reps','Cuerpo recto como una tabla.'],
  flex_rodillas:['Flexiones con rodillas apoyadas','empuje','nada',1,'muneca hombro','reps','Codos a 45° del cuerpo.'],
  flexiones:['Flexiones','empuje','nada',2,'muneca hombro','reps','Pecho cerca del suelo y abdomen apretado.'],
  flex_pies:['Flexiones con pies elevados','empuje','nada',3,'muneca hombro','reps','No dejes caer la cadera.'],
  flex_diamante:['Flexiones diamante','empuje','nada',3,'muneca hombro','reps','Manos juntas bajo el pecho.'],
  press_manc:['Press de pecho con mancuernas','empuje','mancuernas',1,'hombro','reps','Hombros atrás; baja hasta notar el pecho.'],
  press_banda:['Press de pecho con goma','empuje','bandas',1,'','reps','Goma por detrás de la espalda; estira sin bloquear.'],
  press_banca:['Press de banca','empuje','gimnasio',2,'hombro','reps','Pies firmes y barra a la altura del pecho.'],
  press_maquina:['Press de pecho en máquina','empuje','gimnasio',1,'','reps','Ajusta el asiento: agarre a la altura del pecho.'],
  fondos:['Fondos en paralelas','empuje','barra',3,'hombro','reps','Baja hasta 90° sin forzar el hombro.'],
  /* Empuje vertical */
  pike:['Flexiones pica','vertical','nada',2,'hombro muneca','reps','Cadera alta; la cabeza baja entre las manos.'],
  pike_elevada:['Flexiones pica con pies elevados','vertical','nada',3,'hombro muneca','reps','Empuja el suelo en diagonal.'],
  militar_manc:['Press de hombro con mancuernas','vertical','mancuernas',1,'hombro','reps','Costillas abajo; no arquees la espalda.'],
  militar_banda:['Press de hombro con goma','vertical','bandas',1,'hombro','reps','Pisa la goma y sube en línea recta.'],
  militar_maquina:['Press de hombro en máquina','vertical','gimnasio',1,'hombro','reps','Espalda pegada al respaldo.'],
  lateral_manc:['Elevaciones laterales','vertical','mancuernas',1,'','reps','Sube hasta la altura del hombro, sin balanceo.'],
  lateral_botellas:['Elevaciones laterales con botellas de agua','vertical','nada',1,'','reps','Codos un poco doblados.'],
  /* Tirón horizontal */
  remo_mochila:['Remo con mochila','tiron','nada',1,'','lado','Apoya una mano en una silla y lleva el codo a la cadera.'],
  remo_mesa:['Remo invertido bajo una mesa firme','tiron','nada',2,'','reps','Comprueba antes que la mesa aguanta. Pecho hacia el borde.'],
  remo_barra_baja:['Remo invertido en barra baja','tiron','barra',1,'','reps','Cuanto más tumbado, más difícil.'],
  remo_pies:['Remo invertido con pies elevados','tiron','barra',3,'','reps','Cuerpo recto de cabeza a talones.'],
  remo_banda:['Remo con goma','tiron','bandas',1,'','reps','Junta las escápulas al final.'],
  remo_manc:['Remo con mancuerna','tiron','mancuernas',1,'','lado','Espalda plana y codo pegado.'],
  remo_polea:['Remo en polea','tiron','gimnasio',1,'','reps','Pecho alto; no te balancees.'],
  remo_barra:['Remo con barra','tiron','gimnasio',2,'lumbar','reps','Tronco inclinado y quieto.'],
  /* Tirón vertical */
  dom_negativas:['Dominadas negativas','dominada','barra',1,'hombro','reps','Sube con un salto y baja en 4 segundos.'],
  dom_goma:['Dominadas asistidas con goma o pie','dominada','barra',2,'hombro','reps','Barbilla por encima de la barra.'],
  dominadas:['Dominadas','dominada','barra',3,'hombro','reps','Empieza con los hombros abajo.'],
  jalon_banda:['Jalón con goma alta','dominada','bandas',1,'','reps','Engancha la goma en una puerta; codos a las costillas.'],
  jalon:['Jalón al pecho en polea','dominada','gimnasio',1,'','reps','Lleva la barra a la clavícula.'],
  dom_lastre:['Dominadas en máquina asistida','dominada','gimnasio',2,'hombro','reps','Reduce la ayuda poco a poco.'],
  y_suelo:['Elevaciones en Y tumbado','dominada','nada',1,'','reps','Pulgares arriba; aprieta entre las escápulas.'],
  /* Brazos y gemelos */
  biceps_manc:['Curl de bíceps con mancuernas','biceps','mancuernas',1,'','reps','Codos quietos.'],
  biceps_banda:['Curl de bíceps con goma','biceps','bandas',1,'','reps','Baja en 3 segundos.'],
  biceps_mochila:['Curl de bíceps con mochila','biceps','nada',1,'','reps','Sube sin balanceo.'],
  biceps_polea:['Curl de bíceps en polea','biceps','gimnasio',1,'','reps','Codos pegados al cuerpo.'],
  triceps_silla:['Fondos en silla','triceps','nada',2,'hombro muneca','reps','Espalda cerca de la silla.'],
  triceps_manc:['Extensión de tríceps con mancuerna','triceps','mancuernas',1,'','reps','Codos apuntando al techo.'],
  triceps_banda:['Extensión de tríceps con goma','triceps','bandas',1,'','reps','Solo se mueve el antebrazo.'],
  triceps_polea:['Extensión de tríceps en polea','triceps','gimnasio',1,'','reps','Estira del todo abajo.'],
  gemelos:['Elevación de gemelos en un escalón','gemelo','nada',1,'','reps','Sube fuerte y baja despacio.'],
  gemelos_una:['Elevación de gemelo a una pierna','gemelo','nada',2,'','lado','Apóyate en la pared solo para no caerte.'],
  gemelos_manc:['Gemelos con mancuernas','gemelo','mancuernas',2,'','reps','Pausa de 1 segundo arriba.'],
  /* Core */
  plancha_rod:['Plancha con rodillas apoyadas','core','nada',1,'','seg','Glúteos apretados y espalda recta.'],
  plancha:['Plancha frontal','core','nada',2,'','seg','No hundas la zona lumbar.'],
  lateral_rod:['Plancha lateral con rodillas','core','nada',1,'hombro','segl','Cadera arriba, en línea.'],
  lateral:['Plancha lateral','core','nada',2,'hombro','segl','Hombro justo encima del codo.'],
  bicho:['Bicho muerto','core','nada',1,'','lado','Zona lumbar pegada al suelo.'],
  pajaro:['Perro de caza','core','nada',1,'muneca','lado','Estira brazo y pierna contrarios sin girar la cadera.'],
  hollow:['Barca (hollow hold)','core','nada',3,'lumbar','seg','Si la espalda se despega, encoge las piernas.'],
  pallof:['Press antirrotación con goma','core','bandas',2,'','lado','Que la goma no te gire.'],
  rodillas_barra:['Elevación de rodillas colgado','core','barra',2,'hombro','reps','Sin balanceo.'],
  polea_antirot:['Press antirrotación en polea','core','gimnasio',2,'','lado','Exhala al estirar los brazos.']
};
export const EJERCICIOS = Object.fromEntries(Object.entries(E).map(([id, [n, patron, mat, nivel, no, uni, clave]]) => [id, {id, n, patron, mat, nivel, no:no ? no.split(' ') : [], uni, clave}]));

export const PATRONES = {rodilla:'Pierna', zancada:'Pierna', cadera:'Glúteo y femoral', empuje:'Pecho', vertical:'Hombro', tiron:'Espalda', dominada:'Espalda', biceps:'Bíceps', triceps:'Tríceps', gemelo:'Gemelo', core:'Abdomen'};
export const MATERIALES = {barra:'Barra o parque de calistenia', bandas:'Gomas elásticas', mancuernas:'Mancuernas o pesas', gimnasio:'Gimnasio'};
export const LESIONES = {rodilla:'Rodilla', hombro:'Hombro', lumbar:'Zona lumbar', muneca:'Muñeca o codo'};
export const ESTILOS = {
  fuerza:{t:'Fuerza', s:'Músculo y cuerpo fuerte'},
  hibrido:{t:'Fuerza y cardio', s:'Un poco de todo'},
  cardio:{t:'Cardio', s:'Más resistencia, con algo de fuerza'},
  salud:{t:'Moverme y sentirme bien', s:'Suave, sin agobios'}
};
export const CARDIOS = {correr:'Correr', bici:'Bici', caminar:'Caminar rápido', nadar:'Nadar'};

export const CALENTAR = [['Marcha en el sitio o saltos suaves', 60], ['Círculos de brazos y hombros', 40], ['Gato-camello en el suelo', 40], ['Bisagra de cadera sin peso', 40], ['Sentadillas suaves sin peso', 40]];
export const MOVILIDAD = [
  ['Gato-camello', 60, 'Redondea y arquea la espalda despacio.'], ['Rotaciones de espalda a cuatro patas', 80, '40 segundos por lado.'], ['Cadera 90/90', 90, '45 segundos por lado.'],
  ['Sentadilla profunda sostenida', 60, 'Agárrate a una puerta si lo necesitas.'], ['Estiramiento de la parte delantera de la cadera', 90, '45 segundos por lado.'], ['Pecho contra el marco de la puerta', 60, '30 segundos por lado.'],
  ['Gemelo contra la pared', 60, '30 segundos por lado.'], ['Hombros con toalla', 60, 'Pasa la toalla por encima de la cabeza sin forzar.'], ['Respiración lenta tumbado', 120, 'Coge aire en 4 segundos y suéltalo en 6.']
];
