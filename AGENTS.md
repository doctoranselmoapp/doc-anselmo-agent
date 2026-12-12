# AGENTS.md — cómo trabajamos en Dr Anselmo

Dr Anselmo es un agente especialista en jubilación en Argentina (ANSES), hecho con uAgents de Fetch.ai para Merry Shipmas. Equipo: Luigi y Leandro, más agentes de código (Antigravity, Cursor, agentes en la nube). El plan vive en el epic #45 y en los issues del repo.

Para trabajo no trivial, usá `/poteto-mode` (plugin **pstack** de poteto). Cómo instalarlo y cómo se mapea a nuestros issues: [docs/pstack.md](docs/pstack.md).

Si tu herramienta no tiene pstack ni comandos con `/`, seguí igual las reglas de este archivo. Los playbooks son archivos Markdown públicos: <https://github.com/cursor/plugins/tree/main/pstack/skills/poteto-mode/playbooks>.

## Antes de empezar

1. Leé el issue completo, sus criterios de aceptación y el epic #45.
2. Elegí el playbook de la tabla de abajo.
3. Creá una rama propia desde `main`: `feat/<tema>`, `fix/<tema>` o `docs/<tema>`.
4. Si el issue tiene la etiqueta `asignado:Luigi` o `asignado:Lean`, respetala salvo que acuerden otra cosa.

## Playbooks por tipo de tarea

| Tarea | Playbook / skill de pstack |
|---|---|
| Motor de reglas y skills del agente | playbook **feature** (arrancar por la forma de los datos) + principio `foundational-thinking` |
| Cambios en prompts o skills | playbook **eval** (comparar a ciegas antes y después) |
| Variantes de la landing | playbook **prototype** |
| Bugs del agente en vivo | playbook **bug fix** (reproducir primero) + `fix-root-causes` |
| Cada PR | playbook **opening-a-pr** (commits chicos, título conventional commits) |
| Revisar PRs del compañero | `/interrogate` |
| Textos para usuarios y landing | `/unslop` y `technical-writing` |
| Retomar trabajo de otro | playbook **session pickup** y `/ketchup` |

### Principios permanentes

- **`prove-it-works`**: nada se da por hecho sin evidencia (test, captura, salida de comando o link en el issue/PR).
- **`sequence-verifiable-units`**: dividir el trabajo en pasos chicos que se puedan verificar uno por uno.
- **`experience-first`**: manda la experiencia real de quien está cerca de jubilarse (lenguaje claro, voseo, sin jerga innecesaria).
- **`encode-lessons-in-structure`**: si un error se repite, se convierte en test automatizado o en regla explícita.
- **`explain-the-number`**: cada número que muestra el agente (edad, años de aportes, haberes, porcentajes) debe poder explicarse con su fuente oficial y fecha de verificación.

## Reglas específicas de Dr Anselmo

1. **Sin fine-tuning**: el conocimiento vive en páginas curadas en Markdown (`knowledge/`), skills (`SKILL.md`) y el motor determinístico de reglas (`fetch-agent/jubilacion_specialist.py` + `fetch-agent/data/`). El modelo solo recopila datos y explica con empatía.
2. **Fuentes oficiales únicamente**: ninguna regla ni monto se toma de blogs o medios. Si un dato no está confirmado en una fuente oficial (`anses.gob.ar`, `argentina.gob.ar`, InfoLEG, Boletín Oficial), debe marcarse explícitamente como `a confirmar` o `datos de ejemplo`.
3. **Privacidad estricta**: Dr Anselmo nunca pide Clave de la Seguridad Social, CUIL completo ni fotos de DNI. Solo edad, sexo registrado, años de aportes aproximados y situación general.
4. **Aviso obligatorio**: toda primera respuesta y superficie pública deja claro que Dr Anselmo da orientación inicial, no es asesoramiento legal y no reemplaza a ANSES.
5. **Convención de PRs (`opening-a-pr`)**:
   - Ramas por issue: `feat/<tema>`, `fix/<tema>`, `docs/<tema>`.
   - Commits chicos y atómicos con [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
   - Cada PR referencia su issue (`Refs #<n>`) e incluye evidencia verificable (tests corridos y resultado).

## Instalación de P Stack (equipo)

- **Cursor**: `/add-plugin pstack` y luego `/setup-pstack`
- **Claude Code**:
  ```text
  /plugin marketplace add cursor/plugins
  /plugin install pstack@cursor-plugins
  /setup-pstack
  ```

Referencias:
- https://github.com/cursor/plugins/tree/main/pstack
- https://github.com/cursor/plugins/blob/main/pstack/README.md
- https://github.com/cursor/plugins/tree/main/pstack/docs/guide
