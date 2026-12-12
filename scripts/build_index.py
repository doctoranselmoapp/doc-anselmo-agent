#!/usr/bin/env python3
"""Arma el índice del corpus de Dr Anselmo (knowledge/) y valida el frontmatter.

Uso:
    python3 scripts/build_index.py              # escribe knowledge/index.json
    python3 scripts/build_index.py --check      # solo valida (sale con 1 si hay errores)

Falla si una página no tiene fuente_url (o algún otro campo obligatorio),
si «vigente» no es sí / no / a confirmar, o si un [[wikilink]] apunta a una página que no existe.
Sin dependencias externas: parsea un subconjunto chico de YAML (clave: valor y listas con «- »).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DEFAULT_ROOT = REPO / "knowledge"
REQUIRED = ("type", "titulo", "fuente_url", "articulos", "verificado_el", "verificado_por", "vigente")
VIGENTE_OK = {"sí", "si", "no", "a confirmar"}
WIKILINK = re.compile(r"\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]")
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
SKIP = {"README.md"}


def _unquote(value: str) -> str:
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        return value[1:-1]
    return value


def parse_frontmatter(text: str) -> tuple[dict[str, object], str]:
    if not text.startswith("---\n"):
        return {}, text
    end = text.find("\n---", 4)
    if end < 0:
        return {}, text
    block = text[4:end]
    body = text[end + 4 :].lstrip("\n")
    meta: dict[str, object] = {}
    current: str | None = None
    for raw in block.splitlines():
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        if raw.startswith(("  - ", "- ")) and current is not None:
            lst = meta.setdefault(current, [])
            if isinstance(lst, list):
                lst.append(_unquote(raw.split("- ", 1)[1]))
            continue
        if ":" in raw:
            key, value = raw.split(":", 1)
            current = key.strip()
            value = value.strip()
            meta[current] = _unquote(value) if value else []
    return meta, body


def validate(meta: dict[str, object], rel: str, known: set[str], body: str) -> list[str]:
    errors: list[str] = []
    for key in REQUIRED:
        val = meta.get(key)
        if val in (None, "", []):
            errors.append(f"{rel}: falta «{key}» en el frontmatter")
    url = meta.get("fuente_url")
    if isinstance(url, str) and url and not url.startswith(("https://", "http://")):
        errors.append(f"{rel}: fuente_url no es una URL: {url}")
    vig = meta.get("vigente")
    if isinstance(vig, str) and vig and vig.lower() not in VIGENTE_OK:
        errors.append(f"{rel}: vigente debe ser sí / no / a confirmar (vino «{vig}»)")
    fecha = meta.get("verificado_el")
    if isinstance(fecha, str) and fecha and not DATE.match(fecha):
        errors.append(f"{rel}: verificado_el debe ser AAAA-MM-DD (vino «{fecha}»)")
    for link in WIKILINK.findall(body):
        if link.strip() not in known:
            errors.append(f"{rel}: wikilink roto [[{link}]]")
    return errors


def build(root: Path) -> tuple[list[dict[str, object]], list[str]]:
    files = sorted(p for p in root.rglob("*.md") if p.name not in SKIP)
    known = {p.relative_to(root).with_suffix("").as_posix() for p in files}
    pages: list[dict[str, object]] = []
    errors: list[str] = []
    for path in files:
        rel = path.relative_to(root).as_posix()
        meta, body = parse_frontmatter(path.read_text(encoding="utf-8"))
        errors.extend(validate(meta, rel, known, body))
        slug = path.relative_to(root).with_suffix("").as_posix()
        pages.append(
            {
                "slug": slug,
                "path": rel,
                **{k: meta.get(k) for k in REQUIRED},
                "fuentes_extra": meta.get("fuentes_extra") or [],
                "links": sorted({l.strip() for l in WIKILINK.findall(body)}),
            }
        )
    if not files:
        errors.append(f"{root}: no hay páginas .md")
    return pages, errors


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    ap.add_argument("--out", type=Path, default=None, help="por defecto <root>/index.json")
    ap.add_argument("--check", action="store_true", help="solo validar, no escribir")
    args = ap.parse_args(argv)

    pages, errors = build(args.root)
    if errors:
        for e in errors:
            print(f"ERROR {e}", file=sys.stderr)
        return 1
    if not args.check:
        out = args.out or (args.root / "index.json")
        out.write_text(json.dumps({"pages": pages}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"OK {len(pages)} páginas → {out}")
    else:
        print(f"OK {len(pages)} páginas válidas")
    return 0


if __name__ == "__main__":
    sys.exit(main())
