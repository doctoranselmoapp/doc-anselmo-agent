"""Aviso legal y de privacidad de Dr Anselmo, en un solo lugar.

Todas las respuestas del agente pasan por `with_disclaimer()` en `agent.py`.
La demo del navegador, el perfil de Agentverse, la landing y el README usan
los mismos textos. Si cambia el aviso, se cambia acá (Issue #11).
"""

from __future__ import annotations

import re

# Etiqueta visible mientras las reglas sean simuladas o no estén verificadas contra ANSES.
SAMPLE_DATA_LABEL = "Datos de ejemplo (simulados, sin verificar contra ANSES)"
SAMPLE_DATA_BADGE = SAMPLE_DATA_LABEL

# Texto corto para el agente y para el pie de cada respuesta.
DISCLAIMER_SHORT = (
    "Dr Anselmo te da una orientación inicial sobre jubilación en Argentina. "
    "No es asesoramiento legal ni previsional, y no reemplaza a ANSES ni a un abogado previsional. "
    "Los requisitos y montos pueden cambiar: confirmalos siempre en https://www.anses.gob.ar."
)
SHORT_DISCLAIMER = DISCLAIMER_SHORT

# Privacidad: qué pide y qué no pide el agente.
PRIVACY_NOTE = (
    "Privacidad: Dr Anselmo nunca te va a pedir la clave de la Seguridad Social, tu CUIL completo "
    "ni fotos del DNI. Solo necesita tu edad, tu sexo registrado, tus años de aportes aproximados "
    "y tu situación."
)
PRIVACY_NOTICE = PRIVACY_NOTE

# Derivación para casos complejos.
REFERRAL_NOTE = (
    "Si tu caso es complejo (régimen especial, invalidez o un juicio), consultá a ANSES "
    "llamando al 130 o a un abogado previsional."
)
COMPLEX_CASE_REFERRAL = REFERRAL_NOTE

# Advertencia si el usuario llega a pegar un CUIL o clave por accidente.
SENSITIVE_INPUT_WARNING = (
    "Por tu seguridad, no hace falta que compartas tu CUIL completo, "
    "Clave de la Seguridad Social ni fotos de tu DNI. "
    "Con tu edad, sexo registrado y años aproximados de aportes alcanza para orientarte."
)

# Bloque listo para el perfil de Agentverse / ASI:One.
AGENTVERSE_PROFILE_DISCLAIMER = f"""## Aviso importante y privacidad
- **Orientación inicial:** {DISCLAIMER_SHORT}
- **Estado de los datos:** Mientras queden reglas o montos sin confirmación final, cada respuesta lleva la etiqueta visible **«{SAMPLE_DATA_LABEL}»**.
- **{PRIVACY_NOTE}**
- **Casos complejos:** {REFERRAL_NOTE}
"""

# Bloque que se agrega al final de cada respuesta del agente.
AGENT_FOOTER = "\n".join(
    [
        "---",
        f"**{SAMPLE_DATA_LABEL}.** {DISCLAIMER_SHORT}",
        f"_{PRIVACY_NOTE}_",
        f"_{REFERRAL_NOTE}_",
    ]
)

# Texto largo para la landing, la demo y el README (Markdown).
DISCLAIMER_LONG = f"""**Aviso importante**

{DISCLAIMER_SHORT}

- **{SAMPLE_DATA_LABEL}:** mientras las reglas no estén verificadas contra ANSES, cada respuesta lleva la etiqueta «{SAMPLE_DATA_LABEL}». Tomalas como una simulación, no como un cálculo oficial.
- {PRIVACY_NOTE}
- **Qué guardamos:** el agente mantiene en memoria, solo mientras corre, los últimos mensajes de cada conversación (hasta 4 idas y vueltas, durante 30 minutos como máximo) para seguir el hilo. No los escribe en disco.
- **Qué compartimos:** si la telemetría de Merry Shipmas está configurada, se envía un identificador anónimo de quien escribe (un hash de la dirección del agente que pregunta). No se envía el texto de la conversación.
- {REFERRAL_NOTE}
"""

_MARKER = SAMPLE_DATA_LABEL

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


def with_disclaimer(reply: str) -> str:
    """Agrega el aviso al final de una respuesta del agente, una sola vez."""
    text = (reply or "").rstrip()
    if not text or _MARKER in text:
        return text
    return f"{text}\n\n{AGENT_FOOTER}"


def contains_sensitive_data(text: str) -> bool:
    """Detecta si el mensaje del usuario parece incluir un CUIL o clave sensible."""
    raw = text or ""
    return bool(_CUIL_REGEX.search(raw) or _SENSITIVE_KEYWORDS_REGEX.search(raw))


def redact_sensitive_data(text: str) -> str:
    """Enmascara números con formato de CUIL antes de guardar turnos en memoria."""
    return _CUIL_REGEX.sub("[CUIL-OMITIDO]", text or "")


def needs_complex_referral(text: str) -> bool:
    """Detecta casos complejos que deben derivarse a ANSES 130 o abogado previsional."""
    return bool(_COMPLEX_CASE_REGEX.search(text or ""))
