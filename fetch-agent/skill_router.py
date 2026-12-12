"""Intent router and SKILL.md loader for Dr Anselmo (Fetch.ai uAgent)."""

from __future__ import annotations

import re
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from jubilacion_specialist import DISCLAIMER, evaluate_sync

SKILLS_DIR = Path(__file__).resolve().parent / "skills"
BASE_TONE_SKILL = "tono-dr-anselmo"
REQUIRED_SKILLS = (
    "evaluar-jubilacion-ordinaria",
    "moratoria-y-plan-de-pagos",
    "puam",
    "historia-laboral",
    "derivar-a-humano",
    "tono-dr-anselmo",
)

_DISCLAIMER_NOTE = (
    f"_{DISCLAIMER}. Orientación inicial; no es asesoramiento legal ni reemplaza a ANSES._"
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
    """Load all expected Dr Anselmo skills."""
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


def _format_sources(skill: SkillSpec) -> str:
    if not skill.sources:
        return ""
    return "**Fuentes:** " + " · ".join(skill.sources)


def _build_moratoria_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "La moratoria de la **Ley 27.705** (Unidad de Pago de Deuda Previsional) cerró el **23/03/2025** y no tuvo prórroga (Res. ANSES 76/2023, Anexo punto 8).",
            "Hoy **ANSES** informa como única moratoria vigente la de la **Ley 24.476**: permite regularizar aportes entre el **01/01/1955 y el 30/09/1993** desde tus **18 años** de edad, sujeta a evaluación socioeconómica previa, al contado o en hasta **60 cuotas** ajustadas por movilidad (Ley 24.476 art. 5 y Ley 27.260 art. 21).",
            _format_sources(skill),
            _DISCLAIMER_NOTE,
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": [
            "Revisá tus períodos registrados en Mi ANSES → Trabajo → Consultar Historia Laboral.",
            "Contame tu edad, género y años de aportes para simular el régimen general.",
        ],
    }


def _build_puam_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "La **PUAM** (Pensión Universal para el Adulto Mayor) es una prestación para personas de **65 años o más** (mujeres y varones) que no llegan a jubilarse por aportes (Ley 27.260, art. 13).",
            (
                "Paga el **80% del haber mínimo garantizado** (en diciembre 2026: **$363.037,36**, según Res. ANSES 327/2026, art. 5; se actualiza por movilidad), "
                "es vitalicia e incluye **PAMI**. Requiere residencia legal en el país (**10 años** para naturalizados; **20 años** para extranjeros, art. 13) y no cobrar otra jubilación, pensión ni desempleo."
            ),
            (
                "Tené en cuenta dos reglas importantes: **no genera pensión** por fallecimiento (art. 15) "
                "y es **incompatible con trabajar** en relación de dependencia o por cuenta propia, salvo **monotributo social** (art. 16 según Ley 27.467)."
            ),
            _format_sources(skill),
            _DISCLAIMER_NOTE,
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": [
            "Si tenés 65 años o más, verificá en ANSES la evaluación socioeconómica para la PUAM.",
            "Contame si tenés aportes previos para chequear primero el régimen general.",
        ],
    }


def _build_historia_laboral_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "Podés consultar tus años de aportes **gratis y en línea** desde **Mi ANSES**:",
            (
                "1. Entrá a **Mi ANSES** con tu CUIL y Clave de la Seguridad Social *(por seguridad, nunca me envíes esos datos ni fotos de tu DNI por acá)*.\n"
                "2. Entrá en **Trabajo → Consultar Historia Laboral**.\n"
                "3. Revisá los períodos de empleadores, autónomo o monotributo. Tené en cuenta que el cálculo en pantalla es **informativo**: para certificar aportes oficialmente se solicita un **Reconocimiento de Servicios**."
            ),
            _format_sources(skill),
            _DISCLAIMER_NOTE,
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": [
            "Cuando veas tu total aproximado, contame edad, género (mujer/hombre) y años de aportes.",
            "Si te faltan períodos cargados, juntá recibos o certificaciones para pedir Reconocimiento de Servicios en ANSES.",
        ],
    }


def _build_derivar_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "Este caso queda **fuera del motor de cálculo de Dr Anselmo**, que solo evalúa el **régimen general** (Ley 24.241, art. 19: **60 años** mujeres / **65** varones y **30 años de aportes**).",
            (
                "Los **regímenes especiales** (ej. docentes: **57** mujeres / **60** varones con **30** años o **25** con **10** al frente de alumnos; construcción: **55** años y **25** de servicios; agrarios: **57** años y **25** de servicios), "
                "el **retiro por invalidez** (incapacidad laboral del **66% o más** ante junta médica, formulario **PS.6.284**) y los **juicios o reajustes** tienen normas propias y se confirman directo con un humano."
            ),
            "Derivación recomendada: llamá al **130** de **ANSES** o iniciá consulta en Atención Virtual / turno presencial (y si es litigio o reajuste, consultá con un/a abogado/a previsional matriculado/a).",
            _format_sources(skill),
            _DISCLAIMER_NOTE,
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": [
            "Contactá a ANSES por el 130 o Atención Virtual (anses.gob.ar).",
            "Si tenés años en régimen general además del especial, contame los detalles para orientarte.",
        ],
    }


def _build_greeting_reply(skill: SkillSpec) -> dict[str, Any]:
    text = "\n\n".join(
        [
            "¡Hola! Soy **Dr Anselmo**. Te oriento sin vueltas sobre tu jubilación en Argentina.",
            (
                "Para empezar con el régimen general (**60 años** mujeres / **65** varones y **30 años de aportes**, Ley 24.241 art. 19), "
                "contame tu **edad**, si sos **mujer u hombre** y cuántos **años de aportes** tenés. También podés preguntarme por **PUAM** (desde los **65 años**, Ley 27.260 art. 13), **moratoria vigente** (Ley 24.476) o cómo ver tu **historia laboral**."
            ),
            _format_sources(skill),
            _DISCLAIMER_NOTE,
        ]
    )
    return {
        "ok": True,
        "eligible": False,
        "text": text,
        "actions": [
            "Ejemplo: Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
            "O preguntame: ¿Cómo veo mis aportes en Mi ANSES?",
        ],
    }


def route_and_respond_sync(
    user_text: str,
    *,
    history: list[dict[str, str]] | None = None,
    skills_dir: Path | None = None,
) -> dict[str, Any]:
    """Load tone + routed skill, run specialist tool if needed, and return reply dict."""
    del history
    started = time.perf_counter()
    skill_name = route_intent(user_text)
    tone_skill = load_skill(BASE_TONE_SKILL, skills_dir=skills_dir)
    active_skill = load_skill(skill_name, skills_dir=skills_dir)

    if skill_name == "evaluar-jubilacion-ordinaria":
        result = evaluate_sync(user_text)
        base_text = str(result.get("text", "")).strip()
        sources_line = _format_sources(active_skill)
        if sources_line and "Fuentes:" not in base_text:
            result["text"] = f"{base_text}\n\n{sources_line}"
        structured = dict(result.get("structured") or {})
        structured["skill"] = active_skill.name
        structured["tone_skill"] = tone_skill.name
        structured["sources"] = list(active_skill.sources)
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
        "text": payload["text"],
        "actions": payload["actions"],
        "model": f"dr-anselmo-skills/{active_skill.name}",
        "latency_ms": latency_ms,
        "structured": {
            "skill": active_skill.name,
            "tone_skill": tone_skill.name,
            "sources": list(active_skill.sources),
        },
    }
