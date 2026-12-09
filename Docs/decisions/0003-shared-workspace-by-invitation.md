# 0003 · A shared workspace, by invitation

_Accepted 2026-12-09 · owner decision: "Share my office", hosted on Vercel + Supabase + Resend · supersedes the single-owner parts of 0002_

## Decision

- **One office, one owner, invited editors.** The owner (`APP_OWNER_EMAIL`) invites people by email from **The Crew**. Invited people sign in with an email code and can see and edit everything in the workspace. Only the owner invites, removes people or changes workspace settings. There is no view-only role yet.
- **Invitations are enforced in Postgres, not the app.** Sign-ups are on, but Supabase Auth calls `public.hook_before_user_created` before creating any account, and it refuses every address without a pending invitation. The app still never holds the service-role key. Admin-created accounts (setup script, dashboard) bypass the hook; that's how the owner is created.
- **No enumeration.** The sign-in form answers every address identically; the guard's refusal is shown exactly like success.
- **Membership drives access.** `workspace_members` (owner | editor); every later table's policies use `is_workspace_member()` for work and `is_workspace_owner()` for administration. Pending invitations become memberships through `accept_invitations()`, which trusts only the confirmed email on the auth record.
- **Removal.** Deleting a membership revokes access on the next request (the app and RLS both check membership; the proxy only checks for a session). The accepted invitation stays as a record, so a removed person can't rejoin unless re-invited.
- **Nobody makes a second workspace.** Anyone already a member is refused by the workspace insert policy, so editors can't create offices of their own through the API.

## Consequences

- Confidential source material is visible to every member. The Crew page says so; a per-item "private to owner" flag is a candidate for a later slice.
- Codes go through Resend SMTP once hosted (see `Docs/deployment.md`).
- Invitations aren't emailed by the app; the owner shares the link. Sending invitations would need a mail integration or the service-role key, and isn't worth either yet.
