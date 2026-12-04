"""Every 30 minutes: start one flight-parser run for each route listed in the config bucket."""
import os, json
import boto3

s3 = boto3.client("s3")
lam = boto3.client("lambda")

def handler(event, context):
    obj = s3.get_object(Bucket=os.environ["CONFIG_BUCKET"], Key="flight-routes.json")
    routes = json.loads(obj["Body"].read())
    for r in routes:
        payload = {"origin": r["origin"], "destination": r["destination"], "route": r["origin"] + "-" + r["destination"]}
        lam.invoke(FunctionName=os.environ.get("PARSER_FUNCTION", "flight-parser"), InvocationType="Event",
                   Payload=json.dumps(payload).encode())
    print("fanned out", len(routes), "routes")
    return {"routes": len(routes)}
