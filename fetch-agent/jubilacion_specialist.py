"""
Deterministic ANSES jubilación specialist (verified ANSES rules).
User-facing text: español rioplatense (voseo).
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

DEFAULT_RULES = Path(__file__).resolve().parent / "data" / "anses_rules.json"
LEGACY_SAMPLE_RULES = Path(__file__).resolve().parent / "data" / "sample_anses_rules.json"
DISCLAIMER = (
    "Orientación inicial basada en normativa ANSES verificada al 12/12/2026 "
    "(verificar siempre en anses.gob.ar; no es asesoramiento legal)"
)
MODEL_ID = "jubilacion-specialist/anses-rules-2026-12"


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
    excess_age_years: float = 0.0
    compensated_contribution_years: float = 0.0
    effective_contribution_years: float = 0.0


def load_rules(path: Path | None = None) -> dict[str, Any]:
    target = path or DEFAULT_RULES
    with target.open(encoding="utf-8") as f:
        return json.load(f)


def _format_ars(amount: float) -> str:
    """Format number as Argentine pesos, e.g. 453796.7 -> '$453.796,70'."""
    whole, dec = f"{amount:,.2f}".split(".")
    return f"${whole.replace(',', '.')},{dec}"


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
        return None, "Necesito que me cuentes tu edad, sexo registrado (mujer/hombre) y años de aportes."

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
            r"(\d{1,2}(?:[.,]\d+)?)\s+aportes\b",
            r"aportes?[:\s]+(\d{1,2}(?:[.,]\d+)?)",
            r"tengo\s+(\d{1,2}(?:[.,]\d+)?)\s*a[nñ]os?\s+de\s+aportes",
        ],
        text,
    )
    gender = _parse_gender(text)
    regime: RegimeId = "general"

    already = bool(
        re.search(
            r"\b(ya cobro|ya cobr[oó]|otra prestaci[oó]n|beneficio en curso|cobro pensi[oó]n|cobro una pensi[oó]n|seguro de desempleo)\b",
            text.lower(),
        )
    )

    missing: list[str] = []
    if age is None:
        missing.append("edad (ej.: «tengo 63 años»)")
    if gender is None:
        missing.append("sexo registrado para la regla de edad (mujer u hombre)")
    if contributions is None:
        missing.append("años de aportes (ej.: «27 años de aportes»)")

    if missing:
        return None, (
            "No pude leer tu caso. Faltan: "
            + ", ".join(missing)
            + ". Confirmá siempre en ANSES (anses.gob.ar). "
            + DISCLAIMER
            + "."
        )

    assert age is not None and contributions is not None and gender is not None
    if age < 18 or age > 110:
        return None, f"La edad {age} no parece válida para esta orientación. {DISCLAIMER}."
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
        return None, f"Sexo registrado no reconocido: {gender}. Usá mujer u hombre. {DISCLAIMER}."

    if age_years < 18 or age_years > 110:
        return None, f"La edad {age_years} no parece válida para esta orientación. {DISCLAIMER}."
    if contribution_years < 0 or contribution_years > 60:
        return None, f"Los años de aportes ({contribution_years}) no parecen válidos. {DISCLAIMER}."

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
    comp_ratio = float(regime.get("excess_age_compensation_ratio") or 0.0)

    missing_age = max(0.0, float(min_age - case.age_years))
    excess_age = max(0.0, float(case.age_years - min_age))
    compensated_contrib = round(excess_age / comp_ratio, 2) if comp_ratio > 0 else 0.0
    effective_contrib = round(case.contribution_years + compensated_contrib, 2)
    missing_contrib = max(0.0, round(min_contrib - effective_contrib, 2))
    eligible = missing_age == 0 and missing_contrib == 0
    eligible_via_excess_age = eligible and case.contribution_years < min_contrib

    gap = EligibilityGap(
        missing_age_years=missing_age,
        missing_contribution_years=missing_contrib,
        excess_age_years=excess_age,
        compensated_contribution_years=compensated_contrib,
        effective_contribution_years=effective_contrib,
    )
    alternates = _pick_alternates(case, gap, data, eligible)
    expired_notes = _pick_expired_notes(case, gap, data, eligible)

    text = _format_reply(
        case=case,
        min_age=min_age,
        min_contrib=min_contrib,
        eligible=eligible,
        eligible_via_excess_age=eligible_via_excess_age,
        gap=gap,
        regime=regime,
        alternates=alternates,
        expired_notes=expired_notes,
        rules=data,
    )
    latency_ms = max(1, int((time.perf_counter() - started) * 1000))

    return {
        "ok": eligible or bool(alternates) or gap.missing_age_years > 0,
        "eligible": eligible,
        "eligible_via_excess_age": eligible_via_excess_age,
        "text": text,
        "model": MODEL_ID,
        "latency_ms": latency_ms,
        "structured": {
            "disclaimer": data.get("disclaimer", DISCLAIMER),
            "rules_version": data.get("version"),
            "verified_at": data.get("verified_at"),
            "all_rules_verified": bool(data.get("all_rules_verified", False)),
            "pending_confirmation": data.get("pending_confirmation") or [],
            "case": asdict(case),
            "minimum_age": min_age,
            "minimum_contribution_years": min_contrib,
            "gaps": asdict(gap),
            "alternates": alternates,
            "expired_programs": expired_notes,
            "amounts_ars": data.get("amounts_ars"),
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
                f"Te faltarían unos {years:g} año(s) efectivos de aportes para llegar a 30 "
                "(ya descontando cualquier compensación por exceso de edad del Art. 19)."
            )
            chosen.append(extra)

        if case.gender == "mujer":
            cuidados = next((a for a in catalog if a["id"] == "tareas_de_cuidado"), None)
            if cuidados:
                chosen.append(cuidados.copy())

        ucap = next((a for a in catalog if a["id"] == "ucap_en_actividad"), None)
        if ucap:
            age_bounds = (ucap.get("age_range_by_gender") or {}).get(case.gender)
            if age_bounds and age_bounds[0] <= case.age_years <= age_bounds[1]:
                chosen.append(ucap.copy())

        if case.age_years >= 65:
            puam = next((a for a in catalog if a["id"] == "puam"), None)
            if puam:
                puam_entry = puam.copy()
                if case.already_receiving_benefit:
                    puam_entry["incompatibility_warning"] = (
                        "Atención: mencionaste que ya cobrás otra prestación. "
                        "La PUAM es incompatible con cualquier jubilación, pensión o seguro de desempleo "
                        "(Ley 27.260)."
                    )
                chosen.append(puam_entry)

        # Support legacy sample rules catalog if caller passes sample_anses_rules.json
        mor = next((a for a in catalog if a["id"] == "moratoria"), None)
        if mor:
            chosen.append(mor.copy())

    return chosen


def _pick_expired_notes(
    case: UserCase,
    gap: EligibilityGap,
    rules: dict[str, Any],
    eligible: bool,
) -> list[dict[str, Any]]:
    if eligible or gap.missing_contribution_years <= 0:
        return []
    regime = rules["regimes"]["general"]
    min_age = int(regime["minimum_age_by_gender"][case.gender])
    if case.age_years < min_age:
        return []
    return list(rules.get("expired_programs") or [])


def _format_reply(
    *,
    case: UserCase,
    min_age: int,
    min_contrib: float,
    eligible: bool,
    eligible_via_excess_age: bool,
    gap: EligibilityGap,
    regime: dict[str, Any],
    alternates: list[dict[str, Any]],
    expired_notes: list[dict[str, Any]],
    rules: dict[str, Any],
) -> str:
    gender_label = "mujer" if case.gender == "mujer" else "hombre"
    disclaimer = rules.get("disclaimer", DISCLAIMER)
    verified_at = rules.get("verified_at") or "sin fecha"
    pending = rules.get("pending_confirmation") or []

    lines = [
        f"**{disclaimer}**",
        f"Régimen evaluado: {regime['label']} (reglas versión `{rules.get('version')}`, verificadas el `{verified_at}`).",
        "",
        f"**Tu caso:** {case.age_years} años, {gender_label}, "
        f"{case.contribution_years:g} años de aportes.",
        f"Requisitos legales (Ley 24.241, Art. 19): edad mínima {min_age} años y {min_contrib:g} años de aportes.",
    ]

    if gap.compensated_contribution_years > 0:
        lines.append(
            f"Compensación por exceso de edad (Art. 19, 2x1): {gap.excess_age_years:g} año(s) de edad de más "
            f"compensan **+{gap.compensated_contribution_years:g} año(s)** de aportes "
            f"(total efectivo: **{gap.effective_contribution_years:g} años**)."
        )

    lines.append("")

    if eligible:
        if eligible_via_excess_age:
            lines.append(
                "**Resultado: podés iniciar el trámite de jubilación ordinaria** aplicando la compensación "
                "por exceso de edad del Art. 19 de la Ley 24.241 (confirmá el cómputo exacto de meses en ANSES)."
            )
        else:
            lines.append("**Resultado: podés iniciar el trámite de jubilación ordinaria** en ANSES.")
    else:
        lines.append("**Resultado: todavía no cumplís** los requisitos de la jubilación ordinaria.")
        faltas: list[str] = []
        if gap.missing_age_years > 0:
            faltas.append(f"{gap.missing_age_years:g} año(s) de edad")
        if gap.missing_contribution_years > 0:
            faltas.append(f"{gap.missing_contribution_years:g} año(s) efectivos de aportes")
        if faltas:
            lines.append("**Te falta:** " + " y ".join(faltas) + ".")

    if case.already_receiving_benefit:
        conflict = (rules.get("conflict_rules") or rules.get("conflict_rules_sample") or {}).get(
            "already_receiving_benefit",
            "Mencionaste otra prestación; confirmá compatibilidad en ANSES (130).",
        )
        lines.append("")
        lines.append(f"**Compatibilidad:** {conflict}")

    amounts = rules.get("amounts_ars")
    if isinstance(amounts, dict):
        lines.extend(
            [
                "",
                f"**Montos de referencia vigentes ({amounts.get('effective_month')}, Res. ANSES 327/2026):**",
                f"- Haber mínimo garantizado: **{_format_ars(float(amounts['haber_minimo_garantizado']))}** (Art. 1°)",
                f"- PUAM (80% del mínimo): **{_format_ars(float(amounts['puam']))}** (Art. 5°)",
                f"- Prestación Básica Universal (PBU): **{_format_ars(float(amounts['pbu']))}** (Art. 4°)",
            ]
        )
        bono = amounts.get("bono_extraordinario")
        if isinstance(bono, dict) and bono.get("note"):
            lines.append(f"- Bono extraordinario _(a confirmar)_: {bono['note']}")

    lines.extend(["", "**Documentación orientativa (verificá en ANSES):**"])
    for doc in regime["document_checklist"]:
        lines.append(f"- {doc}")

    lines.extend(["", "**Próximos pasos (ANSES):**"])
    for step in regime["anses_next_steps"]:
        lines.append(f"- {step}")

    if alternates:
        lines.extend(["", "**Alternativas vigentes si todavía no calificás:**"])
        for alt in alternates:
            desc = alt.get("description") or alt.get("description_sample") or ""
            flag = " _(a confirmar en ANSES)_" if alt.get("needs_verification") else ""
            art = f" [{alt['article']}]" if alt.get("article") else ""
            lines.append(f"- **{alt['title']}:** {desc}{art}{flag}")
            if alt.get("detail"):
                lines.append(f"  {alt['detail']}")
            if alt.get("incompatibility_warning"):
                lines.append(f"  ⚠️ {alt['incompatibility_warning']}")

    if expired_notes:
        lines.extend(["", "**Aclaración sobre moratorias vencidas:**"])
        for exp in expired_notes:
            lines.append(f"- **{exp['title']}:** {exp['note']} ({exp.get('article', '')})")

    if pending:
        lines.extend(["", "**Ítems marcados «a confirmar»:**"])
        for item in pending:
            lines.append(f"- {item}")

    lines.append("")
    lines.append(
        "_Fuentes oficiales: Ley 24.241 (argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion), "
        "Ley 27.705, Ley 27.260 y Res. ANSES 327/2026. Los montos se actualizan mensualmente por IPC (Decreto 274/2024)._"
    )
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
