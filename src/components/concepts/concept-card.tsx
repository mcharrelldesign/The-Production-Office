import type { ReactNode } from "react";
import { Label, Meta, Status, Tag } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  CONCEPT_STATE,
  NATURE,
  OUTPUT_TYPE,
  SERIES,
  SOCIAL_FORMAT,
  type ConceptState,
  type NatureKey,
  type OutputTypeKey,
  type SeriesKey,
  type SocialFormatKey,
} from "@/lib/domain/vocabulary";

/**
 * Presentation shape for a concept. Slice 5 aligns this with the validated
 * generate_concepts schema; the component stays presentational.
 *
 * A concept is an editorial angle, not a post: it can point at several possible outputs.
 */
export interface ConceptCardData {
  /** Optional: only recurring-series concepts carry one. */
  series?: SeriesKey;
  nature: NatureKey;
  /** Possible outputs, most fitting first. */
  outputs: OutputTypeKey[];
  /** Social format, when a social output leads. */
  format?: SocialFormatKey;
  state: ConceptState;
  title: string;
  hook: string;
  premise: string;
  whyItMatters: string;
  visualDirection: string;
  claimFlags: { claim: string; reason: string }[];
  sourceRefs: string[];
  /** Notes from the deterministic checks (unknown sources, missing citations). */
  qualityNotes?: string[];
  /** Mock output is always labelled as such (owner brief §07). */
  mock?: boolean;
}

/**
 * The work is the loud part: the hook is the largest, brightest text on the card.
 * Everything around it is mono, quiet and scannable.
 */
export function ConceptCard({
  concept,
  decisionBar,
  className,
}: {
  concept: ConceptCardData;
  decisionBar?: ReactNode;
  className?: string;
}) {
  const state = CONCEPT_STATE[concept.state];
  return (
    <article className={cn("flex flex-col rounded-card border border-line bg-surface", className)}>
      <header className="flex flex-wrap items-center justify-between gap-12 border-b border-line px-24 py-16">
        <Label as="p" className="text-ink-body">
          {concept.series ? SERIES[concept.series].label : NATURE[concept.nature]}
        </Label>
        <div className="flex flex-wrap items-center gap-8">
          {concept.mock && <Status tone="neutral">Mock</Status>}
          <Status tone={state.tone}>{state.label}</Status>
        </div>
      </header>

      <div className="flex flex-col gap-24 px-24 py-24">
        <div className="flex flex-col gap-12">
          <h3 className="text-title font-medium">{concept.title}</h3>
          <p className="max-w-reading text-reading text-ink">{concept.hook}</p>
        </div>

        <p className="max-w-reading text-body text-ink-body">{concept.premise}</p>

        <dl className="grid gap-16 tablet:grid-cols-2">
          <div className="flex flex-col gap-4">
            <Label as="dt">Why it matters</Label>
            <dd className="text-body text-ink-body">{concept.whyItMatters}</dd>
          </div>
          <div className="flex flex-col gap-4">
            <Label as="dt">Visual direction</Label>
            <dd className="text-body text-ink-body">{concept.visualDirection}</dd>
          </div>
        </dl>

        {concept.claimFlags.length > 0 && (
          <div className="flex flex-col gap-8 border-l-2 border-attention pl-16">
            <Label as="p" className="text-attention-ink">
              Needs verification · {concept.claimFlags.length}
            </Label>
            <ul className="flex flex-col gap-8">
              {concept.claimFlags.map((flag) => (
                <li key={flag.claim} className="text-body">
                  <span className="text-ink">{flag.claim}</span>
                  <span className="text-ink-body"> · {flag.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-8">
          <Label as="p">Could become</Label>
          <ul className="flex flex-wrap items-center gap-8">
            {concept.outputs.map((output, i) => (
              <li key={output}>
                <Tag className={i === 0 ? "text-ink" : undefined}>
                  {OUTPUT_TYPE[output].label}
                  {i === 0 && concept.format ? ` · ${SOCIAL_FORMAT[concept.format]}` : ""}
                </Tag>
              </li>
            ))}
          </ul>
        </div>

        {concept.qualityNotes && concept.qualityNotes.length > 0 && (
          <ul className="flex flex-col gap-4">
            {concept.qualityNotes.map((note) => (
              <li key={note}>
                <Meta>Check · {note}</Meta>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-12">
          {concept.series && <Meta>{NATURE[concept.nature]}</Meta>}
          {concept.sourceRefs.map((ref) => (
            <Meta key={ref}>from {ref}</Meta>
          ))}
        </div>
      </div>

      {decisionBar && <footer className="border-t border-line px-24 py-16">{decisionBar}</footer>}
    </article>
  );
}
