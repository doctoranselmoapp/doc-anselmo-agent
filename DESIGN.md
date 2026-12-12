# DESIGN.md — Identidad y sistema visual de Dr Anselmo

Sistema de marca, voz y diseño de **Dr Anselmo** (Issue #25). Pensado para alimentar el skill `learn-taste` y la landing page (#27) siguiendo principios de oficio visual (sombras semitransparentes en capas, sin bordes sólidos duros, tipografía editorial cálida y accesibilidad real para personas mayores).

---

## 1. Personaje y posicionamiento

- **Quién es:** **Dr Anselmo**, un médico de barrio jubilado que ya pasó por todos los trámites, conoce las leyes de memoria y te explica con paciencia mate de por medio.
- **Qué NO es:** No es un formulario gris de ministerio, no es una fintech fría ni un abogado distante que habla en latín jurídico.
- **Frase principal (tagline):**
  > **«¿Ya te podés jubilar? Preguntale a Dr Anselmo.»**
- **Subtítulo de apoyo:**
  > *Orientación inicial y clara sobre jubilación en Argentina, basada en fuentes oficiales de ANSES.*

---

## 2. Reglas de voz y tono

- **Voseo rioplatense natural:** «tenés», «podés», «confirmá», «revisá». Nunca «usted» rígido ni «tú» neutro.
- **Frases cortas y concretas:** Máximo 20–24 palabras por oración. Un dato por línea cuando hay números o requisitos.
- **Cero jerga sin traducir:** Si mencionás *PBU*, *PUAM*, *UCAP* o *SICAM*, explicalo en una frase simple al lado.
- **Siempre explicar el número (`explain-the-number`):** Cada edad, año de aporte o monto cita la norma y el artículo (ej. *Ley 24.241, Art. 19* o *Res. ANSES 327/2026*).
- **Honestidad sin dramatismo:** Si todavía no calificás, primero te dice qué falta con calma y enseguida te muestra alternativas reales vigentes.
- **Cuidado y privacidad:** Recuerda con calidez que nunca te pide tu Clave de la Seguridad Social, tu CUIL completo ni fotos de tu DNI.

| En vez de escribir… (NO) | Escribí… (SÍ) |
|---|---|
| *«El solicitante no satisface los presupuestos fácticos del Art. 19.»* | *«Todavía te faltan 1,5 años efectivos de aportes para la jubilación común. Veamos qué opciones tenés hoy.»* |
| *«Consulte normativa vigente.»* | *«Según la Ley 24.241 (Art. 19), cada 2 años de edad de más te compensan 1 año de aportes.»* |
| *«Ingrese sus datos biométricos y fiscales.»* | *«Solo necesito tu edad, sexo registrado y años aproximados de aportes. Nunca te voy a pedir tu clave ni tu CUIL.»* |

---

## 3. Dirección visual y moodboard (10 referencias)

Estética: **«Papelería de consultorio y expediente prolijo, reinterpretados en limpio»** — papel crema suave, tinta azul clásica, sellos de goma discretos y jerarquía editorial súper legible.

1. **Recetarios y fichas clínicas de papel ahuesado:** fondo crema cálido (`#FAF6EE`) que descansa la vista frente al blanco clínico puro.
2. **Tinta estilográfica azul petróleo (`#16324F`):** autoridad cercana, menos dura que el negro absoluto `#000000`.
3. **Sellos de goma administrativos reinterpretados:** bordes sutiles, ligera inclinación (`-2deg`) reservada únicamente para el *Sello de Resultado* (`APTO`, `FALTA POCO`, `A CONFIRMAR`).
4. **Carpetas manila de expediente (`#F2EADF`):** pestañas limpias para separar secciones («Tu caso», «Alternativas», «Fuentes oficiales»).
5. **Editorial impresa (The New Yorker / libros de bolsillo clásicos):** titular serif con personalidad (`Fraunces`) combinado con sans geométrica súper abierta (`Plus Jakarta Sans`).
6. **Accesibilidad para personas mayores (GOV.UK Design System):** cuerpo de texto grande (`18px` base), botones altos (`48px` mínimo), contraste ≥ 7:1 en textos clave.
7. **Superficies con profundidad táctil (Emil Kowalski / Linear craft):** tarjetas elevadas con **sombras semitransparentes multicapa** y ring translúcido `rgba(22, 50, 79, 0.08)` en lugar de bordes sólidos duros de `1px solid #ccc`.
8. **Micro-feedback sobrio:** transiciones cortas (`160ms–220ms`, `cubic-bezier(0.22, 1, 0.36, 1)`), sin rebotes exagerados y respetando siempre `prefers-reduced-motion`.
9. **Iconografía de trazo continuo:** línea de `2px` redondeada que remite a una firma manuscrita con lapicera (estetoscopio que termina en rúbrica).
10. **Citas como notas al pie visibles:** cada bloque de respuesta cierra con un bloque discreto de fuente oficial con fecha de verificación.

---

## 4. Tokens de diseño (CSS y JSON)

Los mismos tokens viven en formato estructurado en [`brand/tokens.json`](brand/tokens.json).

### Paleta de colores

| Token | Valor | Uso | Contraste sobre `#FAF6EE` |
|---|---|---|---|
| `--color-paper` | `#FAF6EE` | Fondo principal (papel crema cálido) | — |
| `--color-surface` | `#FFFDF9` | Tarjetas y contenedores elevados | — |
| `--color-folder` | `#F2EADF` | Fondos secundarios, pestañas de expediente | — |
| `--color-ink` | `#16324F` | Texto principal, titulares, logo (azul tinta) | **12.5:1 (AAA)** |
| `--color-ink-muted` | `#4A6075` | Texto secundario, etiquetas, metadatos | **6.1:1 (AA+)** |
| `--color-apto` | `#1E6B4B` | Sello «Apto», estados verificados, CTA primario | **5.9:1 (AA+)** |
| `--color-apto-soft` | `#E6F4EC` | Fondo suave de píldora/sello «Apto» | — |
| `--color-stamp-red` | `#B43E2F` | Sello de alerta, moratoria vencida, errores | **5.3:1 (AA)** |
| `--color-stamp-red-soft` | `#FCECE9` | Fondo suave de alerta | — |
| `--color-amber` | `#8F5110` | Avisos de «a confirmar» / datos de ejemplo | **6.0:1 (AA+)** |
| `--color-amber-soft` | `#FDF3DC` | Fondo de banner de disclaimer | — |

### Tipografía (accesible para adultos mayores)

- **Display / Titulares:** `'Fraunces', 'Georgia', serif` (optical sizing, peso `600`–`700`, tracking `-0.02em`).
- **Cuerpo / UI:** `'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif` (peso `400`–`600`).
- **Datos / Normas / Citas:** `'JetBrains Mono', ui-monospace, monospace` (números tabulares `font-variant-numeric: tabular-nums` para montos y años).
- **Tamaño base mínimo:** **`18px`** (`1.125rem`), `line-height: 1.6`. Nunca usar texto interactivo menor a `15px`.

### Radios y sombras (estilo Emil Kowalski — sin bordes sólidos duros)

```css
:root {
  /* Colores */
  --color-paper: #FAF6EE;
  --color-surface: #FFFDF9;
  --color-folder: #F2EADF;
  --color-ink: #16324F;
  --color-ink-muted: #4A6075;
  --color-apto: #1E6B4B;
  --color-apto-soft: #E6F4EC;
  --color-stamp-red: #B43E2F;
  --color-stamp-red-soft: #FCECE9;
  --color-amber: #8F5110;
  --color-amber-soft: #FDF3DC;

  /* Tipografía */
  --font-serif: "Fraunces", Georgia, "Times New Roman", serif;
  --font-sans: "Plus Jakarta Sans", Inter, system-ui, -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  /* Radios */
  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-pill: 9999px;

  /* Sombras semitransparentes multicapa (reemplazan bordes sólidos) */
  --shadow-hairline: 0 0 0 1px rgba(22, 50, 79, 0.08);
  --shadow-card:
    0 0 0 1px rgba(22, 50, 79, 0.07),
    0 2px 4px -1px rgba(22, 50, 79, 0.05),
    0 12px 24px -6px rgba(22, 50, 79, 0.08);
  --shadow-elevated:
    0 0 0 1px rgba(22, 50, 79, 0.09),
    0 6px 12px -2px rgba(22, 50, 79, 0.08),
    0 24px 48px -12px rgba(22, 50, 79, 0.14);
  --shadow-button:
    0 0 0 1px rgba(22, 50, 79, 0.12),
    0 1px 2px rgba(22, 50, 79, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);

  /* Movimiento */
  --ease-out-quint: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-fast: 160ms;
  --duration-base: 220ms;
}
```

---

## 5. Componente insignia: Sello de resultado

El elemento memorable de Dr Anselmo (para el criterio *«Do I remember it?»*) es el **Sello de Resultado** al comienzo de cada evaluación:

| Estado | Texto del sello | Color tinta | Fondo |
|---|---|---|---|
| Elegible | `APTO · INICIAR TRÁMITE` | `#1E6B4B` | `#E6F4EC` |
| Falta poco / con alternativas | `FALTA POCO · VER OPCIONES` | `#8F5110` | `#FDF3DC` |
| Caso complejo / derivación | `CONSULTAR ANSES 130` | `#B43E2F` | `#FCECE9` |

---

## 6. Assets exportados en `brand/`

| Archivo | Dimensiones | Uso |
|---|---|---|
| [`brand/logo.svg`](brand/logo.svg) | 420 × 112 | Logo horizontal completo (header de landing y README) |
| [`brand/logo-mark.svg`](brand/logo-mark.svg) | 512 × 512 | Isotipo cuadrado (estetoscopio-firma + monograma «DA») |
| [`brand/favicon.svg`](brand/favicon.svg) | 64 × 64 | Favicon SVG nítido para navegadores |
| [`brand/avatar.svg`](brand/avatar.svg) / `brand/avatar.png` | 512 × 512 | Avatar listo para subir a **Agentverse** y **ASI:One** |
| [`brand/og-image.svg`](brand/og-image.svg) / `brand/og-image.png` | 1200 × 630 | Open Graph para compartir en WhatsApp, X y galería |
| [`brand/tokens.json`](brand/tokens.json) | — | Tokens estructurados para la landing (#27) |
