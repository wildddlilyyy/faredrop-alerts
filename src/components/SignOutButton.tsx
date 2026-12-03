import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { LoaderCircle, LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type SignOutButtonProps = {
  className?: string;
  variant?: "ghost" | "outline" | "secondary";
  size?: "sm" | "default";
};

export function SignOutButton({
  className,
  variant = "outline",
  size = "default",
}: SignOutButtonProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    setIsPending(true);
    await queryClient.cancelQueries();
    queryClient.clear();

    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("無法登出，請再試一次 / Could not sign out");
      setIsPending(false);
      return;
    }

    queryClient.setQueryData(["auth-user"], null);
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={cn("rounded-full", className)}
      onClick={handleSignOut}
      disabled={isPending}
    >
      {isPending ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <LogOut aria-hidden="true" />
      )}
      {isPending ? "Signing out…" : "Sign out / 登出"}
    </Button>
  );
}
