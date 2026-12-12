"""Búsqueda léxica en la base de conocimiento de Dr Anselmo (snapshot de landing/knowledge).

Sin dependencias ni embeddings: normaliza el texto, saca stopwords y suma puntos
por coincidencia en título, sección y cuerpo; da prioridad a las fichas que
aplican a la actividad y la provincia de la persona (misma idea que la app).
"""

from __future__ import annotations

import math
import re
from typing import Any

from anselmo_data import load_json
from anselmo_engine import normalize_text

_STOPWORDS = set(
    (
        "a al algo ante antes como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso "
        "esta este esto estos fue ha hay la las le les lo los mas me mi mis muy ni no nos o otra otro para pero por porque que "
        "quien se si sin sobre su sus tambien te tengo tenes tiene tu un una unas uno unos y ya yo vos soy estoy puedo quiero "
        "hace hacer anos ano mujer varon hombre jubilar jubilarme jubilo"
    ).split()
)
_INDEX: dict[str, Any] = {}


def tokens(text: str) -> list[str]:
    out = []
    for raw in re.findall(r"[a-z0-9]+", normalize_text(text)):
        if len(raw) < 2 or raw in _STOPWORDS:
            continue
        if len(raw) > 5 and raw.endswith("es"):
            raw = raw[:-2]
        elif len(raw) > 4 and raw.endswith("s"):
            raw = raw[:-1]
        out.append(raw)
    return out


def _build() -> dict[str, Any]:
    if _INDEX:
        return _INDEX
    snap = load_json("kb_snapshot.json")
    chunks, df = [], {}
    for doc in snap["documentos"]:
        for i, ch in enumerate(doc["chunks"]):
            rec = {
                "doc": doc,
                "seccion": ch["seccion"],
                "texto": ch["texto"],
                "urls": ch.get("urls", []),
                "t_title": set(tokens(doc["titulo"])),
                "t_sec": set(tokens(ch["seccion"])),
                "t_body": set(tokens(ch["texto"])),
                "t_aplica": set(tokens(" ".join(doc.get("aplica_a", [])).replace("-", " "))),
                "id": f"{doc['id']}#{i}",
            }
            for term in rec["t_title"] | rec["t_sec"] | rec["t_body"]:
                df[term] = df.get(term, 0) + 1
            chunks.append(rec)
    _INDEX.update({"chunks": chunks, "df": df, "n": len(chunks), "docs": len(snap["documentos"])})
    return _INDEX


def search(query: str, *, aplica_a: list[str] | None = None, provincia: str | None = None, limit: int = 4) -> list[dict[str, Any]]:
    """Devuelve hasta `limit` fragmentos (máx. 2 por ficha), ordenados por puntaje."""
    idx = _build()
    q = {t for t in tokens(query) if not t.isdigit()}
    wanted = set(tokens(" ".join(aplica_a or []).replace("_", " ")))
    prov = set(tokens(provincia or ""))
    scored = []
    for ch in idx["chunks"]:
        score = 0.0
        for term in q:
            idf = math.log(1 + idx["n"] / (1 + idx["df"].get(term, 0)))
            if term in ch["t_title"]:
                score += 2.0 * idf
            if term in ch["t_sec"]:
                score += 1.5 * idf
            if term in ch["t_body"]:
                score += 1.0 * idf
        if score <= 0:
            continue
        if wanted and wanted & ch["t_aplica"]:
            score *= 1.6
        provs = {p for p in ch["doc"].get("provincias", []) if p != "todas"}
        if prov and provs:
            score *= 1.4 if prov & set(tokens(" ".join(provs).replace("-", " "))) else 0.7
        scored.append((score, ch))
    scored.sort(key=lambda x: -x[0])
    if scored:
        top = scored[0][0]
        scored = [x for x in scored if x[0] >= 0.5 * top]
    hits, per_doc = [], {}
    for score, ch in scored:
        d = ch["doc"]["id"]
        if per_doc.get(d, 0) >= 2:
            continue
        per_doc[d] = per_doc.get(d, 0) + 1
        hits.append(
            {
                "id": ch["id"],
                "doc_id": d,
                "titulo": ch["doc"]["titulo"],
                "seccion": ch["seccion"],
                "texto": ch["texto"],
                "score": round(score, 2),
                "fuentes": ch["urls"] + [u for u in ch["doc"].get("fuentes", []) if u not in ch["urls"]],
                "verificado": ch["doc"].get("verificado", ""),
            }
        )
        if len(hits) >= limit:
            break
    return hits


def short_title(title: str) -> str:
    """Título corto de la ficha: corta en el primer ':' o ' ('."""
    return re.split(r":| \(", title, maxsplit=1)[0].strip()[:80]


def stats() -> dict[str, int]:
    idx = _build()
    return {"documentos": idx["docs"], "fragmentos": idx["n"]}
