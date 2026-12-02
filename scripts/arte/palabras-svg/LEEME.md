# Ilustraciones del vocabulario hechas con código (SVG)

Un archivo `<id>.svg` por palabra (el id del catálogo, p. ej. `lex-cake-noun.svg`). Continúan el estilo de las tandas N1–N3
de Codex sin gastar generación de imágenes. `node scripts/arte/build-vocab-svg.mjs` las pasa a `public/ui/palabras/<id>.webp`
y las registra en `content/lists/word-img.json`. Para revisarlas: `node scripts/arte/vocab-svg-sheet.mjs <salida.png>`.

Referencias de estilo: `lex-cake-noun.svg`, `lex-clock-noun.svg`, `lex-rocket-noun.svg`.

## Reglas

- `viewBox="0 0 256 256"`, fondo transparente, sin `width`/`height`. El dibujo ocupa aprox. de 24 a 232 px (margen ≥ 16 px) y va centrado.
- Un solo objeto claro y reconocible a 40 px: silueta grande, pocas piezas, nada de detalle fino. Si la palabra es un oficio
  o una persona, busto o figura simple de frente (cabeza grande, ojos de punto, sonrisa), con tonos de piel variados.
- **Contorno**: `stroke-width="5"` (4 en piezas pequeñas), `stroke-linejoin="round"`, del mismo tono que el relleno pero más
  oscuro. Nunca negro puro.
- **Relleno**: degradado lineal suave de arriba-izquierda a abajo-derecha (claro → medio) definido en `<defs>`; los ids de
  degradado son locales al archivo (`a`, `b`, `c`…).
- **Brillo**: uno o dos trazos blancos redondeados con `opacity` .55–.8 en la parte superior izquierda.
- **Sombra de suelo**: `<ellipse cx="128" cy="230" rx="…" ry="8" fill="#1a2233" opacity=".16" filter="url(#sh)"/>` con el filtro
  `sh` de las referencias. Los objetos que flotan (nube, avión, cohete) también la llevan, más pequeña.
- **Destello**: una o dos estrellitas doradas de cuatro puntas en una esquina libre (copia el `path` de las referencias y
  cambia solo el punto inicial `M x y`).
- Sin texto, letras ni números (salvo que la palabra sea un número o símbolo), sin logotipos, marcas ni personajes de
  terceros. Nada violento ni sangriento: «skull», «zombie», «vampire», «ghost» van en versión amable de caricatura.
- Debe verse bien sobre claro (#fffaf0) y sobre oscuro (#192337): evita piezas grandes en azul marino o negro sin contorno
  más claro alrededor.
- Solo SVG estático: `path`, `rect`, `circle`, `ellipse`, `g`, `linearGradient`, `filter` de desenfoque para la sombra. Nada de
  `<image>`, `<text>` con fuentes, scripts, enlaces ni recursos externos.

## Paleta (relleno claro → medio · contorno)

| Color | Degradado | Contorno |
|---|---|---|
| Rojo | `#f0685f → #dc4046` | `#8f2a3a` |
| Naranja | `#f9a65a → #ee7c33` | `#a84d1c` |
| Amarillo/oro | `#f9cf6b → #f0ab3c` | `#a8692a` |
| Verde | `#57b98a → #2f9a72` | `#1f6a55` |
| Verde hoja | `#8fd16f → #5aa84a` | `#2f6e2c` |
| Azul cielo | `#a9dcee → #6bb5d8` | `#2f5f8a` |
| Azul | `#6aa6ee → #3f78d0` | `#27478a` |
| Marino | `#56628a → #38405f` | `#232a45` |
| Morado | `#a996ee → #7f69d9` | `#4b3b96` |
| Rosa | `#f7a9b8 → #ee7f99` | `#a8425f` |
| Café | `#c98f66 → #a56a45` | `#6d3f2a` |
| Crema | `#fff6de → #f3dcae` | `#a8692a` |
| Gris | `#dfe5ee → #aab5c6` | `#5a6578` |
| Blanco | `#ffffff → #e6ebf2` | `#5a6578` |
| Piel | `#f6c9a0`, `#d99a6c`, `#a86b45`, `#7a4a30` | un tono más oscuro |
