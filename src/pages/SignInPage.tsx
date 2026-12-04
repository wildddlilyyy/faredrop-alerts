import { AuthPage } from "@/components/AuthPage";
import { usePageMeta } from "@/hooks/use-page-meta";

export function SignInPage() {
  usePageMeta({
    title: "登入 | FoxBellFly 狐鈴",
    description: "登入 FoxBellFly 狐鈴，查看與修改你的機票目標價。",
    noindex: true,
  });
  return <AuthPage mode="sign-in" />;
}
