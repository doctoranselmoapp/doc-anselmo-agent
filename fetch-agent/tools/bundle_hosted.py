#!/usr/bin/env python3
"""Genera UN solo archivo (hosted_agent.py) para pegar en Agentverse Hosted.

Concatena los módulos locales en orden de dependencia, embebe los datos
(anselmo_rules.json + kb_snapshot.json) y termina con `agent = create_uagent(hosted=True)`.
Uso (desde fetch-agent/):  python3 tools/bundle_hosted.py [salida]
Salida por defecto: hosted-bundle/hosted_agent.py (carpeta regenerable, ignorada por git).
Con --local-test "<texto>" el archivo generado corre sin uAgents ni carpeta data/.
"""

from __future__ import annotations

import base64
import json
import re
import textwrap
import zlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULES = ["anselmo_data", "disclaimer", "fetch_users_ping", "llm_client", "anselmo_engine", "anselmo_kb", "anselmo_specialist", "agent"]
LOCAL = set(MODULES)
DATA_FILES = ["anselmo_rules.json", "kb_snapshot.json"]


def strip_local_imports(src: str) -> str:
    out, skip_paren = [], False
    for line in src.splitlines():
        if skip_paren:
            if ")" in line:
                skip_paren = False
            continue
        m = re.match(r"^(?:from\s+(\w+)\s+import\s+(.*)|import\s+(\w+)\s*)$", line)
        if m:
            mod = m.group(1) or m.group(3)
            if mod in LOCAL:
                if m.group(2) and m.group(2).strip().startswith("(") and ")" not in m.group(2):
                    skip_paren = True
                if m.group(3):  # "import anselmo_kb" -> los nombres quedan globales
                    out.append("")
                continue
        if line.startswith("from __future__"):
            continue
        out.append(line)
    return "\n".join(out)


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    target = Path(args[0]) if args else ROOT / "hosted-bundle" / "hosted_agent.py"
    embedded = {name: json.loads((ROOT / "data" / name).read_text(encoding="utf-8")) for name in DATA_FILES}
    parts = [
        '"""Dr Anselmo: bundle de un solo archivo para Agentverse Hosted (generado por tools/bundle_hosted.py, no editar)."""',
        "from __future__ import annotations",
        "",
    ]
    for mod in MODULES:
        src = strip_local_imports((ROOT / f"{mod}.py").read_text(encoding="utf-8"))
        # los módulos usan "anselmo_kb.search(...)": en el bundle es un alias a las funciones globales
        if mod == "anselmo_data":
            # JSON comprimido (zlib+base64) en líneas de 100 caracteres: ~3x más chico y sin líneas gigantes para el editor web
            blob = base64.b64encode(zlib.compress(json.dumps(embedded, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 9)).decode("ascii")
            wrapped = "\n".join(textwrap.wrap(blob, 100))
            src = src.replace(
                "_EMBEDDED: dict = {}",
                "import base64 as _b64\nimport zlib as _zlib\n\n_EMBEDDED_Z = '''\n" + wrapped + "\n'''\n_EMBEDDED: dict = json.loads(_zlib.decompress(_b64.b64decode(''.join(_EMBEDDED_Z.split()))).decode('utf-8'))",
            )
        parts.append(f"# {'=' * 20} {mod}.py {'=' * 20}\n{src}\n")
    parts.append(
        "# ==================== entrypoint ====================\n"
        "class anselmo_kb:  # noqa: N801  (alias de módulo para anselmo_specialist)\n"
        "    search = staticmethod(search)\n"
        "    short_title = staticmethod(short_title)\n"
        "    stats = staticmethod(stats)\n\n"
        'if __name__ == "__main__" and "--local-test" in sys.argv:\n'
        "    main()\n"
        "else:\n"
        "    agent = create_uagent(hosted=True)\n"
    )
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text("\n".join(parts), encoding="utf-8")
    print(f"bundle -> {target} ({target.stat().st_size // 1024} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
