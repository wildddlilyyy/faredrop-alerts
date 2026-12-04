import json, os, re, urllib.request, urllib.error
from decimal import Decimal
import boto3
from boto3.dynamodb.conditions import Key

BEARER = re.compile(r"Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)")
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]
# Keyed by Supabase user id, so ownership survives an email change and is never inherited by it.
table = boto3.resource("dynamodb").Table(os.environ.get("SUBSCRIPTIONS_TABLE", "subscriptions_v2"))

def reply(code, body):
    return {"statusCode": code, "headers": {"content-type": "application/json", "cache-control": "no-store"},
            "body": json.dumps(body, default=lambda v: int(v) if isinstance(v, Decimal) else str(v))}

# --- sign-in check (keep identical in flight-save-subscription and flight-list-subscriptions) ---
class AuthError(Exception):
    def __init__(self, status):
        super().__init__(status)
        self.status = status

def authenticated_user(event):
    """Return (user id, email) of the signed-in Supabase user. Never trust either one sent by the caller."""
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    header = headers.get("authorization") or ""
    match = BEARER.fullmatch(header) if len(header) <= 8192 else None
    if not match:
        raise AuthError(401)
    request = urllib.request.Request(SUPABASE_URL + "/auth/v1/user", headers={
        "apikey": SUPABASE_KEY, "Authorization": "Bearer " + match.group(1),
        "User-Agent": "flight-api/1.0", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            user = json.loads(response.read())
    except urllib.error.HTTPError as ex:
        if ex.code in (400, 401, 403, 404):
            raise AuthError(401)
        print("auth check HTTP", ex.code)
        raise AuthError(503)
    except (OSError, ValueError) as ex:
        print("auth check failed", type(ex).__name__)
        raise AuthError(503)
    user_id = str(user.get("id") or "")
    email = str(user.get("email") or "").strip().lower()
    if not user_id or not email or not user.get("email_confirmed_at") or user.get("is_anonymous"):
        raise AuthError(401)
    return user_id, email

def auth_failure(status):
    return reply(status, {"error": "unauthorized" if status == 401 else "auth unavailable"})
# --- end of sign-in check ---

# Never send the unsubscribe token, user id or stored address back to the browser.
PUBLIC_FIELDS = ("route", "plan_name", "origin", "destination", "target_price", "currency", "created_at", "updated_at")

def sync_email(user_id, email, items):
    """After an address change, alerts must follow the account's current address."""
    for item in items:
        if item.get("email") == email:
            continue
        try:
            table.update_item(
                Key={"user_id": user_id, "route": item["route"]},
                UpdateExpression="SET email=:e",
                ConditionExpression="attribute_exists(user_id)",
                ExpressionAttributeValues={":e": email})
        except Exception as ex:  # listing must still work; the next visit tries again
            print("email sync failed", type(ex).__name__)

def handler(event, context):
    try:
        user_id, email = authenticated_user(event)
    except AuthError as ex:
        return auth_failure(ex.status)
    items = table.query(KeyConditionExpression=Key("user_id").eq(user_id))["Items"]
    sync_email(user_id, email, items)
    return reply(200, {"subscriptions": [{k: item[k] for k in PUBLIC_FIELDS if k in item} for item in items]})
