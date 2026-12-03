import { createFileRoute } from "@tanstack/react-router";
import { BellRing, Radio } from "lucide-react";

import { BrandMark } from "@/components/BrandMark";
import { SignOutButton } from "@/components/SignOutButton";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { title: "Your dashboard | Flight Price Notifier" },
      { name: "description", content: "Your Flight Price Notifier route-watching dashboard." },
      { property: "og:title", content: "Your dashboard | Flight Price Notifier" },
      { property: "og:description", content: "Manage your upcoming flight price alerts from Taipei." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AppDashboard,
});

function AppDashboard() {
  const { user } = Route.useRouteContext();
  const email = user.email ?? "traveler";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
          <BrandMark />
          <SignOutButton size="sm" />
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-7xl overflow-hidden px-5 py-12 sm:px-8 sm:py-16">
        <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-96" />
        <div className="relative">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            <Radio className="size-4" aria-hidden="true" />
            Your account
          </div>
          <h1 className="mt-4 max-w-4xl break-words text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            Hi {email}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Welcome to your flight price notification space.
          </p>

          <section
            aria-labelledby="dashboard-title"
            className="mt-10 overflow-hidden rounded-3xl border border-border/80 bg-card/80 shadow-2xl shadow-primary/5 sm:mt-14"
          >
            <div className="flex items-center justify-between border-b border-border/70 px-6 py-4 sm:px-8">
              <h2 id="dashboard-title" className="text-sm font-semibold text-foreground">
                航線追蹤 / Route watches
              </h2>
              <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
                Coming next
              </span>
            </div>

            <div className="flex min-h-80 flex-col items-center justify-center bg-background/30 px-6 py-14 text-center sm:px-10">
              <span className="flex size-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                <BellRing className="size-7" aria-hidden="true" />
              </span>
              <h3 className="mt-7 max-w-2xl text-xl font-semibold leading-relaxed tracking-tight text-foreground sm:text-2xl">
                你的航線追蹤儀表板即將上線 — 下一個里程碑會加上訂閱航線的功能。
              </h3>
              <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
                Your dashboard is coming soon. Route-subscription will be added in the next milestone.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
