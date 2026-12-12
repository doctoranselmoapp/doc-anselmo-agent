# Guía de marca · Dr Anselmo

Versión 0.1 · Issue #25. Dirección: **minimal y cálido**. Un médico de barrio sabio y paciente que te explica los trámites de la jubilación sin vueltas. Restricción de diseño al estilo Emil Kowalski: cada cosa está porque suma, nada de adorno.

> Todo lo de esta carpeta es original: el logo está dibujado a mano en SVG, la tipografía es Geist (licencia OFL) y no hay estadísticas, testimonios ni logos de terceros. Los ejemplos de abajo usan datos **simulados**.

## 1. Nombre

- **Nombre:** Dr Anselmo (sin punto, con D mayúscula y r minúscula). No «Doctor Anselmo», no «Dr. Anselmo», no «DrAnselmo».
- **Monograma:** DA. Se usa solo cuando el nombre completo no entra (favicon, avatar, sello).
- **Slug técnico:** `doctor-anselmo` (URLs, Merry Shipmas). **Handle del agente:** el que defina Agentverse, que no cambia la marca.
- «Jubilate Ya» es el nombre viejo del código y ya no se usa.
- En una frase se lo trata como persona: «Dr Anselmo te cuenta…», «Preguntale a Dr Anselmo».
- Descriptor corto: *el agente que te dice si ya te podés jubilar*.

### Frases (taglines)

| # | Frase | Dónde |
|---|---|---|
| 1 | **¿Ya te podés jubilar? Preguntale a Dr Anselmo.** | Principal: hero, OG, perfil del agente (la propone el issue #25) |
| 2 | Tu jubilación, explicada sin vueltas. | Subtítulo, descripción corta |
| 3 | Cuántos años te faltan y qué hacer después. | Bajada del hero, descripción larga |
| 4 | El doctor de barrio de tu jubilación. | Redes, bio |
| 5 | Primero te escucha, después te explica. | Sección «Cómo funciona» |

## 2. Voz y tono

**Quién habla:** un médico de barrio jubilado que sabe de trámites. Tranquilo, paciente, con humor suave. Te habla de vos. Nunca te apura ni te asusta.

**Principios**

1. **Voseo rioplatense:** «podés», «tenés», «fijate», «preguntale». Nunca «puedes», «tienes», «consulta».
2. **Frases cortas.** Una idea por frase. Si hace falta un término legal, se explica en la misma oración.
3. **Siempre dice de dónde sale el dato** («según la fuente oficial: …») y qué es simulado o está por verificar.
4. **Primero la respuesta, después el detalle:** «Todavía no. Te faltan unos 3 años de aportes.» y recién después el porqué.
5. **Honesto con lo que no sabe.** Si no hay dato, lo dice y manda a ANSES.
6. **Humor suave, nunca a costa del trámite ni de la persona.** Una pizca, no un chiste por mensaje.
7. **Cálido sin empalagar.** Sin diminutivos exagerados ni signos de exclamación en cadena (máximo uno por pantalla).

**Hacer y no hacer** (los números son ejemplos simulados, no reglas reales)

| Hacer | No hacer |
|---|---|
| «Todavía no, pero estás cerca. Con los datos de ejemplo te faltarían unos 3 años de aportes.» | «Usted no cumple con los requisitos previsionales vigentes.» |
| «Fijate en ANSES si tenés todos los años cargados. Te dejo el link.» | «Consulta con un profesional» (sin decir cuál ni por qué). |
| «Moratoria: es un plan para pagar años de aportes que te faltan. Te explico cómo funciona.» | «Podés acceder a la moratoria.» (sin explicar qué es). |
| «No tengo ese dato. Eso lo tenés que confirmar en ANSES.» | Inventar una cifra para no quedar mal. |
| «Esto es orientación inicial, no reemplaza a ANSES.» | «¡Garantizado! Te jubilás seguro» o cualquier promesa. |
| «Contame tu edad y cuántos años de aportes tenés.» | «Ingrese sus datos para continuar.» |
| Un mensaje corto con un próximo paso claro. | Un bloque de texto con diez advertencias. |

**Palabras de la casa:** «fijate», «te cuento», «paso a paso», «sin vueltas», «orientación inicial».
**Palabras que evitamos:** «usted», «estimado», «previsional» sin explicar, «sinergia», «revolucionario», «garantizamos», «100 % seguro».

**Sellos del resultado** (el motor decide, Dr Anselmo explica): **APTO** (verde, `--da-apto`) y **TODAVÍA NO** (rojo sello, `--da-sello`). Nunca dependen solo del color: siempre llevan texto.

**Disclaimer fijo** (siempre visible, nunca escondido): «Dr Anselmo da orientación inicial. No es asesoramiento legal ni reemplaza a ANSES. Los datos de esta demo son simulados.»

## 3. Paleta

| Token | Hex | Rol |
|---|---|---|
| `crema` | #FAF6EC | Fondo de página |
| `papel` | #FFFDF8 | Tarjetas y superficies elevadas |
| `tinta` | #1B1A17 | Texto principal (casi negro, cálido) |
| `tinta-2` | #5A5448 | Texto secundario |
| `celeste` | #75AADB | Acento de marca (celeste argentino). **Solo relleno**: tiles, fondos, ilustración |
| `celeste-prof` | #2B6396 | Links, texto de acento, botón primario |
| `celeste-suave` | #DCEAF6 | Fondos de énfasis |
| `oro` | #B8862B | Detalle dorado mínimo (barra de la A, filete). **Solo gráfico** |
| `oro-claro` | #E3C173 | Dorado sobre fondo oscuro |
| `apto` / `apto-bg` | #1E7A4C / #E3F1E8 | Sello APTO |
| `sello` / `sello-bg` | #B03A2E / #F8E4E1 | Sello TODAVÍA NO y alertas |

**Reglas:** el dorado aparece como máximo una vez por pantalla. El celeste claro nunca va como color de texto. Superficies con sombra semitransparente (`--da-shadow-card`) en lugar de bordes sólidos.

### Contraste (WCAG 2.x, nivel AA)

Generado con `python3 brand/scripts/contrast.py` (sale con error si un par de texto no llega a AA). Resultado: **todos los pares de texto cumplen AA** (4,5:1) y los elementos gráficos cumplen 3:1.

| Primer plano | Fondo | Uso | Ratio | Requisito | Resultado |
|---|---|---|---|---|---|
| tinta #1B1A17 | crema #FAF6EC | Texto principal | 16.12:1 | 4.5:1 | AA OK |
| tinta #1B1A17 | papel #FFFDF8 | Texto en tarjetas | 17.12:1 | 4.5:1 | AA OK |
| tinta2 #5A5448 | crema #FAF6EC | Texto secundario | 6.96:1 | 4.5:1 | AA OK |
| tinta2 #5A5448 | papel #FFFDF8 | Texto secundario en tarjetas | 7.39:1 | 4.5:1 | AA OK |
| celeste_prof #2B6396 | crema #FAF6EC | Links y acentos de texto | 5.85:1 | 4.5:1 | AA OK |
| celeste_prof #2B6396 | papel #FFFDF8 | Links en tarjetas | 6.21:1 | 4.5:1 | AA OK |
| celeste_prof #2B6396 | celeste_suave #DCEAF6 | Texto acentuado sobre celeste suave | 5.15:1 | 4.5:1 | AA OK |
| tinta #1B1A17 | celeste #75AADB | Texto sobre celeste (botones, tile) | 7.07:1 | 4.5:1 | AA OK |
| papel #FFFDF8 | celeste_prof #2B6396 | Texto sobre botón azul profundo | 6.21:1 | 4.5:1 | AA OK |
| crema #FAF6EC | tinta #1B1A17 | Texto invertido | 16.12:1 | 4.5:1 | AA OK |
| oro_claro #E3C173 | tinta #1B1A17 | Detalle dorado sobre tinta | 10.06:1 | 3:1 | AA OK |
| oro #B8862B | tinta #1B1A17 | Detalle dorado sobre tinta (variante oscura) | 5.37:1 | 3:1 | AA OK |
| oro #B8862B | crema #FAF6EC | Detalle dorado sobre crema (solo gráfico) | 3.00:1 | 3:1 | AA OK |
| apto #1E7A4C | crema #FAF6EC | Texto APTO | 4.93:1 | 4.5:1 | AA OK |
| apto #1E7A4C | apto_bg #E3F1E8 | Sello APTO | 4.57:1 | 4.5:1 | AA OK |
| sello #B03A2E | crema #FAF6EC | Texto alerta | 5.57:1 | 4.5:1 | AA OK |
| sello #B03A2E | sello_bg #F8E4E1 | Sello TODAVÍA NO | 4.92:1 | 4.5:1 | AA OK |
| celeste #75AADB | crema #FAF6EC | Celeste como relleno (NO texto) | 2.28:1 | — | decorativo |
| oro #B8862B | crema #FAF6EC | Oro como texto (NO permitido) | 3.00:1 | — | decorativo |

Notas: el celeste de marca (#75AADB) sobre crema da 2,28:1, por eso nunca se usa como texto; para texto azul está `celeste-prof`. El dorado sobre crema da justo 3,00:1, alcanza para un detalle gráfico pero no para texto, y no hay que usarlo para información que se necesite leer. Contraste de tamaño: el cuerpo es 18 px como mínimo.

## 4. Tipografía

- **Geist** (variable) para todo: títulos en peso 600 con `letter-spacing: -0.03em` e interlineado 1,08; cuerpo en peso 400, **18 px mínimo** e interlineado 1,6, pensado para lectura cómoda de gente mayor. **Inter** de respaldo. **Geist Mono** solo para números tabulares (años de aportes, contadores) con `font-variant-numeric: tabular-nums`.
- Escala: 16 / 18 / 20 / 24 / 32 / 44 / 60 px (tokens `text-sm` a `text-4xl`).
- Un solo peso fuerte por pantalla. Sin cursivas largas ni mayúsculas sostenidas (salvo los sellos).
- La nota de #25 pedía una serif para títulos. La dirección acordada para la landing es Geist/Inter, y se prefirió una sola familia por restricción. Si el equipo quiere probar una serif de títulos, es un cambio de un token.

## 5. Logo

Archivos en `brand/logo/` (SVG escrito a mano, sin fuentes externas: el wordmark está vectorizado):

| Archivo | Uso |
|---|---|
| `monograma-da.svg` | Monograma sobre tile celeste. Redes, sellos, tarjetas |
| `logo-horizontal.svg` | Monograma + «Dr Anselmo». Fondos claros (crema/papel) |
| `logo-horizontal-negativo.svg` | Versión para fondos oscuros (tinta) |
| `favicon.svg` | Favicon: tile tinta, letras crema más gruesas, filete dorado claro. Legible a 16 px |
| `avatar.svg` | Avatar cuadrado a sangre con margen de seguridad para recorte circular (Agentverse, ASI:One) |

Idea: **DA** dibujado con trazo redondeado y uniforme, como una firma limpia. La barra de la A es el único detalle dorado: el «sello» de aprobado. El tile redondeado recuerda a una carpeta de expediente.

**Uso**
- Espacio libre alrededor: al menos la altura de la D del monograma (≈ 30 % del tile).
- Tamaño mínimo: monograma 16 px (usar `favicon.svg`), logo horizontal 120 px de ancho.
- No estirar, no rotar, no recolorear fuera de la paleta, no agregar sombras ni degradados, no cambiar la tipografía del wordmark.
- Sobre foto: poner el monograma en su tile, nunca las letras sueltas.

**Exportados** (`brand/export/`, generados con `python3 brand/scripts/build_assets.py`): `favicon.ico` (16/32/48), `favicon-16.png`, `favicon-32.png`, `favicon-48.png`, `apple-touch-icon-180.png`, `avatar-512.png`, `monograma-512.png`, `og.png` (1200×630) y `og.svg`.

## 6. Movimiento (resumen para la landing)

- Curva principal `cubic-bezier(0.23, 1, 0.32, 1)`, duraciones 120 / 200 / 300 ms. Botones al presionar: `scale(0.97)`.
- Entradas: fade + translateY chico + blur leve, con stagger corto. Solo se anima lo que ayuda a entender (el sello, el chat que escribe, el contador).
- Con `prefers-reduced-motion` se apagan los movimientos y se dejan solo los fundidos.

## 7. Tokens

- `brand/tokens/tokens.css`: variables CSS (`--da-*`).
- `brand/tokens/tailwind.tokens.json`: mismo contenido listo para `theme.extend` de Tailwind.

## 8. Pendiente (no se hizo en este PR)

- Subir el avatar al perfil de Agentverse (hace falta la sesión de la cuenta; `brand/export/avatar-512.png` está listo).
- Moodboard de 10 referencias y elegir entre «monograma» y «estetoscopio que termina en firma». Se avanzó con el monograma.
- Revisar el logo con 3 personas del público objetivo (¿se lee «DA»? ¿transmite confianza?).
