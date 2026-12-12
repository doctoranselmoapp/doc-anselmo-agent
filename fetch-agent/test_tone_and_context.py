"""Regression tests for Issue #75: bounded context, human voseo tone, and multi-turn memory."""

from __future__ import annotations

import asyncio
import re
import time
import unittest

import agent
import skill_router


def _word_count(text: str) -> int:
    return len(re.findall(r"\S+", text))


def _body_without_footer(reply: str) -> str:
    return reply.split("`status:", 1)[0].strip()


class ToneAndContextTests(unittest.TestCase):
    def setUp(self) -> None:
        agent.reset_history()

    def test_runtime_context_loads_at_most_one_domain_skill_and_strips_examples(self) -> None:
        prompts = [
            "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
            "¿Qué es la PUAM?",
            "¿Sigue vigente la moratoria 27.705?",
            "¿Cómo veo mi historia laboral en Mi ANSES?",
            "Soy docente de primaria, tengo 57 años y 26 aportes",
            "Hola Dr Anselmo",
        ]
        for prompt in prompts:
            ctx = skill_router.build_runtime_context(prompt)
            self.assertLessEqual(
                len(ctx["loaded_domain_skills"]),
                1,
                msg=f"Loaded more than one domain skill for {prompt}: {ctx['loaded_domain_skills']}",
            )
            self.assertNotIn("Ejemplos de entrada y salida", ctx["rules_prompt"])
            self.assertNotIn("Salida esperada:", ctx["rules_prompt"])

    def test_five_representative_prompts_are_concise_human_voseo_and_grounded(self) -> None:
        prompts = [
            "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
            "Tengo 65 años, soy hombre y tengo 30 años de aportes, ¿puedo jubilarme?",
            "Tengo 67 años y casi no tengo aportes, ¿qué es la PUAM?",
            "¿Sigue vigente la moratoria de la Ley 27.705?",
            "¿Cómo veo mis aportes en Mi ANSES?",
        ]
        for idx, prompt in enumerate(prompts):
            started = time.perf_counter()
            reply = asyncio.run(
                agent.handle_user_query(prompt, sender=f"tone-{idx}", track_usage=False)
            )
            elapsed = time.perf_counter() - started
            self.assertLess(elapsed, 15.0)

            body = _body_without_footer(reply)
            body_words = _word_count(body)
            total_words = _word_count(reply)
            self.assertLessEqual(
                total_words,
                180,
                msg=f"Reply exceeded 180 total words ({total_words}w, body={body_words}w) for {prompt}:\n{reply}",
            )

            low = reply.lower()
            self.assertNotIn("jubilate ya", low)
            self.assertIsNone(re.search(r"\busted\b", low))
            self.assertIsNone(re.search(r"\bpuedes\b", low))

            # Numbers must be grounded with an official URL or sample notice
            if re.search(r"\d", body):
                self.assertIn("https://", body)
            self.assertIn("anses.gob.ar", low)

    def test_detail_request_returns_richer_checklist(self) -> None:
        reply = asyncio.run(
            agent.handle_user_query(
                "Tengo 60 años, soy mujer y tengo 30 años de aportes, explicame paso a paso qué papeles llevar",
                sender="detail-user",
                track_usage=False,
            )
        )
        self.assertIn("DNI", reply)
        self.assertIn("6.18", reply)

    def test_multi_turn_preserves_age_gender_and_contributions_when_history_summarizes(self) -> None:
        sender = "multi-turn-user"
        # Turn 1: user gives age + gender only
        r1 = asyncio.run(
            agent.handle_user_query("Hola, soy mujer y tengo 63 años.", sender=sender, track_usage=False)
        )
        self.assertIn("63 años", r1)

        # Push several filler turns so multi-turn memory stays bounded
        for i in range(5):
            asyncio.run(
                agent.handle_user_query(
                    f"¿Qué horarios o canales tiene Mi ANSES para consulta {i}?",
                    sender=sender,
                    track_usage=False,
                )
            )

        # History summary stays strictly bounded (1 compact system line) and retains age + gender
        hist = agent._get_history(sender)
        self.assertEqual(len(hist), 1)
        self.assertEqual(hist[0]["role"], "system")
        self.assertIn("63 años", hist[0]["content"])
        self.assertIn("mujer", hist[0]["content"])

        # Also verify skill_router.summarize_history bounds long raw histories without losing profile
        raw_hist = [
            {"role": "user", "content": "Soy mujer y tengo 63 años"},
            {"role": "assistant", "content": "Anotado."},
        ] + [
            {"role": "user" if i % 2 == 0 else "assistant", "content": f"Consulta auxiliar {i}"}
            for i in range(12)
        ]
        summary_str = skill_router.summarize_history(raw_hist, max_recent_turns=4, max_chars=420)
        self.assertLessEqual(len(summary_str), 420)
        self.assertIn("63 años", summary_str)
        self.assertIn("mujer", summary_str)

        # Final turn: user provides ONLY contributions — agent remembers 63 años + mujer!
        r_final = asyncio.run(
            agent.handle_user_query(
                "Ya me fijé y tengo 27 años de aportes, ¿me puedo jubilar?",
                sender=sender,
                track_usage=False,
            )
        )
        self.assertIn("te falta", r_final.lower())
        self.assertRegex(r_final, r"1[.,]5")
        self.assertIn("63 años", r_final)
        self.assertIn("27 años de aportes", r_final)


if __name__ == "__main__":
    unittest.main(verbosity=2)
