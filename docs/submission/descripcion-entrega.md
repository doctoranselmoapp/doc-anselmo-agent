# Descripción final de entrega — Dr Anselmo (Issue #41)

Textos listos para la galería de **Merry Shipmas** y el `README.md` (revisados sin clichés ni exageraciones).

---

## Versión en español (galería / README)

### ¿Qué es Dr Anselmo?
**Dr Anselmo** es un agente especialista en jubilación de Argentina (ANSES), construido con Fetch.ai uAgents, publicado en Agentverse y usable directamente desde ASI:One y desde su web.

### ¿Para quién es?
Para personas cercanas a la edad jubilatoria (55–70 años) y sus familias, que necesitan saber en lenguaje simple si ya cumplen los requisitos, qué les falta y qué alternativas reales siguen vigentes hoy.

### Cómo funciona (sin fine-tuning)
- **Motor determinístico de reglas (`fetch-agent/jubilacion_specialist.py`):** evalúa edad mínima, años de aportes, compensación 2×1 por exceso de edad (Ley 24.241, Art. 19), PUAM (Ley 27.260), Tareas de Cuidado (Decreto 475/2021) y vigencia real de la Ley 27.705.
- **Corpus en Markdown citable (`knowledge/`):** páginas cortas con frontmatter estructurado (`fuente_url`, `articulos`, `verificado_el`, `vigente`) validadas por `scripts/build_index.py`.
- **Skills (`fetch-agent/skills/`):** 6 skills explícitos que guían tono, derivación a ANSES (130) o abogado previsional en casos complejos y privacidad estricta.
- **Power-ups:**
  - **Nebius Token Factory:** modelo open weight con fallback seguro para conversar con calidez y claridad.
  - **Luxor Sandbox:** entorno aislado para verificar fuentes oficiales, reconstruir el índice del corpus y correr los tests/evals de Dr Anselmo.

### Qué está verificado y qué sigue
- **Verificado el 12/12/2026 contra fuentes primarias (`argentina.gob.ar`, Boletín Oficial):** Ley 24.241 (Art. 19 y 48), Ley 27.260 (PUAM), Ley 27.705 (Cap. II UPDP vencido el 23/03/2025 vs Cap. III UCAP vigente), Decreto 274/2024 (movilidad mensual IPC), Decreto 475/2021 (Tareas de Cuidado) y Res. ANSES 327/2026 (haberes de diciembre 2026).
- **Transparencia y privacidad:** Dr Anselmo da orientación inicial, no es asesoramiento legal y nunca pide Clave de la Seguridad Social, CUIL completo ni fotos de DNI. Mientras queden ítems pendientes de revisión humana, lo indica explícitamente.
- **Próximos 30 días:** ver [`NEXT-30-DAYS.md`](../../NEXT-30-DAYS.md).

---

## English version (for Merry Shipmas judges)

### What is Dr Anselmo?
**Dr Anselmo** is a Fetch.ai / ASI:One specialist agent that helps people in Argentina understand whether they qualify for retirement (ANSES), what requirements they are missing, and which legal alternatives are actually active today — in plain Rioplatense Spanish, without legal jargon.

### How it is built (no fine-tuning)
- **Deterministic rules engine:** Eligibility is computed by versioned, unit-tested rules grounded in primary Argentine statutes (`Ley 24.241 Art. 19` including 2-for-1 excess-age compensation, `Ley 27.260 PUAM`, `Decreto 475/2021`, `Ley 27.705`, and `Res. ANSES 327/2026`).
- **Curated Markdown corpus (`knowledge/`) + 6 `SKILL.md` modules:** Every page requires an official `.gob.ar` `fuente_url` verified by CI scripts (`scripts/build_index.py`).
- **Strict privacy & legal boundaries:** Never asks for ANSES passwords, full CUIL, or ID photos; explicitly states it provides initial orientation, not legal advice; refers complex cases (teachers, disability, lawsuits) to ANSES (130) or a pension lawyer.
- **Power-ups:** Open-weight LLM explanation via **Nebius Token Factory** (with deterministic fallback) and agent workspace automation in **Luxor Sandbox**.

---

## Enlaces y pruebas a completar antes del submit
- **Video demo (60–90 s):** `_PEGAR_LINK_VIDEO_`
- **Perfil Agentverse:** `https://agentverse.ai/agents/details/_PEGAR_DIRECCION_/profile`
- **ASI:One directo:** `https://asi1.ai/ai/_TU_HANDLE_`
- **Landing en vivo:** `_PEGAR_URL_LANDING_`
- **Prueba Nebius (captura / log de modelo open weight respondiendo):** `_PEGAR_LINK_O_CAPTURA_`
- **Prueba Luxor Sandbox (captura / log de ejecución):** `_PEGAR_LINK_O_CAPTURA_`
