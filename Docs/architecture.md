# Architecture

_The Production Office™ · living document · last revised 2026-12-08 (Slice 0)_

## What this system is for

The Production Office is the internal creative development and distribution engine for So Much! Studios. Its job is to help extract creative, educational and commercial value from the things Megan already makes and the ideas she explores. Social content is **one** possible output, not the purpose.

Inputs can be something already made, an experiment, an observation, an operational problem or a new idea. One project can lead to many outputs: Instagram and LinkedIn posts, articles and essays, portfolio case studies, interactive demos, public betas, downloadable resources, plugins, templates and products, and requests for feedback.

## The value chain

```text
            ┌──────────── signals (feedback, validation, results) ◄───────────┐
            ▼                                                                │
  PROJECT ──► CAPTURES ──► CONCEPTS ──► DELIVERABLES ──► VERSIONS ──► RELEASES
  (made /     (ideas,       (editorial    (a specific      (immutable,    (where and when
  exploring)  observations, angles; each  output: post,    approved one   it went out)
              references)   proposes      essay, case      at a time)
                            several       study, product…)
                            outputs)
  M1: table + light linking   M1: full        M1: full     M2+             M2+          M4+
```

- A **project** is first-class: something made or being explored. It holds the verified facts the AI may rely on, and a disclosure level that controls what can be said publicly.
- A **capture** (an "idea" in the Advance) is raw material. It can stand alone or belong to a project.
- A **concept** is an editorial angle. It draws on one or more sources (captures and/or projects) and proposes the outputs it could become. It is not a post.
- A **deliverable** is one concrete output in development, of a specific type, for a specific destination. It comes from a concept, or directly from a project (a case study needs no clever angle).
- A **version** is an immutable snapshot of a deliverable. Approval attaches to a version, never to the mutable shell (brief §06).
- A **release** records where and when a version went out: manually in M2, through integrations later.
- **Signals** close the loop: review feedback now; validation responses, sign-ups and product interest later. _Settlement_ eventually reports value **per project**, not per post.

## Data model

UUID keys, `workspace_id` on every row, RLS on every table, UTC timestamps. Tables marked **M1** are created in Milestone One; the others are reserved names and shapes, so later milestones extend the model instead of restructuring it.

| Table                                   | Purpose / key fields                                                                                                                                                                                                                                                 | When           |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `workspaces`                            | owner_id, name, timezone, settings                                                                                                                                                                                                                                   | M1             |
| `projects`                              | title, summary, kind (`product · prototype · experiment · tool · writing · research · other`), stage (`exploring · in_progress · released · paused · archived`), **disclosure** (`private · abstract_only · public`), verified_facts, links, started_on, released_on | M1 (light)     |
| `ideas`                                 | raw_text, source_url, **project_id** (nullable), origin, state (`inbox · marinating · archived`), search vector                                                                                                                                                      | M1             |
| `tags`, `idea_tags`                     | free tagging of captures                                                                                                                                                                                                                                             | M1             |
| `rider_entries`, `rider_entry_versions` | brand knowledge; versions immutable, each `approved` or `provisional`                                                                                                                                                                                                | M1             |
| `generation_runs`                       | task, provider, model, prompt/schema version, context manifest (exact Rider versions, ideas and projects used), state, usage, errors, idempotency key                                                                                                                | M1             |
| `concepts`                              | title, hook, premise, audience, why_it_matters, visual_direction, **series (nullable)**, nature, **outputs** (`[{type, format?, why}]`) + `primary_output` column, claim_flags, quality_flags, state (`proposed · shortlisted · marinating · rejected`)              | M1             |
| `concept_sources`                       | concept_id + exactly one of idea_id / project_id. Replaces the brief's single `concepts.idea_id`                                                                                                                                                                     | M1             |
| `feedback`                              | append-only; decision, note, reasons, suggest_as_rule; targets a concept or idea now, deliverable versions later                                                                                                                                                     | M1             |
| `deliverables`                          | concept_id (nullable), project_id (nullable, at least one), type, destination, state, current_version_id, approved_version_id, target_date. Generalizes the brief's `posts`                                                                                          | M2             |
| `deliverable_versions`                  | immutable; `content` JSONB validated by a per-type schema (discriminated on type + schema_version), rider snapshot, generation_run_id                                                                                                                                | M2             |
| `releases`                              | deliverable_version_id, destination, released_at, external_url/id, method (`manual · integration`)                                                                                                                                                                   | M2 manual / M4 |
| `assets`, `version_assets`              | files attached to projects or pinned (by hash) to versions                                                                                                                                                                                                           | M3             |
| `signals`                               | project/deliverable/release reference, kind (`feedback_response · signup · sale · metric`), value, source                                                                                                                                                            | M5             |

### Output vocabulary

Defined once in `src/lib/domain/vocabulary.ts` and shared by the UI, the AI schemas and (from Slice 1) the database enums:

- **Output types:** instagram_post, linkedin_post, article, essay, case_study, interactive_demo, public_beta, resource, product, feedback_request. Each belongs to a family (social, writing, portfolio, experience, product, validation) for grouping.
- **Social format** (carousel, single image, reel script, text) applies only to social outputs.
- **Series** (SHIT THAT SHOULD BE EASIER. etc.) is optional. A case study or a product doesn't need one.
- **Nature** (observation, fictional concept, proposed product, work in progress, completed work) says what a concept claims to be.

### Guardrails the project model makes enforceable

- **No fabricated work.** A concept may only claim `work_in_progress` or `completed_work` if it cites a project whose stage supports it (`in_progress`, `released`). A deterministic validator checks this; otherwise the claim is flagged.
- **Confidentiality by construction.** `private` projects never enter AI context. `abstract_only` projects enter with an instruction to keep client, employer and product names out (design system §12: keep unreleased internal work abstract). Disclosure is set by the owner and is never inferred.
- **Verified facts are the only facts.** Project facts are owner-written; the AI treats them as the source of truth for "what happened", and everything else is opinion or proposal.

## Milestone One scope impact

Kept deliberately small:

1. The schema includes `projects` and `concept_sources`, with a nullable series and an `outputs` array on concepts.
2. In the Advance, a capture can be attached to a project: pick an existing one, or create one with a title, stage and disclosure. No dedicated projects area yet.
3. Linked projects are passed into generation context, respecting disclosure.
4. `generate_concepts` returns 1–3 proposed outputs per concept and an optional series.

Not in M1: a projects screen, deliverables, versions, drafting, releases, signals.

## Application layers

```text
src/app/          routes; (office)/ holds the authenticated app from Slice 1
src/components/   ui/ primitives · shell/ · concepts/ · ideas/ · rider/
src/styles/       tokens.css (all design values) · fonts.ts (all typefaces)
src/lib/
  domain/         vocabulary, state machines: pure and unit-tested
  config/         Zod-validated env, server-only
  auth/  db/      owner checks, typed queries
  ai/             providers (openai, mock), prompts, schemas, context, validate
  editorial/      orchestration: run → context → call → validate → persist
  a11y/           contrast maths shared by tests and /system
supabase/         migrations, pgTAP RLS tests
tests/            unit · components · integration · e2e
```

Components never import from `lib/ai`. Only `lib/editorial` touches both the database and a provider.

## Stack (pinned in package.json)

Next.js 16.5 (App Router, Turbopack, Cache Components + Partial Prefetching as scaffolded), React 19.3, TypeScript 5.9, Tailwind CSS 4.3 via `@tailwindcss/turbopack`, Zod 4.6, Vitest 5 + Testing Library + jsdom 31. Node ≥ 24.15. Planned: Supabase (`@supabase/ssr`), the OpenAI SDK (Responses API, structured outputs), Playwright. See `Docs/decisions/`.
