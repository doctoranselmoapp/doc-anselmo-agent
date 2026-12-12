#!/usr/bin/env python3
"""Vuelve a chequear que las URLs del corpus carguen (HTTP 200). Necesita red; no corre en los tests.

Uso: python3 scripts/check_sources.py
"""

from __future__ import annotations

import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "knowledge"
URL = re.compile(r"https?://[^\s|)\"'>]+")
# anses.gob.ar suele responder 403 a scripts (sí carga en navegador): se avisa, no se cuenta como error.
BLOQUEA_SCRIPTS = ("https://www.anses.gob.ar/",)


def main() -> int:
    urls: set[str] = set()
    for path in ROOT.rglob("*.md"):
        urls.update(u.rstrip(".,;") for u in URL.findall(path.read_text(encoding="utf-8")))
    bad = 0
    for url in sorted(urls):
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (dr-anselmo source check)"})
        try:
            with urllib.request.urlopen(req, timeout=40) as resp:
                status = resp.status
        except Exception as exc:  # noqa: BLE001
            status = getattr(exc, "code", None) or type(exc).__name__
        ok = status == 200
        if not ok and status == 403 and url.startswith(BLOQUEA_SCRIPTS):
            print(f"AVISO {status} {url} (abrilo en un navegador para confirmar)")
            continue
        bad += 0 if ok else 1
        print(f"{'OK ' if ok else 'MAL'} {status} {url}")
    print(f"{len(urls) - bad}/{len(urls)} OK")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
