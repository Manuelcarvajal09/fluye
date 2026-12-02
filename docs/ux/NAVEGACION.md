# Auditoría de navegación (Cimientos de UX) — 2 dic 2026

**Alcance:** moverse por Fluye en iPhone sin perderse. Se revisaron cuatro cosas:
- cómo llegar a cada pantalla;
- cómo volver;
- qué se ve encendido en la barra;
- qué pasa al teclear.

Referencia: las capturas y el video de Duolingo (Inicio, Liga, Perfil, Novedades).

## Resumen
Encontramos 8 problemas. El más urgente era que 12 pantallas no tenían forma visible de volver: en móvil quedabas «dentro» de Practicar sin flecha para subir. Todos los de severidad 3 y 2 están corregidos.

## Hallazgos

| # | Problema | Dónde | Heurística | Sev. | Estado |
|---|---|---|---|---|---|
| 1 | Sin «volver» en subpantallas | ajustes, armario, biblioteca, palabras, música, noticias, series, sonidos, misiones, repaso, diario, lecturas, admin | 03 Control y libertad | 3 | Corregido: `BackBar` en el layout, con la sección madre |
| 2 | La barra de abajo se quedaba a media pantalla en iPhone | `.tabbar` (tres capas de CSS + `backdrop-filter`) | 01 Visibilidad del estado | 3 | Corregido: un solo bloque, sin desenfoque; se esconde mientras escribes |
| 3 | Perfil, Ajustes y Armario no encendían nada en la barra | Cabecera | 01 Visibilidad del estado | 3 | Corregido: la mascota de arriba se enciende (anillo) |
| 4 | Sonaba un «tic» al tocar cualquier parte o al deslizar | `installTapSound` | 08 Diseño minimalista (ruido) | 3 | Corregido: solo en clic de botones, enlaces y pestañas |
| 5 | Amigos era una página larga con seis bloques | `/amigos` | 08 Minimalismo, 06 Reconocer | 2 | Corregido: pestañas Liga · Amigos · Buzón con `?tab=` |
| 6 | El armario estaba escondido (solo una fila del perfil o las gemas) | Perfil | 07 Flexibilidad y eficiencia | 2 | Corregido: la mascota y el botón «Personalizar» abren el armario |
| 7 | El perfil no tenía cierre; Ajustes estaba al fondo | Perfil | 03 Control y libertad | 2 | Corregido: ✕ (vuelve a donde estabas) y engrane arriba |
| 8 | Salir de una sesión llevaba siempre a Inicio | Sesión | 03 Control y libertad | 2 | Corregido: vuelve a la pantalla de origen si vienes de la app |

**Cosméticos (sev. 1):**
- La pestaña activa tenía un marco doble y la barra era alta. Ahora solo el icono va tintado, crece y se tambalea, y la barra mide ~60 px.
- Los enlaces de «volver» tenían estilos distintos. Ahora hay uno solo.

## Reglas que quedan establecidas
1. **Cuatro raíces, sin flecha:** Inicio, Practicar, Amigos y Progreso. Repasar es una acción, no un lugar.
2. **Todo lo demás lleva «← Sección madre» arriba.** La madre es la pestaña que se ve encendida en la barra. El mapa está en `src/components/ux/BackBar.tsx`. Una pantalla nueva se agrega ahí.
3. **El detalle (una palabra, un sonido, una lección) trae su propia flecha** al listado del que viene.
4. **Perfil es una hoja:** se abre desde la mascota y se cierra con ✕. De ahí cuelgan Ajustes y Armario.
   - **Armario** (`/armario`): ropa, mascotas y estilo. Se abre con la mascota o la percha del perfil.
   - **Tienda** (`/tienda`): cofres, vidas y extras, y movimientos. Ahí se gastan las gemas, así que se abre al tocar las gemas de arriba, desde cualquier pantalla. Su «← Volver» regresa a donde estabas.
5. **Las pestañas internas viven en la URL** (`?tab=`): «atrás» y los enlaces llegan al mismo sitio.
6. **Sonido de toque solo en controles.** Los aciertos, errores y cofres tienen sus propios sonidos.

## Checklist
- ✅ 01 Visibilidad del estado: la pestaña activa siempre coincide; la mascota se enciende en el perfil.
- ✅ 02 Lenguaje del usuario: «Practicar», «Perfil», «Liga» en las flechas.
- ✅ 03 Control y libertad: «volver» en toda subpantalla, ✕ en perfil y sesión.
- ✅ 04 Consistencia: un solo estilo de «volver» y de pestañas.
- ✅ 05 Prevención de errores: la barra no estorba al escribir.
- ✅ 06 Reconocer antes que recordar: pestañas con nombre y contador de pendientes.
- ✅ 07 Flexibilidad: dos caminos al armario (mascota y percha).
- ⚠️ 08 Minimalismo: Practicar sigue teniendo muchas tarjetas; está agrupado por habilidad, pero conviene vigilarlo.
- ➖ 09 Errores: no se cambió en esta revisión.
- ➖ 10 Ayuda: «¿Cómo funciona la liga?» queda plegado en la liga.

**Siguiente paso:** probarlo con 2 o 3 personas reales del grupo y anotar dónde dudan. Las heurísticas no sustituyen esa prueba.
