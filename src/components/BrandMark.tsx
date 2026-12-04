import { Link } from "react-router";

import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <Link to="/" className={cn("inline-flex shrink-0 items-center", className)}>
      {/* 手機版空間有限，只顯示狐狸頭。 */}
      <picture>
        <source media="(min-width: 640px)" srcSet="/brand/logo.svg" width={2030} height={640} />
        <img
          src="/brand/mark.svg"
          alt="FoxBellFly 狐鈴"
          width={630}
          height={630}
          className="h-11 w-auto sm:h-12"
        />
      </picture>
    </Link>
  );
}
