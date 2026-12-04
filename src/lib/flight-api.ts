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
