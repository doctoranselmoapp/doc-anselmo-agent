"""Starter-compatible shim; specialist is deterministic (jubilacion_specialist)."""

from __future__ import annotations

from jubilacion_specialist import evaluate_sync


def resolve_llm_config() -> dict[str, str]:
    return {
        "provider": "deterministic-tool",
        "api_key": "",
        "base_url": "",
        "model_id": "jubilacion-specialist/sample-anses-rules",
    }


def complete_sync(user_text: str, **_: object) -> dict:
    return evaluate_sync(user_text)