"""Move subscriptions from the email-keyed table to the user-id-keyed table, and back.

Nothing is written without --apply. The old table is never changed by a migration.

1. Export the accounts (Supabase SQL editor), save as users.json OUTSIDE the repository:
     select id, email, created_at, email_confirmed_at from auth.users;
2. python backend/scripts/migrate_to_user_id.py --users users.json --report report.json
3. Read the report, then run again with --apply.
Rollback (after restoring the previous Lambda code):
     python backend/scripts/migrate_to_user_id.py --rollback --report report.json --apply

A row moves only when exactly one confirmed account has that address AND the account is older
than the row. Anything else stays in the old table, listed under "review".
"""
import argparse
import json
import secrets
from datetime import datetime, timezone
from decimal import Decimal

OLD, NEW, HISTORY = "subscriptions", "subscriptions_v2", "notification_history"
REGION = "ap-southeast-2"


def moment(value):
    parsed = datetime.fromisoformat(str(value).strip().replace("Z", "+00:00"))
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def plan(rows, users):
    """Return (rows that can move, as (old row, user id); rows needing review, with the reason)."""
    accounts = {}
    for user in users:
        if user.get("email") and user.get("email_confirmed_at"):
            accounts.setdefault(user["email"].strip().lower(), []).append(user)
    move, review = [], []
    for row in rows:
        found = accounts.get(row["email"].strip().lower(), [])
        if len(found) != 1:
            reason = "no confirmed account" if not found else "more than one account"
        elif not row.get("created_at"):
            reason = "row has no creation time"
        elif moment(found[0]["created_at"]) > moment(row["created_at"]):
            reason = "account is newer than the row (address may have been registered again)"
        else:
            move.append((row, str(found[0]["id"])))
            continue
        review.append({"email": row["email"], "route": row["route"], "reason": reason})
    return move, review


def new_item(row, user_id):
    item = {**row, "user_id": user_id}
    item.setdefault("unsub_token", secrets.token_urlsafe(24))
    return item


def read_all(table, **kwargs):
    items = []
    while True:
        page = table.scan(**kwargs)
        items += page["Items"]
        if "LastEvaluatedKey" not in page:
            return items
        kwargs["ExclusiveStartKey"] = page["LastEvaluatedKey"]


def migrate(db, users, report_path, apply):
    old, new, history = db.Table(OLD), db.Table(NEW), db.Table(HISTORY)
    move, review = plan(read_all(old), users)
    report = {"moved": [{"email": r["email"], "route": r["route"], "user_id": u} for r, u in move],
              "review": review}
    print("to move:", len(move), "to review:", len(review), "(apply)" if apply else "(dry run)")
    if apply:
        for row, user_id in move:
            new.put_item(Item=new_item(row, user_id))
            # Copy the send history so nobody gets the same alert again right after the switch.
            from boto3.dynamodb.conditions import Key
            old_pk = row["email"] + "#" + row["route"]
            for sent in history.query(KeyConditionExpression=Key("pk").eq(old_pk))["Items"]:
                history.put_item(Item={**sent, "pk": user_id + "#" + row["route"], "user_id": user_id})
    with open(report_path, "w", encoding="utf-8") as out:
        json.dump(report, out, ensure_ascii=False, indent=2)
    print("report written to", report_path, "- it contains addresses; keep it out of the repository")


def rollback(db, report_path, apply):
    """Write the current state back to the old table, including cancellations made since."""
    with open(report_path, encoding="utf-8") as handle:
        report = json.load(handle)
    old, new = db.Table(OLD), db.Table(NEW)
    current = read_all(new)
    live = {(i["user_id"], i["route"]) for i in current}
    cancelled = [m for m in report["moved"] if (m["user_id"], m["route"]) not in live]
    print("restore:", len(current), "remove (cancelled since):", len(cancelled), "(apply)" if apply else "(dry run)")
    if not apply:
        return
    for gone in cancelled:
        old.delete_item(Key={"email": gone["email"], "route": gone["route"]})
    moved_from = {(m["user_id"], m["route"]): m["email"] for m in report["moved"]}
    for item in current:
        row = {k: v for k, v in item.items() if k not in ("user_id", "unsub_token")}
        previous = moved_from.get((item["user_id"], item["route"]))
        if previous and previous != item["email"]:
            old.delete_item(Key={"email": previous, "route": item["route"]})
        old.put_item(Item=row)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--users", help="JSON export of auth.users (migration only)")
    parser.add_argument("--report", required=True)
    parser.add_argument("--rollback", action="store_true")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    import boto3
    db = boto3.resource("dynamodb", region_name=REGION)
    if args.rollback:
        return rollback(db, args.report, args.apply)
    if not args.users:
        parser.error("--users is required")
    with open(args.users, encoding="utf-8-sig") as handle:
        migrate(db, json.load(handle), args.report, args.apply)


if __name__ == "__main__":
    main()
