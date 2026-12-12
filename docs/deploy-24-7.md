# Deploy 24/7 de Dr Anselmo (Issue #5)

Guía rápida para dejar el uAgent de **Dr Anselmo** (`fetch-agent/agent.py`) corriendo 24/7 sin depender de una laptop, conectado por **Agentverse Mailbox**.

---

## Variables de entorno requeridas

| Variable | Obligatoria | Descripción |
|---|---|---|
| `AGENT_SEED` | Sí | Semilla única (generar con `python3 -c "import secrets; print(secrets.token_hex(24))"`) — **nunca commitear** |
| `AGENT_NAME` | No (default `dr-anselmo`) | Nombre del agente uAgents |
| `AGENT_MAILBOX` | Sí (`true`) | Mantiene el canal de Mailbox con Agentverse |
| `NEXT_PUBLIC_FETCH_HANDLE` | Recomendada | Handle reclamado en ASI:One (sin `@`) |
| `MS_PROJECT_ID` | Para telemetría | Copiar desde `app.merryshipmas.com/ms/build` |
| `MS_INGEST_KEY` | Para telemetría | Clave de ingesta de Merry Shipmas |
| `NEBIUS_API_KEY` | Opcional (power-up) | API key de Nebius Token Factory |
| `NEBIUS_MODEL_ID` | Si usás Nebius | ID del modelo open weight activo en Nebius |

---

## Opción 1 — Fly.io (región `gru` São Paulo, más cercana a Argentina)

```bash
fly launch --no-deploy --copy-config
fly secrets set \
  AGENT_SEED="<tu-seed-unico>" \
  MS_PROJECT_ID="<tu-project-id>" \
  MS_INGEST_KEY="<tu-ingest-key>"
fly deploy
fly logs
```

## Opción 2 — Render (Blueprint `render.yaml`)

1. En [dashboard.render.com](https://dashboard.render.com) → **New + → Blueprint** y conectar `doctoranselmoapp/doc-anselmo-agent`.
2. Render detecta automáticamente `render.yaml` (`type: worker`, Docker).
3. Cargar `AGENT_SEED`, `MS_PROJECT_ID`, `MS_INGEST_KEY` (y `NEBIUS_*` si aplica) en Environment.
4. Confirmar en logs que imprime `Agentverse address: agent1q...` y conecta al Mailbox.

## Opción 3 — Docker / VPS propio

```bash
cp fetch-agent/.env.example fetch-agent/.env
# Completar AGENT_SEED y MS_* en fetch-agent/.env
docker compose up -d --build
docker compose logs -f dr-anselmo-agent
```

---

## Verificación post-deploy (`prove-it-works`)
1. Confirmar en los logs la dirección `agent1q...` y que el Mailbox esté conectado en Agentverse Inspector.
2. Enviar desde `https://asi1.ai/ai/<handle>`:
   `Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?`
3. Verificar **ChatAcknowledgement** inmediato, respuesta con disclaimer + fuentes en **< 20 s**, y ping registrado en Merry Shipmas.
