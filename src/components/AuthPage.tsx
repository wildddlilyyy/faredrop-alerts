import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, LoaderCircle, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

type AuthPageProps = {
  mode: "sign-in" | "sign-up";
};

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const isSignIn = mode === "sign-in";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);

    if (isSignIn) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(
          signInError.message === "Invalid login credentials"
            ? "Email 或密碼不正確 / Invalid email or password."
            : signInError.message,
        );
        setIsPending(false);
        return;
      }

      await navigate({ to: "/app", replace: true });
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin },
    });

    if (signUpError) {
      setError(signUpError.message);
      setIsPending(false);
      return;
    }

    if (data.session) {
      await navigate({ to: "/app", replace: true });
      return;
    }

    setNeedsConfirmation(true);
    setIsPending(false);
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[34rem]" />
      <div className="fine-grid pointer-events-none absolute inset-0 opacity-30" />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <BrandMark />
        <Button asChild variant="ghost" size="sm" className="rounded-full">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            <span className="hidden sm:inline">Back home / 回首頁</span>
            <span className="sm:hidden">首頁</span>
          </Link>
        </Button>
      </header>

      <main className="relative z-10 flex min-h-[calc(100vh-5rem)] items-center justify-center px-5 pb-16 pt-8 sm:px-8">
        <section className="w-full max-w-md rounded-3xl border border-border/80 bg-card/90 p-6 shadow-2xl shadow-primary/10 backdrop-blur-xl sm:p-8">
          {needsConfirmation ? (
            <div className="py-6 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <MailCheck className="size-7" aria-hidden="true" />
              </span>
              <h1 className="mt-6 text-2xl font-bold tracking-tight">Check your email</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                請到信箱確認帳號，完成後即可登入。
              </p>
              <Button asChild className="mt-7 w-full rounded-full">
                <Link to="/auth">Continue to sign in</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                  {isSignIn ? "Welcome back" : "Start watching fares"}
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">
                  {isSignIn ? "登入你的帳號" : "建立你的帳號"}
                </h1>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {isSignIn
                    ? "Sign in to see your flight price alerts."
                    : "One account for every route you want to watch."}
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="email">Email / 電子信箱</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-12 rounded-xl bg-background/60 px-4"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password / 密碼</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={isSignIn ? "current-password" : "new-password"}
                    placeholder="At least 6 characters"
                    minLength={6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-12 rounded-xl bg-background/60 px-4"
                    required
                  />
                </div>

                {error ? (
                  <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive-foreground">
                    {error}
                  </p>
                ) : null}

                <Button type="submit" size="lg" className="h-12 w-full rounded-full" disabled={isPending}>
                  {isPending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                  {isPending
                    ? "Please wait…"
                    : isSignIn
                      ? "Sign in / 登入"
                      : "Create account / 註冊"}
                  {!isPending ? <ArrowRight aria-hidden="true" /> : null}
                </Button>
              </form>

              <p className="mt-7 text-center text-sm text-muted-foreground">
                {isSignIn ? "還沒有帳號？" : "已經有帳號了？"}{" "}
                <Link
                  to={isSignIn ? "/sign-up" : "/auth"}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {isSignIn ? "Create an account" : "Sign in"}
                </Link>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
