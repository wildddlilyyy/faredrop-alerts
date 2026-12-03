import { AuthPage } from "@/components/AuthPage";
import { usePageMeta } from "@/hooks/use-page-meta";

export function SignUpPage() {
  usePageMeta({
    title: "Create account | Flight Price Notifier",
    description: "Create your Flight Price Notifier account to watch flight prices from Taipei.",
    noindex: true,
  });
  return <AuthPage mode="sign-up" />;
}
