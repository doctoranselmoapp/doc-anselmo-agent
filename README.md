# doc-anselmo-agent

**Dr Anselmo**: agente especialista en jubilación para el track Fetch.ai / ASI:One de Merry Shipmas. El código se desarrolló con el nombre de trabajo "Jubilate Ya".

Especialista **Fetch.ai / ASI:One** (Merry Shipmas) que simula si podés jubilarte en Argentina bajo reglas de **ejemplo** del régimen general (Ley 24.241): edad mínima (mujer 60 / hombre 65 en esta muestra) y **30 años de aportes**. Si no calificás, sugiere alternativas de muestra (seguir aportando, PUAM, moratoria).

**Simulado / datos de ejemplo, verificar en ANSES.** Las reglas del régimen general, la PUAM, las moratorias y los montos de diciembre de 2026 ya están contrastados con fuentes oficiales (ver [Fuentes y base de conocimiento](#fuentes-y-base-de-conocimiento)), pero falta revisión humana y quedan puntos a confirmar, así que la etiqueta sigue.

> **Agente de Agentverse / ASI:One (fetch-hired):** el agente de `fetch-agent/` ya no usa las reglas de ejemplo de abajo. Corre un motor de reglas determinístico con los montos y reglas de la app (Res. ANSES 327/2026) más la base de conocimiento de `landing/knowledge`, y responde con veredicto, estrategias, documentos, próximo paso y fuentes. Registro, opciones 24/7 sin tarjeta, telemetría y walkthrough: [`fetch-agent/README.md`](fetch-agent/README.md). La demo del navegador (`run_demo.py`) sigue siendo el prototipo anterior.

## Aviso legal y privacidad

Los textos de este aviso viven en un solo lugar, `fetch-agent/disclaimer.py`. El agente los agrega al final de cada respuesta, y la demo del navegador los muestra arriba y al pie.

**Aviso importante**

Dr Anselmo te da una orientación inicial sobre jubilación en Argentina. No es asesoramiento legal ni previsional, y no reemplaza a ANSES ni a un abogado previsional. Los requisitos y montos pueden cambiar: confirmalos siempre en https://www.anses.gob.ar.

- **Datos de ejemplo (simulados, sin verificar contra ANSES):** mientras las reglas no estén verificadas contra ANSES, cada respuesta lleva la etiqueta «Datos de ejemplo (simulados, sin verificar contra ANSES)». Tomalas como una simulación, no como un cálculo oficial.
- Privacidad: Dr Anselmo nunca te va a pedir la clave de la Seguridad Social, tu CUIL completo ni fotos del DNI. Solo necesita tu edad, tu sexo registrado, tus años de aportes aproximados y tu situación.
- **Qué guardamos:** el agente mantiene en memoria, solo mientras corre, los últimos mensajes de cada conversación (hasta 4 idas y vueltas, durante 30 minutos como máximo) para seguir el hilo. No los escribe en disco.
- **Qué compartimos:** si la telemetría de Merry Shipmas está configurada, se envía un identificador anónimo de quien escribe (un hash de la dirección del agente que pregunta). No se envía el texto de la conversación.
- Si tu caso es complejo (régimen especial, invalidez o un juicio), consultá a ANSES llamando al 130 o a un abogado previsional.

### Texto para el perfil de Agentverse

> Datos de ejemplo (simulados, sin verificar contra ANSES). Dr Anselmo te da una orientación inicial sobre jubilación en Argentina. No es asesoramiento legal ni previsional, y no reemplaza a ANSES ni a un abogado previsional. Los requisitos y montos pueden cambiar: confirmalos siempre en https://www.anses.gob.ar. Privacidad: Dr Anselmo nunca te va a pedir la clave de la Seguridad Social, tu CUIL completo ni fotos del DNI. Solo necesita tu edad, tu sexo registrado, tus años de aportes aproximados y tu situación.

### Texto para la landing

Usá el «Aviso importante» de arriba, tal cual, en el pie de la landing (#27).

### Cómo trabajar en este repo

Leé [AGENTS.md](AGENTS.md) y [docs/pstack.md](docs/pstack.md).

## Supuestos

- Régimen único simulado: **general** (`data/sample_anses_rules.json`, versionado).
- Entrada en **español (Argentina, voseo)** o campos numéricos en el demo.
- Motor determinista en `jubilacion_specialist.py` (reemplazable sin tocar `agent.py`).
- Adaptador uAgents compatible con el [starter Fetch.ai](https://github.com/nerdconf/shipmas-starter/tree/main/fetch-agent).

## Ejemplo en una línea (ASI:One / jueces)

```text
Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?
```

## Demo en el navegador (un comando)

Desde la raíz del repo:

```bash
python3 run_demo.py
```

Abrí `http://127.0.0.1:8765/`, editá el ejemplo y pulsá **Simular**.

## Agente Fetch.ai (`fetch-agent/`)

```bash
cd fetch-agent
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# Generá AGENT_SEED único y pegalo en .env
python3 -c "import secrets; print(secrets.token_hex(24))"

python3 register_stub.py
python3 agent.py --local-test "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?"
python3 test_smoke.py
python3 agent.py   # AGENT_MAILBOX=true, publish_manifest=True
```

### Registro Agentverse (registrado)

| Campo | Valor |
|--------|--------|
| **Dirección agente** (`agent1q...`) | `agent1qt3309lthmd8vu64lkz0usj3z54vlud9fnntlhx2xs6nffxly36rzgfkyp3` |
| **Perfil Agentverse** | `https://agentverse.ai/agents/details/agent1qt3309lthmd8vu64lkz0usj3z54vlud9fnntlhx2xs6nffxly36rzgfkyp3/profile` |
| **ASI:One directo** | `https://asi1.ai/ai/_TU_HANDLE_` |
| **Handle** | `@_TU_HANDLE_` |

El agente está registrado en Agentverse con Chat Protocol. Conectá **Mailbox** en el Agent Inspector y verificá **ChatAcknowledgement** inmediato y respuesta estructurada en **< 20 s** (guard interno **15 s**). La regresión reproducible de 10 prompts está en [`docs/agentverse-eval.md`](docs/agentverse-eval.md).

### Telemetría Merry Shipmas (`fetch_users_ping.py`)

En el handler de `ChatMessage`, después de texto de usuario:

```python
from fetch_users_ping import track_shipmas_user
track_shipmas_user(sender)
```

Canal `fetch`, `hashed_person_id` = `u_<24 hex>` (HMAC-SHA256 server-side). Copiá `MS_PROJECT_ID` y `MS_INGEST_KEY` desde [app.merryshipmas.com/ms/build](https://app.merryshipmas.com/ms/build) a `.env`.

## Tests

```bash
cd fetch-agent
python3 -m py_compile *.py tools/*.py
python3 test_smoke.py   # agente nuevo: motor, tool call, ack, SLA, telemetría, bundle Hosted
python3 test_llm_client.py
```

Cubren: elegible, entrada distinta, input inválido, alternativa si no elegible, handler del agente, telemetría y SLA.

## Walkthrough 30 s (juez)

1. Abrí `python3 run_demo.py` → `http://127.0.0.1:8765/`.
2. Dejá el prompt de ejemplo (mujer 63, 27 aportes) → **Simular**.
3. Verificá el aviso **Simulado / datos de ejemplo**, resultado **no elegible**, qué falta y **alternativas** (seguir aportando / PUAM / moratoria con “verificar en ANSES”).
4. (Opcional live) Abrí `https://asi1.ai/ai/_TU_HANDLE_`, pegá el mismo prompt, confirmá ack + tarjeta en < 20 s.

## Qué queda sin verificar

- Requisitos reales y actualizados en ANSES (edad, aportes, moratorias, PUAM, compatibilidad de prestaciones).
- Montos de haber mínimo y simulador oficial.
- Mailbox en producción, una prueba Agentverse de 10 prompts con ambos portátiles apagados y telemetría con claves reales.
- Integración **Merry Shipmas MCP** (`ms_next_step`) — pendiente de conexión del usuario.

## Qué tenés que hacer vos

1. `AGENT_SEED` único en `.env` y correr `register_stub.py`.
2. Publicar agente en Agentverse + Mailbox + README de perfil.
3. Probar ASI:One con el prompt de una línea.
4. Pegar perfil en Merry Shipmas Build y configurar `MS_*`.
5. Reemplazar `data/sample_anses_rules.json` cuando actualices reglas (mantener `needs_verification` donde corresponda).

## Licencia

Proyecto de hackathon / demo educativa.

## Fuentes y base de conocimiento

- [`knowledge/fuentes.md`](knowledge/fuentes.md): inventario de fuentes oficiales (ANSES, argentina.gob.ar, InfoLEG, Boletín Oficial) con URL, fecha de consulta y qué dato sale de cada una.
- [`knowledge/`](knowledge/): una página corta por tema, con frontmatter (`fuente_url`, `articulos`, `verificado_el`, `vigente`) y `[[wikilinks]]`. Es lo que consulta el agente. No hay fine-tuning.
- `python3 scripts/build_index.py`: arma `knowledge/index.json` y falla si falta una fuente o hay un wikilink roto (también corre dentro de `fetch-agent/test_smoke.py`).
- `python3 scripts/check_sources.py`: vuelve a chequear que las URLs carguen (necesita red).
- GBrain: `gbrain import knowledge --no-embed`.
- `fetch-agent/data/sample_anses_rules.json` trae una planilla `verificacion` regla por regla (valor anterior, valor oficial, fuente, artículo, fecha, estado). El nombre no cambia a `anses_rules.json` hasta que todo esté verificado.
