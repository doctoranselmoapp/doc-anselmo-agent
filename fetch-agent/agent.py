"""
Merry Shipmas Fetch.ai uAgent — Jubilate Ya (jubilación ANSES, reglas de ejemplo).

- Immediate ChatAcknowledgement on inbound ChatMessage
- Deterministic jubilacion_specialist workflow (15s asyncio.wait_for guard)
- Non-blocking Merry Shipmas telemetry via fetch_users_ping
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import os
import time
from collections import OrderedDict
from datetime import datetime, timezone
from typing import Awaitable, Callable, Sequence
from uuid import uuid4

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

from disclaimer import (
    COMPLEX_CASE_REFERRAL,
    PRIVACY_NOTICE,
    SENSITIVE_INPUT_WARNING,
    SHORT_DISCLAIMER,
    contains_sensitive_data,
    needs_complex_referral,
    redact_sensitive_data,
    with_disclaimer,
)
from fetch_users_ping import track_shipmas_user
from skill_router import route_and_respond_sync

logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(name)s: %(message)s")
LOGGER = logging.getLogger("shipmas.jubilate_ya")

_PLACEHOLDER_SEEDS = {
    "",
    "replace-with-a-unique-random-seed-phrase",
    "replace-with-a-random-seed-phrase",
    "shipmas-dev-seed-change-me",
}

_MAX_HISTORY_TURNS = 4
_MAX_HISTORY_SENDERS = 256
_HISTORY_TTL_SECONDS = 1800.0
_CONVERSATION_HISTORY: OrderedDict[str, tuple[float, list[dict[str, str]]]] = OrderedDict()


def _float_env(name: str, default: float) -> float:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        parsed = float(raw)
        return parsed if parsed > 0 else default
    except ValueError:
        return default


def _int_env(name: str, default: int) -> int:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        parsed = int(raw)
        return parsed if parsed > 0 else default
    except ValueError:
        return default


def is_placeholder_seed(seed: str) -> bool:
    cleaned = (seed or "").strip()
    return cleaned in _PLACEHOLDER_SEEDS or cleaned.startswith("replace-with-")


def ensure_event_loop() -> asyncio.AbstractEventLoop:
    """Return an event loop, creating one on Python 3.14+ when MainThread has none."""
    try:
        return asyncio.get_event_loop_policy().get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        return loop


def _get_history(sender: str) -> list[dict[str, str]]:
    now = time.monotonic()
    entry = _CONVERSATION_HISTORY.get(sender)
    if not entry:
        return []
    ts, turns = entry
    if now - ts > _HISTORY_TTL_SECONDS:
        _CONVERSATION_HISTORY.pop(sender, None)
        return []
    _CONVERSATION_HISTORY.move_to_end(sender)
    return list(turns)


def _append_history(sender: str, user_text: str, reply_text: str) -> None:
    if not sender:
        return
    now = time.monotonic()
    turns = _get_history(sender)
    turns.append({"role": "user", "content": user_text[:600]})
    turns.append({"role": "assistant", "content": reply_text[:600]})
    turns = turns[-(2 * _MAX_HISTORY_TURNS) :]
    _CONVERSATION_HISTORY[sender] = (now, turns)
    _CONVERSATION_HISTORY.move_to_end(sender)
    while len(_CONVERSATION_HISTORY) > _MAX_HISTORY_SENDERS:
        _CONVERSATION_HISTORY.popitem(last=False)


def reset_history() -> None:
    _CONVERSATION_HISTORY.clear()


def extract_user_text(content_items: Sequence[object]) -> str:
    text_parts: list[str] = []
    for item in content_items:
        item_type = getattr(item, "type", "")
        text = getattr(item, "text", None)
        if item_type == "text" and isinstance(text, str) and text.strip():
            text_parts.append(text.strip())
    return "\n".join(text_parts).strip()


def format_structured_reply(
    *,
    title: str,
    summary: str,
    actions: Sequence[str] = (),
    model: str = "jubilacion-specialist/sample-anses-rules",
    latency_ms: int = 0,
    status: str = "completed",
) -> str:
    lines = [
        f"### {title}",
        "",
        summary.strip(),
    ]
    if actions:
        lines.append("")
        lines.append("**Próximos pasos sugeridos:**")
        for idx, action in enumerate(actions, start=1):
            lines.append(f"{idx}. {action}")
    lines.append("")
    lines.append(f"`status: {status} | model: {model} | latency: {latency_ms} ms`")
    return "\n".join(lines)


async def run_specialist_task(
    user_text: str,
    *,
    history: list[dict[str, str]] | None = None,
) -> dict:
    return await asyncio.to_thread(route_and_respond_sync, user_text, history=history)


async def handle_user_query(
    user_text: str,
    *,
    sender: str = "local-tester",
    sla_seconds: float | None = None,
    worker: Callable[[str], Awaitable[dict]] | None = None,
    track_usage: bool = True,
) -> str:
    clean_text = (user_text or "").strip()
    if not clean_text:
        return ""

    if track_usage:
        track_shipmas_user(sender)

    deadline = _float_env("AGENT_SLA_SECONDS", 15.0) if sla_seconds is None else sla_seconds
    started = time.perf_counter()

    is_first_turn = len(_get_history(sender)) == 0
    has_sensitive = contains_sensitive_data(clean_text)
    is_complex = needs_complex_referral(clean_text)

    def _enrich_summary(base_summary: str) -> str:
        sections: list[str] = []
        if is_first_turn:
            sections.append(f"> {SHORT_DISCLAIMER}\n> {PRIVACY_NOTICE}")
        if has_sensitive:
            sections.append(f"**Aviso de privacidad:** {SENSITIVE_INPUT_WARNING}")
        sections.append(base_summary.strip())
        if is_complex and "130" not in base_summary:
            sections.append(f"**Derivación recomendada:** {COMPLEX_CASE_REFERRAL}")
        return "\n\n".join(part for part in sections if part)

    try:
        if worker is not None:
            result = await asyncio.wait_for(worker(clean_text), timeout=deadline)
        else:
            result = await asyncio.wait_for(
                run_specialist_task(clean_text, history=_get_history(sender)),
                timeout=deadline,
            )
        reply_summary = _enrich_summary(str(result.get("text", "")))
        _append_history(sender, redact_sensitive_data(clean_text), reply_summary)
        if result.get("structured", {}).get("error"):
            status = "invalid_input"
        elif result.get("eligible"):
            status = "completed"
        elif result.get("ok"):
            status = "completed_with_alternate"
        else:
            status = "fallback_no_service"
        actions = result.get("actions") or [
            "Contame si ya cobrás otra prestación o si aportás por monotributo.",
            "Pedime alternativas (PUAM, moratoria) si no alcanzás los 30 años de aportes.",
            "Para regímenes especiales, invalidez o juicios, consultá en ANSES (130) o con un abogado previsional.",
        ]
        return with_disclaimer(format_structured_reply(
            title="Jubilate Ya — Especialista ANSES (simulación)",
            summary=reply_summary,
            actions=actions,
            model=str(result.get("model", "jubilacion-specialist/sample-anses-rules")),
            latency_ms=int(result.get("latency_ms", 0)),
            status=status,
        ))
    except asyncio.TimeoutError:
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        LOGGER.warning("SLA timeout after %d ms", elapsed_ms)
        return with_disclaimer(format_structured_reply(
            title="Respuesta rápida (límite de tiempo)",
            summary=_enrich_summary(
                "La simulación tardó demasiado; probá de nuevo con edad, género y años de aportes."
            ),
            actions=["Ejemplo: Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?"],
            latency_ms=elapsed_ms,
            status="fallback_timeout",
        ))
    except Exception as exc:
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        LOGGER.error("Specialist failed: %s: %s", type(exc).__name__, exc)
        return with_disclaimer(format_structured_reply(
            title="Error temporal",
            summary=_enrich_summary(f"No pude completar la consulta ({type(exc).__name__})."),
            actions=["Reintentá con los tres datos: edad, mujer/hombre, años de aportes."],
            latency_ms=elapsed_ms,
            status="fallback_error",
        ))


def create_uagent():
    from uagents import Agent, Context, Protocol
    from uagents_core.contrib.protocols.chat import (
        ChatAcknowledgement,
        ChatMessage,
        EndSessionContent,
        StartSessionContent,
        TextContent,
        chat_protocol_spec,
    )

    seed = os.getenv("AGENT_SEED", "").strip()
    if is_placeholder_seed(seed) and os.getenv("ALLOW_DEV_SEED", "").lower() != "true":
        raise ValueError(
            "Set a unique AGENT_SEED in .env so your agent does not collide on Agentverse. "
            'Generate one with: python3 -c "import secrets; print(secrets.token_hex(24))"'
        )

    loop = ensure_event_loop()
    agent = Agent(
        name=os.getenv("AGENT_NAME", "jubilate-ya"),
        seed=seed or "shipmas-dev-seed-change-me",
        port=_int_env("AGENT_PORT", 8001),
        mailbox=os.getenv("AGENT_MAILBOX", "true").lower() == "true",
        loop=loop,
    )

    chat_proto = Protocol(spec=chat_protocol_spec)

    @chat_proto.on_message(ChatMessage)
    async def on_chat_message(ctx: Context, sender: str, msg: ChatMessage):
        await ctx.send(
            sender,
            ChatAcknowledgement(
                timestamp=datetime.now(timezone.utc),
                acknowledged_msg_id=msg.msg_id,
            ),
        )

        for item in msg.content:
            if isinstance(item, StartSessionContent):
                ctx.logger.info("Chat session started (msg_id=%s)", msg.msg_id)
            elif isinstance(item, EndSessionContent):
                ctx.logger.info("Chat session ended (msg_id=%s)", msg.msg_id)

        user_text = extract_user_text(msg.content)
        if not user_text:
            return

        track_shipmas_user(sender)
        ctx.logger.info("Handling inbound text (%d chars)", len(user_text))

        reply_text = await handle_user_query(user_text, sender=sender, track_usage=False)

        await ctx.send(
            sender,
            ChatMessage(
                timestamp=datetime.now(timezone.utc),
                msg_id=uuid4(),
                content=[TextContent(type="text", text=reply_text)],
            ),
        )

    @chat_proto.on_message(ChatAcknowledgement)
    async def on_ack(ctx: Context, sender: str, msg: ChatAcknowledgement):
        ctx.logger.debug("Ack for %s from %s", msg.acknowledged_msg_id, sender)

    agent.include(chat_proto, publish_manifest=True)
    return agent


def main() -> None:
    parser = argparse.ArgumentParser(description="Jubilate Ya — Fetch.ai uAgent")
    parser.add_argument(
        "--local-test",
        type=str,
        default=None,
        help="Run one query locally without starting uAgents.",
    )
    args = parser.parse_args()

    if args.local_test is not None:
        output = asyncio.run(handle_user_query(args.local_test, track_usage=False))
        print(output)
        return

    agent = create_uagent()
    print(f"Starting Fetch.ai agent: {agent.name}")
    print(f"Agentverse address: {agent.address}")
    print(f"Agentverse profile: https://agentverse.ai/agents/details/{agent.address}/profile")
    agent.run()


if __name__ == "__main__":
    main()