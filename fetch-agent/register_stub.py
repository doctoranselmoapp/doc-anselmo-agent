"""Agentverse registration helper (starter-compatible)."""

from __future__ import annotations

import os
from urllib.parse import quote

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

from agent import ensure_event_loop, is_placeholder_seed
from disclaimer import AGENTVERSE_PROFILE_DISCLAIMER
from llm_client import resolve_llm_config


def get_agent_address() -> str:
    seed = os.getenv("AGENT_SEED", "").strip()
    if is_placeholder_seed(seed):
        return "(set a unique AGENT_SEED in .env first)"
    name = os.getenv("AGENT_NAME", "jubilate-ya")
    try:
        from uagents import Agent

        loop = ensure_event_loop()
        agent = Agent(name=name, seed=seed, loop=loop)
        return str(agent.address)
    except ImportError:
        return "(install requirements.txt to derive your live agent1q... address)"


def main() -> None:
    seed = os.getenv("AGENT_SEED", "").strip()
    handle = os.getenv("NEXT_PUBLIC_FETCH_HANDLE", "").strip().lstrip("@")
    address = get_agent_address()
    project_id = os.getenv("MS_PROJECT_ID", "").strip()
    ingest_key = os.getenv("MS_INGEST_KEY", "").strip()
    llm_cfg = resolve_llm_config()
    has_live_address = address.startswith("agent1")
    profile_url = (
        f"https://agentverse.ai/agents/details/{address}/profile"
        if has_live_address
        else "(derived once AGENT_SEED is set and requirements.txt is installed)"
    )

    print("=== Fetch.ai Registration Card ===")
    print(f"Agent name:         {os.getenv('AGENT_NAME', 'jubilate-ya')}")
    print(f"Agentverse address: {address}")
    print(f"Public profile URL: {profile_url}")
    if handle and handle not in ("", "your-agent-handle"):
        print(f"ASI:One handle:     @{handle}")
        print(f"Direct ASI:One URL: https://asi1.ai/ai/{quote(handle, safe='')}")
    else:
        print("ASI:One handle:     (set NEXT_PUBLIC_FETCH_HANDLE after claiming @handle)")
        print("Direct ASI:One URL: https://asi1.ai/ai/<your-handle>")
    print(
        f"Specialist:         {llm_cfg['provider']} | {llm_cfg['model_id']}"
    )
    print(
        f"Shipmas telemetry:  {'READY' if (project_id and ingest_key) else 'MISSING MS_PROJECT_ID / MS_INGEST_KEY'}"
    )
    print("")
    if is_placeholder_seed(seed):
        print("ACTION REQUIRED: generate a unique AGENT_SEED before running agent.py:")
        print('  python3 -c "import secrets; print(secrets.token_hex(24))"')
        print("")
    print("Verify locally:")
    print(
        '  python3 agent.py --local-test "Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?"'
    )
    print("")
    print("Next steps:")
    print("1. Run `python3 agent.py` (AGENT_MAILBOX=true) and connect Mailbox in Agentverse Inspector.")
    print("2. Test https://asi1.ai/ai/<handle> with the example prompt from README.")
    print("3. Paste profile URL into https://app.merryshipmas.com/ms/build and copy MS_* keys to .env.")
    print("")
    print("=== Agentverse Profile Disclaimer (copiar al README del perfil) ===")
    print(AGENTVERSE_PROFILE_DISCLAIMER.strip())


if __name__ == "__main__":
    main()