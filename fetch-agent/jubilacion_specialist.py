"""
Deterministic ANSES jubilación specialist (sample rules). User-facing text: español rioplatense (voseo).
"""

from __future__ import annotations

import json
import re
import time
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Literal

Gender = Literal["mujer", "hombre"]
RegimeId = Literal["general"]

DEFAULT_RULES = Path(__file__).resolve().parent / "data" / "sample_anses_rules.json"
DISCLAIMER = "Simulado / datos de ejemplo, verificar en ANSES"
MODEL_ID = "jubilacion-specialist/sample-anses-rules"


@dataclass(frozen=True)
class UserCase:
    age_years: int
    gender: Gender
    contribution_years: float
    regime: RegimeId
    already_receiving_benefit: bool


@dataclass(frozen=True)
class EligibilityGap:
    missing_age_years: float
    missing_contribution_years: float


def load_rules(path: Path | None = None) -> dict[str, Any]:
    with (path or DEFAULT_RULES).open(encoding="utf-8") as f:
        return json.load(f)


def _parse_gender(text: str) -> Gender | None:
    t = text.lower()
    if re.search(r"\b(mujer|femenin|femenina)\b", t) or re.search(r"\bsoy\s+f\b", t):
        return "mujer"
    if re.search(r"\b(hombre|varón|varon|masculin|masculino)\b", t) or re.search(r"\bsoy\s+m\b", t):
        return "hombre"
    return None


def _parse_first_number(patterns: list[str], text: str) -> float | None:
    for pat in patterns:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            return float(m.group(1).replace(",", "."))
    return None


def parse_user_text(user_text: str) -> tuple[UserCase | None, str | None]:
    """Return (case, error_message_es). error set if required fields missing."""
    text = (user_text or "").strip()
    if not text:
        return None, "Necesito que me cuentes tu edad, género (mujer/hombre) y años de aportes."

    age = _parse_first_number(
        [
            r"tengo\s+(\d{1,3})\s*a[nñ]os",
            r"(\d{1,3})\s*a[nñ]os(?:\s+de\s+edad)?",
            r"edad[:\s]+(\d{1,3})",
        ],
        text,
    )
    contributions = _parse_first_number(
        [
            r"(\d{1,2}(?:[.,]\d+)?)\s*a[nñ]os?\s+de\s+aportes",
            r"aportes?[:\s]+(\d{1,2}(?:[.,]\d+)?)",
            r"tengo\s+(\d{1,2}(?:[.,]\d+)?)\s*a[nñ]os?\s+de\s+aportes",
        ],
        text,
    )
    gender = _parse_gender(text)
    regime: RegimeId = "general"
    if re.search(r"\bmonotributo\b", text.lower()):
        pass  # future regimes; keep general for sample

    already = bool(
        re.search(
            r"\b(ya cobro|ya cobró|ya cobró|otra prestaci[oó]n|beneficio en curso)\b",
            text.lower(),
        )
    )

    missing: list[str] = []
    if age is None:
        missing.append("edad (ej.: «tengo 63 años»)")
    if gender is None:
        missing.append("género para la regla de edad (mujer u hombre)")
    if contributions is None:
        missing.append("años de aportes (ej.: «27 años de aportes»)")

    if missing:
        return None, (
            "No pude leer tu caso. Faltan: "
            + ", ".join(missing)
            + ". "
            + DISCLAIMER
            + "."
        )

    assert age is not None and contributions is not None and gender is not None
    if age < 18 or age > 110:
        return None, f"La edad {age} no parece válida para esta simulación. {DISCLAIMER}."
    if contributions < 0 or contributions > 60:
        return None, f"Los años de aportes ({contributions}) no parecen válidos. {DISCLAIMER}."

    return (
        UserCase(
            age_years=int(age),
            gender=gender,
            contribution_years=contributions,
            regime=regime,
            already_receiving_benefit=already,
        ),
        None,
    )


def parse_user_fields(
    *,
    age_years: int,
    gender: str,
    contribution_years: float,
    regime: str = "general",
    already_receiving_benefit: bool = False,
) -> tuple[UserCase | None, str | None]:
    g = gender.strip().lower()
    if g in ("f", "femenino", "femenina", "mujer"):
        gender_norm: Gender = "mujer"
    elif g in ("m", "masculino", "hombre", "varon", "varón"):
        gender_norm = "hombre"
    else:
        return None, f"Género no reconocido: {gender}. Usá mujer u hombre. {DISCLAIMER}."

    return (
        UserCase(
            age_years=age_years,
            gender=gender_norm,
            contribution_years=float(contribution_years),
            regime="general" if regime == "general" else "general",
            already_receiving_benefit=already_receiving_benefit,
        ),
        None,
    )


def evaluate_case(case: UserCase, rules: dict[str, Any] | None = None) -> dict[str, Any]:
    started = time.perf_counter()
    data = rules or load_rules()
    regime = data["regimes"]["general"]
    min_age = int(regime["minimum_age_by_gender"][case.gender])
    min_contrib = float(regime["minimum_contribution_years"])

    missing_age = max(0.0, min_age - case.age_years)
    missing_contrib = max(0.0, min_contrib - case.contribution_years)
    eligible = missing_age == 0 and missing_contrib == 0

    gap = EligibilityGap(missing_age_years=missing_age, missing_contribution_years=missing_contrib)
    alternates = _pick_alternates(case, gap, data, eligible)

    text = _format_reply(case, min_age, min_contrib, eligible, gap, regime, alternates, data)
    latency_ms = max(1, int((time.perf_counter() - started) * 1000))

    return {
        "ok": eligible or bool(alternates),
        "eligible": eligible,
        "text": text,
        "model": MODEL_ID,
        "latency_ms": latency_ms,
        "structured": {
            "disclaimer": DISCLAIMER,
            "rules_version": data.get("version"),
            "case": asdict(case),
            "minimum_age": min_age,
            "minimum_contribution_years": min_contrib,
            "gaps": asdict(gap),
            "alternates": alternates,
        },
    }


def _pick_alternates(
    case: UserCase,
    gap: EligibilityGap,
    rules: dict[str, Any],
    eligible: bool,
) -> list[dict[str, Any]]:
    if eligible:
        return []

    catalog = rules.get("alternates_when_not_eligible") or []
    chosen: list[dict[str, Any]] = []

    if gap.missing_contribution_years > 0:
        seguir = next((a for a in catalog if a["id"] == "seguir_aportando"), None)
        if seguir:
            extra = seguir.copy()
            years = gap.missing_contribution_years
            extra["detail"] = (
                f"Te faltarían unos {years:g} año(s) de aportes para llegar a 30 en este modelo."
            )
            chosen.append(extra)

    if case.age_years >= 65 and gap.missing_contribution_years > 0:
        puam = next((a for a in catalog if a["id"] == "puam"), None)
        if puam:
            chosen.append(puam)

    if gap.missing_contribution_years > 0:
        mor = next((a for a in catalog if a["id"] == "moratoria"), None)
        if mor:
            chosen.append(mor)

    return chosen


def _format_reply(
    case: UserCase,
    min_age: int,
    min_contrib: float,
    eligible: bool,
    gap: EligibilityGap,
    regime: dict[str, Any],
    alternates: list[dict[str, Any]],
    rules: dict[str, Any],
) -> str:
    gender_label = "mujer" if case.gender == "mujer" else "hombre"
    lines = [
        f"**{DISCLAIMER}**",
        f"Régimen simulado: {regime['label']} (reglas versión `{rules.get('version')}`).",
        "",
        f"**Tu caso (ejemplo):** {case.age_years} años, {gender_label}, "
        f"{case.contribution_years:g} años de aportes.",
        f"Requisitos de muestra: edad mínima {min_age} años y {min_contrib:g} años de aportes.",
        "",
    ]

    if eligible:
        lines.append("**Resultado: podés iniciar el trámite de jubilación** en este escenario de ejemplo.")
    else:
        lines.append("**Resultado: todavía no cumplís** los requisitos del régimen general en esta simulación.")
        faltas: list[str] = []
        if gap.missing_age_years > 0:
            faltas.append(f"~{gap.missing_age_years:g} año(s) de edad")
        if gap.missing_contribution_years > 0:
            faltas.append(f"~{gap.missing_contribution_years:g} año(s) de aportes")
        if faltas:
            lines.append("**Te falta:** " + " y ".join(faltas) + ".")

    if case.already_receiving_benefit:
        lines.append("")
        lines.append(
            "_Aviso de ejemplo:_ mencionaste otra prestación; ANSES debe confirmar compatibilidad."
        )

    lines.extend(["", "**Documentación orientativa (verificá en ANSES):**"])
    for doc in regime["document_checklist"]:
        lines.append(f"- {doc}")

    lines.extend(["", "**Próximos pasos (ANSES):**"])
    for step in regime["anses_next_steps"]:
        lines.append(f"- {step}")

    if alternates:
        lines.extend(["", "**Alternativas si no calificás aún (simulación):**"])
        for alt in alternates:
            flag = " _(verificar vigencia en ANSES)_" if alt.get("needs_verification") else ""
            lines.append(f"- **{alt['title']}:** {alt['description_sample']}{flag}")
            if alt.get("detail"):
                lines.append(f"  {alt['detail']}")

    lines.append("")
    lines.append("_Montos, moratorias y PUAM cambian en el tiempo; no incluimos montos de haber mínimo._")
    return "\n".join(lines)


def evaluate_text(user_text: str, rules: dict[str, Any] | None = None) -> dict[str, Any]:
    case, err = parse_user_text(user_text)
    if err:
        return {
            "ok": False,
            "eligible": False,
            "text": err,
            "model": MODEL_ID,
            "latency_ms": 1,
            "structured": {"error": "invalid_input"},
        }
    assert case is not None
    return evaluate_case(case, rules)


def evaluate_sync(user_text: str) -> dict[str, Any]:
    return evaluate_text(user_text)