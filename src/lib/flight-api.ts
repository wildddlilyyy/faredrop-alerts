import { supabase } from "@/integrations/supabase/client";

const API_URL = import.meta.env["VITE_FLIGHT_API_URL"];

export type PlanName = "tokyo" | "seoul";

export type Subscription = {
  route: string;
  plan_name: PlanName;
  target_price: number;
};

// The API reads the email from this token, so requests never carry an email of their own.
async function authHeaders(): Promise<Record<string, string>> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) throw new Error("not signed in");
  return { authorization: `Bearer ${data.session.access_token}` };
}

export async function listSubscriptions(): Promise<Subscription[]> {
  const response = await fetch(`${API_URL}/subscriptions`, { headers: await authHeaders() });
  if (!response.ok) throw new Error(`list failed: ${response.status}`);
  const data = (await response.json()) as { subscriptions: Subscription[] };
  return data.subscriptions;
}

export async function saveSubscription(input: {
  plan_name: PlanName;
  target_price: number;
}): Promise<void> {
  const response = await fetch(`${API_URL}/subscribe`, {
    method: "POST",
    headers: { ...(await authHeaders()), "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(`subscribe failed: ${response.status}`);
}

export async function cancelSubscription(plan: PlanName): Promise<void> {
  const response = await fetch(`${API_URL}/cancel`, {
    method: "POST",
    headers: { ...(await authHeaders()), "content-type": "application/json" },
    body: JSON.stringify({ plan_name: plan }),
  });
  if (!response.ok) throw new Error(`cancel failed: ${response.status}`);
}

/** The values carried by the link in an alert email. */
export type UnsubscribeLink = { u: string; r: string; t: string };

export type UnsubscribeResult = "stopped" | "expired" | "invalid";

// No sign-in here: the token in the link is what authorises the request.
export async function unsubscribe(link: UnsubscribeLink, all: boolean): Promise<UnsubscribeResult> {
  const response = await fetch(`${API_URL}/unsubscribe`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...link, all }),
  });
  if (response.ok) return "stopped";
  if (response.status === 410) return "expired";
  if (response.status === 400 || response.status === 403) return "invalid";
  throw new Error(`unsubscribe failed: ${response.status}`);
}
