import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BellRing,
  CalendarX2,
  Check,
  MailCheck,
  Plane,
  Radar,
} from "lucide-react";

import { AccountActions } from "@/components/AccountActions";
import { BrandMark } from "@/components/BrandMark";
import { Reveal } from "@/components/Reveal";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Radar,
    title: "盯緊熱門航線",
    englishTitle: "Always-on route watching",
    description: "持續監控台北出發的熱門航線（東京、首爾），自動抓最低票價。",
    number: "01",
  },
  {
    icon: MailCheck,
    title: "達標自動通知",
    englishTitle: "Target-price email alerts",
    description: "低於你設定的目標價，就寄 email 提醒你，附上立即訂購連結。",
    number: "02",
  },
  {
    icon: CalendarX2,
    title: "隨時取消",
    englishTitle: "Cancel anytime",
    description: "月訂閱制，不想用隨時停，沒有綁約。",
    number: "03",
  },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Flight Price Notifier | 機票降價通知" },
      {
        name: "description",
        content: "設定航線與目標價，機票降價就通知你。Watch Taipei routes and get an email when fares meet your budget.",
      },
      { property: "og:title", content: "Flight Price Notifier | 機票降價通知" },
      {
        property: "og:description",
        content: "Set a route and a target price — we email you when the fare drops.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
          <BrandMark />
          <AccountActions />
        </div>
      </header>

      <main>
        <section className="relative border-b border-border/60">
          <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[48rem]" />
          <div className="fine-grid pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative mx-auto grid w-full max-w-7xl items-center gap-16 px-5 pb-24 pt-16 sm:px-8 sm:pb-32 sm:pt-24 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
            <Reveal>
              <div className="max-w-3xl">
                <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-2 text-xs font-semibold tracking-wide text-primary">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-primary" />
                  </span>
                  TAIPEI DEPARTURES · FARE WATCHING
                </div>

                <h1 className="text-[clamp(3.4rem,8vw,6.8rem)] font-extrabold leading-[0.88] tracking-[-0.065em] text-foreground">
                  Flight Price
                  <span className="mt-2 block text-primary">Notifier</span>
                </h1>

                <p className="mt-8 max-w-2xl text-xl font-semibold leading-relaxed tracking-tight text-foreground sm:text-2xl">
                  設定航線與目標價，機票降價就通知你
                </p>
                <p className="mt-3 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                  Set a route and a target price — we email you when the fare drops.
                </p>

                <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button asChild size="lg" className="h-12 rounded-full px-6 text-[15px]">
                    <Link to="/sign-up">
                      Get started / 開始使用
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="ghost" className="h-12 rounded-full px-6 text-[15px]">
                    <a href="#features">看看如何運作</a>
                  </Button>
                </div>

                <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-primary" aria-hidden="true" /> 台北出發
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-primary" aria-hidden="true" /> 東京・首爾
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-primary" aria-hidden="true" /> 隨時取消
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal delay={140} className="lg:pl-6">
              <div className="relative mx-auto w-full max-w-lg">
                <div className="absolute -inset-8 rounded-full bg-primary/10 blur-3xl" />
                <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card/90 shadow-2xl shadow-primary/10 backdrop-blur-xl">
                  <div className="flex items-center justify-between border-b border-border/70 px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-2">
                      <span className="size-2 rounded-full bg-primary" />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Price watch / 001
                      </span>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                      監控中
                    </span>
                  </div>

                  <div className="p-5 sm:p-7">
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Taipei</p>
                        <p className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">TPE</p>
                      </div>
                      <div className="flex w-20 items-center gap-2 text-primary sm:w-28">
                        <span className="h-px flex-1 bg-primary/40" />
                        <Plane className="size-5 -rotate-12" aria-hidden="true" />
                        <span className="h-px flex-1 bg-primary/40" />
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Tokyo</p>
                        <p className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">TYO</p>
                      </div>
                    </div>

                    <div className="mt-8 rounded-2xl border border-primary/20 bg-primary/10 p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary">Target status</p>
                          <p className="mt-2 text-lg font-semibold text-foreground">降價到預算內，就通知你</p>
                        </div>
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                          <BellRing className="size-5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Flexible dates</span>
                      <span>Budget first</span>
                      <span>Email alert</span>
                    </div>
                  </div>
                </div>

                <div className="relative mt-4 flex items-center gap-3 rounded-2xl border border-border/80 bg-popover p-4 shadow-xl shadow-background sm:absolute sm:-bottom-10 sm:-right-6 sm:mt-0 sm:w-72">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <MailCheck className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">Notification preview</p>
                    <p className="mt-1 text-sm font-medium text-foreground">目標價已達成，該出發了。</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="features" className="scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
          <div className="mx-auto w-full max-w-7xl">
            <Reveal>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Why it works</p>
                <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
                  你只管出發，票價交給我們盯。
                </h2>
                <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
                  No more refreshing booking sites. Tell us your budget and get back to planning the fun part.
                </p>
              </div>
            </Reveal>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <Reveal key={feature.title} delay={index * 100}>
                    <article className="group relative h-full overflow-hidden rounded-3xl border border-border/80 bg-card p-7 transition-colors duration-300 hover:border-primary/35 sm:p-8">
                      <div className="flex items-start justify-between">
                        <span className="flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">{feature.number}</span>
                      </div>
                      <h3 className="mt-8 text-2xl font-bold tracking-tight text-foreground">{feature.title}</h3>
                      <p className="mt-1 text-sm font-medium text-primary">({feature.englishTitle})</p>
                      <p className="mt-5 text-sm leading-7 text-muted-foreground sm:text-base">{feature.description}</p>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="px-5 pb-24 sm:px-8 sm:pb-32">
          <Reveal className="mx-auto w-full max-w-7xl">
            <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-primary/10 px-6 py-12 text-center sm:px-12 sm:py-16">
              <div className="hero-glow pointer-events-none absolute inset-0" />
              <div className="relative">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Your next trip starts here</p>
                <h2 className="mx-auto mt-4 max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
                  下一張便宜機票，不用靠運氣。
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
                  Set your budget once. We’ll let you know when it’s time to book.
                </p>
                <Button asChild size="lg" className="mt-8 h-12 rounded-full px-7">
                  <Link to="/sign-up">
                    Create your account
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-border/70 px-5 py-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <BrandMark />
          <p className="text-xs text-muted-foreground sm:text-sm">© 2026 Flight Price Notifier</p>
        </div>
      </footer>
    </div>
  );
}
