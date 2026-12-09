# Implementation log

Newest first. What changed, what's real, what's next. No claims beyond what was verified.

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
