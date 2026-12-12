import os
import unittest
from unittest.mock import AsyncMock, patch
from uuid import uuid4
from types import SimpleNamespace
from uagents_core.contrib.protocols.chat.cards import extract_card
import main


class ProtocolTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        main.sessions.clear()
        os.environ["AGENT_EXPLICAR_IA"] = "0"

    @patch.dict(os.environ, AGENT_CARDS="1")
    async def test_acp(self):
        self.assertTrue(main.protocol.verify())
        ctx = SimpleNamespace(session=uuid4(), send=AsyncMock())
        m = main.ChatMessage(content=[main.StartSessionContent()])
        await main.receive(ctx, "a", m)
        self.assertEqual(ctx.send.await_args_list[0].args[1].acknowledged_msg_id, m.msg_id)
        self.assertIsNotNone(extract_card(ctx.send.await_args_list[1].args[1].content[1]))
        await main.receive(ctx, "a", main.ChatMessage(content=[main.EndSessionContent()]))
        self.assertFalse(main.sessions)

    async def test_herramientas(self):
        key = ("a", uuid4())
        for text in ("para mí", "60", "mujer", "20", "relación de dependencia", "ANSES", "PBA", "2"):
            msg = await main.respond(key, text)
        self.assertIn("30 − 20 = 10", msg.text())
        self.assertIn("8 años", msg.text())
        for text, expected in (("comparar 24", "30 − 24 = 6"), ("carpeta", "30 − 20 = 10"),
                               ("borrador", "[empleador"), ("buscar ciencias económicas PBA", "BO85mhkV")):
            self.assertIn(expected, (await main.respond(key, text)).text())
        self.assertNotIn("30 − 20", (await main.respond(("a", uuid4()), "carpeta")).text())
        await main.respond(key, "borrar")
        self.assertNotIn(key, main.sessions)
        main.sessions[key] = (0, {})
        main.clean()
        self.assertNotIn(key, main.sessions)

    async def test_docencia_no_activa_ejemplo(self):
        key = ("b", uuid4())
        await main.respond(key, "para mí")
        await main.respond(key, "docente")
        perfil = main.sessions[key][1]["perfil"]
        self.assertNotIn("simulado", perfil)
        self.assertEqual(perfil["actividades"], ["docente"])
        self.assertNotIn("edad", perfil)
        await main.respond(key, "ejemplo docente")
        self.assertEqual(main.sessions[key][1]["perfil"], perfil)
