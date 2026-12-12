# knowledge/: la base de conocimiento de Dr Anselmo

Dr Anselmo no se entrena con fine-tuning: consulta estas páginas cortas, una por tema, armadas a partir de fuentes oficiales.

- [`fuentes.md`](fuentes.md): inventario de fuentes con URL, fecha de consulta y qué dato sale de cada una.
- `normas/`, `reglas/`, `tramites/`, `montos/` y `regimenes/`: una página por tema, con frontmatter fijo (`type`, `titulo`, `fuente_url`, `articulos`, `verificado_el`, `verificado_por`, `vigente`) y `[[wikilinks]]` entre páginas.
- `index.json`: índice que generan los scripts (`python3 scripts/build_index.py`). Falla si una página no tiene `fuente_url` o si hay un wikilink roto. Lo corre `fetch-agent/test_smoke.py`.
- Para chequear de nuevo que las URLs cargan: `python3 scripts/check_sources.py` (necesita red).
- Para GBrain: `gbrain import knowledge --no-embed`.

**Montos:** valen para diciembre de 2026 (Res. ANSES 327/2026). Cada mes hay que cargar la resolución nueva.

**Aviso:** esto es orientación inicial. No es asesoramiento legal ni reemplaza a ANSES. `verificado_por` dice quién leyó la fuente: todavía falta la revisión de una persona con conocimiento previsional.
