import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/components/AuthPage";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in | Flight Price Notifier" },
      { name: "description", content: "Sign in to your Flight Price Notifier account and fare-alert dashboard." },
      { property: "og:title", content: "Sign in | Flight Price Notifier" },
      { property: "og:description", content: "Access your flight price alerts from Taipei." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SignInRoute,
});

function SignInRoute() {
  return <AuthPage mode="sign-in" />;
}
