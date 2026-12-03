import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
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
    return <div className="h-10 w-36 animate-pulse rounded-full bg-secondary" aria-hidden="true" />;
  }

  if (user) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button asChild variant="ghost" size="sm" className="hidden rounded-full sm:inline-flex">
          <Link to="/app">
            Dashboard
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
        <SignOutButton size="sm" />
      </div>
    );
  }

  return (
    <Button asChild size="sm" className="rounded-full px-4 sm:px-5">
      <Link to="/auth">Sign in / 登入</Link>
    </Button>
  );
}
