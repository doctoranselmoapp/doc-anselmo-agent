"""Especialista Dr Anselmo: arma la respuesta estructurada (voseo rioplatense).

Pipeline determinístico (sin IA): texto -> perfil -> motor de reglas (Res. ANSES
327/2026, Ley 24.241) -> búsqueda en la base de conocimiento -> respuesta con
veredicto, lo que falta, estrategias, documentos, próximo paso y fuentes.
`llm_summary_*` es un extra opcional que nunca cambia los números.
"""

from __future__ import annotations

import os
import re
from typing import Any

import anselmo_kb
from anselmo_engine import (
    describe_profile,
    evaluate,
    extract_profile,
    normalize_text,
    num,
    pesos,
    validate_profile,
)

APP_URL = os.getenv("ANSELMO_APP_URL", "https://dr-anselmo.apps.grok.bot").rstrip("/")
CONTINUE_URL = f"{APP_URL}/contratar"
TOOL_NAME = "anselmo_rules_engine"
EXAMPLE_PROMPT = "Soy mujer, tengo 61 años, 27 años de aportes y 2 hijos: ¿me puedo jubilar?"
CORE_FIELDS = ("sexo", "edad", "anios_aportes")
PROFILE_FIELDS = CORE_FIELDS + ("hijos", "provincia", "sigue_trabajando")

_ESTADO_ICON = {"cumple": "✅", "falta_edad": "⏳", "faltan_aportes": "⏳", "faltan_edad_y_aportes": "⏳"}

_DETAIL_RE = re.compile(
    r"\b(detalle|detalles|detallad[oa]|paso a paso|documentos?|papeles|formularios?|qu[eé]\s+llevar|"
    r"requisitos?\s+completos?|informe\s+completo|desglose|todo\s+completo)\b",
    re.IGNORECASE,
)
_COMPLEX_TOPIC_RE = re.compile(
    r"\b(docente|docentes|insalubre|insalubres|diferencial|diferenciales|r[eé]gimen\s+especial|"
    r"reg[ií]menes\s+especiales|invalidez|discapacidad|juicio|reajuste|amparo|fallecimiento|viudez|"
    r"servicio\s+dom[eé]stico|casas\s+particulares|fuerzas\s+armadas|polic[ií]a|magistrado)\b",
    re.IGNORECASE,
)
_MORATORIA_TOPIC_RE = re.compile(
    r"\b(moratoria|27\.?705|24\.?476|comprar\s+a[nñ]os|plan\s+de\s+pagos?)\b",
    re.IGNORECASE,
)
_PUAM_TOPIC_RE = re.compile(
    r"\b(puam|pensi[oó]n\s+universal|sin\s+aportes|no\s+tuvo\s+aportes|nunca\s+tuvo\s+aportes|casi\s+no\s+tengo\s+aportes)\b",
    re.IGNORECASE,
)
_HISTORIA_TOPIC_RE = re.compile(
    r"\b(historia\s+laboral|mi\s+anses|cu[aá]ntos\s+(?:a[nñ]os\s+de\s+)?aportes|no\s+me\s+aparecen|"
    r"d[oó]nde\s+(?:veo|consulto|me\s+fijo)|c[oó]mo\s+(?:veo|consulto|me\s+fijo))\b",
    re.IGNORECASE,
)
_GREETING_RE = re.compile(
    r"^(?:hola|buen\s+d[ií]a|buenas(?:\s+tardes|\s+noches)?|che|qu[eé]\s+tal|c[oó]mo\s+est[aá]s)\b",
    re.IGNORECASE,
)


def wants_detail(user_text: str) -> bool:
    """Detecta si la persona pidió el desglose completo, paso a paso o documentos."""
    return bool(_DETAIL_RE.search(user_text or ""))


def _topic_reply_without_full_profile(
    user_text: str,
    profile: dict[str, Any],
    ev: dict[str, Any],
    sources: list[dict[str, str]],
) -> str | None:
    """Responde directo en voseo (<= 70 palabras) a dudas puntuales sin pedir un cuestionario antes."""
    text = (user_text or "").strip()
    montos = ev["montos"]
    norma = montos["norma"]

    if _COMPLEX_TOPIC_RE.search(text):
        if re.search(r"\bdocentes?\b", text, re.IGNORECASE):
            return (
                "Los docentes tienen regímenes especiales (Ley 24.016: 57 años mujeres y 60 varones, "
                "con 25 años de servicios, al menos 10 frente a alumnos) y cada provincia puede tener su propia caja. "
                "Confirmá tu caso en ANSES (130) o con un abogado previsional. "
                "Fuente: https://servicios.infoleg.gob.ar/infoleginternet/anexos/0-4999/415/norma.htm"
            )
        return (
            "Ese caso entra en regímenes especiales, invalidez o reclamos que requieren revisar tu historia laboral en detalle. "
            "Consultalo directo en ANSES llamando al 130 o con un abogado previsional. "
            "Fuente: https://www.anses.gob.ar"
        )

    if _MORATORIA_TOPIC_RE.search(text):
        return (
            "La moratoria de la Ley 27.705 cerró el 23/03/2025 y ya no se puede usar. "
            "Hoy sigue vigente la Moratoria de la Ley 24.476 para regularizar períodos hasta 09/1993, "
            "sujeta a evaluación socioeconómica de ANSES. "
            "Si me pasás tu edad, sexo y aportes estimo tu caso. Fuente: https://www.anses.gob.ar"
        )

    if _PUAM_TOPIC_RE.search(text):
        return (
            f"La PUAM es para personas de 65 años o más sin aportes suficientes: equivale al 80% de la mínima "
            f"({pesos(montos['puam'])}, {norma}). Requiere evaluación socioeconómica, no deja pensión y es "
            f"incompatible con trabajar (salvo monotributo social). "
            f"Fuente: https://www.argentina.gob.ar/servicio/tramitar-la-pension-universal-para-el-adulto-mayor"
        )

    if _HISTORIA_TOPIC_RE.search(text):
        return (
            "Podés ver tus aportes gratis en Mi ANSES (https://www.anses.gob.ar/mi-anses): entrás con tu CUIL "
            "y tu propia Clave de la Seguridad Social y vas a Trabajo > Consultar Historia Laboral. "
            "Si faltan años, juntá recibos o certificaciones y sacá turno en ANSES."
        )

    if _GREETING_RE.search(text) and not profile:
        return (
            "¡Hola! Soy Dr Anselmo y te ayudo a ver si ya te podés jubilar en Argentina. "
            "Contame tu edad, tu sexo registrado y tus años aproximados de aportes. "
            f"Como referencia, el haber mínimo vigente es {pesos(montos['haberMinimo'])} ({norma}, https://www.anses.gob.ar)."
        )

    return None


def _short_missing_label(profile: dict[str, Any]) -> str:
    missing: list[str] = []
    if profile.get("sexo") not in ("mujer", "varon"):
        missing.append("tu sexo registrado (60 mujeres / 65 varones)" if profile.get("sexo") != "x" else "confirmar la edad mínima para DNI X en ANSES")
    if profile.get("edad") is None:
        missing.append("tu edad")
    if profile.get("anios_aportes") is None:
        missing.append("tus años aproximados de aportes")
    return ", ".join(missing)


def _concise_evaluation_text(
    p: dict[str, Any],
    ev: dict[str, Any],
    estrategias: list[dict[str, str]],
    sources: list[dict[str, str]],
    veredicto: str,
) -> str:
    """Respuesta humana y directa en voseo rioplatense (cuerpo <= 85 palabras para total <= 180)."""
    montos = ev["montos"]
    norma = montos["norma"]
    comp = ev["compensacion_anios"] or 0
    norma_urls = [f["url"] for f in ev["fuentes"]]
    primary_url = (
        next((u for u in norma_urls if "argentina.gob.ar" in u), None)
        or (norma_urls[0] if norma_urls else None)
        or (sources[0]["url"] if sources else "https://www.anses.gob.ar")
    )
    caso = describe_profile(p)

    if ev["estado"] == "cumple":
        comp_txt = f" (con +{num(comp)} año(s) de compensación 2x1 por exceso de edad)" if comp else ""
        return (
            f"**{veredicto}** Con tu perfil ({caso}){comp_txt}, ya podés iniciar el trámite de jubilación ordinaria (Ley 24.241). "
            f"Bajá tu historia laboral en Mi ANSES y sacá turno gratis en ANSES; si querés el paso a paso y los papeles, pedime «detalle». "
            f"Mínimo vigente: {pesos(montos['haberMinimo'])} ({norma}). Fuente: {primary_url} · {CONTINUE_URL}"
        )

    if ev["estado"] == "falta_edad":
        especial = ""
        if ev["regimenes_especiales"]:
            r = ev["regimenes_especiales"][0]
            especial = f" Revisá también {r['nombre']} ({r['requisitos']})."
        return (
            f"**{veredicto}** Para tu caso ({caso}), ya tenés los aportes pero te falta {num(ev['faltan_anios_edad'])} año(s) de edad "
            f"(mínima {ev['edad_minima']}, Ley 24.241).{especial} Conviene revisar tu historia laboral en Mi ANSES 1 o 2 años antes. "
            f"Pedime «paso a paso» para ver los papeles. Mínimo ({norma}): {pesos(montos['haberMinimo'])}. Fuente: {primary_url} · {CONTINUE_URL}"
        )

    faltas: list[str] = []
    if ev["faltan_anios_edad"]:
        faltas.append(f"{num(ev['faltan_anios_edad'])} año(s) de edad")
    if ev["faltan_anios_aportes"]:
        faltas.append(f"unos {num(ev['faltan_anios_aportes'])} año(s) de aportes")
    falta_txt = " y ".join(faltas)

    alt_bits: list[str] = []
    alt_ids = {s["id"] for s in estrategias}
    if "tareas_de_cuidado" in alt_ids or "tareas_de_cuidado_consulta" in alt_ids:
        alt_bits.append("Tareas de cuidado (1 año por hijo)")
    if "moratoria_24476" in alt_ids:
        alt_bits.append("Moratoria de la Ley 24.476")
    if "puam" in alt_ids:
        puam_extra = ", incompatible con seguir trabajando" if p.get("sigue_trabajando") == "si" else ""
        alt_bits.append(f"PUAM (80% de la mínima, {pesos(montos['puam'])}{puam_extra})")
    for r in ev["regimenes_especiales"][:1]:
        alt_bits.append(f"{r['nombre']} ({r['requisitos']})")
    if any("caja provincial" in w.lower() for w in ev["advertencias"]):
        alt_bits.append("verificá tu caja provincial")
    if not alt_bits:
        alt_bits.append("seguir aportando y revisar tu historia laboral en Mi ANSES")

    falta_verb = "te faltan" if (ev["faltan_anios_aportes"] or (ev["faltan_anios_edad"] or 0) > 1) else "te falta"
    alts_line = "Alternativas: " + "; ".join(alt_bits[:4]) + "."
    return (
        f"**{veredicto}** Para tu caso ({caso}), {falta_verb} {falta_txt} (Ley 24.241). "
        f"{alts_line} Pedime «paso a paso» si querés el listado de papeles. "
        f"Referencia ({norma}): mínimo {pesos(montos['haberMinimo'])}. Fuente: {primary_url} · {CONTINUE_URL}"
    )


def merge_profile(prior: dict[str, Any] | None, new: dict[str, Any]) -> dict[str, Any]:
    """Un mensaje con los 3 datos base es un caso nuevo; si no, completa/cambia el perfil anterior."""
    new = {k: v for k, v in new.items() if v is not None and v != []}
    if not prior or all(f in new for f in CORE_FIELDS):
        return dict(new)
    merged = dict(prior)
    merged.pop("_edad_invalida", None)
    for k, v in new.items():
        merged[k] = sorted(set(merged.get(k, [])) | set(v)) if k == "actividades" else v
    return merged


def _ask_for_data_text(profile: dict[str, Any], ev: dict[str, Any]) -> str:
    known = describe_profile(profile)
    lines = []
    if known:
        lines.append(f"Hasta ahora tengo: {known}.")
    lines.append("Para decirte si te podés jubilar necesito: " + "; ".join(ev["datos_faltantes"]) + ".")
    lines.append(f"Ejemplo: _{EXAMPLE_PROMPT}_")
    return "\n".join(lines)


def _documents(profile: dict[str, Any], ev: dict[str, Any]) -> list[str]:
    docs = [
        "DNI y tu CUIL (la Clave de la Seguridad Social la creás vos en Mi ANSES: no se la des a nadie).",
        "Historia laboral bajada de Mi ANSES (Trabajo > Consultar Historia Laboral).",
        "Formulario PS 6.18 (Solicitud de prestaciones previsionales) y turno en ANSES (el trámite es gratis).",
    ]
    acts = set(profile.get("actividades") or [])
    if (ev["faltan_anios_aportes"] or 0) > 0:
        docs.append("Certificaciones de servicios de tus empleadores, recibos de sueldo o telegramas si faltan años en la historia laboral.")
    if acts & {"autonomo", "monotributo"}:
        docs.append("Comprobantes de pago de autónomo/monotributo (SICAM, con clave fiscal de ARCA).")
    if ev["tareas_de_cuidado"]:
        docs.append("Partidas de nacimiento de tus hijos (CUD si hay hijo con discapacidad, sentencia si hubo adopción) para tareas de cuidado.")
    if ev["regimenes_especiales"] or acts & {"empleado_publico_provincial", "empleado_publico_municipal"} or any(a.startswith("profesional_") for a in acts):
        docs.append("Certificación de servicios específica de tu actividad o de tu caja (docente, provincial, profesional).")
    return docs


def _extra_strategies(profile: dict[str, Any], ev: dict[str, Any]) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    acts = set(profile.get("actividades") or [])
    edad = profile.get("edad")
    faltan = ev["faltan_anios_aportes"] or 0
    if faltan > 0 and ev["estado"] != "datos_insuficientes":
        out.append({"id": "seguir_aportando", "titulo": "Seguir aportando hasta completar los años",
                    "detalle": f"Te faltarían unos {num(faltan)} año(s): seguir con aportes (dependencia, autónomo o monotributo) es una vía directa."})
    if faltan > 0 and acts & {"autonomo", "monotributo"}:
        out.append({"id": "revisar_baches", "titulo": "Revisar meses sin pagar como autónomo/monotributista",
                    "detalle": "Solo cuentan los meses pagados. Las deudas de autónomos posteriores a 1993 se regularizan con ARCA (planes de pago vigentes: a verificar)."})
    if profile.get("sexo") == "mujer" and profile.get("hijos") is None and (edad or 0) >= 60 and faltan > 0:
        out.append({"id": "tareas_de_cuidado_consulta", "titulo": "Tareas de cuidado (si tuviste hijos)",
                    "detalle": "Se reconoce 1 año de aportes por hijo (2 si fue adoptado, +1 si tiene discapacidad, +2 si cobraste la AUH al menos 12 meses). Contame cuántos hijos tuviste y lo calculo."})
    if edad is not None and edad >= 70 and ev["estado"] != "cumple":
        out.append({"id": "edad_avanzada", "titulo": "Jubilación por edad avanzada (art. 34 bis)",
                    "detalle": "A los 70 o más, con 10 años de aportes y al menos 5 en los 8 años anteriores al cese. A verificar tu caso en ANSES."})
    if acts & {"empleado_publico_provincial", "empleado_publico_municipal"} or any(a.startswith("profesional_") for a in acts) or (
        "docente" in acts and profile.get("provincia") not in (None, "Ciudad Autónoma de Buenos Aires")
    ):
        out.append({"id": "reciprocidad", "titulo": "Sumar años de distintas cajas (reciprocidad)",
                    "detalle": "Los años en ANSES y en una caja provincial o profesional se pueden sumar; se elige la caja otorgante según dónde tengas más años y te convenga el haber."})
    if "aportes_exterior" in acts:
        out.append({"id": "convenio_internacional", "titulo": "Convenio internacional",
                    "detalle": "Si trabajaste en un país con convenio con Argentina (por ejemplo España o Italia), los años de ambos países se suman."})
    return out


def _next_step(ev: dict[str, Any]) -> str:
    estado = ev["estado"]
    if estado == "cumple":
        return "Ya podés iniciar el trámite: bajá tu historia laboral en Mi ANSES, confirmá que los años coinciden, sacá turno en ANSES y presentá el PS 6.18 con tus papeles. No pagues gestores: es gratis."
    if estado == "falta_edad":
        return f"Todavía no corresponde iniciar el trámite (faltan {num(ev['faltan_anios_edad'])} año(s) de edad). Mientras tanto, revisá la historia laboral y juntá certificaciones: conviene empezar 1 o 2 años antes."
    if estado in ("faltan_aportes", "faltan_edad_y_aportes"):
        return "Bajá la historia laboral de Mi ANSES para confirmar cuántos años tenés realmente y elegí la alternativa que mejor te cierra (arriba). Si hay dudas, ANSES 130 o un abogado previsionalista."
    return "Pasame los datos que faltan (ver ejemplo) y te armo el análisis completo."


def _kb_lookup(user_text: str, profile: dict[str, Any], ev: dict[str, Any]) -> list[dict[str, Any]]:
    """Consultas dirigidas a la base de conocimiento según el perfil y el resultado del motor."""
    acts = profile.get("actividades", [])
    prov = profile.get("provincia")
    queries: list[tuple[str, int]] = [(user_text, 2)]
    if acts:
        queries.append((" ".join(a.replace("_", " ") for a in acts) + " " + (prov or "") + " requisitos jubilacion", 2))
    ids = {a["id"] for a in ev["alternativas"]}
    if "tareas_de_cuidado" in ids or ev["tareas_de_cuidado"]:
        queries.append(("tareas de cuidado hijos reconocimiento de aportes", 1))
    if "moratoria_24476" in ids:
        queries.append(("moratoria ley 24476 regularizar aportes", 1))
    if "puam" in ids:
        queries.append(("puam pension universal adulto mayor", 1))
    if ev["estado"] == "cumple":
        queries.append(("como iniciar jubilacion tramite anses turno", 1))
    hits: list[dict[str, Any]] = []
    for q, n in queries:
        added = 0
        for h in anselmo_kb.search(q, aplica_a=acts, provincia=prov, limit=n + 3):
            if added >= n or len(hits) >= 5:
                break
            if any(x["id"] == h["id"] or (x["doc_id"] == h["doc_id"] and x["seccion"] == h["seccion"]) for x in hits):
                continue
            hits.append(h)
            added += 1
    return hits


def analyze_text(user_text: str, prior_profile: dict[str, Any] | None = None) -> dict[str, Any]:
    """Herramienta real: motor de reglas + base de conocimiento. Determinístico y sin red."""
    extracted = extract_profile(user_text)
    profile = merge_profile(prior_profile, extracted)
    error = validate_profile(profile)
    base: dict[str, Any] = {
        "tool": TOOL_NAME,
        "profile": {k: v for k, v in profile.items() if not k.startswith("_")},
        "continue_url": CONTINUE_URL,
        "example_prompt": EXAMPLE_PROMPT,
    }
    if error:
        return {**base, "ok": False, "status": "invalid_input", "error": error, "evaluation": None, "sources": [], "kb_hits": [],
                "text": f"{error}\nEjemplo: _{EXAMPLE_PROMPT}_"}

    ev = evaluate(profile)
    base["evaluation"] = ev
    kb_hits = _kb_lookup(user_text, profile, ev)
    base["kb_hits"] = [{"id": h["id"], "titulo": h["titulo"], "seccion": h["seccion"], "score": h["score"]} for h in kb_hits]
    montos = ev["montos"]
    montos_line = (
        f"**Montos vigentes ({montos['vigencia']}, {montos['norma']}):** haber mínimo {pesos(montos['haberMinimo'])} · "
        f"haber máximo {pesos(montos['haberMaximo'])} · PBU {pesos(montos['pbu'])} · PUAM {pesos(montos['puam'])}."
    )
    normas = [{"titulo": f["titulo"], "url": f["url"]} for f in ev["fuentes"][:4]]
    kb_sources = [{"titulo": f"{anselmo_kb.short_title(h['titulo'])} · {h['seccion'][:60]}", "url": h["fuentes"][0]} for h in kb_hits if h["fuentes"]]
    sources: list[dict[str, str]] = []
    for s in kb_sources + normas:
        if not any(x["url"] == s["url"] for x in sources):
            sources.append(s)
    sources = sources[:7]
    detailed = wants_detail(user_text)

    if ev["estado"] == "datos_insuficientes":
        if not detailed:
            topic_text = _topic_reply_without_full_profile(user_text, profile, ev, sources)
            if topic_text:
                return {**base, "ok": True, "status": "needs_info", "sources": sources, "documents": [], "strategies": [], "text": topic_text}
            known = describe_profile(profile)
            prefix = f"Hasta ahora tengo: {known}. " if known else ""
            short_missing = _short_missing_label(profile)
            concise_ask = (
                f"{prefix}Para decirte si te podés jubilar me falta: {short_missing}. "
                f"Ejemplo: _{EXAMPLE_PROMPT}_. "
                f"Referencia ({montos['norma']}): mínimo {pesos(montos['haberMinimo'])} (https://www.anses.gob.ar)."
            )
            return {**base, "ok": True, "status": "needs_info", "sources": sources, "documents": [], "strategies": [], "text": concise_ask}

        lines = ["### Dr Anselmo: necesito unos datos", "", _ask_for_data_text(profile, ev)]
        if kb_hits:
            first = re.sub(r"\s+", " ", kb_hits[0]["texto"].replace("**", "").replace("- ", "")).strip()[:320].rsplit(" ", 1)[0]
            lines += ["", f"**Mientras tanto, de la base de conocimiento ({anselmo_kb.short_title(kb_hits[0]['titulo'])} · {kb_hits[0]['seccion'][:60]}):** {first}…"]
        lines += ["", montos_line, "", "**Fuentes:**", *[f"- {s['titulo']}: {s['url']}" for s in sources[:4]], "", f"Seguí tu caso con Anselmo: {CONTINUE_URL}"]
        return {**base, "ok": True, "status": "needs_info", "sources": sources, "documents": [], "strategies": [], "text": "\n".join(lines)}

    p = profile
    edad_ok = ev["faltan_anios_edad"] == 0
    comp = ev["compensacion_anios"] or 0
    estrategias = [{"id": a["id"], "titulo": a["titulo"], "detalle": a["detalle"]} for a in ev["alternativas"]]
    for r in ev["regimenes_especiales"]:
        edad_txt = "ya cumplís la edad" if r["cumple_edad"] else ("todavía no cumplís la edad" if r["cumple_edad"] is False else "edad a confirmar")
        estrategias.append({"id": r["id"], "titulo": f"Régimen especial: {r['nombre']}", "detalle": f"{r['requisitos']} {edad_txt.capitalize()}. {r['nota']}"})
    estrategias += _extra_strategies(p, ev)
    docs = _documents(p, ev)
    nxt = _next_step(ev)
    icon = _ESTADO_ICON.get(ev["estado"], "ℹ️")
    veredicto = "Sí." if ev["estado"] == "cumple" else "Todavía no."
    status = "completed" if (ev["estado"] == "cumple" or not estrategias) else "completed_with_alternate"

    if not detailed:
        concise_text = _concise_evaluation_text(p, ev, estrategias, sources, veredicto)
        return {**base, "ok": True, "status": status, "veredicto": veredicto, "strategies": estrategias, "documents": docs,
                "next_step": nxt, "sources": sources, "text": concise_text}

    lines = [
        "### Dr Anselmo: tu evaluación previsional (régimen general, Ley 24.241)",
        "",
        f"**Tu caso:** {describe_profile(p)}",
        "",
        f"**1. ¿Te podés jubilar?** {icon} **{veredicto}** {ev['resumen']}",
        f"- Edad: {p['edad']} (mínima {ev['edad_minima']}) {'✔' if edad_ok else '✘'}",
        f"- Aportes: {num(p['anios_aportes'])} de {ev['aportes_requeridos']}"
        + (f" (+{num(comp)} por compensación: cada 2 años de edad de más suman 1 de aportes)" if comp else "")
        + f" {'✔' if (ev['faltan_anios_aportes'] or 0) == 0 else '✘'}",
    ]
    lines += ["", "**2. Qué te falta**"]
    falta = []
    if ev["faltan_anios_edad"]:
        falta.append(f"{num(ev['faltan_anios_edad'])} año(s) de edad")
    if ev["faltan_anios_aportes"]:
        falta.append(f"unos {num(ev['faltan_anios_aportes'])} año(s) de aportes")
    lines.append("- " + (" y ".join(falta) if falta else "Nada: cumplís edad y aportes (confirmalo con tu historia laboral)."))
    lines += ["", "**3. Mejores estrategias y alternativas**"]
    if estrategias:
        lines += [f"- **{s['titulo']}:** {s['detalle']}" for s in estrategias[:5]]
    else:
        lines.append("- No hace falta una alternativa: el régimen general te alcanza. Tu jubilación se calcula con tu historia laboral (ANSES).")
    lines += ["", "**4. Documentos para llevar**", *[f"- {d}" for d in docs[:6]]]
    lines += ["", f"**5. Próximo paso:** {nxt}"]
    if ev["advertencias"]:
        lines += ["", "**Ojo:** " + " ".join(ev["advertencias"][:2])]
    lines += ["", montos_line]
    lines += ["", "**Fuentes (base de conocimiento de Anselmo y normas):**", *[f"- {s['titulo']}: {s['url']}" for s in sources[:6]]]
    lines += ["", f"👉 Seguí tu caso con Anselmo (chat con especialista): {CONTINUE_URL}"]
    return {**base, "ok": True, "status": status, "veredicto": veredicto, "strategies": estrategias, "documents": docs,
            "next_step": nxt, "sources": sources, "text": "\n".join(lines)}


# --------------------------------------------------------------------------
# Resumen opcional con LLM (no cambia números: se descarta si inventa cifras)
# --------------------------------------------------------------------------

LLM_SYSTEM_PROMPT = (
    "Sos Dr Anselmo, especialista en jubilaciones de Argentina. Hablá en español rioplatense (voseo), cálido y directo. "
    "Empezá por la respuesta concreta, usá frases cortas (una idea por oración), sin títulos ni listas, y nunca uses «usted» ni «puedes». "
    "Te paso el resultado acotado de un motor de reglas determinístico: resumilo en 2 oraciones claras y decí cuál es el mejor camino. "
    "Usá SOLO los datos que te paso: no inventes números, montos, normas ni plazos."
)


def llm_context(result: dict[str, Any]) -> str:
    ev = result["evaluation"]
    parts = [f"Persona: {describe_profile(result['profile'])}", f"Veredicto: {result.get('veredicto', '')} {ev['resumen']}"]
    parts += [f"Opción: {s['titulo']}: {s['detalle']}" for s in result.get("strategies", [])[:2]]
    parts.append(f"Próximo paso: {result.get('next_step', '')}")
    return "\n".join(parts)


def numbers_are_grounded(llm_text: str, context: str) -> bool:
    """Todo número que aparezca en el resumen del LLM tiene que estar en el contexto."""
    ctx = set(re.findall(r"\d+(?:[.,]\d+)*", context))
    return all(n in ctx for n in re.findall(r"\d+(?:[.,]\d+)*", llm_text))


def attach_summary(result: dict[str, Any], llm_text: str) -> dict[str, Any]:
    clean = re.sub(r"\s+", " ", llm_text).strip()
    marker = "**1. ¿Te podés jubilar?**"
    block = f"> **En palabras simples:** {clean}\n"
    text = result["text"]
    if marker in text:
        updated = text.replace(marker, block + "\n" + marker, 1)
    else:
        updated = f"{block}\n{text}"
    result = dict(result, text=updated, llm_summary=clean)
    return result
