# FoxBellFly 狐鈴

台北出發的機票降價通知：選航線、填目標價（新台幣），票價降到目標價或更低時寄 email。
目前只查下個月出發的票價。正式網站：<https://foxbellfly.com>

後端（AWS Lambda）在 [`backend/`](backend/README.md)。

## Development

Needs Node.js 22 or newer ([install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)).
Copy `.env.example` to `.env` and fill it in.

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Tech stack & deployment

Plain **Vite + React** single-page app with **React Router** (client-side routing), Tailwind CSS v4 and Supabase auth. No SSR.

| Path | Page |
| --- | --- |
| `/` | Landing page |
| `/auth`, `/sign-in` | Sign in |
| `/sign-up` | Sign up |
| `/app` | Signed-in dashboard (redirects to `/auth` when signed out) |
| `/unsubscribe` | Stop alerts from the link in an email, no sign-in |

```bash
bun install      # or npm install
bun run dev      # local dev server
bun run build    # static build → dist/
bun run test
```

**Vercel:** import the repo; the Vite preset is detected automatically (build `vite build`, output `dist/`). `vercel.json` rewrites every path to `index.html`, so deep links such as `/app` work. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_FLIGHT_API_URL` in the Vercel project's Environment Variables (same values as `.env`).

**Supabase:** sign-in only. The client is created once in `src/integrations/supabase/client.ts` from `import.meta.env`. Authentication > URL Configuration must list `https://foxbellfly.com` as Site URL and `https://foxbellfly.com/app` as a redirect URL (confirmation emails go there).
