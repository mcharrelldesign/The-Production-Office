# THE PRODUCTION OFFICE™

The private creative development and distribution engine for So Much! Studios. It turns things made, experiments, observations and ideas into concepts, and later into posts, essays, case studies, demos and products, with a human deciding at every step.

_Human-led. Artificially staffed. Questionably supervised._

## Status

**Slice 0 of Milestone One: foundations and visual system.** There is no authentication, database or AI yet. See `Docs/implementation-log.md` for exactly what works.

## Requirements

- Node.js ≥ 24.15 and npm 11
- Supabase CLI and Docker from Slice 1 onward (local database)

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000/system for the visual system and http://localhost:3000/system/shell for the shell layout.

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

## Where things live

| Path                           | What                                                                |
| ------------------------------ | ------------------------------------------------------------------- |
| `src/styles/tokens.css`        | every design value: change the look here                            |
| `src/styles/fonts.ts`          | every typeface: swap in licensed fonts here                         |
| `src/components/ui/`           | primitives                                                          |
| `src/components/shell/`        | app title, shell, navigation                                        |
| `src/lib/domain/vocabulary.ts` | series, output types, concept states                                |
| `Docs/architecture.md`         | data model and value chain                                          |
| `Docs/design-tokens.md`        | token rationale, accessibility adjustments, reference discrepancies |
| `Docs/decisions/`              | architecture decision records                                       |

## Fonts

The intended faces (Druk Text Wide Heavy, Vulf Sans, Vulf Mono) are not licensed for web use. The app uses the design system's documented fallbacks (Archivo Black, Chivo, Chivo Mono). The Trial and Demo files in `Brand Assets/Fonts` are git-ignored and must never be shipped.
