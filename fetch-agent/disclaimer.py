"""Aviso legal y de privacidad de Dr Anselmo, en un solo lugar.

Todas las respuestas del agente pasan por `with_disclaimer()` en `agent.py`.
La demo del navegador y el README usan los mismos textos. Si cambia el aviso,
se cambia acá.
"""

from __future__ import annotations

# Etiqueta visible mientras las reglas sean simuladas o no estén verificadas contra ANSES.
SAMPLE_DATA_LABEL = "Datos de ejemplo (simulados, sin verificar contra ANSES)"

# Texto corto para el agente y para el pie de cada respuesta.
DISCLAIMER_SHORT = (
    "Dr Anselmo te da una orientación inicial sobre jubilación en Argentina. "
    "No es asesoramiento legal ni previsional, y no reemplaza a ANSES ni a un abogado previsional. "
    "Los requisitos y montos pueden cambiar: confirmalos siempre en https://www.anses.gob.ar."
)

# Privacidad: qué pide y qué no pide el agente.
PRIVACY_NOTE = (
    "Privacidad: Dr Anselmo nunca te va a pedir la clave de la Seguridad Social, tu CUIL completo "
    "ni fotos del DNI. Solo necesita tu edad, tu sexo registrado, tus años de aportes aproximados "
    "y tu situación."
)

# Derivación para casos complejos.
REFERRAL_NOTE = (
    "Si tu caso es complejo (régimen especial, invalidez o un juicio), consultá a ANSES "
    "llamando al 130 o a un abogado previsional."
)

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


def with_disclaimer(reply: str) -> str:
    """Agrega el aviso al final de una respuesta del agente, una sola vez."""
    text = (reply or "").rstrip()
    if not text or _MARKER in text:
        return text
    return f"{text}\n\n{AGENT_FOOTER}"
