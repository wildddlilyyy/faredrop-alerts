import { cn } from "@/lib/utils";

export type FoxMood = "normal" | "watching" | "chime" | "sleeping" | "puzzled";

/** 兩隻眼睛的水平間距（以下座標都是 Logo 原圖的座標）。 */
const EYE_GAP = 192;
const INK = "#28133b";
const FOX = "#7340df";

function Eyelids() {
  return [0, EYE_GAP].map((x) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <path d="M210.5 388A52 52 0 1 1 313.5 388Z" fill={FOX} />
      <path d="M215 388h94" stroke={INK} strokeWidth="9" strokeLinecap="round" />
    </g>
  ));
}

function ClosedEyes() {
  return [0, EYE_GAP].map((x) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <path d="M212 381a50 50 0 0 1 100 0Z" fill={FOX} />
      <path d="M212 381a50 50 0 0 0 100 0Z" fill="#d2bbfa" />
      <path
        d="M222 384q40 28 80 0"
        fill="none"
        stroke={INK}
        strokeWidth="9"
        strokeLinecap="round"
      />
    </g>
  ));
}

/**
 * 狐鈴的表情。臉型完全沿用 Logo（/brand/mark.svg），只疊加眼睛和小道具。
 * 純裝飾用，旁邊一定要有文字說明內容。
 */
export function FoxFace({ mood = "normal", className }: { mood?: FoxMood; className?: string }) {
  return (
    <svg
      viewBox="40 30 630 700"
      className={cn("shrink-0", className)}
      aria-hidden="true"
      data-mood={mood}
    >
      <g transform={mood === "puzzled" ? "rotate(-14 360 400)" : undefined}>
        <image href="/brand/mark.svg" x="45" y="70" width="630" height="630" />
        {mood === "watching" ? <Eyelids /> : null}
        {mood === "sleeping" ? <ClosedEyes /> : null}
      </g>
      {mood === "chime" ? (
        <>
          <path
            d="M262 618q-22 22 0 44M240 605q-34 35 0 71M458 618q22 22 0 44M480 605q34 35 0 71"
            fill="none"
            stroke={FOX}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="m560 170 10 28 28 10-28 10-10 28-10-28-28-10 28-10ZM150 240l7 20 20 7-20 7-7 20-7-20-20-7 20-7Z"
            fill="#ffc94d"
          />
        </>
      ) : null}
      {mood === "sleeping" ? (
        <text x="305" y="170" fontSize="100" fontWeight="700" fill={FOX} className="font-display">
          Zz
        </text>
      ) : null}
      {mood === "puzzled" ? (
        <text
          x="570"
          y="250"
          fontSize="170"
          fontWeight="700"
          fill="#ff5a5f"
          className="font-display"
        >
          ?
        </text>
      ) : null}
    </svg>
  );
}
