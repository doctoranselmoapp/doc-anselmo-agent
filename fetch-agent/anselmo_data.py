"""Carga de los datos de Dr Anselmo (reglas y base de conocimiento).

Fuente única: data/anselmo_rules.json (exportado de landing/lib/rules/data.ts) y
data/kb_snapshot.json (exportado de landing/knowledge/**). `tools/bundle_hosted.py`
los embebe en `_EMBEDDED` para generar un agente de un solo archivo.
"""

from __future__ import annotations

import json
from pathlib import Path

_EMBEDDED: dict = {}
_CACHE: dict = {}


def load_json(name: str) -> dict:
    if name in _EMBEDDED:
        return _EMBEDDED[name]
    if name not in _CACHE:
        path = Path(__file__).resolve().parent / "data" / name
        with path.open(encoding="utf-8") as fh:
            _CACHE[name] = json.load(fh)
    return _CACHE[name]
