"""Tests offline de Dr Anselmo (sin red, sin claves): motor, tool call, ack, SLA, telemetría, secretos y bundle."""

from __future__ import annotations

import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
sys.path.insert(0, str(HERE))

# Nada de red ni claves reales durante los tests.
for _key in ("GROQ_API_KEY", "NEBIUS_API_KEY", "OPENAI_API_KEY", "MS_PROJECT_ID", "MS_INGEST_KEY"):
    os.environ.pop(_key, None)
os.environ["AGENT_SLA_SECONDS"] = "15"

import agent  # noqa: E402
import anselmo_kb  # noqa: E402
import fetch_users_ping  # noqa: E402
from anselmo_engine import evaluate, extract_profile, pesos, rules  # noqa: E402
from anselmo_specialist import CONTINUE_URL, analyze_text, numbers_are_grounded  # noqa: E402

try:
    import uagents_core.contrib.protocols.chat as chat_mod  # noqa: E402
except ImportError:  # pragma: no cover
    chat_mod = None

EXAMPLE = "Soy mujer, tengo 61 años, 27 años de aportes y 2 hijos: ¿me puedo jubilar?"


def run(coro):
    return asyncio.run(coro)


class EngineParityTests(unittest.TestCase):
    """Mismos casos que landing/tests/rules.test.ts (motor de la app)."""

    def test_cumple_y_falta_edad(self):
        self.assertEqual(evaluate({"sexo": "mujer", "edad": 60, "anios_aportes": 30})["estado"], "cumple")
        r = evaluate({"sexo": "varon", "edad": 64, "anios_aportes": 35})
        self.assertEqual((r["estado"], r["faltan_anios_edad"]), ("falta_edad", 1))

    def test_compensacion_2_por_1(self):
        r = evaluate({"sexo": "varon", "edad": 69, "anios_aportes": 28})
        self.assertEqual((r["compensacion_anios"], r["estado"]), (2, "cumple"))
        r2 = evaluate({"sexo": "mujer", "edad": 61, "anios_aportes": 27})
        self.assertEqual((r2["compensacion_anios"], r2["faltan_anios_aportes"], r2["estado"]), (0.5, 2.5, "faltan_aportes"))

    def test_puam_y_moratoria(self):
        r = evaluate({"sexo": "varon", "edad": 66, "anios_aportes": 10, "sigue_trabajando": "si"})
        puam = next(a for a in r["alternativas"] if a["id"] == "puam")
        self.assertIn("363.037,36", puam["detalle"])
        self.assertTrue(any("PUAM es incompatible" in w for w in r["advertencias"]))
        self.assertFalse(any(a["id"] == "puam" for a in evaluate({"sexo": "mujer", "edad": 64, "anios_aportes": 10})["alternativas"]))
        m = next(a for a in evaluate({"sexo": "mujer", "edad": 62, "anios_aportes": 20})["alternativas"] if a["id"] == "moratoria_24476")
        self.assertIn("27.705 cerró el 23/03/2025", m["detalle"])
        self.assertFalse(any(a["id"] == "moratoria_24476" for a in evaluate({"sexo": "mujer", "edad": 55, "anios_aportes": 20})["alternativas"]))

    def test_tareas_de_cuidado_regimen_especial_y_datos_faltantes(self):
        r = evaluate({"sexo": "mujer", "edad": 61, "anios_aportes": 27, "hijos": 2})
        self.assertEqual(r["tareas_de_cuidado"]["anios_estimados"], 2)
        self.assertTrue(any(a["id"] == "tareas_de_cuidado" for a in r["alternativas"]))
        self.assertIsNone(evaluate({"sexo": "varon", "edad": 66, "anios_aportes": 27, "hijos": 2})["tareas_de_cuidado"])
        d = evaluate({"sexo": "mujer", "edad": 61, "anios_aportes": 27, "actividades": ["docente"], "provincia": "Buenos Aires"})
        doc = next(e for e in d["regimenes_especiales"] if e["id"] == "docente")
        self.assertEqual((doc["edad_minima"], doc["cumple_edad"]), (57, True))
        self.assertTrue(any("caja provincial" in w for w in d["advertencias"]))
        self.assertEqual(evaluate({"edad": 60})["estado"], "datos_insuficientes")
        x = evaluate({"sexo": "x", "edad": 63, "anios_aportes": 30})
        self.assertEqual((x["estado"], x["edad_minima"]), ("datos_insuficientes", None))

    def test_montos_res_327_2026(self):
        m = rules()["montos"]
        self.assertEqual((m["haberMinimo"], m["haberMaximo"], m["pbu"], m["puam"]), (453796.7, 3053622.04, 207591.27, 363037.36))
        self.assertEqual(round(m["haberMinimo"] * 0.8, 2), m["puam"])
        self.assertEqual(pesos(363037.36), "$ 363.037,36")

    def test_extrae_datos_del_texto(self):
        d = extract_profile("Soy mujer de 61 años, docente en PBA con 22 años frente a curso y 5 en comercio. Tengo 2 hijos.")
        self.assertEqual((d["sexo"], d["edad"], d["anios_aportes"], d["hijos"], d["provincia"]), ("mujer", 61, 27, 2, "Buenos Aires"))
        self.assertIn("docente", d["actividades"])
        self.assertEqual(extract_profile("varón 66 años 10 años de aportes")["edad"], 66)

    def test_datos_del_agente_coinciden_con_data_ts(self):
        """La app es la fuente única: si cambia data.ts hay que correr tools/export_rules.mjs."""
        ts = REPO / "landing" / "lib" / "rules" / "data.ts"
        if not ts.exists():
            self.skipTest("landing/ no está en este checkout")
        src, m = ts.read_text(encoding="utf-8"), rules()["montos"]
        for key in ("haberMinimo", "haberMaximo", "pbu", "puam"):
            self.assertRegex(src, rf"{key}:\s*{re.escape(str(m[key]))}\b")
        for url in [f["url"] for f in rules()["fuentes"].values()]:
            self.assertIn(url, src)
        self.assertRegex(src, r"edadMinima:\s*\{\s*mujer:\s*60,\s*varon:\s*65\s*\}")
        self.assertEqual(len(rules()["regimenes_especiales"]), len(re.findall(r"^\s{2}\{\s*$\n\s+id:", src, re.M)))


class KnowledgeTests(unittest.TestCase):
    def test_snapshot_cubre_la_base_de_la_app(self):
        kb_dir = REPO / "landing" / "knowledge"
        if kb_dir.exists():
            self.assertEqual(anselmo_kb.stats()["documentos"], len([p for p in kb_dir.glob("*.md") if p.name != "README.md"]))

    def test_busqueda_prioriza_actividad(self):
        hits = anselmo_kb.search("docente requisitos jubilacion", aplica_a=["docente"], provincia="Buenos Aires", limit=3)
        self.assertTrue(hits)
        self.assertTrue(any("docente" in h["titulo"].lower() or "docente" in h["seccion"].lower() for h in hits))
        self.assertTrue(all(h["fuentes"] and h["fuentes"][0].startswith("http") for h in hits))


class SpecialistToolTests(unittest.TestCase):
    def setUp(self):
        agent.reset_history()

    def test_success_estructurado(self):
        # Respuesta normal: concisa, directa y en voseo (Issue #75)
        concise = run(agent.handle_user_query(EXAMPLE, sender="agent1qconcise", track_usage=False))
        for needle in ("**Todavía no.**", "unos 2,5 año(s) de aportes", "Tareas de cuidado", "Moratoria de la Ley 24.476",
                       "Res. ANSES 327/2026", "https://www.argentina.gob.ar/", CONTINUE_URL,
                       "status: completed_with_alternate", "tool: anselmo_rules_engine"):
            self.assertIn(needle, concise)
        self.assertLessEqual(len(concise.split()), 180)

        # Pedido de detalle: devuelve el desglose completo en 5 secciones
        reply = run(agent.handle_user_query(EXAMPLE + " Dame el paso a paso y documentos.", sender="agent1qsuccess", track_usage=False))
        for needle in ("1. ¿Te podés jubilar?", "2. Qué te falta", "3. Mejores estrategias", "4. Documentos para llevar", "5. Próximo paso",
                       "unos 2,5 año(s) de aportes", "tareas de cuidado", "Moratoria de la Ley 24.476", "Res. ANSES 327/2026", "$ 363.037,36",
                       "Fuentes", "https://www.argentina.gob.ar/", CONTINUE_URL, "status: completed_with_alternate", "tool: anselmo_rules_engine"):
            self.assertIn(needle, reply)
        self.assertEqual(CONTINUE_URL, "https://dr-anselmo.apps.grok.bot/contratar")
        self.assertIn("no es asesoramiento legal", reply.lower())

    def test_run_specialist_task_es_una_tool_call_real(self):
        res = run(agent.run_specialist_task(EXAMPLE))
        self.assertEqual(res["tool"], "anselmo_rules_engine")
        self.assertEqual(res["evaluation"]["estado"], "faltan_aportes")
        self.assertEqual(res["profile"], {"sexo": "mujer", "edad": 61, "anios_aportes": 27, "hijos": 2})
        self.assertGreaterEqual(len(res["kb_hits"]), 1)
        self.assertGreaterEqual(len(res["sources"]), 3)
        self.assertTrue(res["documents"] and res["next_step"])

    def test_cumple_sin_alternativas(self):
        res = analyze_text("Mujer de 62 años y 34 años de aportes")
        self.assertEqual((res["status"], res["evaluation"]["estado"]), ("completed", "cumple"))
        self.assertIn("**Todavía no.**", analyze_text(EXAMPLE)["text"])
        self.assertIn("**Sí.**", res["text"])

    def test_input_cambiado_actualiza_el_perfil_del_mismo_remitente(self):
        r1 = run(agent.handle_user_query(EXAMPLE, sender="agent1qchg", track_usage=False))
        self.assertIn("unos 2,5 año(s) de aportes", r1)
        r2 = run(agent.handle_user_query("¿Y si ahora tengo 64 años?", sender="agent1qchg", track_usage=False))
        self.assertIn("mujer, 64 años, 27 años de aportes, 2 hijo(s)", r2)
        self.assertIn("unos 1 año(s) de aportes", r2)  # 64 años: +2 de compensación (27+2=29 de 30)
        r3 = run(agent.handle_user_query("Soy varón, 66 años y 10 años de aportes", sender="agent1qchg", track_usage=False))
        self.assertIn("varón, 66 años, 10 años de aportes", r3)
        self.assertNotIn("hijo(s)", r3)  # un caso nuevo completo reemplaza el perfil anterior

    def test_input_invalido(self):
        for text in ("tengo 250 años", "Soy mujer, tengo 40 años y 45 años de aportes"):
            reply = run(agent.handle_user_query(text, sender="agent1qbad", track_usage=False))
            self.assertIn("status: invalid_input", reply)
            self.assertIn("Ejemplo:", reply)
        res = analyze_text("hola")
        self.assertEqual(res["status"], "needs_info")
        self.assertIn("edad", res["text"])
        self.assertIn("$ 453.796,70", res["text"])  # igual devuelve montos y ejemplo

    def test_camino_alternativo_puam_y_cuidado(self):
        puam = analyze_text("Varón de 66 años con 10 años de aportes, sigo trabajando")
        ids = {s["id"] for s in puam["strategies"]}
        self.assertTrue({"puam", "moratoria_24476", "seguir_aportando"} <= ids)
        self.assertIn("incompatible con seguir trabajando", puam["text"])
        cuidado = analyze_text("Mujer, 62 años, 20 años de aportes y 3 hijos")
        self.assertIn("tareas_de_cuidado", {s["id"] for s in cuidado["strategies"]})
        doc = analyze_text("Soy docente de 61 años en PBA, mujer, 25 años de aportes")
        self.assertIn("Régimen docente", doc["text"])
        self.assertIn("caja provincial", doc["text"])

    def test_sla_guard_devuelve_resultado_rapido(self):
        async def slow_worker(_text):
            await asyncio.sleep(5)
            return {"text": "nunca llega"}

        started = asyncio.get_event_loop_policy().new_event_loop().time()
        t0 = __import__("time").perf_counter()
        reply = run(agent.handle_user_query(EXAMPLE, sender="agent1qsla", sla_seconds=0.2, worker=slow_worker, track_usage=False))
        self.assertLess(__import__("time").perf_counter() - t0, 2.0)
        self.assertIn("status: fallback_timeout", reply)
        self.assertIn("**Todavía no.**", reply)  # el motor determinístico responde igual
        del started

    def test_error_del_worker_no_cuelga(self):
        async def boom(_text):
            raise RuntimeError("x")

        reply = run(agent.handle_user_query(EXAMPLE, worker=boom, track_usage=False))
        self.assertIn("status: fallback_error", reply)

    def test_privacidad_y_derivacion(self):
        reply = run(agent.handle_user_query("Mi CUIL es 27-12345678-4. Mujer de 61 años con 27 años de aportes, docente", sender="agent1qpriv", track_usage=False))
        self.assertIn("Aviso de privacidad", reply)
        self.assertIn("130", reply)
        self.assertNotIn("27-12345678-4", reply)
        self.assertNotIn("27-12345678-4", json.dumps(agent._SESSIONS, default=str))

    def test_texto_vacio_y_local_test_no_trackean(self):
        with mock.patch.object(agent, "track_shipmas_user") as track:
            self.assertEqual(run(agent.handle_user_query("   ", sender="x", track_usage=True)), "")
            track.assert_not_called()
            run(agent.handle_user_query(EXAMPLE, sender="x", track_usage=False))
            track.assert_not_called()
            run(agent.handle_user_query(EXAMPLE, sender="x", track_usage=True))
            track.assert_called_once_with("x")


class LlmEnrichmentTests(unittest.TestCase):
    def setUp(self):
        agent.reset_history()

    def test_resumen_llm_se_agrega_si_no_inventa_numeros(self):
        fake = {"ok": True, "text": "Tenés la edad pero te faltan unos 2,5 años de aportes; mirá la moratoria.", "provider": "groq", "model": "m", "error": ""}
        with mock.patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}), mock.patch.object(agent, "complete_sync", return_value=fake):
            res = run(agent.run_specialist_task(EXAMPLE))
        self.assertIn("En palabras simples", res["text"])
        self.assertIn("groq/m", res["model"])

    def test_resumen_con_numeros_inventados_se_descarta(self):
        fake = {"ok": True, "text": "Cobrarías $ 999.999 por mes.", "provider": "groq", "model": "m", "error": ""}
        with mock.patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}), mock.patch.object(agent, "complete_sync", return_value=fake):
            res = run(agent.run_specialist_task(EXAMPLE))
        self.assertNotIn("En palabras simples", res["text"])
        self.assertFalse(numbers_are_grounded(fake["text"], "tenés 61 años"))

    def test_llm_lento_no_rompe_el_sla(self):
        import time

        def slow(*_a, **_k):
            time.sleep(3)
            return {"ok": True, "text": "tarde", "provider": "groq", "model": "m", "error": ""}

        env = {"GROQ_API_KEY": "test-key", "AGENT_SLA_SECONDS": "4", "LLM_TIMEOUT_SECONDS": "2.2"}
        with mock.patch.dict(os.environ, env), mock.patch.object(agent, "complete_sync", side_effect=slow):
            t0 = time.perf_counter()
            reply = run(agent.handle_user_query(EXAMPLE, sender="agent1qslowllm", track_usage=False))
        self.assertLess(time.perf_counter() - t0, 4.0)
        self.assertIn("**Todavía no.**", reply)
        self.assertNotIn("En palabras simples", reply)


@unittest.skipIf(chat_mod is None, "uagents-core no está instalado")
class ChatProtocolTests(unittest.TestCase):
    def setUp(self):
        agent.reset_history()

    def _run_handler(self, content):
        from uuid import uuid4
        from datetime import datetime, timezone

        sent = []

        class Ctx:
            logger = mock.Mock()

            async def send(self, to, message):
                sent.append((to, message))

        msg = chat_mod.ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(), content=content)
        run(agent.process_chat_message(Ctx(), "agent1qjudge", msg))
        return msg, sent

    def test_ack_inmediato_y_luego_respuesta(self):
        with mock.patch.object(agent, "track_shipmas_user") as track:
            msg, sent = self._run_handler([chat_mod.TextContent(type="text", text=EXAMPLE)])
        self.assertIsInstance(sent[0][1], chat_mod.ChatAcknowledgement)
        self.assertEqual(sent[0][1].acknowledged_msg_id, msg.msg_id)
        self.assertIsInstance(sent[1][1], chat_mod.ChatMessage)
        self.assertIn("**Todavía no.**", sent[1][1].content[0].text)
        track.assert_called_once_with("agent1qjudge")

    def test_frame_de_sesion_solo_recibe_ack_y_no_trackea(self):
        with mock.patch.object(agent, "track_shipmas_user") as track:
            _, sent = self._run_handler([chat_mod.StartSessionContent(type="start-session")])
        self.assertEqual(len(sent), 1)
        self.assertIsInstance(sent[0][1], chat_mod.ChatAcknowledgement)
        track.assert_not_called()

    def test_perfil_se_persiste_y_se_recupera_desde_ctx_storage(self):
        store = {}

        class Ctx:
            logger = mock.Mock()
            storage = mock.Mock(get=lambda k: store.get(k), set=lambda k, v: store.__setitem__(k, v))

            async def send(self, to, message):
                pass

        from uuid import uuid4
        from datetime import datetime, timezone

        msg = chat_mod.ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(), content=[chat_mod.TextContent(type="text", text="Tengo 63 años, mujer, 27 años de aportes")])
        with mock.patch.object(agent, "track_shipmas_user", side_effect=RuntimeError("boom")):
            run(agent.process_chat_message(Ctx(), "agent1qhosted", msg))  # la telemetría rota no frena la respuesta
        self.assertIn("sess:agent1qhosted", store)
        agent.reset_history()  # simula un Hosted que reinició los globales
        agent._restore_session(Ctx(), "agent1qhosted")
        self.assertTrue(agent._get_session("agent1qhosted")[0])

    def test_create_uagent_registra_el_chat_protocol(self):
        with mock.patch.dict(os.environ, {"AGENT_SEED": "unit-test-seed-not-a-secret-1234567890", "AGENT_MAILBOX": "false"}):
            a = agent.create_uagent()
        self.assertTrue(str(a.address).startswith("agent1"))
        self.assertTrue(a.protocols)


class TelemetryAndSecretsTests(unittest.TestCase):
    def test_ping_hash_y_canal(self):
        captured = {}

        class Resp:
            status = 200

            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

        def fake_urlopen(req, timeout=0):
            captured["body"] = json.loads(req.data.decode())
            captured["key_header"] = req.get_header("X-ms-ingest-key")
            return Resp()

        env = {"MS_PROJECT_ID": "proj_test", "MS_INGEST_KEY": "key_test"}
        with mock.patch.dict(os.environ, env), mock.patch.object(fetch_users_ping.urllib.request, "urlopen", fake_urlopen):
            fetch_users_ping._post_ping("agent1qjudge")
        self.assertEqual(captured["body"]["channel"], "fetch")
        self.assertEqual(captured["body"]["project_id"], "proj_test")
        self.assertRegex(captured["body"]["hashed_person_id"], r"^u_[0-9a-f]{24}$")
        self.assertNotIn("agent1qjudge", json.dumps(captured["body"]))
        self.assertEqual(captured["key_header"], "key_test")

    def test_ping_sin_credenciales_o_con_red_caida_no_falla(self):
        fetch_users_ping._post_ping("agent1q")  # sin MS_* : no-op
        with mock.patch.dict(os.environ, {"MS_PROJECT_ID": "p", "MS_INGEST_KEY": "k"}), mock.patch.object(
            fetch_users_ping.urllib.request, "urlopen", side_effect=OSError("down")
        ):
            fetch_users_ping.track_shipmas_user("agent1q")

    def test_seed_placeholder_y_env_example_en_blanco(self):
        for s in ("", "replace-with-a-unique-random-seed-phrase", "shipmas-dev-seed-change-me"):
            self.assertTrue(agent.is_placeholder_seed(s))
        self.assertFalse(agent.is_placeholder_seed("a" * 48))
        env = {}
        for line in (HERE / ".env.example").read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.startswith("#"):
                k, _, v = line.partition("=")
                env[k.strip()] = v.strip()
        for key in ("AGENT_SEED", "MS_PROJECT_ID", "MS_INGEST_KEY", "GROQ_API_KEY", "NEBIUS_API_KEY", "NEXT_PUBLIC_FETCH_HANDLE"):
            self.assertEqual(env.get(key), "", key)
        with tempfile.TemporaryDirectory() as tmp:
            seed_file = Path(tmp) / ".agent_seed"
            with mock.patch.dict(os.environ, {"AGENT_SEED": "", "AGENT_SEED_FILE": str(seed_file)}):
                os.environ.pop("ALLOW_DEV_SEED", None)
                first = agent._resolve_seed()
                self.assertFalse(agent.is_placeholder_seed(first))
                self.assertEqual(first, seed_file.read_text(encoding="utf-8").strip())
                self.assertEqual(agent._resolve_seed(), first)  # estable entre arranques

    def test_no_hay_secretos_en_fetch_agent(self):
        pat = re.compile(r"(gsk_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AGENT_SEED=[0-9a-f]{32,})")
        for path in list(HERE.glob("*.py")) + list(HERE.glob("data/*.json")) + [HERE / ".env.example", HERE / "README.md"]:
            if path.exists():
                self.assertIsNone(pat.search(path.read_text(encoding="utf-8")), f"posible secreto en {path.name}")


class HostedBundleTests(unittest.TestCase):
    def test_bundle_de_un_solo_archivo_corre_sin_data_ni_uagents(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "hosted_agent.py"
            subprocess.run([sys.executable, str(HERE / "tools" / "bundle_hosted.py"), str(out)], check=True, capture_output=True, cwd=HERE)
            env = {k: v for k, v in os.environ.items() if k not in ("GROQ_API_KEY", "MS_PROJECT_ID", "MS_INGEST_KEY")}
            proc = subprocess.run([sys.executable, str(out), "--local-test", EXAMPLE], capture_output=True, text=True, cwd=tmp, env=env, timeout=30)
        self.assertEqual(proc.returncode, 0, proc.stderr[-500:])
        self.assertIn("**Todavía no.**", proc.stdout)
        self.assertIn("Res. ANSES 327/2026", proc.stdout)


if __name__ == "__main__":
    unittest.main(verbosity=2)
