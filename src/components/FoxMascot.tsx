import { cn } from "@/lib/utils";

/** Logo 裡的狐狸，純裝飾用，旁邊一定要有文字說明內容。 */
export function FoxMascot({ className }: { className?: string }) {
  return (
    <img
      src="/brand/mark.svg"
      alt=""
      width={630}
      height={630}
      className={cn("mx-auto size-24", className)}
    />
  );
}
