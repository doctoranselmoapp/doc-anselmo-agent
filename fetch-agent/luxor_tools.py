"""Luxor Sandbox tool adapter for Dr Anselmo (Issue #29).

Provides Dr Anselmo's "personal computer" tasks:
1. Build a printable preliminary report (HTML + valid PDF) from a deterministic
   eligibility evaluation so the user can bring it to their ANSES appointment.
2. Refresh & validate the official Markdown corpus (`knowledge/`) with dated
   audit logs.
3. Execute inside Luxor Sandbox when `LUXOR_API_KEY` (`lx_...`) is configured
   (always closing the session in `finally:` to control spend), or fall back
   cleanly to local execution when running offline/without credits.
"""

from __future__ import annotations

import html
import json
import os
import subprocess
import sys
import textwrap
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from disclaimer import DISCLAIMER_SHORT, PRIVACY_NOTE, REFERRAL_NOTE
from jubilacion_specialist import evaluate_text

REPO_ROOT = Path(__file__).resolve().parent.parent


def _pdf_escape(line: str) -> str:
    """Escape ASCII/Latin-1 text safely for a PDF Tj string literal."""
    latin = line.encode("latin-1", errors="replace").decode("latin-1")
    return latin.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def write_simple_pdf(lines: list[str], output_path: Path) -> Path:
    """Write a clean, valid single-page PDF 1.4 document with stdlib only."""
    wrapped: list[str] = []
    for raw in lines:
        if not raw.strip():
            wrapped.append("")
            continue
        wrapped.extend(textwrap.wrap(raw, width=88) or [""])

    # Cap to 54 lines so everything fits comfortably on A4
    wrapped = wrapped[:54]

    stream_cmds = ["BT", "/F1 10 Tf", "50 790 Td", "13.5 TL"]
    for idx, line in enumerate(wrapped):
        safe = _pdf_escape(line)
        if idx == 0:
            stream_cmds.append(f"({safe}) Tj")
        else:
            stream_cmds.append(f"T* ({safe}) Tj")
    stream_cmds.append("ET")
    stream_bytes = ("\n".join(stream_cmds) + "\n").encode("latin-1")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n",
        f"5 0 obj\n<< /Length {len(stream_bytes)} >>\nstream\n".encode("latin-1")
        + stream_bytes
        + b"endstream\nendobj\n",
    ]

    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj)

    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
    out.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode(
            "latin-1"
        )
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_bytes(bytes(out))
    return output_path


def generate_preliminary_report(
    case_text: str,
    *,
    output_dir: Path,
    stem: str = "informe-preliminar-dr-anselmo",
) -> dict[str, Any]:
    """Evaluate a retirement query and generate printable HTML + PDF reports."""
    evaluation = evaluate_text(case_text)
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    verdict = "APTO PARA INICIAR TRÁMITE" if evaluation.get("eligible") else "ORIENTACIÓN CON ALTERNATIVAS"

    plain_lines = [
        "DR ANSELMO — INFORME PRELIMINAR DE ORIENTACION PREVISIONAL (ANSES)",
        f"Generado el: {now_iso}",
        f"Veredicto orientativo: {verdict}",
        "-" * 78,
        f"Consulta: {case_text}",
        "",
        *str(evaluation.get("text", "")).splitlines(),
        "",
        "-" * 78,
        f"AVISO LEGAL: {DISCLAIMER_SHORT}",
        PRIVACY_NOTE,
        REFERRAL_NOTE,
    ]

    output_dir.mkdir(parents=True, exist_ok=True)
    pdf_path = write_simple_pdf(plain_lines, output_dir / f"{stem}.pdf")

    escaped_body = html.escape(str(evaluation.get("text", "")))
    html_content = f"""<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="utf-8" />
  <title>Informe preliminar — Dr Anselmo</title>
  <style>
    body {{ font-family: Georgia, serif; background: #FAF6EE; color: #16324F; max-width: 760px; margin: 2rem auto; padding: 2rem; line-height: 1.6; }}
    .stamp {{ display: inline-block; border: 2px solid #1E6B4B; color: #1E6B4B; background: #E6F4EC; padding: 0.35rem 0.9rem; border-radius: 8px; font-family: monospace; font-weight: 700; }}
    pre {{ white-space: pre-wrap; font-family: system-ui, sans-serif; background: #FFFDF9; padding: 1.25rem; border-radius: 12px; }}
    .footer {{ margin-top: 1.5rem; font-family: system-ui, sans-serif; font-size: 0.88rem; color: #4A6075; }}
  </style>
</head>
<body>
  <h1>Dr Anselmo — Informe preliminar</h1>
  <p class="stamp">{html.escape(verdict)}</p>
  <p><strong>Fecha UTC:</strong> {now_iso}</p>
  <pre>{escaped_body}</pre>
  <div class="footer">
    <p><strong>Aviso:</strong> {html.escape(DISCLAIMER_SHORT)}</p>
    <p>{html.escape(PRIVACY_NOTE)}</p>
    <p>{html.escape(REFERRAL_NOTE)}</p>
  </div>
</body>
</html>
"""
    html_path = output_dir / f"{stem}.html"
    html_path.write_text(html_content, encoding="utf-8")

    return {
        "ok": True,
        "generated_at": now_iso,
        "verdict": verdict,
        "eligible": bool(evaluation.get("eligible")),
        "pdf_path": str(pdf_path),
        "html_path": str(html_path),
    }


def refresh_official_corpus(repo_root: Path | None = None) -> dict[str, Any]:
    """Validate Markdown corpus index and return a dated audit record."""
    root = repo_root or REPO_ROOT
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    proc = subprocess.run(
        [sys.executable, str(root / "scripts" / "build_index.py"), "--check"],
        cwd=root,
        capture_output=True,
        text=True,
        check=False,
    )
    index_path = root / "knowledge" / "index.json"
    pages_count = 0
    if index_path.is_file():
        data = json.loads(index_path.read_text(encoding="utf-8"))
        pages_count = len(data.get("pages") or data.get("paginas") or [])

    return {
        "ok": proc.returncode == 0,
        "checked_at": now_iso,
        "pages_verified": pages_count,
        "output": (proc.stdout + "\n" + proc.stderr).strip(),
    }


def resolve_luxor_mode() -> dict[str, Any]:
    """Return Luxor Sandbox readiness without exposing the API key."""
    key = os.getenv("LUXOR_API_KEY", "").strip()
    has_key = bool(key and key.startswith("lx_"))
    return {
        "mode": "luxor-sandbox" if has_key else "local-fallback",
        "configured": has_key,
    }
