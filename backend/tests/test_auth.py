"""Run from the repo root: python -m unittest discover -s backend/tests -v"""
import importlib.util
import io
import json
import os
import sys
import types
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
GOOD = "Bearer aaa.bbb.ccc"


class FakeKey:
    def __init__(self, name):
        self.name = name

    def eq(self, value):
        return (self.name, value)


def load(function_name, table):
    """Import a handler with boto3 replaced, so no AWS access is needed."""
    boto3 = types.ModuleType("boto3")
    boto3.resource = lambda *_: types.SimpleNamespace(Table=lambda *_: table)
    conditions = types.ModuleType("boto3.dynamodb.conditions")
    conditions.Key = FakeKey
    modules = {"boto3": boto3, "boto3.dynamodb": types.ModuleType("boto3.dynamodb"),
               "boto3.dynamodb.conditions": conditions}
    env = {"SUPABASE_URL": "https://example.supabase.co", "SUPABASE_PUBLISHABLE_KEY": "sb_publishable_test"}
    spec = importlib.util.spec_from_file_location(function_name.replace("-", "_"), ROOT / function_name / "index.py")
    module = importlib.util.module_from_spec(spec)
    with mock.patch.dict(sys.modules, modules), mock.patch.dict(os.environ, env):
        spec.loader.exec_module(module)
    return module


USER_ID = "11111111-2222-3333-4444-555555555555"


def user(email="a@example.com", **overrides):
    data = {"id": USER_ID, "email": email, "email_confirmed_at": "2026-01-01T00:00:00Z", **overrides}
    return mock.Mock(return_value=io.BytesIO(json.dumps(data).encode()))


def http_error(code):
    return mock.Mock(side_effect=urllib.error.HTTPError("url", code, "x", {}, None))


def event(authorization=GOOD, **extra):
    headers = {} if authorization is None else {"authorization": authorization}
    return {"headers": headers, **extra}


SAVE_BODY = json.dumps({"email": "victim@example.com", "plan_name": "tokyo", "target_price": 9000})


class SignInCheck(unittest.TestCase):
    def setUp(self):
        self.table = mock.Mock()
        self.table.query.return_value = {"Items": []}
        self.handlers = {
            "save": load("flight-save-subscription", self.table),
            "list": load("flight-list-subscriptions", self.table),
        }

    def call(self, name, urlopen, request_event):
        with mock.patch("urllib.request.urlopen", urlopen):
            return self.handlers[name].handler(request_event, None)

    def assert_rejected(self, urlopen, authorization, status):
        for name in self.handlers:
            with self.subTest(handler=name, authorization=authorization):
                response = self.call(name, urlopen, event(authorization, body=SAVE_BODY))
                self.assertEqual(response["statusCode"], status)
        self.table.query.assert_not_called()
        self.table.update_item.assert_not_called()

    def test_missing_or_malformed_token_is_401_without_calling_supabase(self):
        urlopen = mock.Mock()
        for authorization in (None, "", "Bearer ", "Bearer abc", "Basic aaa.bbb.ccc",
                              GOOD + "\n", GOOD + " extra", "Bearer " + "a" * 9000 + ".b.c"):
            self.assert_rejected(urlopen, authorization, 401)
        urlopen.assert_not_called()

    def test_token_rejected_by_supabase_is_401(self):
        for code in (400, 401, 403, 404):
            self.assert_rejected(http_error(code), GOOD, 401)

    def test_supabase_outage_is_503_and_touches_no_data(self):
        for urlopen in (http_error(500), http_error(429),
                        mock.Mock(side_effect=urllib.error.URLError("down")),
                        mock.Mock(side_effect=TimeoutError())):
            self.assert_rejected(urlopen, GOOD, 503)

    def test_unconfirmed_anonymous_or_emailless_user_is_401(self):
        for overrides in ({"email_confirmed_at": None}, {"is_anonymous": True}, {"email": ""}, {"id": ""}):
            for name in self.handlers:
                response = self.call(name, user(**overrides), event(body=SAVE_BODY))
                self.assertEqual(response["statusCode"], 401, overrides)
        self.table.query.assert_not_called()
        self.table.update_item.assert_not_called()

    def test_supabase_gets_the_callers_token_and_public_key(self):
        urlopen = user()
        self.call("list", urlopen, {"headers": {"Authorization": GOOD}})
        request = urlopen.call_args.args[0]
        self.assertEqual(request.full_url, "https://example.supabase.co/auth/v1/user")
        self.assertEqual(request.get_header("Authorization"), GOOD)
        self.assertEqual(request.get_header("Apikey"), "sb_publishable_test")

    def test_save_takes_owner_and_email_from_the_token_only(self):
        response = self.call("save", user("A@Example.com"), event(body=SAVE_BODY))
        self.assertEqual(response["statusCode"], 200)
        call = self.table.update_item.call_args.kwargs
        self.assertEqual(call["Key"], {"user_id": USER_ID, "route": "TPE-TYO"})
        self.assertEqual(call["ExpressionAttributeValues"][":e"], "a@example.com")
        self.assertIn("unsub_token=if_not_exists(unsub_token, :k)", call["UpdateExpression"])

    def test_list_ignores_an_email_sent_by_the_caller(self):
        request_event = event(queryStringParameters={"email": "victim@example.com"})
        response = self.call("list", user(), request_event)
        self.assertEqual(response["statusCode"], 200)
        self.table.query.assert_called_once_with(KeyConditionExpression=("user_id", USER_ID))

    def test_save_still_validates_input(self):
        body = json.dumps({"plan_name": "paris", "target_price": 9000})
        self.assertEqual(self.call("save", user(), event(body=body))["statusCode"], 400)
        self.table.update_item.assert_not_called()

    def test_list_hides_private_fields_and_follows_a_changed_email(self):
        self.table.query.return_value = {"Items": [
            {"user_id": USER_ID, "route": "TPE-TYO", "email": "old@example.com", "unsub_token": "secret",
             "plan_name": "tokyo", "target_price": 9000}]}
        response = self.call("list", user("new@example.com"), event())
        self.assertEqual(json.loads(response["body"])["subscriptions"],
                         [{"route": "TPE-TYO", "plan_name": "tokyo", "target_price": 9000}])
        call = self.table.update_item.call_args.kwargs
        self.assertEqual(call["ExpressionAttributeValues"], {":e": "new@example.com"})
        self.assertEqual(call["ConditionExpression"], "attribute_exists(user_id)")

    def test_cancel_deletes_only_the_callers_route(self):
        body = json.dumps({"plan_name": "seoul", "user_id": "someone-else"})
        response = self.call("save", user(), event(body=body, rawPath="/cancel"))
        self.assertEqual(response["statusCode"], 200)
        self.table.delete_item.assert_called_once_with(Key={"user_id": USER_ID, "route": "TPE-SEL"})
        self.table.update_item.assert_not_called()

    def test_cancel_needs_a_signed_in_user(self):
        request_event = event(None, body=json.dumps({"plan_name": "tokyo"}), rawPath="/cancel")
        self.assertEqual(self.call("save", mock.Mock(), request_event)["statusCode"], 401)
        self.table.delete_item.assert_not_called()

    def test_both_functions_share_the_same_check(self):
        def block(name):
            source = (ROOT / name / "index.py").read_text(encoding="utf-8")
            return source.split("# --- sign-in check")[1].split("# --- end of sign-in check ---")[0]

        self.assertEqual(block("flight-save-subscription"), block("flight-list-subscriptions"))


if __name__ == "__main__":
    unittest.main()
