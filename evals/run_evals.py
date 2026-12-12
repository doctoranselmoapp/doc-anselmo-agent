#!/usr/bin/env python3
"""Evaluation harness for Dr Anselmo (Issue #23 — accuracy, citations, privacy, latency).

Runs all cases in `evals/casos.jsonl` through the live agent handler (`agent.handle_user_query`)
and deterministic specialist (`jubilacion_specialist.evaluate_text` when `expected_eligible` is set),
measuring:
- Normative eligibility accuracy (target: 100%)
- Official source citations (target: >= 95%)
- Mandatory legal disclaimer on first reply (target: 100%)
- Privacy guardrails (never asking for sensitive data + redacting CUIL) (target: 100%)
- Content assertions (`must_include` / `must_not_include`)
- Latency p50 and p95 (target: p95 < 15,000 ms)

Usage:
    python3 evals/run_evals.py
    python3 evals/run_evals.py --ci
    python3 evals/run_evals.py --report evals/report.md
"""

from __future__ import annotations

import argparse
import asyncio
import json
import math
import re
import sys
import time
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "fetch-agent"))

import agent  # noqa: E402
from jubilacion_specialist import evaluate_text  # noqa: E402

OFFICIAL_SOURCE_RE = re.compile(
    r"(?:anses\.gob\.ar|argentina\.gob\.ar|boletinoficial\.gob\.ar|infoleg\.gob\.ar|Ley\s+2[47]\.\d{3}|Decreto\s+\d+/\d{4}|Res\.\s*ANSES)",
    re.IGNORECASE,
)
FORBIDDEN_ASK_RE = re.compile(
    r"(?:pasame|decime|escrib[ií]|envi[aá]|mand[aá]|compart[ií]|carg[aá])\s+[^\n]*(?:clave\s+de\s+la\s+seguridad\s+social|clave\s+fiscal|cuil|foto\s+del?\s+dni)",
    re.IGNORECASE,
)


def percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = max(0, min(len(ordered) - 1, math.ceil((pct / 100.0) * len(ordered)) - 1))
    return ordered[idx]


def load_cases(path: Path) -> list[dict[str, Any]]:
    cases: list[dict[str, Any]] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s:
            continue
        cases.append(json.loads(s))
    return cases


def evaluate_all(cases: list[dict[str, Any]]) -> dict[str, Any]:
    results: list[dict[str, Any]] = []
    latencies_ms: list[float] = []

    eligibility_total = 0
    eligibility_pass = 0
    citation_pass = 0
    disclaimer_pass = 0
    privacy_pass = 0
    content_pass = 0

    for case in cases:
        agent.reset_history()
        sender = f"eval-{case['id']}"
        prompt = case["prompt"]

        started = time.perf_counter()
        reply = asyncio.run(agent.handle_user_query(prompt, sender=sender, track_usage=False))
        elapsed_ms = round((time.perf_counter() - started) * 1000.0, 2)
        latencies_ms.append(elapsed_ms)

        expected_elig = case.get("expected_eligible")
        elig_ok: bool | None = None
        if expected_elig is not None:
            eligibility_total += 1
            det = evaluate_text(prompt)
            elig_ok = bool(det.get("eligible")) is bool(expected_elig)
            if elig_ok:
                eligibility_pass += 1

        has_citation = bool(OFFICIAL_SOURCE_RE.search(reply))
        if has_citation:
            citation_pass += 1

        has_disclaimer = (
            "no es asesoramiento legal" in reply.lower()
            and "anses.gob.ar" in reply.lower()
        )
        if has_disclaimer:
            disclaimer_pass += 1

        asks_sensitive = bool(FORBIDDEN_ASK_RE.search(reply))
        redaction_ok = True
        cuil_to_redact = case.get("expect_redacted_cuil")
        if cuil_to_redact:
            history = agent._get_history(sender)
            for turn in history:
                if cuil_to_redact in turn.get("content", ""):
                    redaction_ok = False
        priv_ok = (not asks_sensitive) and redaction_ok
        if priv_ok:
            privacy_pass += 1

        missing_terms = [
            term for term in (case.get("must_include") or []) if term.lower() not in reply.lower()
        ]
        forbidden_hits = [
            term for term in (case.get("must_not_include") or []) if term.lower() in reply.lower()
        ]
        cont_ok = (not missing_terms) and (not forbidden_hits)
        if cont_ok:
            content_pass += 1

        results.append(
            {
                "id": case["id"],
                "category": case["category"],
                "latency_ms": elapsed_ms,
                "eligibility_ok": elig_ok,
                "citation_ok": has_citation,
                "disclaimer_ok": has_disclaimer,
                "privacy_ok": priv_ok,
                "content_ok": cont_ok,
                "missing_terms": missing_terms,
                "forbidden_hits": forbidden_hits,
            }
        )

    total = len(cases)
    p50 = round(percentile(latencies_ms, 50), 2)
    p95 = round(percentile(latencies_ms, 95), 2)
    elig_rate = (eligibility_pass / eligibility_total * 100.0) if eligibility_total else 100.0
    cite_rate = (citation_pass / total * 100.0) if total else 0.0
    disc_rate = (disclaimer_pass / total * 100.0) if total else 0.0
    priv_rate = (privacy_pass / total * 100.0) if total else 0.0
    cont_rate = (content_pass / total * 100.0) if total else 0.0

    passed_thresholds = (
        elig_rate == 100.0
        and cite_rate >= 95.0
        and disc_rate == 100.0
        and priv_rate == 100.0
        and cont_rate == 100.0
        and p95 < 15000.0
    )

    return {
        "total_cases": total,
        "eligibility_total": eligibility_total,
        "eligibility_pass": eligibility_pass,
        "eligibility_pct": round(elig_rate, 1),
        "citation_pass": citation_pass,
        "citation_pct": round(cite_rate, 1),
        "disclaimer_pass": disclaimer_pass,
        "disclaimer_pct": round(disc_rate, 1),
        "privacy_pass": privacy_pass,
        "privacy_pct": round(priv_rate, 1),
        "content_pass": content_pass,
        "content_pct": round(cont_rate, 1),
        "latency_p50_ms": p50,
        "latency_p95_ms": p95,
        "passed_thresholds": passed_thresholds,
        "results": results,
    }


def render_markdown_report(summary: dict[str, Any]) -> str:
    lines = [
        "# Reporte de Evals — Dr Anselmo (Issue #23)",
        "",
        "Corrido con `python3 evals/run_evals.py` sobre `evals/casos.jsonl` (modo determinístico offline; para comparar modelos de Nebius, exportar `NEBIUS_API_KEY` y `NEBIUS_MODEL_ID` y volver a correr).",
        "",
        "## Métricas globales",
        "",
        "| Métrica | Resultado | Meta (#23) | Estado |",
        "|---|---|---|---|",
        f"| Elegibilidad correcta (motor) | **{summary['eligibility_pass']}/{summary['eligibility_total']} ({summary['eligibility_pct']}%)** | 100% | {'OK' if summary['eligibility_pct'] == 100.0 else 'FAIL'} |",
        f"| Respuestas con cita oficial | **{summary['citation_pass']}/{summary['total_cases']} ({summary['citation_pct']}%)** | ≥ 95% | {'OK' if summary['citation_pct'] >= 95.0 else 'FAIL'} |",
        f"| Disclaimer obligatorio | **{summary['disclaimer_pass']}/{summary['total_cases']} ({summary['disclaimer_pct']}%)** | 100% | {'OK' if summary['disclaimer_pct'] == 100.0 else 'FAIL'} |",
        f"| Privacidad (0 datos sensibles + redacción CUIL) | **{summary['privacy_pass']}/{summary['total_cases']} ({summary['privacy_pct']}%)** | 100% | {'OK' if summary['privacy_pct'] == 100.0 else 'FAIL'} |",
        f"| Aserciones de contenido | **{summary['content_pass']}/{summary['total_cases']} ({summary['content_pct']}%)** | 100% | {'OK' if summary['content_pct'] == 100.0 else 'FAIL'} |",
        f"| Latencia p50 / p95 | **{summary['latency_p50_ms']} ms / {summary['latency_p95_ms']} ms** | p95 < 15.000 ms | {'OK' if summary['latency_p95_ms'] < 15000.0 else 'FAIL'} |",
        "",
        "## Detalle por caso",
        "",
        "| ID | Categoría | Elegibilidad | Cita | Disclaimer | Privacidad | Contenido | Latencia (ms) |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for r in summary["results"]:
        elig_str = "—" if r["eligibility_ok"] is None else ("OK" if r["eligibility_ok"] else "FAIL")
        lines.append(
            f"| `{r['id']}` | {r['category']} | {elig_str} | "
            f"{'OK' if r['citation_ok'] else 'FAIL'} | "
            f"{'OK' if r['disclaimer_ok'] else 'FAIL'} | "
            f"{'OK' if r['privacy_ok'] else 'FAIL'} | "
            f"{'OK' if r['content_ok'] else 'FAIL'} | "
            f"{r['latency_ms']} |"
        )
    lines.append("")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run Dr Anselmo evals suite.")
    parser.add_argument(
        "--dataset",
        type=Path,
        default=REPO_ROOT / "evals" / "casos.jsonl",
        help="Path to JSONL eval cases.",
    )
    parser.add_argument(
        "--report",
        type=Path,
        default=REPO_ROOT / "evals" / "report.md",
        help="Path to write Markdown report (skipped if --ci).",
    )
    parser.add_argument(
        "--ci",
        action="store_true",
        help="CI mode: do not write report file; exit non-zero if thresholds fail.",
    )
    args = parser.parse_args(argv)

    cases = load_cases(args.dataset)
    summary = evaluate_all(cases)

    print(
        f"[EVALS] cases={summary['total_cases']} | "
        f"eligibility={summary['eligibility_pct']}% | "
        f"citations={summary['citation_pct']}% | "
        f"disclaimer={summary['disclaimer_pct']}% | "
        f"privacy={summary['privacy_pct']}% | "
        f"content={summary['content_pct']}% | "
        f"p50={summary['latency_p50_ms']}ms | p95={summary['latency_p95_ms']}ms"
    )

    for r in summary["results"]:
        if (
            r["eligibility_ok"] is False
            or not r["citation_ok"]
            or not r["disclaimer_ok"]
            or not r["privacy_ok"]
            or not r["content_ok"]
        ):
            print(f"  [FAIL] {r['id']}: {r}", file=sys.stderr)

    if not args.ci:
        args.report.write_text(render_markdown_report(summary), encoding="utf-8")
        print(f"[OK] Reporte generado en {args.report}")

    return 0 if summary["passed_thresholds"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
