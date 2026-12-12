"""Nebius Token Factory open-weight LLM client with deterministic fallback (Issue #19).

Architecture:
- The deterministic engine (`skill_router` + `jubilacion_specialist`) ALWAYS
  computes eligibility, gaps, verified amounts, and official source citations.
- When `NEBIUS_API_KEY` is configured, this client asks an open-weight model on
  Nebius Token Factory (OpenAI-compatible `/chat/completions`) to explain the
  verified result warmly in Rioplatense Spanish (voseo), keeping every figure
  and official URL intact.
- If the primary model fails or times out, it retries `NEBIUS_FALLBACK_MODEL_ID`.
- If Nebius is disabled, unconfigured, or unreachable within budget, it falls
  back seamlessly to the deterministic template so the 15s SLA never breaks.
"""

from __future__ import annotations

import json
import logging
import os
import time
import urllib.error
import urllib.request
from typing import Any

from skill_router import route_and_respond_sync

LOGGER = logging.getLogger("shipmas.nebius_client")

DEFAULT_NEBIUS_BASE_URL = "https://api.tokenfactory.nebius.com/v1"
DEFAULT_PRIMARY_MODEL = "Qwen/Qwen3-30B-A3B-Instruct-2507"
DEFAULT_FALLBACK_MODEL = "openai/gpt-oss-120b"
DEFAULT_TIMEOUT_SECONDS = 6.0

_SYSTEM_PROMPT = (
    "Sos Dr Anselmo, un médico de barrio jubilado que orienta con calidez y en voseo "
    "rioplatense sobre jubilación en Argentina (ANSES).\n"
    "Reglas estrictas:\n"
    "1. NO cambies el veredicto de elegibilidad ni ningún número (edad, aportes, montos) "
    "del resultado determinístico que recibís.\n"
    "2. Conservá todas las citas de leyes, artículos y URLs oficiales exactamente como vienen.\n"
    "3. Nunca pidas Clave de la Seguridad Social, CUIL completo ni fotos de DNI.\n"
    "4. Respondé breve, claro y empático (máximo 180 palabras)."
)


def _float_env(name: str, default: float) -> float:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        parsed = float(raw)
        return parsed if parsed > 0 else default
    except ValueError:
        return default


def resolve_llm_config() -> dict[str, Any]:
    """Resolve Nebius Token Factory configuration from environment variables."""
    api_key = os.getenv("NEBIUS_API_KEY", "").strip()
    enabled = os.getenv("NEBIUS_ENABLED", "true").strip().lower() not in ("0", "false", "no", "off")
    base_url = (os.getenv("NEBIUS_BASE_URL", "").strip() or DEFAULT_NEBIUS_BASE_URL).rstrip("/")
    primary_model = (
        os.getenv("NEBIUS_MODEL_ID", "").strip()
        or os.getenv("NEBIUS_MODEL", "").strip()
        or DEFAULT_PRIMARY_MODEL
    )
    fallback_model = os.getenv("NEBIUS_FALLBACK_MODEL_ID", "").strip() or DEFAULT_FALLBACK_MODEL
    timeout_s = _float_env("NEBIUS_TIMEOUT_SECONDS", DEFAULT_TIMEOUT_SECONDS)

    if api_key and enabled:
        return {
            "provider": "nebius-token-factory",
            "enabled": True,
            "api_key": api_key,
            "base_url": base_url,
            "model_id": primary_model,
            "fallback_model_id": fallback_model,
            "timeout_seconds": timeout_s,
        }

    return {
        "provider": "deterministic-tool",
        "enabled": False,
        "api_key": "",
        "base_url": base_url,
        "model_id": "jubilacion-specialist/sample-anses-rules",
        "fallback_model_id": "",
        "timeout_seconds": timeout_s,
    }


def _call_openai_chat(
    *,
    base_url: str,
    api_key: str,
    model: str,
    messages: list[dict[str, str]],
    timeout_seconds: float,
) -> tuple[str, dict[str, Any]]:
    """Invoke OpenAI-compatible `/chat/completions` using stdlib urllib."""
    endpoint = f"{base_url.rstrip('/')}/chat/completions"
    payload = json.dumps(
        {
            "model": model,
            "messages": messages,
            "temperature": 0.2,
            "max_tokens": 420,
        },
        ensure_ascii=False,
    ).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=payload,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "User-Agent": "DrAnselmoAgent/1.0",
        },
    )

    started = time.perf_counter()
    with urllib.request.urlopen(req, timeout=timeout_seconds) as resp:
        raw = resp.read().decode("utf-8")
    elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))

    parsed = json.loads(raw)
    choices = parsed.get("choices") or []
    content = ""
    if choices:
        content = str((choices[0].get("message") or {}).get("content") or "").strip()
    if not content:
        raise ValueError("Respuesta vacía del modelo open weight.")

    usage = parsed.get("usage") or {}
    completion_tokens = usage.get("completion_tokens")
    tokens_per_sec = (
        round(float(completion_tokens) / (elapsed_ms / 1000.0), 1)
        if isinstance(completion_tokens, (int, float)) and completion_tokens > 0
        else None
    )
    telemetry = {
        "provider": "nebius-token-factory",
        "model": str(parsed.get("model") or model),
        "latency_ms": elapsed_ms,
        "prompt_tokens": usage.get("prompt_tokens"),
        "completion_tokens": completion_tokens,
        "tokens_per_sec": tokens_per_sec,
    }
    return content, telemetry


def complete_sync(
    user_text: str,
    *,
    history: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    """Run deterministic specialist first, optionally polishing via Nebius Token Factory."""
    base_result = route_and_respond_sync(user_text, history=history)
    cfg = resolve_llm_config()
    if not cfg["enabled"]:
        return base_result

    # Never call external LLM for invalid/empty inputs or if deterministic text is empty.
    base_text = str(base_result.get("text") or "").strip()
    if not base_text:
        return base_result

    messages: list[dict[str, str]] = [{"role": "system", "content": _SYSTEM_PROMPT}]
    for turn in (history or [])[-4:]:
        role = turn.get("role")
        content = str(turn.get("content") or "").strip()
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content[:500]})

    messages.append(
        {
            "role": "user",
            "content": (
                f"Consulta del usuario:\n{user_text}\n\n"
                f"Resultado determinístico verificado (respetar veredicto, montos y URLs):\n{base_text}"
            ),
        }
    )

    candidates = [cfg["model_id"]]
    if cfg["fallback_model_id"] and cfg["fallback_model_id"] != cfg["model_id"]:
        candidates.append(cfg["fallback_model_id"])

    last_error = ""
    for idx, model_name in enumerate(candidates):
        try:
            polished, telemetry = _call_openai_chat(
                base_url=cfg["base_url"],
                api_key=cfg["api_key"],
                model=model_name,
                messages=messages,
                timeout_seconds=cfg["timeout_seconds"],
            )
            LOGGER.info(
                "Nebius response ok | model=%s | latency_ms=%s | completion_tokens=%s | fallback=%s",
                telemetry["model"],
                telemetry["latency_ms"],
                telemetry["completion_tokens"],
                idx > 0,
            )
            enriched = dict(base_result)
            enriched["text"] = polished
            enriched["model"] = f"nebius/{telemetry['model']}"
            enriched["latency_ms"] = int(base_result.get("latency_ms", 0)) + telemetry["latency_ms"]
            structured = dict(base_result.get("structured") or {})
            structured["nebius"] = {**telemetry, "used_fallback_model": idx > 0}
            enriched["structured"] = structured
            return enriched
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError, json.JSONDecodeError) as exc:
            last_error = f"{type(exc).__name__}: {exc}"
            LOGGER.warning("Nebius model %s failed (%s); trying fallback", model_name, type(exc).__name__)

    LOGGER.warning("All Nebius models failed (%s); falling back to deterministic template", last_error)
    fallback_result = dict(base_result)
    structured = dict(base_result.get("structured") or {})
    structured["nebius_fallback"] = {"reason": last_error or "unavailable"}
    fallback_result["structured"] = structured
    return fallback_result
