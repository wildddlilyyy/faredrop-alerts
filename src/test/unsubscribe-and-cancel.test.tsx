import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppRoutes } from "@/App";

const auth = vi.hoisted(() => ({
  getUser: vi.fn(),
  getSession: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));

const fetchMock = vi.fn();
const user = { id: "test-user", email: "traveler@example.com" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const tracked = { subscriptions: [{ route: "TPE-TYO", plan_name: "tokyo", target_price: 9000 }] };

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

const link = "/unsubscribe#u=user-1&r=TPE-TYO&t=token-1";

describe("Stopping alerts", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    auth.getUser.mockResolvedValue({ data: { user: null }, error: null });
    auth.getSession.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("changes nothing until the button is pressed", async () => {
    fetchMock.mockResolvedValue(json({ ok: true }));
    renderAt(link);
    const button = await screen.findByRole("button", { name: "停止這條航線的通知" });
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(button);
    expect(await screen.findByRole("heading", { name: "已停止通知" })).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/unsubscribe$/);
    expect(JSON.parse(String(init.body))).toEqual({
      u: "user-1",
      r: "TPE-TYO",
      t: "token-1",
      all: false,
    });
  });

  it.each([
    [403, "這個連結無法使用"],
    [410, "這個連結已經用過了"],
  ])("explains a %s reply", async (status, heading) => {
    fetchMock.mockResolvedValue(json({}, status));
    renderAt(link);
    fireEvent.click(await screen.findByRole("button", { name: "停止所有航線的通知" }));
    expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
  });

  it("rejects an incomplete link without calling the API", async () => {
    renderAt("/unsubscribe#r=TPE-TYO");
    expect(await screen.findByRole("heading", { name: "這個連結無法使用" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("cancels a tracked route from the dashboard after confirming", async () => {
    auth.getUser.mockResolvedValue({ data: { user }, error: null });
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) =>
      init?.method === "POST" ? json({ ok: true }) : json(tracked),
    );
    renderAt("/app");
    fireEvent.click(await screen.findByRole("button", { name: "停止追蹤" }));
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/cancel"))).toBe(false);

    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(
      Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent === "停止追蹤")!,
    );
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/cancel"))).toBe(true),
    );
  });

  it("takes someone with nothing tracked to target setup after signing in", async () => {
    fetchMock.mockImplementation(async () => json({ subscriptions: [] }));
    auth.signInWithPassword.mockImplementation(async () => {
      auth.getUser.mockResolvedValue({ data: { user }, error: null });
      return { data: { user, session: {} }, error: null };
    });
    renderAt("/auth");
    fireEvent.change(screen.getByLabelText("電子信箱（Email）"), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText("密碼"), { target: { value: "secret-123" } });
    fireEvent.click(screen.getByRole("button", { name: "登入" }));
    expect(await screen.findByText("還沒有追蹤的航線")).toBeInTheDocument();
  });
});
