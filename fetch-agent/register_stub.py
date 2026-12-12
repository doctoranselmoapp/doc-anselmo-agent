"""
Ayudante de registro en Agentverse.
Imprime la dirección agent1q..., la URL canónica del perfil, el link de ASI:One y un chequeo de preparación.
No crea cuentas ni registra nada: solo lee el entorno.
"""

from __future__ import annotations

import os
from urllib.parse import quote

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

from agent import is_placeholder_seed
from llm_client import resolve_llm_config


def get_agent_address() -> str:
    seed = os.getenv("AGENT_SEED", "").strip()
    if is_placeholder_seed(seed):
        return "(set a unique AGENT_SEED in .env first)"
    name = os.getenv("AGENT_NAME", "dr-anselmo")
    try:
        from uagents import Agent

        return str(Agent(name=name, seed=seed).address)
    except ImportError:
        return "(install requirements.txt to derive your live agent1q... address)"


def main() -> None:
    seed = os.getenv("AGENT_SEED", "").strip()
    handle = os.getenv("NEXT_PUBLIC_FETCH_HANDLE", "").strip().lstrip("@")
    address = get_agent_address()
    project_id = os.getenv("MS_PROJECT_ID", "").strip()
    ingest_key = os.getenv("MS_INGEST_KEY", "").strip()
    llm_cfg = resolve_llm_config()
    live = address.startswith("agent1")
    profile_url = f"https://agentverse.ai/agents/details/{address}/profile" if live else "(derived once AGENT_SEED is set and requirements.txt is installed)"

    print("=== Dr Anselmo: Fetch.ai Registration Card ===")
    print(f"Agent name:         {os.getenv('AGENT_NAME', 'dr-anselmo')}")
    print(f"Agentverse address: {address}")
    print(f"Public profile URL: {profile_url}")
    if handle and handle != "your-agent-handle":
        print(f"ASI:One handle:     @{handle} (claim it on Agentverse first)")
        print(f"Direct ASI:One URL: https://asi1.ai/ai/{quote(handle, safe='')}")
    else:
        print("ASI:One handle:     (not set: put NEXT_PUBLIC_FETCH_HANDLE in .env after claiming the @handle)")
    llm_line = f"{llm_cfg['provider']} | {', '.join(llm_cfg['models'])}" if llm_cfg["provider"] != "none" else "none (the deterministic rules engine answers on its own)"
    print(f"Optional LLM:       {llm_line}")
    print(f"Shipmas telemetry:  {'READY' if (project_id and ingest_key) else 'MISSING MS_PROJECT_ID / MS_INGEST_KEY'}")
    print("")
    if is_placeholder_seed(seed):
        print("ACTION REQUIRED: generate a unique AGENT_SEED before running agent.py:")
        print('  python3 -c "import secrets; print(secrets.token_hex(24))"')
        print("")
    print("Next steps:")
    print("1. python3 agent.py  -> open the Agent Inspector URL it prints -> Connect -> Mailbox.")
    print("2. Paste AGENTVERSE_README.md into the agent's profile README and enable the Chat Protocol.")
    print("3. Test on https://asi1.ai (use the agent1q... address first if the @handle is still indexing) and confirm a <15s reply.")
    print("4. Paste the public profile URL into https://app.merryshipmas.com/ms/build and copy MS_PROJECT_ID + MS_INGEST_KEY into .env.")


if __name__ == "__main__":
    main()
