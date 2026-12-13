"""Voice note language detection and safe, limited Realtime session tests."""
import json
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import app as server


class FakeSecretResponse:
    def __enter__(self): return self
    def __exit__(self,*args): return None
    def read(self,limit): return b'{"value":"ek_safe-ephemeral-token"}'


class VoiceLiveTests(unittest.TestCase):
    def setUp(self):
        server.app.config["TESTING"]=True
        self.browser=server.app.test_client()
        server.usage.clear()

    def test_multilingual_voice_note_requests_reply_in_spoken_language(self):
        provider=SimpleNamespace(responses=SimpleNamespace(create=MagicMock(
            return_value=iter([SimpleNamespace(type="response.output_text.delta",delta="Բարև!")])
        )))
        with patch.object(server,"require_client",return_value=(provider,None)):
            result=self.browser.post("/api/chat_stream",json={
                "message":"Բարև, ո՞նց ես","history":[],"mode":"auto",
                "language":"en","voice_auto_language":True,
            })
            self.assertEqual(result.status_code,200)
            self.assertIn("Բարև",result.data.decode())
            instructions=provider.responses.create.call_args.kwargs["instructions"]
            self.assertIn("latest spoken message",instructions)
        bad=self.browser.post("/api/chat_stream",json={
            "message":"hello","voice_auto_language":"true"
        })
        self.assertEqual(bad.status_code,400)

    def test_realtime_session_returns_only_ephemeral_token(self):
        with patch.object(server,"get_api_key",return_value="sk-server-secret"), \
             patch.object(server,"urlopen",return_value=FakeSecretResponse()) as open_call:
            result=self.browser.post("/api/voice/realtime_session",json={
                "voice":"marin","mode":"swear"
            })
        self.assertEqual(result.status_code,200)
        self.assertEqual(result.json["client_secret"],"ek_safe-ephemeral-token")
        self.assertEqual(result.json["max_seconds"],240)
        self.assertNotIn("sk-server-secret",result.get_data(as_text=True))
        req=open_call.call_args.args[0]
        self.assertEqual(req.full_url,"https://api.openai.com/v1/realtime/client_secrets")
        self.assertIn("sk-server-secret",req.headers["Authorization"])
        body=json.loads(req.data)
        self.assertEqual(body["session"]["type"],"realtime")
        self.assertEqual(body["session"]["output_modalities"],["audio"])
        self.assertEqual(body["session"]["audio"]["output"]["voice"],"marin")
        self.assertEqual(body["expires_after"]["seconds"],30)
        self.assertIn("Strong Swearing mode",body["session"]["instructions"])
        self.assertNotIn("sk-server-secret",json.dumps(body))

    def test_realtime_validation_origin_and_missing_access(self):
        before=self.browser.post("/api/voice/realtime_session",json={
            "voice":"fake","mode":"auto"
        })
        self.assertEqual(before.status_code,400)
        denied=self.browser.post("/api/voice/realtime_session",json={
            "voice":"marin","mode":"auto"
        },headers={"Origin":"https://evil.example"})
        self.assertEqual(denied.status_code,403)
        with patch.object(server,"get_api_key",return_value=""):
            missing=self.browser.post("/api/voice/realtime_session",json={
                "voice":"marin","mode":"auto"
            })
        self.assertEqual(missing.status_code,503)
        self.assertFalse(server.usage)

    def test_realtime_quota_and_upstream_errors_do_not_leak_secret(self):
        with patch.object(server,"get_api_key",return_value="sk-test"), \
             patch.object(server,"urlopen",return_value=FakeSecretResponse()):
            for i in range(server.REALTIME_HOURLY_LIMIT):
                reply=self.browser.post("/api/voice/realtime_session",json={
                    "voice":"cedar","mode":"auto"
                })
                self.assertEqual(reply.status_code,200,i)
            blocked=self.browser.post("/api/voice/realtime_session",json={
                "voice":"cedar","mode":"auto"
            })
            self.assertEqual(blocked.status_code,429)

        server.usage.clear()
        with patch.object(server,"get_api_key",return_value="sk-test"), \
             patch.object(server,"urlopen",side_effect=RuntimeError("TOP_SECRET_PROVIDER_ERROR")):
            error=self.browser.post("/api/voice/realtime_session",json={
                "voice":"cedar","mode":"auto"
            })
        self.assertEqual(error.status_code,502)
        self.assertNotIn("TOP_SECRET_PROVIDER_ERROR",error.get_data(as_text=True))


if __name__=="__main__":
    unittest.main()
