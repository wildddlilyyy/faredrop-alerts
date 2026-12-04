"""POST /unsubscribe: stop alerts from the link in an email, without signing in.

The link carries the subscription's own random token. Only POST changes anything, so mail
scanners that merely open links cannot unsubscribe anyone.
"""
import base64, hmac, json, os, re
import boto3
from boto3.dynamodb.conditions import Key

USER_ID = re.compile(r"[0-9a-fA-F-]{36}")
ROUTE = re.compile(r"[A-Z]{3}-[A-Z]{3}")
TOKEN = re.compile(r"[A-Za-z0-9_-]{20,64}")
table = boto3.resource("dynamodb").Table(os.environ.get("SUBSCRIPTIONS_TABLE", "subscriptions_v2"))

def reply(code, body):
    return {"statusCode": code, "headers": {"content-type": "application/json", "cache-control": "no-store"},
            "body": json.dumps(body)}

def parameters(event):
    # Mail apps' one-click POST puts u, r, t in the query string; the website sends JSON.
    values = dict(event.get("queryStringParameters") or {})
    raw = event.get("body") or ""
    try:
        if event.get("isBase64Encoded"):
            raw = base64.b64decode(raw).decode("utf-8")
        data = json.loads(raw)
        if isinstance(data, dict):
            values.update(data)
    except ValueError:
        pass
    return values

def handler(event, context):
    values = parameters(event)
    user_id, route, token = (str(values.get(k) or "") for k in ("u", "r", "t"))
    everything = values.get("all") is True
    if not (USER_ID.fullmatch(user_id) and ROUTE.fullmatch(route) and TOKEN.fullmatch(token)):
        return reply(400, {"error": "invalid link"})
    item = table.get_item(Key={"user_id": user_id, "route": route}, ConsistentRead=True).get("Item")
    if not item:
        # Already stopped. The token can no longer be checked, so it cannot stop other routes.
        if everything:
            return reply(410, {"error": "link expired"})
        return reply(200, {"ok": True, "removed": 0})
    if not hmac.compare_digest(str(item.get("unsub_token") or "").encode(), token.encode()):
        return reply(403, {"error": "invalid link"})
    routes = [route]
    if everything:
        found = table.query(KeyConditionExpression=Key("user_id").eq(user_id), ConsistentRead=True)["Items"]
        routes = [row["route"] for row in found]
    for name in routes:
        table.delete_item(Key={"user_id": user_id, "route": name})
    print("unsubscribed", len(routes))
    return reply(200, {"ok": True, "removed": len(routes)})
