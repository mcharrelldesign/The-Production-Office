# THE PRODUCTION OFFICE™

The private creative development and distribution engine for So Much! Studios. It turns things made, experiments, observations and ideas into concepts, and later into posts, essays, case studies, demos and products, with a human deciding at every step.

_Human-led. Artificially staffed. Questionably supervised._

## Status

**Milestone One, Slice 5: the Whiteboard with OpenAI.** Sign in with an emailed code; invite people from The Crew. Capture ideas in the Advance and link them to projects; keep versioned brand knowledge in the Rider. On the Whiteboard, generate concepts from one idea or the whole idea bank, then shortlist, marinate or reject them. Generation uses OpenAI once `AI_PROVIDER=openai`, a key and a model are set (Docs/deployment.md §5); otherwise a clearly labelled stand-in (mock) generator. `Docs/implementation-log.md` says exactly what works.

## Requirements

- Node.js ≥ 24.15 and npm 11
- A Docker runtime for the local database. [OrbStack](https://orbstack.dev) is recommended: `brew install --cask orbstack`, then open it once.

## Setup (local)

```bash
npm install
npm run setup:local -- you@example.com   # starts Supabase, writes .env.local, creates the owner account
npm run dev
```

Open http://localhost:3000 and enter the owner email. Locally, the code doesn't go to a real inbox: find it at **http://127.0.0.1:54324**.

Internal references (development only): http://localhost:3000/system and http://localhost:3000/system/shell.

### Putting it online

See `Docs/deployment.md` (Supabase + Resend + Vercel, step by step).

## Scripts

| Script                    | Does                                                  |
| ------------------------- | ----------------------------------------------------- |
| `npm run dev`             | development server                                    |
| `npm run build` / `start` | production build / serve                              |
| `npm run lint`            | ESLint                                                |
| `npm run typecheck`       | route types + `tsc`                                   |
| `npm test`                | unit, component, contrast and design-discipline tests |
| `npm run check`           | all of the above plus a build                         |
| `npm run format`          | Prettier                                              |
| `npm run setup:local`     | start Supabase, write `.env.local` keys, create owner |
| `npm run db:reset`        | rebuild the local database from migrations            |
| `npm run db:types`        | regenerate `src/lib/db/types.ts` from the database    |
| `npm run test:db`         | pgTAP row-level-security tests (needs local Supabase) |
| `npm run test:e2e`        | Playwright, desktop and mobile (needs local Supabase) |

## Where things live

| Path                           | What                                                                |
| ------------------------------ | ------------------------------------------------------------------- |
| `src/styles/tokens.css`        | every design value: change the look here                            |
| `src/styles/fonts.ts`          | every typeface: swap in licensed fonts here                         |
| `src/components/ui/`           | primitives                                                          |
| `src/components/shell/`        | app title, shell, navigation                                        |
| `src/lib/domain/vocabulary.ts` | series, output types, concept states                                |
| `src/proxy.ts`                 | session refresh and the owner gate at the edge                      |
| `src/lib/auth/`                | sign-in rules, `requireMember()` / `requireOwner()`, sign-out       |
| `supabase/migrations/`         | schema and RLS                                                      |
| `Docs/architecture.md`         | data model and value chain                                          |
| `Docs/design-tokens.md`        | token rationale, accessibility adjustments, reference discrepancies |
| `Docs/decisions/`              | architecture decision records                                       |

## Fonts

The intended faces (Druk Text Wide Heavy, Vulf Sans, Vulf Mono) are not licensed for web use. The app uses the design system's documented fallbacks (Archivo Black, Chivo, Chivo Mono). The Trial and Demo files in `Brand Assets/Fonts` are git-ignored and must never be shipped.
