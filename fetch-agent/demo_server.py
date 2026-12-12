"""Browser demo for Jubilate Ya (stdlib HTTP server, no login)."""

from __future__ import annotations

import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from disclaimer import (
    DISCLAIMER_SHORT,
    PRIVACY_NOTE,
    REFERRAL_NOTE,
    SAMPLE_DATA_LABEL,
    with_disclaimer,
)
from jubilacion_specialist import evaluate_case, parse_user_fields, parse_user_text

DEFAULT_PORT = 8765

HTML_TEMPLATE = """<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="utf-8" />
  <title>Dr Anselmo — Simulación ANSES</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 720px; margin: 2rem auto; padding: 0 1rem; }
    h1 { font-size: 1.4rem; }
    label { display: block; margin-top: 0.75rem; font-weight: 600; }
    input, select, textarea { width: 100%; padding: 0.5rem; margin-top: 0.25rem; box-sizing: border-box; }
    button { margin-top: 1rem; padding: 0.6rem 1.2rem; font-size: 1rem; cursor: pointer; }
    #out { margin-top: 1.5rem; padding: 1rem; background: #f4f4f5; border-radius: 8px; white-space: pre-wrap; }
    .warn { color: #92400e; font-size: 0.9rem; }
    .aviso { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #e4e4e7; color: #52525b; font-size: 0.85rem; }
  </style>
</head>
<body>
  <h1>Jubilate Ya</h1>
  <p class="warn"><strong>__SAMPLE_LABEL__.</strong> __DISCLAIMER_SHORT__</p>
  <form id="f">
    <label>Edad (años)</label>
    <input name="age" type="number" value="63" min="18" max="110" />
    <label>Sexo registrado (regla edad: mujer 60 / hombre 65)</label>
    <select name="gender">
      <option value="mujer" selected>Mujer</option>
      <option value="hombre">Hombre</option>
    </select>
    <label>Años de aportes aproximados</label>
    <input name="contributions" type="number" step="0.5" value="27" min="0" max="60" />
    <label>O escribí en español (voseo)</label>
    <textarea name="prompt" rows="3">Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?</textarea>
    <button type="submit">Simular</button>
  </form>
  <div id="out">Hacé clic en Simular para ver el resultado.</div>
  <footer class="aviso">
    <p>__PRIVACY__</p>
    <p>__REFERRAL__</p>
    <p>Qué guardamos: esta demo local no guarda tus datos; se procesan en tu computadora para armar la respuesta.</p>
  </footer>
  <script>
    document.getElementById('f').addEventListener('submit', async (e) => {{
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = {{
        age: fd.get('age'),
        gender: fd.get('gender'),
        contributions: fd.get('contributions'),
        prompt: fd.get('prompt')
      }};
      const r = await fetch('/api/evaluate', {{ method: 'POST', headers: {{'Content-Type':'application/json'}}, body: JSON.stringify(body) }});
      const j = await r.json();
      document.getElementById('out').textContent = j.text || JSON.stringify(j, null, 2);
    }});
  </script>
</body>
</html>
"""


HTML = (
    HTML_TEMPLATE.replace("__SAMPLE_LABEL__", SAMPLE_DATA_LABEL)
    .replace("__DISCLAIMER_SHORT__", DISCLAIMER_SHORT)
    .replace("__PRIVACY__", PRIVACY_NOTE)
    .replace("__REFERRAL__", REFERRAL_NOTE)
)


def _with_footer(result: dict) -> dict:
    out = dict(result)
    out["text"] = with_disclaimer(str(out.get("text", "")))
    return out


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        return

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path in ("/", "/index.html"):
            body = HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        self.send_response(404)
        self.end_headers()

    def do_POST(self) -> None:
        if urlparse(self.path).path != "/api/evaluate":
            self.send_response(404)
            self.end_headers()
            return
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8")
        payload = json.loads(raw or "{}")
        prompt = str(payload.get("prompt") or "").strip()
        if prompt:
            case, err = parse_user_text(prompt)
            if err:
                out = {"text": with_disclaimer(err), "ok": False}
            else:
                assert case is not None
                out = _with_footer(evaluate_case(case))
        else:
            try:
                age = int(payload["age"])
                gender = str(payload["gender"])
                contrib = float(payload["contributions"])
            except (KeyError, TypeError, ValueError):
                out = {
                    "text": with_disclaimer("Datos inválidos. Completá edad, género y aportes."),
                    "ok": False,
                }
            else:
                case, err = parse_user_fields(
                    age_years=age,
                    gender=gender,
                    contribution_years=contrib,
                )
                if err:
                    out = {"text": with_disclaimer(err), "ok": False}
                else:
                    assert case is not None
                    out = _with_footer(evaluate_case(case))

        body = json.dumps(out, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main() -> None:
    port = DEFAULT_PORT
    if len(sys.argv) > 1:
        port = int(sys.argv[1])
    server = HTTPServer(("127.0.0.1", port), Handler)
    print(f"Jubilate Ya demo: http://127.0.0.1:{port}/")
    server.serve_forever()


if __name__ == "__main__":
    main()