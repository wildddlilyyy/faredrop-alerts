import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { AppRoutes } from "@/App";

const { getUserMock } = vi.hoisted(() => ({ getUserMock: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser: getUserMock } },
}));

class NoopIntersectionObserver {
  observe() {}
  disconnect() {}
}
vi.stubGlobal("IntersectionObserver", NoopIntersectionObserver);

function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("App routing", () => {
  it("renders the landing page at /", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });
    renderAt("/");
    expect(await screen.findByText("設定航線與目標價，機票降價就通知你")).toBeInTheDocument();
  });

  it.each(["/auth", "/sign-in"])("renders the sign-in page at %s", async (path) => {
    renderAt(path);
    expect(await screen.findByText("登入你的帳號")).toBeInTheDocument();
  });

  it("renders the sign-up page at /sign-up", async () => {
    renderAt("/sign-up");
    expect(await screen.findByText("建立你的帳號")).toBeInTheDocument();
  });

  it("redirects a signed-out visitor from /app to sign in", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });
    renderAt("/app");
    expect(await screen.findByText("登入你的帳號")).toBeInTheDocument();
  });

  it("lets a signed-in user into /app", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "test-user", email: "traveler@example.com" } },
      error: null,
    });
    renderAt("/app");
    expect(await screen.findByText("Hi traveler@example.com")).toBeInTheDocument();
  });

  it("shows 404 for unknown paths", async () => {
    renderAt("/nope");
    expect(await screen.findByText("Page not found")).toBeInTheDocument();
  });
});
