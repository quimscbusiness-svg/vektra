/* =====================================================================
   Alimentos. Valores por 100 g en crudo (o escurrido, si es de bote):
   [castellano, catalán, kcal, proteína, grasa, hidratos, grupo, etiquetas, opciones]
   Son valores medios de tablas de composición: aproximados, no de una marca.

   grupo:  prot · hid · fyv · lac · gra · pesc (pescadería, va aparte) · desp (despensa)
   etiquetas: los 14 alérgenos de declaración obligatoria en la UE (gluten, leche, huevo, pescado, marisco = crustáceos y moluscos,
              frutos, cacahuete, soja, sesamo, apio, mostaza, sulfitos, altramuz). Ante la duda, se etiqueta.
              lactosa (tiene versión sin lactosa) y origen (carne, cerdo, ternera, ave, miel)
   opciones: ojo alérgenos que muchas marcas añaden: no lo quita del menú, pero avisa de mirar la etiqueta
             u  gramos comestibles por unidad · un/uns  nombre de la unidad · paso  salto al ajustar
             pack [gramos, envase es, envase ca] · dura  dura varias semanas · eur  precio aproximado por kg
             ml  se mide en mililitros
   ===================================================================== */
const F = {
  /* ---- Proteínas ---- */
  pollo:['Pechuga de pollo','Pit de pollastre',110,23,1.9,0,'prot','carne ave',{eur:8.5}],
  muslo:['Contramuslo de pollo deshuesado','Contracuixa de pollastre desossada',145,19,7.7,0,'prot','carne ave',{eur:7.5}],
  pavo:['Pechuga de pavo','Pit de gall dindi',107,24,1.2,0,'prot','carne ave',{eur:9.5,ojo:'leche soja'}],
  picada:['Carne picada de ternera','Carn picada de vedella',200,18.5,14,0,'prot','carne ternera',{eur:11,ojo:'sulfitos soja gluten'}],
  filete:['Filetes de ternera','Bistecs de vedella',125,21.5,4.2,0,'prot','carne ternera',{eur:15}],
  lomo:['Lomo de cerdo','Llom de porc',143,21,6.5,0,'prot','carne cerdo',{eur:7.5}],
  huevo:['Huevos','Ous',143,12.6,9.5,0.7,'prot','huevo',{u:55,un:'huevo',uns:'huevos',max:4,docena:1,eur:3.6}],
  atun:['Atún al natural','Tonyina al natural',105,24,0.8,0,'prot','pescado',{u:56,un:'lata',uns:'latas',max:3,lata:1,eur:17,ojo:'soja'}],
  sardinas:['Sardinas en aceite de oliva','Sardines en oli d’oliva',208,24.6,12,0,'prot','pescado',{u:85,un:'lata',uns:'latas',max:2,lata:1,eur:14}],
  tofu:['Tofu firme','Tofu ferm',140,15,8.5,1.5,'prot','soja',{eur:8}],
  tempeh:['Tempeh','Tempeh',190,19,11,8,'prot','soja',{eur:14}],
  seitan:['Seitán','Seitan',130,24,1.8,4,'prot','gluten soja',{eur:12,ojo:'mostaza apio'}],
  texturizada:['Soja texturizada','Soja texturitzada',340,50,1.5,31,'prot','soja',{paso:5,pack:[250,'bolsa','bossa'],dura:1,eur:9,ojo:'gluten'}],
  edamame:['Edamame pelado congelado','Edamame pelat congelat',122,11.5,5.2,7.5,'prot','soja',{eur:9}],
  lentejas:['Lentejas cocidas','Llenties cuites',89,8.2,0.4,10.7,'prot','',{pack:[400,'bote','pot'],eur:2.6,ojo:'sulfitos gluten'}],
  garbanzos:['Garbanzos cocidos','Cigrons cuits',114,7.3,2.4,12.5,'prot','',{pack:[400,'bote','pot'],eur:2.6,ojo:'sulfitos'}],
  alubias:['Alubias cocidas','Mongetes cuites',96,7.2,0.5,12.5,'prot','',{pack:[400,'bote','pot'],eur:2.6,ojo:'sulfitos'}],
  whey:['Proteína en polvo (suero)','Proteïna en pols (sèrum)',385,78,6,7,'prot','leche lactosa',{paso:5,pack:[1000,'bote','pot'],dura:1,eur:26,ojo:'soja gluten'}],
  provegetal:['Proteína de guisante en polvo','Proteïna de pèsol en pols',378,75,6,6,'prot','',{paso:5,pack:[1000,'bote','pot'],dura:1,eur:26,ojo:'soja gluten leche altramuz'}],

  /* ---- Pescadería ---- */
  salmon:['Salmón','Salmó',208,20.4,13.4,0,'pesc','pescado',{eur:19}],
  merluza:['Merluza','Lluç',89,17.3,2.6,0,'pesc','pescado',{eur:14}],
  bacalao:['Bacalao fresco','Bacallà fresc',82,18,0.7,0,'pesc','pescado',{eur:16}],
  gambas:['Gambas peladas','Gambes pelades',85,18,1,0.5,'pesc','marisco sulfitos',{eur:17}],

  /* ---- Lácteos y bebidas ---- */
  leche:['Leche semidesnatada','Llet semidesnatada',46,3.2,1.6,4.7,'lac','leche lactosa',{ml:1,paso:50,pack:[1000,'litro','litre'],eur:1}],
  bsoja:['Bebida de soja','Beguda de soja',42,3.4,2,2.4,'lac','soja',{ml:1,paso:50,pack:[1000,'litro','litre'],eur:1.3}],
  bavena:['Bebida de avena','Beguda de civada',46,0.8,1.2,8,'lac','gluten',{ml:1,paso:50,pack:[1000,'litro','litre'],eur:1.5}],
  barroz:['Bebida de arroz','Beguda d’arròs',50,0.2,1,10,'lac','',{ml:1,paso:50,pack:[1000,'litro','litre'],eur:1.6,ojo:'gluten frutos'}],
  skyr:['Skyr natural','Skyr natural',63,11,0.2,4,'lac','leche lactosa',{paso:25,pack:[450,'envase','envàs'],eur:4.5}],
  griego:['Yogur griego natural','Iogurt grec natural',115,5,9,3.8,'lac','leche lactosa',{paso:25,pack:[500,'envase','envàs'],eur:3.6}],
  ysoja:['Yogur de soja natural','Iogurt de soja natural',52,4.2,2.4,2.8,'lac','soja',{paso:25,pack:[500,'envase','envàs'],eur:3.8}],
  ycoco:['Yogur de coco natural','Iogurt de coco natural',95,1,7,6,'lac','',{paso:25,pack:[400,'envase','envàs'],eur:6,ojo:'soja frutos'}],
  fresco:['Queso fresco batido 0 %','Formatge fresc batut 0 %',46,8,0.2,3.6,'lac','leche lactosa',{paso:25,pack:[500,'envase','envàs'],eur:3}],
  burgos:['Queso fresco tipo Burgos','Formatge fresc tipus Burgos',174,11.5,13,2.8,'lac','leche lactosa',{paso:10,pack:[250,'envase','envàs'],eur:8}],
  mozzarella:['Mozzarella fresca','Mozzarella fresca',250,18,19,1.8,'lac','leche lactosa',{paso:10,pack:[125,'bola','bola'],eur:9}],
  feta:['Queso feta','Formatge feta',264,15,22,2,'lac','leche lactosa',{paso:10,pack:[200,'envase','envàs'],eur:11}],

  /* ---- Hidratos ---- */
  avena:['Copos de avena','Flocs de civada',372,13,7,59,'hid','gluten',{pack:[500,'paquete','paquet'],eur:2.4}],
  sarraceno:['Copos de trigo sarraceno','Flocs de fajol',345,12.5,3,68,'hid','',{pack:[500,'paquete','paquet'],eur:7,ojo:'gluten'}],
  arroz:['Arroz','Arròs',354,7,0.6,79,'hid','',{pack:[1000,'paquete','paquet'],dura:1,eur:1.7}],
  pasta:['Pasta','Pasta',357,12.5,1.5,70,'hid','gluten',{pack:[500,'paquete','paquet'],eur:1.9,ojo:'huevo soja'}],
  pasta_sg:['Pasta sin gluten','Pasta sense gluten',355,6.5,1.5,78,'hid','altramuz',{pack:[500,'paquete','paquet'],eur:4,ojo:'huevo soja'}],
  cuscus:['Cuscús','Cuscús',360,12.5,1.2,72,'hid','gluten',{pack:[500,'paquete','paquet'],eur:3}],
  quinoa:['Quinoa','Quinoa',368,14,6,57,'hid','',{pack:[400,'paquete','paquet'],eur:8,ojo:'gluten'}],
  pan:['Pan integral','Pa integral',245,9.5,3,41,'hid','gluten',{paso:20,eur:4,ojo:'leche soja sesamo altramuz frutos'}],
  pan_sg:['Pan sin gluten','Pa sense gluten',250,4,5,45,'hid','altramuz',{paso:20,eur:11,ojo:'huevo leche soja sesamo'}],
  trigo:['Tortillas de trigo','Tortitas de blat',305,8,7,50,'hid','gluten',{u:62,un:'tortilla',uns:'tortillas',max:4,pack:[372,'paquete de 6','paquet de 6'],eur:6}],
  maiz_t:['Tortillas de maíz','Tortitas de blat de moro',220,5.7,2.9,44,'hid','',{u:28,un:'tortilla',uns:'tortillas',max:8,pack:[280,'paquete de 10','paquet de 10'],eur:8,ojo:'gluten'}],
  patata:['Patatas','Patates',77,2,0.1,17,'hid','',{paso:20,eur:1.5}],
  boniato:['Boniatos','Moniatos',86,1.6,0.1,20,'hid','',{paso:20,eur:2.3}],

  /* ---- Fruta y verdura ---- */
  verdura:['Verdura para saltear (congelada)','Verdura per saltejar (congelada)',35,1.5,0.3,5,'fyv','apio',{eur:3}],
  ensalada:['Ensalada variada','Amanida variada',17,1.2,0.2,2.5,'fyv','',{eur:6}],
  tomate:['Tomates','Tomàquets',18,0.9,0.2,3.5,'fyv','',{eur:2.6}],
  tomtrit:['Tomate triturado','Tomàquet triturat',25,1.3,0.2,4,'fyv','',{pack:[400,'bote','pot'],eur:2.2}],
  cebolla:['Cebollas','Cebes',40,1.1,0.1,8,'fyv','',{eur:1.8}],
  pimiento:['Pimientos','Pebrots',26,1,0.3,4.6,'fyv','',{eur:2.9}],
  calabacin:['Calabacín','Carbassó',17,1.2,0.3,2,'fyv','',{eur:2.2}],
  berenjena:['Berenjena','Albergínia',25,1,0.2,3.5,'fyv','',{eur:2.2}],
  brocoli:['Brócoli','Bròquil',34,2.8,0.4,4,'fyv','',{eur:2.6}],
  espinacas:['Espinacas','Espinacs',23,2.9,0.4,1.5,'fyv','',{eur:5}],
  zanahoria:['Zanahorias','Pastanagues',41,0.9,0.2,7,'fyv','',{eur:1.3}],
  champis:['Champiñones','Xampinyons',22,3.1,0.3,1,'fyv','',{eur:5}],
  judia:['Judía verde','Mongeta tendra',31,1.8,0.2,4,'fyv','',{eur:3.6}],
  calabaza:['Calabaza','Carbassa',26,1,0.1,5.5,'fyv','',{eur:1.8}],
  guisantes:['Guisantes congelados','Pèsols congelats',76,5.4,0.6,9.5,'fyv','',{eur:3}],
  maiz:['Maíz dulce','Blat de moro dolç',86,3,1.3,15,'fyv','',{pack:[140,'lata','llauna'],eur:5}],
  pepino:['Pepino','Cogombre',13,0.7,0.1,2,'fyv','',{eur:2}],
  aguacate:['Aguacate','Alvocat',160,2,14.7,2,'fyv','',{u:140,un:'aguacate',uns:'aguacates',media:1,eur:8}],
  platano:['Plátanos','Plàtans',95,1,0.2,20,'fyv','',{u:120,un:'plátano',uns:'plátanos',max:2,eur:2.4}],
  manzana:['Manzanas','Pomes',52,0.3,0.2,12,'fyv','',{u:180,un:'manzana',uns:'manzanas',max:2,eur:2.2}],
  pera:['Peras','Peres',57,0.4,0.2,12.5,'fyv','',{u:170,un:'pera',uns:'peras',max:2,eur:2.4}],
  naranja:['Naranjas','Taronges',47,0.9,0.2,9.5,'fyv','',{u:180,un:'naranja',uns:'naranjas',max:2,eur:1.6}],
  kiwi:['Kiwis','Kiwis',61,1.1,0.5,11,'fyv','',{u:80,un:'kiwi',uns:'kiwis',max:3,eur:4}],
  rojos:['Frutos rojos congelados','Fruits vermells congelats',45,1,0.3,8,'fyv','',{eur:7.5}],
  datiles:['Dátiles','Dàtils',290,2.5,0.4,66,'fyv','sulfitos',{u:8,un:'dátil',uns:'dátiles',max:6,eur:8}],

  /* ---- Grasas y frutos secos ---- */
  aceite:['Aceite de oliva virgen extra','Oli d’oliva verge extra',824,0,91.6,0,'gra','',{ml:1,paso:5,pack:[1000,'litro','litre'],dura:1,eur:6}],
  nueces:['Nueces','Nous',654,15.2,65.2,7,'gra','frutos',{paso:5,pack:[200,'bolsa','bossa'],dura:1,eur:13}],
  almendras:['Almendras','Ametlles',600,21,51,8,'gra','frutos',{paso:5,pack:[200,'bolsa','bossa'],dura:1,eur:12}],
  semillas:['Pipas de calabaza','Pipes de carbassa',575,27,48,9,'gra','',{paso:5,pack:[200,'bolsa','bossa'],dura:1,eur:11,ojo:'frutos cacahuete sesamo'}],
  cacahuete:['Crema de cacahuete 100 %','Crema de cacauet 100 %',615,26,50,13,'gra','cacahuete',{paso:5,pack:[350,'bote','pot'],dura:1,eur:9,ojo:'frutos sesamo'}],
  calmendra:['Crema de almendra 100 %','Crema d’ametlla 100 %',620,21,54,9,'gra','frutos',{paso:5,pack:[300,'bote','pot'],dura:1,eur:18,ojo:'cacahuete sesamo'}],
  tahini:['Tahini (crema de sésamo)','Tahina (crema de sèsam)',610,18,54,12,'gra','sesamo',{paso:5,pack:[300,'bote','pot'],dura:1,eur:13,ojo:'frutos cacahuete'}],
  hummus:['Hummus','Hummus',245,7.5,17.5,11.5,'gra','sesamo',{pack:[240,'envase','envàs'],eur:8,ojo:'sulfitos leche'}],
  coco:['Leche de coco','Llet de coco',180,1.7,18,2.6,'gra','sulfitos',{ml:1,pack:[400,'lata','llauna'],eur:5}],
  miel:['Miel','Mel',310,0.4,0,76,'desp','miel',{paso:5,pack:[500,'bote','pot'],dura:1,eur:10}],
  salsoja:['Salsa de soja','Salsa de soja',60,8,0,6,'desp','soja gluten',{ml:1,paso:5,pack:[150,'botella','ampolla'],dura:1,eur:14}],
  tamari:['Tamari sin gluten','Tamari sense gluten',62,9,0,6,'desp','soja',{ml:1,paso:5,pack:[150,'botella','ampolla'],dura:1,eur:22}]
};
export const ALIMENTOS = {};
for (const [id, [es, ca, kcal, p, g, hc, grupo, tags, o]] of Object.entries(F))
  ALIMENTOS[id] = {id, es, ca, kcal, p, g, hc, grupo, tags: tags ? tags.split(' ') : [], ...o, ojo: o.ojo ? o.ojo.split(' ') : []};

/* Nombre corto en minúsculas para los nombres de los platos y los pasos: {avena} → «avena» */
export const CORTO = {
  pollo:'pollo', muslo:'contramuslo de pollo', pavo:'pavo', picada:'ternera picada', filete:'ternera', lomo:'lomo', huevo:'huevos', atun:'atún', sardinas:'sardinas',
  tofu:'tofu', tempeh:'tempeh', seitan:'seitán', texturizada:'soja texturizada', edamame:'edamame', lentejas:'lentejas', garbanzos:'garbanzos', alubias:'alubias',
  whey:'proteína en polvo', provegetal:'proteína de guisante', salmon:'salmón', merluza:'merluza', bacalao:'bacalao', gambas:'gambas',
  leche:'leche', bsoja:'bebida de soja', bavena:'bebida de avena', barroz:'bebida de arroz', skyr:'skyr', griego:'yogur griego', ysoja:'yogur de soja', ycoco:'yogur de coco',
  fresco:'queso batido', burgos:'queso fresco', mozzarella:'mozzarella', feta:'feta', avena:'avena', sarraceno:'trigo sarraceno', arroz:'arroz', pasta:'pasta', pasta_sg:'pasta sin gluten',
  cuscus:'cuscús', quinoa:'quinoa', pan:'pan', pan_sg:'pan sin gluten', trigo:'tortillas de trigo', maiz_t:'tortillas de maíz', patata:'patata', boniato:'boniato',
  verdura:'verduras', ensalada:'ensalada', tomate:'tomate', tomtrit:'tomate', cebolla:'cebolla', pimiento:'pimiento', calabacin:'calabacín', berenjena:'berenjena', brocoli:'brócoli',
  espinacas:'espinacas', zanahoria:'zanahoria', champis:'champiñones', judia:'judía verde', calabaza:'calabaza', guisantes:'guisantes', maiz:'maíz', pepino:'pepino', aguacate:'aguacate',
  platano:'plátano', manzana:'manzana', pera:'pera', naranja:'naranja', kiwi:'kiwi', rojos:'frutos rojos', datiles:'dátiles', aceite:'aceite', nueces:'nueces', almendras:'almendras',
  semillas:'pipas de calabaza', cacahuete:'crema de cacahuete', calmendra:'crema de almendra', tahini:'tahini', hummus:'hummus', coco:'leche de coco', miel:'miel', salsoja:'salsa de soja', tamari:'tamari'
};

/* Si un alimento no se puede (alergia, dieta) o no gusta, se prueba con el siguiente de la cadena.
   Las proteínas principales no se sustituyen: para eso hay otros platos. */
export const CAMBIOS = {
  leche:['bsoja','bavena','barroz'], skyr:['ysoja','ycoco'], griego:['ysoja','ycoco'], fresco:['ysoja','ycoco'],
  avena:['sarraceno'], pan:['pan_sg'], pasta:['pasta_sg'], trigo:['maiz_t'], cuscus:['quinoa','arroz'], arroz:['quinoa'], quinoa:['arroz'],
  patata:['boniato'], boniato:['patata'],
  whey:['provegetal'], muslo:['pollo','pavo'],
  nueces:['almendras','semillas'], almendras:['nueces','semillas'], semillas:['almendras','nueces'],
  cacahuete:['calmendra','tahini'], calmendra:['cacahuete','tahini'],
  salsoja:['tamari'], miel:['datiles'], datiles:['miel','platano'],
  brocoli:['judia','calabacin','zanahoria'], judia:['brocoli','calabacin','zanahoria'], calabacin:['berenjena','pimiento','zanahoria'], berenjena:['calabacin','pimiento'],
  pimiento:['calabacin','zanahoria','judia'], espinacas:['judia','calabacin','brocoli'], champis:['calabacin','pimiento'], calabaza:['zanahoria','calabacin'], zanahoria:['calabaza','calabacin'],
  guisantes:['judia','maiz'], maiz:['guisantes','pimiento'], pepino:['tomate','zanahoria'], tomate:['pepino','zanahoria'], verdura:['calabacin','judia'], ensalada:['pepino','tomate'],
  cebolla:['pimiento','zanahoria'], aguacate:[], hummus:[],
  platano:['pera','manzana','naranja'], manzana:['pera','platano','naranja'], pera:['manzana','platano','naranja'], naranja:['kiwi','manzana','pera'], kiwi:['naranja','pera','manzana'], rojos:['kiwi','naranja','pera']
};

export const GRUPOS = {
  prot:['PROTEÍNAS','PROTEÏNES'], hid:['HIDRATOS','HIDRATS'], fyv:['FRUTA Y VERDURA','FRUITA I VERDURA'], lac:['LÁCTEOS Y BEBIDAS','LÀCTICS I BEGUDES'],
  gra:['ACEITE, FRUTOS SECOS Y CREMAS','OLI, FRUITS SECS I CREMES'], desp:['DESPENSA','REBOST'], pesc:['PESCADERÍA','PEIXATERIA']
};

/* Dietas y alergias que se preguntan en el cuestionario → etiquetas que quedan fuera */
export const DIETAS = {
  omnivora:{t:'Como de todo', s:'Carne, pescado, huevos y lácteos', fuera:[]},
  sincerdo:{t:'Sin cerdo', s:'Todo lo demás, sí', fuera:['cerdo']},
  pescetariana:{t:'Pescetariana', s:'Pescado, huevos y lácteos, sin carne', fuera:['carne']},
  vegetariana:{t:'Vegetariana', s:'Huevos y lácteos, sin carne ni pescado', fuera:['carne','pescado','marisco']},
  vegana:{t:'Vegana', s:'Solo de origen vegetal', fuera:['carne','pescado','marisco','huevo','leche','miel']}
};
/* Nombre en catalán, para el mensaje de la compra */
export const ALERGIAS_CA = {gluten:'gluten', lactosa:'lactosa', leche:'llet', huevo:'ou', pescado:'peix', marisco:'marisc', frutos:'fruits secs', cacahuete:'cacauet', soja:'soja', sesamo:'sèsam', apio:'api', mostaza:'mostassa', sulfitos:'sulfits', altramuz:'tramussos'};
export const ALERGIAS = {
  gluten:'Gluten', lactosa:'Lactosa (intolerancia)', leche:'Leche (alergia)', huevo:'Huevo', pescado:'Pescado', marisco:'Marisco',
  frutos:'Frutos secos', cacahuete:'Cacahuete', soja:'Soja', sesamo:'Sésamo', apio:'Apio', mostaza:'Mostaza', sulfitos:'Sulfitos', altramuz:'Altramuces'
};
/* Alimentos que se ofrecen de entrada en «No me gusta» (se puede buscar cualquier otro) */
export const POCO_QUERIDOS = ['brocoli','champis','berenjena','espinacas','calabacin','pimiento','guisantes','judia','calabaza','cebolla','aguacate','tomate','lentejas','garbanzos','alubias','atun','sardinas','salmon','tofu','platano','kiwi','rojos','skyr','cacahuete'];
