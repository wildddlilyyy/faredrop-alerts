import { AuthPage } from "@/components/AuthPage";
import { usePageMeta } from "@/hooks/use-page-meta";

export function SignUpPage() {
  usePageMeta({
    title: "註冊 | FoxBellFly 狐鈴",
    description: "註冊 FoxBellFly 狐鈴，追蹤台北出發的機票價格。",
    noindex: true,
  });
  return <AuthPage mode="sign-up" />;
}
