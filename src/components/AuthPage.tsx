import { Link, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, LoaderCircle, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

import { BrandMark } from "@/components/BrandMark";
import { FoxMascot } from "@/components/FoxMascot";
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
            ? "Email 或密碼不正確。"
            : signInError.message,
        );
        setIsPending(false);
        return;
      }

      await navigate("/app", { replace: true });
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
      await navigate("/app", { replace: true });
      return;
    }

    setNeedsConfirmation(true);
    setIsPending(false);
  }

  return (
    <div className="min-h-screen bg-panel">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <BrandMark />
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              回首頁
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex justify-center px-5 py-12 sm:px-8 sm:py-16">
        <section className="w-full max-w-md self-start rounded-3xl border border-border bg-card p-6 shadow-xl shadow-primary/10 sm:p-8">
          {needsConfirmation ? (
            <div className="py-6 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-lavender text-primary">
                <MailCheck className="size-7" aria-hidden="true" />
              </span>
              <h1 className="mt-6 text-2xl font-bold tracking-tight">請查看信箱</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                請到信箱確認帳號，完成後即可登入。
              </p>
              <Button asChild className="mt-7 w-full">
                <Link to="/auth">前往登入</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-8 text-center">
                <FoxMascot className="mb-3 size-20" />
                <h1 className="text-2xl font-bold text-foreground">
                  {isSignIn ? "登入你的帳號" : "建立你的帳號"}
                </h1>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {isSignIn
                    ? "登入後查看與修改你的目標價。"
                    : "用 Email 註冊，就能設定要追蹤的航線。"}
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="email">電子信箱（Email）</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-12 px-4"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">密碼</Label>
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
                      ※ 至少 6 個字元
                    </p>
                  )}
                </div>

                {error ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                  >
                    {error}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  className="h-12 w-full font-bold"
                  disabled={isPending}
                >
                  {isPending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                  {isPending ? "處理中…" : isSignIn ? "登入" : "註冊"}
                  {!isPending ? <ArrowRight aria-hidden="true" /> : null}
                </Button>
              </form>

              <p className="mt-7 text-center text-sm text-muted-foreground">
                {isSignIn ? "還沒有帳號？" : "已經有帳號了？"}{" "}
                <Link
                  to={isSignIn ? "/sign-up" : "/auth"}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {isSignIn ? "建立帳號" : "前往登入"}
                </Link>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
