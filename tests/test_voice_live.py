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
        self.assertEqual(result.json["provider_max_seconds"],3600)
        self.assertNotIn("max_seconds",result.json)
        self.assertNotIn("sk-server-secret",result.get_data(as_text=True))
        req=open_call.call_args.args[0]
        self.assertEqual(req.full_url,"https://api.openai.com/v1/realtime/client_secrets")
        self.assertIn("sk-server-secret",req.headers["Authorization"])
        body=json.loads(req.data)
        self.assertEqual(body["session"]["type"],"realtime")
        self.assertEqual(body["session"]["output_modalities"],["audio"])
        self.assertEqual(body["session"]["max_output_tokens"],4096)
        self.assertEqual(body["session"]["audio"]["input"]["turn_detection"]["eagerness"],"low")
        self.assertEqual(body["session"]["audio"]["input"]["turn_detection"]["interrupt_response"],False)
        self.assertIn("COMPLETE spoken answer",body["session"]["instructions"])
        self.assertNotIn("1-3 sentences",body["session"]["instructions"])
        self.assertEqual(body["session"]["audio"]["output"]["voice"],"marin")
        self.assertEqual(body["session"]["audio"]["input"]["transcription"]["model"],"gpt-transcribe")
        self.assertIn("Armenian letters",body["session"]["audio"]["input"]["transcription"]["prompt"])
        self.assertEqual(body["expires_after"]["seconds"],30)
        self.assertIn("Strong Swearing mode",body["session"]["instructions"])
        self.assertNotIn("sk-server-secret",json.dumps(body))

    def test_smart_voice_selects_full_realtime_model_by_explicit_request(self):
        cases = [
            ("balanced", server.REALTIME_MODEL),
            ("smart", server.REALTIME_SMART_MODEL),
        ]
        for quality, expected in cases:
            server.usage.clear()
            with self.subTest(quality=quality), \
                 patch.object(server, "get_api_key", return_value="sk-test"), \
                 patch.object(server, "urlopen", return_value=FakeSecretResponse()) as opened:
                response = self.browser.post("/api/voice/realtime_session", json={
                    "voice": "marin", "mode": "auto", "quality": quality
                })
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json["quality"],quality)
            self.assertEqual(response.json["model"], expected)
            provider_request = json.loads(opened.call_args.args[0].data)
            self.assertEqual(provider_request["session"]["model"], expected)
            prompt=provider_request["session"]["instructions"]
            self.assertIn("Do not invent historical dates", prompt)
            self.assertIn("there is no live web research tool connected", prompt)
            self.assertIn("reconsider it", prompt)

    def test_voice_ui_language_is_only_fallback_for_unclear_speech(self):
        with patch.object(server,"get_api_key",return_value="sk-test"), \
             patch.object(server,"urlopen",return_value=FakeSecretResponse()) as opened:
            reply=self.browser.post("/api/voice/realtime_session",json={
                "voice":"marin","mode":"auto","quality":"balanced","language":"hy"
            })
        self.assertEqual(reply.status_code,200)
        instructions=json.loads(opened.call_args.args[0].data)["session"]["instructions"]
        self.assertIn("selected interface language is Armenian",instructions)
        self.assertIn("actual language",instructions)

    def test_invalid_voice_ui_language_fails_before_provider(self):
        with patch.object(server,"get_api_key",side_effect=AssertionError("invalid language reached API")):
            for invalid in [[],None,"invent-your-own!",123]:
                reply=self.browser.post("/api/voice/realtime_session",json={
                    "voice":"marin","mode":"auto","quality":"balanced","language":invalid
                })
                self.assertEqual(reply.status_code,400)

    def test_invalid_realtime_voice_quality_fails_before_issuing_token(self):
        for quality in ("ultra", "", [], None, True, {"x": 1}):
            with self.subTest(quality=repr(quality)):
                with patch.object(server, "get_api_key", side_effect=AssertionError("Must not contact provider")):
                    reply=self.browser.post("/api/voice/realtime_session",json={
                        "voice":"marin", "mode":"auto", "quality":quality
                    })
                self.assertEqual(reply.status_code,400)
        self.assertFalse(server.usage)

    def test_realtime_remains_abuse_protected_but_not_beta_two_calls(self):
        self.assertGreaterEqual(server.REALTIME_HOURLY_LIMIT,12)
        self.assertLessEqual(server.REALTIME_HOURLY_LIMIT,30)
        self.assertEqual(server.REALTIME_PROVIDER_MAX_SECONDS,3600)
        self.assertFalse(hasattr(server,"REALTIME_CLIENT_MAX_SECONDS"))

    def test_quota_accepts_new_categories_without_keyerror(self):
        # Regression for the production traceback reported by Vercel.
        server.usage.clear()
        with server.app.test_request_context("/api/voice/realtime_session", method="POST"):
            ok, retry = server.take_quota("realtime", 2, 3600)
        self.assertTrue(ok)
        self.assertEqual(retry, 0)

    def test_voice_note_transcribes_using_native_writing_system(self):
        from io import BytesIO
        result=SimpleNamespace(text="Բարև, ինչպե՞ս ես")
        provider=SimpleNamespace(audio=SimpleNamespace(transcriptions=SimpleNamespace(
            create=MagicMock(return_value=result)
        )))
        with patch.object(server,"require_client",return_value=(provider,None)):
            response=self.browser.post("/api/voice/transcribe",data={
                "audio": (BytesIO(b"recording-data"), "test.m4a", "audio/mp4")
            },content_type="multipart/form-data")
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json["text"],"Բարև, ինչպե՞ս ես")
        args=provider.audio.transcriptions.create.call_args.kwargs
        self.assertIn("Do not translate to English",args["prompt"])


    def test_western_armenian_transcription_preserves_original_letters(self):
        from io import BytesIO
        result=SimpleNamespace(text="Բարեւ, ի՞նչպէս ես")
        audio=SimpleNamespace(transcriptions=SimpleNamespace(
            create=MagicMock(return_value=result)
        ))
        client=SimpleNamespace(audio=audio)
        with patch.object(server,"require_client",return_value=(client,None)):
            response=self.browser.post("/api/voice/transcribe",data={
                "audio": (BytesIO(b"mock-audio"),"western.m4a","audio/mp4"),
                "armenian_variant":"western",
            },content_type="multipart/form-data")
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json["text"],"Բարեւ, ի՞նչպէս ես")
        args=audio.transcriptions.create.call_args.kwargs
        self.assertIn("Western Armenian",args["prompt"])

    def test_western_and_eastern_armenian_live_preferences(self):
        for variant, term in (("western", "Western Armenian"),
                              ("eastern", "Eastern Armenian")):
            with self.subTest(variant=variant):
                server.usage.clear()
                with patch.object(server, "get_api_key", return_value="sk-test"), \
                     patch.object(server, "urlopen", return_value=FakeSecretResponse()) as open_call:
                    result=self.browser.post("/api/voice/realtime_session",json={
                        "voice":"marin", "mode":"auto", "armenian_variant":variant,
                    })
                self.assertEqual(result.status_code,200)
                request=json.loads(open_call.call_args.args[0].data)
                self.assertIn(term,request["session"]["instructions"])
                self.assertEqual(request["session"]["audio"]["output"]["voice"],"marin")
                self.assertNotIn("sk-test",result.get_data(as_text=True))

    def test_armenian_voice_variants_are_validated(self):
        for variant in ("fake", [], True, None, {"anything":"else"}):
            with self.subTest(variant=str(variant)):
                live=self.browser.post("/api/voice/realtime_session",json={
                    "voice":"marin","mode":"auto","armenian_variant":variant
                })
                self.assertEqual(live.status_code,400)
                tts=self.browser.post("/api/voice/speak",json={
                    "text":"Բարև", "voice":"marin", "armenian_variant":variant
                })
                self.assertEqual(tts.status_code,400)
                chat=self.browser.post("/api/chat_stream",json={
                    "message":"Բարեւ","voice_auto_language":True,"armenian_variant":variant
                })
                self.assertEqual(chat.status_code,400)
        invalid_audio=self.browser.post("/api/voice/transcribe",data={
            "armenian_variant":"unexpected",
        },content_type="multipart/form-data")
        self.assertEqual(invalid_audio.status_code,400)
        self.assertFalse(server.usage)

    def test_western_armenian_tts_preserves_spoken_text(self):
        result=SimpleNamespace(read=lambda: b"safe-mock-mp3")
        audio=SimpleNamespace(speech=SimpleNamespace(create=MagicMock(return_value=result)))
        client=SimpleNamespace(audio=audio)
        with patch.object(server,"require_client",return_value=(client,None)):
            reply=self.browser.post("/api/voice/speak",json={
                "text":"Բարեւ, ինչպէ՞ս ես։","voice":"marin",
                "armenian_variant":"western","speed":1.0
            })
        self.assertEqual(reply.status_code,200)
        self.assertEqual(reply.mimetype,"audio/mpeg")
        args=audio.speech.create.call_args.kwargs
        self.assertEqual(args["input"],"Բարեւ, ինչպէ՞ս ես։")
        self.assertIn("Western Armenian",args["instructions"])
        self.assertEqual(args["response_format"],"mp3")

    def test_spoken_chat_uses_selected_armenian_variant(self):
        fake=SimpleNamespace(responses=SimpleNamespace(create=MagicMock(
            return_value=iter([SimpleNamespace(type="response.output_text.delta", delta="Բարեւ")])
        )))
        with patch.object(server,"require_client",return_value=(fake,None)):
            reply=self.browser.post("/api/chat_stream",json={
                "message":"Բարեւ","voice_auto_language":True,
                "armenian_variant":"western"
            })
        self.assertEqual(reply.status_code,200)
        instructions=fake.responses.create.call_args.kwargs["instructions"]
        self.assertIn("Western Armenian",instructions)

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
