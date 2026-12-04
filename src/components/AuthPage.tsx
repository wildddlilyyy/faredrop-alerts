import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useNavigate } from "react-router";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { FoxFace } from "@/components/FoxFace";
import { useCurrentUser } from "@/components/RequireAuth";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { listSubscriptions } from "@/lib/flight-api";
import { useMessages } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

type AuthPageProps = {
  mode: "sign-in" | "sign-up";
};

type ErrorKey = keyof Messages["auth"]["errors"];

// Supabase error codes we explain; anything else gets the general message.
const errorKeys: Record<string, ErrorKey> = {
  invalid_credentials: "invalid_credentials",
  email_not_confirmed: "email_not_confirmed",
  weak_password: "weak_password",
  email_address_invalid: "email_address_invalid",
  over_request_rate_limit: "rate_limited",
  over_email_send_rate_limit: "rate_limited",
};

// A confirmation link goes straight to target setup. Supabase must list this URL as a redirect URL,
// otherwise it falls back to the home page.
const confirmationTarget = () => `${window.location.origin}/app`;

// Someone with nothing tracked yet goes to setup; everyone else, and any failure, goes home.
async function destinationAfterSignIn(): Promise<"/app" | "/"> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000));
  const subscriptions = await Promise.race([listSubscriptions().catch(() => null), timeout]);
  return subscriptions?.length === 0 ? "/app" : "/";
}

// Keep the key rather than the text, so a shown error follows a language switch.
const describe = (code: string | undefined): ErrorKey => errorKeys[code ?? ""] ?? "unknown";

function ResendButton({ email }: { email: string }) {
  const t = useMessages().auth;
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  async function resend() {
    setState("sending");
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: confirmationTarget() },
    });
    setState(error ? "failed" : "sent");
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={resend}
        disabled={state === "sending" || state === "sent"}
      >
        {state === "sending" ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
        {t.resend}
      </Button>
      {state === "sent" ? (
        <p role="status" className="text-center text-sm text-muted-foreground">
          {t.resent}
        </p>
      ) : null}
      {state === "failed" ? (
        <p role="status" className="text-center text-sm text-destructive">
          {t.resendFailed}
        </p>
      ) : null}
    </div>
  );
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failure, setFailure] = useState<ErrorKey | null>(null);
  const t = useMessages().auth;
  const [isPending, setIsPending] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const isSignIn = mode === "sign-in";

  // Someone who is already signed in has nothing to do on these pages. While a submit is being
  // handled, enter() decides where to go instead.
  if (currentUser && !isPending) return <Navigate to="/" replace />;

  async function enter(user: User) {
    const destination = await destinationAfterSignIn();
    // Replace the cached "signed out" before leaving, or the next page still believes it.
    await queryClient.cancelQueries({ queryKey: ["auth-user"] });
    queryClient.setQueryData(["auth-user"], user);
    toast.success(t.signedIn);
    await navigate(destination, { replace: true });
  }

  function fail(next: ErrorKey) {
    setFailure(next);
    setIsPending(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    setIsPending(true);

    if (isSignIn) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return fail(describe(error.code));
      return enter(data.user);
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: confirmationTarget() },
    });
    // New and already registered emails must end on the same screen, so that this form
    // cannot be used to find out who has an account.
    if (error && error.code !== "user_already_exists") return fail(describe(error.code));
    if (data.session && data.user) return enter(data.user);

    setNeedsConfirmation(true);
    setIsPending(false);
  }

  return (
    <div className="min-h-screen bg-panel">
      <SiteHeader />

      <main className="flex justify-center px-5 py-12 sm:px-8 sm:py-16">
        <section className="w-full max-w-md self-start rounded-3xl border border-border bg-card p-6 shadow-xl shadow-primary/10 sm:p-8">
          {needsConfirmation ? (
            <div className="py-6 text-center">
              <FoxFace mood="chime" className="mx-auto h-28 w-auto" />
              <h1 className="mt-4 text-2xl font-bold tracking-tight">{t.checkMailTitle}</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {t.checkMailBefore}
                <strong className="break-all text-foreground">{email.trim()}</strong>
                {t.checkMailAfter}
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{t.checkMailHelp}</p>
              <Button asChild className="mb-3 mt-7 w-full">
                <Link to="/auth">{t.goSignIn}</Link>
              </Button>
              <ResendButton email={email.trim()} />
            </div>
          ) : (
            <>
              <div className="mb-8 text-center">
                <FoxFace
                  mood={failure ? "puzzled" : "watching"}
                  className="mx-auto mb-3 h-24 w-auto"
                />
                <h1 className="text-2xl font-bold text-foreground">
                  {isSignIn ? t.signInTitle : t.signUpTitle}
                </h1>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {isSignIn ? t.signInIntro : t.signUpIntro}
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="email">{t.email}</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setFailure(null);
                    }}
                    className="h-12 px-4"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">{t.password}</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={isSignIn ? "current-password" : "new-password"}
                    aria-describedby={isSignIn ? undefined : "password-hint"}
                    minLength={6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-12 px-4"
                    required
                  />
                  {isSignIn ? null : (
                    <p id="password-hint" className="text-xs text-muted-foreground">
                      {t.passwordHint}
                    </p>
                  )}
                </div>

                {failure ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                  >
                    {t.errors[failure]}
                  </div>
                ) : null}

                {failure === "email_not_confirmed" ? <ResendButton email={email.trim()} /> : null}

                <Button
                  type="submit"
                  size="lg"
                  className="h-12 w-full font-bold"
                  disabled={isPending}
                >
                  {isPending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                  {isPending ? t.pending : isSignIn ? t.signIn : t.signUp}
                  {!isPending ? <ArrowRight aria-hidden="true" /> : null}
                </Button>
              </form>

              <p className="mt-7 text-center text-sm text-muted-foreground">
                {isSignIn ? t.noAccount : t.hasAccount}{" "}
                <Link
                  to={isSignIn ? "/sign-up" : "/auth"}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {isSignIn ? t.createAccount : t.goSignIn}
                </Link>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
