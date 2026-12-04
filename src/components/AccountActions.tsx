import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";

import { SignOutButton } from "@/components/SignOutButton";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function AccountActions() {
  const { data: user, isPending } = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
    retry: false,
    staleTime: 30_000,
  });

  if (isPending) {
    return <div className="h-9 w-36 animate-pulse rounded-full bg-secondary" aria-hidden="true" />;
  }

  if (user) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link to="/app">
            我的追蹤
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
        <SignOutButton size="sm" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <Button asChild variant="ghost" size="sm">
        <Link to="/auth">登入</Link>
      </Button>
      <Button asChild size="sm" className="font-bold">
        <Link to="/sign-up">註冊</Link>
      </Button>
    </div>
  );
}
