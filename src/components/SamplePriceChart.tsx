import { useMessages } from "@/lib/i18n";

/**
 * 首頁的示意圖：用固定的範例數字說明「票價跌到目標價就通知」。
 * 這不是實際票價，畫面上必須保留「示意」標示。
 */
const SAMPLE_PRICES = [10400, 10650, 10150, 10300, 9800, 10000, 9550, 9700, 9200, 9350, 8760];
const TARGET = 9000;

const WIDTH = 320;
const HEIGHT = 140;
const MIN = 8400;
const MAX = 10900;

const x = (index: number) => 6 + (index * (WIDTH - 12)) / (SAMPLE_PRICES.length - 1);
const y = (price: number) => HEIGHT - ((price - MIN) / (MAX - MIN)) * HEIGHT;
const twd = (value: number) => `NT$${value.toLocaleString("en-US")}`;

const latest = SAMPLE_PRICES[SAMPLE_PRICES.length - 1]!;

export function SamplePriceChart() {
  const t = useMessages().chart;
  return (
    <figure className="rounded-3xl bg-card p-5 shadow-xl shadow-primary/10 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold text-foreground">{t.route}</p>
        <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
          {t.badge}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mt-4 w-full overflow-visible"
        role="img"
        aria-label={t.label(twd(SAMPLE_PRICES[0]!), twd(latest), twd(TARGET))}
      >
        <line
          x1="0"
          y1={y(TARGET)}
          x2={WIDTH}
          y2={y(TARGET)}
          className="stroke-drop"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <text x="0" y={y(TARGET) + 14} fontSize="11" className="fill-muted-foreground">
          {t.target} {twd(TARGET)}
        </text>
        <polyline
          fill="none"
          className="stroke-primary"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={SAMPLE_PRICES.map((price, index) => `${x(index)},${y(price)}`).join(" ")}
        />
        <circle
          cx={x(SAMPLE_PRICES.length - 1)}
          cy={y(latest)}
          r="5"
          className="fill-drop stroke-background"
          strokeWidth="2"
        />
        {SAMPLE_PRICES.map((price, index) => (
          <circle key={index} cx={x(index)} cy={y(price)} r="10" fill="transparent">
            <title>{twd(price)}</title>
          </circle>
        ))}
      </svg>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
        <div>
          <p className="text-xs text-muted-foreground">{t.lowest}</p>
          <p className="font-mono text-3xl font-semibold leading-tight text-drop">{twd(latest)}</p>
        </div>
        <span className="rounded-full bg-cta px-3 py-1 text-sm font-bold text-white">
          {t.below}
        </span>
      </div>

      <figcaption className="mt-3 text-xs text-muted-foreground">{t.note}</figcaption>
    </figure>
  );
}
