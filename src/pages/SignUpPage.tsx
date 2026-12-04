import { AuthPage } from "@/components/AuthPage";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useMessages } from "@/lib/i18n";

export function SignUpPage() {
  const t = useMessages();
  usePageMeta({ ...t.meta.signUp, noindex: true });
  return <AuthPage mode="sign-up" />;
}
