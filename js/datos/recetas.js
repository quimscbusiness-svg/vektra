/* =====================================================================
   Recetas. Las cantidades son de partida: el motor las ajusta a cada persona.
   ing   'alimento:cantidad+papel'  papel: p proteína · c hidratos · g grasa · v verdura o fijo
   t     minutos en cocina · tp vale para táper · fz se puede congelar
   solo  'comida' o 'cena' si solo encaja ahí
   desp  básicos de despensa que usa (van aparte en la compra)
   {x}   nombre del alimento (con su sustituto si lo hay) · {x#} cantidad
   ===================================================================== */
export const PRINCIPALES = [
  /* ---------- Aves ---------- */
  {id:'pollo_arroz', n:'Pollo con {arroz} y {verdura}', cat:'ave', t:25, tp:1, fz:1, desp:'ajo pimenton', ing:'pollo:150p arroz:100c verdura:200v aceite:10g', pasos:[
    'Pon a hervir {arroz#} de {arroz} con sal, 15 min. Escurre y reserva.',
    'Corta {pollo#} de {pollo} en dados, salpimienta y dóralo en una sartén con la mitad del {aceite}, 6 min.',
    'Saca el {pollo}. En la misma sartén saltea {verdura#} de {verdura} con el resto del {aceite}, ajo y pimentón, 7 min.',
    'Mezcla todo y dale un minuto de fuego para que se junten los sabores.']},
  {id:'pollo_horno', n:'Pollo al horno con {patata} y {ensalada}', cat:'ave', t:45, desp:'limon oregano', ing:'pollo:150p patata:400c ensalada:120v aceite:15g', pasos:[
    'Enciende el horno a 200 °C. Corta {patata#} de {patata} en gajos y ponlos en la bandeja con la mitad del {aceite}, sal y orégano. Hornea 20 min.',
    'Añade {pollo#} de {pollo} con sal, limón y orégano. Hornea 20 min más.',
    'Aliña {ensalada#} de {ensalada} con el resto del {aceite} y sirve.']},
  {id:'pollo_curry', n:'Curry de pollo y coco con {arroz}', cat:'ave', t:30, tp:1, fz:1, desp:'curry ajo', ing:'pollo:150p arroz:85c coco:80g pimiento:120v cebolla:60v aceite:5g', pasos:[
    'Hierve {arroz#} de {arroz} con sal, 15 min.',
    'Sofríe {cebolla#} de {cebolla} y {pimiento#} de {pimiento} en tiras con el {aceite}, 8 min.',
    'Añade {pollo#} de {pollo} en dados y una cucharada de curry. Dora 5 min.',
    'Vierte {coco#} de leche de coco, baja el fuego y cuece 8 min. Sirve con el {arroz}.']},
  {id:'pollo_cuscus', n:'{cuscus} con pollo, {calabacin} y {zanahoria}', cat:'ave', t:20, tp:1, fz:1, desp:'comino limon', ing:'pollo:150p cuscus:95c calabacin:150v zanahoria:80v aceite:12g', pasos:[
    'Corta {calabacin#} de {calabacin} y {zanahoria#} de {zanahoria} en dados pequeños. Saltea con la mitad del {aceite}, 8 min.',
    'Añade {pollo#} de {pollo} en tiras, comino y sal. Cocina 6 min.',
    'Prepara {cuscus#} de {cuscus} como indica el paquete, con agua caliente y sal.',
    'Mezcla todo con el resto del {aceite} y un chorro de limón.']},
  {id:'fajitas_pollo', n:'Fajitas de pollo con {pimiento} y {aguacate}', cat:'ave', t:20, solo:'cena', desp:'comino pimenton limon', ing:'pollo:150p trigo:124c pimiento:150v cebolla:60v aguacate:70g aceite:5g', pasos:[
    'Corta {pimiento#} de {pimiento} y {cebolla#} de {cebolla} en tiras. Saltea a fuego fuerte con el {aceite}, 7 min.',
    'Añade {pollo#} de {pollo} en tiras, comino, pimentón y sal. Cocina 6 min.',
    'Calienta {trigo#} de {trigo} en una sartén seca, 1 min.',
    'Rellena con el pollo, las verduras y {aguacate#} de {aguacate} aplastado con limón.']},
  {id:'pollo_pasta', n:'{pasta} con pollo y {champis}', cat:'ave', t:25, tp:1, fz:1, desp:'ajo oregano', ing:'pollo:140p pasta:100c champis:150v tomtrit:120v aceite:10g', pasos:[
    'Cuece {pasta#} de {pasta} en agua con sal, 10 min. Escurre.',
    'Dora {pollo#} de {pollo} en dados con el {aceite}, 6 min. Reserva.',
    'Saltea {champis#} de {champis} con ajo, 5 min. Añade {tomtrit#} de tomate triturado y orégano, 6 min.',
    'Junta todo en la sartén y remueve un minuto.']},
  {id:'pavo_boniato', n:'Pavo con {boniato} y {brocoli}', cat:'ave', t:35, tp:1, desp:'pimenton ajo', ing:'pavo:160p boniato:350c brocoli:180v aceite:15g', pasos:[
    'Enciende el horno a 200 °C. Hornea {boniato#} de {boniato} en dados con la mitad del {aceite} y pimentón, 25 min.',
    'Cuece {brocoli#} de {brocoli} al vapor, 6 min.',
    'Haz {pavo#} de {pavo} a la plancha con ajo y el resto del {aceite}, 6 min.',
    'Sirve todo junto con una pizca de sal.']},
  {id:'pavo_quinoa', n:'Bol de {quinoa}, pavo, {tomate} y {aguacate}', cat:'ave', t:25, tp:1, desp:'limon', ing:'pavo:150p quinoa:85c tomate:150v pepino:80v aguacate:70g aceite:5g', pasos:[
    'Lava {quinoa#} de {quinoa} y cuécela en el doble de agua con sal, 15 min. Deja que se enfríe.',
    'Haz {pavo#} de {pavo} en tiras a la plancha con el {aceite}, 6 min.',
    'Corta {tomate#} de {tomate}, {pepino#} de {pepino} y {aguacate#} de {aguacate} en dados.',
    'Móntalo en un bol y aliña con limón y sal.']},
  {id:'muslo_lentejas', n:'Lentejas con pollo y {patata}', cat:'legumbre', t:35, tp:1, fz:1, desp:'laurel pimenton', ing:'muslo:90p lentejas:220p patata:200c zanahoria:80v tomtrit:80v cebolla:50v aceite:8g', pasos:[
    'Sofríe {cebolla#} de {cebolla} y {zanahoria#} de {zanahoria} picadas con el {aceite}, 8 min.',
    'Añade {muslo#} de {muslo} en dados y dora 5 min. Agrega {tomtrit#} de tomate triturado, laurel y pimentón.',
    'Echa {patata#} de {patata} en dados y agua hasta cubrir. Cuece 15 min.',
    'Añade {lentejas#} de lentejas cocidas y escurridas. Cuece 5 min más.']},
  {id:'pollo_garbanzos', n:'Garbanzos salteados con pollo y {espinacas}', cat:'legumbre', t:15, tp:1, fz:1, desp:'ajo comino pimenton', ing:'pollo:80p garbanzos:260p espinacas:150v tomate:100v pan:60c aceite:10g', pasos:[
    'Dora {pollo#} de {pollo} en dados con la mitad del {aceite}, 5 min.',
    'Añade {garbanzos#} de garbanzos escurridos, ajo, comino y pimentón. Saltea 5 min.',
    'Agrega {espinacas#} de {espinacas} y {tomate#} de {tomate} en dados. Cocina 4 min.',
    'Termina con el resto del {aceite} y sirve con {pan#} de {pan}.']},

  /* ---------- Ternera y cerdo ---------- */
  {id:'bolonesa', n:'Boloñesa de ternera', cat:'ternera', t:35, tp:1, fz:1, desp:'ajo oregano', ing:'picada:130p pasta:105c tomtrit:180v cebolla:50v zanahoria:60v aceite:3g', pasos:[
    'Sofríe {cebolla#} de {cebolla} y {zanahoria#} de {zanahoria} picadas con el {aceite}, 8 min.',
    'Añade {picada#} de carne picada, sal y pimienta. Dora 6 min.',
    'Agrega {tomtrit#} de tomate triturado, ajo y orégano. Cuece a fuego lento 15 min.',
    'Cuece {pasta#} de {pasta} en agua con sal, 10 min. Escurre y mezcla con la salsa.']},
  {id:'hamburguesa', n:'Hamburguesa casera con {patata} y {ensalada}', cat:'ternera', t:35, solo:'cena', desp:'ajo pimenton', ing:'picada:140p patata:350c ensalada:120v tomate:100v aceite:8g', pasos:[
    'Enciende el horno a 210 °C. Hornea {patata#} de {patata} en bastones con el {aceite} y pimentón, 30 min.',
    'Mezcla {picada#} de carne picada con ajo, sal y pimienta. Forma la hamburguesa.',
    'Hazla en la sartén bien caliente, 4 min por cada lado.',
    'Sirve con {ensalada#} de {ensalada} y {tomate#} de {tomate}.']},
  {id:'chili', n:'Chili de ternera con {arroz}', cat:'ternera', t:40, tp:1, fz:1, desp:'comino pimenton ajo', ing:'picada:100p alubias:150p arroz:75c tomtrit:180v pimiento:100v cebolla:50v aceite:4g', pasos:[
    'Sofríe {cebolla#} de {cebolla} y {pimiento#} de {pimiento} con el {aceite}, 8 min.',
    'Añade {picada#} de carne picada, comino, pimentón y ajo. Dora 6 min.',
    'Agrega {tomtrit#} de tomate triturado y {alubias#} de alubias escurridas. Cuece a fuego lento 20 min.',
    'Hierve {arroz#} de {arroz} con sal, 15 min, y sirve el chili encima.']},
  {id:'wok_ternera', n:'Wok de ternera con {brocoli} y {arroz}', cat:'ternera', t:20, tp:1, fz:1, desp:'jengibre ajo', ing:'filete:140p arroz:95c brocoli:150v pimiento:80v salsoja:10v aceite:12g', pasos:[
    'Hierve {arroz#} de {arroz}, 15 min.',
    'Corta {filete#} de {filete} en tiras finas. Dórala a fuego muy fuerte con la mitad del {aceite}, 3 min. Reserva.',
    'Saltea {brocoli#} de {brocoli} y {pimiento#} de {pimiento} con ajo y jengibre, 6 min.',
    'Devuelve la carne, añade {salsoja#} de {salsoja} y mezcla con el {arroz}.']},
  {id:'filete_patata', n:'Filete de ternera con {patata} y {judia}', cat:'ternera', t:30, desp:'ajo perejil', ing:'filete:150p patata:380c judia:180v aceite:15g', pasos:[
    'Cuece {patata#} de {patata} en trozos y {judia#} de {judia} en agua con sal, 18 min. Escurre.',
    'Saltéalas con la mitad del {aceite} y ajo, 3 min.',
    'Haz {filete#} de {filete} a la plancha, 2 min por cada lado.',
    'Sirve con el resto del {aceite} y perejil.']},
  {id:'lomo_patata', n:'Lomo con {patata} y {pimiento} asado', cat:'cerdo', t:40, desp:'ajo pimenton', ing:'lomo:150p patata:380c pimiento:150v ensalada:80v aceite:10g', pasos:[
    'Enciende el horno a 200 °C. Hornea {patata#} de {patata} en rodajas y {pimiento#} de {pimiento} en tiras con el {aceite}, 30 min.',
    'Haz {lomo#} de lomo a la plancha con ajo y pimentón, 3 min por cada lado.',
    'Sirve con {ensalada#} de {ensalada}.']},
  {id:'lomo_arroz', n:'Lomo salteado con {champis} y {arroz}', cat:'cerdo', t:25, tp:1, fz:1, desp:'ajo perejil', ing:'lomo:145p arroz:95c champis:150v cebolla:50v aceite:8g', pasos:[
    'Hierve {arroz#} de {arroz} con sal, 15 min.',
    'Dora {lomo#} de lomo en tiras con la mitad del {aceite}, 5 min. Reserva.',
    'Saltea {cebolla#} de {cebolla} y {champis#} de {champis} con ajo y el resto del {aceite}, 8 min.',
    'Junta todo con el {arroz} y perejil.']},

  /* ---------- Pescado y marisco ---------- */
  {id:'salmon_patata', n:'Salmón al horno con {patata} y {calabacin}', cat:'pescado', t:35, desp:'limon eneldo', ing:'salmon:140p patata:350c calabacin:180v aceite:3g', pasos:[
    'Enciende el horno a 200 °C. Hornea {patata#} de {patata} en rodajas finas y {calabacin#} de {calabacin} con el {aceite} y sal, 20 min.',
    'Coloca encima {salmon#} de salmón con limón y eneldo. Hornea 12 min más.',
    'Sirve recién hecho.']},
  {id:'salmon_arroz', n:'Bol de salmón con {arroz}, {pepino} y {aguacate}', cat:'pescado', t:20, solo:'cena', desp:'limon', ing:'salmon:125p arroz:80c pepino:120v zanahoria:60v aguacate:35g salsoja:10v', pasos:[
    'Hierve {arroz#} de {arroz}, 15 min, y deja que se temple.',
    'Haz {salmon#} de salmón a la plancha, 3 min por cada lado. Desmenúzalo.',
    'Corta {pepino#} de {pepino}, {zanahoria#} de {zanahoria} y {aguacate#} de {aguacate}.',
    'Monta el bol y aliña con {salsoja#} de {salsoja} y limón.']},
  {id:'merluza_patata', n:'Merluza con {patata} y {verdura}', cat:'pescado', t:30, desp:'ajo perejil limon', ing:'merluza:180p patata:400c verdura:180v aceite:18g', pasos:[
    'Cuece {patata#} de {patata} en rodajas en agua con sal, 15 min. Escurre.',
    'Saltea {verdura#} de {verdura} con un tercio del {aceite}, 7 min.',
    'Haz {merluza#} de merluza en la sartén con ajo, 3 min por cada lado.',
    'Sirve con el resto del {aceite}, perejil y limón.']},
  {id:'merluza_arroz', n:'Merluza en salsa con {arroz} y {guisantes}', cat:'pescado', t:30, desp:'ajo perejil', ing:'merluza:180p arroz:85c guisantes:100v cebolla:60v aceite:15g', pasos:[
    'Hierve {arroz#} de {arroz} con sal, 15 min.',
    'Sofríe {cebolla#} de {cebolla} muy picada y ajo con el {aceite}, 8 min.',
    'Añade {guisantes#} de {guisantes}, medio vaso de agua y perejil. Cuece 5 min.',
    'Coloca {merluza#} de merluza en la salsa, tapa y cuece 7 min. Sirve con el {arroz}.']},
  {id:'bacalao_tomate', n:'Bacalao con tomate y {patata}', cat:'pescado', t:35, desp:'ajo laurel', ing:'bacalao:190p patata:380c tomtrit:200v pimiento:80v cebolla:50v aceite:18g', pasos:[
    'Sofríe {cebolla#} de {cebolla} y {pimiento#} de {pimiento} con la mitad del {aceite} y ajo, 8 min.',
    'Añade {tomtrit#} de tomate triturado y laurel. Cuece 10 min.',
    'Cuece {patata#} de {patata} en trozos en agua con sal, 18 min.',
    'Coloca {bacalao#} de bacalao en la salsa y cuece tapado 7 min. Sirve con la {patata} y el resto del {aceite}.']},
  {id:'atun_pasta', n:'Ensalada de {pasta} con atún, {tomate} y {maiz}', cat:'pescado', t:15, tp:1, desp:'vinagre oregano', ing:'atun:112p pasta:100c tomate:150v maiz:70v ensalada:50v aceite:12g', pasos:[
    'Cuece {pasta#} de {pasta} en agua con sal, 10 min. Enfríala bajo el grifo.',
    'Corta {tomate#} de {tomate} en dados y escurre {maiz#} de {maiz} y {atun#} de atún.',
    'Mezcla con {ensalada#} de {ensalada}, el {aceite}, vinagre y orégano.']},
  {id:'patata_atun', n:'Ensalada de {patata} con atún y huevo', cat:'pescado', t:25, tp:1, desp:'vinagre perejil', ing:'atun:112p huevo:55v patata:380c judia:100v tomate:100v aceite:12g', pasos:[
    'Cuece {patata#} de {patata} en dados y {judia#} de {judia} en agua con sal, 15 min. Escurre y enfría.',
    'Cuece {huevo#} de huevo, 10 min. Pela y corta.',
    'Mezcla con {atun#} de atún y {tomate#} de {tomate}. Aliña con el {aceite}, vinagre y perejil.']},
  {id:'bocata_atun', n:'Bocadillo de atún y {tomate} con fruta', cat:'pescado', t:5, solo:'cena', desp:'oregano', ing:'atun:112p pan:140c tomate:100v ensalada:40v manzana:180v aceite:10g', pasos:[
    'Abre {pan#} de {pan} y úntalo con el {aceite} y {tomate#} de {tomate}.',
    'Rellena con {atun#} de atún escurrido, {ensalada#} de {ensalada} y orégano.',
    'De postre, {manzana#} de {manzana}.']},
  {id:'arroz_gambas', n:'{arroz} salteado con gambas y {guisantes}', cat:'pescado', t:20, desp:'ajo jengibre', ing:'gambas:200p arroz:95c guisantes:80v zanahoria:80v aceite:18g', pasos:[
    'Hierve {arroz#} de {arroz}, 15 min. Escurre y enfría.',
    'Saltea {zanahoria#} de {zanahoria} en dados y {guisantes#} de {guisantes} con la mitad del {aceite}, 6 min.',
    'Añade {gambas#} de gambas, ajo y jengibre. Cocina 4 min.',
    'Agrega el {arroz} y el resto del {aceite}. Saltea 3 min a fuego fuerte.']},
  {id:'sardinas_tostada', n:'Tostadas de sardinas con {tomate} y {pimiento}', cat:'pescado', t:10, solo:'cena', desp:'vinagre', ing:'sardinas:85p pan:120c tomate:150v pimiento:100v ensalada:60v', pasos:[
    'Saltea {pimiento#} de {pimiento} en tiras con un poco del aceite de la lata, 6 min.',
    'Tuesta {pan#} de {pan} y cúbrelo con {tomate#} de {tomate} en rodajas.',
    'Pon encima {sardinas#} de sardinas y el {pimiento}. Acompaña con {ensalada#} de {ensalada}.']},

  /* ---------- Huevo y lácteos ---------- */
  {id:'tortilla_patata', n:'Tortilla de {patata} con {ensalada}', cat:'huevo', t:30, solo:'cena', desp:'vinagre', ing:'huevo:165p patata:300c cebolla:50v ensalada:120v fresco:100p aceite:12g', pasos:[
    'Corta {patata#} de {patata} y {cebolla#} de {cebolla} en láminas finas. Cocínalas tapadas en la sartén con dos tercios del {aceite} y sal, 18 min.',
    'Bate {huevo#} de huevo, mezcla con la {patata} y cuaja la tortilla, 3 min por cada lado.',
    'Sirve con {ensalada#} de {ensalada} aliñada y {fresco#} de {fresco} de postre.']},
  {id:'revuelto', n:'Revuelto de {champis} con tostadas', cat:'huevo', t:15, solo:'cena', desp:'ajo perejil', ing:'huevo:165p champis:180v pan:100c tomate:100v fresco:120p aceite:6g', pasos:[
    'Saltea {champis#} de {champis} con el {aceite} y ajo, 7 min.',
    'Añade {huevo#} de huevo batido y remueve a fuego suave, 2 min. Termina con perejil.',
    'Tuesta {pan#} de {pan} y frótalo con {tomate#} de {tomate}. De postre, {fresco#} de {fresco}.']},
  {id:'shakshuka', n:'Huevos en salsa de tomate y {pimiento}', cat:'huevo', t:25, solo:'cena', desp:'comino pimenton ajo', ing:'huevo:165p tomtrit:250v pimiento:120v cebolla:60v pan:100c aceite:8g', pasos:[
    'Sofríe {cebolla#} de {cebolla} y {pimiento#} de {pimiento} con el {aceite} y ajo, 8 min.',
    'Añade {tomtrit#} de tomate triturado, comino y pimentón. Cuece 10 min.',
    'Haz huecos en la salsa y casca {huevo#} de huevo. Tapa y cuece 6 min.',
    'Sirve con {pan#} de {pan} para mojar.']},
  {id:'arroz_tortilla', n:'{arroz} salteado con huevo, {guisantes} y {zanahoria}', cat:'huevo', t:20, tp:1, desp:'jengibre', ing:'huevo:165p edamame:80p arroz:90c guisantes:60v zanahoria:80v salsoja:10v aceite:6g', pasos:[
    'Hierve {arroz#} de {arroz}, 15 min. Escurre y enfría.',
    'Cuaja {huevo#} de huevo batido en una tortilla fina y córtala en tiras.',
    'Saltea {zanahoria#} de {zanahoria}, {guisantes#} de {guisantes} y {edamame#} de edamame con el {aceite} y jengibre, 6 min.',
    'Añade el {arroz}, el huevo y {salsoja#} de {salsoja}. Saltea 3 min.']},
  {id:'garbanzos_feta', n:'Ensalada de garbanzos con {feta}, {pepino} y {tomate}', cat:'legumbre', t:10, tp:1, desp:'limon oregano', ing:'garbanzos:260p feta:50p pepino:120v tomate:150v pan:60c huevo:55v aceite:5g', pasos:[
    'Cuece {huevo#} de huevo, 10 min. Pela y corta.',
    'Mezcla {garbanzos#} de garbanzos escurridos con {pepino#} de {pepino}, {tomate#} de {tomate} y {feta#} de {feta} en dados.',
    'Aliña con el {aceite}, limón y orégano. Añade el huevo y acompaña con {pan#} de {pan}.']},
  {id:'pasta_mozzarella', n:'{pasta} con {berenjena}, tomate y {mozzarella}', cat:'legumbre', t:30, tp:1, desp:'albahaca ajo', ing:'pasta:95c mozzarella:70p lentejas:120p berenjena:150v tomtrit:180v aceite:5g', pasos:[
    'Saltea {berenjena#} de {berenjena} en dados con el {aceite}, 10 min.',
    'Añade {tomtrit#} de tomate triturado, ajo y {lentejas#} de lentejas escurridas. Cuece 10 min.',
    'Cuece {pasta#} de {pasta} en agua con sal, 10 min. Escurre y mezcla con la salsa.',
    'Termina con {mozzarella#} de {mozzarella} y albahaca.']},
  {id:'quesadillas', n:'Quesadillas de alubias, {pimiento} y {mozzarella}', cat:'legumbre', t:15, solo:'cena', desp:'comino pimenton', ing:'trigo:124c alubias:160p mozzarella:75p pimiento:120v tomate:120v aceite:3g', pasos:[
    'Saltea {pimiento#} de {pimiento} con el {aceite}, comino y pimentón, 6 min.',
    'Aplasta {alubias#} de alubias escurridas y mézclalas con el {pimiento}.',
    'Reparte sobre {trigo#} de {trigo} con {mozzarella#} de {mozzarella}. Dobla y dora 2 min por cada lado.',
    'Sirve con {tomate#} de {tomate} en dados.']},
  {id:'tortilla_calabacin', n:'Tortilla de {calabacin} con queso fresco y {pan}', cat:'huevo', t:20, solo:'cena', desp:'vinagre', ing:'huevo:165p calabacin:200v burgos:60p pan:90c ensalada:80v aceite:5g', pasos:[
    'Saltea {calabacin#} de {calabacin} en láminas con el {aceite}, 8 min.',
    'Añade {huevo#} de huevo batido y cuaja, 3 min por cada lado.',
    'Sirve con {burgos#} de {burgos}, {ensalada#} de {ensalada} y {pan#} de {pan}.']},

  /* ---------- Vegetales ---------- */
  {id:'lentejas_verduras', n:'Lentejas estofadas con {patata} y {zanahoria}', cat:'legumbre', t:35, tp:1, fz:1, desp:'laurel pimenton comino', ing:'lentejas:320p patata:180c zanahoria:80v tomtrit:100v cebolla:50v pan:40c aceite:15g', pasos:[
    'Sofríe {cebolla#} de {cebolla} y {zanahoria#} de {zanahoria} picadas con el {aceite}, 8 min.',
    'Añade {tomtrit#} de tomate triturado, pimentón, comino y laurel. Cuece 5 min.',
    'Agrega {patata#} de {patata} en dados y agua hasta cubrir. Cuece 15 min.',
    'Añade {lentejas#} de lentejas escurridas y cuece 5 min. Acompaña con {pan#} de {pan}.']},
  {id:'curry_garbanzos', n:'Curry de garbanzos y {espinacas} con {arroz}', cat:'legumbre', t:25, tp:1, fz:1, desp:'curry ajo jengibre', ing:'garbanzos:260p tofu:80p arroz:65c espinacas:150v tomtrit:120v cebolla:50v coco:60g aceite:3g', pasos:[
    'Hierve {arroz#} de {arroz} con sal, 15 min.',
    'Sofríe {cebolla#} de {cebolla} con el {aceite}, ajo, jengibre y curry, 6 min.',
    'Añade {tomtrit#} de tomate triturado, {coco#} de leche de coco, {garbanzos#} de garbanzos y {tofu#} de tofu en dados. Cuece 10 min.',
    'Agrega {espinacas#} de {espinacas}, 3 min. Sirve con el {arroz}.']},
  {id:'garbanzos_espinacas', n:'Potaje de garbanzos con {espinacas}', cat:'legumbre', t:25, tp:1, fz:1, desp:'ajo comino pimenton', ing:'garbanzos:320p espinacas:180v tomtrit:120v cebolla:60v pan:70c aceite:12g', pasos:[
    'Sofríe {cebolla#} de {cebolla} y ajo con el {aceite}, 7 min.',
    'Añade {tomtrit#} de tomate triturado, comino y pimentón. Cuece 6 min.',
    'Agrega {garbanzos#} de garbanzos escurridos y un vaso de agua. Cuece 8 min.',
    'Echa {espinacas#} de {espinacas}, 3 min. Sirve con {pan#} de {pan}.']},
  {id:'tofu_wok', n:'Wok de tofu con {brocoli} y {arroz}', cat:'legumbre', t:25, tp:1, desp:'ajo jengibre', ing:'tofu:200p arroz:85c brocoli:180v zanahoria:60v salsoja:15v aceite:6g', pasos:[
    'Hierve {arroz#} de {arroz}, 15 min.',
    'Seca {tofu#} de tofu, córtalo en dados y dóralo con el {aceite}, 8 min. Reserva.',
    'Saltea {brocoli#} de {brocoli} y {zanahoria#} de {zanahoria} con ajo y jengibre, 6 min.',
    'Junta todo con {salsoja#} de {salsoja}, 2 min. Sirve con el {arroz}.']},
  {id:'bolonesa_soja', n:'Boloñesa de soja texturizada', cat:'legumbre', t:30, tp:1, fz:1, desp:'ajo oregano', ing:'texturizada:50p pasta:95c tomtrit:200v cebolla:50v zanahoria:60v aceite:15g', pasos:[
    'Cubre {texturizada#} de soja texturizada con agua caliente, 10 min. Escurre.',
    'Sofríe {cebolla#} de {cebolla} y {zanahoria#} de {zanahoria} con el {aceite}, 8 min.',
    'Añade la soja, {tomtrit#} de tomate triturado, ajo y orégano. Cuece 12 min.',
    'Cuece {pasta#} de {pasta} en agua con sal, 10 min. Mezcla con la salsa.']},
  {id:'chili_vegetal', n:'Chili de alubias y {maiz} con {arroz}', cat:'legumbre', t:30, tp:1, fz:1, desp:'comino pimenton ajo', ing:'alubias:280p texturizada:20p arroz:60c tomtrit:180v pimiento:100v maiz:50v aceite:14g', pasos:[
    'Hidrata {texturizada#} de soja texturizada en agua caliente, 10 min. Escurre.',
    'Sofríe {pimiento#} de {pimiento} con el {aceite}, comino, pimentón y ajo, 7 min.',
    'Añade {tomtrit#} de tomate triturado, {alubias#} de alubias, {maiz#} de {maiz} y la soja. Cuece 15 min.',
    'Hierve {arroz#} de {arroz}, 15 min, y sirve junto.']},
  {id:'tempeh_quinoa', n:'Tempeh con {quinoa} y {calabaza} asada', cat:'legumbre', t:35, tp:1, desp:'pimenton limon', ing:'tempeh:140p quinoa:75c calabaza:220v espinacas:60v aceite:6g', pasos:[
    'Enciende el horno a 200 °C. Asa {calabaza#} de {calabaza} en dados con la mitad del {aceite}, 25 min.',
    'Cuece {quinoa#} de {quinoa} en el doble de agua con sal, 15 min.',
    'Dora {tempeh#} de tempeh en láminas con el resto del {aceite} y pimentón, 6 min.',
    'Mezcla con {espinacas#} de {espinacas} y un chorro de limón.']},
  {id:'burrito_alubias', n:'Burritos de alubias, {maiz} y {aguacate}', cat:'legumbre', t:15, solo:'cena', desp:'comino pimenton limon', ing:'trigo:124c alubias:240p maiz:60v pimiento:100v tomate:100v aguacate:70g aceite:3g', pasos:[
    'Saltea {pimiento#} de {pimiento} con el {aceite}, comino y pimentón, 6 min.',
    'Añade {alubias#} de alubias escurridas y {maiz#} de {maiz}. Cocina 4 min.',
    'Calienta {trigo#} de {trigo} y rellena con la mezcla, {tomate#} de {tomate} y {aguacate#} de {aguacate} con limón.']},
  {id:'seitan_patata', n:'Seitán a la plancha con {patata} y {judia}', cat:'legumbre', t:25, solo:'cena', desp:'ajo perejil', ing:'seitan:160p patata:350c judia:180v aceite:18g', pasos:[
    'Cuece {patata#} de {patata} en trozos y {judia#} de {judia} en agua con sal, 18 min. Escurre.',
    'Dora {seitan#} de seitán en láminas con la mitad del {aceite} y ajo, 5 min.',
    'Aliña todo con el resto del {aceite} y perejil.']},
  {id:'tofu_revuelto', n:'Revuelto de tofu con {tomate} y tostadas', cat:'legumbre', t:15, solo:'cena', desp:'curcuma ajo', ing:'tofu:200p pan:110c tomate:150v espinacas:80v aguacate:35g aceite:3g', pasos:[
    'Desmenuza {tofu#} de tofu y saltéalo con el {aceite}, ajo y cúrcuma, 6 min.',
    'Añade {tomate#} de {tomate} en dados y {espinacas#} de {espinacas}. Cocina 4 min.',
    'Sirve sobre {pan#} de {pan} tostado con {aguacate#} de {aguacate}.']},
  {id:'alubias_tostada', n:'Alubias al tomate con {pan} tostado y {espinacas}', cat:'legumbre', t:15, solo:'cena', desp:'ajo pimenton', ing:'alubias:280p tomtrit:180v pan:80c espinacas:100v aceite:14g', pasos:[
    'Sofríe ajo y pimentón con la mitad del {aceite}, 1 min. Añade {tomtrit#} de tomate triturado y cuece 7 min.',
    'Agrega {alubias#} de alubias escurridas y {espinacas#} de {espinacas}. Cuece 5 min.',
    'Sirve sobre {pan#} de {pan} tostado con el resto del {aceite}.']},
  {id:'bol_hummus', n:'Bol de {quinoa} con hummus y {calabacin}', cat:'legumbre', t:20, solo:'cena', desp:'limon comino', ing:'quinoa:55c garbanzos:180p hummus:60g calabacin:180v tomate:120v aceite:3g', pasos:[
    'Cuece {quinoa#} de {quinoa} en el doble de agua con sal, 15 min.',
    'Saltea {calabacin#} de {calabacin} y {garbanzos#} de garbanzos con el {aceite} y comino, 8 min.',
    'Monta el bol con {hummus#} de hummus, {tomate#} de {tomate} y limón.']},
  {id:'pasta_guisantes', n:'{pasta} con {guisantes}, alubias y {calabacin}', cat:'legumbre', t:20, tp:1, desp:'ajo albahaca limon', ing:'pasta:75c guisantes:120p alubias:180p calabacin:150v aceite:18g', pasos:[
    'Cuece {pasta#} de {pasta} en agua con sal, 10 min. Echa {guisantes#} de {guisantes} los últimos 3 min.',
    'Saltea {calabacin#} de {calabacin} con ajo y la mitad del {aceite}, 7 min. Añade {alubias#} de alubias, 3 min.',
    'Mezcla todo con el resto del {aceite}, albahaca y limón.']},
  {id:'patata_garbanzos', n:'{patata} asada con garbanzos especiados', cat:'legumbre', t:40, solo:'cena', desp:'comino pimenton limon', ing:'patata:300c garbanzos:260p ensalada:120v tomate:100v aceite:15g', pasos:[
    'Enciende el horno a 210 °C. Asa {patata#} de {patata} en dados con la mitad del {aceite}, 20 min.',
    'Añade {garbanzos#} de garbanzos secos con papel, comino y pimentón. Hornea 15 min más.',
    'Sirve sobre {ensalada#} de {ensalada} y {tomate#} de {tomate} con el resto del {aceite} y limón.']}
];

export const DESAYUNOS = [
  {id:'d_avena_huevo', n:'{avena} con {leche} y huevos', cat:'desayuno', t:10, desp:'canela', ing:'avena:80c leche:250v huevo:110p', pasos:['Calienta {leche#} de {leche} con {avena#} de {avena} y canela, 5 min.','Haz {huevo#} de huevo a la plancha o cocido.']},
  {id:'d_avena_skyr', n:'{avena} con {skyr}, {rojos} y {nueces}', cat:'desayuno', t:5, noche:1, desp:'canela', ing:'avena:70c skyr:200p leche:100v rojos:100v nueces:15g', pasos:['La noche antes, mezcla {avena#} de {avena}, {skyr#} de {skyr} y {leche#} de {leche} en un bote y déjalo en la nevera.','Por la mañana, añade {rojos#} de {rojos} y {nueces#} de {nueces}.']},
  {id:'d_avena_platano', n:'{avena} con {platano} y {cacahuete}', cat:'desayuno', t:8, desp:'canela', ing:'avena:75c leche:300p platano:120v cacahuete:20g', pasos:['Calienta {leche#} de {leche} con {avena#} de {avena} y canela, 5 min.','Sirve con {platano#} de {platano} y {cacahuete#} de {cacahuete}.']},
  {id:'d_tostada_huevo', n:'Tostadas con huevo y {aguacate}', cat:'desayuno', t:10, desp:'limon', ing:'pan:100c huevo:110p aguacate:70g tomate:80v', pasos:['Tuesta {pan#} de {pan} y úntalo con {aguacate#} de {aguacate} y limón.','Pon encima {tomate#} de {tomate} y {huevo#} de huevo a la plancha.']},
  {id:'d_tostada_queso', n:'Tostadas con {tomate}, queso fresco y {naranja}', cat:'desayuno', t:5, desp:'oregano', ing:'pan:110c burgos:90p tomate:100v aceite:5g naranja:180v', pasos:['Tuesta {pan#} de {pan} con {tomate#} de {tomate} y el {aceite}.','Añade {burgos#} de {burgos} y orégano. Acompaña con {naranja#} de {naranja}.']},
  {id:'d_yogur', n:'Bol de {skyr} con {avena}, {kiwi} y {almendras}', cat:'desayuno', t:5, desp:'canela', ing:'skyr:250p avena:55c kiwi:160v almendras:20g miel:10v', pasos:['Mezcla {skyr#} de {skyr} con {avena#} de {avena} y {miel#} de {miel}.','Añade {kiwi#} de {kiwi} y {almendras#} de {almendras}.']},
  {id:'d_tortilla', n:'Tortilla francesa, {pan} y {manzana}', cat:'desayuno', t:8, desp:'perejil', ing:'huevo:165p pan:80c tomate:80v manzana:180v aceite:5g', pasos:['Bate {huevo#} de huevo y cuaja la tortilla con el {aceite}.','Tuesta {pan#} de {pan} con {tomate#} de {tomate}. Acompaña con {manzana#} de {manzana}.']},
  {id:'d_batido', n:'Batido de {platano}, {avena} y {whey}', cat:'desayuno', t:5, polvo:1, desp:'canela', ing:'whey:30p leche:300v platano:120v avena:50c cacahuete:15g', pasos:['Bate {leche#} de {leche}, {platano#} de {platano}, {avena#} de {avena}, {whey#} de {whey} y {cacahuete#} de {cacahuete}.']},
  {id:'d_tofu', n:'Tostadas con revuelto de tofu y {tomate}', cat:'desayuno', t:10, desp:'curcuma', ing:'tofu:140p pan:90c tomate:100v aceite:5g naranja:180v', pasos:['Desmenuza {tofu#} de tofu y saltéalo con el {aceite} y cúrcuma, 5 min.','Sirve sobre {pan#} de {pan} tostado con {tomate#} de {tomate}. Acompaña con {naranja#} de {naranja}.']},
  {id:'d_hummus', n:'Tostadas con hummus y {tomate}', cat:'desayuno', t:5, desp:'comino', ing:'pan:110c hummus:70p tomate:120v manzana:180v', pasos:['Tuesta {pan#} de {pan} y úntalo con {hummus#} de hummus.','Añade {tomate#} de {tomate} y comino. Acompaña con {manzana#} de {manzana}.']},
  {id:'d_gachas_pro', n:'{avena} con {provegetal} y {rojos}', cat:'desayuno', t:8, polvo:1, desp:'canela', ing:'avena:70c provegetal:25p leche:250v rojos:100v semillas:15g', pasos:['Calienta {leche#} de {leche} con {avena#} de {avena}, 5 min.','Fuera del fuego, mezcla {provegetal#} de proteína en polvo. Añade {rojos#} de {rojos} y {semillas#} de {semillas}.']},
  {id:'d_quinoa', n:'{quinoa} cremosa con {pera} y {semillas}', cat:'desayuno', t:20, desp:'canela', ing:'quinoa:60c leche:300p pera:170v semillas:20g', pasos:['Lava {quinoa#} de {quinoa} y cuécela en agua, 12 min. Escurre.','Añade {leche#} de {leche} y canela. Cuece 5 min.','Sirve con {pera#} de {pera} y {semillas#} de {semillas}.']}
];

export const TENTEMPIES = [
  {id:'s_skyr_manzana', n:'{skyr} con {manzana} y {nueces}', cat:'lacteo', t:3, ing:'skyr:180p manzana:180v nueces:20g', pasos:['Sirve {skyr#} de {skyr} con {manzana#} de {manzana} en trozos y {nueces#} de {nueces}.']},
  {id:'s_fresco_platano', n:'{fresco} con {platano} y {almendras}', cat:'lacteo', t:3, ing:'fresco:200p platano:120v almendras:15g', pasos:['Mezcla {fresco#} de {fresco} con {platano#} de {platano} y {almendras#} de {almendras}.']},
  {id:'s_tostada_cacahuete', n:'Tostada de {cacahuete} y {platano}', cat:'fruta', t:3, ing:'pan:60c cacahuete:20g platano:120v leche:200p', pasos:['Tuesta {pan#} de {pan} y úntalo con {cacahuete#} de {cacahuete}.','Añade {platano#} de {platano}. Acompaña con {leche#} de {leche}.']},
  {id:'s_minibocata', n:'Mini bocadillo de pavo y {tomate}', cat:'ave', t:8, ing:'pan:70c pavo:60p tomate:60v aceite:5g', pasos:['Haz {pavo#} de {pavo} en filete fino a la plancha, 4 min. Puedes dejarlo hecho la noche antes.','Monta el bocadillo con {pan#} de {pan}, {tomate#} de {tomate} y el {aceite}.']},
  {id:'s_huevos_fruta', n:'Huevos duros con {naranja}', cat:'huevo', t:12, ing:'huevo:110p naranja:180v almendras:10g', pasos:['Cuece {huevo#} de huevo, 10 min.','Acompaña con {naranja#} de {naranja} y {almendras#} de {almendras}.']},
  {id:'s_hummus', n:'Hummus con {zanahoria} y {pan}', cat:'legumbre', t:5, ing:'hummus:80p zanahoria:120v pan:50c', pasos:['Corta {zanahoria#} de {zanahoria} en bastones.','Moja en {hummus#} de hummus con {pan#} de {pan}.']},
  {id:'s_edamame', n:'Edamame con {pera}', cat:'legumbre', t:6, ing:'edamame:150p pera:170v almendras:10g', pasos:['Cuece {edamame#} de edamame, 4 min, y ponle sal.','Acompaña con {pera#} de {pera} y {almendras#} de {almendras}.']},
  {id:'s_batido', n:'Batido de {whey} y {platano}', cat:'lacteo', t:3, polvo:1, ing:'whey:25p leche:250v platano:120v', pasos:['Bate {whey#} de {whey} con {leche#} de {leche} y {platano#} de {platano}.']},
  {id:'s_yogur_kiwi', n:'{griego} con {kiwi} y {avena}', cat:'lacteo', t:3, ing:'griego:180p kiwi:160v avena:25c', pasos:['Mezcla {griego#} de {griego} con {avena#} de {avena} y {kiwi#} de {kiwi}.']},
  {id:'s_fruta_frutos', n:'{manzana} con {almendras}', cat:'fruta', t:1, ing:'manzana:180v almendras:30g', pasos:['Lava {manzana#} de {manzana} y acompáñala con {almendras#} de {almendras}.']},
  {id:'s_tostada_tomate', n:'Tostada con {tomate} y queso fresco', cat:'lacteo', t:4, ing:'pan:60c burgos:60p tomate:80v aceite:3g', pasos:['Tuesta {pan#} de {pan}.','Añade {tomate#} de {tomate}, {burgos#} de {burgos} y el {aceite}.']},
  {id:'s_garbanzos', n:'Garbanzos crujientes con {naranja}', cat:'legumbre', t:20, ing:'garbanzos:120p aceite:5g naranja:180v', pasos:['Saltea {garbanzos#} de garbanzos bien secos con el {aceite} y pimentón, 12 min.','Acompaña con {naranja#} de {naranja}.']}
];

/* Fruta antes de entrenar a primera hora */
export const PRE = {id:'pre', n:'{platano} antes de entrenar', cat:'fruta', t:1, fijo:1, ing:'platano:120v', pasos:['Come {platano#} de {platano} unos 15 minutos antes de empezar.']};

/* Básicos de despensa: [castellano, catalán] */
export const DESPENSA = {
  ajo:['ajo','all'], limon:['limón','llimona'], comino:['comino','comí'], curry:['curry','curri'], pimenton:['pimentón','pebre vermell'], oregano:['orégano','orenga'], perejil:['perejil','julivert'],
  canela:['canela','canyella'], laurel:['laurel','llorer'], vinagre:['vinagre','vinagre'], albahaca:['albahaca','alfàbrega'], eneldo:['eneldo','anet'], jengibre:['jengibre','gingebre'], curcuma:['cúrcuma','cúrcuma']
};

/* Alérgenos de los básicos de despensa: si alguien los tiene, la receta que los usa no sale. */
export const DESPENSA_ALERGIA = {curry:['mostaza','apio'], vinagre:['sulfitos']};

export const RECETAS = {};
for (const [tipo, lista] of [['principal', PRINCIPALES], ['desayuno', DESAYUNOS], ['tentempie', TENTEMPIES], ['pre', [PRE]]])
  for (const r of lista){
    RECETAS[r.id] = {...r, tipo, desp: r.desp ? r.desp.split(' ') : [],
      ing: r.ing.split(' ').map(x => { const m = x.match(/^([a-z_]+):(\d+)([pcgv])$/); if (!m) throw new Error(`Ingrediente mal escrito en ${r.id}: ${x}`); return {id:m[1], q:+m[2], papel:m[3]}; })};
  }
