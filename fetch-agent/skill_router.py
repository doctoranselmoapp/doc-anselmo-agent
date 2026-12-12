"""Intent router, bounded skill context builder, and human voseo responder for Dr Anselmo.

Implements Issue #17 (6 modular skills) and Issue #75 (bounded runtime context,
multi-turn profile memory, concise human Rioplatense tone <= 180 words).
"""

from __future__ import annotations

import re
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from jubilacion_specialist import (
    DISCLAIMER,
    UserCase,
    evaluate_case,
    evaluate_sync,
    parse_user_fields,
)

SKILLS_DIR = Path(__file__).resolve().parent / "skills"
BASE_TONE_SKILL = "tono-dr-anselmo"
TRANSVERSAL_SKILLS = frozenset({BASE_TONE_SKILL, "derivar-a-humano"})
DOMAIN_SKILLS = frozenset(
    {
        "evaluar-jubilacion-ordinaria",
        "moratoria-y-plan-de-pagos",
        "puam",
        "historia-laboral",
    }
)
REQUIRED_SKILLS = (
    "evaluar-jubilacion-ordinaria",
    "moratoria-y-plan-de-pagos",
    "puam",
    "historia-laboral",
    "derivar-a-humano",
    "tono-dr-anselmo",
)

_DETAIL_REQUEST_RE = re.compile(
    r"\b(detalle|detallad[oa]|paso a paso|qu[eé] papeles|documentaci[oó]n completa|explicame bien|todo el tr[aá]mite|checklist)\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class SkillSpec:
    name: str
    description: str
    triggers: tuple[str, ...]
    uses_tool: str
    sources: tuple[str, ...]
    body: str
    path: Path


def _parse_frontmatter(raw: str) -> tuple[dict[str, Any], str]:
    """Parse simple YAML frontmatter (scalars and `- ` lists) without external deps."""
    if not raw.startswith("---"):
        return {}, raw
    parts = raw.split("---", 2)
    if len(parts) < 3:
        return {}, raw
    header, body = parts[1], parts[2].lstrip("\r\n")
    meta: dict[str, Any] = {}
    current_key: str | None = None
    multiline_key: str | None = None

    for line in header.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        if stripped.startswith("- ") and current_key is not None:
            existing = meta.setdefault(current_key, [])
            if isinstance(existing, list):
                existing.append(stripped[2:].strip().strip('"').strip("'"))
            continue
        if multiline_key is not None and (line.startswith("  ") or line.startswith("\t")):
            prev = str(meta.get(multiline_key, "")).strip()
            meta[multiline_key] = f"{prev} {stripped}".strip()
            continue
        multiline_key = None
        if ":" in line:
            key, val = line.split(":", 1)
            key = key.strip()
            val = val.strip()
            current_key = key
            if val in (">-", ">", "|", "|-"):
                meta[key] = ""
                multiline_key = key
            elif val == "":
                meta[key] = []
            else:
                meta[key] = val.strip('"').strip("'")
    return meta, body


def strip_skill_examples(body: str) -> str:
    """Strip long example transcripts from SKILL.md for compact runtime prompts (#75)."""
    cut = re.split(r"(?m)^##\s+Ejemplos\b", body, maxsplit=1)[0]
    return cut.strip()


def load_skill(skill_name: str, skills_dir: Path | None = None) -> SkillSpec:
    """Load and parse a skill markdown file by folder name."""
    base = skills_dir or SKILLS_DIR
    path = base / skill_name / "SKILL.md"
    if not path.is_file():
        raise FileNotFoundError(f"Skill no encontrado: {path}")
    raw = path.read_text(encoding="utf-8")
    meta, body = _parse_frontmatter(raw)
    return SkillSpec(
        name=str(meta.get("name") or skill_name),
        description=str(meta.get("description") or ""),
        triggers=tuple(meta.get("triggers") or ()),
        uses_tool=str(meta.get("uses_tool") or "none"),
        sources=tuple(meta.get("sources") or ()),
        body=body,
        path=path,
    )


def list_skills(skills_dir: Path | None = None) -> dict[str, SkillSpec]:
    return {name: load_skill(name, skills_dir=skills_dir) for name in REQUIRED_SKILLS}


_DERIVE_PATTERNS = (
    r"\bdocentes?\b",
    r"\bmaestr[ao]s?\b",
    r"\bconstrucci[oó]n\b",
    r"\balba[ñn]il(?:es)?\b",
    r"\brural(?:es)?\b",
    r"\bagrari[ao]s?\b",
    r"\baeronavegantes?\b",
    r"\bpolic[ií]a\b",
    r"\bmilitar(?:es)?\b",
    r"\bprefectura\b",
    r"\bgendarmer[ií]a\b",
    r"\bpoder judicial\b",
    r"\binvestigador(?:es|as)?\b",
    r"\bcasas particulares\b",
    r"\bvi[ñn]as\b",
    r"\binvalidez\b",
    r"\bdiscapacidad\b",
    r"\bjunta m[eé]dica\b",
    r"\bjuicios?\b",
    r"\breajustes?\b",
    r"\babogad[ao]s?\b",
    r"\bfallecimiento\b",
    r"\bviudez\b",
    r"\bexterior\b",
    r"\bcaja provincial\b",
    r"\br[eé]gimen(?:es)? especial(?:es)?\b",
    r"\binsalubres?\b",
)

_PUAM_PATTERNS = (
    r"\bpuam\b",
    r"\bpensi[oó]n universal\b",
    r"\bpension universal\b",
)

_NO_CONTRIB_PUAM_PATTERNS = (
    r"\bnunca (?:tuvo|tuve|aport[oó]|aport[eé])(?:\s+aportes)?\b",
    r"\bno (?:tiene|tengo) aportes\b",
    r"\bsin aportes\b",
    r"\bning[uú]n aporte\b",
)

_MORATORIA_PATTERNS = (
    r"\bmoratorias?\b",
    r"\bplan de pagos?\b",
    r"\bcomprar aportes\b",
    r"\bregularizar aportes\b",
    r"\b27\.?705\b",
    r"\b24\.?476\b",
)

_HISTORIA_PATTERNS = (
    r"\bhistoria laboral\b",
    r"\bver mis aportes\b",
    r"\bconsultar (?:mis )?aportes\b",
    r"\bcu[aá]ntos aportes tengo\b",
    r"\bno s[eé] cu[aá]ntos aportes\b",
    r"\bno (?:me )?aparecen (?:esos |los |mis )?aportes\b",
    r"\bd[oó]nde (?:los |mis aportes )?consulto\b",
    r"\breconocimiento de servicios\b",
    r"\bsicam\b",
    r"\bmi anses\b",
)

_GREETING_PATTERNS = (
    r"^(?:hola|buen d[ií]a|buenos d[ií]as|buenas(?: tardes| noches)?|qu[eé] tal|hey)\b",
    r"\bqui[eé]n sos\b",
    r"\bc[oó]mo funcion[aá]s?\b",
    r"\ben qu[eé] me pod[eé]s ayudar\b",
    r"^(?:ayuda|empezar|start)\b",
)

_CASE_FIELD_PATTERNS = (
    r"\b\d{1,3}\s*a[nñ]os\b",
    r"\b\d{1,2}(?:[.,]\d+)?\s*a[nñ]os?\s+de\s+aportes\b",
    r"\b(mujer|hombre|var[oó]n)\b",
    r"\bme (?:puedo )?jubilar\b",
    r"\bme jubilo\b",
    r"\bcu[aá]ndo me jubilo\b",
    r"\b24\.?241\b",
    r"\br[eé]gimen general\b",
)


def _matches_any(text: str, patterns: tuple[str, ...]) -> bool:
    return any(re.search(pat, text, re.IGNORECASE) for pat in patterns)


def wants_detail(user_text: str) -> bool:
    return bool(_DETAIL_REQUEST_RE.search(user_text or ""))


def _extract_partial_profile(text: str) -> dict[str, Any]:
    """Extract age, gender, contributions, and other-benefit cues from a single message."""
    t = (text or "").strip()
    if not t:
        return {}
    out: dict[str, Any] = {}

    # Gender
    low = t.lower()
    if re.search(r"\b(mujer|femenin[ao]?)\b", low) or re.search(r"\bsoy\s+f\b", low):
        out["gender"] = "mujer"
    elif re.search(r"\b(hombre|var[oó]n|masculin[ao]?)\b", low) or re.search(r"\bsoy\s+m\b", low):
        out["gender"] = "hombre"

    # Age (avoid matching "27 años de aportes")
    for pat in (
        r"tengo\s+(\d{1,3})\s*a[nñ]os(?!\s+de\s+aportes)",
        r"(\d{1,3})\s*a[nñ]os\s+de\s+edad",
        r"edad[:\s]+(\d{1,3})",
        r"\b(\d{2,3})\s*a[nñ]os(?!\s+de\s+aportes)",
    ):
        m = re.search(pat, t, re.IGNORECASE)
        if m:
            val = int(m.group(1))
            if 18 <= val <= 110:
                out["age_years"] = val
            break

    # Contributions
    for pat in (
        r"(\d{1,2}(?:[.,]\d+)?)\s*a[nñ]os?\s+de\s+aportes",
        r"(\d{1,2}(?:[.,]\d+)?)\s+aportes\b",
        r"aportes?[:\s]+(\d{1,2}(?:[.,]\d+)?)",
    ):
        m = re.search(pat, t, re.IGNORECASE)
        if m:
            val_f = float(m.group(1).replace(",", "."))
            if 0.0 <= val_f <= 60.0:
                out["contribution_years"] = val_f
            break

    if re.search(r"\b(ya cobro|ya cobr[oó]|otra prestaci[oó]n|beneficio en curso)\b", low):
        out["already_receiving_benefit"] = True

    return out


def extract_profile_from_history(
    history: list[dict[str, str]] | None,
    current_text: str,
) -> dict[str, Any]:
    """Merge profile slots across prior user/summary turns and current user message."""
    merged: dict[str, Any] = {}
    for turn in history or []:
        if turn.get("role") in ("user", "system"):
            merged.update(_extract_partial_profile(str(turn.get("content") or "")))
    current = _extract_partial_profile(current_text)
    # If current message provides all 3 core fields, treat it as a fresh case.
    if all(k in current for k in ("age_years", "gender", "contribution_years")):
        return current
    merged.update(current)
    return merged


def summarize_history(
    history: list[dict[str, str]] | None,
    *,
    max_recent_turns: int = 4,
    max_chars: int = 420,
) -> str:
    """Compact multi-turn conversation history into a bounded string keeping core facts."""
    turns = list(history or [])
    profile = extract_profile_from_history(turns, "")
    parts: list[str] = []

    profile_bits: list[str] = []
    if "gender" in profile:
        profile_bits.append(str(profile["gender"]))
    if "age_years" in profile:
        profile_bits.append(f"{profile['age_years']} años")
    if "contribution_years" in profile:
        profile_bits.append(f"{profile['contribution_years']:g} años de aportes")
    if profile_bits:
        parts.append("Perfil conocido: " + ", ".join(profile_bits) + ".")

    recent = [t for t in turns[-max_recent_turns:] if t.get("role") == "user"]
    if recent:
        snippets = [str(t.get("content") or "").strip()[:120] for t in recent if t.get("content")]
        if snippets:
            parts.append("Últimas consultas: " + " | ".join(snippets))

    summary = " ".join(parts).strip()
    if len(summary) > max_chars:
        return summary[: max_chars - 1].rstrip() + "…"
    return summary


def route_intent(user_text: str) -> str:
    """Select the primary skill name for an inbound user message."""
    text = (user_text or "").strip()
    if not text:
        return BASE_TONE_SKILL

    if _matches_any(text, _DERIVE_PATTERNS):
        return "derivar-a-humano"

    has_full_eval_cue = bool(
        re.search(r"\b\d{1,3}\s*a[nñ]os\b", text, re.IGNORECASE)
        and re.search(r"\baportes?\b", text, re.IGNORECASE)
        and re.search(r"\b(mujer|hombre|var[oó]n)\b", text, re.IGNORECASE)
    )
    if has_full_eval_cue:
        return "evaluar-jubilacion-ordinaria"

    if _matches_any(text, _PUAM_PATTERNS):
        return "puam"
    if _matches_any(text, _MORATORIA_PATTERNS):
        return "moratoria-y-plan-de-pagos"
    if _matches_any(text, _NO_CONTRIB_PUAM_PATTERNS):
        return "puam"
    if _matches_any(text, _HISTORIA_PATTERNS):
        return "historia-laboral"
    if _matches_any(text, _CASE_FIELD_PATTERNS):
        return "evaluar-jubilacion-ordinaria"
    if _matches_any(text, _GREETING_PATTERNS):
        return BASE_TONE_SKILL

    return "evaluar-jubilacion-ordinaria"


def build_runtime_context(
    user_text: str,
    *,
    history: list[dict[str, str]] | None = None,
    skills_dir: Path | None = None,
) -> dict[str, Any]:
    """Assemble bounded runtime context: at most 1 domain skill + 1 transversal skill, no long examples (#75)."""
    primary_name = route_intent(user_text)
    primary = load_skill(primary_name, skills_dir=skills_dir)

    transversal: SkillSpec | None = None
    if primary_name != BASE_TONE_SKILL:
        transversal = load_skill(BASE_TONE_SKILL, skills_dir=skills_dir)

    loaded_domain = [primary.name] if primary.name in DOMAIN_SKILLS else []
    prompt_blocks = [f"[{primary.name}]\n{strip_skill_examples(primary.body)}"]
    if transversal is not None:
        prompt_blocks.append(f"[{transversal.name}]\n{strip_skill_examples(transversal.body)}")

    history_summary = summarize_history(history)
    profile = extract_profile_from_history(history, user_text)
    if history_summary:
        prompt_blocks.append(f"[contexto-resumido]\n{history_summary}")

    return {
        "primary_skill": primary.name,
        "transversal_skill": transversal.name if transversal else None,
        "loaded_domain_skills": loaded_domain,
        "rules_prompt": "\n\n".join(prompt_blocks),
        "history_summary": history_summary,
        "profile": profile,
    }


def apply_human_voseo_style(text: str) -> str:
    """Final style guard: Rioplatense voseo, never 'usted'/'puedes'/'Jubilate Ya' (#75)."""
    out = (text or "").strip()
    replacements = (
        (r"\bJubilate Ya\b", "Dr Anselmo"),
        (r"\bpuedes\b", "podés"),
        (r"\bPuedes\b", "Podés"),
        (r"\btienes\b", "tenés"),
        (r"\bTienes\b", "Tenés"),
        (r"\busted\b", "vos"),
        (r"\bUsted\b", "Vos"),
    )
    for pat, repl in replacements:
        out = re.sub(pat, repl, out)
    return out


def _primary_source(skill: SkillSpec) -> str:
    if not skill.sources:
        return ""
    return f"Fuente: {skill.sources[0]}"


def _format_concise_evaluation(result: dict[str, Any], skill: SkillSpec) -> str:
    """Turn deterministic evaluation into a warm, direct, <= 95-word Rioplatense reply."""
    st = result.get("structured") or {}
    if st.get("error"):
        base = str(result.get("text") or "").strip()
        return f"{base}\n\n{_primary_source(skill)}"

    case = st.get("case") or {}
    gaps = st.get("gaps") or {}
    min_age = st.get("minimum_age", 60)
    min_contrib = st.get("minimum_contribution_years", 30)
    comp = float(st.get("age_excess_compensation_years") or 0.0)
    alternates = st.get("alternates") or []
    age = case.get("age_years")
    gender = case.get("gender")
    contrib = case.get("contribution_years")

    lines: list[str] = []
    if result.get("eligible"):
        if comp > 0 and contrib is not None and float(contrib) < float(min_contrib):
            lines.append(
                f"Sí, ya podés iniciar la jubilación ordinaria (Ley 24.241, art. 19): "
                f"con {age} años y {contrib:g} de aportes, la compensación por edad suma ~{comp:g} año(s)."
            )
        else:
            lines.append(
                f"Sí, ya podés iniciar la jubilación ordinaria (Ley 24.241, art. 19): "
                f"cumplís el mínimo ({min_age} años y {min_contrib:g} de aportes)."
            )
        lines.append("Revisá tu historia laboral en Mi ANSES y sacá turno gratis en anses.gob.ar.")
    else:
        faltas: list[str] = []
        if float(gaps.get("missing_age_years") or 0) > 0:
            faltas.append(f"~{gaps['missing_age_years']:g} año(s) de edad")
        if float(gaps.get("missing_contribution_years") or 0) > 0:
            faltas.append(f"~{gaps['missing_contribution_years']:g} año(s) de aportes")
        falta_txt = " y ".join(faltas) if faltas else "completar requisitos"
        intro = f"Todavía no llegás a la jubilación común (Ley 24.241, art. 19). Te falta: {falta_txt}."
        if comp > 0:
            intro += f" Compensación por edad ya descontada: ~{comp:g} año(s)."
        lines.append(intro)

        if alternates:
            priority = {"puam": 0, "tareas_de_cuidado": 1, "moratoria_24476": 2, "seguir_aportando": 3}
            ordered_alts = sorted(alternates, key=lambda a: priority.get(str(a.get("id")), 9))
            alt_bits: list[str] = []
            for alt in ordered_alts[:3]:
                title = alt.get("title", "")
                if alt.get("id") == "puam":
                    alt_bits.append("PUAM ($363.037,36 en dic 2026, 80% del mínimo)")
                elif alt.get("id") == "tareas_de_cuidado":
                    alt_bits.append("Tareas de cuidado (hijas/os)")
                elif alt.get("id") == "moratoria_24476":
                    alt_bits.append("Moratoria Ley 24.476 (períodos hasta 09/1993)")
                elif title:
                    alt_bits.append(title)
            lines.append("Alternativas para revisar: " + "; ".join(alt_bits) + ".")

    if case.get("already_receiving_benefit"):
        lines.append("Como ya cobrás otra prestación, confirmá compatibilidad directo en ANSES (130).")

    lines.append(
        f"Haber mínimo dic 2026: $453.796,70 (Res. ANSES 327/2026). {_primary_source(skill)}"
    )
    return "\n\n".join(lines)


def _build_moratoria_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "La moratoria de la Ley 27.705 (para quienes ya tienen edad jubilatoria) venció el 23/03/2025 sin prórroga.",
            "Hoy ANSES informa vigente la Ley 24.476: cubre períodos entre 1955 y 09/1993 desde tus 18 años, con evaluación socioeconómica y hasta 60 cuotas.",
            _primary_source(skill),
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": ["Contame tu edad, si sos mujer o varón y tus aportes aproximados para ver tu caso."],
    }


def _build_puam_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "Sí, desde los 65 años podés pedir la PUAM (Ley 27.260, art. 13) si no llegás a los aportes.",
            "Paga el 80% del mínimo ($363.037,36 en dic 2026, Res. ANSES 327/2026) con PAMI. No es compatible con otra jubilación, pensión ni trabajo registrado (salvo monotributo social) y no deja pensión.",
            _primary_source(skill),
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": ["Confirmá residencia y evaluación socioeconómica en ANSES (130)."],
    }


def _build_historia_laboral_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "Podés ver tus aportes gratis en Mi ANSES: entrá con tu CUIL y Clave de la Seguridad Social a Trabajo → Consultar Historia Laboral.",
            "Nunca compartas esa clave ni tu CUIL por chat. Si faltan trabajos en blanco, juntá recibos o certificaciones para pedir Reconocimiento de Servicios.",
            _primary_source(skill),
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": ["Cuando tengas el total aproximado, pasame edad, mujer/varón y años de aportes."],
    }


def _build_derivar_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "Tu consulta entra en regímenes especiales (como docentes, construcción o insalubres), retiro por invalidez o juicios, que tienen reglas propias fuera del régimen general.",
            "Para no darte un número equivocado, consultá directo en ANSES llamando gratis al 130 o con un abogado previsional.",
            _primary_source(skill),
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": ["Llamá gratis al 130 (ANSES) o consultá en anses.gob.ar."],
    }


def _build_greeting_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "¡Hola! Soy Dr Anselmo y te ayudo a saber si ya te podés jubilar en Argentina.",
            "Contame tu edad, si sos mujer o varón y cuántos años de aportes tenés (régimen general: 60/65 años y 30 de aportes, Ley 24.241 art. 19). También te oriento sobre PUAM, moratoria o historia laboral.",
            _primary_source(skill),
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": ["Ejemplo: Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?"],
    }


def route_and_respond_sync(
    user_text: str,
    *,
    history: list[dict[str, str]] | None = None,
    skills_dir: Path | None = None,
) -> dict[str, Any]:
    """Route to 1 primary skill (+ optional tone), preserve multi-turn profile, and answer concisely (#75)."""
    started = time.perf_counter()
    ctx = build_runtime_context(user_text, history=history, skills_dir=skills_dir)
    skill_name = ctx["primary_skill"]
    active_skill = load_skill(skill_name, skills_dir=skills_dir)
    detail_mode = wants_detail(user_text)

    if skill_name == "evaluar-jubilacion-ordinaria":
        # Try direct parse first; if incomplete and multi-turn history fills missing slots, evaluate merged profile.
        result = evaluate_sync(user_text)
        if result.get("structured", {}).get("error"):
            profile = ctx["profile"]
            if all(k in profile for k in ("age_years", "gender", "contribution_years")):
                case, err = parse_user_fields(
                    age_years=int(profile["age_years"]),
                    gender=str(profile["gender"]),
                    contribution_years=float(profile["contribution_years"]),
                    already_receiving_benefit=bool(profile.get("already_receiving_benefit", False)),
                )
                if not err and case is not None:
                    result = evaluate_case(case)

        if detail_mode:
            base_text = str(result.get("text", "")).strip()
            src = _primary_source(active_skill)
            if src and "http" not in base_text:
                base_text = f"{base_text}\n\n{src}"
            final_text = apply_human_voseo_style(base_text)
        else:
            final_text = apply_human_voseo_style(_format_concise_evaluation(result, active_skill))

        result["text"] = final_text
        result["actions"] = (
            ["Si querés ver los papeles, pedime «paso a paso»."]
            if not detail_mode
            else ["Revisá tu historia laboral en Mi ANSES y sacá turno gratis en anses.gob.ar."]
        )
        structured = dict(result.get("structured") or {})
        structured["skill"] = active_skill.name
        structured["tone_skill"] = ctx["transversal_skill"]
        structured["loaded_domain_skills"] = ctx["loaded_domain_skills"]
        structured["history_summary"] = ctx["history_summary"]
        structured["sources"] = list(active_skill.sources)
        structured["detail_mode"] = detail_mode
        result["structured"] = structured
        return result

    builders = {
        "moratoria-y-plan-de-pagos": _build_moratoria_reply,
        "puam": _build_puam_reply,
        "historia-laboral": _build_historia_laboral_reply,
        "derivar-a-humano": _build_derivar_reply,
        BASE_TONE_SKILL: _build_greeting_reply,
    }
    payload = builders[skill_name](active_skill)
    latency_ms = max(1, int((time.perf_counter() - started) * 1000))
    return {
        "ok": payload["ok"],
        "eligible": payload["eligible"],
        "text": apply_human_voseo_style(payload["text"]),
        "actions": payload["actions"],
        "model": f"dr-anselmo-skills/{active_skill.name}",
        "latency_ms": latency_ms,
        "structured": {
            "skill": active_skill.name,
            "tone_skill": ctx["transversal_skill"],
            "loaded_domain_skills": ctx["loaded_domain_skills"],
            "history_summary": ctx["history_summary"],
            "sources": list(active_skill.sources),
            "detail_mode": detail_mode,
        },
    }
