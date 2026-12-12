"""Offline mock tests for Nebius Token Factory client + fallback (Issue #19)."""

from __future__ import annotations

import json
import os
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

import llm_client


class _MockNebiusServer:
    def __init__(self, *, fail_models: set[str] | None = None) -> None:
        self.fail_models = fail_models or set()
        self.calls: list[dict] = []
        parent = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, format: str, *args) -> None:
                return

            def do_POST(self) -> None:
                length = int(self.headers.get("Content-Length", "0"))
                raw = self.rfile.read(length).decode("utf-8")
                body = json.loads(raw or "{}")
                model = str(body.get("model", ""))
                parent.calls.append(
                    {
                        "path": self.path,
                        "auth": self.headers.get("Authorization"),
                        "model": model,
                    }
                )
                if model in parent.fail_models:
                    self.send_response(503)
                    self.end_headers()
                    self.wfile.write(b'{"error": "overloaded"}')
                    return
                resp = {
                    "id": "chatcmpl-test",
                    "model": model,
                    "choices": [
                        {
                            "message": {
                                "role": "assistant",
                                "content": f"Explicación clara con {model}: te faltan 1,5 años efectivos (Ley 24.241 art. 19).",
                            }
                        }
                    ],
                    "usage": {"prompt_tokens": 120, "completion_tokens": 28},
                }
                encoded = json.dumps(resp).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)

        self._server = HTTPServer(("127.0.0.1", 0), Handler)
        self.base_url = f"http://127.0.0.1:{self._server.server_address[1]}/v1"
        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
        self._thread.start()

    def close(self) -> None:
        self._server.shutdown()
        self._server.server_close()


class NebiusClientTests(unittest.TestCase):
    def setUp(self) -> None:
        self._orig_env = dict(os.environ)
        for k in (
            "NEBIUS_API_KEY",
            "NEBIUS_BASE_URL",
            "NEBIUS_MODEL_ID",
            "NEBIUS_MODEL",
            "NEBIUS_FALLBACK_MODEL_ID",
            "NEBIUS_ENABLED",
            "NEBIUS_TIMEOUT_SECONDS",
        ):
            os.environ.pop(k, None)

    def tearDown(self) -> None:
        os.environ.clear()
        os.environ.update(self._orig_env)

    def test_falls_back_to_deterministic_when_api_key_unset(self) -> None:
        cfg = llm_client.resolve_llm_config()
        self.assertFalse(cfg["enabled"])
        self.assertEqual(cfg["provider"], "deterministic-tool")

        res = llm_client.complete_sync("Tengo 63 años, soy mujer y tengo 27 años de aportes")
        self.assertFalse(res["eligible"])
        self.assertNotIn("nebius", res["model"])

    def test_primary_nebius_model_returns_response_and_telemetry(self) -> None:
        mock = _MockNebiusServer()
        try:
            os.environ["NEBIUS_API_KEY"] = "test-nebius-key-not-real"
            os.environ["NEBIUS_BASE_URL"] = mock.base_url
            os.environ["NEBIUS_MODEL_ID"] = "Qwen/Qwen3-30B-A3B-Instruct-2507"

            res = llm_client.complete_sync("Tengo 63 años, soy mujer y tengo 27 años de aportes")
            self.assertEqual(len(mock.calls), 1)
            self.assertEqual(mock.calls[0]["auth"], "Bearer test-nebius-key-not-real")
            self.assertEqual(mock.calls[0]["path"], "/v1/chat/completions")
            self.assertEqual(res["model"], "nebius/Qwen/Qwen3-30B-A3B-Instruct-2507")
            self.assertIn("Qwen/Qwen3-30B-A3B-Instruct-2507", res["text"])
            self.assertEqual(res["structured"]["nebius"]["completion_tokens"], 28)
            self.assertFalse(res["structured"]["nebius"]["used_fallback_model"])
            # Never leak API key in text
            self.assertNotIn("test-nebius-key-not-real", res["text"])
        finally:
            mock.close()

    def test_primary_failure_retries_fallback_model(self) -> None:
        primary = "Qwen/Qwen3-30B-A3B-Instruct-2507"
        fallback = "openai/gpt-oss-120b"
        mock = _MockNebiusServer(fail_models={primary})
        try:
            os.environ["NEBIUS_API_KEY"] = "test-nebius-key-not-real"
            os.environ["NEBIUS_BASE_URL"] = mock.base_url
            os.environ["NEBIUS_MODEL_ID"] = primary
            os.environ["NEBIUS_FALLBACK_MODEL_ID"] = fallback

            res = llm_client.complete_sync("Tengo 63 años, soy mujer y tengo 27 años de aportes")
            self.assertEqual([c["model"] for c in mock.calls], [primary, fallback])
            self.assertEqual(res["model"], f"nebius/{fallback}")
            self.assertTrue(res["structured"]["nebius"]["used_fallback_model"])
        finally:
            mock.close()

    def test_all_nebius_models_failing_falls_back_to_deterministic(self) -> None:
        primary = "Qwen/Qwen3-30B-A3B-Instruct-2507"
        fallback = "openai/gpt-oss-120b"
        mock = _MockNebiusServer(fail_models={primary, fallback})
        try:
            os.environ["NEBIUS_API_KEY"] = "test-nebius-key-not-real"
            os.environ["NEBIUS_BASE_URL"] = mock.base_url
            os.environ["NEBIUS_MODEL_ID"] = primary
            os.environ["NEBIUS_FALLBACK_MODEL_ID"] = fallback

            res = llm_client.complete_sync("Tengo 63 años, soy mujer y tengo 27 años de aportes")
            self.assertEqual(len(mock.calls), 2)
            self.assertIn("nebius_fallback", res["structured"])
            self.assertIn("Ley 24.241", res["text"])
        finally:
            mock.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
