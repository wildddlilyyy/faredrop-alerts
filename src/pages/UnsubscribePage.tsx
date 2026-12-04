import { useState } from "react";
import { Link, useLocation } from "react-router";
import { LoaderCircle } from "lucide-react";

import { FoxFace } from "@/components/FoxFace";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/hooks/use-page-meta";
import { unsubscribe, type UnsubscribeLink, type UnsubscribeResult } from "@/lib/flight-api";
import { useMessages } from "@/lib/i18n";

const PLAN_BY_ROUTE = { "TPE-TYO": "tokyo", "TPE-SEL": "seoul" } as const;

// The values follow "#", so the token never reaches web server or analytics logs.
function readLink(hash: string): UnsubscribeLink | null {
  const params = new URLSearchParams(hash.slice(1));
  const u = params.get("u");
  const r = params.get("r");
  const t = params.get("t");
  return u && r && t ? { u, r, t } : null;
}

type State = "ask" | "working" | "failed" | UnsubscribeResult;

/** Reached from an alert email. Nothing changes until a button is pressed. */
export function UnsubscribePage() {
  const messages = useMessages();
  const t = messages.unsubscribe;
  usePageMeta({ ...messages.meta.unsubscribe, noindex: true });

  const link = readLink(useLocation().hash);
  const [state, setState] = useState<State>("ask");
  const [stoppedAll, setStoppedAll] = useState(false);

  const plan = link ? PLAN_BY_ROUTE[link.r as keyof typeof PLAN_BY_ROUTE] : undefined;
  const route = plan ? messages.dashboard.plans[plan].title : (link?.r ?? "");

  async function stop(all: boolean) {
    if (!link) return;
    setState("working");
    setStoppedAll(all);
    try {
      setState(await unsubscribe(link, all));
    } catch {
      setState("failed");
    }
  }

  const shown: State = link ? state : "invalid";
  const asking = shown === "ask" || shown === "working" || shown === "failed";
  const [title, text] =
    shown === "stopped"
      ? [t.doneTitle, stoppedAll ? t.doneAll : t.doneOne(route)]
      : shown === "expired"
        ? [t.expiredTitle, t.expiredText]
        : shown === "invalid"
          ? [t.invalidTitle, t.invalidText]
          : [t.title, t.question(route)];

  return (
    <div className="min-h-screen bg-panel">
      <SiteHeader />
      <main className="flex justify-center px-5 py-12 sm:px-8 sm:py-16">
        <section className="w-full max-w-md self-start rounded-3xl border border-border bg-card p-6 text-center shadow-xl shadow-primary/10 sm:p-8">
          <FoxFace
            mood={shown === "stopped" ? "sleeping" : asking ? "watching" : "puzzled"}
            className="mx-auto h-28 w-auto"
          />
          <h1 className="mt-4 text-2xl font-bold tracking-tight">{title}</h1>
          <p role="status" className="mt-3 text-sm leading-6 text-muted-foreground">
            {text}
          </p>

          {asking ? (
            <div className="mt-7 space-y-3">
              <Button
                type="button"
                className="w-full font-bold"
                disabled={shown === "working"}
                onClick={() => stop(false)}
              >
                {shown === "working" ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : null}
                {shown === "working" ? t.working : t.stopOne}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={shown === "working"}
                onClick={() => stop(true)}
              >
                {t.stopAll}
              </Button>
              {shown === "failed" ? (
                <p role="alert" className="text-sm text-destructive">
                  {t.failed}
                </p>
              ) : null}
            </div>
          ) : null}

          <Link
            to="/app"
            className="mt-6 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {t.manage}
          </Link>
        </section>
      </main>
    </div>
  );
}
