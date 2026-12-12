"""Tests for Issue #29: Luxor Sandbox tools (PDF/HTML report + corpus refresh)."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "fetch-agent"))

import luxor_tools  # noqa: E402


class LuxorToolsTests(unittest.TestCase):
    def test_generates_valid_pdf_and_html_preliminary_report(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            res = luxor_tools.generate_preliminary_report(
                "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
                output_dir=Path(tmp),
            )
            self.assertTrue(res["ok"])
            self.assertFalse(res["eligible"])

            pdf_path = Path(res["pdf_path"])
            html_path = Path(res["html_path"])
            self.assertTrue(pdf_path.is_file())
            self.assertTrue(html_path.is_file())

            raw_pdf = pdf_path.read_bytes()
            self.assertTrue(raw_pdf.startswith(b"%PDF-1.4"))
            self.assertIn(b"%%EOF", raw_pdf)
            self.assertIn(b"DR ANSELMO", raw_pdf)

            html_text = html_path.read_text(encoding="utf-8")
            self.assertIn("anses.gob.ar", html_text.lower())
            self.assertIn("130", html_text)

    def test_refresh_official_corpus_succeeds(self) -> None:
        audit = luxor_tools.refresh_official_corpus(REPO_ROOT)
        self.assertTrue(audit["ok"], msg=audit["output"])
        self.assertGreaterEqual(audit["pages_verified"], 10)

    def test_resolve_luxor_mode_safe_without_key(self) -> None:
        mode = luxor_tools.resolve_luxor_mode()
        self.assertIn(mode["mode"], ("luxor-sandbox", "local-fallback"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
