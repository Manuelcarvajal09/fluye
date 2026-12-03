# Fluye v3 · IA con gasto bajo

Estado al 2026-12-02. Propuesta para decidir **antes** de implementar.

## 1. Regla de oro

La IA solo entra donde el código no alcanza: **texto libre** que escribe o dice la persona, y **contenido nuevo** del día.
Todo lo que ya se califica con reglas (opciones, dictado con margen de error, repasos FSRS, pronunciación local) se queda sin IA.

## 2. Dónde aporta IA (ordenado por valor ÷ costo)

| # | Sección | Qué hace la IA | Quién paga el token | Costo estimado |
|---|---|---|---|---|
| 1 | **Noticia de Canadá del día** (`/noticias`) | Toma la noticia que ya bajamos de canada.ca (más clima y empleo como temas de reserva) y la reescribe en **versión fácil A2 y B1**: 5–7 frases cortas, 5 palabras clave con traducción, 3 preguntas. Se genera **una vez al día para todos**. | Global (1 llamada/día) | ≈ 0.03 USD/mes |
| 2 | **Diario con corrector** (`/diario`) | Corrige lo que escribiste en inglés: versión corregida, 1–3 errores explicados en español y una frase “así suena más natural”. | Por persona, solo al pulsar «Revisar» | ≈ 0.0004 USD por entrada |
| 3 | **Conversación libre** (al terminar un roleplay, rutas y misiones) | «Sigue la plática»: la IA hace de cajera, casero o reclutador. Responde en inglés simple al nivel de la persona y marca un error a la vez. Máximo 6 turnos. | Por persona | ≈ 0.003 USD por conversación |
| 4 | **«¿Por qué está mal?»** en respuestas escritas | Si la respuesta es «casi» o incorrecta y la regla no explica nada útil, la IA da una explicación corta. **Se guarda en caché** por (ejercicio, respuesta), así que la segunda persona que comete el mismo error ya no cuesta. | Por persona, con caché | ≈ 0.0003 USD; tiende a 0 |
| 5 | **Calificar respuestas abiertas** (misiones, «responde» en Series) | Hoy se compara contra modelos fijos. La IA acepta respuestas válidas distintas al modelo y explica por qué no lo eran. | Por persona | ≈ 0.0003 USD |
| 6 | **Pregúntale a Fluye** («¿cómo digo…?») | Botón dentro de las lecciones: «¿Cómo le digo al casero que la calefacción no sirve?». Responde con 2–3 opciones según el registro (formal o casual). | Por persona, con tope diario | ≈ 0.0003 USD |
| 7 | **Repaso con tus errores** (más adelante) | Una vez por semana, en lote, arma frases nuevas con las palabras que más fallas. | Lote nocturno, modelo más barato | < 0.01 USD/persona/mes |

Lo que **no** conviene hacer con IA:
- La pronunciación ya se evalúa con Whisper en el navegador (gratis).
- Las traducciones del catálogo ya están hechas y no cambian.
- La voz de las respuestas de IA: ver la nota de audio abajo.

## 3. Modelos elegidos (precios OpenRouter, USD por millón de tokens, 2026-12-02)

| Uso | Modelo | Entrada | Salida | Por qué |
|---|---|---|---|---|
| **Principal** (corrector, conversación, explicaciones, noticia) | `anthropic/claude-haiku-5.5` | 0.10 | 0.50 | Muy buen español y JSON fiable, 1 M de contexto, y es más barato que modelos que sabemos más débiles. |
| **Respaldo** automático si el principal falla | `openai/gpt-5.6-luna` | 0.20 | 1.20 | Otro proveedor: si Anthropic se cae, la app sigue funcionando. |
| **Lote barato** (repaso con errores, variantes de ejercicios) | `deepseek/deepseek-v4.1-flash` | 0.02 | 0.20 | Cinco veces más barato. Sirve para contenido que luego se revisa con reglas. |

Descartados:
- **Sonnet/Opus 5.5, Gemini 4, GPT-5.6 Sol**: entre 20 y 60 veces más caros. No los necesita una persona en nivel A2–B1.
- **Modelos con entrada de audio**: el reconocimiento de voz local ya resuelve eso sin costo.

## 4. Cómo se mantiene barato

1. **Tope duro en OpenRouter**: la clave «Fluye Production» tiene un límite de **5 USD al mes**. Al llegar al tope, las peticiones se rechazan y la app muestra la versión sin IA.
2. **Cuota por persona en la app**: 30 usos de IA al día (sin límite para el propietario). Se puede ligar a las gemas más adelante.
3. **Caché en la base de datos**: si la petición es idéntica (hash del prompt), se devuelve la respuesta guardada.
4. **Una sola noticia global al día**, no una por persona.
5. **Salidas cortas**: `max_tokens` bajo, respuesta en JSON con un esquema fijo e instrucciones de sistema cortas que se reutilizan (caché de prompt).
6. **Interruptor `AI_ENABLED`** en Vercel para apagar todo sin desplegar.
7. **Registro de gasto**: tabla `ai_usage` (persona, función, tokens, costo) y una vista en `/admin`.

Cuenta rápida: una persona muy activa (40 usos al día) ≈ 0.015 USD/día ≈ **0.45 USD/mes**. Con el tope de 5 USD alcanza para unas 10 personas muy activas, o para muchas más con uso normal.

## 5. Nota sobre el audio HD

- **Contenido fijo de la app**: 53 558 de 53 558 clips en HD (Kokoro), verificados byte a byte (`scripts/audio/verify.mjs`).
- **Texto que genera la IA en el momento** (conversación, explicaciones): Kokoro no corre en Vercel, así que sonará con la voz del dispositivo.
- **Noticia del día**: se puede pasar a HD si un proceso diario en tu PC o en un runner genera sus ~10 clips. Lo dejo como opción.

## 6. Orden de implementación propuesto

1. Base:
   - `src/lib/ai.ts`: cliente de OpenRouter con respaldo, caché, cuota y registro de gasto.
   - Tabla `ai_usage` y tabla `ai_cache`.
   - Interruptor `AI_ENABLED`.
2. Noticia fácil del día (mayor valor, costo casi cero).
3. Corrector del diario.
4. «¿Por qué está mal?» con caché.
5. Conversación libre.
6. Calificar respuestas abiertas y «Pregúntale a Fluye».
