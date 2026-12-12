"""Tests for Issue #43: submission preflight and secret scanner."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import preflight_submission  # noqa: E402


class PreflightSubmissionTests(unittest.TestCase):
    def test_secret_scanner_detects_synthetic_tokens(self) -> None:
        fake_gh = "ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2"
        fake_stripe = "sk_live_" + "1234567890abcdef1234"
        fake_pem = "-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----"

        for sample in (fake_gh, fake_stripe, fake_pem):
            findings = preflight_submission.scan_text_for_secrets(sample, origin="synthetic")
            self.assertTrue(findings, msg=f"Should detect synthetic secret in {sample[:12]}")
            # Ensure scanner never prints the raw secret back
            for finding in findings:
                self.assertNotIn(sample, finding)

    def test_secret_scanner_allows_clean_text(self) -> None:
        clean = "AGENT_SEED=replace-with-a-unique-random-seed-phrase\nMS_INGEST_KEY=test-ingest-key\n"
        self.assertEqual(
            preflight_submission.scan_text_for_secrets(clean, origin="env.example"),
            [],
        )

    def test_repo_has_no_leaked_secrets_and_required_files_exist(self) -> None:
        self.assertEqual(preflight_submission.check_tracked_files_and_history(REPO_ROOT), [])
        self.assertEqual(preflight_submission.check_required_paths(REPO_ROOT), [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
