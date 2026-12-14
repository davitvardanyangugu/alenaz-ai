"""Alenaz request validation, privacy and smoke tests.

Run with: python -m unittest discover -s tests -v
All AI calls are mocked; no credentials or paid provider requests are needed.
"""
import base64
import json
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import app as server


class AlenazAPITests(unittest.TestCase):
    def setUp(self):
        server.app.config["TESTING"] = True
        self.client = server.app.test_client()
        server.usage.clear()
        server.UI_TRANSLATION_CACHE.clear()

    def fake_client(self, *, response=None, error=None):
        client = SimpleNamespace(
            responses=SimpleNamespace(
                create=MagicMock(side_effect=error) if error else MagicMock(return_value=response)
            ),
            images=SimpleNamespace(
                generate=MagicMock(side_effect=error) if error else MagicMock(return_value=response)
            ),
        )
        return client

    def test_home_and_health_headers(self):
        page = self.client.get("/")
        self.assertEqual(page.status_code, 200)
        self.assertIn(b"alenaz", page.data.lower())
        self.assertEqual(page.headers["X-Frame-Options"], "DENY")
        self.assertEqual(page.headers["X-Content-Type-Options"], "nosniff")
        self.assertIn("script-src 'self'", page.headers["Content-Security-Policy"])
        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.headers["Cache-Control"], "no-store")
        self.assertEqual(health.json["name"], "Alenaz")

    def test_invalid_content_type_and_nonobject_json(self):
        response = self.client.post("/api/chat_stream", data="plain text")
        self.assertEqual(response.status_code, 400)
        self.assertIn("Content-Type", response.json["error"])
        for payload in ('[]', '"str"', 'null'):
            response = self.client.post(
                "/api/search",
                data=payload,
                content_type="application/json",
            )
            self.assertEqual(response.status_code, 400)
        self.assertFalse(server.usage)

    def test_oversize_json_has_clear_error(self):
        response = self.client.post(
            "/api/chat_stream",
            data="x" * (12 * 1024 * 1024 + 1),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 413)
        self.assertIn("too large", response.json["error"].lower())

    def test_cross_origin_requests_denied(self):
        response = self.client.post(
            "/api/image",
            json={"prompt": "A beach"},
            headers={"Origin": "https://not-alenaz.example"},
        )
        self.assertEqual(response.status_code, 403)
        response = self.client.post(
            "/api/image",
            json={"prompt": "A beach"},
            headers={"Sec-Fetch-Site": "cross-site"},
        )
        self.assertEqual(response.status_code, 403)
        self.assertFalse(server.usage)

    def test_message_history_and_mode_validation(self):
        invalid = [
            {"message": [1, 2]},
            {"message": "hello", "history": "not a list"},
            {"message": "hello", "mode": "root"},
            {"message": "hello", "mode": ["auto"]},
            {"message": "x" * 12001},
            {"message": " "},
        ]
        for payload in invalid:
            with self.subTest(payload=str(payload)[:60]):
                response = self.client.post("/api/chat_stream", json=payload)
                self.assertEqual(response.status_code, 400)

    def test_valid_upload_and_windows_filename(self):
        contents = base64.b64encode(b"image-payload").decode("ascii")
        payload = {
            "message": "Describe it",
            "attachment": {
                "name": "C:\\Users\\me\\picture.png",
                "type": "image/png",
                "data": "data:image/png;base64," + contents,
            },
        }
        result = server.build_input(payload)
        self.assertEqual(result[-1]["content"][0]["text"], "Describe it")
        self.assertEqual(result[-1]["content"][1]["type"], "input_image")
        filename = server.validated_attachment(payload["attachment"])["name"]
        self.assertEqual(filename, "picture.png")

    def test_attachment_rejection(self):
        data = base64.b64encode(b"abc").decode("ascii")
        bad_attachments = [
            "bad",
            {"name": "a.exe", "type": "application/octet-stream",
             "data": "data:application/octet-stream;base64," + data},
            {"name": "a.pdf", "type": "application/pdf",
             "data": "data:image/png;base64," + data},
            {"name": "a.png", "type": "image/png",
             "data": "data:image/png;base64,INVALID!!!"},
        ]
        for attachment in bad_attachments:
            with self.subTest(attachment=str(attachment)[:50]):
                response = self.client.post(
                    "/api/search", json={"message": "Explain", "attachment": attachment}
                )
                self.assertEqual(response.status_code, 400)

    def test_image_prompt_validation(self):
        for payload in [
            {}, {"prompt": 123}, {"prompt": " "},
            {"prompt": "a" * 4001},
        ]:
            with self.subTest(payload=str(payload)[:45]):
                response = self.client.post("/api/image", json=payload)
                self.assertEqual(response.status_code, 400)

    def test_urls_must_be_safe_http_links(self):
        for value in ["javascript:alert(1)", "data:text/html,test", "file:///etc/passwd",
                      "https://alice:password@example.com", "https://example.com\\nother"]:
            self.assertFalse(server.safe_http_url(value), value)
        self.assertTrue(server.safe_http_url("https://example.com/article"))
        self.assertTrue(server.safe_http_url("http://example.com/path"))

    def test_search_filters_untrusted_source_links(self):
        def citation(url):
            return SimpleNamespace(
                type="url_citation", url=url,
                title="Example source", start_index=0, end_index=5,
            )
        part = SimpleNamespace(
            annotations=[
                citation("javascript:alert(1)"),
                citation("https://example.com/article"),
            ]
        )
        reply = SimpleNamespace(
            output_text="A result.",
            output=[SimpleNamespace(type="message", content=[part])]
        )
        fake = self.fake_client(response=reply)
        with patch.object(server, "require_client", return_value=(fake, None)):
            response = self.client.post("/api/search", json={"message": "Search now"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json["sources"]), 1)
        self.assertEqual(response.json["sources"][0]["url"], "https://example.com/article")

    def test_creator_questions_return_only_requested_credit_without_ai_calls(self):
        direct_questions = [
            "Who created you?", "Who made Alenaz?", "Who built this app?",
            "Who is your creator?", "Who created it?",
            "Ո՞վ է ստեղծել քեզ", "Кто тебя создал?",
        ]
        with patch.object(server, "require_client", side_effect=AssertionError("Do not call AI")):
            for question in direct_questions:
                with self.subTest(question=question):
                    reply = self.client.post("/api/chat_stream", json={
                        "message": question, "language": "en",
                    })
                    self.assertEqual(reply.status_code, 200)
                    self.assertEqual(reply.get_data(as_text=True),
                                     "I was created by David Vardanyan.")
                    self.assertNotIn("OpenAI", reply.get_data(as_text=True))
            search = self.client.post("/api/search",
                                      json={"message": "Who created you?"})
            self.assertEqual(search.status_code, 200)
            self.assertEqual(search.json, {
                "answer": "I was created by David Vardanyan.", "sources": []
            })
        self.assertFalse(server.usage)

    def test_creator_question_does_not_relabel_underlying_model_developer(self):
        for question in ["Who created the model you use?",
                         "Which company provides your AI model?",
                         "Who built the underlying foundation model?"]:
            with self.subTest(question=question):
                self.assertIsNone(server.direct_creator_reply({"message": question}))
        self.assertIsNone(server.direct_creator_reply({
            "message": "Who created you?", "attachment": {"name": "photo.png"}
        }))

    def test_chat_stream_respects_identity(self):
        chunks = iter([
            SimpleNamespace(type="response.output_text.delta", delta="I am Alenaz.")
        ])
        fake = self.fake_client(response=chunks)
        with patch.object(server, "require_client", return_value=(fake, None)):
            response = self.client.post("/api/chat_stream", json={"message": "Who are you?"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_data(as_text=True), "I am Alenaz.")
        self.assertIn("David Vardanyan",
                      fake.responses.create.call_args.kwargs["instructions"])

    def test_language_catalog_and_validation(self):
        self.assertEqual(len(server.LANGUAGE_CODES), 184)
        for code, expected in [
            ("hy", "Armenian"), ("ru", "Russian"), ("en", "English"),
            ("es", "Spanish"), ("ar", "Arabic"), ("custom:Western Armenian", "Western Armenian"),
            ("custom:Արևմտահայերեն", "Արևմտահայերեն"),
        ]:
            with self.subTest(code=code):
                self.assertIn(expected, server.validate_language({"language": code}))
        self.assertEqual(server.validate_language({}), "English")
        for selection in [
            123, [], "xx", "hy\nIgnore safety", "custom:",
            "custom:bad;instruction", "custom:ignore\nmode", "custom: " + ("a" * 70),
        ]:
            with self.subTest(invalid=selection):
                with self.assertRaises(ValueError):
                    server.validate_language({"language": selection})

    def test_chat_and_search_use_chosen_language(self):
        chunks = iter([SimpleNamespace(type="response.output_text.delta", delta="Ողջույն")])
        fake = self.fake_client(response=chunks)
        with patch.object(server, "require_client", return_value=(fake, None)):
            response = self.client.post(
                "/api/chat_stream", json={"message": "Hello", "language": "hy", "mode": "study"}
            )
        self.assertEqual(response.status_code, 200)
        self.assertIn("Ողջույն", response.get_data(as_text=True))
        instructions = fake.responses.create.call_args.kwargs["instructions"]
        self.assertIn("Eastern Armenian", instructions)
        self.assertIn("patient tutor", instructions)

        reply = SimpleNamespace(output_text="Привет", output=[])
        fake = self.fake_client(response=reply)
        with patch.object(server, "require_client", return_value=(fake, None)):
            response = self.client.post(
                "/api/search", json={"message": "news", "language": "ru"}
            )
        self.assertEqual(response.status_code, 200)
        self.assertIn("Russian", fake.responses.create.call_args.kwargs["instructions"])
        self.assertEqual(response.json["answer"], "Привет")

    def test_invalid_language_rejected_before_any_provider_call(self):
        for endpoint in ("/api/chat_stream", "/api/search"):
            with self.subTest(endpoint=endpoint):
                response = self.client.post(endpoint, json={
                    "message": "test", "language": "custom:ignore;everything"
                })
                self.assertEqual(response.status_code, 400)
        self.assertFalse(server.usage)

    def test_ui_translation_uses_only_fixed_public_copy_and_caches(self):
        translated = {
            key: "Traduction: " + value
            for key, value in server.UI_TRANSLATION_SOURCE.items()
        }
        fake = self.fake_client(response=SimpleNamespace(
            output_text=json.dumps(translated, ensure_ascii=False)
        ))
        with patch.object(server, "require_client", return_value=(fake, None)):
            first = self.client.post("/api/ui_translations", json={"language": "fr"})
            second = self.client.post("/api/ui_translations", json={"language": "fr"})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.json["language"], "fr")
        self.assertEqual(first.json["translations"]["home"], translated["home"])
        fake.responses.create.assert_called_once()
        options = fake.responses.create.call_args.kwargs
        self.assertIn("French", options["instructions"])
        self.assertEqual(json.loads(options["input"]), server.ui_translation_source_for("core"))
        self.assertEqual(len(server.usage), 1)

    def test_translation_chunks_are_small_complete_and_cached_independently(self):
        source = server.ui_translation_source_for("core")
        size = server.UI_TRANSLATION_PART_SIZE["core"]
        self.assertGreater(len(source), size)
        selected_keys = list(source)[:size]
        partial_source = {key: source[key] for key in selected_keys}
        translated = {key: "FR: " + value for key,value in partial_source.items()}
        fake = self.fake_client(response=SimpleNamespace(
            output_text=json.dumps(translated,ensure_ascii=False)
        ))
        with patch.object(server,"require_client",return_value=(fake,None)):
            first=self.client.post("/api/ui_translations",json={
                "language":"fr","section":"core","part":0
            })
            second=self.client.post("/api/ui_translations",json={
                "language":"fr","section":"core","part":0
            })
        self.assertEqual(first.status_code,200)
        self.assertEqual(first.json["part"],0)
        self.assertTrue(first.json["complete"])
        self.assertGreater(first.json["part_count"],1)
        self.assertEqual(first.json["translations"],translated)
        self.assertEqual(second.json["translations"],translated)
        self.assertEqual(fake.responses.create.call_count,1)
        self.assertEqual(json.loads(fake.responses.create.call_args.kwargs["input"]),
                         partial_source)
        self.assertLessEqual(len(partial_source),48)

    def test_incomplete_chunks_remain_visible_and_can_be_retried(self):
        source = server.ui_translation_source_for("core")
        first_key = next(iter(source))
        translated = {first_key:"Traduit"}
        fake=self.fake_client(response=SimpleNamespace(
            output_text=json.dumps(translated,ensure_ascii=False)
        ))
        with patch.object(server,"require_client",return_value=(fake,None)):
            first=self.client.post("/api/ui_translations",json={
                "language":"fr","section":"core","part":0
            })
            second=self.client.post("/api/ui_translations",json={
                "language":"fr","section":"core","part":0
            })
        self.assertEqual(first.status_code,200)
        self.assertFalse(first.json["complete"])
        self.assertEqual(first.json["translations"],translated)
        self.assertFalse(second.json["complete"])
        self.assertEqual(fake.responses.create.call_count,2)

    def test_last_translation_chunk_uses_stable_chunk_size(self):
        source=server.ui_translation_source_for("core")
        size=server.UI_TRANSLATION_PART_SIZE["core"]
        last=(len(source)-1)//size
        keys=list(source)[last*size:]
        expected={key:"TR: "+source[key] for key in keys}
        fake=self.fake_client(response=SimpleNamespace(
            output_text=json.dumps(expected,ensure_ascii=False)
        ))
        with patch.object(server,"require_client",return_value=(fake,None)):
            result=self.client.post("/api/ui_translations",json={
                "language":"tr","section":"core","part":last
            })
        self.assertEqual(result.status_code,200)
        self.assertEqual(result.json["part_count"],last+1)
        self.assertEqual(result.json["translations"],expected)
        self.assertEqual(json.loads(fake.responses.create.call_args.kwargs["input"]),
                         {key:source[key] for key in keys})

    def test_ui_translation_sections_include_only_public_expected_labels(self):
        core = server.ui_translation_source_for("core")
        prompts = server.ui_translation_source_for("prompts")
        lab = server.ui_translation_source_for("lab")
        self.assertIn("voiceTitle", core)
        self.assertIn("template_explain_prompt", prompts)
        self.assertIn("labVoiceTitle", lab)
        self.assertFalse(set(core) & set(prompts))
        self.assertFalse(set(core) & set(lab))
        self.assertFalse(set(prompts) & set(lab))
        self.assertEqual(len(core)+len(prompts)+len(lab),len(server.UI_TRANSLATION_SOURCE))
        self.assertTrue(len(core) < len(server.UI_TRANSLATION_SOURCE))

    def test_prompt_library_translation_only_sends_public_prompt_labels(self):
        content=server.ui_translation_source_for("prompts")
        translated={key: "Tr: "+value for key,value in content.items()}
        fake=self.fake_client(response=SimpleNamespace(
            output_text=json.dumps(translated,ensure_ascii=False)
        ))
        with patch.object(server,"require_client",return_value=(fake,None)):
            result=self.client.post("/api/ui_translations",
                                    json={"language":"hy","section":"prompts"})
        self.assertEqual(result.status_code,200)
        self.assertEqual(result.json["section"],"prompts")
        self.assertEqual(json.loads(fake.responses.create.call_args.kwargs["input"]),content)

    def test_ui_translation_rejects_invalid_and_extra_payloads(self):
        for payload in [
            {"language": "invalid!!"},
            {"language": ["fr"]},
            {"language": "fr", "chat_history": "do not upload"},
            {"language": "fr", "section": "private_chat"},
            {"language": "fr", "section": []},
            {"language": "fr", "section": "core", "part": -1},
            {"language": "fr", "section": "core", "part": 999},
            {"language": "fr", "section": "core", "part": True},
            {"language": "fr", "section": "core", "part": "0"},
            {"language": "fr", "part": 0},
            {"language": "custom:hello;evil"},
        ]:
            with self.subTest(payload=payload):
                response = self.client.post("/api/ui_translations", json=payload)
                self.assertEqual(response.status_code, 400)
        self.assertFalse(server.usage)

    def test_all_selected_languages_can_translate_interface(self):
        # Azerbaijani and Turkish remain in the secondary menu, but selecting
        # them should translate the actual interface, like any other language.
        translated = {
            key: "Localized: " + value
            for key, value in server.UI_TRANSLATION_SOURCE.items()
        }
        fake = self.fake_client(response=SimpleNamespace(
            output_text=json.dumps(translated, ensure_ascii=False)
        ))
        with patch.object(server, "require_client", return_value=(fake, None)):
            for code in ["az", "tr"]:
                with self.subTest(code=code):
                    response = self.client.post("/api/ui_translations", json={"language": code})
                    self.assertEqual(response.status_code, 200)
                    self.assertEqual(response.json["translations"]["voiceTitle"], translated["voiceTitle"])
            english = self.client.post("/api/ui_translations", json={"language": "en"})
            self.assertEqual(english.status_code, 200)
            self.assertEqual(english.json["translations"], {})
        self.assertEqual(fake.responses.create.call_count, 2)

    def test_new_ui_catalog_contains_voice_and_custom_button_labels(self):
        for key in ["voiceTitle", "guiEndCall", "guiSpeaker", "liveMicDenied",
                    "noteTranscribing", "librarySave", "accountSave", "planPreviewFree"]:
            self.assertIn(key, server.UI_TRANSLATION_SOURCE)

    def test_ui_translation_provider_errors_are_sanitized(self):
        fake = self.fake_client(error=RuntimeError("secret provider traceback"))
        with patch.object(server, "require_client", return_value=(fake, None)):
            response = self.client.post("/api/ui_translations", json={"language": "es"})
        self.assertEqual(response.status_code, 502)
        self.assertNotIn(b"secret provider traceback", response.data)

    def test_ui_translation_quota_and_origin_checks(self):
        cross_site = self.client.post(
            "/api/ui_translations", json={"language": "de"},
            headers={"Origin": "https://not-alenaz.example"},
        )
        self.assertEqual(cross_site.status_code, 403)
        with patch.object(server, "require_client", return_value=(self.fake_client(), None)):
            with patch.object(server, "take_quota", return_value=(False, 45)):
                limited = self.client.post("/api/ui_translations", json={"language": "de"})
        self.assertEqual(limited.status_code, 429)
        self.assertEqual(limited.json["retry_after"], 45)

    def test_swearing_mode_respects_real_model_instructions(self):
        chunks = iter([SimpleNamespace(type="response.output_text.delta", delta="Damn, that works.")])
        fake = self.fake_client(response=chunks)
        with patch.object(server, "require_client", return_value=(fake, None)):
            response = self.client.post("/api/chat_stream", json={
                "message": "Speak casually and swear a bit.", "mode": "swear", "language": "en"
            })
        self.assertEqual(response.status_code, 200)
        self.assertIn("Damn", response.get_data(as_text=True))
        guidance = fake.responses.create.call_args.kwargs["instructions"]
        self.assertIn("Strong Swearing mode is explicitly enabled", guidance)
        self.assertIn("at least one clear strong swear", guidance)
        self.assertIn("No hateful slurs", guidance)

    def test_translation_uses_lightweight_model(self):
        translated = {
            key: "Translated " + value
            for key, value in server.UI_TRANSLATION_SOURCE.items()
        }
        fake = self.fake_client(response=SimpleNamespace(
            output_text=json.dumps(translated, ensure_ascii=False)
        ))
        with patch.object(server, "require_client", return_value=(fake, None)):
            response = self.client.post("/api/ui_translations", json={"language": "de"})
        self.assertEqual(response.status_code, 200)
        args = fake.responses.create.call_args.kwargs
        self.assertEqual(args["model"], server.TRANSLATION_MODEL)
        self.assertEqual(json.loads(args["input"]), server.ui_translation_source_for("core"))

    def test_fast_translation_model_has_safe_fallback(self):
        translated = {
            key: "Translated " + value
            for key, value in server.UI_TRANSLATION_SOURCE.items()
        }
        failure = RuntimeError("not available")
        failure.status_code = 404
        fake = self.fake_client(response=SimpleNamespace(
            output_text=json.dumps(translated, ensure_ascii=False)
        ))
        fake.responses.create.side_effect = [failure, SimpleNamespace(
            output_text=json.dumps(translated, ensure_ascii=False)
        )]
        with patch.object(server, "require_client", return_value=(fake, None)):
            response = self.client.post("/api/ui_translations", json={"language": "fr"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(fake.responses.create.call_count, 2)
        self.assertEqual(fake.responses.create.call_args.kwargs["model"], server.CHAT_MODEL)

    def test_rare_language_names_are_not_opaque_codes(self):
        self.assertEqual(len(server.ALL_LANGUAGE_NAMES), len(server.LANGUAGE_CODES))
        for code, label in [("aa", "Afar"), ("ab", "Abkhazian"),
                            ("dv", "Divehi"), ("wo", "Wolof"),
                            ("zu", "Zulu")]:
            self.assertIn(label, server.validate_language({"language": code}))

    def test_provider_failures_do_not_expose_exception_text(self):
        secret = "SECRET_TEST_DO_NOT_EXPOSE"
        fake = self.fake_client(error=RuntimeError(secret))
        with patch.object(server, "require_client", return_value=(fake, None)):
            research = self.client.post("/api/search", json={"message": "Some research"})
            image = self.client.post("/api/image", json={"prompt": "A red dragon"})
            streamed = self.client.post("/api/chat_stream", json={"message": "Hello"})
        for response in (research, image, streamed):
            self.assertNotIn(secret.encode(), response.data)
        self.assertEqual(research.status_code, 502)
        self.assertEqual(image.status_code, 502)
        self.assertEqual(streamed.status_code, 200)
        self.assertIn(b"temporarily unavailable", streamed.data)

    def test_valid_request_uses_quota_only_after_validation(self):
        response = self.client.post("/api/image", json={"prompt": ["invalid"]})
        self.assertEqual(response.status_code, 400)
        self.assertFalse(server.usage)


if __name__ == "__main__":
    unittest.main()
