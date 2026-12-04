import { Link } from "react-router";

import { FoxMascot } from "@/components/FoxMascot";
import { SiteHeader } from "@/components/SiteHeader";
import { useMessages } from "@/lib/i18n";

export function NotFoundPage() {
  const t = useMessages().notFound;
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="max-w-md text-center">
          <FoxMascot className="mb-4" />
          <h1 className="font-display text-7xl font-semibold text-primary">404</h1>
          <h2 className="mt-4 text-xl font-semibold text-foreground">{t.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t.text}</p>
          <div className="mt-6">
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {t.home}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
