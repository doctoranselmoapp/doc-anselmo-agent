# DESIGN.md · Dr Anselmo

Resumen operativo para humanos y agentes (alimenta el skill `learn-taste`). Detalle completo en [brand/BRAND.md](brand/BRAND.md).

**Marca:** Dr Anselmo, el doctor de barrio de tu jubilación. Minimal, cálido, claro. Frase: «¿Ya te podés jubilar? Preguntale a Dr Anselmo.»

## Tokens (valores en brand/tokens/tokens.css)
- Fondo `crema` #FAF6EC · tarjetas `papel` #FFFDF8 · texto `tinta` #1B1A17 · secundario `tinta-2` #5A5448
- Acento `celeste` #75AADB (solo relleno) · `celeste-prof` #2B6396 (texto/links/botón) · `oro` #B8862B (detalle gráfico, una vez por pantalla)
- Sellos: `apto` #1E7A4C · `sello` #B03A2E (siempre con texto)
- Tipografía: Geist (Inter de respaldo), cuerpo ≥ 18 px, títulos 600 con tracking -0.03em
- Radios 8 / 12 / 20 · sombras semitransparentes en vez de bordes sólidos · easing `cubic-bezier(0.23, 1, 0.32, 1)`, 120/200/300 ms, press `scale(0.97)`, respetar `prefers-reduced-motion`

## Reglas de voz
1. Voseo rioplatense, frases cortas, sin jerga legal sin explicar.
2. Primero la respuesta, después el detalle.
3. Siempre cita la fuente y marca lo simulado o por verificar.
4. Nunca promete ni inventa cifras; ante la duda manda a ANSES.
5. Humor suave, máximo una exclamación por pantalla.
6. Disclaimer siempre visible: orientación inicial, no es asesoramiento legal, datos de la demo simulados.

## Nunca
Texto en celeste claro o dorado · estadísticas o testimonios inventados · «usted» · «Doctor Anselmo» / «Dr. Anselmo» · estirar o recolorear el logo.

## Assets
`brand/logo/*.svg` · `brand/export/` (favicon, apple-touch, avatar 512, og 1200×630) · regenerar con `python3 brand/scripts/build_assets.py`.
