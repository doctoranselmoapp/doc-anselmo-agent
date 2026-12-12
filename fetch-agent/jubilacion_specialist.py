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
    compensation = _age_excess_compensation(case.age_years, min_age, regime)
    missing_contrib = max(0.0, min_contrib - case.contribution_years - compensation)
    eligible = missing_age == 0 and missing_contrib == 0

    gap = EligibilityGap(missing_age_years=missing_age, missing_contribution_years=missing_contrib)
    alternates = _pick_alternates(case, gap, data, eligible)

    text = _format_reply(case, min_age, min_contrib, eligible, gap, regime, alternates, data)
    text = _append_compensation_and_pending(text, compensation, case, min_contrib, gap, data)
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
            "age_excess_compensation_years": compensation,
            "alternates": alternates,
            "not_offered": data.get("not_offered") or [],
            "unverified_rules": unverified_rules(data),
            "sources": [s["url"] for s in data.get("sources") or [] if s.get("url")],
        },
    }


def _age_excess_compensation(age_years: int, min_age: int, regime: dict[str, Any]) -> float:
    """Ley 24.241 art. 19: 2 años de edad excedente compensan 1 año de servicios faltante.

    Solo sirve para completar los años de servicios, nunca para la edad. Con edad en años
    enteros la granularidad es aproximada (ANSES calcula con fechas exactas): queda «a confirmar».
    """
    rule = regime.get("age_excess_compensation")
    if not rule:
        return 0.0
    ratio = float(rule.get("age_years_per_contribution_year") or 0)
    excess = age_years - min_age
    if ratio <= 0 or excess <= 0:
        return 0.0
    return excess / ratio


def unverified_rules(rules: dict[str, Any]) -> list[str]:
    """Ids de reglas que quedaron «a confirmar» en la planilla de verificación del JSON."""
    return [r["id"] for r in rules.get("verificacion") or [] if r.get("estado") != "verificado"]


def _append_compensation_and_pending(
    text: str,
    compensation: float,
    case: UserCase,
    min_contrib: float,
    gap: EligibilityGap,
    rules: dict[str, Any],
) -> str:
    extra: list[str] = []
    if compensation > 0 and case.contribution_years < min_contrib:
        used = min(compensation, min_contrib - case.contribution_years)
        extra.append(
            f"_Compensación por edad (Ley 24.241 art. 19):_ por cada 2 años de edad por encima "
            f"de la mínima se compensa 1 año de aportes. En tu caso suma ~{used:g} año(s). "
            "ANSES lo calcula con tu fecha exacta de nacimiento (a confirmar)."
        )
    not_offered = rules.get("not_offered") or []
    if any(n.get("id") == "moratoria_27705" for n in not_offered) and gap.missing_contribution_years > 0:
        extra.append(
            "_Ojo:_ la moratoria de la Ley 27.705 cerró el 23/03/2025 (Res. ANSES 76/2023). "
            "La que ANSES informa como vigente es la de la Ley 24.476."
        )
    if "regimenes_especiales" in unverified_rules(rules):
        extra.append(
            "_Solo calculamos el régimen general._ Docentes, construcción, trabajo rural y otros "
            "regímenes especiales tienen otras edades y años (a confirmar en ANSES)."
        )
    if not extra:
        return text
    return text + "\n\n" + "\n".join(extra)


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

    if gap.missing_contribution_years <= 0:
        return chosen
    has_age = gap.missing_age_years == 0

    for alt in catalog:
        if alt.get("only_gender") and alt["only_gender"] != case.gender:
            continue
        if alt.get("minimum_age") and case.age_years < int(alt["minimum_age"]):
            continue
        if alt.get("requires_retirement_age") and not has_age:
            continue
        item = alt.copy()
        if alt["id"] == "seguir_aportando":
            years = gap.missing_contribution_years
            item["detail"] = f"Te faltarían unos {years:g} año(s) de aportes."
        chosen.append(item)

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
    amounts = rules.get("amounts") or {}
    if amounts.get("vigencia"):
        lines.append(
            f"_Montos de {amounts['vigencia']} (Res. ANSES 327/2026); cambian todos los meses._"
        )
    else:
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