"""Motor de reglas determinístico de Dr Anselmo (puerto a Python de landing/lib/rules/engine.ts).

Mismos montos y reglas que la app: Res. ANSES 327/2026, régimen general de la
Ley 24.241 (60 mujeres / 65 varones + 30 años de aportes), compensación 2 años
de edad por 1 de aportes, tareas de cuidado, moratoria Ley 24.476, PUAM y
regímenes especiales. Los datos salen de data/anselmo_rules.json. No usa IA.
También porta `extraerDatosDelTexto` (landing/lib/consulta.ts) para leer una
consulta en texto libre.
"""

from __future__ import annotations

import re
import unicodedata
from typing import Any

from anselmo_data import load_json

MIN_AGE = 18
MAX_AGE = 100


def rules() -> dict[str, Any]:
    return load_json("anselmo_rules.json")


def normalize_text(value: str) -> str:
    """Minúsculas y sin acentos (igual que normalizeText de la app)."""
    decomposed = unicodedata.normalize("NFD", (value or "").lower())
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def round1(n: float) -> float:
    return int(n * 10 + 0.5) / 10 if n >= 0 else -int(-n * 10 + 0.5) / 10


def num(n: float) -> str:
    """Número para texto en español (coma decimal, sin ceros de más)."""
    return (str(int(n)) if float(n).is_integer() else str(round1(n))).replace(".", ",")


def pesos(n: float) -> str:
    """Formato es-AR: $ 363.037,36"""
    s = f"{n:,.2f}"
    return "$ " + s.replace(",", "#").replace(".", ",").replace("#", ".")


# --------------------------------------------------------------------------
# Lectura de texto libre
# --------------------------------------------------------------------------

_ACTIVIDADES: list[tuple[str, str]] = [
    (r"docente universitari|profesor universitari", "docente_universitario"),
    (r"docente|maestr[oa]|profesor|frente a (curso|alumnos|grado)", "docente"),
    (r"investigador|conicet", "investigador"),
    (r"rural|agrari|campo|peon", "trabajador_rural"),
    (r"casas particulares|empleada domestica|servicio domestico", "casas_particulares"),
    (r"monotribut", "monotributo"),
    (r"autonom", "autonomo"),
    (r"policia|militar|gendarm|prefectura|fuerzas", "fuerzas_seguridad"),
    (r"municipal|municipio", "empleado_publico_municipal"),
    (r"abogad", "profesional_abogado"),
    (r"escriban", "profesional_escribano"),
    (r"medic[oa]\b", "profesional_medico"),
    (r"ingenier|arquitect", "profesional_ingeniero_arquitecto"),
    (r"contador", "profesional_contador"),
    (r"exterior|otro pais|espana|italia", "aportes_exterior"),
]

_ACTIVIDAD_LABEL = {
    "docente": "docente",
    "docente_universitario": "docente universitario/a",
    "investigador": "investigador/a",
    "trabajador_rural": "trabajador/a rural",
    "casas_particulares": "casas particulares",
    "monotributo": "monotributista",
    "autonomo": "autónomo/a",
    "fuerzas_seguridad": "fuerzas armadas o de seguridad",
    "empleado_publico_municipal": "empleado/a municipal",
    "empleado_publico_provincial": "empleado/a provincial",
    "profesional_abogado": "abogado/a",
    "profesional_escribano": "escribano/a",
    "profesional_medico": "médico/a",
    "profesional_ingeniero_arquitecto": "ingeniero/a o arquitecto/a",
    "profesional_contador": "contador/a",
    "aportes_exterior": "aportes en el exterior",
}

_PROVINCIAS_EXTRA = [
    "Catamarca", "Chaco", "Chubut", "Corrientes", "Entre Ríos", "Formosa", "Jujuy", "La Pampa",
    "La Rioja", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis", "Santa Cruz",
    "Tierra del Fuego", "Tucumán", "Santiago del Estero",
]
_PROVINCIAS: list[tuple[str, str]] = [
    (r"\b(pba|provincia de buenos aires|prov\.? (de )?bs\.? ?as)", "Buenos Aires"),
    (r"\b(caba|capital federal|ciudad de buenos aires)\b", "Ciudad Autónoma de Buenos Aires"),
    (r"cordoba", "Córdoba"),
    (r"santa fe|rosario", "Santa Fe"),
    (r"mendoza", "Mendoza"),
] + [(r"\b" + normalize_text(p) + r"\b", p) for p in _PROVINCIAS_EXTRA]

_APORTES_RE = re.compile(
    r"(\d{1,2})(?:\s+anos)?\s+(?:de\s+aportes?|aportad[oa]s?|de\s+servicios?|frente\s+a\s+\w+|en\s+\w+|como\s+\w+|trabajad[oa]s?)"
)
_APORTES_ALT = [
    re.compile(r"aport\w*\s+(?:durante\s+|por\s+|unos\s+|como\s+)?(\d{1,2})\s+anos"),
    re.compile(r"(?:trabaj|cotiz)\w*\s+(?:durante\s+|por\s+|unos\s+)?(\d{1,2})\s+anos"),
    re.compile(r"aportes?\s*(?:de|:)?\s*(\d{1,2})\b"),
]


def _read_age(t: str) -> tuple[int | None, bool]:
    """Devuelve (edad, fuera_de_rango). Acepta 'tengo 61 años', 'mujer de 61 años en PBA', '61 años de edad', 'edad: 61'."""
    not_aportes = r"(?!\s+(?:de\s+aporte|aportad|frente|como|trabaj|de\s+servicio|de\s+antiguedad|de\s+trabajo))"
    pats = [
        r"(?:tengo|tuviera|tuviese|cumplo|cumpla)\s+(\d{1,3})\s+anos" + not_aportes,
        r"\bedad\s*(?:de|es|:)?\s*(\d{1,3})\b",
        r"\b(\d{1,3})\s+anos\s+de\s+edad",
        r"\bde\s+(\d{1,3})\s+anos" + not_aportes,
        r"\bcon\s+(\d{1,3})\s+anos(?!\s+(?:de\s+aporte|aportad|frente|en\s|como|trabaj|de\s+servicio))",
        r"\b(\d{1,3})\s+anos\s*(?:,|\.|$|y\s+(?:tengo|soy))",
        r"\btengo\s+(\d{2,3})\b(?!\s*(?:hij|anos\s+(?:de\s+aporte|aportad|frente|como|trabaj|de\s+servicio|de\s+antiguedad|de\s+trabajo)|de\s+aporte|aport))",
        r"\b(\d{2,3})\s+anos\b" + not_aportes.replace("|de\\s+trabajo", "|de\\s+trabajo|en\\s|de\\s+cotiz"),
    ]
    for pat in pats:
        m = re.search(pat, t)
        if m:
            n = int(m.group(1))
            return (n, False) if MIN_AGE <= n <= MAX_AGE else (None, True)
    return None, False


def extract_profile(text: str) -> dict[str, Any]:
    """Extrae sexo, edad, años de aportes, hijos, actividades y provincia de un texto libre."""
    t = normalize_text(text)
    out: dict[str, Any] = {}
    if re.search(r"\b(mujer|senora|femenin[oa]|jubilada)\b", t):
        out["sexo"] = "mujer"
    elif re.search(r"\b(varon|hombre|senor|masculino)\b", t):
        out["sexo"] = "varon"

    edad, fuera = _read_age(t)
    if edad is not None:
        out["edad"] = edad
    if fuera:
        out["_edad_invalida"] = True

    total, found = 0, False
    for m in _APORTES_RE.finditer(t):
        n = int(m.group(1))
        if out.get("edad") is not None and n == out["edad"]:
            continue
        if 0 < n <= 50:
            total += n
            found = True
    if not found:
        for pat in _APORTES_ALT:
            m = pat.search(t)
            if m and 0 < int(m.group(1)) <= 60 and int(m.group(1)) != out.get("edad"):
                total, found = int(m.group(1)), True
                break
    if found:
        out["anios_aportes"] = min(total, 60)

    m = re.search(r"(\d{1,2})\s+hij[oa]s?", t)
    if m:
        out["hijos"] = int(m.group(1))
    elif re.search(r"\b(un|una)\s+hij[oa]\b", t):
        out["hijos"] = 1
    elif re.search(r"\bsin\s+hijos\b|\bno\s+tengo\s+hijos\b", t):
        out["hijos"] = 0

    acts = [aid for pat, aid in _ACTIVIDADES if re.search(pat, t)]
    if acts:
        out["actividades"] = acts
    for pat, prov in _PROVINCIAS:
        if re.search(pat, t):
            out["provincia"] = prov
            break
    if re.search(r"sigo (trabajando|laburando)|todavia trabajo|estoy trabajando", t):
        out["sigue_trabajando"] = "si"
    elif re.search(r"ya no trabajo|deje de trabajar|estoy desemplead|no estoy trabajando", t):
        out["sigue_trabajando"] = "no"
    return out


def validate_profile(profile: dict[str, Any]) -> str | None:
    """Mensaje de error (voseo) si los datos son imposibles; None si están bien."""
    if profile.get("_edad_invalida"):
        return f"Esa edad no parece válida: tiene que estar entre {MIN_AGE} y {MAX_AGE} años. Revisá ese dato."
    edad, aportes = profile.get("edad"), profile.get("anios_aportes")
    if edad is not None and aportes is not None and aportes > edad - 10:
        return (
            f"Con {edad} años no se pueden tener {num(aportes)} años de aportes. "
            "Revisá la edad o los años de aportes (se ven en Mi ANSES > Historia Laboral)."
        )
    return None


# --------------------------------------------------------------------------
# Motor
# --------------------------------------------------------------------------


def _add(lst: list[dict[str, str]], f: dict[str, str]) -> None:
    if not any(x["url"] == f["url"] for x in lst):
        lst.append(f)


def evaluate(profile: dict[str, Any]) -> dict[str, Any]:
    """Equivalente de evaluarRequisitosGenerales(). Claves en snake_case."""
    R = rules()
    F, M, REG, PUAM, MOR = R["fuentes"], R["montos"], R["regimen_general"], R["puam"], R["moratorias"]
    fuentes: list[dict[str, str]] = [F["ley24241"], F["tramiteDependencia"]]
    datos_faltantes: list[str] = []
    advertencias: list[str] = []
    alternativas: list[dict[str, Any]] = []

    sexo = profile.get("sexo") if profile.get("sexo") in ("mujer", "varon") else None
    edad = profile.get("edad")
    aportes = profile.get("anios_aportes")
    hijos = profile.get("hijos")
    if not sexo:
        datos_faltantes.append(
            'la edad mínima para quienes tienen "X" en el DNI no está cargada en el motor: hay que confirmarla en ANSES'
            if profile.get("sexo") == "x"
            else "sexo registrado en el DNI (la edad mínima cambia: 60 mujeres, 65 varones)"
        )
    if edad is None:
        datos_faltantes.append("edad")
    if aportes is None:
        datos_faltantes.append("años de aportes aproximados (se ven en Mi ANSES, Historia Laboral)")

    edad_minima = REG["edadMinima"][sexo] if sexo else None
    requeridos = REG["aniosAportes"]
    faltan_edad = compensacion = faltan_aportes = None
    estado = "datos_insuficientes"

    if edad_minima is not None and edad is not None:
        faltan_edad = max(0, edad_minima - edad)
        compensacion = round1(max(0, edad - edad_minima) / REG["compensacionEdadPorAporte"])
    if aportes is not None:
        faltan_aportes = round1(max(0, requeridos - aportes - (compensacion or 0)))
    if faltan_edad is not None and faltan_aportes is not None:
        if faltan_edad == 0 and faltan_aportes == 0:
            estado = "cumple"
        elif faltan_edad > 0 and faltan_aportes > 0:
            estado = "faltan_edad_y_aportes"
        elif faltan_edad > 0:
            estado = "falta_edad"
        else:
            estado = "faltan_aportes"

    tareas = None
    if sexo == "mujer" and hijos is not None and hijos > 0:
        aplica = (edad or 0) >= 60
        tareas = {
            "aplica": aplica,
            "anios_estimados": hijos,
            "nota": (
                "Estimación mínima: 1 año por hijo nacido con vida. Son 2 por hijo adoptado, +1 por hijo con discapacidad "
                "y +2 si cobraste la AUH al menos 12 meses. "
                + ("Se pide a partir de los 60 años." if aplica else "Se puede pedir recién a partir de los 60 años.")
            ),
        }
        _add(fuentes, F["tareasCuidado"])
        if aplica and faltan_aportes is not None and faltan_aportes > 0:
            restantes = round1(max(0, faltan_aportes - hijos))
            alternativas.append(
                {
                    "id": "tareas_de_cuidado",
                    "titulo": "Reconocimiento de aportes por tareas de cuidado",
                    "detalle": (
                        f"Con {hijos} hijo(s) te podrían reconocer al menos {hijos} año(s) de aportes. "
                        + (
                            "Con eso podrías cubrir lo que te falta (estimado)."
                            if restantes == 0
                            else f"Aun así te faltarían unos {num(restantes)} año(s) (estimado)."
                        )
                        + " Se puede combinar con la moratoria de la Ley 24.476."
                    ),
                    "fuente": F["tareasCuidado"],
                }
            )

    if faltan_edad == 0 and faltan_aportes is not None and faltan_aportes > 0:
        alternativas.append(
            {
                "id": "moratoria_24476",
                "titulo": "Moratoria de la Ley 24.476",
                "detalle": (
                    f"Permite regularizar períodos {MOR['ley24476']['periodos']}. ANSES evalúa si te sirve según tu historia laboral. "
                    f"La moratoria de la Ley 27.705 cerró el {MOR['ley27705']['cierre']} y ya no se puede usar."
                ),
                "fuente": F["moratorias"],
            }
        )
        _add(fuentes, F["moratorias"])
        _add(fuentes, F["res76"])

    if edad is not None and edad >= PUAM["edad"] and estado != "cumple":
        alternativas.append(
            {
                "id": "puam",
                "titulo": "Pensión Universal para el Adulto Mayor (PUAM)",
                "detalle": (
                    f"Desde los 65 años, si no te alcanzan los aportes. Es el {PUAM['porcentajeHaberMinimo']}% de la jubilación mínima "
                    f"({pesos(M['puam'])} en {M['vigencia']}). No deja pensión a tu pareja y es incompatible con trabajar "
                    "(salvo monotributo social). ANSES hace una evaluación socioeconómica."
                ),
                "fuente": F["puam"],
            }
        )
        _add(fuentes, F["puam"])
        _add(fuentes, F["puamTramite"])
        if profile.get("sigue_trabajando") == "si":
            advertencias.append("La PUAM es incompatible con seguir trabajando (salvo monotributo social).")

    acts = set(profile.get("actividades") or [])
    especiales: list[dict[str, Any]] = []
    for r in R["regimenes_especiales"]:
        if not any(a in acts for a in r["actividades"]):
            continue
        edad_min = r["edad"][sexo] if sexo else None
        especiales.append(
            {
                "id": r["id"],
                "nombre": r["nombre"],
                "requisitos": f"Edad: {r['edad']['mujer']} mujeres / {r['edad']['varon']} varones. {r['servicios']}.",
                "edad_minima": edad_min,
                "cumple_edad": (edad >= edad_min) if (edad_min is not None and edad is not None) else None,
                "nota": (
                    "Los años tienen que ser en esa actividad. El motor no sabe cuántos de tus años de aportes corresponden a ella: "
                    "confirmalo con tu certificación de servicios."
                ),
                "fuente": F["actividadesEspeciales"],
            }
        )
        _add(fuentes, F["actividadesEspeciales"])

    publico_local = bool(acts & {"empleado_publico_provincial", "empleado_publico_municipal"})
    docente_prov = "docente" in acts and profile.get("provincia") and profile["provincia"] != "Ciudad Autónoma de Buenos Aires"
    if publico_local or docente_prov:
        advertencias.append(
            "Si tus aportes fueron a una caja provincial o municipal, rigen las reglas de esa caja (el motor solo calcula ANSES). "
            "Si aportaste a varias cajas, el trámite se hace donde tengas más años de aportes."
        )
        _add(fuentes, F["comoIniciar"])
    if any(a.startswith("profesional_") for a in acts):
        advertencias.append(
            "Las cajas de profesionales (abogados, escribanos, médicos, ingenieros, contadores y otras) tienen requisitos propios "
            "que este motor no calcula. Consultá el reglamento de tu caja."
        )
    if "docente_universitario" in acts:
        advertencias.append("El régimen de docentes universitarios no está cargado en el motor: hay que confirmarlo con ANSES o con la universidad.")
    if "aportes_exterior" in acts:
        advertencias.append("El motor no evalúa aportes hechos en otros países. Consultá en ANSES si hay convenio con ese país.")
    if "fuerzas_seguridad" in acts:
        advertencias.append("Las fuerzas armadas y de seguridad suelen tener cajas propias: confirmá en tu caja de retiro qué norma te corresponde.")
    advertencias.append("El cálculo usa años enteros y es orientativo: ANSES calcula con fechas exactas.")

    if estado == "cumple":
        resumen = "Con los datos que diste, cumplirías la edad y los años de aportes del régimen general."
    elif estado == "falta_edad":
        resumen = f"Te faltarían {num(faltan_edad)} año(s) de edad; los aportes alcanzarían."
    elif estado == "faltan_aportes":
        resumen = f"Ya tenés la edad, pero te faltarían unos {num(faltan_aportes)} año(s) de aportes."
    elif estado == "faltan_edad_y_aportes":
        resumen = f"Te faltarían {num(faltan_edad)} año(s) de edad y unos {num(faltan_aportes)} año(s) de aportes."
    else:
        resumen = "Faltan datos para calcular: " + "; ".join(datos_faltantes) + "."
    _add(fuentes, F["comoIniciar"])

    return {
        "regimen": "general",
        "estado": estado,
        "resumen": resumen,
        "datos_faltantes": datos_faltantes,
        "edad_minima": edad_minima,
        "aportes_requeridos": requeridos,
        "faltan_anios_edad": faltan_edad,
        "compensacion_anios": compensacion,
        "faltan_anios_aportes": faltan_aportes,
        "tareas_de_cuidado": tareas,
        "alternativas": alternativas,
        "regimenes_especiales": especiales,
        "advertencias": advertencias,
        "montos": M,
        "fuentes": fuentes,
    }


def describe_profile(profile: dict[str, Any]) -> str:
    parts = []
    if profile.get("sexo"):
        parts.append({"mujer": "mujer", "varon": "varón"}.get(profile["sexo"], "sexo X"))
    if profile.get("edad") is not None:
        parts.append(f"{profile['edad']} años")
    if profile.get("anios_aportes") is not None:
        parts.append(f"{num(profile['anios_aportes'])} años de aportes")
    if profile.get("hijos"):
        parts.append(f"{profile['hijos']} hijo(s)")
    acts = [_ACTIVIDAD_LABEL[a] for a in profile.get("actividades", []) if a in _ACTIVIDAD_LABEL]
    if acts:
        parts.append(", ".join(acts))
    if profile.get("provincia"):
        parts.append(profile["provincia"])
    return ", ".join(parts)
