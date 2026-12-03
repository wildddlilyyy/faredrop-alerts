import { Link } from "@tanstack/react-router";
import { Plane } from "lucide-react";

import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <Link
      to="/"
      aria-label="Flight Price Notifier home"
      className={cn("group inline-flex items-center gap-2.5", className)}
    >
      <span className="flex size-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
        <Plane className="size-4 -rotate-12" aria-hidden="true" />
      </span>
      <span className="text-sm font-semibold tracking-tight text-foreground sm:text-[15px]">
        Flight Price Notifier
      </span>
    </Link>
  );
}
