import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import { Globe, House, Menu } from "lucide-react";

import { AccountActions } from "@/components/AccountActions";
import { BrandMark } from "@/components/BrandMark";
import { useCurrentUser } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LANGUAGES, setLang, useLang, useMessages, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function LanguageMenu() {
  const lang = useLang();
  const t = useMessages();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="px-2.5">
          <Globe aria-hidden="true" />
          <span className="sr-only">{t.header.language}</span>
          <span className="max-[359px]:hidden">{t.header.languageShort}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[60]">
        <DropdownMenuRadioGroup value={lang} onValueChange={(value) => setLang(value as Lang)}>
          {LANGUAGES.map((item) => (
            <DropdownMenuRadioItem key={item.value} value={item.value} lang={item.value}>
              {item.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** 每一頁共用的頁首：選單、語言、帳號。寬度不足 lg 時選單收進按鈕裡。 */
export function SiteHeader() {
  const t = useMessages();
  const { data: user } = useCurrentUser();
  const { pathname, hash, key } = useLocation();

  // The router keeps the old scroll position, and does not follow #anchors by itself.
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView?.();
    else window.scrollTo(0, 0);
  }, [pathname, hash, key]);

  const links = [
    { to: "/", label: t.header.home },
    ...(user ? [{ to: "/app", label: t.header.alerts }] : []),
    { to: "/#how", label: t.header.how },
    { to: "/#mail", label: t.header.mail },
    { to: "/#faq", label: t.header.faq },
  ];
  const isCurrent = (to: string) => !hash && to === pathname;

  return (
    <header className="sticky top-0 z-50 bg-pale">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
        <BrandMark />
        <div className="flex items-center gap-1 sm:gap-2 lg:gap-6">
          <nav aria-label={t.header.nav} className="hidden gap-6 text-sm lg:flex">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                aria-current={isCurrent(link.to) ? "page" : undefined}
                className={cn(
                  "hover:text-primary",
                  isCurrent(link.to) ? "font-bold text-primary" : "text-muted-foreground",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            {!user || pathname === "/" ? null : (
              <Button asChild variant="ghost" size="sm" className="px-2.5 lg:hidden">
                <Link to="/" aria-label={t.header.home}>
                  <House aria-hidden="true" />
                </Link>
              </Button>
            )}
            <LanguageMenu />
            <AccountActions />
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="px-2.5 lg:hidden"
                  aria-label={t.header.menu}
                >
                  <Menu aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="z-[60] min-w-40">
                {links.map((link) => (
                  <DropdownMenuItem key={link.to} asChild>
                    <Link to={link.to} aria-current={isCurrent(link.to) ? "page" : undefined}>
                      {link.label}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
