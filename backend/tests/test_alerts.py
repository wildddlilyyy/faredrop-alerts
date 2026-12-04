"""Unsubscribe link, queued-alert re-check, fare filtering and the email itself."""
import importlib.util
import io
import json
import os
import sys
import types
import unittest
import urllib.error
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
USER_ID = "11111111-2222-3333-4444-555555555555"
TOKEN = "t" * 32


class FakeKey:
    def __init__(self, name):
        self.name = name

    def eq(self, value):
        return (self.name, value)


def load(function_name, tables=None, secret=None):
    """Import a handler with boto3 replaced, so no AWS access is needed."""
    tables = tables or {}
    secrets_client = mock.Mock()
    secrets_client.get_secret_value.return_value = {"SecretString": json.dumps(secret or {})}
    sqs = mock.Mock()
    boto3 = types.ModuleType("boto3")
    boto3.resource = lambda *_: types.SimpleNamespace(Table=lambda name: tables.setdefault(name, mock.Mock()))
    boto3.client = lambda name: {"secretsmanager": secrets_client, "sqs": sqs}.get(name, mock.Mock())
    conditions = types.ModuleType("boto3.dynamodb.conditions")
    conditions.Key = conditions.Attr = FakeKey
    modules = {"boto3": boto3, "boto3.dynamodb": types.ModuleType("boto3.dynamodb"),
               "boto3.dynamodb.conditions": conditions}
    folder = ROOT / function_name
    spec = importlib.util.spec_from_file_location(function_name.replace("-", "_"), folder / "index.py")
    module = importlib.util.module_from_spec(spec)
    with mock.patch.dict(sys.modules, modules), mock.patch.object(sys, "path", [str(folder), *sys.path]):
        spec.loader.exec_module(module)
    module.fake_sqs = sqs
    return module


def stamp(delta=timedelta()):
    return (datetime.now(timezone.utc) + delta).strftime("%Y-%m-%dT%H:%M:%SZ")


def fare(**overrides):
    return {"price": 8650, "currency": "TWD", "airline": "MM",
            "depart_date": stamp(timedelta(days=30)), "return_date": stamp(timedelta(days=35)), **overrides}


def message(**overrides):
    return {"user_id": USER_ID, "route": "TPE-TYO", "cheapest": fare(), "checked_at": stamp(), **overrides}


class Unsubscribe(unittest.TestCase):
    def setUp(self):
        self.table = mock.Mock()
        self.table.get_item.return_value = {"Item": {"unsub_token": TOKEN}}
        self.table.query.return_value = {"Items": [{"route": "TPE-TYO"}, {"route": "TPE-SEL"}]}
        self.module = load("flight-unsubscribe", {"subscriptions_v2": self.table})

    def post(self, **body):
        body = {"u": USER_ID, "r": "TPE-TYO", "t": TOKEN, **body}
        return self.module.handler({"body": json.dumps(body)}, None)

    def test_valid_link_removes_that_route_only(self):
        self.assertEqual(self.post()["statusCode"], 200)
        self.table.delete_item.assert_called_once_with(Key={"user_id": USER_ID, "route": "TPE-TYO"})

    def test_all_removes_every_route_of_that_user(self):
        response = self.post(all=True)
        self.assertEqual(json.loads(response["body"])["removed"], 2)
        self.assertEqual(self.table.delete_item.call_count, 2)

    def test_mail_app_one_click_post_uses_the_query_string(self):
        event = {"queryStringParameters": {"u": USER_ID, "r": "TPE-TYO", "t": TOKEN},
                 "body": "List-Unsubscribe=One-Click"}
        self.assertEqual(self.module.handler(event, None)["statusCode"], 200)
        self.table.delete_item.assert_called_once()

    def test_wrong_or_malformed_link_changes_nothing(self):
        self.assertEqual(self.post(t="x" * 32)["statusCode"], 403)
        self.assertEqual(self.post(t="short")["statusCode"], 400)
        self.assertEqual(self.post(u="someone")["statusCode"], 400)
        self.table.delete_item.assert_not_called()

    def test_already_stopped(self):
        self.table.get_item.return_value = {}
        self.assertEqual(self.post()["statusCode"], 200)
        # The token cannot be verified any more, so it must not stop the other routes.
        self.assertEqual(self.post(all=True)["statusCode"], 410)
        self.table.delete_item.assert_not_called()


class Notification(unittest.TestCase):
    def setUp(self):
        self.subs, self.history = mock.Mock(), mock.Mock()
        self.sub = {"user_id": USER_ID, "route": "TPE-TYO", "email": "now@example.com",
                    "target_price": Decimal(9000), "unsub_token": TOKEN}
        self.subs.get_item.return_value = {"Item": self.sub}
        self.history.query.return_value = {"Items": []}
        self.module = load("flight-fare-notification",
                           {"subscriptions_v2": self.subs, "notification_history": self.history},
                           secret={"from": "alerts@example.com", "api_key": "test"})

    def run_handler(self, msg, urlopen=None):
        urlopen = urlopen or mock.MagicMock()
        env = {"UNSUBSCRIBE_API_URL": "https://api.example.com/unsubscribe"}
        with mock.patch("urllib.request.urlopen", urlopen), mock.patch.dict(os.environ, env):
            self.module.handler({"Records": [{"body": json.dumps(msg)}]}, None)
        return urlopen

    def test_sends_to_the_current_address_with_unsubscribe_headers(self):
        urlopen = self.run_handler(message(email="queued-old@example.com"))
        request = urlopen.call_args.args[0]
        payload = json.loads(request.data)
        self.assertEqual(payload["to"], "now@example.com")
        self.assertEqual(payload["headers"]["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click")
        self.assertIn("https://api.example.com/unsubscribe?u=" + USER_ID, payload["headers"]["List-Unsubscribe"])
        self.assertIn("/unsubscribe#u=" + USER_ID, payload["html"])
        self.assertTrue(request.get_header("Idempotency-key").startswith("fare-"))
        self.history.put_item.assert_called_once()

    def test_retry_reuses_the_same_idempotency_key(self):
        msg = message()
        keys = [self.run_handler(msg).call_args.args[0].get_header("Idempotency-key") for _ in range(2)]
        self.assertEqual(keys[0], keys[1])

    def test_cancelled_after_queueing_is_not_sent(self):
        self.subs.get_item.return_value = {}
        self.run_handler(message()).assert_not_called()
        self.assertTrue(self.subs.get_item.call_args.kwargs["ConsistentRead"])

    def test_target_lowered_after_queueing_is_not_sent(self):
        self.sub["target_price"] = Decimal(8000)
        self.run_handler(message()).assert_not_called()

    def test_stale_departed_or_ownerless_messages_are_not_sent(self):
        for msg in (message(checked_at=stamp(timedelta(hours=-4))),
                    message(cheapest=fare(depart_date=stamp(timedelta(days=-1)))),
                    {"email": "legacy@example.com", "route": "TPE-TYO", "cheapest": fare()}):
            self.run_handler(msg).assert_not_called()

    def test_busy_mail_service_is_retried_and_not_recorded(self):
        error = urllib.error.HTTPError("url", 429, "x", {}, io.BytesIO(b"slow down"))
        with self.assertRaises(urllib.error.HTTPError):
            self.run_handler(message(), mock.Mock(side_effect=error))
        self.history.put_item.assert_not_called()


class Parser(unittest.TestCase):
    def setUp(self):
        self.table = mock.Mock()
        self.table.scan.return_value = {"Items": [
            {"user_id": USER_ID, "route": "TPE-TYO", "email": "a@example.com", "target_price": Decimal(9000)}]}
        self.module = load("flight-parser", {"subscriptions_v2": self.table}, secret={"token": "x"})

    def run_handler(self, offers=None, error=None):
        body = {"success": True, "data": {"TYO": offers or {}}}
        urlopen = mock.Mock(side_effect=error or (lambda *a, **k: io.BytesIO(json.dumps(body).encode())))
        with mock.patch("urllib.request.urlopen", urlopen), mock.patch.dict(os.environ, {"QUEUE_URL": "q"}):
            return self.module.handler({"origin": "TPE", "destination": "TYO", "route": "TPE-TYO"}, None)

    def offer(self, price, expires):
        return {"price": price, "expires_at": expires, "departure_at": stamp(timedelta(days=30))}

    def test_expired_offers_are_ignored_and_no_address_is_queued(self):
        result = self.run_handler({"0": self.offer(1000, stamp(timedelta(hours=-1))),
                                   "1": self.offer(8000, stamp(timedelta(days=1)))})
        self.assertEqual(result["fare"], 8000)
        sent = json.loads(self.module.fake_sqs.send_message.call_args.kwargs["MessageBody"])
        self.assertEqual(sent["user_id"], USER_ID)
        self.assertNotIn("email", sent)
        self.assertIn("checked_at", sent)

    def test_only_expired_offers_sends_nothing(self):
        self.assertIsNone(self.run_handler({"0": self.offer(1000, stamp(timedelta(hours=-1)))})["fare"])
        self.module.fake_sqs.send_message.assert_not_called()

    def test_failed_fetch_raises_so_it_can_be_alarmed(self):
        with self.assertRaises(self.module.FareFetchError):
            self.run_handler(error=urllib.error.URLError("down"))


class Template(unittest.TestCase):
    def setUp(self):
        sys.path.insert(0, str(ROOT / "flight-fare-notification"))
        from email_template import render
        sys.path.pop(0)
        self.render = render

    def test_states_route_trip_type_price_and_unsubscribe(self):
        subject, body, text = self.render(message(), 9000, "https://example.com", "https://example.com/unsubscribe#u=1")
        for content in (body, text):
            for expected in ("FoxBellFly 狐鈴", "台北", "東京", "NT$8,650", "1 位成人", "下個月出發",
                             "https://example.com/unsubscribe#u=1"):
                self.assertIn(expected, content)
        self.assertIn("來回", subject)
        self.assertIn("低於", subject)

    def test_one_way_and_exact_target(self):
        subject, _, text = self.render(message(cheapest=fare(return_date=None)), 8650, "https://e.com", "u")
        self.assertIn("單程", subject)
        self.assertIn("達到", subject)
        self.assertIn("無（單程票）", text)

    def test_third_party_values_are_escaped(self):
        _, body, _ = self.render(message(cheapest=fare(airline="<script>")), 9000, "https://e.com", "u")
        self.assertNotIn("<script>", body)




class Migration(unittest.TestCase):
    def setUp(self):
        spec = importlib.util.spec_from_file_location("migrate", ROOT / "scripts" / "migrate_to_user_id.py")
        self.module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.module)

    def test_only_rows_with_a_clear_owner_move(self):
        def account(user_id, email, created="2026-01-01T00:00:00Z", confirmed="2026-01-01T00:00:00Z"):
            return {"id": user_id, "email": email, "created_at": created, "email_confirmed_at": confirmed}

        rows = [{"email": e, "route": "TPE-TYO", "created_at": "2026-06-01T00:00:00Z"}
                for e in ("ok@example.com", "gone@example.com", "again@example.com", "unconfirmed@example.com")]
        users = [account("1", "OK@example.com"),
                 account("2", "again@example.com", created="2026-07-01 00:00:00+00"),
                 account("3", "unconfirmed@example.com", confirmed=None)]
        move, review = self.module.plan(rows, users)
        self.assertEqual([(row["email"], user_id) for row, user_id in move], [("ok@example.com", "1")])
        self.assertEqual([r["email"] for r in review],
                         ["gone@example.com", "again@example.com", "unconfirmed@example.com"])


if __name__ == "__main__":
    unittest.main()
