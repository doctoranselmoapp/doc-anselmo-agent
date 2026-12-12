"""Cliente LLM opcional (Groq por defecto; Nebius Token Factory como alternativa).

Solo sirve para redactar un resumen en palabras simples *sobre* el resultado del
motor de reglas. Nunca lanza excepciones: si no hay clave, hay límite de uso o
se acaba el tiempo, devuelve ok=False y el agente responde igual con el
resultado determinístico. No imprime ni loguea claves.
"""

from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request
from typing import Any

GROQ_BASE_URL = "https://api.groq.com/openai/v1"
DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"
DEFAULT_GROQ_FALLBACK = "openai/gpt-oss-20b"
DEFAULT_NEBIUS_BASE_URL = "https://api.tokenfactory.nebius.com/v1"

_PLACEHOLDERS = {"", "your-groq-api-key", "your-nebius-api-key", "your-active-nebius-model-id"}


def _env(name: str, default: str = "") -> str:
    val = os.getenv(name, "").strip()
    return default if val in _PLACEHOLDERS else val


def _float_env(name: str, default: float) -> float:
    try:
        parsed = float(os.getenv(name, "").strip())
        return parsed if parsed > 0 else default
    except ValueError:
        return default


def resolve_llm_config() -> dict[str, Any]:
    if _env("GROQ_API_KEY"):
        models = [_env("GROQ_MODEL_ID", DEFAULT_GROQ_MODEL), _env("GROQ_FALLBACK_MODEL_ID", DEFAULT_GROQ_FALLBACK)]
        return {"provider": "groq", "api_key": _env("GROQ_API_KEY"), "base_url": _env("GROQ_BASE_URL", GROQ_BASE_URL).rstrip("/"),
                "models": [m for i, m in enumerate(models) if m and m not in models[:i]]}
    if _env("NEBIUS_API_KEY") and _env("NEBIUS_MODEL_ID"):
        models = [_env("NEBIUS_MODEL_ID"), _env("NEBIUS_FALLBACK_MODEL_ID")]
        return {"provider": "nebius", "api_key": _env("NEBIUS_API_KEY"), "base_url": _env("NEBIUS_BASE_URL", DEFAULT_NEBIUS_BASE_URL).rstrip("/"),
                "models": [m for m in models if m]}
    return {"provider": "none", "api_key": "", "base_url": "", "models": []}


def complete_sync(system_prompt: str, user_prompt: str, *, timeout_seconds: float | None = None, max_tokens: int = 500) -> dict[str, Any]:
    """Una sola llamada con presupuesto total de tiempo (LLM_TIMEOUT_SECONDS, 12 s por defecto)."""
    started = time.perf_counter()
    budget = timeout_seconds if timeout_seconds is not None else _float_env("LLM_TIMEOUT_SECONDS", 12.0)
    cfg = resolve_llm_config()
    if not cfg["api_key"] or not cfg["models"]:
        return {"ok": False, "text": "", "provider": "none", "model": "", "error": "llm_not_configured", "latency_ms": 0}
    last_error = "unknown"
    for model in cfg["models"]:
        remaining = budget - (time.perf_counter() - started)
        if remaining < 1.5:
            last_error = "budget_exhausted"
            break
        body: dict[str, Any] = {
            "model": model,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
            "temperature": 0.2,
            "max_completion_tokens": max_tokens,
        }
        if cfg["provider"] == "groq" and model.startswith("openai/gpt-oss"):
            body["reasoning_effort"] = "low"
        req = urllib.request.Request(
            f'{cfg["base_url"]}/chat/completions',
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json", "Authorization": f'Bearer {cfg["api_key"]}', "User-Agent": "dr-anselmo-fetch-agent/1.0"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=remaining) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            text = str(((data.get("choices") or [{}])[0].get("message") or {}).get("content") or "").strip()
            if text:
                return {"ok": True, "text": text, "provider": cfg["provider"], "model": model, "error": "",
                        "latency_ms": int((time.perf_counter() - started) * 1000)}
            last_error = "empty_completion"
        except urllib.error.HTTPError as exc:
            last_error = f"http_{exc.code}"
        except Exception as exc:  # timeouts, DNS, JSON...
            last_error = type(exc).__name__
    return {"ok": False, "text": "", "provider": cfg["provider"], "model": cfg["models"][0], "error": last_error,
            "latency_ms": int((time.perf_counter() - started) * 1000)}
