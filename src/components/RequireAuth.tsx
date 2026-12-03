import type { User } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { Navigate, Outlet, useOutletContext } from "react-router";

import { supabase } from "@/integrations/supabase/client";

export async function fetchAuthUser(): Promise<User | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

/** Guards nested routes: signed-out visitors are sent to /auth. */
export function RequireAuth() {
  const { data: user, isPending } = useQuery({
    queryKey: ["auth-user"],
    queryFn: fetchAuthUser,
    retry: false,
    staleTime: 30_000,
  });

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoaderCircle className="size-6 animate-spin text-primary" aria-label="Loading" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <Outlet context={user} />;
}

export function useAuthUser() {
  return useOutletContext<User>();
}
