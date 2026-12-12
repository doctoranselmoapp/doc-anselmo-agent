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

## Principios que aplican siempre

- `prove-it-works`: nada se da por hecho sin evidencia (test, captura o log). Pegá la evidencia en el PR y en el issue antes de moverlo a Done.
- `sequence-verifiable-units`: cortá el trabajo en pasos chicos que se pueden comprobar uno por uno, y commiteá cada paso verificado.
- `experience-first`: la experiencia de quien se quiere jubilar manda sobre la comodidad de implementación.
- `encode-lessons-in-structure`: si un error se repite, convertilo en test o en regla, no en más texto.
- `explain-the-number`: cada número que muestra el agente (edad, años de aportes, lo que falta) tiene que poder explicarse con su fuente.

## Comandos de verificación

Desde la raíz del repo:

```bash
cd fetch-agent
python3 -m py_compile agent.py jubilacion_specialist.py disclaimer.py demo_server.py fetch_users_ping.py register_stub.py test_smoke.py
python3 test_smoke.py

# Respuesta del agente sin levantar uAgents
python3 agent.py --local-test "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?"

# Demo en el navegador: http://127.0.0.1:8765/
cd .. && python3 run_demo.py
```

Los tests corren offline y no necesitan dependencias. `agent.py` sin `--local-test` necesita `pip install -r requirements.txt` y un `AGENT_SEED` en `.env`.

## Ramas, commits y PRs

- Nunca pushees a `main` ni hagas force push. Todo cambio entra por rama y PR; el otro integrante lo revisa.
- Título del PR: `type(scope): subject` (conventional commits), por ejemplo `docs(workflow): agregar AGENTS.md con pstack`.
- Descripción del PR con estos encabezados, en este orden y sin los vacíos: `## Why`, `## What changed`, `## Scope`, `## Tradeoffs`, `## Blast Radius`, `## Verification`.
- En la descripción, `Closes #N` solo si se cumplen todos los criterios de aceptación del issue. Si falta alguno, usá `Refs #N` y decí qué queda pendiente.
- Commits chicos y ordenados. No mezcles trabajo de issues distintos en un mismo PR si se puede evitar.
- Varios frentes trabajan en paralelo: tocá lo mínimo de `fetch-agent/jubilacion_specialist.py`, `agent.py` y `fetch-agent/data/` si no es tu issue.

## Secretos

- Nunca commitees `.env`, `AGENT_SEED`, `MS_INGEST_KEY`, tokens ni PATs. Usá `.env.example` con los campos vacíos.
- No guardes credenciales en `.git/config` ni las imprimas en logs, commits o descripciones de PR.
- No uses credenciales reales en tests ni demos.

## Contenido para usuarios

- Todo texto visible va en español rioplatense, con voseo.
- Cada respuesta del agente lleva el aviso de `fetch-agent/disclaimer.py`. No lo dupliques ni lo saques; si hay que cambiarlo, cambialo ahí.
- No inventes requisitos, montos, estadísticas ni testimonios. Las reglas de `data/sample_anses_rules.json` son simuladas hasta que se verifiquen contra ANSES (#21).
- El agente nunca pide la clave de la Seguridad Social, el CUIL completo ni fotos del DNI.
