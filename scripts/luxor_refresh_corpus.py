#!/usr/bin/env python3
"""Dr Anselmo's Luxor Sandbox maintenance & preliminary-report runner (Issue #29).

Designed to run inside a Luxor Sandbox VM (or locally as a deterministic
fallback when `LUXOR_API_KEY` is not yet configured):
1. Validates the curated Markdown knowledge corpus (`scripts/build_index.py --check`).
2. Generates a printable preliminary PDF + HTML report for a sample or given query.
3. Emits a dated JSON audit log proving execution for the Luxor power-up.

Usage:
    python3 scripts/luxor_refresh_corpus.py
    python3 scripts/luxor_refresh_corpus.py --case "Tengo 63 años, soy mujer y tengo 27 años de aportes"
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "fetch-agent"))

from luxor_tools import (  # noqa: E402
    generate_preliminary_report,
    refresh_official_corpus,
    resolve_luxor_mode,
)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run Dr Anselmo Luxor Sandbox computer tasks.")
    parser.add_argument(
        "--case",
        type=str,
        default="Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
        help="User case text for preliminary PDF/HTML report generation.",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=REPO_ROOT / "tmp_luxor_out",
        help="Output directory for generated PDF/HTML and JSON audit log.",
    )
    args = parser.parse_args(argv)

    mode = resolve_luxor_mode()
    corpus = refresh_official_corpus(REPO_ROOT)
    report = generate_preliminary_report(args.case, output_dir=args.out_dir)

    audit = {
        "execution": mode,
        "corpus": corpus,
        "report": report,
    }
    audit_path = args.out_dir / "luxor_audit.json"
    audit_path.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(json.dumps(audit, ensure_ascii=False, indent=2))
    return 0 if (corpus["ok"] and report["ok"]) else 1


if __name__ == "__main__":
    raise SystemExit(main())
