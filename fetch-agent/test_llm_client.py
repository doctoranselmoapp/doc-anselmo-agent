"""Tests offline del cliente LLM opcional (Groq/Nebius): config, fallback de modelo y errores sin excepción."""

from __future__ import annotations

import io
import json
import os
import sys
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))

import llm_client  # noqa: E402

_KEYS = ("GROQ_API_KEY", "GROQ_MODEL_ID", "GROQ_FALLBACK_MODEL_ID", "NEBIUS_API_KEY", "NEBIUS_MODEL_ID", "NEBIUS_FALLBACK_MODEL_ID")


class FakeResp(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def ok_resp(text="hola"):
    return FakeResp(json.dumps({"choices": [{"message": {"content": text}}]}).encode())


class LlmClientTests(unittest.TestCase):
    def setUp(self):
        self._saved = {k: os.environ.pop(k, None) for k in _KEYS}

    def tearDown(self):
        for k, v in self._saved.items():
            if v is not None:
                os.environ[k] = v

    def test_sin_clave_no_hay_proveedor_ni_llamada(self):
        self.assertEqual(llm_client.resolve_llm_config()["provider"], "none")
        with mock.patch.object(llm_client.urllib.request, "urlopen") as op:
            out = llm_client.complete_sync("sys", "user")
        op.assert_not_called()
        self.assertFalse(out["ok"])

    def test_groq_modelos_por_defecto(self):
        with mock.patch.dict(os.environ, {"GROQ_API_KEY": "k"}):
            cfg = llm_client.resolve_llm_config()
        self.assertEqual((cfg["provider"], cfg["models"]), ("groq", ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]))

    def test_fallback_al_modelo_chico_si_hay_429(self):
        calls = []

        def fake(req, timeout=0):
            calls.append(json.loads(req.data.decode())["model"])
            if len(calls) == 1:
                raise urllib.error.HTTPError(req.full_url, 429, "rate", {}, None)
            return ok_resp("respuesta")

        with mock.patch.dict(os.environ, {"GROQ_API_KEY": "k"}), mock.patch.object(llm_client.urllib.request, "urlopen", fake):
            out = llm_client.complete_sync("sys", "user", timeout_seconds=10)
        self.assertEqual(calls, ["openai/gpt-oss-120b", "openai/gpt-oss-20b"])
        self.assertTrue(out["ok"])
        self.assertEqual(out["model"], "openai/gpt-oss-20b")

    def test_errores_de_red_no_lanzan_y_no_filtran_la_clave(self):
        with mock.patch.dict(os.environ, {"GROQ_API_KEY": "secret-key-123"}), mock.patch.object(
            llm_client.urllib.request, "urlopen", side_effect=TimeoutError("boom secret-key-123")
        ):
            out = llm_client.complete_sync("sys", "user", timeout_seconds=10)
        self.assertFalse(out["ok"])
        self.assertNotIn("secret-key-123", json.dumps(out))


if __name__ == "__main__":
    unittest.main(verbosity=2)
