import { Link } from "react-router";
import { BellRing, Plane, Wallet } from "lucide-react";

import { AccountActions } from "@/components/AccountActions";
import { BrandMark } from "@/components/BrandMark";
import { FoxMascot } from "@/components/FoxMascot";
import { SamplePriceChart } from "@/components/SamplePriceChart";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/hooks/use-page-meta";

const routes = [
  { from: "台北", to: "東京", code: "TPE → TYO" },
  { from: "台北", to: "首爾", code: "TPE → SEL" },
];

const steps = [
  {
    icon: Plane,
    title: "選路線",
    description: "用 Email 註冊後，選擇台北出發到東京或首爾。",
  },
  {
    icon: Wallet,
    title: "設定目標價",
    description: "填入你願意出手的新台幣金額，之後可以隨時回來修改。",
  },
  {
    icon: BellRing,
    title: "收到通知",
    description: "票價降到目標價或更低時，我們寄 Email 給你，附上訂購連結。",
  },
];

const faqs = [
  {
    question: "支援哪些航線？",
    answer: "目前是台北出發到東京、首爾兩條航線。",
  },
  {
    question: "多久查一次票價？",
    answer: "系統約每 30 分鐘查詢一次。票價資料來自第三方，不一定即時反映訂票網站的最新價格。",
  },
  {
    question: "通知裡的價格就是最後付的價格嗎？",
    answer: "不一定。實際價格、稅費與空位，以訂票網站結帳頁面顯示為準。",
  },
  {
    question: "可以直接在這裡買機票嗎？",
    answer: "不行。我們只負責通知，通知信裡的連結會帶你到訂票網站。",
  },
  {
    question: "目標價可以修改嗎？",
    answer: "可以。登入後在「我的追蹤」輸入新的金額，按「更新目標價」即可。",
  },
];

function SectionTitle({ children }: { children: string }) {
  return <h2 className="text-center text-2xl font-bold text-foreground sm:text-3xl">{children}</h2>;
}

function SignUpButton() {
  return (
    <Button asChild size="lg" className="h-12 px-8 text-base font-bold shadow-lg shadow-primary/25">
      <Link to="/sign-up">用 Email 註冊</Link>
    </Button>
  );
}

export function LandingPage() {
  usePageMeta({
    title: "FoxBellFly 狐鈴 | 機票降價通知",
    description: "設定台北出發的航線與目標價，機票降價就寄 email 通知你。",
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border bg-background">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <BrandMark />
          <div className="flex items-center gap-6">
            <nav
              aria-label="頁面導覽"
              className="hidden gap-6 text-sm text-muted-foreground md:flex"
            >
              <a href="#how" className="hover:text-primary">
                使用方式
              </a>
              <a href="#mail" className="hover:text-primary">
                通知信範例
              </a>
              <a href="#faq" className="hover:text-primary">
                常見問題
              </a>
            </nav>
            <AccountActions />
          </div>
        </div>
      </header>

      <main>
        <section className="bg-pale">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <p className="inline-block rounded-full bg-lavender px-3.5 py-1 text-sm font-bold text-foreground">
                機票降價通知
              </p>
              <h1 className="mt-5 text-[clamp(2rem,4.5vw,3rem)] font-bold leading-snug text-foreground">
                <span className="inline-block">機票到你的價，</span>
                <span className="inline-block text-primary">狐鈴就響。</span>
              </h1>
              <p className="mt-4 text-lg font-medium text-foreground">
                設定航線與目標價，機票降價就通知你
              </p>
              <p className="mt-2 max-w-xl text-muted-foreground">
                選好台北出發的航線、填入預算，不用每天自己查。票價降到目標價或更低時，我們寄 Email
                告訴你。
              </p>
              <div className="mt-7">
                <SignUpButton />
                <p className="mt-3 text-sm text-muted-foreground">
                  已經有帳號？{" "}
                  <Link to="/auth" className="text-primary underline underline-offset-4">
                    登入
                  </Link>
                </p>
              </div>
            </div>
            <SamplePriceChart />
          </div>
        </section>

        <section aria-label="支援航線" className="border-b border-border">
          <ul className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-6 sm:grid-cols-2 sm:px-8">
            {routes.map((route) => (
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
          <SectionTitle>使用方式：3 個步驟</SectionTitle>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="rounded-3xl bg-panel p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-full bg-lavender text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-sm font-semibold text-primary">
                      STEP {index + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{step.title}</h3>
                  <p className="mt-1 text-muted-foreground">{step.description}</p>
                </li>
              );
            })}
          </ol>
        </section>

        <section id="mail" className="scroll-mt-20 bg-panel">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-2">
            <div>
              <SectionTitle>通知信大概長這樣</SectionTitle>
              <p className="mt-5 text-muted-foreground">
                只有票價達到你的目標時才寄信，短時間內不會重複寄同樣的通知。
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                ※ 右側是版面示意，實際信件的文字與排版可能不同。
              </p>
            </div>
            <div className="overflow-hidden rounded-3xl border border-border bg-background">
              <div className="border-b border-border px-5 py-3 text-sm">
                <p className="text-muted-foreground">主旨（示意）</p>
                <p className="font-bold">台北 → 東京的機票降到你的目標價了</p>
              </div>
              <dl className="divide-y divide-border px-5 text-sm">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">你的目標價</dt>
                  <dd className="font-mono font-medium">NT$9,000</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">查到的最低價</dt>
                  <dd className="font-mono font-semibold text-drop">NT$8,760</dd>
                </div>
              </dl>
              <div className="px-5 pb-5 pt-2">
                <p className="rounded-full bg-primary py-2 text-center text-sm font-bold text-primary-foreground">
                  立即訂購
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto w-full max-w-3xl scroll-mt-20 px-5 py-16 sm:px-8">
          <SectionTitle>常見問題</SectionTitle>
          <div className="mt-8 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-border px-5 py-4 open:bg-panel"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                  {faq.question}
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

        <section className="bg-lavender px-5 py-14 text-center sm:px-8">
          <FoxMascot className="mb-4 size-28" />
          <h2 className="text-2xl font-bold">下一張便宜機票，不用靠運氣。</h2>
          <p className="mt-2 text-foreground">設定一次目標價，剩下的交給狐鈴。</p>
          <div className="mt-6">
            <SignUpButton />
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-5 py-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <BrandMark />
          <p className="text-sm text-muted-foreground">© 2026 FoxBellFly 狐鈴</p>
        </div>
      </footer>
    </div>
  );
}
