import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/components/AuthPage";

export const Route = createFileRoute("/sign-up")({
  head: () => ({
    meta: [
      { title: "Create account | Flight Price Notifier" },
      { name: "description", content: "Create your Flight Price Notifier account to watch flight prices from Taipei." },
      { property: "og:title", content: "Create account | Flight Price Notifier" },
      { property: "og:description", content: "Set your budget and get ready for flight price alerts from Taipei." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SignUpRoute,
});

function SignUpRoute() {
  return <AuthPage mode="sign-up" />;
}
