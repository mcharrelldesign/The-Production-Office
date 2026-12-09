# Design tokens

_Implementation of `Docs/Brand/somuch-design-system.md` for The Production Office. Values live in `src/styles/tokens.css`; this explains them._

## How the system is built

- **Primitives** (`--sm-*` on `:root`) are raw brand values. They generate no utilities.
- **Semantic tokens** (`@theme`) say what a value means in the interface. Only these generate Tailwind utilities. The default Tailwind palette, spacing, radii, shadows, blurs and breakpoints are **cleared**, so an off-system value like `bg-red-500`, `p-5` or `shadow-lg` produces no CSS at all.
- `npm test` enforces the rest:
  - every text/background pairing meets WCAG AA (read from `tokens.css`)
  - no arbitrary px or colour values in class names
  - raw colours appear only in `tokens.css`
  - the display face is used only by `<AppTitle>`
  - no reference to the unlicensed font files
- `/system` (development only, or with `SHOW_SYSTEM_PAGES=true` set at **build** time) renders every token and component, and measures contrast live in the browser.

To retune the app, edit `tokens.css` and check `/system`.

## Colour

| Token           | Value      | Source                | Use                                           |
| --------------- | ---------- | --------------------- | --------------------------------------------- |
| `ground`        | #0E0E0F    | §3                    | every surface                                 |
| `surface`       | #161617    | §3                    | cards, raised panels                          |
| `hover`         | white 4%   | **new**               | hover / selected wash                         |
| `scrim`         | ground 80% | **new**               | behind dialogs                                |
| `selection`     | white 20%  | **new**               | text selection                                |
| `line`          | #2A2A2C    | §3                    | hairlines, dividers                           |
| `line-control`  | #6B6B70    | **adjusted**          | edges of inputs and controls                  |
| `ink`           | #FFFFFF    | §3                    | headings, primary UI, the number that matters |
| `ink-body`      | white 70%  | §3                    | body copy                                     |
| `ink-meta`      | white 50%  | **adjusted** from 45% | labels, metadata, placeholders                |
| `inverse`       | #0E0E0F    | §8                    | type on the white primary button              |
| `live`          | #F26B29 ⚠  | §3, §8                | live / running                                |
| `attention`     | #CC1773 ⚠  | §3, §8                | needs attention: fills, rings, edges          |
| `attention-ink` | #EA4C93    | **adjusted**          | needs attention: as small text                |
| `focus`         | #FFFFFF    | **decision**          | keyboard focus ring (buttons, links, nav)     |

⚠ Accent hexes are provisional until confirmed against the original artwork (§3).

### Accessibility adjustments

| Adjustment                  | Why                                                                                                                                                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Labels 45% → 50%**        | 45% passes AA on ground (4.53:1) and surface (4.51:1) with no margin, and fails on a hover row (4.39:1). 50% gives 4.9–5.3:1 everywhere.                                                                             |
| **`attention-ink` #EA4C93** | Brand magenta as text is 3.62:1 on ground and fails AA for the 11px mono labels statuses use. The lighter tint keeps the hue at 5.5:1. Brand magenta stays for fills, rings and edges, where 3:1 is the requirement. |
| **`line-control` #6B6B70**  | WCAG 1.4.11 needs control boundaries at 3:1. The brand hairline is 1.35:1. Hairlines remain for dividers, which are decorative.                                                                                      |

### Accent rules in the app (§11)

- Orange is for running and live states only: generating, loading buttons, live status.
- Magenta is for needs attention only: awaiting decision, claims to verify, errors, input focus.
- There is no separate error colour. An error is the clearest case of "needs attention", and the design system defines no red.
- The accent **button** is magenta, so it's reserved for review actions. The everyday call to action is the white primary.
- Active navigation is shown with white ink and the hover wash, never an accent.

## Typography

| Slot         | Intended             | Current fallback                    | Used for                       |
| ------------ | -------------------- | ----------------------------------- | ------------------------------ |
| `font-title` | Druk Text Wide Heavy | Archivo Black (§4's first fallback) | the app title, **once**        |
| `font-sans`  | Vulf Sans            | Chivo                               | all interface type             |
| `font-mono`  | Vulf Mono            | Chivo Mono                          | labels, dates, paths, statuses |

The fallbacks are open-licensed and self-hosted by `next/font`. Licensed fonts are a one-file change in `src/styles/fonts.ts`. The Trial and Demo files in `Brand Assets/Fonts` are git-ignored and never imported.

**Desk scale.** The site scale (§4) is for a marketing page. A working tool needs denser type, derived from it:

| Token                   | Size / line                                               | Site equivalent                                                                                                                            |
| ----------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `text-display-sm/md/lg` | 20 / 32 / 40 px, 0.95, 0, caps, stacked one word per line | section heading 48 (title only). Face: Archivo at `wdth` 125, `wght` 900, standing in for Druk Text Wide Heavy until it's licensed for web |
| `text-page`             | 32/36, −2%                                                | page heading 60/60                                                                                                                         |
| `text-title`            | 20/26, −1%, Medium                                        | subhead 32/35.2                                                                                                                            |
| `text-reading`          | 17.6/26.4                                                 | body (unchanged)                                                                                                                           |
| `text-body`             | 15/22                                                     | (new)                                                                                                                                      |
| `text-control`          | 14/20, Medium                                             | (new)                                                                                                                                      |
| `text-meta`             | 12/16 mono, +4%                                           | (new)                                                                                                                                      |
| `text-label`            | 11/16 mono caps, +12%                                     | label                                                                                                                                      |

Type sizes are in rem so they respect browser text-size settings.

## Space, shape, motion

- **Spacing** utilities are named by pixel value (`p-16` = 16px). The brand scale is 8 · 16 · 24 · 40 · 64 · 96. **Half-steps 4 · 12 · 32 are for the inside of controls and dense rows only.** Pending your confirmation.
- **Radius:** `rounded-control` 4px, `rounded-card` 10px. No pills: status chips and tags use 4px (the HTML's 30px pills are not used). The arch crop is for imagery and has no use in M1.
- **Depth:** none. No shadows, glows, blurs or gradients.
- **Motion:** `--motion-fast` 200ms, `--motion-base` 300ms, `ease-soft`. Crossfades only, no spring. All durations are 0 and `animate-breathe` stops under `prefers-reduced-motion`.
- **Breakpoints:** `tablet` 640px, `desktop` 1024px (§9). Below `desktop`, the sidebar becomes a top bar plus a bottom tab bar.

## Where the references disagree, and what the app does

| Topic                   | Markdown                                    | HTML                        | App                                                                              |
| ----------------------- | ------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------- |
| Druk usage              | §4 section headings; §11 the app title only | headings, metric numerals   | §11: title only, enforced by a test                                              |
| Metric numerals         | Druk (§8)                                   | Druk                        | Sans Medium. Druk appears once.                                                  |
| Display fallback        | Archivo Black first                         | Chivo 900                   | Archivo Black                                                                    |
| Status shape            | not specified                               | 30px pill, 8% tinted fill   | 4px chip, 8% tinted fill                                                         |
| Tag radius              | "hairline"                                  | 3px                         | 4px (control radius)                                                             |
| `--line-soft` #1E1E20   | absent                                      | used for dividers           | not adopted. One hairline token.                                                 |
| Type specimens          | 48/60/32                                    | 40/48/28                    | Markdown for the site; the desk scale for the app                                |
| Machine-readable tokens | not present                                 | claims they ship in the .md | extracted into `tokens.css`                                                      |
| Icon                    | `!` on gradient stamp                       | gradient stamp              | white `!` from `Badge.svg` on ground (no gradient inside the tool). Provisional. |

## Provisional decisions awaiting owner confirmation

1. Labels at 50%, not 45%.
2. White focus ring on buttons and nav; magenta on inputs.
3. Half-step spacing 4 · 12 · 32 inside controls.
4. Favicon: white `!` on ground.
5. Reject button label "Reject", with "Absolutely Fucking Not" as its tooltip.
