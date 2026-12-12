# Dr Anselmo en Agentverse: guía de despliegue y troubleshooting

Para Leandro. Todo sale de `fetch-agent/` (no del README viejo de la raíz del prototipo). Elegí **UNA** de las dos rutas.

> **Antes de empezar:** usá `main` actualizado **después** del fix de restauración (branch `fix/fetch-agent-hosted`). Una versión intermedia de `main` tenía el `agent.py` viejo (el que importa `skill_router`) mezclado con los módulos nuevos: ese bundle no arranca (`ModuleNotFoundError: skill_router`) y el agente local contesta con "datos de ejemplo". Chequeo rápido: `grep -c skill_router fetch-agent/agent.py` tiene que dar **0**.

## 0. ¿Qué agente estás mirando?

La dirección `agent1qt3309…yp3` (README raíz, "Registro Agentverse (registrado)") es el **prototipo viejo**: tipo **mailbox**, registrado el 12/12 a las 12:12 (hora Argentina), con el README de perfil viejo y calificación 1.2. Si probás esa dirección, estás probando el prototipo, no el agente nuevo. El agente nuevo tiene **otra dirección** (otra seed, o la de Hosted). Después de desplegar, actualizá el README raíz con la dirección nueva.

## Ruta A (recomendada): Agentverse Hosted, un solo archivo

1. En tu compu: `cd fetch-agent && python3 tools/bundle_hosted.py` → genera `hosted-bundle/hosted_agent.py` (~100 KB, sin líneas gigantes, datos embebidos comprimidos).
2. agentverse.ai → **Agents → + Launch an Agent → Create an Agent → Blank Agent**, nombre `dr-anselmo`.
3. Pestaña **Build**: borrá el contenido de `agent.py` y pegá **todo** el contenido de `hosted_agent.py`. No agregues `agent.run()` ni cambies `Agent()`: Hosted ya te da la identidad.
4. (Opcional) **Agent Secrets** (el escudito): `GROQ_API_KEY` para el resumen con LLM. Sin esa clave igual responde con el motor de reglas. Opcionales: `MS_PROJECT_ID`, `MS_INGEST_KEY` (telemetría Merry Shipmas).
5. **Start**. En los logs tenés que ver el agente arrancar sin traceback. En **Overview** pegá el contenido de `AGENTVERSE_README.md` como README y poné el handle `dr-anselmo`.
6. Probá con **Chat with Agent**: *Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?* Tiene que llegar primero el acknowledgement y enseguida la respuesta estructurada.

## Ruta B: agente local + Mailbox

1. `cd fetch-agent && python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt` (Python 3.10–3.13).
2. `cp .env.example .env`. **AGENT_SEED es opcional**: si lo dejás vacío, el agente genera uno único en `fetch-agent/.agent_seed` (ignorado por git) y la dirección queda estable. Guardá ese archivo: si lo perdés, cambia la dirección.
3. `python3 agent.py`. Tiene que imprimir `Agentverse address: agent1q…` y `Manifest published successfully: AgentChatProtocol`.
4. **Paso que casi todos se olvidan:** si el log dice `Agent mailbox not found: create one using the agent inspector`, abrí el link `Agent inspector available at https://agentverse.ai/inspect/…` → **Connect → Mailbox** → **Finish**. Sin eso, ASI:One no puede alcanzar al agente.
5. Dejá el proceso corriendo (compu prendida y con internet). El Mailbox gratis exige loguearte en Agentverse al menos una vez cada 30 días.
6. Puerto 8001 ocupado → `AGENT_PORT=8002` en `.env`. Para Mailbox no hace falta abrir puertos en el router.

## Qué falla más probablemente (y cómo se ve)

| # | Síntoma | Causa | Arreglo |
|---|---------|-------|---------|
| 1 | `ModuleNotFoundError: skill_router` al pegar el bundle, o respuestas con "Simulado / datos de ejemplo" | Estás usando el `agent.py` viejo (mezcla de merge en `main`) | Actualizá a la versión con el fix; `grep -c skill_router fetch-agent/agent.py` = 0; regenerá el bundle |
| 2 | Probás `agent1qt3309…yp3` y "no anda" / responde mal | Es el prototipo viejo registrado como mailbox: si el proceso local no corre o el mailbox no está conectado, no contesta | Desplegá la Ruta A o B y usá la dirección nueva |
| 3 | `Agent mailbox not found` en los logs / el agente figura Inactive | Falta conectar el Mailbox en el Inspector, o el proceso está apagado | Paso B4 |
| 4 | `ValueError: Set a unique AGENT_SEED` | Versión vieja con seed vacía | La versión actual autogenera la seed; o poné `AGENT_SEED` en `.env` |
| 5 | `ModuleNotFoundError: uagents / uagents_core` | No instalaste `requirements.txt` o usás otro Python | Activá el venv y `pip install -r requirements.txt` |
| 6 | Hosted: error de import | Pegaste archivos sueltos (`from anselmo_engine import …`) en vez del bundle | Pegá solo `hosted_agent.py` |
| 7 | Hosted: no responde pero arranca | Faltó **Start**, o el pegado quedó cortado | El archivo debe terminar en `agent = create_uagent(hosted=True)` |
| 8 | Responde pero sin resumen LLM | Falta `GROQ_API_KEY` (Agent Secrets o `.env`) | Es opcional; el resultado de reglas sale igual |
| 9 | "not enough funds to register on Almanac contract" | Warning normal: se registra por la API de Almanac | Ignorar |
| 10 | Pierde el contexto entre mensajes | Hosted reinicia los globales | Corregido: el perfil se guarda en `ctx.storage` |

## Verificación offline antes de desplegar

```bash
cd fetch-agent
python3 -m py_compile *.py tools/*.py
python3 test_smoke.py && python3 test_llm_client.py && python3 test_skills.py && python3 test_disclaimer.py
python3 tools/bundle_hosted.py && python3 hosted-bundle/hosted_agent.py --local-test "Tengo 63 años, soy mujer y tengo 27 años de aportes"
```

## Qué mandarnos si sigue fallando

1. Pestaña **Logs** de Agentverse (Hosted) o la salida de `python3 agent.py` (local), desde el arranque hasta el primer error. Sin claves.
2. La dirección `agent1q…` exacta con la que probás y si es Hosted o Mailbox.
3. Salida de `git log --oneline -3` y `grep -c skill_router fetch-agent/agent.py`.
4. El prompt que mandaste y qué contestó (o si no hubo respuesta ni ack).
