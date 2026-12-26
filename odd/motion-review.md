# Animaciones de VisionBook — cambios y comportamiento esperado

Contrato de aceptación para T6/T7. Cada viñeta es verificable en el navegador: selector, disparador y propiedad observable. Los tiempos están en milisegundos (ms) salvo que se indique otra cosa.

## 1. Tokens de movimiento

Fuente única: `src/styles.css` (`:root`, bloque «Movimiento») más las constantes JS de `src/lib/presence.tsx` y `src/ui.tsx`.

| Token / constante | Valor | Uso |
|---|---|---|
| `--ease-out` | `cubic-bezier(.23, 1, .32, 1)` | Entradas, salidas, botones, barras |
| `--ease-drawer` | `cubic-bezier(.32, .72, 0, 1)` | Barra fija de la portada (`.sticky`) |
| `--ease-pop` | `cubic-bezier(.34, 1.45, .64, 1)` | Hojas de planta, sellos, pops de CSS |
| `--t-fast` | `140ms` | Color/fondo/borde, presión de botones |
| `--t-base` | `220ms` | Toasts, colores de filas, vistas |
| `--t-slow` | `420ms` | Ancho de barras, hover de tarjetas de la portada |
| `interpolate-size` | `allow-keywords` | Acordeón (`details::details-content`) |
| `EXIT_DURATION` (JS) | `0.18 s` + `EASE_OUT` `[.23,1,.32,1]` | Salida de filas y toast (`presence.tsx`) |
| `POP` (JS) | spring `bounce .35`, `duration .4 s` | Pop de ánimo, agua y hoja de hábito |
| `PILL` (JS) | spring `bounce 0`, `duration .35 s` | Pastilla deslizante del dock |
| `DOCK` (JS) | spring `bounce .25`, `duration .5 s`, `delay .12 s` | Entrada del dock inferior (una vez por sesión) |
| `SPRING` (diálogo) | spring `bounce 0`, `duration .35 s` | Apertura de diálogo (hoja/centro) |
| `FADE` (diálogo) | `0.15 s` | Fundido de movimiento reducido y cierre de escritorio |
| `CLOSE_EASE` (diálogo) | `[.32, .72, 0, 1]` | Bajada de la hoja móvil al cerrar |
| `TOUCH_HOLD` / `DRAG_THRESHOLD` | `250 ms` / `8 px` | Arrastre de pieza en táctil / umbral de arrastre |
| `DISMISS_VELOCITY` / `rate` / `c` | `700 px/s` / `0.998` / `0.55` | Cierre de hoja por flechazo, proyección, goma elástica |

Tokens muertos eliminados en T7: `--ease-in-out`, `@keyframes sheet-in`, `@keyframes breathe` (sin uso en CSS ni en estilos inline de TS).

## 2. Capas de movimiento y comportamiento esperado

### 2.1 Entradas de la app
- Al abrir una sección, cada hijo directo de `.view` corre `rise` (280 ms, `--ease-out`, `backwards`) y termina con `opacity: 1` y sin `translate`; el escalonado es 0/40/80/120/160 ms por `:nth-child`.
- Al montar columnas, cada hijo de `.cols`, cada `.goal` de `.goals` y cada `.week > li` corre `rise` (320 ms); el segundo hijo de `.cols` arranca a 70 ms y los `.week > li` a 0/30/60/90 ms.
- Cada `li` de `.rows`, cada `li` de `.habits` y cada `.goal` entra con `fade` (240 ms, `ease-out`).
- Cada `img` dentro de `.piece` entra con `fade` (320 ms, `ease-out`).
- Las pantallas de carga/error (`.fullpage > *`) entran con `fade` (300 ms) con 250 ms de retardo.

### 2.2 Salidas de filas (T7, Motion)
- Al borrar una tarea (botón `Borrar «…»` en `li.row`), un paso de meta (mismo botón en `li.row` de `.goal`), una rutina (botón en `li.row` de `.routines`) o confirmar el borrado de un hábito (`li` de `.habits`) o de una meta (`article.goal`), el elemento sigue en el DOM y su `opacity` calculada baja de 1 a 0 mientras su `height` colapsa, durante ~180 ms con `--ease-out`.
- La mutación del store ocurre recién al terminar la salida: a los ~50 ms el elemento existe con `0 < opacity < 1`; a los ~120 ms la opacidad es menor que a los 50 ms; a los ~350 ms el elemento ya no está y el dato desapareció del store.
- Con `prefers-reduced-motion: reduce`, el elemento desaparece en el mismo frame del clic (sin fase intermedia observable).

### 2.3 Toast
- Al dispararse un aviso, `.toast[data-on]` pasa a `opacity: 1` y `translate(-50%, 0)` con transición de opacidad `--t-base` y transform `320ms --ease-out`.
- A los 4500 ms el toast inicia una salida Motion (`opacity 1→0`, `y 0→12px`, 180 ms `--ease-out`): a mitad de la salida el texto sigue presente con `0 < opacity < 1`.
- Al terminar la salida (tras el commit final de Motion) el texto queda vacío, se quita `data-on` y se limpian `opacity` y `transform` inline; un toast posterior vuelve a mostrarse con `opacity` cercana a 1. Si un aviso nuevo llega a mitad de la salida anterior, la salida se cancela, se limpian sus estilos inline y el toast vuelve a entrar.
- Con movimiento reducido, el toast se vacía sin animación.

### 2.4 Diálogos (hoja móvil / centro en escritorio)
- Abrir en móvil (≤600 px): `<dialog>` arranca desde abajo con spring crítico (`y` alto → 0, `opacity 0→1`, 0.35 s) y termina con `transform: none`.
- Abrir en escritorio: `<dialog>` escala de `.94` a 1 con fundido y `transform-origin` en el disparador, spring crítico 0.35 s.
- Cerrar por **X** (`button[aria-label="Cerrar"]`), **Escape** o **clic en el fondo**: el `<dialog>` sigue montado con `[open]` y `data-closing` durante la salida (~55 ms después del disparo); en móvil su `translateY` calculado es > 1 px y crece hacia la altura de la hoja (cierre 0.22 s, `CLOSE_EASE`); en escritorio su `opacity` baja de 1 y/o su escala baja de 1 (150 ms). Recién al terminar se desmonta (`dialog[open]` count 0 ~400 ms después).
- El `::backdrop` transiciona `background-color` y `backdrop-filter` en 150 ms; con `[data-closing]` el fondo queda transparente al final del cierre.
- Con movimiento reducido, abrir y cerrar son un fundido de opacidad de 150 ms, sin deslizamiento ni arrastre, y `.sheet-grip` no se muestra.
- Cierre por desmontaje directo del padre (envío de formulario o botón de confirmación de borrado): el diálogo se desmonta en el acto, sin animación de salida (comportamiento conocido, fuera del alcance de T7).

### 2.5 Arrastre de la hoja (móvil ≤600 px)
- Arrastrar desde `dialog .dialog-in header` mueve la hoja 1:1 con el puntero (`translateY` ≈ desplazamiento, tolerancia ±2 px).
- Arrastrar hacia arriba aplica goma elástica: `translateY` negativo con magnitud menor que el desplazamiento del puntero.
- Soltar con poco desplazamiento y baja velocidad devuelve la hoja a `y = 0`/`transform: none` con spring crítico y la deja abierta.
- Soltar con velocidad hacia abajo ≥ 700 px/s (flechazo) o con proyección de inercia más allá de la mitad de la altura cierra la hoja (`onClose` al terminar la bajada).
- En escritorio (>600 px) y con movimiento reducido el arrastre está desactivado: mover el puntero sobre el encabezado no cambia `translateY` ni cierra.

### 2.6 Arrastre e intercambio de piezas (tablero editable)
- Pulsar y mover menos de 8 px no inicia arrastre (`button.piece[data-dragging]` count 0); pasar 8 px en ratón/lápiz marca la pieza con `[data-dragging]`, la levanta con `scale(1.04)` y `z-index` 5.
- Durante el arrastre la pieza sigue al puntero 1:1 desde el punto de agarre, con goma elástica fuera de los bordes del tablero.
- La pieza bajo el puntero se resalta con `[data-target]` (una sola a la vez).
- Al soltar sobre otra pieza se intercambia el contenido en el store y ambas piezas vuelan con spring crítico (`bounce 0`, 0.35 s, velocidad de soltado) desde sus posiciones vivas; al terminar no queda `transform` inline.
- Soltar fuera del tablero conserva el orden y devuelve la pieza a su lugar con spring.
- Un clic simple (sin superar 8 px) sigue abriendo el editor «Cambiar esta pieza».
- En táctil, el arrastre arranca tras mantener ~250 ms (`TOUCH_HOLD`); mover antes cancela y deja scrollear la página.
- Con movimiento reducido el intercambio es instantáneo y no queda `transform` residual.

### 2.7 Captura rápida: FAB y botón de la barra superior (T10)
- El FAB `.fab` mide 56×56 px en móvil, está por encima del dock (a la derecha, sin solaparlo: `bottom: var(--dock-h) + var(--dock-gap) + 14px`) y oculto en escritorio; `.capture-btn` vive en la barra superior `.appbar`, a la derecha del logo (≥860 px). En ≤859 px el botón de la barra superior no se muestra: lo reemplaza el FAB.
- `.fab` y `.capture-btn` comparten la transición de `.btn` (transform/box-shadow 0.12 s `--ease-out`, fondo `--t-fast`) y el mismo lenguaje de sombra dura: hover `translate(-1px,-1px)` con sombra `4px 4px 0`, activo `translate(2px,2px)` sin sombra.
- Con movimiento reducido, `.fab` no se transforma ni transiciona.
- `.btn`, `.btn.small` y `.btn.big` tienen exactamente la misma lista de transición (mismo `transition` calculado): los botones grandes ya no son más lentos; no existe la sombra difusa de `.btn.big:hover`.

### 2.8 Dock inferior y pastilla deslizante (T7, T10)
- La navegación es **un solo dock** en todos los tamaños: `<nav class="dock">` con 5 ítems (icono + etiqueta), `position: fixed`, centrado abajo (`bottom: max(12px, env(safe-area-inset-bottom))`, `left: 50%`, `translate: -50% 0`), píldora redondeada (radio 26 px) de 470 px de ancho máximo y 57–64 px de alto. Ya no existe `.side` (barra lateral) ni `.tabs` (barra de tabs): verificado que no hay nodos `.side`/`.tabs` en el DOM ni selectores en `styles.css`.
- Existe exactamente un `.nav-pill` dentro del `.dock`, `aria-hidden="true"`, absoluto; el ítem activo (`[aria-current]`) no pinta fondo propio (lo aporta la pastilla con `--fram`, `--trazo` y `--pop-sm`).
- Al cambiar de sección, la pastilla se mueve con spring crítico (`bounce 0`, 0.35 s): ~75 ms después del cambio su centro está estrictamente entre el ítem anterior y el nuevo (medido: pastilla en x=543 con el ítem destino en x=584) y ~700 ms después coincide con el ítem activo (583 vs 584 → ±1 px).
- **Entrada del dock**: al montar la app el dock sube de `translateY(140%)` a 0 con spring (`bounce .25`, `.5 s`, `.12 s` de retardo) — muestreo real: 89.5 px → 0.44 px con un sobrepaso de −2.5 px y luego `transform: none` (estilos inline limpiados tras el commit). Ocurre **una sola vez por sesión**: al cambiar de sección el `transform` del dock sigue en `none`.
- Con `prefers-reduced-motion: reduce` la entrada es un fundido de opacidad de 200 ms (sin `translate`), y la pastilla salta directo al destino.
- La pastilla también se ve y coincide con el ítem activo dentro de las mini pantallas de la portada (`.screen .dock`, `position: absolute` dentro de la pantalla): medido pill 720 vs ítem 720 (y 665 vs 666) dentro de los límites del `.screen`.
- En Ajustes (sin ítem activo) la pastilla queda con `opacity: 0`; el dock sigue visible y el avatar de la barra superior conserva su estilo propio.
- En ≤419 px las etiquetas del dock bajan a `.62rem` (iconos de 20 px) para que los 5 ítems entren a 320 px sin desbordar.
- Hover de escritorio (`@media (hover: hover) and (pointer: fine)`): el ítem se agranda `scale(1.08)` y sube 2 px con `transition: transform 180ms var(--ease-pop)`; con movimiento reducido no hay `transform` ni transición.

### 2.9 Controles: pops con Motion (T7)
- Al elegir un ánimo (`.moods button`), el `<svg>` del botón pulsa con spring (`bounce .35`, `duration .4 s`) y al terminar (~0.4 s) no queda `transform` inline; el reposo lo da el CSS (`scale(1.12) rotate(-6deg)` en `[aria-pressed='true']`).
- Al sumar o restar un vaso (`.water .icon-btn`), el `<svg>` del vaso que cambia pulsa con el mismo spring y limpia su `transform` inline al terminar.
- Al marcar o desmarcar una hoja de hábito (`.leaves button`), el `<svg>` de la hoja pulsa con el mismo spring y limpia su `transform` inline al terminar; `aria-pressed` refleja el estado.
- Con movimiento reducido no hay pop (no se escribe `transform` inline).

### 2.10 Planta, barras y checks
- Las hojas de `.plant .leafpair` escalan con `transition: transform 640ms var(--ease-pop)` (crecimiento de la planta; se mantiene en CSS).
- El relleno de `.bar i` transiciona `width` en `--t-slow` (420 ms, `--ease-out`).
- `.focus-bar` avanza con `scaleX` y `transition: transform 520ms linear`.
- `.check svg.lucide` transiciona color/fondo/borde `--t-fast`; al presionar (`.check:active svg.lucide`) escala `.88`.
- `.icon-btn` tiene una sola regla `:active` (`.icon-btn:active:not(:disabled)`): escala `.92`.

### 2.11 Portada: coreografía de entrada
- `.landing h1 .w > span` sube palabra por palabra con `word-up` (1000 ms `--ease-out`, retardo `140ms + i*75ms`, `backwards`) desde `translate 0 115% rotate 7deg`, recortada por `.w` (`overflow: clip`).
- `.top` entra con `fade` (600 ms); `.hero-copy > :not(h1)` con `rise` (800 ms) y retardos 560 ms (`p`), 660 ms (`.hero-cta`), 760 ms (`.fine`).
- `.hero-year` (el año objetivo, `targetYear()` de `src/lib/year.ts`: desde el 8/12 es el año que entra) volvió a ser un número gigante **de fondo** (T10/S18): `<span class="hero-year">` hijo directo de `.hero`, `position: absolute; z-index: -1; right: 0; top: 50%; margin-top: -.4em`, `font-size: clamp(5.5rem, 30vw, 27rem)` (432 px a 1440), detrás del titular, del tablero y del teléfono. Es **solo contorno**: relleno tenue `color-mix(--fram 7%, transparent)` y `-webkit-text-stroke: 1.5px color-mix(--fram 46%, transparent)`, sin `text-shadow` ni `paint-order`. Entra con `year-in` (1600 ms, retardo 200 ms) desde `opacity 0`, `scale .8`, `letter-spacing .15em`. `.hero-copy::before` es un velo de `--fondo` que se desvanece hacia la derecha (hacia abajo en una columna) para que el titular y el subtítulo conserven su contraste AA sobre el compuesto. Con `prefers-reduced-motion: reduce` queda estático a `opacity 1` con el mismo contorno.
- `.hero-board .board` entra con `board-in` (1300 ms, retardo 260 ms) desde perspectiva `rotateX(22deg) rotateY(-26deg) translateZ(-120px)`.
- `.hero-phone .screen` entra con `phone-in` (1100 ms, retardo 520 ms) y luego flota con `float` (7 s, infinito, retardo 1.7 s).
- `.marquee > div` se desplaza en bucle con `marquee` (42 s, lineal, infinito, `translate -50% 0`). La cinta es horizontal y a todo el ancho (`width: 100%`, sin `rotate`), con bordes de tinta de 1.5 px arriba y abajo; no tiene animación de inclinación ni `tilt`.
- Acceso: `.auth-box` entra con `rise` (600 ms) y `.auth-side .board` con `board-in` (1200 ms, retardo 120 ms).

### 2.12 Portada: coreografía ligada al scroll (`@supports (animation-timeline: view())`)
Sin listeners de scroll; cada animación declara su `animation-timeline` y su `animation-range`:

- `.progress` — `animation-timeline: scroll(root)`: `scale` pasa de `0 1` a `1 1` a lo largo de todo el scroll del documento.
- `.hero-copy` — `scroll(root)`, rango `0 85vh`: al avanzar el scroll llega a `opacity .1`, `translate 0 -90px`, `scale .94`.
- `.hero-board` — `scroll(root)`, rango `0 100vh`: llega a `translate 0 -140px`, `rotate -6deg`, `scale 1.1`.
- `.hero-phone` — `scroll(root)`, rango `0 100vh`: llega a `translate 0 -260px`, `rotate 4deg`.
- `.hero-year` — `scroll(root)`, rango `0 120vh` (más su `year-in` de entrada): llega a `translate: 0 140px`, `opacity .5`. Vive en `.hero` por detrás de todo (z-index -1) y el velo de `.hero-copy` lo atenúa justo detrás del texto.
- `.marquee` — sin animación ligada al scroll: la cinta queda horizontal a todo el ancho mientras scrollea (sólo corre su loop `marquee`).
- `h2` de cada sección salvo `.last` y las pantallas `.screen *` — `view()`, rango `entry 5% cover 38%`: `title-in` desde `opacity 0`, `translate 0 70px`, `clip-path inset(0 0 100% 0)` hasta `opacity 1`, `translate 0 0`, `clip-path inset(-20% -10% -35% -10%)`.
- `.notes li` — `view()`, rango `entry 0% cover 34%` (2ª `6%/40%`, 3ª `12%/46%`, 4ª `18%/52%`): `note-in` desde `opacity 0`, `translate var(--dx) 180px`, `rotate var(--spin)`, `scale 1.2` hasta su lugar (con `--dx`/`--spin` distintos por nota: caen despatarradas).
- `.rail` — `view()`, rango `entry 0% cover 40%`: `rail-in` desde `opacity 0`, `translate 35% 0` hasta `opacity 1`, `translate 0`.
- `.rail figure` — `view(inline)`: `rail-focus` (efecto coverflow) con `scale .82`, `opacity .45`, `rotate y 18deg` en el borde inicial; `scale 1`, `opacity 1`, `rotate y 0deg` entre 30 % y 70 %; `scale .82`, `opacity .45`, `rotate y -18deg` en el borde final.
- `.can .vig` — `view()`, rango `entry 0% cover 45%`: `vig-in` desde `clip-path: inset(24% 18% 24% 18% round 80px)`, `scale .92` hasta `clip-path: inset(0 round 22px)`, `scale 1`. El marco usa `overflow: clip` (no `hidden`) con `border-radius: 22px` y `clip-path` redondeado para recortar sin congelar la línea de tiempo del hijo. Sus hijos (`.can .vig > *`) hacen `vig-zoom` (`scale 1.4 → 1`, rango `entry 0% cover 55%`) y quedan recortados dentro del marco redondeado.
- `.can article > div:last-child` — `view()`, rango `entry 15% cover 40%`: `text-in` desde `opacity 0`, `translate 0 50px` hasta su lugar.
- `.features li` — `view()`, rango `entry 0% cover 32%`: `feature-in` desde `opacity 0`, `translate 0 46px` hasta su lugar.
- `.folds details` (acordeones del FAQ) — `view()`, rango `entry 0% entry 100%`: `fold-in` desde `opacity 0`, `translate 90px 0` hasta su lugar.
- `.close-art` — `view()`, rango `entry 0% cover 42%`: `close-in` desde `clip-path: inset(12% 14% 12% 14% round 90px)`, `scale .88` hasta `clip-path: inset(0 round 22px)`, `scale 1`; termina en 1 al final del scroll. `.last .wrap > :not(.close-art)` lo excluye para no pisar `close-in` con `last-text`.
- `.close-art .plant` — `view()`, rango `entry 20% cover 35%`: `plant-pop` desde `opacity 0`, `scale .3`, `rotate -24deg` hasta su lugar (`opacity 1`, `scale 1`, con `transform-origin: 50% 100%`), alcanzable al final del scroll.
- `.close-checks li` — `view()`, rango `entry 0% entry 100%`: `text-in` desde `opacity 0`, `translate 0 50px`.
- `.last` (sección de cierre) — `view()`, rango `entry 0% cover 50%`: `last-in` con `clip-path` de `circle(10% at 50% 90%)` a `circle(120% at 50% 50%)` (el círculo se abre).
- `.last .wrap > :not(.close-art)` — `view()`, rango `entry 20% cover 35%`: `last-text` desde `opacity 0`, `scale .8`, `translate 0 60px` hasta `opacity 1`, `scale 1`, `translate 0` al final del scroll.
- Sin scroll timelines (Firefox u otros), la portada cae en el fallback por IntersectionObserver: `[data-io] .reveal` arranca con `opacity 0`, `translate 0 56px` y transiciona a visible (`opacity 1`, `translate 0`) con `opacity 700ms --ease-out` y `translate 1000ms --ease-out` al entrar en pantalla.
- La barra fija `.sticky` entra/sale con `translate 0 calc(100% + 1.5rem)` → `translate 0 0` en `320ms --ease-drawer` cuando `[data-on]`; oculta queda fuera de la vista (medido: `top` 908 con viewport 900, 748 con 740, 576 con 568) y su contenido está centrado en la píldora (ver 2.16).
- Los acordeones (`details::details-content`) abren con `block-size 0 → auto` en `320ms --ease-out` (`content-visibility` con `allow-discrete`); `.plus` rota a `45deg` en `var(--t-base) var(--ease-out)` con `[open]`.

### 2.13 Reglas de hover
- Los efectos de levantamiento de la portada están solo bajo `@media (hover: hover) and (pointer: fine)`:
  - `.board-link:hover` → `translateY(-3px)` (transición `--t-base`).
  - `.notes li:hover` → `rotate(0) translateY(-8px) scale(1.03)` y sombra dura `var(--pop)` (`4px 4px 0 var(--trazo-sombra)`, sin difuminado), transición `--t-slow`.
  - `.dock a:hover` → `scale(1.08) translateY(-2px)` (transición `transform 180ms var(--ease-pop)`; con movimiento reducido se anula).
  - `.rail figure:hover .screen` → `translateY(-8px)`.
  - `.can article:hover .vig` → `translateY(-6px)`.
- Retroalimentación de color/fondo al hover fuera de esa media query (comportamiento previo, se conserva): `.btn:hover:not(:disabled)` (sube 1 px con sombra dura), `.icon-btn:hover:not(:disabled)`, `.chips/segmented/daypick/themes`, `.strip button:hover`, `.leaves button:hover:not(:disabled)`, `.to-today:hover:not(:disabled)`.

### 2.14 Preferencias del sistema
- `prefers-reduced-motion: reduce`: `*, ::before, ::after` quedan con `animation: none !important`, `transition-duration: .01ms !important`, `transition-delay: 0s !important`, `scroll-behavior: auto !important`; además se anulan transforms de `.btn` en hover/activo, `.dock a:hover` y `.dock a:active`, `.chips [aria-pressed='true']`, iconos del dock y ánimo; `.fab` sin transición ni transform; `.sheet-grip` oculta y sin arrastre; `button.piece` sin transiciones; en JS: salida de filas/toast instantánea (`exitTiming`), sin pop (`popOptions` → null), pastilla sin deslizamiento (`pillOptions` → null), dock por fundido (`dockOptions` → null), diálogo por fundido de 150 ms, intercambio de tablero instantáneo.
- `prefers-reduced-transparency: reduce`: `.dock` y `dialog::backdrop` sin `backdrop-filter` (fondo sólido `--panel`), cinta de `.panel.tint`/`.letter` sólida.
- `prefers-contrast: more`: `--trazo`/`--trazo-sombra` reforzados por paleta, bordes de 2 px en paneles/botones/hojas/diálogos/toast/dock, sin `backdrop-filter` en `.dock`, rayado de `.bar i` desactivado.

### 2.15 Cursor y selección (T10/S19)
- `body`, `.shell`, `.landing`, `.fullpage` y `dialog` tienen `cursor: default`: el texto de la interfaz ya no muestra la barra de texto (I-beam) al pasar por encima.
- `cursor: pointer` solo en lo clickeable: `a[href]`, `button:not(:disabled)`, `[role=button]`, `[role=checkbox]`, `summary`, `select`, `label.upload`/`.upload`, `input[type=file]`, `input[type=range]`, ítems del dock, `.chips button`, `.segmented button`, `.daypick button`, `.themes button`, `.tones button`, `.art-grid button`, `.week-day`, `.to-today:not(:disabled)`, `.link`.
- `cursor: text` solo en campos de escritura (`input` de texto, `textarea`, `[contenteditable]`); `cursor: not-allowed` en `button:disabled`, `.btn:disabled`, `input/select/textarea:disabled`, `[aria-disabled='true']`.
- `cursor: grab` en `button.piece` y en el encabezado/agarre de la hoja móvil (`dialog .dialog-in header` ≤600 px); `grabbing` mientras se arrastra (`[data-dragging]`).
- `user-select: none` en el cromo de la interfaz (botones, `.btn`, `.icon-btn`, `.avatar`, `.dock`, `.appbar`, `.fab`, `.nav-pill`, `.segmented`, `.chips`, `.strip`, `.view-head`, `.panel-head`, `.eyebrow`, `.sec-badge`, `.chip`, `.panel h2/h3`, `.week h2`, `.leaves`, `.themes`, `.daypick`, `.tones`, `.bar`, `summary`, `.sheet-grip`).
- Queda seleccionable el contenido de la persona: `.row-text` (títulos de tareas), `.goal h2`/`.why`, `textarea` del diario y la carta, `p` de las respuestas del FAQ, `.habit-top b`, `.notes li` y los textos de la portada.

### 2.16 Portada: FAQ sobre el rayado y barra fija centrada (T10/S17)
- Cada fila del FAQ mide 64 px (2 renglones de 32 px). El `summary` tiene `padding: 8px 0 24px` con `align-items: center`: la caja de línea de la pregunta (32 px) apoya su base visual 2,4 px por encima de la línea del renglón que cae en el medio de la fila (medido: caja de texto en 14..34 de la fila 0..64, línea de rayado en 32). El divisor (`box-shadow: inset 0 -1.5px 0`) cae siempre sobre una línea del rayado (63, 127, 191, 255, 319 a 1440). Con una pregunta que envuelve (320 px) la fila pasa a 96 px (3 renglones) y las dos líneas apoyan en 32 y 64.
- La respuesta abierta usa `padding: 8px 2.5rem 24px 0` con `line-height: 32px`: cada renglón apoya su base 2,4 px por encima de una línea del rayado y el alto total crece en múltiplos de 32 (medido: 320 → 384 con una respuesta de 1 línea, 448 con 3 líneas), así el divisor siguiente sigue en la grilla y no aparece ninguna línea doble.
- `.sticky` centra su contenido en la píldora: `justify-content: center; align-items: center`, `padding` vertical simétrico y `gap`/`font-size` con `clamp()`. Medido: a 1440 el hueco izquierdo/derecho es 527.0/526.9 px y a 390 y 320 es 55.6/55.6 y 20.7/20.7; el centro vertical del texto y del botón coincide con el centro de la píldora (±0,01 px).
- El pie de la portada reserva espacio para la barra (`padding-bottom: 70px + 1rem + 2.5rem`): el último contenido queda 43,6 px (1440) / 60 px (390 y 320) por encima del borde superior de la barra.

### 2.17 Encaje sin scroll en la app (T10/S21)
- El ritmo vertical del armazón va atado a la altura de la ventana (`--u: 1dvh` con respaldo `1vh`): `--pad-y`, `--gap-y`, `--card-pad`, `--row-h`, `--h1`, `--badge` y `--board-h` son `clamp()` con mínimos usables y techos iguales a los tamaños anteriores, así que en pantallas bajas se comprimen padding, títulos, filas, tira, fila rápida, pomodoro y tableros, y en pantallas altas se ve igual que antes.
- `.cols` es multicolumna (`columns: 1` en móvil, `columns: 2` desde 860 px, `columns: 3` en ≥1100 px y ≤760 px de alto): reparte las piezas solas y equilibra las columnas (Hoy y Diario; en Diario siempre 3 columnas desde 860 px). Ajustes (`.stack.narrow`) pasa a 2 columnas desde 860 px.
- En escritorio (≥1100 px) el encabezado de Hoy y la barra de la semana comparten una fila (`.hoy-top`), y `.view` reserva `--dock-h + --dock-gap + 12px` abajo para que el dock nunca tape contenido.
- Resultado medido con cuenta nueva y datos vacíos: 0 px de desborde en las 7 vistas × 5 tamaños de escritorio (1920×925, 1536×730, 1366×650, 1280×720, 1440×900) y sin scroll horizontal. En móvil el desborde baja de 1229 a 622 px (Hoy Día a 390×740), de 1352 a 660 (360×640) y de 1472 a 684 (320×568). A 1024×500 (altura donde no entra) la vista scrollea adentro sin solapes: lo último queda por encima del dock y no hay scroll horizontal.

## 3. Qué está verificado y qué no

### Verificado (T7, con evidencia de comandos)
- `npm run typecheck`: sin errores (`tsc --noEmit`).
- `npm test`: 7 archivos, 59 tests verdes; `tests/presence.test.ts` (6 tests nuevos) escrito antes de `src/lib/presence.tsx` (RED: «Cannot find module '../src/lib/presence.tsx'»; GREEN tras implementar) y cubre `exitTiming` (0.18 s ease-out / instantáneo), `popOptions` (spring bounce .35 dur .4 / null) y `pillOptions` (spring crítico .35 / null).
- `npm run build`: `tsc --noEmit && vite build` verde.
- Playwright-core sobre Chromium (vite demo en `localhost:5199`, 1440×900, 390×844, 320×760, `t7.mjs`): 129 aserciones, 0 errores de consola:
  - salida de tarea/paso/hábito/meta: `li`/`article` presente con `0 < opacity < 1` a los ~50 ms, opacidad menor a los ~120 ms, quitado a los ~350 ms y borrado en el store; mismas medidas para el toast (a los 4500 ms sale con opacidad intermedia, se vacía, limpia inline y vuelve a entrar);
  - diálogo: por X, Escape y fondo, en móvil y escritorio, sigue montado con `data-closing` a los ~55 ms, sale con `y > 1` (móvil) o `opacity`/`scale` < 1 (escritorio) y se desmonta a los ~400 ms;
  - pastilla: una por nav, `background-color` del activo transparente, en tránsito a los ~75 ms entre dos tabs/secciones, alineada al destino ±2 px a los ~700 ms, salto instantáneo con `reducedMotion: reduce`, y alineada en las 6 mini pantallas de la portada (medición aparte);
  - pops de ánimo, agua y hoja: `aria-pressed` correcto, `transform` inline durante el pop (ánimo y agua medidos a ~60 ms), inline limpio a los ~650 ms; sin errores de consola;
  - `.btn`, `.btn.small`, `.btn.big`: `transition` computada idéntica; una sola regla `.icon-btn:active:not(:disabled)` con `scale(0.92)`;
  - 320 y 390: sin scroll horizontal de documento en las 6 secciones y la portada; `.view` sin scroll horizontal en Hoy/Metas/Hábitos/Diario/Ajustes; ningún `h1`/`h2` de vista desborda su caja (con nombre de 46 caracteres); `h1` del hero sin desborde;
  - hover de `.notes li`: transform levanta la nota y `box-shadow` calculada `rgb(61, 27, 45) 4px 4px 0px 0px` (sombra dura, sin blur).
- Regresión de flujos previos re-ejecutada en el mismo navegador: `t3.mjs` 71/71, `t4.mjs` 33/33, `t5.mjs` 68/68, todos sin errores de consola (incluye arrastre de hoja, tecla N, captura, board drag-to-swap con FLIP, descarga PNG, portada y paletas).

### Verificado (T10, con evidencia de comandos)
- `npm run typecheck`: sin errores (`tsc --noEmit`).
- `npm test`: 10 archivos, 82 tests verdes (2 nuevos en `tests/presence.test.ts` para `DOCK`/`dockOptions`, escritos antes de implementar: RED «dockOptions is not a function», GREEN 8/8 en ese archivo).
- `npm run build`: `tsc --noEmit && vite build` verde.
- Navegador: Chromium de ms-playwright manejado por **CDP directo** (`playwright-core` no está instalado en este entorno; se usó un cliente CDP propio en Node con el WebSocket nativo, contra el vite demo de `localhost:5199`). 54 aserciones de regresión, 0 errores de consola:
  - portada: 5 secciones, 3 CTA, 6 features, 4 notas, 5 pantallas del tour, 5 preguntas, cinta horizontal sin `rotate`, año `2027` de `targetYear()` con trazo de 1,5 px, FAQ abre y su alto sigue siendo múltiplo de 32 con la respuesta abierta, `.sticky` aparece al scrollear y queda centrada (horizontal y vertical), reduced-motion deja el año estático y la cinta sin animación;
  - app: sin nodos `.side`/`.tabs`, dock con 5 ítems, barra superior con logo + Capturar + avatar, FAB presente, dock `fixed` centrado a 12 px del borde, `.view` con padding inferior ≥ dock + 12, navegación por los 5 ítems del dock, Ajustes por avatar con el dock visible y la pastilla en `opacity 0`;
  - captura rápida con FAB (abre, guarda una tarea y aparece en Hoy, Escape cierra), Visión con 8 piezas arrastrables (`cursor: grab`, `data-dragging` al mover), transición de botones idéntica, salida de fila con Motion (a mitad de salida `0 < opacity < 1`, al final desaparece), Hoy con distintivo de sección, pomodoro en 25:00 y 6 chips de panel, Semana sin tira y sin scroll a 1440×900;
  - reduced-motion: dock por fundido sin `translate`; móvil 390×740: FAB de 56 px sobre el dock sin solape y sin scroll horizontal; 320×568: etiquetas del dock visibles sin desborde; 1024×500: al fondo del scroll lo último queda por encima del dock y sin scroll horizontal.
  - S18: contraste de h1 y subtítulo medido **píxel a píxel** sobre el compuesto (año + velo + fondo) en las tres paletas: h1 13,49 / 11,94 / 15,21 y subtítulo 5,87 / 5,20 / 8,25, con 0 % de píxeles bajo 4,5 (antes del velo: subtítulo 2,32 / 2,20 / 2,51 con 2–4,4 % de píxeles bajo 4,5). Análisis del año a 2× DPR: 0 píxeles con alfa efectiva > 0,62 (sin solapes de trazo ni picos de unión), tinta 21,5 % del recorte, trazo 1,5 % y relleno 14,9 %.
  - S17: geometría del FAQ y de la barra fija medida en 1440, 390 y 320 (ver 2.16).
  - S19: `getComputedStyle` de 30 elementos representativos (texto no interactivo → `default`, enlaces/botones/summary/select → `pointer`, inputs y textareas → `text`, `.leaves`/botón deshabilitado → `not-allowed`, piezas → `grab`) y de `user-select` en el cromo y en el contenido.
  - S21: tabla de desborde de `.view` en 9 tamaños × 7 vistas, antes y después (ver 2.17).
- Capturas en `vbshots/t10/` (portada 1440/390/320, tour con dock, año 2× en las 3 paletas + recortes de zoom, FAQ cerrado/abierto 1440 y 390 en rosa y noche, Hoy 1440 en rosa/salvia/noche, Hoy 390, 320 y 1024×500, Ajustes 1440).
- **No se pudieron mirar las capturas**: esta sesión no lee imágenes. La verificación de S18 es numérica (contraste píxel a píxel, histograma de alfa del trazo, detección de solapes) y el resto es geometría/estilos calculados.

### No verificado
- Firefox/Safari reales: no se probó el fallback `[data-io] .reveal` (IntersectionObserver) ni `::details-content` fuera de Chromium; sólo se verificó que el CSS existe y que en Chromium (con soporte de scroll timelines) la portada se comporta como se espera.
- Inspección visual de capturas: esta sesión no lee imágenes; toda la verificación fue programática (geometría, opacidad, transform, estilos calculados).
- Tacto real en dispositivo: el hold de 250 ms y el arrastre táctil se simularon con eventos de puntero de ratón en Chromium; no se midió la sensación en un teléfono real.
- Rendimiento: no se midió FPS ni jank en dispositivo real (sólo se respetó la regla de animar transform/opacity y usar scroll-driven CSS sin listeners).
- `prefers-reduced-transparency: reduce` y `prefers-contrast: more`: declarados en CSS, no ejercitados en el navegador durante esta verificación.
- Cierre de diálogo por desmontaje del padre (envío de formulario, confirmar borrado): instantáneo, no animado; no se verificó como animación porque no la tiene.
- Animaciones CSS no medidas en navegador (sólo declaradas y presentes): `.focus-bar` 520 ms, `.bar i` 420 ms, `.leafpair` 640 ms, `.check:active`, coreografía de entrada del hero (palabras, año, tablero, teléfono, float), `.marquee` 42 s, `.sticky` 320 ms y acordeón `details::details-content`; la coreografía de scroll de la portada se cubrió indirectamente con `t5.mjs` (cada sección llega con `opacity: 1` al recorrerla y los selectores de REVEAL existen).
