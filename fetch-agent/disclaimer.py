"""Disclaimer, privacy guardrails, and complex-case referrals for Dr Anselmo.

Single source of truth for user-facing legal/privacy notices across the uAgent,
Agentverse profile, browser demo, landing, and automated tests (Issue #11).
"""

from __future__ import annotations

import re

SHORT_DISCLAIMER = (
    "Dr Anselmo te da una orientación inicial sobre jubilación en Argentina. "
    "No es asesoramiento legal ni reemplaza a ANSES ni a un abogado previsional. "
    "Los requisitos y montos pueden cambiar: confirmalos siempre en anses.gob.ar."
)

SAMPLE_DATA_BADGE = "Simulado / datos de ejemplo — verificar en ANSES"

PRIVACY_NOTICE = (
    "Privacidad: nunca te voy a pedir tu Clave de la Seguridad Social, "
    "tu CUIL completo ni fotos de tu DNI. Solo necesito tu edad, sexo registrado, "
    "años de aportes aproximados y situación general."
)

COMPLEX_CASE_REFERRAL = (
    "Para casos complejos (regímenes especiales como docentes o tareas insalubres, "
    "retiro por invalidez, pensiones o juicios previsionales), consultá directamente "
    "en ANSES (línea gratuita 130 o anses.gob.ar) o con un abogado previsional."
)

SENSITIVE_INPUT_WARNING = (
    "Por tu seguridad, no hace falta que compartas tu CUIL completo, "
    "Clave de la Seguridad Social ni fotos de tu DNI. "
    "Con tu edad, sexo registrado y años aproximados de aportes alcanza para orientarte."
)

AGENTVERSE_PROFILE_DISCLAIMER = f"""## Aviso importante y privacidad
- **Orientación inicial:** {SHORT_DISCLAIMER}
- **Estado de los datos:** Mientras queden reglas o montos sin confirmación final, cada respuesta lleva la etiqueta visible **«datos de ejemplo»**.
- **{PRIVACY_NOTICE}**
- **Casos complejos:** {COMPLEX_CASE_REFERRAL}
"""

_CUIL_REGEX = re.compile(r"\b(?:20|23|24|27|30|33|34)[-\s]?\d{8}[-\s]?\d\b")
_SENSITIVE_KEYWORDS_REGEX = re.compile(
    r"\b(clave\s+de\s+la\s+seguridad\s+social|clave\s+fiscal|mi\s+cuil\s+es|foto\s+del?\s+dni|contrase[nñ]a\s+de\s+anses)\b",
    re.IGNORECASE,
)

_COMPLEX_CASE_REGEX = re.compile(
    r"\b("
    r"docente|docentes|insalubre|insalubres|diferencial|diferenciales|"
    r"r[eé]gimen\s+especial|reg[ií]menes\s+especiales|"
    r"invalidez|discapacidad|retiro\s+por\s+invalidez|"
    r"juicio|juicios|reajuste|demanda|amparo|"
    r"pensi[oó]n\s+por\s+fallecimiento|viudez|"
    r"servicio\s+dom[eé]stico|casas\s+particulares|"
    r"fuerzas\s+armadas|polic[ií]a|magistrado|investigador|rural|agrario|construcci[oó]n"
    r")\b",
    re.IGNORECASE,
)


def contains_sensitive_data(text: str) -> bool:
    """Detect if user input looks like it includes a CUIL or sensitive credential."""
    raw = text or ""
    return bool(_CUIL_REGEX.search(raw) or _SENSITIVE_KEYWORDS_REGEX.search(raw))


def redact_sensitive_data(text: str) -> str:
    """Mask CUIL-like numbers before storing conversation turns in memory."""
    return _CUIL_REGEX.sub("[CUIL-OMITIDO]", text or "")


def needs_complex_referral(text: str) -> bool:
    """Detect complex retirement cases that should be referred to ANSES 130 or a lawyer."""
    return bool(_COMPLEX_CASE_REGEX.search(text or ""))
