# Implementation log

Newest first. What changed, what's real, what's next. No claims beyond what was verified.

## 2026-12-10 · Slice 5 · OpenAI provider

**Built**

- `openai` SDK 7.72.0 (pinned). `src/lib/ai/providers/openai.ts` calls the **Responses API** with `responses.parse` and a strict `zodTextFormat` schema. The brief's system prompt goes in `instructions`; task, Rider, instruction and sources are separate labelled inputs. It sends `store: false`, a 12,000-token output cap and the optional `reasoning.effort`, with one SDK retry.
- Incomplete responses, refusals and empty output fail the run with a plain reason. SDK errors map to actionable messages: bad key, unknown model, out of credit vs rate-limited, OpenAI-side failure, timeout. Keys and prompts never appear in messages or logs.
- The provider's strict schema has no length limits (`conceptBatchWireSchema`). The existing `conceptBatchSchema` limits and the deterministic validator still run afterwards, so oversized output fails validation and isn't saved.
- `src/lib/ai/config.ts` reads OpenAI settings only when `AI_PROVIDER=openai`, outside the core `env()`, so a missing or malformed key fails a run, not the app. `AI_DAILY_RUN_LIMIT` and `AI_TIMEOUT_MS` are now read. `.env.example` lists exactly what's used.
- Recent runs show the model, token count and, if prices are configured, an estimated cost.
- `Docs/deployment.md` §5: setting it up in Vercel.

**Not verified, stated plainly**

- **No real OpenAI call has been made.** OpenAI's site and documentation are blocked from this Mac's network (a Cloud-Data-Protection filter). So the model id, prices and live behaviour couldn't be checked. The SDK's own types were used for the request shape.
- The model is deliberately **not hard-coded**: `OPENAI_TEXT_MODEL` must be set, and Megan chooses it from her OpenAI dashboard.
- The first live run on Vercel is the real test.

**Verified**

- 121 unit tests. The new ones use a fake OpenAI client: request shape, `store: false`, reasoning on and off, parsed output and usage and cost, incomplete and refusal and empty, error mapping including that the key is never echoed, settings validation, limits, and that the strict schema marks every field required with no extra properties.
- 89/89 pgTAP and 16/16 Playwright (mock path) still pass; production build.

**Next.** Megan adds the key and model in Vercel and runs a small batch. Then M1 wrap-up: review the live concept quality, and the open design decisions.

## 2026-12-10 · Slice 4 · The Whiteboard (stand-in generator)

**Built**

- Migration `0005_whiteboard`: `generation_runs` (provider, model, prompt version, request, a **context manifest** of the exact Rider versions, ideas and projects used, state, usage, short error, idempotency key), `concepts` (the architecture's fields, outputs array plus `primary_output`, claim and quality flags, state), `concept_sources` (exactly one idea or project each) and append-only `feedback`. Generated content can't be edited in place; decisions are stamped with who and when by a trigger and never return to `proposed`.
- AI layer (`src/lib/ai`): the `generate_concepts` output schema; a context builder; the prompt; a provider interface; the **mock provider**; and a deterministic validator.
  - **Context builder:** Rider current versions, then ideas and linked projects, with short handles (R1, I1, P1) and size caps. **Private projects never enter context**, not even by name; in a fresh batch, ideas filed under a private project stay out too. **Abstract-only projects** go in without their name or summary, with an instruction to keep names out.
  - **Prompt:** the brief's provisional system prompt first, then task, Rider, your instruction and fenced, untrusted sources.
  - **Validator:** drops cited handles that weren't supplied; flags work-in-progress or completed-work claims that no cited project's stage supports; keeps social format only for social outputs; drops repeated hooks.
- Orchestration (`src/lib/editorial/generate-concepts.ts`): idempotent per form submission, 20 runs per office per 24 hours, 90-second provider timeout. Every failure marks the run failed with a short reason and saves nothing partial. Logs hold codes only.
- **The Whiteboard** (`/whiteboard`):
  - Generate from one idea, or a fresh batch from the Rider and the idea bank. 1–6 concepts, with an optional one-off instruction.
  - Views for Awaiting decision, Shortlisted and Rejected. Shortlist, Marinate, and Reject with an optional reason; rejected concepts can be reconsidered. Each decision is also written to feedback.
  - Recent runs with their outcome and any error.
- Elsewhere: marinating concepts join the Back Burner. Ideas get a **Concepts** link that opens the Whiteboard with the idea chosen. The Office shows concepts awaiting a decision and shortlisted.
- `AI_PROVIDER` (default `mock`) is now read. `openai` shows a plain "not built yet" message.

**Placeholder, stated plainly:** the mock generator doesn't write ideas. It arranges your inputs into correctly shaped placeholders, labelled Mock on every card and in a notice on the page, so the whole flow can be exercised. Real concepts arrive with the OpenAI slice.

**Verified**

- 107 unit tests, including:
  - private projects absent from the rendered request;
  - abstract-only names and summaries withheld;
  - prompt order and fencing;
  - caps;
  - every validator rule;
  - the mock passing schema and validation;
  - decision rules.
- 89/89 pgTAP (16 new: idempotency key, output count, sources need exactly one target, no cross-office sources, decision stamping, no return to proposed, no editing generated text, no deletes, append-only feedback, isolation).
- 16/16 Playwright on desktop and mobile: capture → Concepts link → generate 3 → shortlist / marinate / reject with reason → Shortlisted view, Back Burner, Rejected → reconsider. With axe.
- Tried by hand in the dev server; found and fixed identical mock hooks from a single idea being de-duplicated down to one concept.

**Hosted:** needs migration 0005 run in the Production Office SQL Editor (`npm run db:bundle`) before this code deploys.

**Next.** Slice 5: the OpenAI provider (Responses API, structured output, verified model id), usage and cost logging, then the remaining M1 polish.

## 2026-12-10 · Slice 3 · The Rider

**Built**

- Migration `0004_rider`: `rider_entries` (title, section, order, archived) and immutable `rider_entry_versions` (body, `provisional | approved`, change note). A trigger numbers versions per entry; there are no update or delete grants on versions, and entries are archived rather than deleted. Everyone in the office reads the Rider; only the owner writes (owner-only controls for the Rider, per the 2026-12-09 decision).
- **The Rider** (`/rider`): entries in order with their current version, status, version number and date. The owner can add, edit (changed text or status saves a new version; title and section edit the entry), approve (a new approved version with the same text, so the provisional one stays on record), and archive or restore. Editors see it read-only.
- **Start from the provisional direction:** in an empty Rider the owner can seed six provisional entries (direction, brand architecture, series, voice, boundaries, channels) taken from the brief's §01–§02 text. The creative system prompt and safety rules stay in code, above the Rider (brief §07).
- **History** (`/rider/[id]`): every version with who saved it, when and why. The owner can restore an old version, which adds a new provisional version.
- Failed saves keep what was typed, here and in the Advance's idea editor.
- The shell's navs now sit inside `<Suspense>` with unhighlighted fallbacks, so routes with dynamic segments prerender (required by Next 16 instant navigations).

**Verified**

- 97 unit tests (including that the seed's key lines come from the brief, and that the vocabulary matches the database); 73/73 pgTAP (15 new: numbering, immutability, client can't pick version numbers, editors read but can't write, other offices invisible, no cross-office versions); 14/14 Playwright on desktop and mobile, including add → validation keeps typing → revise → approve → history → restore → archive → restore, with axe on the Rider, the dialog and the history page. Production build.
- Tried by hand in the dev server: seeding the provisional direction, and the nav highlight on the history page.

**Hosted:** needs migration 0004 run in the Production Office project's SQL Editor (`npm run db:bundle`) before this code deploys.

**Note.** After `supabase db reset`, local Auth can briefly fall back to its default sign-in-link email because the template loads before the gateway is up. It reloads within seconds; restart the stack if codes don't arrive.

**Next.** Slice 4: the Whiteboard: concept generation (mock provider first, then OpenAI), shortlist and marinate.

## 2026-12-10 · Slice 2 · The Advance

**Built**

- Migration `0003_advance`: `projects` (kind, stage, **disclosure** default `private`, verified_facts, links), `ideas` (raw text, optional http(s) link, optional project, state `inbox · marinating · archived`, full-text search), `tags` and `idea_tags`. Every member can do the work; composite foreign keys keep links inside one office, and updates are granted column by column, so nothing can move a row between offices or forge `created_by`. Projects can't be deleted in M1.
- **The Advance** (`/advance`): quick capture (text plus an optional link; bare addresses get `https://`, other schemes are refused; ⌘/Ctrl + Enter saves), Inbox and Archived views with counts, and search. Each idea shows who captured it and when. Edit in a dialog: text, link, comma-separated tags (lowercased, de-duplicated), and project, either picking one or starting one with name, stage and disclosure.
- **The Back Burner** (`/back-burner`): marinating ideas. Marinate, Back to inbox and Archive move ideas between states. Delete is offered only on archived ideas and asks first.
- The Office shows inbox and Back Burner counts, linking to each.
- Vocabulary for project kind, stage, disclosure and idea state, with a unit test that keeps it identical to the database checks. A `SelectField` primitive.

**Defaults chosen (reversible)**

- New projects start **Private**: never sent to the AI. The hint text for each disclosure level says what it means.
- Projects are created only from an idea's editor; there's no projects screen (architecture: not in M1).
- Captures are rendered strictly as text; links open with `noopener noreferrer nofollow` and are labelled by host.

**Verified**

- 90 unit tests; 58/58 pgTAP (20 new: capture, forged `created_by`, blank text, bad link schemes, search, isolation between offices, cross-office project links, unique project names, tags, delete cascade); 12/12 Playwright on desktop and mobile, including capture → edit with tags and a new project → reload and search → marinate → Back Burner → archive → delete, with axe on the Advance, the edit dialog and the Back Burner. Production build.
- Tried by hand in the dev server: capture, edit, search, Marinate, Back Burner. No console errors.
- The axe helper now waits for animations to settle; it had measured the edit dialog mid-fade.

**Hosted:** migration 0003 applied to the Production Office project through the SQL Editor; capture verified live by Megan. One earlier bundle run went into a different Supabase project by mistake, so the bundle now ends by reloading the API schema and reporting the Advance table count. Save and load errors name their cause (error code and database message only, never content).

**Next.** Slice 3: the Rider (brand knowledge, versioned), then the Whiteboard and concept generation.

## 2026-12-10 · Live on Vercel

**Live:** https://the-production-office-three.vercel.app. Hosted Supabase was set up through the SQL Editor (`npm run db:bundle`), because this Mac's network blocks the Supabase CLI. Resend SMTP is on the studio subdomain. Megan signed in with an emailed code.

**Fixes found while deploying**

- Accept `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Vercel integration name) as the public key.
- The config notice names the missing settings (names only, never values).
- Accept 6–10 digit codes; hosted Supabase defaults to 8.
- An SMTP send failure that Supabase reports with an "error sending … email" message now gets its own wording. Not reproduced here: the 535 we hit surfaced as "can't reach", which this change may not catch.

**Not yet verified live:** invite → editor sign-in, and the uninvited-address check on the hosted project.

## 2026-12-09 · Slice 1b · Shared office by invitation, stacked title

**Owner decisions:** invited people share the owner's workspace and can edit everything; host on Vercel + Supabase + Resend (ADR 0003). The title is stacked one word per line in a wide heavy face.

**Built**

- Migration `0002_members_and_invitations`: `workspace_members` (owner | editor), `workspace_invitations`, `is_workspace_member()`, `accept_invitations()`, and the Supabase Auth `before_user_created` guard that refuses uninvited sign-ups. Editors can read the workspace but can't change settings, invite, remove or create workspaces.
- `requireMember()` / `requireOwner()` replace the single-owner check. The proxy only checks for a session. Non-members see a "this account isn't part of this office" notice with Sign out.
- Sign-in: every address gets the same response; the guard's refusal looks like success.
- **The Crew** (Members): the owner invites, withdraws invitations and removes editors; editors see the list read-only. It warns that members see everything, including imported documents.
- App title: stacked THE / PRODUCTION / OFFICE™ in Archivo at `wdth` 125 / `wght` 900, standing in for Druk Text Wide Heavy (the Trial files can't ship). 32px on phones, 40px from tablet up.
- The Supabase server client calls `io()` before reading the session, which fixes a Cache Components "Date.now() while prerendering" warning in dev.
- `Docs/deployment.md`: step-by-step hosting.

**Verified**

- 76 unit tests; 38/38 pgTAP assertions (14 workspaces + 24 membership: guard, invite, join, editor limits, removal, re-invite); 10/10 Playwright on desktop and mobile, including invite → join as editor → removed → locked out, with axe on The Crew for owner and editor; production build.
- Against local Supabase: the guard refuses an uninvited address with 403, and admin-created accounts still work. The Crew renders for the owner with no Next issues, and the title fits a 375px phone.

**Not done.** Nothing is hosted yet. Deployment needs Megan's Supabase, Resend and Vercel accounts, and a domain for Resend (see `Docs/deployment.md`).

## 2026-12-09 · Slice 1 · Private sign-in, workspace, shell

**Owner decisions:** OrbStack for local Docker; email-code sign-in. See ADR 0002.

**Built**

- Supabase local config: sign-ups closed, 6-digit codes with a 10-minute expiry, a code-only email template, unused services off.
- Migration `0001_workspaces`: one workspace per owner, RLS (owner-only select/insert/update, no delete), time-zone validation, owner immutable. `is_workspace_owner()` for every later table.
- `src/proxy.ts`: session refresh plus an owner gate that redirects with a safe `?next=`. `requireOwner()` data access layer; the workspace is created on first sign-in.
- Sign-in: email → code → Office, with resend and change-email. Non-owner addresses get an identical response and no email. Plain-language errors. Fails closed with a setup message when unconfigured.
- Authenticated shell: navigation lists only working sections (The Office), skip link, account panel with sign-out (streamed in behind Suspense).
- The Office: honest empty state plus real workspace details.
- `npm run setup:local` (start the stack, write `.env.local`, create the owner).

**Verified**

- Lint, types, 75 unit/component tests, production build (`/office` and `/sign-in` partially prerendered).
- In the browser, unconfigured: every route lands on sign-in with the setup message.

- Local stack on OrbStack: migration applies cleanly; `npm run test:db` passes 14/14 RLS assertions.
- `npm run test:e2e` passes 8/8 (desktop and mobile): redirect with `next`, non-owner gets the same response and no email, wrong code refused, sign-in, reload persistence, sign-in bounce, sign-out, off-site `next` ignored, axe WCAG 2.1 AA clean.
- `src/lib/db/types.ts` regenerated from the database.
- Unconfigured (no Supabase keys or no `APP_OWNER_EMAIL`): every route shows the setup message, and no form is offered.

**Notes**

- E2E runs against a production build on port 3100 because Next 16 allows one dev server per project.
- Seeding is off until a slice has seed data.

**Next.** Slice 2: the Advance (ideas, tags, projects).

## 2026-12-08 · Slice 0 · Foundations and visual system

**Built**

- Git repository; `.gitignore` excludes env files and the unlicensed `Brand Assets/Fonts`.
- Next.js 16.5 / React 19.3 / Tailwind 4.3 / TypeScript 5.9, with exact pinned versions (ADR 0001).
- Design tokens (`src/styles/tokens.css`): brand primitives plus semantic tokens, with Tailwind defaults cleared. Three documented accessibility adjustments (`Docs/design-tokens.md`).
- Font config (`src/styles/fonts.ts`): Archivo Black, Chivo and Chivo Mono fallbacks, ready to swap for licensed Druk and Vulf.
- UI primitives: Button, Label/Meta, TextField/TextAreaField, Tag, Status, Card, Kbd, Skeleton, Metric, Notice, EmptyState, Dialog.
- Shell: AppTitle (the only use of the display face), AppShell with desktop sidebar and mobile tab bar, Milestone One nav config.
- ConceptCard, generalized so a concept proposes several output types, with an optional series.
- `/system` (visual system reference, live contrast table) and `/system/shell` (inert Whiteboard layout). Development-only.
- Provisional favicon: the `!` from the approved `Badge.svg` on ground.
- Tests: contrast contract, design-discipline guards, component behaviour.

**Direction change.** Projects are now first-class, and social posts are one output among many. Recorded in `Docs/architecture.md`; vocabulary updated. Milestone One scope is unchanged apart from light project linking.

**Not built yet.** Auth, database, every product screen, AI. `/` is an honest holding page.

**Next.** Owner review of `/system`. Then Slice 1: Supabase, auth, owner gate and the real shell.
