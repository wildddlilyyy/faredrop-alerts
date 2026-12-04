"""Delete one user's data after a deletion request. Nothing is deleted without --apply.

    python backend/scripts/delete_user_data.py --user-id <supabase user id> --email <address> [--apply]

Removes current subscriptions, send history and any leftover rows in the old email-keyed table.
The Supabase account itself must then be deleted in the Supabase dashboard (Authentication > Users).
"""
import argparse

REGION = "ap-southeast-2"
ROUTES = ("TPE-TYO", "TPE-SEL")


def keys_to_delete(db, user_id, email):
    from boto3.dynamodb.conditions import Key
    found = []
    for item in db.Table("subscriptions_v2").query(KeyConditionExpression=Key("user_id").eq(user_id))["Items"]:
        found.append(("subscriptions_v2", {"user_id": user_id, "route": item["route"]}))
    for item in db.Table("subscriptions").query(KeyConditionExpression=Key("email").eq(email))["Items"]:
        found.append(("subscriptions", {"email": email, "route": item["route"]}))
    for route in ROUTES:
        for pk in (user_id + "#" + route, email + "#" + route):
            for item in db.Table("notification_history").query(KeyConditionExpression=Key("pk").eq(pk))["Items"]:
                found.append(("notification_history", {"pk": pk, "sent_at": item["sent_at"]}))
    return found


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--user-id", required=True)
    parser.add_argument("--email", required=True)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    import boto3
    db = boto3.resource("dynamodb", region_name=REGION)
    found = keys_to_delete(db, args.user_id, args.email.strip().lower())
    for table, key in found:
        if args.apply:
            db.Table(table).delete_item(Key=key)
    print(len(found), "items", "deleted" if args.apply else "found (dry run)")


if __name__ == "__main__":
    main()
