"""Find an exact Sandbox plan using the merchant credentials in the environment."""
import argparse
import os
import re
from decimal import Decimal
from urllib.error import HTTPError

from app import create_monthly_plan, paypal, sandbox_token


def matches(plan, tier):
    price_usd = {"Plus": "4.99", "Premium": "9.99"}[tier]
    cycles = plan.get("billing_cycles", [])
    if plan.get("status") != "ACTIVE" or plan.get("name") != f"Alenaz {tier} Monthly" or len(cycles) != 1:
        return False
    cycle = cycles[0]
    price = cycle.get("pricing_scheme", {}).get("fixed_price", {})
    fee = plan.get("payment_preferences", {}).get("setup_fee", {})
    return (
        cycle.get("tenure_type") == "REGULAR" and cycle.get("total_cycles") == 0
        and cycle.get("frequency") == {"interval_unit": "MONTH", "interval_count": 1}
        and price.get("currency_code") == "USD" and Decimal(price["value"]) == Decimal(price_usd)
        and Decimal(fee.get("value", "0")) == 0
    )


def find_plan(tier="Premium"):
    if os.getenv("VERCEL") and (os.getenv("VERCEL_ENV") != "preview"
            or os.getenv("VERCEL_GIT_COMMIT_REF") != "paypal-sandbox-checkout"):
        raise ValueError("Unexpected deployment scope")
    token = sandbox_token()
    print("Sandbox lookup: OAuth succeeded", flush=True)
    page = 1
    while True:
        result = paypal("/v1/billing/plans", token=token, query={"page": page, "page_size": 20})
        for item in result["plans"]:
            if item.get("name") != f"Alenaz {tier} Monthly" or item.get("status") != "ACTIVE":
                continue
            plan_id = item["id"]
            if not re.fullmatch(r"P-[A-Z0-9]+", plan_id):
                raise ValueError("Unexpected plan ID")
            plan = paypal("/v1/billing/plans/" + plan_id, token=token)
            if plan.get("id") != plan_id or not matches(plan, tier):
                continue
            product_id = plan["product_id"]
            if not re.fullmatch(r"PROD-[A-Z0-9]+", product_id):
                raise ValueError("Unexpected product ID")
            product = paypal("/v1/catalogs/products/" + product_id, token=token)
            if product.get("name") == f"Alenaz AI {tier}" and product.get("type") == "SERVICE":
                print("Sandbox lookup: confirmed", plan_id)
                return plan_id
        if not any(link.get("rel") == "next" for link in result.get("links", [])):
            print("Sandbox lookup: no exact match")
            return
        page += 1


if __name__ == "__main__":
    try:
        parser = argparse.ArgumentParser()
        parser.add_argument("--plus", action="store_true")
        parser.add_argument("--create-confirmed-plus", action="store_true")
        args = parser.parse_args()
        if args.create_confirmed_plus and not args.plus:
            parser.error("Confirmed Plus creation requires --plus")
        tier = "Plus" if args.plus else "Premium"
        existing = find_plan(tier)
        if not existing and args.create_confirmed_plus:
            result = create_monthly_plan("alenaz-plus-monthly-usd499-v1", tier)
            plan_id = result["plan_id"]
            token = sandbox_token()
            plan = paypal("/v1/billing/plans/" + plan_id, token=token)
            product = paypal("/v1/catalogs/products/" + result["product_id"], token=token)
            if (plan.get("id") != plan_id or plan.get("product_id") != product.get("id")
                    or product.get("type") != "SERVICE" or product.get("name") != "Alenaz AI Plus"
                    or not matches(plan, tier)):
                raise ValueError("Created Plus plan did not pass verification")
            print("Sandbox lookup: created and confirmed", plan_id)
    except Exception as exc:
        cause = exc.__cause__
        reason = f"HTTP {cause.code}" if isinstance(cause, HTTPError) else type(exc).__name__
        raise SystemExit(f"Sandbox lookup failed ({reason})") from None
