"""Shared/pretranslated label packs: no live AI or paid API required."""
import os
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import app as server
import alenaz_locale_packs as packs
import alenaz_translation as trans


class LocalePacksTests(unittest.TestCase):
    def setUp(self):
        server.app.config["TESTING"] = True
        self.client = server.app.test_client()
        server.usage.clear()
        server.UI_TRANSLATION_CACHE.clear()
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.env = patch.dict(os.environ, {
            "ALENAZ_LOCALE_PACK_CACHE_DIR": self.directory.name,
            "ALENAZ_CHAT_BACKEND": "ollama",
            "ALENAZ_UI_TRANSLATION_BACKEND": "auto",
            "ALENAZ_OLLAMA_BASE_URL": "http://127.0.0.1:11434/v1",
            "ALENAZ_OLLAMA_MODEL": "qwen3:4b-instruct",
            "ALENAZ_PAID_FEATURES": "disabled",
            "VERCEL": "",
        })
        self.env.start()
        self.addCleanup(self.env.stop)

    def test_fast_pack_endpoint_is_empty_before_any_translation(self):
        result = self.client.get("/api/ui_locale_pack?language=fr")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json["translations"], {})
        self.assertFalse(result.json["complete"])
        self.assertFalse(result.json["complete_sections"]["core"])

    def test_persisted_full_core_pack_downloads_in_one_get(self):
        core = server.ui_translation_source_for("core")
        translated = {key: "FR: "+value for key,value in core.items()}
        self.assertTrue(packs.save_pack("fr", translated, server.UI_TRANSLATION_SOURCE,
                                        server.LANGUAGE_CODES))
        result = self.client.get("/api/ui_locale_pack?language=fr")
        self.assertEqual(result.status_code, 200)
        self.assertFalse(result.json["complete"])
        self.assertTrue(result.json["complete_sections"]["core"])
        self.assertFalse(result.json["complete_sections"]["prompts"])
        self.assertEqual(result.json["translations"]["home"], translated["home"])

    def test_completed_pack_skips_ollama_even_when_server_is_down(self):
        core = server.ui_translation_source_for("core")
        first = dict(list(core.items())[:trans.LOCAL_TRANSLATION_PART_SIZE["core"]])
        self.assertTrue(packs.save_pack("de", {key:"DE: "+value for key,value in first.items()},
                                        server.UI_TRANSLATION_SOURCE, server.LANGUAGE_CODES))
        # A previously translated batch must never need the model or paid API.
        with patch.object(server,"create_ollama_client",side_effect=AssertionError("called model")):
            result = self.client.post("/api/ui_translations",json={
                "language":"de","section":"core","part":0
            })
        self.assertEqual(result.status_code,200)
        self.assertTrue(result.json["complete"])
        self.assertEqual(len(result.json["translations"]),len(first))
        self.assertFalse(server.usage)

    def test_translated_chunk_survives_flask_memory_cache_reset(self):
        source=server.ui_translation_source_for("core")
        first=dict(list(source.items())[:trans.LOCAL_TRANSLATION_PART_SIZE["core"]])
        fake=MagicMock()
        fake.chat.completions.create.return_value = SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(
                content=__import__("json").dumps({key:"ES: "+value for key,value in first.items()})
            ))]
        )
        with patch.object(server,"create_ollama_client",return_value=fake):
            result=self.client.post("/api/ui_translations",json={
                "language":"es","section":"core","part":0
            })
            self.assertEqual(result.status_code,200)
            self.assertTrue(result.json["complete"])
            server.UI_TRANSLATION_CACHE.clear()
            second=self.client.post("/api/ui_translations",json={
                "language":"es","section":"core","part":0
            })
        self.assertEqual(second.status_code,200)
        self.assertEqual(fake.chat.completions.create.call_count,1)

    def test_pack_source_change_invalidates_old_translations(self):
        source={"home":"Home","newChat":"New chat"}
        supported={"en","fr"}
        self.assertTrue(packs.save_pack("fr",{"home":"Accueil"},source,supported))
        self.assertEqual(packs.read_pack("fr",source,supported)["home"],"Accueil")
        self.assertEqual(packs.read_pack("fr",{**source,"home":"Start"},supported),{})

    def test_reject_invalid_language_names_and_private_contents(self):
        source={"home":"Home"}
        supported={"en","fr","xx"}
        self.assertFalse(packs.save_pack("../../secrets",{"home":"Oops"},source,supported))
        self.assertFalse(packs.save_pack("xx",{"message":"private chat"},source,supported))
        self.assertEqual(packs.read_pack("../../secrets",source,supported),{})
        result = self.client.get("/api/ui_locale_pack?language=invalid!")
        self.assertEqual(result.status_code, 400)

    def test_chat_selected_language_is_separate_from_user_prompt(self):
        message = server.instructions_for("auto","French")
        self.assertIn("entire new assistant response",message)
        self.assertIn("French",message)
        self.assertIn("separate from the language the user typed",message)
        self.assertEqual(server.direct_creator_reply({
            "message":"Who created you?","language":"fr"
        }),"J’ai été créé par David Vardanyan.")
        self.assertEqual(server.direct_creator_reply({
            "message":"Who created you?","language":"en"
        }),server.CREATOR_REPLY)


if __name__=="__main__":
    unittest.main()
