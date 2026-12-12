"""Offline tests for Jubilate Ya (specialist + agent handler + telemetry)."""

from __future__ import annotations

import asyncio
import hmac
import io
import json
import re
import os
import sys
import tempfile
import threading
import time
import unittest
from contextlib import redirect_stdout
from http.server import BaseHTTPRequestHandler, HTTPServer
import urllib.request
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import agent
import demo_server
import disclaimer
import fetch_users_ping
from jubilacion_specialist import evaluate_text, load_rules, parse_user_fields, unverified_rules


class _MockServer:
    def __init__(self) -> None:
        self.ingest_calls: list[dict] = []
        parent = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, format: str, *args) -> None:
                return

            def do_POST(self) -> None:
                length = int(self.headers.get("Content-Length", "0"))
                raw = self.rfile.read(length).decode("utf-8")
                body = json.loads(raw or "{}")
                if self.path == "/api/v1/public/users":
                    parent.ingest_calls.append(
                        {
                            "ingest_key": self.headers.get("X-MS-Ingest-Key"),
                            "body": body,
                            "raw": raw,
                        }
                    )
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(b'{"ok": true}')
                    return
                self.send_response(404)
                self.end_headers()

        self._server = HTTPServer(("127.0.0.1", 0), Handler)
        self.base_url = f"http://127.0.0.1:{self._server.server_address[1]}"
        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
        self._thread.start()

    def close(self) -> None:
        self._server.shutdown()
        self._server.server_close()


class JubilateYaTests(unittest.TestCase):
    def setUp(self) -> None:
        agent.reset_history()
        self.mock = _MockServer()
        self._orig_env = dict(os.environ)
        os.environ["MS_USERS_ENDPOINT"] = f"{self.mock.base_url}/api/v1/public/users"
        os.environ["MS_PROJECT_ID"] = "proj_jubilate_smoke"
        os.environ["MS_INGEST_KEY"] = "test-ingest-key"

    def tearDown(self) -> None:
        self.mock.close()
        os.environ.clear()
        os.environ.update(self._orig_env)

    def test_success_eligible_woman(self) -> None:
        prompt = "Tengo 62 años, soy mujer y tengo 32 años de aportes, ¿me puedo jubilar?"
        result = evaluate_text(prompt)
        self.assertTrue(result["eligible"])
        self.assertIn("podés iniciar", result["text"].lower())
        self.assertIn("Simulado / datos de ejemplo", result["text"])

    def test_changed_input_different_age(self) -> None:
        young = evaluate_text(
            "Tengo 58 años, soy mujer y tengo 32 años de aportes, ¿me puedo jubilar?"
        )
        old = evaluate_text(
            "Tengo 62 años, soy mujer y tengo 32 años de aportes, ¿me puedo jubilar?"
        )
        self.assertFalse(young["eligible"])
        self.assertTrue(old["eligible"])
        self.assertIn("Te falta", young["text"])

    def test_failure_invalid_input(self) -> None:
        result = evaluate_text("Hola, ¿cómo estás?")
        self.assertFalse(result.get("ok", True))
        self.assertIn("Faltan", result["text"])
        self.assertIn("verificar en ANSES", result["text"])

    def test_alternate_path_not_eligible(self) -> None:
        result = evaluate_text(
            "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?"
        )
        self.assertFalse(result["eligible"])
        self.assertIn("Alternativas", result["text"])
        alts = result["structured"]["alternates"]
        ids = {a["id"] for a in alts}
        self.assertIn("seguir_aportando", ids)

    def test_agent_handler_and_telemetry_hash(self) -> None:
        sender = "agent1qtestjubilate01"
        reply = asyncio.run(
            agent.handle_user_query(
                "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
                sender=sender,
                sla_seconds=5.0,
            )
        )
        self.assertIn("Jubilate Ya", reply)
        self.assertIn("status:", reply)
        self.assertEqual(len(self.mock.ingest_calls), 1)
        ping = self.mock.ingest_calls[0]
        self.assertNotIn(sender, ping["raw"])
        digest = hmac.digest(
            b"test-ingest-key",
            b"proj_jubilate_smoke:fetch:" + sender.encode(),
            "sha256",
        ).hex()
        expected_id = f"u_{digest[:24]}"
        self.assertEqual(ping["body"]["channel"], "fetch")
        self.assertEqual(ping["body"]["hashed_person_id"], expected_id)

    def test_sla_timeout_guard(self) -> None:
        async def slow_worker(_: str) -> dict:
            await asyncio.sleep(2.0)
            return {"text": "tarde", "model": "slow", "latency_ms": 2000}

        started = time.perf_counter()
        reply = asyncio.run(
            agent.handle_user_query(
                "Tengo 60 años, soy mujer y 30 aportes",
                sla_seconds=0.15,
                worker=slow_worker,
                track_usage=False,
            )
        )
        self.assertLess(time.perf_counter() - started, 0.8)
        self.assertIn("fallback_timeout", reply)

    def test_session_control_empty_text(self) -> None:
        frames = [
            SimpleNamespace(type="start-session"),
            SimpleNamespace(type="text", text="   "),
        ]
        self.assertEqual(agent.extract_user_text(frames), "")
        self.assertEqual(asyncio.run(agent.handle_user_query("   ", track_usage=False)), "")

    def test_local_test_cli(self) -> None:
        output = io.StringIO()
        with (
            patch("sys.argv", ["agent.py", "--local-test", "Tengo 62 años, mujer, 30 aportes"]),
            redirect_stdout(output),
        ):
            agent.main()
        self.assertIn("status:", output.getvalue())
        self.assertEqual(self.mock.ingest_calls, [])

    def test_structured_fields_parser(self) -> None:
        case, err = parse_user_fields(age_years=65, gender="hombre", contribution_years=29)
        self.assertIsNone(err)
        assert case is not None
        result = evaluate_text(
            f"Tengo {case.age_years} años, soy hombre y tengo {case.contribution_years} años de aportes"
        )
        self.assertFalse(result["eligible"])


    def test_first_agent_reply_includes_disclaimer(self) -> None:
        reply = asyncio.run(
            agent.handle_user_query(
                "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
                track_usage=False,
            )
        )
        self.assertIn(disclaimer.SAMPLE_DATA_LABEL, reply)
        self.assertIn("No es asesoramiento legal ni previsional", reply)
        self.assertIn("anses.gob.ar", reply)
        self.assertIn("clave de la Seguridad Social", reply)
        self.assertEqual(reply.count(disclaimer.SAMPLE_DATA_LABEL), 1)

    def test_agent_fallback_replies_include_disclaimer(self) -> None:
        invalid = asyncio.run(
            agent.handle_user_query(
                "Tengo 200 años, soy mujer y tengo 30 años de aportes, ¿me puedo jubilar?",
                track_usage=False,
            )
        )
        self.assertIn("status: invalid_input", invalid)
        self.assertIn(disclaimer.SAMPLE_DATA_LABEL, invalid)

        async def slow_worker(_: str) -> dict:
            await asyncio.sleep(1.0)
            return {"text": "tarde"}

        timeout = asyncio.run(
            agent.handle_user_query(
                "Tengo 60 años, soy mujer y 30 aportes",
                sla_seconds=0.1,
                worker=slow_worker,
                track_usage=False,
            )
        )
        self.assertIn("fallback_timeout", timeout)
        self.assertIn(disclaimer.SAMPLE_DATA_LABEL, timeout)

        async def broken_worker(_: str) -> dict:
            raise RuntimeError("falla simulada")

        error = asyncio.run(
            agent.handle_user_query(
                "Tengo 60 años, soy mujer y 30 aportes",
                worker=broken_worker,
                track_usage=False,
            )
        )
        self.assertIn("fallback_error", error)
        self.assertIn(disclaimer.SAMPLE_DATA_LABEL, error)

    def test_agent_never_asks_for_sensitive_data(self) -> None:
        prompts = [
            "Hola, ¿cómo estás?",
            "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?",
            "Tengo 62 años, soy mujer y tengo 32 años de aportes, ¿me puedo jubilar?",
        ]
        replies = [asyncio.run(agent.handle_user_query(p, track_usage=False)) for p in prompts]
        replies.append(evaluate_text("Tengo 63 años")["text"])
        # Frases con las que el agente podría pedir un dato sensible.
        asks = [
            r"(pasame|decime|indicá|indicame|ingresá|escribí|necesito|mandame)\s+(tu|el|la)\s+(clave|cuil|dni)",
            r"(clave|cuil|dni)\s*:",
            r"foto\s+(del|de tu)\s+dni",
        ]
        for reply in replies:
            body = reply.replace(disclaimer.PRIVACY_NOTE, "")
            for pat in asks:
                self.assertIsNone(re.search(pat, body, re.IGNORECASE), (pat, body))

    def test_demo_page_and_api_show_disclaimer(self) -> None:
        self.assertIn(disclaimer.SAMPLE_DATA_LABEL, demo_server.HTML)
        self.assertIn(disclaimer.DISCLAIMER_SHORT, demo_server.HTML)
        self.assertIn(disclaimer.PRIVACY_NOTE, demo_server.HTML)
        server = HTTPServer(("127.0.0.1", 0), demo_server.Handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base = f"http://127.0.0.1:{server.server_address[1]}"
        try:
            with urllib.request.urlopen(base + "/", timeout=5) as resp:
                page = resp.read().decode("utf-8")
            self.assertIn(disclaimer.SAMPLE_DATA_LABEL, page)
            for payload in (
                {"prompt": "Tengo 63 años, soy mujer y tengo 27 años de aportes"},
                {"prompt": "hola"},
                {"age": "63", "gender": "mujer", "contributions": "27"},
                {"age": "x"},
            ):
                req = urllib.request.Request(
                    base + "/api/evaluate",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=5) as resp:
                    out = json.loads(resp.read().decode("utf-8"))
                self.assertIn(disclaimer.SAMPLE_DATA_LABEL, out["text"], payload)
        finally:
            server.shutdown()
            server.server_close()
REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))
import build_index  # noqa: E402


def _alt_ids(result: dict) -> set[str]:
    return {a["id"] for a in result["structured"].get("alternates", [])}


class ReglasVerificadasTests(unittest.TestCase):
    """Casos borde contra Ley 24.241 art. 19, Ley 27.260 y moratorias (ver knowledge/)."""

    def test_mujer_justo_60_con_30(self) -> None:
        self.assertTrue(evaluate_text("Tengo 60 años, soy mujer y tengo 30 años de aportes")["eligible"])

    def test_mujer_59_con_30_le_falta_edad(self) -> None:
        r = evaluate_text("Tengo 59 años, soy mujer y tengo 30 años de aportes")
        self.assertFalse(r["eligible"])
        self.assertEqual(r["structured"]["gaps"]["missing_age_years"], 1)

    def test_varon_justo_65_con_30(self) -> None:
        self.assertTrue(evaluate_text("Tengo 65 años, soy hombre y tengo 30 años de aportes")["eligible"])

    def test_varon_64_con_30_no(self) -> None:
        self.assertFalse(evaluate_text("Tengo 64 años, soy hombre y tengo 30 años de aportes")["eligible"])

    def test_mujer_vs_varon_misma_edad(self) -> None:
        mujer = evaluate_text("Tengo 62 años, soy mujer y tengo 30 años de aportes")
        varon = evaluate_text("Tengo 62 años, soy hombre y tengo 30 años de aportes")
        self.assertTrue(mujer["eligible"])
        self.assertFalse(varon["eligible"])

    def test_un_anio_de_aportes_de_menos_sin_exceso_de_edad(self) -> None:
        r = evaluate_text("Tengo 60 años, soy mujer y tengo 29 años de aportes")
        self.assertFalse(r["eligible"])
        self.assertEqual(r["structured"]["gaps"]["missing_contribution_years"], 1)

    def test_compensacion_ejemplo_oficial_mujer_62_con_29(self) -> None:
        # argentina.gob.ar: «si una mujer se jubila con 62 años [...] podrá jubilarse con 29 años de aportes»
        r = evaluate_text("Tengo 62 años, soy mujer y tengo 29 años de aportes")
        self.assertTrue(r["eligible"])
        self.assertIn("Compensación por edad", r["text"])
        self.assertEqual(r["structured"]["age_excess_compensation_years"], 1)

    def test_compensacion_varon_69_con_28_si_68_no(self) -> None:
        self.assertTrue(evaluate_text("Tengo 69 años, soy hombre y tengo 28 años de aportes")["eligible"])
        r = evaluate_text("Tengo 68 años, soy hombre y tengo 28 años de aportes")
        self.assertFalse(r["eligible"])
        self.assertAlmostEqual(r["structured"]["gaps"]["missing_contribution_years"], 0.5)

    def test_compensacion_no_cubre_edad(self) -> None:
        r = evaluate_text("Tengo 58 años, soy mujer y tengo 40 años de aportes")
        self.assertFalse(r["eligible"])
        self.assertEqual(r["structured"]["age_excess_compensation_years"], 0)

    def test_puam_desde_65_con_monto(self) -> None:
        r = evaluate_text("Tengo 66 años, soy hombre y tengo 20 años de aportes")
        self.assertIn("puam", _alt_ids(r))
        self.assertIn("363.037,36", r["text"])

    def test_puam_no_antes_de_65(self) -> None:
        r = evaluate_text("Tengo 64 años, soy mujer y tengo 20 años de aportes")
        self.assertNotIn("puam", _alt_ids(r))

    def test_moratoria_27705_nunca_se_ofrece(self) -> None:
        r = evaluate_text("Tengo 63 años, soy mujer y tengo 20 años de aportes")
        ids = _alt_ids(r)
        self.assertNotIn("moratoria_27705", ids)
        self.assertNotIn("moratoria", ids)
        self.assertIn("moratoria_24476", ids)
        self.assertIn("23/03/2025", r["text"])

    def test_moratoria_24476_solo_con_edad(self) -> None:
        r = evaluate_text("Tengo 58 años, soy mujer y tengo 20 años de aportes")
        self.assertNotIn("moratoria_24476", _alt_ids(r))

    def test_tareas_de_cuidado_solo_mujeres_60(self) -> None:
        mujer = evaluate_text("Tengo 61 años, soy mujer y tengo 25 años de aportes")
        varon = evaluate_text("Tengo 66 años, soy hombre y tengo 25 años de aportes")
        self.assertIn("tareas_de_cuidado", _alt_ids(mujer))
        self.assertNotIn("tareas_de_cuidado", _alt_ids(varon))

    def test_dice_lo_que_queda_a_confirmar(self) -> None:
        r = evaluate_text("Tengo 63 años, soy mujer y tengo 27 años de aportes")
        self.assertIn("regimenes_especiales", r["structured"]["unverified_rules"])
        self.assertIn("a confirmar", r["text"])


class DatosYCorpusTests(unittest.TestCase):
    def setUp(self) -> None:
        self.rules = load_rules()

    def test_cada_regla_tiene_fuente_y_fecha(self) -> None:
        self.assertTrue(self.rules["verificacion"])
        for regla in self.rules["verificacion"]:
            with self.subTest(regla=regla["id"]):
                self.assertTrue(regla["fuente_url"].startswith("https://"))
                self.assertRegex(regla["verificado_el"], r"^\d{4}-\d{2}-\d{2}$")
                self.assertTrue(regla["verificado_por"])
                self.assertIn(regla["estado"], {"verificado", "a_confirmar"})
        for alt in self.rules["alternates_when_not_eligible"]:
            self.assertTrue(alt["source_url"].startswith("https://"), alt["id"])

    def test_etiqueta_de_ejemplo_mientras_haya_reglas_sin_confirmar(self) -> None:
        if unverified_rules(self.rules):
            self.assertIn("datos de ejemplo", self.rules["disclaimer"])

    def test_haber_minimo_y_puam_coinciden_80_por_ciento(self) -> None:
        a = self.rules["amounts"]
        self.assertAlmostEqual(round(a["haber_minimo"] * 0.8, 2), a["puam"], places=2)

    def test_fuentes_del_json_estan_en_el_inventario(self) -> None:
        inventario = (REPO_ROOT / "knowledge" / "fuentes.md").read_text(encoding="utf-8")
        urls = {r["fuente_url"] for r in self.rules["verificacion"]}
        urls |= {s["url"] for s in self.rules["sources"]}
        for url in urls:
            self.assertIn(url, inventario)

    def test_indice_del_corpus_valido_y_con_10_paginas(self) -> None:
        pages, errors = build_index.build(REPO_ROOT / "knowledge")
        self.assertEqual(errors, [])
        self.assertGreaterEqual(len(pages), 10)

    def test_indice_falla_sin_fuente_url(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "a.md").write_text(
                '---\ntype: "norma"\ntitulo: "x"\narticulos:\n  - "1"\nverificado_el: "2026-12-12"\n'
                'verificado_por: "test"\nvigente: "sí"\n---\n\nSin fuente.\n',
                encoding="utf-8",
            )
            pages, errors = build_index.build(root)
            self.assertTrue(any("fuente_url" in e for e in errors))
            self.assertEqual(build_index.main(["--root", tmp, "--check"]), 1)

    def test_indice_falla_con_wikilink_roto(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "a.md").write_text(
                '---\ntype: "norma"\ntitulo: "x"\nfuente_url: "https://example.gob.ar"\narticulos:\n  - "1"\n'
                'verificado_el: "2026-12-12"\nverificado_por: "test"\nvigente: "sí"\n---\n\nVer [[no-existe]].\n',
                encoding="utf-8",
            )
            _, errors = build_index.build(root)
            self.assertTrue(any("wikilink roto" in e for e in errors))


if __name__ == "__main__":
    unittest.main(verbosity=2)