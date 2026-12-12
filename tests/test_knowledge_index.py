"""Tests for Issue #15: Markdown knowledge corpus and scripts/build_index.py."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import build_index  # noqa: E402


class KnowledgeIndexTests(unittest.TestCase):
    def test_repo_corpus_has_at_least_10_valid_pages(self) -> None:
        index = build_index.build_index(REPO_ROOT / "knowledge")
        self.assertGreaterEqual(index["page_count"], 10)
        for page in index["pages"]:
            for field in build_index.REQUIRED_FIELDS:
                self.assertTrue(page.get(field), msg=f"Missing {field} in {page['path']}")
            self.assertTrue(page["fuente_url"].startswith("https://"))
            self.assertIn(page["vigente"], build_index.VALID_VIGENTE)

    def test_fails_when_page_is_missing_fuente_url(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "sin-fuente.md").write_text(
                """---
type: norma
titulo: Página sin fuente
articulos: Art. 1
verificado_el: "2026-12-12"
verificado_por: "Test"
vigente: "sí"
---

# Sin fuente
Texto sin fuente_url.
""",
                encoding="utf-8",
            )
            with self.assertRaises(build_index.ValidationError) as ctx:
                build_index.build_index(root)
            self.assertIn("fuente_url", str(ctx.exception))

            # Also verify CLI returns non-zero exit code
            proc = subprocess.run(
                [sys.executable, str(REPO_ROOT / "scripts" / "build_index.py"), "--knowledge-dir", str(root), "--check"],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("fuente_url", proc.stderr)

    def test_fails_when_wikilink_is_broken(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "rota.md").write_text(
                """---
type: norma
titulo: Página con link roto
fuente_url: https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion
articulos: Art. 19
verificado_el: "2026-12-12"
verificado_por: "Test"
vigente: "sí"
---

# Link roto
Ver [[pagina-que-no-existe]].
""",
                encoding="utf-8",
            )
            with self.assertRaises(build_index.ValidationError) as ctx:
                build_index.build_index(root)
            self.assertIn("pagina-que-no-existe", str(ctx.exception))

    def test_cli_generates_valid_index_json(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "index.json"
            proc = subprocess.run(
                [
                    sys.executable,
                    str(REPO_ROOT / "scripts" / "build_index.py"),
                    "--knowledge-dir",
                    str(REPO_ROOT / "knowledge"),
                    "--output",
                    str(out),
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            payload = json.loads(out.read_text(encoding="utf-8"))
            self.assertGreaterEqual(payload["page_count"], 10)


if __name__ == "__main__":
    unittest.main(verbosity=2)
