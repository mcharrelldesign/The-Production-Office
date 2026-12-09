# So Much! Studios — Design System & Brand Bible
*Portable source of truth · extracted from Brand Guide V1 (Figma) · Dec 2026*
*Built to drop into a repo, feed an agent, and power The Production Office™.*

---

## 0. One line
The container is quiet, the work is loud: near-black ground, white type, Druk + Vulf, two accents (magenta/orange) pulled from the work — one person, first voice.

---

## 1. Core principle
Everything sits on near-black. Type is white. **No brand colour, no gradient, no decoration on the site** — all colour comes from the work (the collage). The brand is the room, not the thing on the wall. Magenta and orange exist only as (a) functional accents and (b) the brand's own standalone surfaces (the `!` icon, social, OG) where there's no work to bring colour.

---

## 2. Logo system

| Mark | Use |
|---|---|
| **SO MUCH! STUDIOS** | Full signature. Druk Text Wide Heavy, uppercase, stacked, tracked tight. |
| **SO MUCH!** | Short form — footer. |
| **!** (exclamation point) | Icon — favicon, avatar, anywhere too small for words. Sits on the magenta→orange gradient. |

- **Name logic:** *MUCH contains MCH* — her initials with a U made room for in the middle. MCH! ↔ MUCH! resolve into each other (the signature motion). Never explained on the page.
- **The `!` is part of the name and is never dropped.**
- **Clear space:** cap height of the wordmark on all sides; nothing enters it.
- **Minimum size:** 120px wide (full signature) → below that use SO MUCH! → below 40px use `!`.

**Misuse — never:** set in anything but Druk Text Wide Heavy · drop the `!` · place on a light ground · add colour (white only) · put over a busy collage without a scrim · stretch, rotate, outline or add effects.

---

## 3. Colour

| Token | Value | Role |
|---|---|---|
| Ground | `#0E0E0F` | every surface; near-black, never pure black |
| Type | `#FFFFFF` | headings, wordmark, UI type |
| Body | `#FFFFFF` @ 70% | body copy |
| Label | `#FFFFFF` @ 45% | mono labels, captions, meta |
| Magenta | `#CC1773` | accent — links, in-review state, the one number |
| Orange | `#F26B29` | accent — live state, highlights |
| Surface | `#161617` | cards / raised panels (UI only) |
| Line | `#2A2A2C` | hairlines, dividers |

- **Gradient:** magenta → orange → plum, soft mesh. Used on the `!` stamp, social, OG. **Never on the site.**
- Accents are used **sparingly**: a link, a live state, the one number that matters. Never a site background, never body copy.
- **Do not** sample a colour out of the collage and promote it to a brand colour — the moment the brand has a hue, the work stops being the loudest thing on the page.
- ⚠ Accent hexes were taken from the wordmark artwork — **confirm against source** before print/licensing.

---

## 4. Typography

| Face | Use | Specs |
|---|---|---|
| **Druk Text Wide Heavy** | Section headings only | uppercase, −2% tracking, 110% leading. Never body, never UI. |
| **Vulf Sans** | Everything else | Regular (body), Medium (subheads). −2% tracking on large sizes. |
| **Vulf Mono** | Labels, metadata, dates, paths, captions | letterspaced, lower or caps. |

**Type scale (from the site):**

| Role | Font | Size / line / tracking |
|---|---|---|
| Section heading | Druk Text Wide Heavy | 48 / 52.8 · −0.96px · uppercase |
| Page heading | Vulf Sans Regular | 60 / 60 · −1.2px |
| Subhead | Vulf Sans Medium | 32 / 35.2 · −0.32px |
| Body | Vulf Sans Regular | 17.6 / 26.4 · white 70% |
| Label | Vulf Mono Regular | letterspaced · white 45% |

**Fallback stack (web-safe, for stand-ins + graceful degradation):**
- Display → `'Druk Text Wide','Archivo Black',Chivo,sans-serif` (Chivo = the guide's own stand-in)
- Sans → `'Vulf Sans',Chivo,system-ui,sans-serif`
- Mono → `'Vulf Mono','Chivo Mono',ui-monospace,monospace`

**⚠ Licensing — real blocker for shipped work / an app:**
- **Druk Text Wide** — Commercial Type. Site runs the *Trial* cut, which does **not** cover published work. Needs a web licence (site) + desktop (artwork).
- **Vulf Sans / Vulf Mono** — OH no Type Co. Site runs *Demo* cuts, same restriction.
- Once licensed: set the wordmark once and keep it as **outlined artwork** — then nothing downstream needs the font installed.

---

## 5. Spacing, grid, shape
- **Base step 8px.** Scale: 8 · 16 · 24 · 40 · 64 · 96.
- **Radius:** 4px controls · 10px cards · 30px pills · **rounded-arch** for imagery.
- Generous negative space is part of the quiet. Max content width ~1080px, centred.

---

## 6. Imagery
- Real work only — real screens, real places. **Never stock, never abstract texture.**
- Screens keep their own colour; the page does not tint them.
- Crops: the **rounded-arch** shape, or no shape at all. Nothing in between.
- **The collage** (home hero *only*): scattered field of work, rotated slightly, arch-cropped — the single decorative element in the system. Case studies, blog, contact stay plain.

---

## 7. Motion *(emerging — documented, not yet codified)*
- **The resolve:** MCH! morphs to MUCH!, the U opening in the middle. Slow, deliberate, once.
- **Crossfade:** states/sections ease (~200–400ms, soft), never snap. No bounce/spring.
- **Collage drift:** barely-there parallax/rotation on scroll. Never competes with type.

---

## 8. Components & states
- **Buttons:** primary (white on ground) · secondary (hairline) · accent (magenta) · ghost (text + →).
- **Metric chips:** number-first, Druk numeral + mono caption. The number may take an accent when it's *the* number.
- **Status:** orange = live/running · magenta = in-review/needs-attention · hairline = draft/neutral.
- **Tags:** mono, hairline border.
- **Cards:** `#161617` surface, `#2A2A2C` hairline, 10px radius.
- **Inputs:** ground fill, hairline, magenta focus ring.

---

## 9. Responsive
- `< 640px` — single column; collage → 3–4 pieces; heading clamps ~28px; nav collapses.
- `640–1024px` — two-column grids; margins hold 24–40px.
- `> 1024px` — 1080px max, centred; full collage; heading to 48px.

---

## 10. Voice
1. **First person, always** — one person, never "we"/"our team".
2. **Say the thing, then the joke** — never the joke instead of the thing.
3. **Specific over impressive** — "37 prompts, not one" beats "dramatically faster".
4. **Admit the limits** — naming what something isn't makes the rest credible.
5. **Plain words** — if a plain word works, use it.

**Mantra:** Make good things. Make weird things. Make things better.
**Sign-off line:** So much more to come.

---

## 11. The Production Office™ (application)
Internal creative-ops tool = the quiet container at full strength.
- Near-black ground; **Vulf Sans** UI; **Vulf Mono** for every label, date, path, status.
- Magenta/orange = functional only: orange live/running, magenta needs-attention/review, white for the number that matters.
- **No collage, no gradient inside the tool** — the gradient is the brand's outward face, not its workbench.
- **Druk appears once** — the app's own title — nowhere else.
- Density over drama; one accent per view, tied to state.

---

## 12. AGENT BLOCK — paste into a system prompt
> You generate work for **So Much! Studios** (Megan Christine Harrell — design by day, tour production by night).
>
> **Principle:** quiet container, loud work. Near-black `#0E0E0F` ground, white type, no decoration unless it's the work itself.
>
> **Type:** Druk Text Wide Heavy (headings only, uppercase, −2% tracking); Vulf Sans (body/UI); Vulf Mono (labels/meta). Fallbacks: Chivo / Chivo Mono.
>
> **Colour:** white type (#FFFFFF), body white 70%, labels white 45%. Accents magenta #CC1773 (review/links) + orange #F26B29 (live) — sparing, functional, never backgrounds or body. Gradient (magenta→orange) only on standalone brand surfaces, never the site.
>
> **Logo:** SO MUCH! STUDIOS / SO MUCH! / ! — Druk, white, the ! never dropped.
>
> **Voice:** first person (never "we"); say the thing then the joke; specific over impressive; admit limits; plain words.
>
> **Guardrails:** never fabricate metrics; client business facts are context, not her results; keep unreleased/internal (Comcast/Sky) work abstract until cleared; no stock imagery; no AI-slop gradients-on-white.

---

## 13. Ship checklist
- [ ] Fonts licensed (Druk web+desktop, Vulf web) OR fallback stack in place?
- [ ] Wordmark outlined once licensed?
- [ ] On near-black, white mark, `!` intact?
- [ ] Accents functional only — not decorating?
- [ ] First person, no "we"? Claims true, nothing under NDA?
- [ ] Imagery = real work, arch-crop or none?

---
*Supersedes the earlier voice-only brand bible and the lime/DM-Serif direction — both retired. Companion visual styleguide: `somuch-design-system.html`.*
