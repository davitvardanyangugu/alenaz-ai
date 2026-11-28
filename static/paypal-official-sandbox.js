/* Official PayPal JavaScript SDK — Sandbox TEST checkout ONLY.
   The SDK owns PayPal and card checkout UI; never make counterfeit buttons.
   Never grants real subscription entitlements. */
(() => {
  "use strict";
  const status = document.getElementById("paypal-sdk-status");
  const buttons = document.getElementById("official-paypal-buttons");
  const card = document.getElementById("official-paypal-card");
  const cardNote = document.getElementById("paypal-card-note");
  const tier = document.body.dataset.paypalTier;
  if (!status || !buttons || !card || !["plus","premium"].includes(tier)) return;
  function tell(msg) { status.textContent = String(msg || ""); }
  async function api(path, options) {
    const response = await fetch(path, options || {cache:"no-store", credentials:"same-origin"});
    const value = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(value.error || value.message || "Sandbox service unavailable.");
    return value;
  }
  function paypalSdk(clientId) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const src = new URL("https://www.paypal.com/sdk/js");
      src.searchParams.set("client-id", clientId);
      src.searchParams.set("vault", "true");
      src.searchParams.set("intent", "subscription");
      src.searchParams.set("components", "buttons");
      script.src = src.href;
      script.async = true;
      script.onload = () => window.paypal?.Buttons
        ? resolve(window.paypal) : reject(new Error("PayPal SDK did not initialize."));
      script.onerror = () => reject(new Error("PayPal SDK could not load on this device."));
      document.head.appendChild(script);
    });
  }
  async function init() {
    tell("Checking PayPal Sandbox merchant and test subscription plan…");
    try {
      const config = await api("/api/paypal/public-sandbox-config?tier="+encodeURIComponent(tier));
      if (!config.enabled) {
        tell(config.message || "PayPal Sandbox checkout is not configured yet.");
        return;
      }
      if (!config.sandbox || config.tier !== tier ||
          !/^P-[A-Z0-9]{12,60}$/.test(config.plan_id)) {
        throw new Error("PayPal test plan configuration mismatch.");
      }
      const paypal = await paypalSdk(config.client_id);
      const behavior = {
        style: {shape:"rect", layout:"vertical", color:"gold", label:"subscribe"},
        createSubscription: async (_, actions) => {
          const session = await api("/api/paypal/public-sandbox-start", {
            method:"POST", credentials:"same-origin",
            headers:{"Content-Type":"application/json"},body:JSON.stringify({tier})
          });
          if (typeof session.checkout_ref !== "string" || session.checkout_ref.length < 24) {
            throw new Error("Unable to start secure Sandbox checkout.");
          }
          return actions.subscription.create({
            plan_id: config.plan_id, custom_id: session.checkout_ref
          });
        },
        onApprove: async data => {
          if (!/^I-[A-Z0-9]{6,45}$/.test(data?.subscriptionID || "")) {
            tell("PayPal did not return a valid test subscription.");
            return;
          }
          try {
            const result = await api("/api/paypal/public-sandbox-verify", {
              method:"POST", credentials:"same-origin",
              headers:{"Content-Type":"application/json"},
              body:JSON.stringify({subscription_id:data.subscriptionID})
            });
            tell(result.test_subscription_active
              ? "✓ PayPal Sandbox test subscription verified as ACTIVE. No real money was charged and no paid account was activated."
              : "Sandbox subscription status: "+result.status+". No paid access was granted.");
          } catch (error) { tell(error.message); }
        },
        onCancel: () => tell("PayPal Sandbox checkout cancelled. No charge."),
        onError: () => tell("PayPal Sandbox checkout could not finish. No paid account activated.")
      };
      let rendered = false;
      const p = paypal.Buttons({...behavior, fundingSource:paypal.FUNDING.PAYPAL});
      if (p.isEligible()) { await p.render("#official-paypal-buttons"); rendered = true; }
      if (paypal.FUNDING.CARD) {
        const c = paypal.Buttons({...behavior, fundingSource:paypal.FUNDING.CARD,
          style:{shape:"rect",layout:"vertical",color:"black",label:"subscribe"}});
        if (c.isEligible()) {
          await c.render("#official-paypal-card");
          cardNote.textContent = "PayPal renders this card option. Availability depends on Sandbox account and region.";
          rendered = true;
        } else {
          cardNote.textContent = "PayPal's official card funding option isn't eligible for this Sandbox merchant or buyer. We can't force it.";
        }
      }
      tell(rendered ? "Official PayPal Sandbox checkout ready. Use a Sandbox PERSONAL buyer. TEST FUNDS ONLY." :
        "PayPal determined that no checkout funding methods are eligible for this test account.");
    } catch (error) { tell(error.message || "Official PayPal Sandbox checkout isn't ready."); }
  }
  void init();
})();