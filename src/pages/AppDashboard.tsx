import { Radio } from "lucide-react";

import { RoutePlans } from "@/components/RoutePlans";
import { SiteHeader } from "@/components/SiteHeader";
import { useAuthUser } from "@/components/RequireAuth";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useMessages } from "@/lib/i18n";

export function AppDashboard() {
  const t = useMessages();
  usePageMeta({ ...t.meta.dashboard, noindex: true });
  const user = useAuthUser();
  const email = user.email ?? "traveler";

  return (
    <div className="min-h-screen bg-panel">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <div className="relative">
          <div className="flex items-center gap-2 text-sm font-bold text-primary">
            <Radio className="size-4" aria-hidden="true" />
            {t.dashboard.eyebrow}
          </div>
          <h1 className="mt-2 max-w-4xl break-words text-2xl font-bold text-foreground sm:text-3xl">
            {t.dashboard.greeting(email)}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">{t.dashboard.intro}</p>

          <section
            aria-labelledby="dashboard-title"
            className="mt-8 overflow-hidden rounded-3xl border border-border bg-card"
          >
            <div className="border-b border-border bg-pale px-6 py-3 sm:px-8">
              <h2 id="dashboard-title" className="text-sm font-bold text-foreground">
                {t.dashboard.sectionTitle}
              </h2>
            </div>

            {user.email ? (
              <RoutePlans email={user.email.toLowerCase()} />
            ) : (
              <p className="px-6 py-8 text-sm text-muted-foreground sm:px-8">
                {t.dashboard.noEmail}
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
