"""Adaptador ACP. El modo local no inicia un agente ni contacta Agentverse."""
import asyncio
import json
import os
import time
from pathlib import Path

from uagents import Agent, Context, Protocol
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement, ChatMessage, EndSessionContent, MetadataContent,
    StartSessionContent, TextContent, chat_protocol_spec,
)
from uagents_core.contrib.protocols.chat.cards import (
    CtaAction, DetailCardPayload, create_card_content, extract_card_response,
)

ROOT = Path(__file__).resolve().parents[1]
TTL = 900
sessions = {}
protocol = Protocol(spec=chat_protocol_spec)
slots = asyncio.Semaphore(4)


def clean():
    for key, (expiry, _) in list(sessions.items()):
        if expiry <= time.monotonic():
            del sessions[key]


async def bridge(state, text):
    async with slots:
        proc = await asyncio.create_subprocess_exec(
            "node", "--import", "tsx", "agent/bridge.ts", cwd=ROOT,
            stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
        )
        try:
            out, _ = await asyncio.wait_for(proc.communicate(
                json.dumps({"estado": state, "text": text}).encode()), 15)
            return json.loads(out)
        finally:
            if proc.returncode is None:
                proc.kill()
                await proc.wait()


async def respond(key, text):
    clean()
    if text.strip().lower() in ("borrar", "nuevo"):
        sessions.pop(key, None)
        return ChatMessage(content=[TextContent("Caso borrado. Podés empezar otra consulta."), EndSessionContent()])
    if len(text) > 2000 or (len(sessions) >= 256 and key not in sessions):
        return ChatMessage(content=[TextContent("No se pudo procesar. Probá con un mensaje corto más tarde.")])
    try:
        result = await bridge(sessions.get(key, (None, {}))[1], text)
        sessions[key] = (time.monotonic() + TTL, result["estado"])
        blocks = [TextContent(result["text"])]
        if result["seleccion"] and os.getenv("AGENT_CARDS") == "1":
            blocks.append(create_card_content(DetailCardPayload(
                title="¿Para quién consultás?",
                ctas=[CtaAction(label=x, selection={"rol": x})
                      for x in ("Para mí", "Familiar", "Profesional")])))
        return ChatMessage(content=blocks)
    except (ValueError, OSError, TimeoutError, KeyError):
        return ChatMessage(content=[TextContent("El motor no está disponible. Volvé a intentar.")])


@protocol.on_message(ChatMessage)
async def receive(ctx: Context, sender: str, msg: ChatMessage):
    await ctx.send(sender, ChatAcknowledgement(acknowledged_msg_id=msg.msg_id))
    key = (sender, ctx.session)
    if any(isinstance(c, (StartSessionContent, EndSessionContent)) for c in msg.content):
        sessions.pop(key, None)
    if any(isinstance(c, EndSessionContent) for c in msg.content):
        return
    text = msg.text()
    for c in msg.content:
        if isinstance(c, MetadataContent):
            card = extract_card_response(c)
            if card and card.selection and "rol" in card.selection:
                text = str(card.selection["rol"])
    await ctx.send(sender, await respond(key, text))


@protocol.on_message(ChatAcknowledgement)
async def acknowledge(ctx: Context, sender: str, msg: ChatAcknowledgement):
    pass


async def local():
    print("Dr Anselmo · local. Escribí salir para cerrar.")
    while True:
        line = input("> ")
        if line == "salir":
            break
        print((await respond(("local", "terminal"), line)).text())


if __name__ == "__main__":
    if os.getenv("AGENT_NETWORK") == "1":
        agent = Agent(name="Dr Anselmo", seed=os.environ["AGENT_SEED"],
                      endpoint=os.environ["AGENT_ENDPOINT"], port=int(os.getenv("AGENT_PORT", "8000")),
                      enable_agent_inspector=False)
        agent.include(protocol, publish_manifest=True)

        @agent.on_interval(period=60)
        async def expire(ctx: Context):
            clean()

        agent.run()
    else:
        asyncio.run(local())
