"""
Dr Anselmo: agente Fetch.ai / ASI:One de jubilación en Argentina (Merry Shipmas, challenge fetch-hired).

- ChatAcknowledgement inmediato en cada ChatMessage (antes de cualquier trabajo)
- run_specialist_task(): llamada real a una herramienta: motor de reglas determinístico
  (Res. ANSES 327/2026, Ley 24.241) + búsqueda en la base de conocimiento, y un resumen
  opcional con Groq que nunca cambia los números
- Guarda de SLA con asyncio.wait_for (AGENT_SLA_SECONDS=15, LLM_TIMEOUT_SECONDS=12)
- Telemetría Merry Shipmas no bloqueante (fetch_users_ping)
- Memoria en RAM (30 min, 256 remitentes): solo el perfil extraído, nunca el texto crudo
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import os
import sys
import time
from collections import OrderedDict
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable, Sequence
from uuid import uuid4

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

from anselmo_data import load_json
from anselmo_engine import describe_profile
from anselmo_specialist import CONTINUE_URL, EXAMPLE_PROMPT, LLM_SYSTEM_PROMPT, TOOL_NAME, analyze_text, attach_summary, llm_context, numbers_are_grounded
from disclaimer import DISCLAIMER_SHORT, PRIVACY_NOTE, REFERRAL_NOTE, SENSITIVE_INPUT_WARNING, contains_sensitive_data, needs_complex_referral, redact_sensitive_data
from fetch_users_ping import track_shipmas_user
from llm_client import complete_sync, resolve_llm_config

logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(name)s: %(message)s")
LOGGER = logging.getLogger("shipmas.dr_anselmo")

_PLACEHOLDER_SEEDS = {"", "replace-with-a-unique-random-seed-phrase", "replace-with-a-random-seed-phrase", "shipmas-dev-seed-change-me"}

_MAX_SENDERS = 256
_TTL_SECONDS = 1800.0
# sender -> (timestamp, perfil extraído, cantidad de turnos)
_SESSIONS: OrderedDict[str, tuple[float, dict[str, Any], int]] = OrderedDict()


def _float_env(name: str, default: float) -> float:
    try:
        parsed = float(os.getenv(name, "").strip())
        return parsed if parsed > 0 else default
    except ValueError:
        return default


def _int_env(name: str, default: int) -> int:
    try:
        parsed = int(os.getenv(name, "").strip())
        return parsed if parsed > 0 else default
    except ValueError:
        return default


def is_placeholder_seed(seed: str) -> bool:
    cleaned = (seed or "").strip()
    return cleaned in _PLACEHOLDER_SEEDS or cleaned.startswith("replace-with-")


def ensure_event_loop() -> asyncio.AbstractEventLoop:
    """Devuelve un event loop; en Python 3.14+ el hilo principal puede no tener uno."""
    try:
        return asyncio.get_event_loop_policy().get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        return loop


def _get_session(sender: str) -> tuple[dict[str, Any], int]:
    entry = _SESSIONS.get(sender)
    if not entry:
        return {}, 0
    ts, profile, turns = entry
    if time.monotonic() - ts > _TTL_SECONDS:
        _SESSIONS.pop(sender, None)
        return {}, 0
    _SESSIONS.move_to_end(sender)
    return dict(profile), turns


def _save_session(sender: str, profile: dict[str, Any], turns: int) -> None:
    if not sender:
        return
    _SESSIONS[sender] = (time.monotonic(), {k: v for k, v in profile.items() if not k.startswith("_")}, turns)
    _SESSIONS.move_to_end(sender)
    while len(_SESSIONS) > _MAX_SENDERS:
        _SESSIONS.popitem(last=False)


def _restore_session(ctx: Any, sender: str) -> None:
    """Agentverse Hosted es sin estado entre invocaciones: recupera el perfil desde ctx.storage."""
    try:
        if _get_session(sender)[1]:
            return
        stored = ctx.storage.get(f"sess:{sender}")
        if isinstance(stored, dict) and isinstance(stored.get("profile"), dict) and time.time() - float(stored.get("ts", 0)) < _TTL_SECONDS:
            _save_session(sender, stored["profile"], int(stored.get("turns", 1)))
    except Exception:  # sin storage (tests, versiones viejas): seguimos con la memoria en RAM
        pass


def _persist_session(ctx: Any, sender: str) -> None:
    try:
        entry = _SESSIONS.get(sender)
        if entry:
            ctx.storage.set(f"sess:{sender}", {"ts": time.time(), "profile": entry[1], "turns": entry[2]})
    except Exception:
        pass


def reset_history() -> None:
    _SESSIONS.clear()


def _get_history(sender: str) -> list[dict[str, str]]:
    """Resumen acotado de la sesión (sin guardar texto crudo ni datos sensibles)."""
    profile, turns = _get_session(sender)
    if not profile:
        return []
    return [{"role": "system", "content": f"Perfil acumulado ({turns} turno(s)): {describe_profile(profile)}."}]


def extract_user_text(content_items: Sequence[object]) -> str:
    """Texto no vacío de un ChatMessage; ignora los frames de control de sesión."""
    parts: list[str] = []
    for item in content_items:
        text = getattr(item, "text", None)
        if getattr(item, "type", "") == "text" and isinstance(text, str) and text.strip():
            parts.append(text.strip())
    return "\n".join(parts).strip()


def format_structured_reply(*, summary: str, status: str, model: str, latency_ms: int, extras: Sequence[str] = ()) -> str:
    lines = [summary.strip(), *extras, "", f"`status: {status} | tool: {TOOL_NAME} | model: {model} | latency: {latency_ms} ms`"]
    return "\n".join(lines)


def rules_label() -> str:
    try:
        return str(load_json("anselmo_rules.json")["montos"]["norma"])
    except Exception:
        return "reglas Anselmo"


async def run_specialist_task(user_text: str, *, profile: dict[str, Any] | None = None) -> dict[str, Any]:
    """Herramienta real del agente: motor de reglas + base de conocimiento (+ resumen Groq opcional).

    El resultado determinístico se calcula primero (milisegundos, sin red); el LLM solo
    agrega un resumen si entra en el presupuesto de tiempo y no inventa números.
    """
    started = time.perf_counter()
    result = analyze_text(user_text, profile)
    result["model"] = f"{TOOL_NAME}/{rules_label()}"
    sla = _float_env("AGENT_SLA_SECONDS", 15.0)
    budget = min(_float_env("LLM_TIMEOUT_SECONDS", 12.0), sla - (time.perf_counter() - started) - 2.5)
    if result["status"].startswith("completed") and resolve_llm_config()["provider"] != "none" and budget >= 2.0:
        context = llm_context(result)
        try:
            out = await asyncio.wait_for(
                asyncio.to_thread(complete_sync, LLM_SYSTEM_PROMPT, context, timeout_seconds=budget), timeout=budget + 0.5
            )
        except Exception as exc:  # timeout o error inesperado: seguimos con el resultado determinístico
            out = {"ok": False, "error": type(exc).__name__}
        if out.get("ok") and numbers_are_grounded(out["text"], context):
            result = attach_summary(result, out["text"])
            result["model"] += f" + {out['provider']}/{out['model']}"
        else:
            result["llm_note"] = out.get("error") or "summary_discarded"
    result["latency_ms"] = int((time.perf_counter() - started) * 1000)
    return result


def _build_reply(result: dict[str, Any], *, sender: str, clean_text: str, first_turn: bool, status: str | None = None, latency_ms: int | None = None) -> str:
    extras: list[str] = []
    if contains_sensitive_data(clean_text):
        extras += ["", f"**Aviso de privacidad:** {SENSITIVE_INPUT_WARNING}"]
    if needs_complex_referral(clean_text) and "130" not in result["text"]:
        extras += ["", f"_{REFERRAL_NOTE}_"]
    extras += ["", f"_{DISCLAIMER_SHORT}_"]
    if first_turn:
        extras += [f"_{PRIVACY_NOTE}_"]
    final_status = status or result.get("status", "completed")
    return format_structured_reply(
        summary=result["text"],
        status=final_status,
        model=str(result.get("model", f"{TOOL_NAME}/{rules_label()}")),
        latency_ms=int(result.get("latency_ms", 0) if latency_ms is None else latency_ms),
        extras=extras,
    )


async def handle_user_query(
    user_text: str,
    *,
    sender: str = "local-tester",
    sla_seconds: float | None = None,
    worker: Callable[..., Awaitable[dict]] | None = None,
    track_usage: bool = True,
) -> str:
    """Núcleo del agente: guarda de SLA (asyncio.wait_for) + herramienta + telemetría."""
    clean_text = (user_text or "").strip()
    if not clean_text:
        return ""
    if track_usage:
        track_shipmas_user(sender)

    deadline = _float_env("AGENT_SLA_SECONDS", 15.0) if sla_seconds is None else sla_seconds
    started = time.perf_counter()
    prior, turns = _get_session(sender)
    first_turn = turns == 0
    try:
        job = worker(clean_text) if worker is not None else run_specialist_task(clean_text, profile=prior)
        result = await asyncio.wait_for(job, timeout=deadline)
        if result.get("ok", True) and result.get("profile"):
            _save_session(sender, result["profile"], turns + 1)
        return _build_reply(result, sender=sender, clean_text=clean_text, first_turn=first_turn)
    except asyncio.TimeoutError:
        elapsed = int((time.perf_counter() - started) * 1000)
        LOGGER.warning("SLA timeout after %d ms (deadline=%.1fs)", elapsed, deadline)
        try:  # el motor es instantáneo: respondemos con el resultado determinístico en vez de un error
            result = analyze_text(clean_text, prior)
            result["text"] = "_La consulta tardó más de lo previsto, así que te dejo el resultado de las reglas sin resumen extra._\n\n" + result["text"]
            return _build_reply(result, sender=sender, clean_text=clean_text, first_turn=first_turn, status="fallback_timeout", latency_ms=elapsed)
        except Exception:
            return format_structured_reply(
                summary=f"### Respuesta rápida (límite de tiempo)\n\nProbá de nuevo con tus datos. Ejemplo: _{EXAMPLE_PROMPT}_\n\nSeguí tu caso: {CONTINUE_URL}",
                status="fallback_timeout", model="timeout-guard", latency_ms=elapsed, extras=["", f"_{DISCLAIMER_SHORT}_"],
            )
    except Exception as exc:
        elapsed = int((time.perf_counter() - started) * 1000)
        LOGGER.error("Specialist failed after %d ms: %s: %s", elapsed, type(exc).__name__, exc)
        return format_structured_reply(
            summary=f"### Error temporal\n\nNo pude completar la consulta ({type(exc).__name__}). Reintentá con edad, sexo y años de aportes. Ejemplo: _{EXAMPLE_PROMPT}_",
            status="fallback_error", model="error-guard", latency_ms=elapsed, extras=["", f"_{DISCLAIMER_SHORT}_"],
        )


async def process_chat_message(ctx: Any, sender: str, msg: Any) -> None:
    """Handler del Chat Protocol: ack inmediato, luego respuesta. Separado para poder testearlo offline."""
    from uagents_core.contrib.protocols.chat import ChatAcknowledgement, ChatMessage, EndSessionContent, StartSessionContent, TextContent

    # 1. Acknowledgement inmediato: lo primero que hace el agente, antes de cualquier trabajo.
    await ctx.send(sender, ChatAcknowledgement(timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id))
    for item in msg.content:
        if isinstance(item, StartSessionContent):
            ctx.logger.info("Chat session started (msg_id=%s)", msg.msg_id)
        elif isinstance(item, EndSessionContent):
            ctx.logger.info("Chat session ended (msg_id=%s)", msg.msg_id)
    user_text = extract_user_text(msg.content)
    if not user_text:
        return
    # 2. Ping de telemetría (no bloqueante; nunca debe impedir la respuesta)
    try:
        track_shipmas_user(sender)
    except Exception as exc:
        ctx.logger.warning("telemetry skipped: %s", type(exc).__name__)
    ctx.logger.info("Handling inbound text (%d chars)", len(user_text))
    # 3. Especialista bajo la guarda de SLA (perfil persistido en ctx.storage para Hosted)
    _restore_session(ctx, sender)
    reply_text = await handle_user_query(user_text, sender=sender, track_usage=False)
    _persist_session(ctx, sender)
    await ctx.send(sender, ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(), content=[TextContent(type="text", text=reply_text)]))


def _resolve_seed() -> str:
    """AGENT_SEED del entorno; si falta, genera uno único y lo guarda en .agent_seed (la dirección agent1q... queda estable)."""
    import secrets
    from pathlib import Path

    seed = os.getenv("AGENT_SEED", "").strip()
    if not is_placeholder_seed(seed):
        return seed
    if os.getenv("ALLOW_DEV_SEED", "").lower() == "true":
        return seed or "shipmas-dev-seed-change-me"
    path = Path(os.getenv("AGENT_SEED_FILE") or (Path(__file__).resolve().parent / ".agent_seed"))
    try:
        if path.exists() and not is_placeholder_seed(path.read_text(encoding="utf-8").strip()):
            return path.read_text(encoding="utf-8").strip()
        generated = secrets.token_hex(24)
        path.write_text(generated + "\n", encoding="utf-8")
        LOGGER.warning("AGENT_SEED no estaba definido: generé uno único y lo guardé en %s (no lo subas a git).", path)
        return generated
    except OSError as exc:
        raise ValueError(
            "Falta AGENT_SEED y no pude guardar uno nuevo. Generalo con: "
            'python3 -c "import secrets; print(secrets.token_hex(24))" y ponelo en .env'
        ) from exc


def create_uagent(*, hosted: bool = False):
    """Arma el uAgent con Chat Protocol. hosted=True: Agent() sin seed/puerto (Agentverse Hosted)."""
    seed = "" if hosted else _resolve_seed()
    from uagents import Agent, Context, Protocol
    from uagents_core.contrib.protocols.chat import ChatAcknowledgement, ChatMessage, chat_protocol_spec

    if hosted:
        agent = Agent()
    else:
        agent = Agent(
            name=os.getenv("AGENT_NAME", "dr-anselmo"),
            seed=seed,
            port=_int_env("AGENT_PORT", 8001),
            mailbox=os.getenv("AGENT_MAILBOX", "true").lower() == "true",
            loop=ensure_event_loop(),
        )
    chat_proto = Protocol(spec=chat_protocol_spec)

    @chat_proto.on_message(ChatMessage)
    async def on_chat_message(ctx: Context, sender: str, msg: ChatMessage):
        await process_chat_message(ctx, sender, msg)

    @chat_proto.on_message(ChatAcknowledgement)
    async def on_ack(ctx: Context, sender: str, msg: ChatAcknowledgement):
        ctx.logger.debug("Ack for %s from %s", msg.acknowledged_msg_id, sender)

    agent.include(chat_proto, publish_manifest=True)
    return agent


def main() -> None:
    parser = argparse.ArgumentParser(description="Dr Anselmo: Fetch.ai uAgent de jubilación (Argentina)")
    parser.add_argument("--local-test", type=str, default=None, help="Corre una consulta localmente (sin uAgents ni telemetría) e imprime la respuesta.")
    args = parser.parse_args()
    if args.local_test is not None:
        print(asyncio.run(handle_user_query(args.local_test, track_usage=False)))
        return
    agent = create_uagent()
    print(f"Starting Fetch.ai agent: {agent.name}")
    print(f"Agentverse address: {agent.address}")
    print(f"Agentverse profile: https://agentverse.ai/agents/details/{agent.address}/profile")
    agent.run()


if __name__ == "__main__":
    main()
