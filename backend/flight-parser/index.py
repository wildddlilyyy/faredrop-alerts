"""Fetch the cheapest fare of next month's departures for one route and queue matching subscribers.

Log markers (used by CloudWatch metric filters): FARE_FETCH_FAILED, FARE_EMPTY, FARE_STALE.
A failed TWD fetch raises, so it also shows up as a Lambda error.
"""
import os, json, time, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone
from decimal import Decimal
import boto3
from boto3.dynamodb.conditions import Attr

UA = "Mozilla/5.0 (compatible; flight-notifier/1.0)"
secrets = boto3.client("secretsmanager")
sqs = boto3.client("sqs")
table = boto3.resource("dynamodb").Table(os.environ.get("SUBSCRIPTIONS_TABLE", "subscriptions_v2"))

class FareFetchError(Exception):
    pass

def parse_time(value):
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)

def usable(offer, now):
    """Drop cached offers that have expired or whose departure has already passed."""
    for field in ("expires_at", "departure_at"):
        moment = parse_time(offer.get(field)) if offer.get(field) else None
        if moment and moment <= now:
            return False
    return True

def fetch_cheapest(origin, destination, month, token, currency):
    q = urllib.parse.urlencode({"origin": origin, "destination": destination, "depart_date": month, "currency": currency})
    req = urllib.request.Request("https://api.travelpayouts.com/v1/prices/cheap?" + q,
        headers={"User-Agent": UA, "Accept": "application/json", "X-Access-Token": token})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            body = json.loads(r.read())
    except urllib.error.HTTPError as ex:
        raise FareFetchError("HTTP %d" % ex.code)
    except (OSError, ValueError) as ex:
        raise FareFetchError(type(ex).__name__)
    if not body.get("success"):
        raise FareFetchError("success false")
    offers = list(((body.get("data") or {}).get(destination) or {}).values())
    if not offers:
        print("FARE_EMPTY", origin, destination, month, currency)
        return None
    current = [o for o in offers if usable(o, datetime.now(timezone.utc))]
    if not current:
        print("FARE_STALE", origin, destination, month, currency, "offers", len(offers))
        return None
    best = min(current, key=lambda o: o["price"])
    return {"price": best["price"], "currency": currency.upper(), "airline": best.get("airline"),
            "depart_date": best.get("departure_at"), "return_date": best.get("return_at")}

def next_month():
    t = time.gmtime(time.time() + 8 * 3600)
    y, m = (t.tm_year + 1, 1) if t.tm_mon == 12 else (t.tm_year, t.tm_mon + 1)
    return "%04d-%02d" % (y, m)

def subscribers(route):
    items, kwargs = [], {"FilterExpression": Attr("route").eq(route)}
    while True:
        page = table.scan(**kwargs)
        items += page["Items"]
        if "LastEvaluatedKey" not in page:
            return items
        kwargs["ExclusiveStartKey"] = page["LastEvaluatedKey"]

def handler(event, context):
    origin, destination, route = event["origin"], event["destination"], event["route"]
    token = json.loads(secrets.get_secret_value(SecretId=os.environ.get("TRAVELPAYOUTS_SECRET", "flight/travelpayouts"))["SecretString"])["token"].strip()
    month = next_month()
    try:
        tw = fetch_cheapest(origin, destination, month, token, "twd")
    except FareFetchError as ex:
        print("FARE_FETCH_FAILED", route, month, "twd", ex)
        raise
    if not tw:
        return {"ok": True, "route": route, "month": month, "fare": None, "matched": 0}
    checked_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try:
        us = fetch_cheapest(origin, destination, month, token, "usd")
    except FareFetchError as ex:  # USD is only supplementary
        print("usd fetch failed", route, ex)
        us = None
    print(route, month, "cheapest", tw["price"], "TWD", "usd", us["price"] if us else None)
    items = subscribers(route)
    matched = 0
    for it in items:
        target = it.get("target_price")
        if target is None or target < Decimal(str(tw["price"])):
            continue
        # Only ids travel through the queue; the sender reads the current address and target itself.
        body = {"user_id": it["user_id"], "route": route, "cheapest": tw, "checked_at": checked_at}
        if us:
            body["cheapest_usd"] = us
        sqs.send_message(QueueUrl=os.environ["QUEUE_URL"], MessageBody=json.dumps(body))
        matched += 1
    print(route, "subscribers", len(items), "matched", matched)
    return {"ok": True, "route": route, "month": month, "fare": tw["price"], "matched": matched}
