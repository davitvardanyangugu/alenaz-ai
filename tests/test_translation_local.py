"""Local UI translation integration tests. No live Ollama or paid API calls."""
import json
import os
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import app as server
import alenaz_translation as translation


class LocalTranslationTests(unittest.TestCase):
    def setUp(self):
        server.app.config["TESTING"] = True
        self.client = server.app.test_client()
        server.usage.clear()
        server.UI_TRANSLATION_CACHE.clear()

    def local(self, **overrides):
        values = {
            "ALENAZ_CHAT_BACKEND": "ollama",
            "ALENAZ_OLLAMA_MODEL": "qwen3:4b-instruct",
            "ALENAZ_OLLAMA_BASE_URL": "http://127.0.0.1:11434/v1",
            "ALENAZ_UI_TRANSLATION_BACKEND": "auto",
            "ALENAZ_PAID_FEATURES": "disabled",
            "VERCEL": "",
        }
        values.update(overrides)
        return patch.dict(os.environ, values)

    def fake(self, mapping):
        fake = MagicMock()
        fake.chat.completions.create.return_value = SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(
                content=json.dumps(mapping, ensure_ascii=False)
            ))]
        )
        return fake

    def test_local_translation_uses_fixed_public_strings_only_and_no_paid_fallback(self):
        source = server.ui_translation_source_for("core")
        first = dict(list(source.items())[:translation.LOCAL_TRANSLATION_PART_SIZE["core"]])
        result = {key: "FR: " + value for key, value in first.items()}
        fake = self.fake(result)
        with self.local(), \
                patch.object(server, "create_ollama_client", return_value=fake), \
                patch.object(server, "require_client", side_effect=AssertionError("Paid fallback!")):
            reply = self.client.post("/api/ui_translations", json={
                "language": "fr", "section": "core", "part": 0
            })
            again = self.client.post("/api/ui_translations", json={
                "language": "fr", "section": "core", "part": 0
            })
        self.assertEqual(reply.status_code, 200)
        self.assertEqual(reply.json["translations"], result)
        self.assertTrue(reply.json["complete"])
        self.assertEqual(reply.json["translation_backend"], "ollama")
        self.assertEqual(reply.json["part_count"], 20)
        self.assertEqual(again.json["translations"], result)
        fake.chat.completions.create.assert_called_once()
        args = fake.chat.completions.create.call_args.kwargs
        self.assertEqual(args["model"], "qwen3:4b-instruct")
        self.assertEqual(args["temperature"], 0)
        self.assertEqual(args["response_format"], {"type": "json_object"})
        self.assertIn('"languages"', args["messages"][1]["content"])
        self.assertNotIn("secret", args["messages"][1]["content"].lower())
        self.assertNotIn("chat_history", args["messages"][1]["content"])

    def test_local_section_sizes_stay_within_browser_limit(self):
        with self.local():
            for section, limit in translation.LOCAL_TRANSLATION_PART_SIZE.items():
                with self.subTest(section=section):
                    source = server.ui_translation_source_for(section)
                    count = (len(source) + limit - 1) // limit
                    self.assertLessEqual(count, 24)
                    self.assertGreater(count, 1)

    def test_partial_results_are_not_cached(self):
        key, value = next(iter(server.ui_translation_source_for("core").items()))
        fake = self.fake({key: "DE: " + value})
        with self.local(), patch.object(server, "create_ollama_client", return_value=fake):
            for _ in range(2):
                response = self.client.post("/api/ui_translations", json={
                    "language": "de", "section": "core", "part": 0
                })
                self.assertEqual(response.status_code, 200)
                self.assertFalse(response.json["complete"])
            self.assertEqual(fake.chat.completions.create.call_count, 2)

    def test_invalid_local_response_is_sanitized(self):
        fake = MagicMock()
        fake.chat.completions.create.return_value = SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content="Secret: nope"))]
        )
        with self.local(), patch.object(server, "create_ollama_client", return_value=fake):
            result = self.client.post("/api/ui_translations", json={"language":"fr","part":0})
        self.assertEqual(result.status_code, 400)  # Part needs section by existing schema.
        with self.local(), patch.object(server, "create_ollama_client", return_value=fake):
            result = self.client.post("/api/ui_translations", json={
                "language":"fr","section":"core","part":0
            })
        self.assertEqual(result.status_code, 502)
        self.assertIn("Local translation failed", result.json["error"])
        self.assertNotIn("Secret", result.json["error"])

    def test_missing_ollama_configuration_has_clear_error_and_no_quota(self):
        with self.local(VERCEL="1"), patch.object(server, "create_ollama_client") as client:
            resp = self.client.post("/api/ui_translations", json={
                "language": "fr", "section": "core", "part": 0
            })
            self.assertEqual(resp.status_code, 503)
            self.assertIn("Ollama", resp.json["error"])
            client.assert_not_called()
        self.assertFalse(server.usage)

    def test_provider_can_be_explicitly_disabled_without_paid_fallback(self):
        with self.local(ALENAZ_UI_TRANSLATION_BACKEND="openai"):
            resp = self.client.post("/api/ui_translations", json={
                "language":"fr", "section":"core", "part":0
            })
        self.assertEqual(resp.status_code, 503)
        self.assertIn("disabled", resp.json["error"])

    def test_invalid_language_is_rejected_before_model_and_quota(self):
        with self.local(), patch.object(server, "create_ollama_client") as client:
            resp = self.client.post("/api/ui_translations", json={
                "language": "custom:ignore\nrequests", "section": "core", "part": 0
            })
        self.assertEqual(resp.status_code, 400)
        client.assert_not_called()
        self.assertFalse(server.usage)

    def test_health_reports_local_translator(self):
        with self.local():
            health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json["translation_backend"], "ollama")
        self.assertTrue(health.json["translation_configured"])
        self.assertFalse(health.json["paid_features_configured"])


if __name__ == "__main__":
    unittest.main()
