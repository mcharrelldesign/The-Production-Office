# 0002 · Single-owner email-code auth and a local Supabase stack

_Accepted 2026-12-09 · Slice 1 · owner decisions: OrbStack for local Docker, email code for sign-in_

## Decision

- **Sign-in:** email one-time code (6 digits, 10-minute expiry) through Supabase Auth. No passwords and no links in the email, so it works inside an installed home-screen web app, where a link would open the browser instead.
- **Single owner, enforced four times:**
  1. Supabase sign-ups are disabled (`supabase/config.jsonc`, and the same setting on the hosted project). The owner account is created deliberately (`npm run setup:local`, or the Supabase dashboard).
  2. The proxy (`src/proxy.ts`) refreshes the session and redirects anyone who isn't `APP_OWNER_EMAIL` away from protected routes.
  3. Every page and action calls `requireOwner()` (`src/lib/auth/owner.ts`), next to the data.
  4. Postgres RLS: rows are visible only through `workspaces.owner_id = auth.uid()` and `is_workspace_owner()`.
- **No enumeration:** a non-owner address gets the same "a code is on its way" response, and no email is sent.
- **No service-role key in the app.** The app acts as the signed-in user under RLS. The service key is used only by local setup and test scripts, read from the Supabase CLI and kept in memory.
- **Local development** runs the Supabase stack in Docker (OrbStack). Sign-in emails go to the local mail catcher at http://127.0.0.1:54324. Realtime, storage, edge functions and analytics are disabled until a milestone needs them.
- **Cache Components:** session reads happen inside `<Suspense>` boundaries (the account panel and page content), so the shell prerenders and authenticated content streams in. `requireOwner()` is deduplicated per request with `React.cache`.

## Consequences

- Production needs custom SMTP. Supabase's built-in mailer is rate-limited and not meant for real use. The hosted project's "Magic Link" email template must contain `{{ .Token }}`. See `supabase/templates/sign-in-code.html`.
- A new device means a new code. Sessions refresh automatically (rotating refresh tokens).
- Passkeys can be added later without changing the ownership model.
