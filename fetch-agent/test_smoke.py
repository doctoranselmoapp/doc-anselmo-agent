"""Offline tests for Jubilate Ya (specialist + agent handler + telemetry)."""

from __future__ import annotations

import asyncio
import hmac
import io
import json
import re
import os
import threading
import time
import unittest
from contextlib import redirect_stdout
from http.server import BaseHTTPRequestHandler, HTTPServer
import urllib.request
from types import SimpleNamespace
from unittest.mock import patch

import agent
import demo_server
import disclaimer
import fetch_users_ping
from jubilacion_specialist import evaluate_text, parse_user_fields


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
        invalid = asyncio.run(agent.handle_user_query("Hola, ¿cómo estás?", track_usage=False))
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


if __name__ == "__main__":
    unittest.main(verbosity=2)