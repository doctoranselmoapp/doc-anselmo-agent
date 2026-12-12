#!/usr/bin/env python3
"""Build and validate the Dr Anselmo Markdown knowledge index (Issue #15).

Scans `knowledge/**/*.md`, validates required YAML frontmatter fields
(failing hard if `fuente_url` or any mandatory field is missing/invalid),
extracts `[[wikilinks]]`, and writes a deterministic JSON index consumable
by the agent and compatible with GBrain Markdown pages.

Usage:
    python3 scripts/build_index.py
    python3 scripts/build_index.py --knowledge-dir knowledge --output knowledge/index.json
    python3 scripts/build_index.py --check
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

REQUIRED_FIELDS = (
    "type",
    "titulo",
    "fuente_url",
    "articulos",
    "verificado_el",
    "verificado_por",
    "vigente",
)
VALID_VIGENTE = {"sí", "no", "a confirmar"}
_WIKILINK_RE = re.compile(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]")
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class ValidationError(ValueError):
    """Raised when one or more knowledge pages fail validation."""


def parse_frontmatter(raw: str, path: Path) -> tuple[dict[str, str], str]:
    """Parse simple key: value YAML frontmatter from a Markdown file."""
    lines = raw.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValidationError(f"{path}: falta el bloque de frontmatter YAML inicial ('---').")

    end_idx = None
    for idx in range(1, len(lines)):
        if lines[idx].strip() == "---":
            end_idx = idx
            break
    if end_idx is None:
        raise ValidationError(f"{path}: bloque de frontmatter YAML sin cierre ('---').")

    meta: dict[str, str] = {}
    for line in lines[1:end_idx]:
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        if ":" not in stripped:
            raise ValidationError(f"{path}: línea inválida en frontmatter: {line!r}")
        key, val = stripped.split(":", 1)
        key = key.strip()
        val = val.strip()
        if len(val) >= 2 and val[0] == val[-1] and val[0] in ("'", '"'):
            val = val[1:-1].strip()
        meta[key] = val

    body = "\n".join(lines[end_idx + 1 :]).strip()
    return meta, body


def extract_wikilinks(body: str) -> list[str]:
    """Return sorted unique target slugs referenced via [[wikilinks]]."""
    seen: list[str] = []
    for match in _WIKILINK_RE.finditer(body):
        slug = match.group(1).strip()
        if slug and slug not in seen:
            seen.append(slug)
    return sorted(seen)


def extract_summary(body: str, max_chars: int = 280) -> str:
    """Extract first plain paragraph after heading for quick agent lookup."""
    paragraphs: list[str] = []
    current: list[str] = []
    for line in body.splitlines():
        s = line.strip()
        if not s:
            if current:
                paragraphs.append(" ".join(current))
                current = []
            continue
        if s.startswith("#") or s.startswith(">") or s.startswith("|") or s.startswith("```"):
            continue
        current.append(s)
    if current:
        paragraphs.append(" ".join(current))
    text = paragraphs[0] if paragraphs else ""
    text = _WIKILINK_RE.sub(r"\1", text)
    if len(text) > max_chars:
        return text[: max_chars - 1].rstrip() + "…"
    return text


def validate_meta(meta: dict[str, str], path: Path) -> list[str]:
    """Return list of validation errors for a page's frontmatter."""
    errors: list[str] = []
    for field in REQUIRED_FIELDS:
        if not meta.get(field, "").strip():
            errors.append(f"{path}: falta el campo obligatorio '{field}' en frontmatter.")

    fuente_url = meta.get("fuente_url", "").strip()
    if fuente_url and not (fuente_url.startswith("https://") or fuente_url.startswith("http://")):
        errors.append(f"{path}: 'fuente_url' debe ser una URL válida (http/https), recibido: {fuente_url!r}.")

    vigente = meta.get("vigente", "").strip().lower()
    if vigente and vigente not in VALID_VIGENTE:
        errors.append(
            f"{path}: 'vigente' debe ser uno de {sorted(VALID_VIGENTE)}, recibido: {meta.get('vigente')!r}."
        )

    verificado_el = meta.get("verificado_el", "").strip()
    if verificado_el and not _DATE_RE.match(verificado_el):
        errors.append(
            f"{path}: 'verificado_el' debe tener formato YYYY-MM-DD, recibido: {verificado_el!r}."
        )
    return errors


def build_index(knowledge_dir: Path) -> dict[str, Any]:
    """Scan `knowledge_dir`, validate all Markdown pages, and return index dict."""
    if not knowledge_dir.exists():
        raise ValidationError(f"No existe el directorio de conocimiento: {knowledge_dir}")

    md_files = sorted(knowledge_dir.rglob("*.md"))
    if not md_files:
        raise ValidationError(f"No se encontraron archivos Markdown en {knowledge_dir}")

    errors: list[str] = []
    pages: list[dict[str, Any]] = []
    slug_map: dict[str, str] = {}

    for path in md_files:
        rel = path.relative_to(knowledge_dir).as_posix()
        try:
            meta, body = parse_frontmatter(path.read_text(encoding="utf-8"), path)
        except ValidationError as exc:
            errors.append(str(exc))
            continue

        page_errors = validate_meta(meta, path)
        if page_errors:
            errors.extend(page_errors)
            continue

        slug = path.stem
        if slug in slug_map:
            errors.append(f"{path}: slug duplicado '{slug}' (ya usado por {slug_map[slug]}).")
            continue
        slug_map[slug] = rel

        wikilinks = extract_wikilinks(body)
        pages.append(
            {
                "slug": slug,
                "path": rel,
                "type": meta["type"],
                "titulo": meta["titulo"],
                "fuente_url": meta["fuente_url"],
                "articulos": meta["articulos"],
                "verificado_el": meta["verificado_el"],
                "verificado_por": meta["verificado_por"],
                "vigente": meta["vigente"].lower(),
                "wikilinks": wikilinks,
                "summary": extract_summary(body),
            }
        )

    # Check broken internal wikilinks
    known_slugs = set(slug_map.keys())
    for page in pages:
        missing_links = [link for link in page["wikilinks"] if link not in known_slugs]
        if missing_links:
            errors.append(
                f"{knowledge_dir / page['path']}: wikilinks rotos -> {', '.join(missing_links)}"
            )

    if errors:
        raise ValidationError("\n".join(errors))

    return {
        "schema_version": "1.0",
        "page_count": len(pages),
        "pages": pages,
    }


def main(argv: list[str] | None = None) -> int:
    repo_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Build Dr Anselmo Markdown knowledge index.")
    parser.add_argument(
        "--knowledge-dir",
        type=Path,
        default=repo_root / "knowledge",
        help="Path to the Markdown knowledge directory.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=repo_root / "knowledge" / "index.json",
        help="Path to write the generated JSON index.",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate pages without writing the output JSON file.",
    )
    args = parser.parse_args(argv)

    try:
        index = build_index(args.knowledge_dir)
    except ValidationError as exc:
        print(f"[ERROR] Validación de corpus fallida:\n{exc}", file=sys.stderr)
        return 1

    if not args.check:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(
            json.dumps(index, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"[OK] Índice generado en {args.output} ({index['page_count']} páginas válidas).")
    else:
        print(f"[OK] Corpus válido ({index['page_count']} páginas verificadas).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
