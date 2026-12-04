import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppRoutes } from "@/App";
import { setLang } from "@/lib/i18n";

const auth = vi.hoisted(() => ({ getUser: vi.fn(), getSession: vi.fn(), signOut: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
vi.stubGlobal(
  "fetch",
  vi.fn(async () => new Response(JSON.stringify({ subscriptions: [] }), { status: 200 })),
);

const user = { id: "test-user", email: "traveler@example.com" };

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

// Radix menus open from the keyboard in jsdom, which has no pointer events.
const open = (button: HTMLElement) => fireEvent.keyDown(button, { key: "Enter" });

const menu = () => screen.getByRole("navigation", { name: "網站選單" });

describe("Site header", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.getUser.mockResolvedValue({ data: { user }, error: null });
    auth.getSession.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });
    auth.signOut.mockResolvedValue({ error: null });
  });
  afterEach(() => {
    cleanup();
    setLang("zh");
    localStorage.clear();
  });

  it("keeps the site menu on the dashboard and leads back home", async () => {
    renderAt("/app");
    await screen.findByText("Hi traveler@example.com");
    for (const name of ["首頁", "我的追蹤", "使用方式", "通知信範例", "常見問題"]) {
      expect(within(menu()).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(menu()).getByRole("link", { name: "我的追蹤" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    fireEvent.click(within(menu()).getByRole("link", { name: "首頁" }));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("機票到你的價");
  });

  it("scrolls to the section when a menu link leaves the dashboard", async () => {
    const scrolled = vi.fn();
    Element.prototype.scrollIntoView = function () {
      scrolled(this.id);
    };
    renderAt("/app");
    await screen.findByText("Hi traveler@example.com");

    fireEvent.click(within(menu()).getByRole("link", { name: "常見問題" }));
    await waitFor(() => expect(scrolled).toHaveBeenCalledWith("faq"));
  });

  it("shows the email and signs out from the account menu", async () => {
    renderAt("/app");
    open(await screen.findByRole("button", { name: "帳號" }));
    const account = await screen.findByRole("menu");
    expect(account).toHaveTextContent("traveler@example.com");

    auth.getUser.mockResolvedValue({ data: { user: null }, error: null });
    fireEvent.click(within(account).getByRole("menuitem", { name: "登出" }));

    expect(await screen.findByText("登入你的帳號")).toBeInTheDocument();
    expect(auth.signOut).toHaveBeenCalledOnce();
  });

  it("switches the whole page to English and remembers it", async () => {
    renderAt("/app");
    await screen.findByText("Hi traveler@example.com");
    open(screen.getByRole("button", { name: /語言/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "English" }));

    expect(await screen.findByText("Route alerts")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Account" })).toBeInTheDocument();
    expect(await screen.findByText("No routes tracked yet")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe("My alerts | FoxBellFly");
    expect(localStorage.getItem("lang")).toBe("en");
  });

  it("offers sign in and sign up to a signed-out visitor, in either language", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null }, error: null });
    setLang("en");
    renderAt("/sign-up");
    expect(await screen.findByText("Create your account")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Site menu" });
    expect(within(nav).getByRole("link", { name: "Home" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "My alerts" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Account" })).not.toBeInTheDocument();
  });
});
