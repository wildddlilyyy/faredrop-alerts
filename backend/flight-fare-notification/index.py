"""Send one price alert per queued match, after checking the subscription still wants it.

A message may wait in the queue (or be retried) while the user cancels, changes the target or
changes address, so the subscription is read again right before sending.
"""
import hashlib, json, os, secrets, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timezone, timedelta
from decimal import Decimal
import boto3
from boto3.dynamodb.conditions import Key

from email_template import render

UA = "Mozilla/5.0 (compatible; flight-notifier/1.0)"
secrets_manager = boto3.client("secretsmanager")
dynamodb = boto3.resource("dynamodb")
subscriptions = dynamodb.Table(os.environ.get("SUBSCRIPTIONS_TABLE", "subscriptions_v2"))
history = dynamodb.Table(os.environ.get("HISTORY_TABLE", "notification_history"))
SITE_URL = os.environ.get("SITE_URL", "https://foxbellfly.com").rstrip("/")

def parse_stamp(value):
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)

def skip_reason(msg, now):
    """Why a queued message can no longer be sent, judged from the message alone."""
    if not msg.get("user_id") or not msg.get("route"):
        return "no owner"
    checked = parse_stamp(msg.get("checked_at"))
    max_age = timedelta(hours=float(os.environ.get("MAX_FARE_AGE_HOURS", "3")))
    if not checked or now - checked > max_age:
        return "stale fare"
    depart = msg["cheapest"].get("depart_date")
    departs = parse_stamp(depart) if depart else None
    if departs and departs <= now:
        return "departed"
    return None

def should_send(pk, price):
    rows = history.query(KeyConditionExpression=Key("pk").eq(pk), ScanIndexForward=False, Limit=1)["Items"]
    if not rows:
        return True
    last = rows[0]
    sent = datetime.strptime(last["sent_at"], "%Y-%m-%dT%H:%M:%S.%fZ").replace(tzinfo=timezone.utc)
    floor = timedelta(hours=float(os.environ.get("NOTIFY_FLOOR_HOURS", "24")))
    if datetime.now(timezone.utc) - sent >= floor:
        return True
    old = Decimal(last["price"])
    pct = Decimal(os.environ.get("REALERT_PCT", "20"))
    drop = Decimal(os.environ.get("REALERT_ABS_TWD", "2000"))
    return price <= old * (1 - pct / 100) or old - price >= drop

def unsubscribe_token(sub):
    if sub.get("unsub_token"):
        return sub["unsub_token"]
    return subscriptions.update_item(
        Key={"user_id": sub["user_id"], "route": sub["route"]},
        UpdateExpression="SET unsub_token=if_not_exists(unsub_token, :k)",
        ConditionExpression="attribute_exists(user_id)",
        ExpressionAttributeValues={":k": secrets.token_urlsafe(24)},
        ReturnValues="ALL_NEW")["Attributes"]["unsub_token"]

def links(sub):
    query = urllib.parse.urlencode({"u": sub["user_id"], "r": sub["route"], "t": unsubscribe_token(sub)})
    # The page link keeps the token after "#", so it never reaches web server or analytics logs.
    page = SITE_URL + "/unsubscribe#" + query
    one_click = os.environ["UNSUBSCRIBE_API_URL"] + "?" + query
    return page, one_click

def send(cfg, sub, msg):
    page, one_click = links(sub)
    subject, body, text = render(msg, sub["target_price"], SITE_URL, page)
    payload = {"from": cfg["from"], "to": sub["email"], "subject": subject, "html": body, "text": text,
               "headers": {"List-Unsubscribe": "<" + one_click + ">", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click"}}
    # A retry of the same queued match reuses this key, so Resend does not deliver it twice.
    identity = "|".join(str(v) for v in (sub["user_id"], sub["route"], msg["checked_at"], msg["cheapest"]["price"],
                                         sub["target_price"], sub["email"]))
    request = urllib.request.Request("https://api.resend.com/emails", data=json.dumps(payload).encode(), method="POST",
        headers={"Authorization": "Bearer " + cfg["api_key"].strip(), "Content-Type": "application/json",
                 "User-Agent": UA, "Idempotency-Key": "fare-" + hashlib.sha256(identity.encode()).hexdigest()})
    with urllib.request.urlopen(request, timeout=10) as r:
        print("RESEND_OK", r.status, sub["route"], msg["cheapest"]["price"], r.read().decode())

def handler(event, context):
    cfg = json.loads(secrets_manager.get_secret_value(SecretId=os.environ.get("RESEND_SECRET", "flight/resend"))["SecretString"])
    for record in event["Records"]:
        msg = json.loads(record["body"])
        reason = skip_reason(msg, datetime.now(timezone.utc))
        if reason:
            print("skipped", reason, msg.get("route"))
            continue
        route, price = msg["route"], Decimal(str(msg["cheapest"]["price"]))
        sub = subscriptions.get_item(Key={"user_id": msg["user_id"], "route": route}, ConsistentRead=True).get("Item")
        if not sub or not sub.get("email"):
            print("skipped cancelled", route)
            continue
        if price > sub["target_price"]:
            print("skipped above target", route, price)
            continue
        pk = msg["user_id"] + "#" + route
        if not should_send(pk, price):
            print("skipped (deduped)", route, price)
            continue
        try:
            send(cfg, sub, msg)
        except urllib.error.HTTPError as ex:
            detail = ex.read().decode(errors="replace")[:300]
            if ex.code == 429 or ex.code >= 500:
                print("RESEND_RETRY", ex.code, detail)
                raise
            print("RESEND_DROP", ex.code, detail)
            continue
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")
        history.put_item(Item={"pk": pk, "sent_at": now, "user_id": msg["user_id"], "route": route,
                               "price": price, "currency": "TWD"})
    return {"ok": True}
