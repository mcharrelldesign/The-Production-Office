@AGENTS.md

# The Production Office™: working rules

- Product: `Docs/production-office-claude-code-brief.md`. Visual: `Docs/Brand/somuch-design-system.md`, which supersedes the brief's palette; its Markdown beats the HTML. Architecture: `Docs/architecture.md`.
- Megan is product owner and creative director. Make reversible calls yourself; bring consequential architecture or creative decisions to her. Don't invent brand assets.
- Styling: semantic tokens from `src/styles/tokens.css` only. No arbitrary px or colour values, no default Tailwind palette. The display face appears only in `AppTitle`. `npm test` enforces this.
- Fonts: configure only in `src/styles/fonts.ts`. Never import from `Brand Assets/Fonts` (Trial and Demo cuts).
- Social posts are one output type among many; projects are first-class. Don't model anything as post-only.
- Never claim a feature works when it's a placeholder. Keep `Docs/implementation-log.md` current per slice.
- Before finishing a slice: `npm run check`.
