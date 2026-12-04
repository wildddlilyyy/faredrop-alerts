import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** 搭在白色帶上緣的爪子，純裝飾。大小與位置跟著狐狸（--fox）縮放。 */
export function Paw({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 80 52"
      className={cn("absolute bottom-[-1px] w-[calc(var(--fox)*0.2)]", className)}
      aria-hidden="true"
    >
      <path d="M4 52C4 18 18 4 40 4s36 14 36 48Z" className="fill-primary" />
      <path
        d="M28 34v14M40 30v18M52 34v14"
        className="stroke-lavender"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 首屏舞台：大狐狸雙爪搭在下方白色帶上。
 * 狐狸大小只改 --fox；舞台高度要讓耳朵留在頁首下方，不被切掉。
 * 兩側卡片只在寬螢幕出現；右邊的降價對話框是示範內容，必須保留「示意」標示。
 */
export function HeroFox() {
  const t = useMessages().hero;
  return (
    <div className="relative z-10 h-[calc(var(--fox)-1rem)] overflow-x-clip bg-pale [--fox:min(24rem,104vw)] sm:[--fox:32rem] xl:[--fox:clamp(32rem,calc(100vh-16rem),36rem)]">
      <div className="absolute bottom-[-2.5rem] left-1/2 -translate-x-1/2">
        <img
          src="/brand/mark.svg"
          alt=""
          width={630}
          height={630}
          className="size-[var(--fox)] max-w-none origin-top motion-safe:animate-ring"
        />
      </div>
      <Paw className="left-[calc(50%-var(--fox)*0.44)]" />
      <Paw className="left-[calc(50%+var(--fox)*0.24)]" />

      <div className="relative mx-auto hidden h-full w-full max-w-6xl px-8 lg:block">
        <div className="absolute left-8 top-16 w-56 rounded-3xl bg-card/80 p-5 text-sm">
          <p className="font-bold">{t.watching}</p>
          <ul className="mt-2 divide-y divide-dashed divide-lavender">
            {t.routes.map((route) => (
              <li key={route} className="py-2">
                {route}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">{t.frequency}</p>
        </div>

        <div className="absolute right-8 top-14 w-60 rounded-3xl bg-card p-5 shadow-xl shadow-primary/10">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-primary">{t.dropped}</p>
            <span className="rounded-full border border-border px-2 text-xs text-muted-foreground">
              {t.sample}
            </span>
          </div>
          <p className="mt-1 text-sm">{t.droppedRoute}</p>
          <p className="font-mono text-3xl font-semibold leading-tight text-drop">NT$8,760</p>
          <p className="text-xs text-muted-foreground">{t.below}</p>
        </div>
      </div>
    </div>
  );
}
