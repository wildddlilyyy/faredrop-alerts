import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { Route as AuthenticatedRoute } from "@/routes/_authenticated/route";

const { getUserMock } = vi.hoisted(() => ({ getUserMock: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser: getUserMock } },
}));

function runAuthGate() {
  const beforeLoad = AuthenticatedRoute.options.beforeLoad;
  if (!beforeLoad) throw new Error("The authenticated route must have a beforeLoad guard");
  return beforeLoad({} as never);
}

describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("redirects a signed-out visitor from /app to /auth", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });

    await expect(runAuthGate()).rejects.toMatchObject({ options: { to: "/auth" } });
  });

  it("allows a signed-in user through the /app guard", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "test-user", email: "traveler@example.com" } },
      error: null,
    });

    await expect(runAuthGate()).resolves.toMatchObject({
      user: { email: "traveler@example.com" },
    });
  });
});
