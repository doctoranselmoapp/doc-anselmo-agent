"""Edge-case and normative verification tests for Issue #21 (anses_rules.json)."""

from __future__ import annotations

import unittest
from pathlib import Path

from jubilacion_specialist import (
    DEFAULT_RULES,
    evaluate_case,
    evaluate_text,
    load_rules,
    parse_user_fields,
)


class AnsesRulesVerificationTests(unittest.TestCase):
    def test_rules_json_has_sources_articles_and_dates(self) -> None:
        self.assertEqual(DEFAULT_RULES.name, "anses_rules.json")
        self.assertTrue(DEFAULT_RULES.exists())
        rules = load_rules()
        self.assertEqual(rules["verified_at"], "2026-12-12")
        self.assertTrue(rules["sources"])
        for src in rules["sources"]:
            self.assertTrue(src["url"].startswith("https://"))
            self.assertTrue(src["verified_at"])
            self.assertTrue(src["article"])
        for alt in rules["alternates_when_not_eligible"]:
            self.assertTrue(alt["source_url"].startswith("https://"))
            self.assertTrue(alt["verified_at"])
            self.assertTrue(alt["article"])
        # Verify Res. ANSES 327/2026 amounts
        amounts = rules["amounts_ars"]
        self.assertAlmostEqual(amounts["haber_minimo_garantizado"], 453796.70, places=2)
        self.assertAlmostEqual(amounts["puam"], 363037.36, places=2)
        self.assertAlmostEqual(amounts["pbu"], 207591.27, places=2)
        self.assertEqual(amounts["bono_extraordinario"]["status"], "a confirmar")

    def test_exact_minimum_age_and_contributions_woman_and_man(self) -> None:
        woman = evaluate_text("Tengo 60 años, soy mujer y tengo 30 años de aportes")
        man = evaluate_text("Tengo 65 años, soy hombre y tengo 30 años de aportes")
        self.assertTrue(woman["eligible"])
        self.assertFalse(woman["eligible_via_excess_age"])
        self.assertTrue(man["eligible"])
        self.assertFalse(man["eligible_via_excess_age"])

    def test_one_year_under_minimum_age(self) -> None:
        woman = evaluate_text("Tengo 59 años, soy mujer y tengo 30 años de aportes")
        man = evaluate_text("Tengo 64 años, soy hombre y tengo 30 años de aportes")
        self.assertFalse(woman["eligible"])
        self.assertEqual(woman["structured"]["gaps"]["missing_age_years"], 1.0)
        self.assertEqual(woman["structured"]["gaps"]["missing_contribution_years"], 0.0)
        self.assertFalse(man["eligible"])
        self.assertEqual(man["structured"]["gaps"]["missing_age_years"], 1.0)

    def test_one_year_short_of_contributions_at_minimum_age(self) -> None:
        woman = evaluate_text("Tengo 60 años, soy mujer y tengo 29 años de aportes")
        man = evaluate_text("Tengo 65 años, soy hombre y tengo 29 años de aportes")
        self.assertFalse(woman["eligible"])
        self.assertEqual(woman["structured"]["gaps"]["missing_contribution_years"], 1.0)
        self.assertFalse(man["eligible"])
        self.assertEqual(man["structured"]["gaps"]["missing_contribution_years"], 1.0)

    def test_excess_age_compensation_2_for_1_art_19(self) -> None:
        # Woman 64 (4 excess years -> +2 years compensated) + 28 contributions = 30 -> eligible
        woman_comp = evaluate_text("Tengo 64 años, soy mujer y tengo 28 años de aportes")
        self.assertTrue(woman_comp["eligible"])
        self.assertTrue(woman_comp["eligible_via_excess_age"])
        self.assertEqual(woman_comp["structured"]["gaps"]["compensated_contribution_years"], 2.0)
        self.assertIn("compensación por exceso de edad", woman_comp["text"].lower())

        # Man 67 (2 excess years -> +1 year compensated) + 29 contributions = 30 -> eligible
        man_comp = evaluate_text("Tengo 67 años, soy hombre y tengo 29 años de aportes")
        self.assertTrue(man_comp["eligible"])
        self.assertTrue(man_comp["eligible_via_excess_age"])
        self.assertEqual(man_comp["structured"]["gaps"]["compensated_contribution_years"], 1.0)

        # Woman 63 (3 excess years -> +1.5 years) + 27 contributions = 28.5 -> still 1.5 short
        woman_partial = evaluate_text("Tengo 63 años, soy mujer y tengo 27 años de aportes")
        self.assertFalse(woman_partial["eligible"])
        self.assertEqual(woman_partial["structured"]["gaps"]["compensated_contribution_years"], 1.5)
        self.assertEqual(woman_partial["structured"]["gaps"]["missing_contribution_years"], 1.5)

    def test_puam_offered_at_65_and_warns_if_already_receiving_benefit(self) -> None:
        # Woman 64 with 10 contributions -> not yet 65 for PUAM
        woman_64 = evaluate_text("Tengo 64 años, soy mujer y tengo 10 años de aportes")
        ids_64 = {a["id"] for a in woman_64["structured"]["alternates"]}
        self.assertNotIn("puam", ids_64)
        self.assertIn("tareas_de_cuidado", ids_64)

        # Woman 65 with 10 contributions -> PUAM offered with verified amount
        woman_65 = evaluate_text("Tengo 65 años, soy mujer y tengo 10 años de aportes")
        ids_65 = {a["id"] for a in woman_65["structured"]["alternates"]}
        self.assertIn("puam", ids_65)
        self.assertIn("$363.037,36", woman_65["text"])

        # Person 66 already receiving another pension -> explicit incompatibility warning
        case, err = parse_user_fields(
            age_years=66,
            gender="hombre",
            contribution_years=10,
            already_receiving_benefit=True,
        )
        self.assertIsNone(err)
        assert case is not None
        res = evaluate_case(case)
        puam_alt = next(a for a in res["structured"]["alternates"] if a["id"] == "puam")
        self.assertIn("incompatibility_warning", puam_alt)
        self.assertIn("incompatible", res["text"].lower())

    def test_ley_27705_ucap_active_vs_updp_expired(self) -> None:
        # Woman 55 with 15 contributions -> UCAP active (50-59 women)
        woman_55 = evaluate_text("Tengo 55 años, soy mujer y tengo 15 años de aportes")
        ids_55 = {a["id"] for a in woman_55["structured"]["alternates"]}
        self.assertIn("ucap_en_actividad", ids_55)
        self.assertEqual(woman_55["structured"]["expired_programs"], [])

        # Man 60 with 18 contributions -> UCAP active (55-64 men)
        man_60 = evaluate_text("Tengo 60 años, soy hombre y tengo 18 años de aportes")
        ids_60 = {a["id"] for a in man_60["structured"]["alternates"]}
        self.assertIn("ucap_en_actividad", ids_60)
        self.assertNotIn("tareas_de_cuidado", ids_60)

        # Woman 62 with 15 contributions -> past UCAP age, UPDP explicitly noted as expired 23/03/2025
        woman_62 = evaluate_text("Tengo 62 años, soy mujer y tengo 15 años de aportes")
        ids_62 = {a["id"] for a in woman_62["structured"]["alternates"]}
        self.assertNotIn("ucap_en_actividad", ids_62)
        self.assertTrue(woman_62["structured"]["expired_programs"])
        self.assertIn("23/03/2025", woman_62["text"])

    def test_pending_confirmation_items_explicitly_surfaced(self) -> None:
        result = evaluate_text("Tengo 65 años, soy hombre y tengo 30 años de aportes")
        self.assertIn("a confirmar", result["text"].lower())
        self.assertIn("$453.796,70", result["text"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
