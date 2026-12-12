# pstack en Dr Anselmo

**pstack** es el plugin de skills y principios de ingeniería de poteto: <https://github.com/cursor/plugins/tree/main/pstack>. La entrada principal es `/poteto-mode`, que elige un playbook según la tarea, arma la lista de pasos y llama a los otros skills cuando hacen falta.

## Instalación

Lo que documenta pstack (README y [guía de setup](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/01-setup.md)):

1. En un chat de Cursor:
   ```text
   /add-plugin pstack
   ```
   En Claude Code:
   ```text
   /plugin marketplace add cursor/plugins
   /plugin install pstack@cursor-plugins
   ```
2. Corré `/setup-pstack`: detecta los modelos disponibles, pregunta el presupuesto de razonamiento y escribe la regla de modelos por rol (`~/.cursor/rules/pstack-models.mdc`; en Claude Code, `~/.claude/rules/pstack-models.md`).
3. Usá `/poteto-mode` al empezar cualquier tarea que necesite rigor. Elegilo del menú `/` antes de escribir la tarea.

En Claude Code los comandos llevan prefijo: `/poteto-mode` es `/pstack:poteto-mode` (ver el [adaptador de Claude Code](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)).

Si querés el set completo, instalá también el plugin `cursor-team-kit`, que trae `/deslop`, `control-cli` y `control-ui`.

**Antigravity:** pstack no documenta instalación para Antigravity. Los agentes de Antigravity leen [AGENTS.md](../AGENTS.md) en la raíz, que resume las reglas, y pueden leer los playbooks y principios desde el repo público de pstack.

## Cómo se usa en nuestros issues

| Issue | Qué | Playbook / skill |
|---|---|---|
| #17, #21 | Skills del agente y motor de reglas | **feature** + `foundational-thinking` |
| #17, #23 | Cambios en prompts o skills, evals | **eval** |
| #25, #27 | Branding y variantes de la landing | **prototype**, después **feature** |
| Bugs del agente en vivo o en Agentverse | Reproducir primero | **bug fix** + `fix-root-causes` |
| Todos los PRs | Commits chicos, título conventional commits | **opening-a-pr** |
| Revisión de PRs del compañero | Revisión adversarial | `/interrogate` |
| #11, #25, #27, #41 | Textos para usuarios, landing y entrega | `/unslop`, `technical-writing` |
| #39 | QA de la landing | `/interrogate`, y `control-ui` de `cursor-team-kit` para manejar el navegador |
| Retomar un issue empezado por otro | Leer el rastro anterior | **session pickup**, `/ketchup` |

Cada issue del plan se abre con `/poteto-mode` y el link al issue.

## Principios que aplican siempre

| Principio | En Dr Anselmo |
|---|---|
| `prove-it-works` | Nada se da por hecho sin evidencia: test, captura o log en el PR y en el issue. |
| `sequence-verifiable-units` | Pasos chicos, cada uno comprobable, un commit por paso verificado. |
| `experience-first` | La experiencia de quien se quiere jubilar manda. |
| `encode-lessons-in-structure` | Un error que se repite se convierte en test o en regla. |
| `explain-the-number` | Cada número que muestra el agente se explica con su fuente. |

## Estado del issue #7

- [ ] pstack instalado en las dos máquinas (lo hace cada uno).
- [x] `AGENTS.md` con la regla «Para trabajo no trivial usar `/poteto-mode`» y la tabla de playbooks.
- [ ] Al menos un PR hecho con el playbook opening-a-pr. Este PR sigue su formato de título y descripción; falta que el equipo lo confirme.
