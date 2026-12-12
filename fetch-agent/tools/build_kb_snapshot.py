#!/usr/bin/env python3
"""Arma fetch-agent/data/kb_snapshot.json desde landing/knowledge/*.md.

Misma base de conocimiento que usa la app (chunking por encabezados H2), en un
JSON liviano para que el agente no dependa de tener el repo completo al lado.
Uso (desde la raíz del repo):  python3 fetch-agent/tools/build_kb_snapshot.py
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
KB_DIR = REPO / "landing" / "knowledge"
OUT = REPO / "fetch-agent" / "data" / "kb_snapshot.json"
MAX_CHUNK_CHARS = 900


def parse_frontmatter(raw: str) -> tuple[dict, str]:
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", raw, re.S)
    if not m:
        return {}, raw
    fm: dict = {}
    key = None
    for line in m.group(1).splitlines():
        if re.match(r"^[A-Za-z_]+:", line):
            key, _, val = line.partition(":")
            val = val.strip()
            if val.startswith("[") and val.endswith("]"):
                fm[key] = [v.strip().strip("\"'") for v in val[1:-1].split(",") if v.strip()]
            elif val == "":
                fm[key] = []
            else:
                fm[key] = val.strip("\"'")
        elif key and line.strip().startswith("- "):
            item = line.strip()[2:].strip()
            if isinstance(fm.get(key), list):
                fm[key].append(item.strip("\"'"))
    return fm, m.group(2)


def chunks_of(body: str, doc_title: str) -> list[tuple[str, str]]:
    parts = re.split(r"^## +(.+)$", body, flags=re.M)
    out: list[tuple[str, str]] = []
    intro = re.sub(r"^# .*$", "", parts[0], flags=re.M).strip()
    if intro:
        out.append((doc_title, intro))
    for i in range(1, len(parts), 2):
        out.append((parts[i].strip(), parts[i + 1].strip()))
    return out


def clean(text: str) -> str:
    text = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r"\1", text)  # links -> texto
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def main() -> int:
    docs = []
    for path in sorted(KB_DIR.glob("*.md")):
        if path.name == "README.md":
            continue
        fm, body = parse_frontmatter(path.read_text(encoding="utf-8"))
        title = fm.get("titulo") or path.stem
        urls = [u for u in fm.get("fuentes", []) if isinstance(u, str) and u.startswith("http")]
        chunks = []
        for sec, text in chunks_of(body, title):
            urls_in: list[str] = []
            for u in re.findall(r"\]\((https?://[^)\s]+)\)", text):
                if u not in urls_in:
                    urls_in.append(u)
            text = clean(text)
            if len(text) < 30:
                continue
            chunks.append({"seccion": sec, "texto": text[:MAX_CHUNK_CHARS], "urls": urls_in[:3]})
        docs.append(
            {
                "id": fm.get("id", path.stem),
                "archivo": path.name,
                "titulo": title,
                "aplica_a": fm.get("aplica_a", []),
                "provincias": fm.get("provincias", []),
                "verificado": fm.get("verificado", ""),
                "fuentes": urls[:4],
                "chunks": chunks,
            }
        )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"version": 1, "origen": "landing/knowledge", "documentos": docs}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    n = sum(len(d["chunks"]) for d in docs)
    print(f"{len(docs)} documentos, {n} fragmentos -> {OUT.relative_to(REPO)} ({OUT.stat().st_size // 1024} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
