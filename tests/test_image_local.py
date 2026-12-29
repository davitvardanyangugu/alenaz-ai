"""Mac-local image generation tests; no model, Draw Things install, or paid API needed."""
import base64
import io
import json
import os
import unittest
from unittest.mock import patch

import app as server
import alenaz_images as local_images


PNG = b"\x89PNG\r\n\x1a\n" + b"fake-png-contents"


class LocalImageTests(unittest.TestCase):
    def setUp(self):
        server.app.config["TESTING"] = True
        server.usage.clear()
        self.client = server.app.test_client()

    def environment(self, **updates):
        options = {
            "ALENAZ_CHAT_BACKEND": "ollama",
            "ALENAZ_IMAGE_BACKEND": "drawthings",
            "ALENAZ_PAID_FEATURES": "disabled",
            "ALENAZ_DRAWTHINGS_URL": "http://127.0.0.1:7860",
            "VERCEL": "",
        }
        options.update(updates)
        return patch.dict(os.environ, options)

    def test_image_url_only_accepts_loopback(self):
        with self.environment():
            self.assertEqual(
                local_images.drawthings_endpoint(),
                "http://127.0.0.1:7860/sdapi/v1/txt2img",
            )
        for forbidden in [
            "http://192.168.0.99:7860",
            "https://drawthings.example.org:7860",
            "http://localhost:7860/evil",
            "http://evil.example.com@127.0.0.1:7860/",
            "file:///private/etc/passwd",
            "http://localhost:7860?foo=bar",
            "http://localhost:0",
        ]:
            with self.subTest(url=forbidden), self.environment(ALENAZ_DRAWTHINGS_URL=forbidden):
                with self.assertRaises(ValueError):
                    local_images.drawthings_endpoint()

    def test_local_image_on_vercel_rejected_before_network_call(self):
        with self.environment(VERCEL="1"):
            self.assertFalse(local_images.drawthings_configured())
            with patch.object(server, "generate_drawthings_image") as generate:
                response = self.client.post("/api/image", json={"prompt": "An apple"})
                self.assertEqual(response.status_code, 503)
                generate.assert_not_called()

    def test_generate_drawthings_image_validates_and_limits_job(self):
        encoded = base64.b64encode(PNG).decode("ascii")
        seen = []

        def fake_open(request, timeout=None):
            seen.append((request, timeout))
            return io.BytesIO(json.dumps({"images": [encoded]}).encode("utf-8"))

        with self.environment(), patch.object(local_images, "urlopen", fake_open):
            result = local_images.generate_drawthings_image("A robot on a beach")
        self.assertEqual(result, "data:image/png;base64," + encoded)
        self.assertEqual(len(seen), 1)
        request, timeout = seen[0]
        self.assertEqual(request.full_url, "http://127.0.0.1:7860/sdapi/v1/txt2img")
        self.assertEqual(request.get_method(), "POST")
        self.assertEqual(timeout, 240)
        payload = json.loads(request.data)
        self.assertEqual(payload["width"], 512)
        self.assertEqual(payload["height"], 512)
        self.assertEqual(payload["steps"], 16)
        self.assertEqual(payload["batch_size"], 1)

    def test_reject_invalid_and_nonimage_results(self):
        invalid = [
            {},
            {"images": []},
            {"images": ["not base64!!!"]},
            {"images": [base64.b64encode(b"not an image").decode()]},
        ]
        for payload in invalid:
            with self.subTest(payload=payload), self.environment(), patch.object(
                local_images,
                "urlopen",
                return_value=io.BytesIO(json.dumps(payload).encode("utf-8")),
            ):
                with self.assertRaises(ValueError):
                    local_images.generate_drawthings_image("A forest")

    def test_local_image_works_when_paid_features_are_disabled(self):
        data = "data:image/png;base64," + base64.b64encode(PNG).decode()
        with self.environment(), \
                patch.object(server, "generate_drawthings_image", return_value=data) as image, \
                patch.object(server, "require_client", side_effect=AssertionError("Paid fallback!")):
            response = self.client.post("/api/image", json={"prompt": "An astronaut"})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json["image"], data)
            image.assert_called_once_with("An astronaut")
            health = self.client.get("/api/health")
            self.assertTrue(health.json["image_configured"])
            self.assertEqual(health.json["image_backend"], "drawthings")
            self.assertEqual(health.json["image_daily_limit"], server.LOCAL_IMAGE_DAILY_LIMIT)

    def test_busy_local_generator_is_not_launched_twice(self):
        with self.environment():
            acquired = server.LOCAL_IMAGE_JOB_LOCK.acquire(blocking=False)
            self.assertTrue(acquired)
            try:
                with patch.object(server, "generate_drawthings_image") as generate:
                    response = self.client.post("/api/image", json={"prompt": "A forest"})
                self.assertEqual(response.status_code, 429)
                generate.assert_not_called()
            finally:
                server.LOCAL_IMAGE_JOB_LOCK.release()

    def test_local_error_is_helpful_and_doesnt_leak_exception(self):
        with self.environment(), patch.object(
            server, "generate_drawthings_image", side_effect=RuntimeError("SECRET API SERVER TOKEN")
        ):
            response = self.client.post("/api/image", json={"prompt": "A forest"})
            self.assertEqual(response.status_code, 502)
            self.assertIn("Draw Things", response.json["error"])
            self.assertNotIn("SECRET API", response.json["error"])

    def test_paid_provider_is_still_default(self):
        with self.environment(ALENAZ_IMAGE_BACKEND="openai"):
            response = self.client.post("/api/image", json={"prompt": "An apple"})
            self.assertEqual(response.status_code, 503)
            self.assertIn("disabled", response.json["error"])


if __name__ == "__main__":
    unittest.main()
