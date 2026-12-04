import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppRoutes } from "@/App";
import { listSubscriptions } from "@/lib/flight-api";

const { getUserMock, getSessionMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  getSessionMock: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser: getUserMock, getSession: getSessionMock } },
}));

class NoopIntersectionObserver {
  observe() {}
  disconnect() {}
}
vi.stubGlobal("IntersectionObserver", NoopIntersectionObserver);

const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
  const body =
    init?.method === "POST"
      ? { ok: true }
      : { subscriptions: [{ route: "TPE-TYO", plan_name: "tokyo", target_price: 10000 }] };
  return new Response(JSON.stringify(body), { status: 200 });
});
vi.stubGlobal("fetch", fetchMock);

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
  beforeEach(() => {
    fetchMock.mockClear();
    getSessionMock.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });
  });

  it("renders the landing page at /", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });
    renderAt("/");
    expect(await screen.findByText("設定航線與目標價，機票降價就通知你")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("機票到你的價");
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

  it("shows the subscribed state and saves a new target price", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "test-user", email: "traveler@example.com" } },
      error: null,
    });
    renderAt("/app");
    expect(await screen.findByText("目前目標價 NT$10,000")).toBeInTheDocument();
    expect(screen.getAllByText("已訂閱")).toHaveLength(1);

    fireEvent.change(screen.getByLabelText("台北 ✈ 首爾 目標價（TWD）"), {
      target: { value: "7000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "開始追蹤" }));

    await waitFor(() => {
      const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
      expect(JSON.parse(String(post?.[1]?.body))).toEqual({
        plan_name: "seoul",
        target_price: 7000,
      });
    });

    // Every call is signed with the session token and none names an email.
    for (const [url, init] of fetchMock.mock.calls) {
      expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-token");
      expect(String(url)).not.toContain("email");
    }
  });

  it("shows the empty state only when nothing is tracked", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "test-user", email: "traveler@example.com" } },
      error: null,
    });
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ subscriptions: [] }), { status: 200 }),
    );
    renderAt("/app");
    expect(await screen.findByText("還沒有追蹤的航線")).toBeInTheDocument();
  });

  it("does not call the API without a session", async () => {
    getSessionMock.mockResolvedValue({ data: { session: null }, error: null });
    await expect(listSubscriptions()).rejects.toThrow("not signed in");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows 404 for unknown paths", async () => {
    renderAt("/nope");
    expect(await screen.findByText("找不到這個頁面")).toBeInTheDocument();
  });
});
