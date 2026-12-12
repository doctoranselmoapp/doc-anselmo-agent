"""Conversation and grounding tests for Dr Anselmo skills and intent router."""

from __future__ import annotations

import asyncio
import re
import time
import unittest

import agent
import skill_router


class SkillDefinitionsTests(unittest.TestCase):
    def test_all_six_skills_exist_with_examples_and_sources(self) -> None:
        skills = skill_router.list_skills()
        self.assertEqual(set(skills.keys()), set(skill_router.REQUIRED_SKILLS))
        for name, spec in skills.items():
            with self.subTest(skill=name):
                self.assertEqual(spec.name, name)
                self.assertTrue(spec.description)
                self.assertTrue(spec.sources, f"{name} must declare official sources")
                self.assertIn("Ejemplos de entrada y salida", spec.body)
                self.assertIn("Entrada:", spec.body)
                self.assertIn("Salida esperada:", spec.body)


class SkillRouterConversationTests(unittest.TestCase):
    def _assert_grounded_numbers(self, text: str) -> None:
        """Any reply with numeric figures must cite an official source or sample notice."""
        body_without_footer = text.rsplit("`status:", 1)[0]
        if re.search(r"\d", body_without_footer):
            self.assertIn("https://", body_without_footer)
            self.assertRegex(
                body_without_footer,
                r"(Ley\s+\d|Res\.\s+ANSES|ANSES|argentina\.gob\.ar|Simulado / datos de ejemplo)",
            )

    def test_skill_evaluar_jubilacion_ordinaria_complete_and_missing(self) -> None:
        complete_prompt = (
            "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?"
        )
        self.assertEqual(
            skill_router.route_intent(complete_prompt), "evaluar-jubilacion-ordinaria"
        )
        res = skill_router.route_and_respond_sync(complete_prompt)
        self.assertFalse(res["eligible"])
        self.assertEqual(res["structured"]["skill"], "evaluar-jubilacion-ordinaria")
        self._assert_grounded_numbers(res["text"])

        missing_prompt = "Tengo 64 años, ¿ya me puedo jubilar?"
        self.assertEqual(
            skill_router.route_intent(missing_prompt), "evaluar-jubilacion-ordinaria"
        )
        res_missing = skill_router.route_and_respond_sync(missing_prompt)
        self.assertFalse(res_missing["eligible"])
        self.assertIn("Faltan:", res_missing["text"])
        self._assert_grounded_numbers(res_missing["text"])

    def test_skill_moratoria_y_plan_de_pagos(self) -> None:
        prompt = "¿Sigue vigente la moratoria de la Ley 27.705 para comprar años de aportes?"
        self.assertEqual(
            skill_router.route_intent(prompt), "moratoria-y-plan-de-pagos"
        )
        reply = asyncio.run(agent.handle_user_query(prompt, track_usage=False))
        self.assertIn("23/03/2025", reply)
        self.assertIn("24.476", reply)
        self.assertIn("60 cuotas", reply)
        self._assert_grounded_numbers(reply)

    def test_skill_puam(self) -> None:
        prompt = "Tengo 67 años y casi no tengo aportes, ¿qué es la PUAM y puedo trabajar?"
        self.assertEqual(skill_router.route_intent(prompt), "puam")
        reply = asyncio.run(agent.handle_user_query(prompt, track_usage=False))
        self.assertIn("65 años", reply)
        self.assertIn("80%", reply)
        self.assertIn("monotributo social", reply)
        self._assert_grounded_numbers(reply)

    def test_skill_historia_laboral(self) -> None:
        prompt = "No sé cuántos años de aportes tengo, ¿cómo me fijo en Mi ANSES?"
        self.assertEqual(skill_router.route_intent(prompt), "historia-laboral")
        reply = asyncio.run(agent.handle_user_query(prompt, track_usage=False))
        self.assertIn("Historia Laboral", reply)
        self.assertIn("Reconocimiento de Servicios", reply)
        self.assertIn("nunca me envíes", reply)
        self._assert_grounded_numbers(reply)

    def test_skill_derivar_a_humano_takes_priority_over_age_numbers(self) -> None:
        prompt = "Soy docente de primaria, tengo 57 años y 26 de aportes, ¿me jubilo?"
        self.assertEqual(skill_router.route_intent(prompt), "derivar-a-humano")
        reply = asyncio.run(agent.handle_user_query(prompt, track_usage=False))
        self.assertIn("fuera del motor", reply)
        self.assertIn("130", reply)
        self._assert_grounded_numbers(reply)

    def test_skill_tono_dr_anselmo_greeting_and_sla(self) -> None:
        prompt = "Hola, ¿en qué me podés ayudar?"
        self.assertEqual(skill_router.route_intent(prompt), "tono-dr-anselmo")
        started = time.perf_counter()
        reply = asyncio.run(agent.handle_user_query(prompt, track_usage=False))
        elapsed = time.perf_counter() - started
        self.assertLess(elapsed, 15.0)
        self.assertIn("Dr Anselmo", reply)
        self.assertNotIn("usted", reply.lower())
        self._assert_grounded_numbers(reply)


if __name__ == "__main__":
    unittest.main(verbosity=2)
