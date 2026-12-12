# Fluye · Siguientes encargos para Codex

Dos mensajes para pegar en el mismo chat de Codex. Úsalos en orden: primero el 1 y, cuando termine sus tandas, el 2.

---

## Mensaje 1 · Primero arreglar las 12 mascotas originales (antes del unicornio)

```text
Revisé la tanda 2 (dragón) y quedó muy bien: las 61 piezas están redibujadas en las 8 poses, con capas ink- propias, y ya está integrada en la app. Gracias.

Cambio de orden: NO sigas con la tanda 3 (unicornio) todavía. Antes quiero arreglar las 12 mascotas originales, que son las que usamos todos los días. Haz, en este orden, las tandas 6, 7 y 8 de docs/ux/CODEX-FASE3-REGENERACION.md, con la misma regla principal (redibujar la mascota con la pieza puesta, nunca pegar la pieza) y el mismo formato de entrega que la tanda 2 (manifest.json con poses[<id>][<estado>], whole/lower/top/front/fabric/ink/inkPet/inkWithHat/badges/feet/fit, capas ink-<pieza> para cara y cabello, PNG RGBA 1024 × 1024, pies en y = 964):

- Tanda 6: colección navideña en las 12 originales (ajolote, buho, castor, ciervo, conejo, gato, nutria, oso, panda, panda-rojo, perro, zorro): pijama-navidad, bufanda-luces, gorro-reno, lentes-estrella, mono-regalo y diadema-copos × 8 poses. Los pines pin-baston y pin-galleta no se generan.
- Tanda 7: mangas. Revisa las 13 prendas de cuerpo en las 12 originales y las 8 poses, y regenera solo las que tengan manga doble, brazo y manga a la vez o la prenda «flotando». Ya sé que el sweater del panda y del panda rojo muestran la manga dos veces. En el LEEME.md pon la lista de lo que regeneraste y por qué.
- Tanda 8: lentes y cabello en las 12 originales: glasses, jardin-21…jardin-28, flower y jardin-41…jardin-48 × 8 poses, como whole- e ink- (capa propia, recortada del whole), con inkWithHat para los adornos de cabello que deban moverse por un gorro.

Entrega cada tanda como un ZIP aparte en Descargas (fluye-regeneracion-tanda6.zip, …tanda7.zip, …tanda8.zip), con una carpeta mascotas/<id>/<estado>/ por mascota y SOLO las piezas regeneradas (no hace falta repetir las que ya estaban bien). Si una mascota es muy pesada, puedes partir la tanda en dos ZIP (por ejemplo 6a y 6b).

Antes de entregar cada tanda, haz la comprobación del documento (hoja de contacto en claro y oscuro con las combinaciones de prueba: suéter + gorro navideño + lentes; sudadera + gorra + flor; traje + corona + moño; pijama + bufanda de luces + diadema de reno + lentes de estrella + pin de galleta). Detente y avísame al terminar cada tanda.

No toques el código de la app ni el repositorio de Fluye: solo entrega los ZIP. Yo los integro y los reviso.

Después de la tanda 8 seguimos con el unicornio (tanda 3), el mapache (tanda 4) y el tlacuache (tanda 5), en ese orden. Mientras tanto, esas tres mascotas ya están en la app, pero sin ropa (solo pines).
```

---

## Mensaje 2 · Todo el arte que falta para que la app se vea completa

Cuando terminen las tandas de mascotas. Si Codex tiene uso de sobra, puede ir en paralelo con el mensaje 1, pero siempre en ZIP aparte.

```text
Siguiente encargo: el arte que todavía falta en Fluye. Mismo estilo que las mascotas y las escenas (cartoon limpio, contorno suave, luz cálida, colores planos con sombra suave, sin texto, sin logotipos, sin personajes de otras marcas o apps). Entrega cada tanda como un ZIP aparte en Descargas (fluye-arte-<letra>.zip), con un manifest.json (id, archivo, tamaño, uso) y un LEEME.md. No modifiques el código ni el repositorio de Fluye; solo entrega los ZIP. Detente y avísame al terminar cada tanda.

Tanda E · Cofres animados (lo más importante)
Hay tres cofres: semilla (normal: madera y hierro, sencillo), brote (raro: madera verde y latón, con hojas talladas) y aurora (épico/legendario: violeta y dorado, con gemas incrustadas). Tiene que verse a simple vista que semilla < brote < aurora.
Para cada cofre, fotogramas PNG RGBA de 768 × 768, con el cofre centrado y la base en y = 640, mismo encuadre en todos los fotogramas:
- cerrado (1), sacudida (4 fotogramas: inclinado a la izquierda, centro, a la derecha, centro), tapa entreabierta con luz saliendo por la rendija (2), tapa abierta del todo (1), abierto y vacío (1).
- Por separado, en capa propia y con transparencia: el haz de luz que sale del cofre abierto (un abanico de rayos, 768 × 768, color según rareza: blanco cálido, verde menta, violeta/dorado) y 6–8 destellos sueltos (64 × 64) para animarlos encima.
- Una versión «legendaria» del cofre aurora abierto con más luz y un aura dorada alrededor.
También la miniatura de cada cofre cerrado a 256 × 256 para la tienda.

Tanda F · Tu viaje (mapa)
Ya tengo las 6 islas, los 6 iconos de parada, el cofre y el trofeo. Faltan:
- Estados de cada icono de parada (lección, misión, entrevista, conversación, lectura, repaso): «hecha» (con palomita integrada en el dibujo, colores un poco más apagados) y «bloqueada / por hacer» (en gris suave), SVG o PNG 256 × 256.
- Un separador ilustrado por sección (banderita o letrero de madera sin texto, 512 × 128) para el inicio de cada sección.
- Un globo o banderín de «estás aquí» que se pueda poner sobre la parada actual (256 × 256, sin texto).
- Una ilustración de isla completada (la misma isla con fuegos artificiales suaves o confeti), una por nivel A1…C2, 1500 × 500.

Tanda G · Ligas y celebraciones
- Animación de ascenso de liga: la insignia de la liga anterior girando y transformándose en la nueva (6 fotogramas por cada paso: semilla→brote, brote→hoja, hoja→arce, arce→pino, pino→glaciar, glaciar→aurora, aurora→cumbre), 512 × 512 PNG RGBA.
- Celebración de fin de sesión: 3 ilustraciones (meta cumplida, racha nueva, subiste de nivel) 960 × 720, con espacio a la derecha para poner la mascota del usuario encima (no dibujes mascota).
- Confeti y estrellas como piezas sueltas (12 piezas, 96 × 96) para animarlas.

Tanda H · Temáticas
Hay 16 temáticas (Halloween, Navidad, Reyes Magos, San Valentín, Día de Muertos, México patrio, Otoño, Invierno, Primavera, Verano, Chill, Coffee time, Neón, Aurora boreal, Noche estrellada, Bosque canadiense). Hoy solo cambian colores y un patrón generado. Para cada una:
- Decoración de esquina para la cabecera de Hoy (PNG RGBA 600 × 300, se pone arriba a la derecha; versión para modo claro y para modo oscuro).
- Patrón repetible sutil (PNG 256 × 256 que encaje en mosaico, muy bajo contraste).
- Portada para la tienda (640 × 400).

Tanda I · Recorrido de bienvenida y avisos
- 5 ilustraciones para el recorrido de bienvenida (720 × 480, sin mascota, con espacio a la izquierda para ponerla): estudiar cada día; repasos que vuelven; racha, gemas y liga; el mapa y Explorar; la campana de avisos.
- 7 iconos de aviso (128 × 128): regalo en el buzón, solicitud de amistad, resultado de liga, cierre de liga, racha en riesgo, registrar el día, lectura del club, reacción de una amistad.
- Estado vacío de la campana («todo al día»), 480 × 360.

Tanda J · Detalles de la tienda y la economía
- Iconos grandes (256 × 256) para: protector de racha, turbo de XP, congelador de racha, vida, vida ilimitada, bono diario de XP doble.
- Ilustración de «te quedaste sin vidas» (600 × 450) con espacio para la mascota.

Comprobación antes de entregar cada tanda: todos los PNG con transparencia real (salvo los fondos), mismos encuadres y línea base en los fotogramas de una animación, hoja de contacto en claro y oscuro, y nada de texto, logotipos ni personajes de otras apps.
```

---

## Mensaje 3 · Escenas de las misiones nuevas (viajes y urgencias)

```text
Encargo corto, mismo estilo que las escenas de la tanda A (cartoon limpio, contorno suave, luz cálida, sin texto ni logotipos ni marcas). Entrega un ZIP en Descargas: fluye-escenas-tandaK.zip, con manifest.json y LEEME.md. No toques el código ni el repositorio.

Tres escenas nuevas para las misiones que acabo de añadir, en el mismo formato que las escenas existentes de las misiones (PNG 1600 × 900 sin transparencia, más una versión cuadrada 900 × 900 del mismo encuadre). Personajes adultos genéricos, diversos, sin parecido con nadie real:
- scene-direcciones: una persona con el celular en la mano pregunta a otra en una esquina de una ciudad canadiense en otoño (semáforo, paradero de autobús, edificios bajos); la otra señala la calle.
- scene-urgencias-medicas: sala de espera de una clínica sin cita / urgencias: recepcionista detrás del mostrador, una paciente con el brazo vendado, pantalla de turnos sin texto legible.
- scene-robo-y-policia: mostrador de una estación de policía: un agente amable toma nota mientras una persona describe lo que le robaron (mochila abierta, cartera vacía); ambiente tranquilo, nada violento.

Además, tres iconos de misión (PNG RGBA 256 × 256, mismo estilo que los iconos ilustrados de las rutas): un mapa con alfiler (direcciones), un botiquín con cruz (urgencias médicas) y un escudo de policía sin letras (robo y policía).

Detente y avísame al terminar.
```

---

## Mensaje 4 · Ilustraciones del vocabulario esencial

```text
Nuevo encargo, en el mismo estilo que los iconos de la tienda de la tanda J (ilustración plana, contorno suave, luz cálida, colores de Fluye, sin texto ni letras ni marcas).

La lista está en el repositorio: docs/ux/vocabulario-ilustraciones.json (299 palabras de las 2,000 más usadas del inglés que se pueden dibujar). Cada elemento tiene id, word (inglés), es (su significado) y emoji (solo como pista de la idea; no lo copies).

Para cada palabra, un icono que la represente de forma clara para alguien que aprende inglés:
- PNG RGBA 256 × 256 con transparencia real, el objeto centrado y con margen de 16 px.
- Nombre del archivo: <id>.png (por ejemplo lex-apple-noun.png).
- Verbos y acciones: una persona genérica (adulta, diversa, sin parecido con nadie real) haciendo la acción.
- Adjetivos: algo que muestre la cualidad (por ejemplo «cold» = alguien tiritando).
- Números: el número dibujado como objeto (dados, dedos, monedas…), sin cifras escritas.
- Coherencia: mismo grosor de línea, misma paleta y mismo punto de vista en toda la serie.

Entrega en tandas de 100 (fluye-vocabulario-tanda1.zip, …tanda2.zip, …tanda3.zip) en Descargas, con manifest.json y una hoja de contacto en claro y oscuro. No modifiques el código ni el repositorio. Detente y avísame al terminar cada tanda.
```

---

## Mensaje único · Interfaces y fotos que faltan (sustituye a los mensajes 3 y 4; sin mascotas)

```text
Nuevo encargo de arte para Fluye (las mascotas siguen en el otro chat; aquí nada de mascotas). Mismo estilo que lo ya entregado: ilustración plana, contorno suave, luz cálida, colores de Fluye, sin texto, letras, logotipos ni marcas, personas adultas genéricas y diversas sin parecido con nadie real. No modifiques el código ni el repositorio: entrega cada tanda como ZIP en Descargas con manifest.json (id, archivo, tamaño, uso), LEEME.md y hoja de contacto en claro y oscuro. Detente y avísame al terminar cada tanda.

Tanda K · Misiones nuevas (fluye-arte-K.zip)
- 3 escenas, PNG 1600 × 900 sin transparencia + versión cuadrada 900 × 900 del mismo encuadre, como las escenas de misión existentes:
  · scene-direcciones: alguien con el celular pregunta a otra persona en una esquina de una ciudad canadiense en otoño (semáforo, parada de autobús); la otra señala la calle.
  · scene-urgencias-medicas: sala de espera de una clínica sin cita: recepcionista tras el mostrador, una paciente con el brazo vendado, pantalla de turnos sin texto legible.
  · scene-robo-y-policia: mostrador de una estación de policía; un agente amable toma nota mientras una persona cuenta que le robaron (mochila abierta, cartera vacía). Nada violento.
- 3 iconos de misión, PNG RGBA 256 × 256: mapa con alfiler (direcciones), botiquín con cruz (urgencias), escudo de policía sin letras (robo y policía).

Tanda L · Cabeceras de sección (fluye-arte-L.zip)
Mismo formato exacto que content/ux-art/cab-*.svg del repositorio (léelo: SVG de 1200 × 360 para escritorio y 780 × 360 para móvil, motivo dentro del recorte central de 600 × 300, lado izquierdo libre para el título, capas animables como <g id> con su comentario «origen: x,y», versión clara y oscura si aplica). Una por sección:
  cab-vocabulario (tarjetas de palabras, un libro abierto, burbujas de audio), cab-ligas (podio con insignias de hoja y arce, banderines), cab-diario (cuaderno abierto, taza, foto pegada), cab-lecturas (pila de libros, lámpara, ventana con nieve), cab-explorar (brújula, mapa, caminos), cab-amigos (dos tazas, sobre de carta, corazones), cab-entrevistas (escritorio de entrevista, portafolio, apretón de manos), cab-noticias (periódico doblado, hoja de maple, café).

Tanda M · Insignias de vocabulario (fluye-arte-M.zip)
11 insignias PNG RGBA 512 × 512 para los regalos por palabras dominadas: 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000 y 5000. Una serie coherente que suba de categoría (madera → bronce → plata → oro → cristal/aurora), con un libro o una burbuja de diálogo como motivo y el número representado sin cifras (por ejemplo con estrellas o gemas que aumentan). Además, cada una en gris para el estado «bloqueada».

Tandas N1–N3 · Ilustraciones del vocabulario esencial (fluye-vocabulario-tanda1.zip, …2, …3)
La lista está en el repositorio: docs/ux/vocabulario-ilustraciones.json (299 palabras de las 2,000 más usadas que se pueden dibujar; cada una con id, word, es y un emoji solo como pista de la idea, no lo copies). Para cada palabra, un icono claro para quien aprende inglés:
- PNG RGBA 256 × 256, objeto centrado con margen de 16 px; archivo <id>.png (p. ej. lex-apple-noun.png).
- Verbos: una persona genérica haciendo la acción. Adjetivos: algo que muestre la cualidad («cold» = alguien tiritando). Números: el número como objeto (dados, dedos, monedas), sin cifras escritas.
- Coherencia en toda la serie: mismo grosor de línea, paleta y punto de vista.
- 100 por tanda, en el orden de la lista.

Orden: K, L, M, N1, N2, N3.
```

## Mensaje · Después de la tanda 6 (chat de las mascotas, 1 dic 2026)

```text
Tanda 6 revisada e integrada: las 576 ilustraciones quedaron muy bien y la colección navideña ya está en la app. Al integrarla tuve que corregir dos cosas; cámbialas de aquí en adelante en las 12 mascotas originales (zorro, gato, perro, castor, oso, panda, búho, conejo, nutria, ciervo, panda rojo, ajolote):

1. Marco de la pose happy. En la app, la base happy de esas 12 no tiene los pies en y = 964: están entre 853 y 936 según la mascota (es la posición de mascotas/<id>/happy/base.png). Dibuja la mascota vestida en happy exactamente encima de su base, con la misma escala y los mismos pies que base.png, y pon en el manifiesto feet[pieza] = feet.base. En las otras siete poses sigue como hasta ahora (pies en 964).
2. Capas recortadas. Para piezas que ya existen en la app no necesito lower-, top- ni front-: entrega solo whole-<pieza>.png (más ink-<pieza>.png con su caja inkPet en las piezas de cara y cabello). Los recortes los saco yo con la línea de corte que ya usa la app; con un corte distinto se abría un hueco en el cuello al combinar una prenda nueva con un gorro anterior. En las mascotas nuevas (tandas 3, 4 y 5) sí entrega todas las capas, igual que en el dragón.

Siguiente trabajo, en este orden. Detente y avísame al terminar cada tanda:

Tanda 3 · Unicornio (fluye-regeneracion-tanda3.zip)
Tanda 4 · Mapache (fluye-regeneracion-tanda4.zip)
Tanda 5 · Tlacuache (fluye-regeneracion-tanda5.zip)
Mismo formato y manifiesto que la tanda 2 del dragón: reemplazo completo de la mascota, las 61 piezas generables × 8 poses, con todas las capas (whole, lower, top, front, fabric, ink con inkPet, inkWithHat y badges). Van primero porque son las tres mascotas que hoy se venden sin poder vestirse. Cuida esto:
- Unicornio: los gorros van centrados sobre la cabeza, con el cuerno saliendo por delante o a través (antes quedaban corridos a un lado, flotando junto al cuerno).
- Mapache: los lentes llevan un borde claro para que se vean sobre el antifaz oscuro.
- En las tres: mangas siguiendo el brazo de cada pose (sin manga doble), alas, cola y orejas por fuera o por dentro según la anatomía.

Tanda 7 · Mangas en las 12 originales (fluye-regeneracion-tanda7.zip)
Revisa las 13 prendas de cuerpo en las 8 poses y regenera solo las que muestren manga doble o brazo y manga a la vez. Entrega solo whole-<prenda>.png de las que cambies, con la lista en el LEEME.md.

Tanda 8 · Lentes y cabello en las 12 originales (fluye-regeneracion-tanda8.zip)
Las 9 piezas de cara anteriores (glasses, jardin-21…jardin-28) y las 9 de cabello anteriores (flower, jardin-41…jardin-48) × 8 poses, como whole- + ink- con inkPet.

Al final, o si te sobra cuota entre tandas, arte de interfaz sin mascotas:

Tanda O · Cabeceras de sección que faltan (fluye-arte-O.zip)
Mismo formato exacto que content/ux-art/cab-*.svg del repositorio (tanda L): SVG de 1200 × 360 para escritorio y 780 × 360 para móvil, motivo dentro del recorte central, lado izquierdo libre para el título, capas animables como <g id> con su comentario «origen: x,y», y versión oscura de cada una. Seis cabeceras:
  cab-conversaciones (dos globos de diálogo, una mesa de café con dos tazas),
  cab-series (televisor, sillón, palomitas),
  cab-gramatica (bloques de construcción que encajan, regla y lápiz),
  cab-misiones (banderines sobre un camino que cruza una ciudad pequeña),
  cab-viaje (seis islas pequeñas unidas por una ruta punteada, de la playa a la cumbre nevada),
  cab-corrige (hoja con marcas de corrección, lápiz y goma).

No hagas iconos de menú ni más ilustraciones de vocabulario: eso ya se dibuja con código en el repositorio (scripts/arte/palabras-svg y scripts/arte/iconos-svg).
```

## Mensaje · Después de la tanda 5 (chat de las mascotas, 9 dic 2026)

```text
Tanda 5 revisada e integrada: el tlacuache quedó muy bien (61 piezas + marinera sin pañuelo en las 8 poses, mangas siguiendo el brazo, cola por fuera, gorros centrados) y ya se puede vestir en la app. Con eso las 16 mascotas ya tienen su ropa redibujada. Gracias.

Lo que falta, en este orden. Detente y avísame al terminar cada tanda. No toques el código ni el repositorio de Fluye: solo entrega los ZIP en Descargas.

Tanda 7 · Mangas en las 12 originales (fluye-regeneracion-tanda7.zip)
Mascotas: zorro, gato, perro, castor, oso, panda, búho, conejo, nutria, ciervo, panda rojo y ajolote.
Revisa las 13 prendas de cuerpo (hoodie, sweater, labcoat, suit, chaleco, poncho, marinera, delantal, capa, chaqueta, vestido, manto, pijama-navidad) en las 8 poses y regenera SOLO las que muestren manga doble, brazo y manga a la vez o la prenda «flotando» sobre el cuerpo. Ya sé que el sweater del panda y del panda rojo enseñan la manga dos veces. El labcoat (suéter de biólogo) y la ropa navideña se quedan en el catálogo: si los regeneras, conserva el mismo diseño.
Entrega solo whole-<prenda>.png de lo que cambies (sin lower-, top- ni front-: los recortes los saco yo) y un manifest.json con poses[<id>][<estado>].whole y feet[<prenda>]. En el LEEME.md, una lista mascota · pose · prenda · motivo.

Tanda 8 · Lentes y cabello en las 12 originales (fluye-regeneracion-tanda8.zip)
Las 9 piezas de cara anteriores (glasses, jardin-21…jardin-28) y las 9 de cabello anteriores (flower, jardin-41…jardin-48) × 8 poses. Por cada una: whole-<pieza>.png con la mascota redibujada llevándola y ink-<pieza>.png (solo la pieza, recortada del whole con el mismo color exacto) con su caja inkPet en el manifiesto; inkWithHat solo en los adornos de cabello que deban subirse cuando hay gorro. Los lentes deben quedar a la altura real de los ojos en cada pose (en think y sleep la cabeza se inclina).

Reglas que siguen valiendo en las dos tandas:
1. Redibuja la mascota con la pieza puesta; nunca pegues la pieza encima.
2. PNG RGBA 1024 × 1024. En las 7 poses que no son happy, pies en y = 964. En happy, dibuja exactamente encima de mascotas/<id>/happy/base.png (misma escala y mismos pies, entre 853 y 936 según la mascota) y pon feet[pieza] = feet.base.
3. Antes de entregar, hoja de contacto en claro y oscuro con: suéter + gorro navideño + lentes; sudadera + gorra + flor; traje + corona + moño; pijama + bufanda de luces + diadema de reno + lentes de estrella + pin de galleta, en las 8 poses.

Si te sobra cuota después, avísame antes de empezar otra cosa: el arte de interfaz (iconos y vocabulario) ya se dibuja con código en el repositorio.
```
