import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { CircleUserRound, LoaderCircle, LogOut, Radio } from "lucide-react";
import { toast } from "sonner";

import { useCurrentUser } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useMessages } from "@/lib/i18n";

function useSignOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const t = useMessages();
  const [isPending, setIsPending] = useState(false);

  async function signOut() {
    setIsPending(true);
    await queryClient.cancelQueries();
    queryClient.clear();

    const { error } = await supabase.auth.signOut();
    setIsPending(false);
    if (error) {
      toast.error(t.header.signOutFailed);
      return;
    }

    queryClient.setQueryData(["auth-user"], null);
    await navigate("/auth", { replace: true });
  }

  return { signOut, isPending };
}

/** 頁首右側：已登入是帳號選單，未登入是登入與註冊。 */
export function AccountActions() {
  const { data: user, isPending } = useCurrentUser();
  const { signOut, isPending: isSigningOut } = useSignOut();
  const t = useMessages();

  if (isPending) {
    return <div className="h-8 w-24 animate-pulse rounded-full bg-secondary" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <div className="flex items-center gap-1 sm:gap-2">
        <Button asChild variant="ghost" size="sm" className="px-2.5">
          <Link to="/auth">{t.header.signIn}</Link>
        </Button>
        <Button asChild size="sm" className="font-bold">
          <Link to="/sign-up">{t.header.signUp}</Link>
        </Button>
      </div>
    );
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={isSigningOut}>
          {isSigningOut ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : (
            <CircleUserRound aria-hidden="true" />
          )}
          {t.header.account}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[60] min-w-48">
        <DropdownMenuLabel className="max-w-64 break-all font-normal text-muted-foreground">
          {user.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/app">
            <Radio aria-hidden="true" />
            {t.header.alerts}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {t.header.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
