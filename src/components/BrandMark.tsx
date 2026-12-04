import { Link } from "react-router";

import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <Link to="/" className={cn("inline-flex shrink-0 items-center", className)}>
      <img
        src="/brand/logo.svg"
        alt="FoxBellFly 狐鈴"
        width={2113}
        height={669}
        className="h-11 w-auto sm:h-12"
      />
    </Link>
  );
}
