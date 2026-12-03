import { AuthPage } from "@/components/AuthPage";
import { usePageMeta } from "@/hooks/use-page-meta";

export function SignInPage() {
  usePageMeta({
    title: "Sign in | Flight Price Notifier",
    description: "Sign in to your Flight Price Notifier account and fare-alert dashboard.",
    noindex: true,
  });
  return <AuthPage mode="sign-in" />;
}
