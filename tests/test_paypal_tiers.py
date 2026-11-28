"""Plus/Premium PayPal Sandbox tier isolation regression tests; no network calls."""
import os
import unittest
from unittest.mock import patch
import app as server

class SandboxTierTests(unittest.TestCase):
    env = {
        "VERCEL_ENV": "preview", "PAYPAL_MODE": "sandbox",
        "PAYPAL_CLIENT_ID": "A" * 40,
        "PAYPAL_CLIENT_SECRET": "secret-do-not-share",
        "PAYPAL_PREMIUM_PLAN_ID": "P-1111111111111111111",
        "PAYPAL_PLUS_PLAN_ID": "P-2222222222222222222",
        "ALENAZ_SANDBOX_SESSION_SECRET": "S" * 48,
    }

    def setUp(self):
        server.app.config["TESTING"] = True
        self.original_secret = server.app.secret_key
        server.app.secret_key = "S" * 48
        self.client = server.app.test_client()
        server.usage.clear()

    def tearDown(self):
        server.app.secret_key = self.original_secret

    def test_two_tiers_get_different_plan_ids_and_prices(self):
        with patch.dict(os.environ, self.env, clear=True), patch.object(
            server, "verify_sandbox_plan", return_value=True
        ) as plan:
            plus = self.client.get("/api/paypal/sandbox-config?tier=plus")
            premium = self.client.get("/api/paypal/sandbox-config?tier=premium")
        self.assertEqual(plus.json["plan_id"], self.env["PAYPAL_PLUS_PLAN_ID"])
        self.assertEqual(plus.json["price_usd"], "4.99")
        self.assertEqual(premium.json["plan_id"], self.env["PAYPAL_PREMIUM_PLAN_ID"])
        self.assertEqual(premium.json["price_usd"], "9.99")
        self.assertEqual(plan.call_args_list[0].kwargs["expected_price"], "4.99")
        self.assertEqual(plan.call_args_list[1].kwargs["expected_price"], "9.99")

    def test_plus_missing_plan_disables_plus_not_premium(self):
        env = dict(self.env)
        env.pop("PAYPAL_PLUS_PLAN_ID")
        with patch.dict(os.environ, env, clear=True), patch.object(
            server, "verify_sandbox_plan", return_value=True
        ):
            plus = self.client.get("/api/paypal/sandbox-config?tier=plus")
            premium = self.client.get("/api/paypal/sandbox-config?tier=premium")
        self.assertFalse(plus.json["enabled"])
        self.assertIn("PAYPAL_PLUS_PLAN_ID (Sandbox)", plus.json["missing"])
        self.assertTrue(premium.json["enabled"])

    def test_plus_is_not_premium(self):
        with self.client.session_transaction() as sess:
            sess["sandbox_checkout_ref"] = "nonce-from-the-sandbox-checkout-123"
            sess["sandbox_checkout_tier"] = "plus"
            sess["sandbox_subscription_id"] = "I-1234567890123"
        with patch.dict(os.environ, self.env, clear=True), patch.object(
            server, "verify_test_subscription", return_value={"sandbox_verified": True, "status": "ACTIVE"}
        ) as verify:
            status = self.client.get("/api/paypal/sandbox-entitlement")
        self.assertTrue(status.json["test_plus_active"])
        self.assertFalse(status.json["test_premium_active"])
        self.assertEqual(status.json["tier"], "plus")
        self.assertEqual(verify.call_args.args[3], self.env["PAYPAL_PLUS_PLAN_ID"])

    def test_no_unauthorized_plus_agent_instructions(self):
        with self.client.session_transaction() as sess:
            sess["sandbox_checkout_ref"] = "nonce-from-the-sandbox-checkout-123"
            sess["sandbox_checkout_tier"] = "plus"
            sess["sandbox_subscription_id"] = "I-1234567890123"
        with patch.dict(os.environ, self.env, clear=True), patch.object(
            server, "verify_test_subscription", return_value={"sandbox_verified": True, "status": "ACTIVE"}
        ):
            response = self.client.post("/api/chat_stream", json={
                "message": "hi", "personalization": {"persona": "friendly", "agent_instructions": "premium only"}
            })
        self.assertEqual(response.status_code, 403)
        self.assertIn(b"Premium", response.data)

    def test_checkout_page_uses_tier_price(self):
        with patch.dict(os.environ, self.env, clear=True):
            plus = self.client.get("/checkout/plus")
            premium = self.client.get("/checkout/premium")
        self.assertEqual(plus.status_code, 200)
        self.assertIn(b"$4.99 USD per month", plus.data)
        self.assertIn(b'data-checkout-tier="plus"', plus.data)
        self.assertIn(b"$9.99 USD per month", premium.data)
        self.assertIn(b'data-checkout-tier="premium"', premium.data)

    def test_bad_tier_and_live_mode_never_create_checkout(self):
        with patch.dict(os.environ, self.env, clear=True):
            for payload in ({"tier": "live"}, {"tier": "free"}, {"tier": "plus", "other": True}):
                response = self.client.post("/api/paypal/sandbox-start", json=payload)
                self.assertEqual(response.status_code, 400)
            self.assertEqual(self.client.get("/api/paypal/sandbox-config?tier=live").status_code, 400)
        with patch.dict(os.environ, dict(self.env, VERCEL_ENV="production"), clear=True):
            self.assertEqual(self.client.post("/api/paypal/sandbox-start", json={"tier":"plus"}).status_code, 503)
            self.assertFalse(self.client.get("/api/paypal/sandbox-config?tier=plus").json["enabled"])

if __name__ == "__main__":
    unittest.main()
