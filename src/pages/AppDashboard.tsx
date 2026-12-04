import { Radio } from "lucide-react";

import { BrandMark } from "@/components/BrandMark";
import { RoutePlans } from "@/components/RoutePlans";
import { SignOutButton } from "@/components/SignOutButton";
import { useAuthUser } from "@/components/RequireAuth";
import { usePageMeta } from "@/hooks/use-page-meta";

export function AppDashboard() {
  usePageMeta({
    title: "我的追蹤 | FoxBellFly 狐鈴",
    description: "FoxBellFly 狐鈴的航線追蹤設定。",
    noindex: true,
  });
  const user = useAuthUser();
  const email = user.email ?? "traveler";

  return (
    <div className="min-h-screen bg-panel">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <BrandMark />
          <SignOutButton size="sm" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <div className="relative">
          <div className="flex items-center gap-2 text-sm font-bold text-primary">
            <Radio className="size-4" aria-hidden="true" />
            我的帳號
          </div>
          <h1 className="mt-2 max-w-4xl break-words text-2xl font-bold text-foreground sm:text-3xl">
            Hi {email}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            在這裡設定要追蹤的航線與目標價。
          </p>

          <section
            aria-labelledby="dashboard-title"
            className="mt-8 overflow-hidden rounded-3xl border border-border bg-card"
          >
            <div className="border-b border-border bg-pale px-6 py-3 sm:px-8">
              <h2 id="dashboard-title" className="text-sm font-bold text-foreground">
                航線追蹤
              </h2>
            </div>

            {user.email ? (
              <RoutePlans email={user.email.toLowerCase()} />
            ) : (
              <p className="px-6 py-8 text-sm text-muted-foreground sm:px-8">
                這個帳號沒有 email，無法訂閱通知。
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
