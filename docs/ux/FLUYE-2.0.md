# Fluye 2.0 · Navegación y lenguaje visual (1 dic 2026)

Auditoría con «Cimientos de UX» (10 heurísticas de Nielsen, severidad 0–4) de la navegación en móvil (390 × 844):
Inicio, Explorar, Tu viaje, Practicar, Repaso y la barra inferior. Tarea evaluada: «entro a la app, ¿qué hago ahora?».

## 1. Resumen

Siete problemas: ninguno crítico, cuatro mayores y tres menores. El más urgente: la app ofrecía tres «siguientes pasos»
distintos (el botón Estudiar, la misión recomendada de Hoy y el «sigue aquí» de Tu viaje), así que no había una respuesta
clara a qué toca hacer.

## 2. Hallazgos

| # | Problema | Dónde | Heurística | Sev. |
|---|---|---|---|---|
| 1 | Tres «siguientes pasos» distintos: Estudiar abría una sesión mezclada, Hoy una misión de temporada y Tu viaje otra lección | Barra, Hoy, Tu viaje | 04 Consistencia | 3 |
| 2 | Hoy tenía 14 bloques y 8 formas de empezar (botón, 4 tiempos, sesión libre, otra misión, práctica rápida) | Hoy | 08 Minimalismo | 3 |
| 3 | La práctica libre quedaba debajo de 25 tarjetas de misiones: 6,300 px de alto en el teléfono | Explorar | 07 Eficiencia | 3 |
| 4 | Tu viaje, que ordena todo el contenido, no tenía pestaña: solo una tarjeta pequeña en Hoy y una fila en Explorar | Barra, Hoy | 06 Reconocer | 3 |
| 5 | Lo mismo aparecía dos veces con nombres parecidos (Repaso, Biblioteca, Conversaciones, Pronunciación, Gramática) | Explorar, Practicar | 04 Consistencia | 2 |
| 6 | «Explorar» no decía para qué servía; «Estudiar» no decía qué se iba a estudiar | Barra | 02 Mundo real | 2 |
| 7 | El isotipo de la esquina solo repetía la pestaña Hoy | Cabecera | 08 Minimalismo | 2 |

## 3. Qué se cambió

Tres lugares, tres preguntas:

| Lugar | Responde | Qué tiene |
|---|---|---|
| **Inicio** | ¿Qué sigue? | La siguiente parada de tu camino con un solo botón («Continuar»), tres datos del día (meta, retos, repasos) y el camino de tu sección y la siguiente. Meta, retos, semana, consejo y logro van después (a un lado en escritorio). |
| **Practicar** (antes Explorar) | ¿Qué más puedo hacer? | Buscador, sesión libre de 5–20 min, misiones por tema en una fila deslizable y todo lo demás por habilidad: hablar, escuchar, leer, escribir, vocabulario, gramática y exámenes. Cada cosa aparece una vez. |
| **Repasar** (botón central) | ¿Qué me toca recordar? | Con pendientes abre directo una sesión solo de repaso (`/sesion?repaso=1`, sin nada nuevo); al día, lleva a las tarjetas para adelantar. |

- La esquina superior izquierda muestra tu nivel y abre el mapa completo de tu viaje (A1–C2).
- `/practicar` pasa a llamarse «Conversaciones» (la lista va primero).
- Nada se quitó: lo que salió de Hoy (diario, noticia, lecturas, colecciones, palabra sugerida, sesión libre) está en Practicar.
  Los interruptores de «módulos de Hoy» en Ajustes siguen funcionando sobre la columna «Tu día».

Heurísticas aplicadas: 04 (un solo «siguiente paso» y un solo nombre por cosa), 08 (una acción principal por pantalla),
06 (el camino a la vista en Inicio), 07 (todo a un toque desde Practicar), 02 (pestañas con verbos claros).

## 4. Lenguaje visual 2.0 (`src/app/v2.css`)

Una sola regla de forma para todo lo que se toca: relleno plano, contorno de 2 px y un labio inferior que se hunde al
pulsar (botones, tarjetas, opciones, fichas y pestañas). Sin sombras difusas ni degradados de relleno.

- Fondo blanco; tarjetas con contorno. Botones con etiqueta en mayúsculas y labio de 4 px.
- `.path-banner`: tarjeta de color de marca con botón claro (`.btn-onbrand`).
- `.stat-tile`: dato con marco de su color, etiqueta arriba y valor en panel claro (Inicio y resumen de sesión).
- `.hub-tile`, `.hub-scroll`, `.hub-card`: accesos de Practicar.
- Barras de progreso más gruesas con brillo; pestaña activa enmarcada.
- Los colores siguen saliendo de los tokens (`--brand`, `--accent`…): acentos, modo oscuro y temáticas no cambian.

## 5. Arte hecho con código

- `scripts/arte/palabras-svg/<id>.svg`: ilustraciones del vocabulario que seguían con emoji del sistema, dibujadas en SVG
  con el estilo de las tandas N1–N3 (`LEEME.md` de esa carpeta). `node scripts/arte/build-vocab-svg.mjs` las publica.
- `scripts/arte/iconos-svg/<id>.svg`: iconos de Practicar y de los datos del día. `node scripts/arte/build-ui-icons.mjs`.
- `node scripts/arte/vocab-svg-sheet.mjs <salida.png>` arma la hoja de contacto para revisarlas.

## 6. Capturas para revisar a ojo

`SHOTS="hoy,explorar" VP=iphone|pc TEMA=dark DIR=nombre npx playwright test --project=capturas` guarda capturas en
`.capturas/` y avisa de desbordes horizontales. No sustituye probar con personas.
