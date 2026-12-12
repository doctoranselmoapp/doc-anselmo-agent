"""Tests for Issue #11: disclaimer, sample-data badge, privacy, and referrals."""

from __future__ import annotations

import asyncio
import re
import unittest
from pathlib import Path

import agent
import demo_server
from disclaimer import (
    AGENTVERSE_PROFILE_DISCLAIMER,
    PRIVACY_NOTICE,
    SENSITIVE_INPUT_WARNING,
    SHORT_DISCLAIMER,
    contains_sensitive_data,
    needs_complex_referral,
    redact_sensitive_data,
)

REPO_ROOT = Path(__file__).resolve().parent.parent


class DisclaimerAndPrivacyTests(unittest.TestCase):
    def setUp(self) -> None:
        agent.reset_history()

    def test_first_response_includes_disclaimer_and_privacy(self) -> None:
        reply = asyncio.run(
            agent.handle_user_query(
                "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
                sender="user-first-turn",
                track_usage=False,
            )
        )
        self.assertIn(SHORT_DISCLAIMER, reply)
        self.assertIn(PRIVACY_NOTICE, reply)
        self.assertIn("datos de ejemplo", reply.lower())

    def test_first_response_on_greeting_still_includes_disclaimer(self) -> None:
        reply = asyncio.run(
            agent.handle_user_query(
                "Hola Dr Anselmo",
                sender="user-greeting",
                track_usage=False,
            )
        )
        self.assertIn(SHORT_DISCLAIMER, reply)
        self.assertIn(PRIVACY_NOTICE, reply)

    def test_followup_response_keeps_sample_data_badge(self) -> None:
        sender = "user-two-turns"
        first = asyncio.run(
            agent.handle_user_query(
                "Tengo 63 años, soy mujer y tengo 27 años de aportes",
                sender=sender,
                track_usage=False,
            )
        )
        second = asyncio.run(
            agent.handle_user_query(
                "Tengo 65 años, soy hombre y tengo 30 años de aportes",
                sender=sender,
                track_usage=False,
            )
        )
        self.assertIn(SHORT_DISCLAIMER, first)
        self.assertIn("datos de ejemplo", second.lower())

    def test_complex_cases_trigger_anses_130_and_lawyer_referral(self) -> None:
        complex_queries = [
            "Tengo 58 años, soy mujer docente con 26 años de aportes, ¿me puedo jubilar?",
            "Tengo 50 años, soy hombre con 15 años de aportes y necesito retiro por invalidez",
            "Tengo 65 años, soy hombre con 30 años de aportes y estoy en juicio de reajuste",
        ]
        for idx, query in enumerate(complex_queries):
            self.assertTrue(needs_complex_referral(query), msg=f"Should flag complex: {query}")
            reply = asyncio.run(
                agent.handle_user_query(
                    query,
                    sender=f"user-complex-{idx}",
                    track_usage=False,
                )
            )
            self.assertIn("130", reply)
            self.assertIn("abogado previsional", reply.lower())

    def test_sensitive_input_warns_user_and_redacts_history(self) -> None:
        raw_cuil = "27-12345678-9"
        query = f"Tengo 63 años, soy mujer, 27 años de aportes y mi CUIL es {raw_cuil}"
        self.assertTrue(contains_sensitive_data(query))
        self.assertNotIn(raw_cuil, redact_sensitive_data(query))

        sender = "user-sensitive"
        reply = asyncio.run(
            agent.handle_user_query(query, sender=sender, track_usage=False)
        )
        self.assertIn(SENSITIVE_INPUT_WARNING, reply)

        history = agent._get_history(sender)
        stored_user_turns = [t["content"] for t in history if t["role"] == "user"]
        self.assertTrue(stored_user_turns)
        for content in stored_user_turns:
            self.assertNotIn(raw_cuil, content)

    def test_no_agent_question_or_form_asks_for_sensitive_data(self) -> None:
        """Ensure neither agent prompts nor demo form ask for sensitive credentials."""
        forbidden_prompts = [
            r"(?:pasame|decime|escrib[ií]|envi[aá]|mand[aá]|compart[ií]|carg[aá]|ingres[aá]\s+(?:ac[aá]|tu))\s+[^\n]*(?:clave\s+de\s+la\s+seguridad\s+social|clave\s+fiscal|cuil|foto\s+del?\s+dni)",
            r"<input[^>]+name=[\"'](?:cuil|cuit|dni|clave|password)[\"']",
            r"<label[^>]*>[^<]*(?:cuil|cuit|clave|dni)[^<]*</label>",
        ]
        surfaces = [
            demo_server.HTML,
            asyncio.run(
                agent.handle_user_query(
                    "Hola",
                    sender="user-audit-empty",
                    track_usage=False,
                )
            ),
            asyncio.run(
                agent.handle_user_query(
                    "Tengo 63 años, soy mujer y tengo 27 años de aportes",
                    sender="user-audit-case",
                    track_usage=False,
                )
            ),
        ]
        for surface in surfaces:
            for pattern in forbidden_prompts:
                self.assertIsNone(
                    re.search(pattern, surface, re.IGNORECASE),
                    msg=f"Forbidden sensitive-data prompt matched {pattern}",
                )

        from jubilacion_specialist import parse_user_text

        _, err_empty = parse_user_text("")
        _, err_partial = parse_user_text("Hola")
        for prompt_err in (err_empty or "", err_partial or ""):
            for forbidden in ("cuil", "cuit", "clave", "dni"):
                self.assertNotIn(forbidden, prompt_err.lower())

    def test_disclaimer_present_in_all_public_surfaces(self) -> None:
        readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
        doc = (REPO_ROOT / "docs" / "disclaimer.md").read_text(encoding="utf-8")
        footer = (REPO_ROOT / "landing" / "components" / "site-footer.tsx").read_text(encoding="utf-8")
        chat = (REPO_ROOT / "landing" / "components" / "chat-window.tsx").read_text(encoding="utf-8")
        prompt = (REPO_ROOT / "landing" / "lib" / "anselmo-prompt.ts").read_text(encoding="utf-8")

        for name, content in [
            ("README.md", readme),
            ("docs/disclaimer.md", doc),
            ("demo_server.HTML", demo_server.HTML),
            ("AGENTVERSE_PROFILE_DISCLAIMER", AGENTVERSE_PROFILE_DISCLAIMER),
            ("landing/site-footer.tsx", footer),
            ("landing/chat-window.tsx", chat),
            ("landing/anselmo-prompt.ts", prompt),
        ]:
            self.assertIn("anses.gob.ar", content.lower(), msg=f"Missing anses.gob.ar in {name}")
            self.assertIn("no es asesoramiento legal", content.lower() if "reemplaza" not in name else content.lower(), msg=f"Missing legal notice in {name}") if name != "landing/anselmo-prompt.ts" else self.assertIn("asesoramiento legal", content.lower())


if __name__ == "__main__":
    unittest.main(verbosity=2)
