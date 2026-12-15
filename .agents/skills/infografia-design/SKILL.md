---
name: infografia-design
description: Crea y adapta infografías animadas, geométricas, en HTML/CSS/JS autocontenido (sin frameworks) partiendo siempre de un template existente en infografias/templates/. Usa logos oficiales de marca (svgl, simple-icons, gilbarbara/logos) en vez de dibujarlos a mano; si un logo no se encuentra en ninguna fuente pública, PARA y pregunta al usuario. Todo template lleva únicamente el logo de GuruSup arriba a la izquierda (sin más cabecera ni pie de página) y respeta una rejilla estrictamente geométrica (columnas hermanas siempre del mismo alto y ancho). Usar siempre que se pida crear, adaptar, mejorar o revisar una infografía de GuruSup.
license: MIT
metadata:
  version: "1.0"
---

# Infografía Design

Infografías animadas, geométricas, estilo "líneas con el movimiento de la información" (conectores SVG con pulsos que viajan, nodos que aparecen en cascada, contadores que suben). Salen como un único `.html` autocontenido: sin React, sin build step, sin dependencias externas — CSS puro + JS vanilla + SVG inline. Se publican como Artifact normal (no como canvas de Claude Design).

No lees esta skill para dibujar diagramas técnicos (arquitectura, flowcharts, ER...) — para eso está `diagram-design`. Esta skill es para infografías de producto/negocio: posters con storytelling de datos de la empresa.

---

## 0. Regla de oro: nunca partas de cero

Toda infografía nueva empieza copiando un `.html` de `infografias/templates/<nombre>/` y adaptando su contenido. Nunca escribas un layout desde cero si ya existe un template que se parezca — cópialo, y edita solo lo que cambia (copy, datos, logos, número de tarjetas). Si de verdad no hay ningún template que encaje, dilo antes de improvisar uno nuevo, y cuando quede bien, guárdalo también como template nuevo en `infografias/templates/` para la próxima vez.

Los templates son la fuente de verdad del sistema visual (tipografía, colores, radios, timings de animación). No los reinventes por infografía: si necesitas un ajuste de estilo que aplicaría a todos, cámbialo en el template y en las infografías activas que quieras mantener sincronizadas — no diverjas en silencio.

### Dos variantes de estilo por template: genérica vs GuruSup

Cada `infografias/templates/<nombre>/` trae dos versiones del mismo layout:

- **`<nombre>.html`** (raíz de la carpeta) — la variante **genérica/de ejemplo**: redondeada, con sombra suave en las tarjetas, tipografía Geist con Poppins como alternativa configurable. Es la que sirve de muestra pública del sistema de variables (tipografía / color / forma / movimiento) y la que se publica tal cual en el repositorio de GitHub. Úsala cuando construyas una infografía para un tercero, una demo del sistema, o cualquier caso que no sea contenido real de GuruSup.
- **`<nombre>/gurusup/<nombre>.html`** — la variante que **cumple el canon real de marca** (`resources/marca/design-system.md` + `resources/marca/LEEME.md`): esquinas cuadradas por defecto (`--shape:0`), sin `box-shadow` en ningún sitio (la separación es solo por borde), fondo de papel cálido `#F8F9F2` (nunca blanco puro), tokens de color exactos del canon (`--ink:#1D1E1A`, `--muted:#6E6C60`, `--line:#E5E5E5`), familia tipográfica cerrada (solo Geist, sin Poppins), y el verde de marca (`--accent`) reservado a un único acento puntual por póster en el sitio donde el canon lo permite explícitamente — nunca como color por defecto de cada conector. **Usa siempre esta variante cuando la infografía sea contenido real de GuruSup** (interno, para publicar en canales de la empresa, o cualquier entrega que lleve la marca real).

Reglas para no romper el paralelismo entre las dos variantes:

- Los círculos y píldoras genuinos (`border-radius:999px`, marcadores circulares, botones tipo cápsula) van con el valor fijo `999px`, **nunca** `calc(999px * var(--shape))` — un círculo es una elección de forma, no una esquina, y el canon lo deja intacto en ambas variantes por igual.
- El verde de marca (`--accent`) solo aparece en la variante GuruSup donde hay un rol permitido por el canon: el nodo terminal de un flujo/ciclo (marco sólido, una vez por póster — p. ej. el último paso, el "Hoy" de una línea de tiempo, el núcleo de un ciclo, el hub de un hub-and-spoke), o el relleno de una barra de progreso/ranking. Si un template no tiene un nodo terminal ni una barra real (una matriz, una comparativa sin ganador), **no le añadas un acento artificial** — el canon prohíbe expresamente "gastar" el verde en algo que no sea real, verificado o el final de un flujo.
- Si creas un template nuevo a partir de un mockup o de otro origen, constrúyelo primero en su variante genérica siguiendo esta skill, y luego genera su pareja en `gurusup/` aplicando exactamente estas reglas — nunca al revés, y nunca solo una de las dos sin la otra.

---

## 1. Regla geométrica: columnas hermanas, mismo alto y mismo ancho — siempre

Esto es lo que hace que una infografía se sienta "geométrica" en vez de improvisada. Nunca debe pasar que, en una fila de N tarjetas/columnas paralelas, una termine más alta o más corta que las demás porque su contenido pesa distinto.

- Toda fila de columnas paralelas va en `display:grid` con `grid-template-columns` fijo (fracciones `fr` o píxeles, nunca `auto` dejando que el contenido decida el ancho) y **`align-items:stretch`** (es el valor por defecto de CSS grid — no lo pises con `align-items:start` ni `flex-start`). Esa fue exactamente la causa del fallo detectado: una fila con `align-items:start` deja que cada tarjeta se encoja a su propio contenido en vez de estirarse a la altura de la más alta.
- Si usas `display:flex` en vez de grid para una fila de tarjetas, aplica igualmente `align-items:stretch` (el default de flex ya es stretch — el fallo típico es que alguien lo sobrescriba a `flex-start`).
- Verifica visualmente antes de dar por terminada cualquier infografía con columnas paralelas: todas las tarjetas de una misma fila deben tener el mismo borde inferior, alineado en línea recta.
- El contenido interno de cada tarjeta puede variar en cantidad, pero la tarjeta (fondo blanco, borde, radio) se estira para llenar el hueco — nunca deja espacio vacío desalineado entre tarjetas hermanas ni corta contenido a mitad de línea sin cuidar el resultado.

Más geometría de base heredada del template (no la rompas sin que te lo pidan): bordes de 1px en `#E5E5E1`, radios de 11px en tarjetas, separaciones de 16-18px, conectores SVG entre secciones (líneas finas + puntos + "viajeros" que fluyen sin fin marcando el flujo de información), tipografía Geist (Variable para texto, Mono Variable para datos/etiquetas técnicas).

---

## 2. Cabecera y pie: solo el logo de GuruSup, arriba a la izquierda

Ningún template lleva más cabecera ni pie de página que el logotipo de GuruSup. Nada de marcas de esquina decorativas, iconos de marca adicionales, barras de pie, ni texto de cabecera aparte del propio contenido de la infografía.

- Logo fuente: `resources/marca/logos/logo-light.svg` (relleno negro — para fondos claros, el caso normal de estos templates) o `resources/marca/logos/logo-dark.svg` (relleno blanco — solo si el poster tiene fondo oscuro), rutas relativas a la raíz del proyecto (`Content_os_gurusup/`).
- **Siempre monocromo, en blanco o negro — nunca a color.** Usa el SVG tal cual viene (todos sus `path` en `fill="black"` o, en la variante oscura, `fill="white"`); no repintes el diamante ni ninguna parte con el verde de acento (`#2ECF8F`) ni con ningún otro color de la paleta, por mucho que combine con el resto del poster. Blanco sobre fondo oscuro, negro sobre fondo claro — sin excepción.
- Colócalo en la esquina superior izquierda del poster, como único elemento de cabecera, a un ancho fijo (≈120-140px de ancho; el SVG original mide 1243×254, mantén su proporción ~4.9:1) y con el mismo margen que uses para el padding del poster (en el template base, 50px desde el borde).
- El H1 / título de la infografía va debajo del logo, no al lado ni sustituyéndolo.
- Si un template antiguo tiene otros adornos de cabecera/pie (ticks de esquina, un glifo de marca aparte, etc.), quítalos al adaptarlo — esos elementos quedan retirados de norma, no solo en el caso puntual que los señaló.

---

## 3. Logos de marca: siempre oficiales, nunca dibujados a mano

Cuando la infografía menciona una herramienta, proveedor o marca externa (Vercel, Stripe, Slack, Notion, la marca que sea) el logo se **busca**, no se inventa ni se aproxima con un icono genérico dibujado a ojo.

### Orden de búsqueda

1. **`.claude/skills/infografia-design/assets/`** (esta misma carpeta) — mira aquí PRIMERO. Aquí viven los logos que el usuario ya proporcionó a mano en el pasado porque ninguna fuente pública los tenía (herramientas internas de GuruSup, marcas muy nuevas o de nicho). Nombre de archivo: `<slug>.svg` (slug en minúsculas, sin espacios — p. ej. `paperclip.svg`).
2. **[svgl.app](https://svgl.app)** — logos a todo color, con variante `light`/`dark` cuando la marca la tiene. API completa: `https://api.svgl.app`.
3. **[Simple Icons](https://simpleicons.org)** — color de marca oficial (un solo color), cobertura enorme (~3000 marcas tech/SaaS). CDN: `https://cdn.simpleicons.org/<slug>`.
4. **[gilbarbara/logos](https://github.com/gilbarbara/logos)** — fallback a todo color desde GitHub, índice en `logos.json`.

Usa el script ya preparado en vez de reimplementar la búsqueda:

```bash
python3 .claude/skills/infografia-design/scripts/fetch_logo.py <ruta_salida.svg> <candidato1> [candidato2...] [--bg light|dark]
```

Pasa varios candidatos cuando el nombre visible no coincide con el nombre de marca (p. ej. para una tarjeta "Neon Postgres" prueba `"neon postgres" neon`). El script hace *match* por token completo (no por subcadena de caracteres) para evitar falsos positivos — nunca baja un logo "parecido" ni aproximado; o encuentra el correcto o falla limpio. Antes de llamar al script, comprueba tú primero a mano si ya existe `assets/<slug esperado>.svg` (paso 1) para no gastar una llamada de red en algo que el usuario ya dio.

Cuando el script imprime `FOUND: <fuente> -> <ruta>`, usa ese SVG tal cual (puedes recortar su `viewBox`/tamaño para encajarlo, pero no le cambies el trazo ni el color salvo que la marca tenga variante light/dark explícita para elegir).

### Cuando no se encuentra

Si el script termina en `NOT_FOUND` (agotadas las tres fuentes): **para y pregúntale al usuario** — no dibujes un logo aproximado, no uses un icono genérico "parecido", no sigas construyendo el resto de la infografía dejando ese hueco para luego. Dile qué marca no encontraste y pídele el archivo (SVG o PNG). Cuando el usuario te lo pase:

1. Guárdalo en `.claude/skills/infografia-design/assets/<slug>.svg` (o `.png` si no viene en vectorial) — así la próxima infografía que mencione esa misma marca lo encuentra ya en el paso 1, sin volver a preguntar.
2. Continúa la infografía con ese logo.

Este flujo es precisamente para marcas internas o poco comunes que las fuentes públicas nunca van a tener (herramientas propias de GuruSup, productos muy nuevos, clientes concretos) — con el tiempo `assets/` se convierte en el catálogo de esos logos "raros" ya resueltos.

---

## 4. Construcción técnica

- Un único archivo `.html`: `<style>` con las variables de marca + keyframes, marcado con estilos inline (así el editor de Design Components lo habría hecho, y es fácil de tocar tarjeta a tarjeta), `<script>` vanilla al final.
- Animación de entrada en cascada: cada bloque tiene su propio `animation: <keyframe> <dur> <easing> <delay> both` — sube el delay progresivamente para que la infografía se "construya" de arriba a abajo/izquierda a derecha.
- Conectores entre secciones: SVG con `viewBox` fijo, líneas con `stroke-dasharray`/`stroke-dashoffset` animados para el trazo, puntos que hacen pop, y "viajeros" (`stroke-dasharray:"6 240"` + `animation: flow ... infinite`) que recorren la línea sin parar — es la firma visual de "líneas con movimiento de la información" del sistema.
- Contadores: cuenta desde 0 hasta el valor real con `requestAnimationFrame` y easing cúbico, no lo dejes estático.
- Bucle: guarda cada `replay()` que reinicie las animaciones declarativas (quitar `animation`, forzar reflow, devolverla) cada 10-15s, para que un poster dejado en bucle en una pantalla se siga "construyendo" solo.
- Nada de dependencias de red salvo Google Fonts si hace falta una tipografía que no esté ya embebida — todo lo demás (fuentes de marca, logos) va embebido como base64 o SVG inline para que el archivo funcione offline y como Artifact.
- Fuentes de marca (Geist) ya están embebidas en los templates existentes — cópialas del template, no las vuelvas a descargar.

## 5. Variables modificables: tipografía, color, forma y movimiento

Todo template nuevo (los de `infografias/templates/flujo-lineal/`, `linea-tiempo/`, `matriz-2x2/` y `embudo/` ya lo siguen; úsalo como referencia) expone un bloque `:root{...}` al principio del `<style>`, justo después de las fuentes embebidas, con estas variables — y solo estas se tocan para adaptar el template a un caso nuevo, nunca reescribas las reglas de abajo:

- **`--font-display`**: `"Geist Variable", ui-sans-serif, system-ui, sans-serif` por defecto (marca GuruSup). Todas las declaraciones de fuente del documento usan `var(--font-display)` en vez de un nombre de fuente literal. Como alternativa siempre queda cargada por Google Fonts (`<link>` en el `<head>`) la tipografía Poppins — cambia la variable a `"Poppins", sans-serif` para activarla. Si al cambiar de fuente algún chip/etiqueta muy estrecho hace *wrap* de una a dos líneas, ensancha esa etiqueta puntual; no es un fallo del sistema de variables.
- **Color**: variables `--bg`, `--card`, `--ink`, `--muted`, `--faint`, `--line`, `--accent` (y `--chip` cuando el layout tiene filas con fondo gris, como en la matriz 2×2). Cambia estos valores para adaptar la paleta a un cliente o tema sin tocar el resto del marcado.
- **Forma — `--shape`**: escala de 1 (esquinas redondeadas, el valor de fábrica) a 0 (esquinas cuadradas). Cada `border-radius` del template se escribe como `border-radius:calc(<Npx> * var(--shape))` en vez de un valor fijo, así que cambiar una sola variable cuadra o redondea absolutamente todas las tarjetas, chips y marcadores a la vez. Acepta valores intermedios (p. ej. `0.4`) para un redondeo sutil.
- **Movimiento de flechas — `--arrows-motion`**: `block` (por defecto) o `none`. Los conectores SVG siempre llevan su línea discontinua + cabeza de flecha estática (eso no se apaga nunca, es la estructura). Por encima, un `<g style="display:var(--arrows-motion)">` añade viajeros de color `--accent` con `stroke-dasharray:"6 240"` + `animation:flow ... infinite` — poniendo la variable a `none` se ocultan esos viajeros y el conector queda completamente estático.

Reglas de implementación:

- Todas las variables viven en un único bloque `:root{}`, comentado por grupo (Tipografía / Color / Forma / Movimiento), para que adaptar el template sea "cambiar 6-8 líneas arriba del todo", nunca tocar el marcado de cada tarjeta.
- El marcado usa `var(--token)` y `calc(Npx * var(--shape))` en línea, dentro de los propios `style="..."` inline — no muevas estos valores a una hoja de estilo aparte, así se mantiene "fácil de tocar tarjeta a tarjeta" (regla de la sección 4).
- Los `<image-slot>` u otros placeholders de icono se resuelven como un único `<symbol id="icon-node">` genérico definido una vez (SVG oculto al principio del `<body>`) y referenciado con `<svg><use href="#icon-node"></use></svg>` en cada hueco — evita repetir el `<path>` decenas de veces y deja claro que ese icono es un placeholder a sustituir por el icono/logo real de cada caso de uso.
- Al construir un template nuevo a partir de un mockup de Design Components (`.dc.html`) que use atributos SVG en camelCase (`strokeWidth`, `markerEnd`, `strokeDasharray`...), conviértelos a kebab-case (`stroke-width`, `marker-end`, `stroke-dasharray`...) — un HTML plano abierto en el navegador (no JSX) ignora la mayoría de esos atributos camelCase y los conectores no se verían.

## Ver el resultado

Antes de darlo por bueno, ábrelo en un navegador local (servidor HTTP simple + `mcp__claude-in-chrome__*`, o el skill `captura-web` si solo hace falta una captura) y espera a que termine la animación de entrada antes de mirarlo o capturarlo — con delays de hasta 2-3s en las últimas tarjetas, una captura tomada demasiado pronto muestra el poster a medio aparecer.
