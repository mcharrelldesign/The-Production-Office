import type { RiderKind } from "./vocabulary";

/**
 * The provisional Rider: editorial direction from the product brief (§01–§02,
 * Docs/production-office-claude-code-brief.md), lightly arranged into sections.
 * Seeded only when the owner asks, always as `provisional`, and meant to be
 * replaced by the So Much! Brand Bible. Nothing here is invented.
 *
 * The creative system prompt and its safety rules are not Rider content: they
 * live in code, above the Rider in context precedence (brief §07).
 */
export const PROVISIONAL_RIDER: { title: string; kind: RiderKind; body: string }[] = [
  {
    title: "Editorial direction",
    kind: "direction",
    body: `Make useful shit. Make funny shit. Make it all look exceptionally good.

So Much! is an independent creative studio for a world that makes everything unnecessarily complicated. Its point of view comes from the intersection of senior product design, creative direction, real touring experience, entertainment and observational humor.

The initial audience is touring professionals, live entertainment people, designers and creative operators. Touring is the starting point, not the limit of the brand.`,
  },
  {
    title: "Brand architecture",
    kind: "brand",
    body: `- So Much! Studios: umbrella brand and primary social presence.
- So Much! Touring: initial commercial vertical and source of authentic industry expertise.
- The Shop: useful products, downloads and ridiculous things executed beautifully.
- The Production Office™: internal operating system for creating and managing content across the brand.`,
  },
  {
    title: "Recurring series",
    kind: "series",
    body: `SHIT THAT SHOULD BE EASIER. Identify real operational friction worth solving. Example: the production coordinator who rewrites the advance into a morning group text.

SO I BUILT A THING. Show real prototypes, experiments and products in development. Example: a demo of an advance-to-brief generator, once it actually exists.

NOBODY ASKED FOR THIS. Satirical creative direction and absurd premium products. Example: AS ADVANCED, a fictional luxury backstage candle.

FIELD NOTES. Insightful observations about design, touring and human behavior. Example: why humor is part of the infrastructure that keeps a tour going.

Series are optional. A case study or a product doesn't need one.`,
  },
  {
    title: "Voice",
    kind: "voice",
    body: `Intelligent, dry, specific, occasionally profane and capable of restraint.

Favor good observations over manufactured UX problems. The joke should work even without profanity. Do not force every idea into a joke.

No generic design tips, hustle culture, girlboss platitudes, inspirational LinkedIn fan fiction or content-farm filler.`,
  },
  {
    title: "Boundaries",
    kind: "boundaries",
    body: `Do not use hotel showers as a recurring example.

No invented personal experiences, quotes, project progress, clients or endorsements.

Do not include identifiable crew or artists without explicit permission. Use fictional examples for satire.

Keep private conversations, employer materials and operationally sensitive documents out of the public content pipeline.`,
  },
  {
    title: "Channels",
    kind: "channels",
    body: `Start with Instagram and LinkedIn. Develop one editorial concept with distinct channel variants when appropriate; avoid copying identical captions everywhere.

TikTok, newsletters and video publishing are later extensions. Not every concept needs to be on every platform.`,
  },
];
