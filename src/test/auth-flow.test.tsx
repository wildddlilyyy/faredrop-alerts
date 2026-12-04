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
  resend: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));

const user = { id: "test-user", email: "traveler@example.com", identities: [{ id: "1" }] };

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

function submit(button: "登入" | "註冊") {
  fireEvent.change(screen.getByLabelText("電子信箱（Email）"), {
    target: { value: "traveler@example.com" },
  });
  fireEvent.change(screen.getByLabelText("密碼"), { target: { value: "secret-123" } });
  fireEvent.click(screen.getByRole("button", { name: button }));
}

const signUpResult = (identities: unknown[]) => ({
  data: { user: { ...user, identities }, session: null },
  error: null,
});

const authError = (code: string) => ({
  data: { user: null, session: null },
  error: { code, message: "raw english message" },
});

describe("Sign-in and sign-up flow", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.getUser.mockResolvedValue({ data: { user: null }, error: null });
    auth.resend.mockResolvedValue({ error: null });
  });
  afterEach(cleanup);

  it("goes to the home page after signing in, even after browsing it signed out", async () => {
    renderAt("/");
    // The home page has now cached "signed out"; this is what used to bounce users back.
    fireEvent.click((await screen.findAllByRole("link", { name: "登入" }))[0]!);

    auth.signInWithPassword.mockImplementation(async () => {
      auth.getUser.mockResolvedValue({ data: { user }, error: null });
      return { data: { user, session: {} }, error: null };
    });
    submit("登入");

    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("機票到你的價"),
    );
    expect(await screen.findByRole("button", { name: "帳號" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /設定我的目標價/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "用 Email 註冊" })).not.toBeInTheDocument();
  });

  it.each(["/auth", "/sign-up"])("sends a signed-in visitor of %s home", async (path) => {
    auth.getUser.mockResolvedValue({ data: { user }, error: null });
    renderAt(path);
    expect(await screen.findByRole("button", { name: "帳號" })).toBeInTheDocument();
  });

  it("shows the same screen whether or not the email is already registered", async () => {
    const screens: string[] = [];
    const replies = [
      signUpResult([{ id: "1" }]),
      signUpResult([]),
      authError("user_already_exists"),
    ];
    for (const reply of replies) {
      auth.signUp.mockResolvedValue(reply);
      renderAt("/sign-up");
      submit("註冊");
      await screen.findByText("請查看信箱");
      screens.push(screen.getByRole("main").textContent ?? "");
      cleanup();
    }
    expect(screens[0]).toContain("如果 traveler@example.com 還沒註冊過");
    expect(screens[0]).toContain("如果你之前註冊過，直接登入就可以");
    expect(new Set(screens).size).toBe(1);
  });

  it("can resend the confirmation mail without promising one was sent", async () => {
    auth.signUp.mockResolvedValue(signUpResult([{ id: "1" }]));
    renderAt("/sign-up");
    submit("註冊");
    fireEvent.click(await screen.findByRole("button", { name: "重寄確認信" }));

    expect(await screen.findByRole("status")).toHaveTextContent("如果這個信箱還需要驗證");
    expect(auth.resend).toHaveBeenCalledWith(
      expect.objectContaining({ type: "signup", email: "traveler@example.com" }),
    );
  });

  it("explains an unconfirmed email on sign-in and offers to resend", async () => {
    auth.signInWithPassword.mockResolvedValue(authError("email_not_confirmed"));
    renderAt("/auth");
    submit("登入");

    expect(await screen.findByRole("alert")).toHaveTextContent("還沒完成驗證");
    expect(screen.getByRole("button", { name: "重寄確認信" })).toBeInTheDocument();
  });

  it.each([
    ["invalid_credentials", "Email 或密碼不正確"],
    ["over_request_rate_limit", "嘗試次數太多"],
    ["something_new", "沒有成功"],
  ])("shows a Chinese message for %s", async (code, text) => {
    auth.signInWithPassword.mockResolvedValue(authError(code));
    renderAt("/auth");
    submit("登入");
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
  });
});
