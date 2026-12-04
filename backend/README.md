# FoxBellFly backend

Region `ap-southeast-2`. Supabase is used for sign-in only.

```
EventBridge (30 min) -> flight-parser-wrapper -> flight-parser (one per route) -> SQS
SQS -> flight-fare-notification -> Resend
HTTP API: POST /subscribe, POST /cancel  -> flight-save-subscription
          GET /subscriptions             -> flight-list-subscriptions
          POST /unsubscribe              -> flight-unsubscribe (token from the email, no sign-in)
```

| Data | Table | Key |
| --- | --- | --- |
| Subscriptions | `subscriptions_v2` | `user_id` (Supabase), `route` |
| Send history | `notification_history` | `pk` = `user_id#route`, `sent_at` |

Secrets Manager: `flight/resend` (`from`, `api_key`), `flight/travelpayouts` (`token`).
Route list: `config/flight-routes.json`, uploaded to the config bucket. A new route also needs an
entry in `PLANS` (save), `CITY` (email template) and the website.

## Behaviour

- Only next month's departures (Taipei time) are checked. Fares are third-party cached results.
- The queue carries ids and the fare, never an address. Just before sending, the subscription is
  read again: cancelled, target lowered, fare older than 3 hours or already departed = not sent.
- An address change reaches the subscriptions the next time the user opens the dashboard or saves.

## Tests (from the repository root, no AWS access needed)

    python -m unittest discover -s backend/tests -v

## Rebuild in an isolated test environment

`template.yaml` creates a separate copy with `-<Stage>` names; it does not manage the hand-made
production resources. Needs AWS SAM CLI and two secrets under the chosen prefix.

    cd backend
    sam build && sam deploy --guided     # Stage=test, ScheduleState=DISABLED
    aws s3 cp config/flight-routes.json s3://<ConfigBucketName>/

Point a preview build at it with `VITE_FLIGHT_API_URL=<ApiUrl>` and set `SiteUrl` to that
preview's origin.

## Switching production to `subscriptions_v2`

Do it in this order, in one sitting.

1. Deploy the website (it serves the email images and `/unsubscribe`).
2. Create table `subscriptions_v2`; add it, with `dynamodb:DeleteItem`, to the role policy.
3. Disable the `flight-price-check` rule.
4. Run `scripts/migrate_to_user_id.py` (dry run, read the report, then `--apply`).
5. Create `flight-unsubscribe`; update the other five functions (`flight-fare-notification` also
   ships `email_template.py`); set `UNSUBSCRIBE_API_URL` on it.
6. Add API routes `POST /cancel` and `POST /unsubscribe`, with invoke permission.
7. Test with your own account, then enable the rule.

Rollback: disable the rule, restore the previous function code, run
`scripts/migrate_to_user_id.py --rollback --report report.json --apply`, enable the rule.
The old `subscriptions` table still holds addresses: delete it once the new setup is accepted.
