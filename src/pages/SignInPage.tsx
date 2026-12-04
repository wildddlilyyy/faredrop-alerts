import { AuthPage } from "@/components/AuthPage";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useMessages } from "@/lib/i18n";

export function SignInPage() {
  const t = useMessages();
  usePageMeta({ ...t.meta.signIn, noindex: true });
  return <AuthPage mode="sign-in" />;
}
