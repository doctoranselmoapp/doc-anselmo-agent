# Dr Anselmo: agente Fetch.ai / ASI:One (`fetch-agent/`)

Agente de **Agentverse / ASI:One** para el challenge **fetch-hired** de Merry Shipmas. Responde en español rioplatense (voseo) si una persona se puede jubilar en Argentina, qué le falta, qué estrategias tiene, qué papeles llevar y cuál es el próximo paso, con fuentes. Todo sale de una **llamada real a una herramienta** (`run_specialist_task`), no de un LLM adivinando:

- **Motor de reglas determinístico** (`anselmo_engine.py`): puerto a Python de `landing/lib/rules/engine.ts`. Res. ANSES 327/2026 (diciembre de 2026), 60/65 años + 30 años de aportes, compensación 2 años de edad por 1 de aportes, tareas de cuidado, moratoria Ley 24.476 (la 27.705 cerró el 23/03/2025), PUAM y regímenes especiales.
- **Base de conocimiento** (`anselmo_kb.py`): la misma de la app (`landing/knowledge/**`, 30 fichas, 180 fragmentos) para sugerir fuentes y datos por actividad y provincia.
- **Resumen opcional con Groq** (`GROQ_API_KEY`, `openai/gpt-oss-120b` con fallback a `gpt-oss-20b`): agrega 2-3 oraciones "en palabras simples" solo si llega a tiempo y **no inventa ningún número**; si no, el resultado determinístico sale igual.
- Cierra con el link para seguir el caso con Anselmo: <https://dr-anselmo.apps.grok.bot/contratar>.

## Ejemplo en una línea (para los jueces)

```text
Soy mujer, tengo 61 años, 27 años de aportes y 2 hijos: ¿me puedo jubilar?
```

Devuelve: veredicto ("Todavía no, te faltarían unos 2,5 años de aportes"), qué falta, estrategias (tareas de cuidado, moratoria 24.476, seguir aportando), documentos, próximo paso, montos de la Res. 327/2026 y fuentes. Más ejemplos: `Varón de 66 años con 10 años de aportes` (PUAM), `Soy docente de 61 años en PBA, mujer, 25 años de aportes y 2 hijos` (régimen docente + caja provincial), `¿Y si ahora tengo 64 años?` (seguimiento: actualiza el perfil de esa conversación).

## Cómo cumple lo que miran los jueces

| Requisito | Dónde |
|---|---|
| `ChatAcknowledgement` inmediato | `agent.process_chat_message`: es lo primero que se ejecuta, antes de cualquier trabajo |
| Respuesta concreta y estructurada en < 20 s | El motor responde en milisegundos; `AGENT_SLA_SECONDS=15` (`asyncio.wait_for`) y `LLM_TIMEOUT_SECONDS=12` |
| Si algo se cuelga | Al vencer el guard responde con el resultado determinístico (`status: fallback_timeout`), nunca queda colgado |
| No es un wrapper de Q&A | `run_specialist_task` ejecuta el motor de reglas y la búsqueda en la base; el LLM es opcional |
| Telemetría | `fetch_users_ping.py`: canal `fetch`, `hashed_person_id` = `u_<24 hex>`, solo en mensajes de texto reales, nunca bloquea |
| Seed estable y sin secretos en git | `AGENT_SEED` solo por entorno; `.env.example` en blanco; hay un test que escanea secretos |

## Datos: fuente única y cómo regenerarlos

`data/anselmo_rules.json` y `data/kb_snapshot.json` **se generan** desde la app; un test compara los montos y las fuentes contra `landing/lib/rules/data.ts`.

```bash
# desde la raíz del repo, cuando cambie landing/lib/rules/data.ts o landing/knowledge/**
node --experimental-strip-types fetch-agent/tools/export_rules.mjs
python3 fetch-agent/tools/build_kb_snapshot.py
```

## Correrlo local

```bash
cd fetch-agent
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

python3 -c "import secrets; print(secrets.token_hex(24))"   # pegalo en AGENT_SEED (.env, nunca en git)
python3 register_stub.py                                       # imprime agent1q..., URL del perfil y link de ASI:One
python3 agent.py --local-test "Soy mujer, tengo 61 años, 27 años de aportes y 2 hijos: ¿me puedo jubilar?"
python3 agent.py                                               # uAgent con Mailbox
```

Sin ninguna clave el agente igual responde (sin telemetría y sin el resumen de Groq).

## Tests (offline, sin red ni claves)

```bash
cd fetch-agent
python3 -m py_compile *.py tools/*.py
python3 test_smoke.py        # éxito, input cambiado, input inválido, camino alternativo, SLA, ack, telemetría, secretos, bundle
python3 test_llm_client.py
python3 test_skills.py && python3 test_disclaimer.py
cd .. && python3 evals/run_evals.py --ci
```

Los tests del Chat Protocol (ack) necesitan `uagents-core` (`pip install -r requirements.txt`); si no está, se saltean.

## Registro en Agentverse

> No hay nada registrado por este código todavía. Esto lo tiene que hacer una persona con cuenta en Agentverse; no hace falta tarjeta.

### Qué opción conviene para estar online 24/7 gratis y sin tarjeta

| | A. Agentverse Hosted (recomendada) | B. Local + Mailbox |
|---|---|---|
| Quién lo mantiene prendido | Agentverse (no hay proceso tuyo) | Una máquina prendida 24/7 con `python3 agent.py` |
| Costo / tarjeta | Plan Basic gratis, sin tarjeta | Gratis, sin tarjeta (Mailbox incluido) |
| Riesgo | El sandbox solo permite imports aprobados: **sin verificar** que el bundle corra ahí | Se cae si se apaga la máquina, se reinicia o se reemplaza el box |
| Estado entre mensajes | Las variables globales se resetean en cada invocación: cada mensaje tiene que traer sus datos (los jueces mandan una línea: alcanza) | Recuerda el perfil 30 min en RAM |
| Secretos | **Agent Settings → variables de entorno** del agente | `.env` |

**Recomendación:** A para quedar online sin depender de ninguna máquina; probala apenas la pegues (Agent Logs + un chat en ASI:One). Si el sandbox rechaza algún import o la llamada a Groq/telemetría, pasá a B en una máquina que quede prendida y mantené el login en Agentverse (en el plan gratis hay que entrar al menos 1 vez cada 30 días o se desactiva el mailbox).

Además, para el ranking de ASI:One: Chat Protocol activado, README del perfil (`AGENTVERSE_README.md`), `@handle`, descripción corta, agente **corriendo** (los inactivos no se priorizan) y al menos 10 interacciones de prueba. ASI:One tarda entre 8 y 24 h en indexar: registrá hoy.

### Pasos de la opción A (Hosted)

1. Cuenta en <https://agentverse.ai> (login gratuito).
2. **Agents → + Launch an Agent → Blank Agent / External Integration** (agente hosted vacío). Anotá el nombre.
3. Generá el archivo único: `python3 tools/bundle_hosted.py` → `hosted-bundle/hosted_agent.py` (trae las reglas y la base embebidas, ~170 KB). Pegalo en **Build → agent.py** (reemplaza todo) y tocá **Start**.
4. **Build → Agent Settings**: cargá `GROQ_API_KEY` (opcional), `MS_PROJECT_ID`, `MS_INGEST_KEY` y `ANSELMO_APP_URL` (opcional).
5. **Profile**: pegá `AGENTVERSE_README.md` como README, escribí la descripción, elegí el handle (hasta 20 caracteres, p. ej. `dr-anselmo`) y activá el **Chat Protocol**.
6. Probá en <https://asi1.ai/ai/dr-anselmo> (o con la dirección `agent1q...` si el handle todavía se está indexando) con el prompt de una línea y mirá **Agent Logs**.
7. Pegá la URL pública del perfil en <https://app.merryshipmas.com/ms/build> → **Connect your app** → copiá `MS_PROJECT_ID` y `MS_INGEST_KEY` (paso 4).

### Pasos de la opción B (Local + Mailbox)

1. `cp .env.example .env`, generá y guardá un `AGENT_SEED` único **y estable** (si lo cambiás, cambia la dirección `agent1q...`).
2. `python3 register_stub.py` (muestra la dirección) y `python3 agent.py`.
3. Abrí la URL del **Agent Inspector** que imprime → **Connect → Mailbox**, con la misma cuenta de Agentverse.
4. Mismos pasos 5-7 de A (README, handle, Chat Protocol, prueba, Merry Shipmas).
5. Dejalo corriendo con un supervisor (`tmux`, `nohup python3 agent.py &`, `systemd` o Docker con el `Dockerfile` de esta carpeta, contexto = raíz del repo).

> Ojo: el README de la raíz menciona una dirección ya registrada (`agent1qt3309...`) de la versión anterior. Si todavía tenés el `AGENT_SEED` con el que se creó, usalo y el perfil, el handle y las interacciones se conservan; si no, esta versión nace con otra dirección.

### Datos del registro (completar)

| Campo | Valor |
|---|---|
| Dirección del agente | `agent1q…` (la imprime `register_stub.py` o la muestra Agentverse) |
| Perfil público | `https://agentverse.ai/agents/details/<agent1q…>/profile` |
| ASI:One | `https://asi1.ai/ai/<handle>` |
| Handle | `@<handle>` (hasta 20 caracteres) |

## Telemetría Merry Shipmas

`fetch_users_ping.track_shipmas_user(sender)` se llama una vez por mensaje de texto real (no por frames de sesión vacíos ni por `--local-test`). Calcula `hashed_person_id = u_<24 hex>` con HMAC-SHA256 (`MS_INGEST_KEY` sobre `MS_PROJECT_ID:fetch:<sender>`) y manda `{project_id, channel: "fetch", hashed_person_id}` con el header `X-MS-Ingest-Key`. Si faltan credenciales o la red falla, no hace nada. Configuración: copiá `MS_PROJECT_ID` y `MS_INGEST_KEY` de <https://app.merryshipmas.com/ms/build> a `.env` (o a Agent Settings). `MS_TELEMETRY_DEBUG=1` loguea el resultado del ping.

## Walkthrough de 30 segundos (juez)

1. Abrí `https://asi1.ai/ai/<handle>` (o el perfil de Agentverse → Chat).
2. Escribí: `Soy mujer, tengo 61 años, 27 años de aportes y 2 hijos: ¿me puedo jubilar?`
3. Llega el acknowledgement al instante y, en menos de 2 s (el resumen de Groq puede sumar 1-3 s), la tarjeta: veredicto, qué falta, estrategias, documentos, próximo paso, montos de la Res. 327/2026, fuentes y el link para seguir en <https://dr-anselmo.apps.grok.bot/contratar>.
4. Probá un seguimiento (`¿Y si ahora tengo 64 años?`): el perfil se actualiza (en Hosted cada mensaje debe traer sus datos).

## Qué queda sin verificar

- Que el bundle corra dentro del sandbox de Agentverse Hosted (imports de la librería estándar, `asyncio.to_thread`, llamadas HTTP a Groq y a Merry Shipmas). Se verificó que corre solo, sin carpeta `data/` ni `uagents`, pero no en Agentverse.
- Registro real, handle, indexación en ASI:One y la prueba con jueces.
- Telemetría contra el endpoint real (hay claves `MS_*` solo en el entorno de quien registre).
- Reglas: el motor refleja `data.ts` de la app. Ojo con el régimen docente: `data.ts` dice "30 años de servicios (25 si 10 fueron al frente de alumnos)" y la ficha `estrategias-y-casos` dice "25 años, al menos 10 al frente de alumnos" (Ley 24.016). Conviene unificarlo en la app.
- Los módulos `jubilacion_specialist.py`, `skill_router.py` y `demo_server.py` son el prototipo anterior ("Jubilate Ya", reglas de ejemplo): siguen en el repo y con sus tests, pero el agente ya no los usa.

## Si no te anda en Agentverse

Mirá [`AGENTVERSE_TROUBLESHOOTING.md`](AGENTVERSE_TROUBLESHOOTING.md): pasos de despliegue (Hosted y Mailbox) y las fallas más probables.
