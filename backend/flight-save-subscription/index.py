import json, os, re, base64, time, urllib.request, urllib.error
from decimal import Decimal, InvalidOperation
import boto3

PLANS = {"tokyo": ("TPE", "TYO"), "seoul": ("TPE", "SEL")}
EMAIL = re.compile(r"^[^@\s#]+@[^@\s#]+\.[^@\s#]+$")
BEARER = re.compile(r"Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)")
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]
table = boto3.resource("dynamodb").Table("subscriptions")

def reply(code, body):
    return {"statusCode": code, "headers": {"content-type": "application/json", "cache-control": "no-store"},
            "body": json.dumps(body)}

# --- sign-in check (keep identical in flight-save-subscription and flight-list-subscriptions) ---
class AuthError(Exception):
    def __init__(self, status):
        super().__init__(status)
        self.status = status

def authenticated_email(event):
    """Return the email of the signed-in Supabase user. Never trust an email sent by the caller."""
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
    email = str(user.get("email") or "").strip().lower()
    if not email or not user.get("email_confirmed_at") or user.get("is_anonymous"):
        raise AuthError(401)
    return email

def auth_failure(status):
    return reply(status, {"error": "unauthorized" if status == 401 else "auth unavailable"})
# --- end of sign-in check ---

def handler(event, context):
    try:
        email = authenticated_email(event)
    except AuthError as ex:
        return auth_failure(ex.status)
    try:
        raw = event.get("body") or "{}"
        if event.get("isBase64Encoded"):
            raw = base64.b64decode(raw).decode("utf-8")
        data = json.loads(raw)
        plan = str(data.get("plan_name"))
        price = Decimal(str(data.get("target_price")))
    except (ValueError, TypeError, AttributeError, InvalidOperation):
        return reply(400, {"error": "invalid request"})
    if len(email) > 254 or not EMAIL.match(email):
        return reply(400, {"error": "unsupported email"})
    if plan not in PLANS:
        return reply(400, {"error": "unknown plan"})
    if not price.is_finite() or price < 1 or price > 1000000:
        return reply(400, {"error": "invalid target_price"})
    price = Decimal(int(price))
    origin, dest = PLANS[plan]
    route = origin + "-" + dest
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    table.update_item(
        Key={"email": email, "route": route},
        UpdateExpression="SET plan_name=:p, origin=:o, destination=:d, target_price=:t, currency=:c, updated_at=:n, created_at=if_not_exists(created_at, :n)",
        ExpressionAttributeValues={":p": plan, ":o": origin, ":d": dest, ":t": price, ":c": "TWD", ":n": now})
    return reply(200, {"ok": True, "route": route, "target_price": int(price)})
