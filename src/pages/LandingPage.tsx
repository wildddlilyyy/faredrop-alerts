import { Link } from "react-router";

import { FoxFace, type FoxMood } from "@/components/FoxFace";
import { HeroFox, Paw } from "@/components/HeroFox";
import { useCurrentUser } from "@/components/RequireAuth";
import { SamplePriceChart } from "@/components/SamplePriceChart";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useMessages } from "@/lib/i18n";

const stepMoods: FoxMood[] = ["normal", "watching", "chime"];

function SectionTitle({ children }: { children: string }) {
  return <h2 className="text-center text-2xl font-bold text-foreground sm:text-3xl">{children}</h2>;
}

function PrimaryCta() {
  const { data: user } = useCurrentUser();
  const t = useMessages();
  return (
    <Button asChild variant="cta" size="lg" className="h-12 px-8 text-base">
      {user ? (
        <Link to="/app">{t.landing.ctaSignedIn}</Link>
      ) : (
        <Link to="/sign-up">{t.landing.ctaSignUp}</Link>
      )}
    </Button>
  );
}

function SignInHint() {
  const { data: user } = useCurrentUser();
  const t = useMessages();
  if (user) return null;
  return (
    <p className="mt-3 text-sm text-muted-foreground">
      {t.landing.haveAccount}{" "}
      <Link to="/auth" className="text-primary underline underline-offset-4">
        {t.header.signIn}
      </Link>
    </p>
  );
}

export function LandingPage() {
  const t = useMessages();
  usePageMeta(t.meta.home);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main>
        <section>
          <HeroFox />
          <div className="relative mx-auto w-full max-w-6xl px-5 pb-12 pt-14 text-center sm:px-8 sm:pt-12 lg:pt-8">
            <p className="absolute left-8 top-6 hidden text-left text-sm font-bold text-primary lg:block">
              {t.landing.cornerLeft[0]}
              <br />
              {t.landing.cornerLeft[1]}
            </p>
            <p className="absolute right-8 top-6 hidden text-right text-sm font-bold text-primary lg:block">
              {t.landing.cornerRight[0]}
              <br />
              {t.landing.cornerRight[1]}
            </p>
            <h1 className="text-[clamp(2rem,4.5vw,3rem)] font-bold leading-snug text-foreground">
              <span className="inline-block whitespace-pre-wrap">{t.landing.titleStart}</span>
              <span className="inline-block text-primary">{t.landing.titleAccent}</span>
            </h1>
            <p className="mt-1 text-lg font-medium text-foreground">{t.landing.subtitle}</p>
            <div className="mt-5">
              <PrimaryCta />
              <SignInHint />
            </div>
            <p className="mx-auto mt-6 max-w-xl text-muted-foreground">{t.landing.intro}</p>
          </div>
        </section>

        <section aria-label={t.landing.routesLabel} className="border-b border-border lg:hidden">
          <ul className="mx-auto grid w-full max-w-6xl gap-4 px-5 pb-8 sm:grid-cols-2 sm:px-8">
            {t.landing.routes.map((route) => (
              <li
                key={route.code}
                className="flex items-center justify-between gap-3 rounded-full border-2 border-lavender bg-background px-6 py-3"
              >
                <span className="font-bold">
                  {route.from} → {route.to}
                </span>
                <span className="font-mono text-sm font-medium text-primary">{route.code}</span>
              </li>
            ))}
          </ul>
        </section>

        <section id="how" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-16 sm:px-8">
          <SectionTitle>{t.landing.howTitle}</SectionTitle>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {t.landing.steps.map((step, index) => (
              <li key={step.title} className="rounded-3xl bg-panel p-6">
                <FoxFace mood={stepMoods[index]!} className="mx-auto h-28 w-auto" />
                <p className="mt-4 font-mono text-sm font-semibold text-primary">
                  STEP {index + 1}
                </p>
                <h3 className="mt-1 text-lg font-bold">{step.title}</h3>
                <p className="mt-1 text-muted-foreground">{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="mail" className="scroll-mt-20 bg-panel">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-2">
            <div>
              <SectionTitle>{t.landing.mailTitle}</SectionTitle>
              <p className="mt-5 text-muted-foreground">{t.landing.mailIntro}</p>
              <p className="mt-3 text-sm text-muted-foreground">{t.landing.mailNote}</p>
              <div className="mt-8">
                <SamplePriceChart />
              </div>
            </div>
            <div className="self-start overflow-hidden rounded-3xl border border-border bg-background">
              <div className="border-b border-border px-5 py-3 text-sm">
                <p className="text-muted-foreground">{t.landing.mailSubjectLabel}</p>
                <p className="font-bold">{t.landing.mailSubject}</p>
              </div>
              <dl className="divide-y divide-border px-5 text-sm">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">{t.landing.mailTarget}</dt>
                  <dd className="font-mono font-medium">NT$9,000</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">{t.landing.mailLowest}</dt>
                  <dd className="font-mono font-semibold text-drop">NT$8,760</dd>
                </div>
              </dl>
              <div className="px-5 pb-5 pt-2">
                <p className="rounded-full bg-primary py-2 text-center text-sm font-bold text-primary-foreground">
                  {t.landing.mailBook}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto w-full max-w-3xl scroll-mt-20 px-5 py-16 sm:px-8">
          <SectionTitle>{t.landing.faqTitle}</SectionTitle>
          <div className="mt-8 space-y-3">
            {t.landing.faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-border px-5 py-4 open:bg-panel"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-3">
                    <FoxFace className="h-8 w-auto shrink-0" />
                    {faq.question}
                  </span>
                  <span aria-hidden="true" className="font-mono text-xl text-primary">
                    <span className="group-open:hidden">＋</span>
                    <span className="hidden group-open:inline">－</span>
                  </span>
                </summary>
                <p className="mt-3 text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="overflow-x-clip bg-pale px-5 pt-14 text-center sm:px-8">
          <h2 className="text-balance text-2xl font-bold">{t.landing.closingTitle}</h2>
          <p className="mt-2 text-foreground">{t.landing.closingText}</p>
          <div className="mt-6">
            <PrimaryCta />
          </div>
          {/* 首屏構圖的縮小版：狐狸搭在頁尾上緣。 */}
          <div className="relative z-10 mt-6 h-[calc(var(--fox)-1rem)] [--fox:15rem]">
            <img
              src="/brand/mark.svg"
              alt=""
              width={630}
              height={630}
              className="absolute bottom-[-1rem] left-1/2 size-[var(--fox)] max-w-none -translate-x-1/2"
            />
            <Paw className="left-[calc(50%-var(--fox)*0.44)]" />
            <Paw className="left-[calc(50%+var(--fox)*0.24)]" />
          </div>
        </section>
      </main>

      <footer className="bg-night px-5 py-8 text-white sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <Link to="/" className="inline-flex items-center gap-3">
            <img src="/brand/mark.svg" alt="" width={630} height={630} className="size-11" />
            <span className="font-display text-lg font-bold">{t.brand}</span>
          </Link>
          <p className="text-sm text-white/75">© 2026 {t.brand}</p>
        </div>
      </footer>
    </div>
  );
}
