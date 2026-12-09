import type { Metadata } from "next";
import Link from "next/link";
import { ConceptCard } from "@/components/concepts/concept-card";
import { AppTitle } from "@/components/shell/app-title";
import {
  Button,
  buttonStyles,
  Card,
  EmptyState,
  Kbd,
  Label,
  Meta,
  Metric,
  Notice,
  Skeleton,
  Status,
  Tag,
  TextAreaField,
  TextField,
} from "@/components/ui";
import { ContrastTable } from "./_components/contrast-table";
import { DialogDemo, LoadingButtonDemo, RemovableTagDemo } from "./_components/demos";
import { SystemSection, Specimen } from "./_components/section";
import { SPECIMEN_CONCEPTS } from "./_fixtures";

export const metadata: Metadata = { title: "Visual system" };

const SECTIONS = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["space", "Space & shape"],
  ["controls", "Controls"],
  ["fields", "Fields"],
  ["state", "Status & tags"],
  ["feedback", "Feedback"],
  ["composition", "Composition"],
] as const;

const SWATCHES = [
  ["ground", "#0E0E0F", "Every surface"],
  ["surface", "#161617", "Cards, raised panels"],
  ["hover", "white 4%", "New · hover / selected wash"],
  ["line", "#2A2A2C", "Hairlines, dividers"],
  ["line-control", "#6B6B70", "Adjusted · control edges"],
  ["ink", "#FFFFFF", "Headings, primary UI"],
  ["ink-body", "white 70%", "Body copy"],
  ["ink-meta", "white 50%", "Adjusted from 45% · labels, meta"],
  ["live", "#F26B29", "Live / running"],
  ["attention", "#CC1773", "Needs attention: fills, rings"],
  ["attention-ink", "#EA4C93", "Adjusted · attention as small text"],
] as const;

/* Static class maps so Tailwind can see every class name. */
const SWATCH_BG: Record<(typeof SWATCHES)[number][0], string> = {
  ground: "bg-ground",
  surface: "bg-surface",
  hover: "bg-hover",
  line: "bg-line",
  "line-control": "bg-line-control",
  ink: "bg-ink",
  "ink-body": "bg-ink-body",
  "ink-meta": "bg-ink-meta",
  live: "bg-live",
  attention: "bg-attention",
  "attention-ink": "bg-attention-ink",
};

const TYPE_ROLES = [
  ["text-page", "Page heading", "Sans Regular · 32/36 · −2%", "The Whiteboard", "text-page text-ink"],
  ["text-title", "Title", "Sans Medium · 20/26 · −1%", "The morning retype", "text-title font-medium text-ink"],
  [
    "text-reading",
    "Reading",
    "Sans Regular · 17.6/26.4 (site body)",
    "The information already exists. Someone retypes it anyway.",
    "text-reading text-ink",
  ],
  [
    "text-body",
    "Body",
    "Sans Regular · 15/22 · white 70%",
    "A breakdown of the daily translation from advance sheet to group text.",
    "text-body text-ink-body",
  ],
  ["text-control", "Control", "Sans Medium · 14/20", "Generate concepts", "text-control font-medium text-ink"],
  ["text-meta", "Meta", "Mono · 12/16 · +4%", "idea·7f3a  ·  08 dec 2026 23:41", "font-mono text-meta text-ink-meta"],
  [
    "text-label",
    "Label",
    "Mono caps · 11/16 · +12%",
    "Awaiting decision",
    "font-mono text-label uppercase text-ink-meta",
  ],
] as const;

const SPACE = [
  ["4", "w-4", "half-step"],
  ["8", "w-8", ""],
  ["12", "w-12", "half-step"],
  ["16", "w-16", ""],
  ["24", "w-24", ""],
  ["32", "w-32", "half-step"],
  ["40", "w-40", ""],
  ["64", "w-64", ""],
  ["96", "w-96", ""],
] as const;

export default function SystemPage() {
  return (
    <div className="mx-auto flex max-w-content flex-col px-16 pt-64 pb-96 tablet:px-40">
      <header className="flex flex-col gap-24 pb-64">
        <Label>Internal · Slice 0 · for owner review</Label>
        <h1 className="text-page">Visual system</h1>
        <p className="max-w-reading text-reading text-ink-body">
          The quiet container, built from the So Much! design system. Every value on this page comes from{" "}
          <code className="font-mono text-meta text-ink">src/styles/tokens.css</code>. Change a token there and this
          page, and the app, follow. Adjusted values are labelled; the reasoning is in{" "}
          <code className="font-mono text-meta text-ink">Docs/design-tokens.md</code>.
        </p>
        <nav aria-label="Sections" className="flex flex-wrap gap-x-24 gap-y-8">
          {SECTIONS.map(([id, name]) => (
            <a key={id} href={`#${id}`} className="font-mono text-label uppercase text-ink-body hover:text-ink">
              {name}
            </a>
          ))}
          <Link href="/system/shell" className="font-mono text-label uppercase text-ink hover:text-ink-body">
            Shell preview →
          </Link>
        </nav>
      </header>

      <SystemSection
        id="colour"
        number="01"
        title="Colour"
        intro="Near-black ground, white ink. Orange means something is running. Magenta means something needs you. Neither is ever decoration, and a view should rarely need both."
      >
        <ul className="grid grid-cols-2 gap-16 tablet:grid-cols-3 desktop:grid-cols-4">
          {SWATCHES.map(([token, value, use]) => (
            <li key={token} className="overflow-hidden rounded-card border border-line">
              <div className={`h-64 border-b border-line ${SWATCH_BG[token]}`} />
              <div className="flex flex-col gap-4 bg-surface px-16 py-12">
                <span className="font-mono text-meta text-ink">{token}</span>
                <span className="font-mono text-meta text-ink-body">{value}</span>
                <span className="text-meta text-ink-meta">{use}</span>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-12">
          <Label>Contrast contract · measured live from the tokens</Label>
          <ContrastTable />
        </div>
      </SystemSection>

      <SystemSection
        id="type"
        number="02"
        title="Type"
        intro={
          <>
            Sans for everything, mono for every label, date, path and status. The display face appears once, as the
            app&apos;s own title. Currently set in the documented fallbacks (Archivo Black, Chivo, Chivo Mono) until
            Druk and Vulf are licensed for web.
          </>
        }
      >
        <div className="flex flex-col gap-12 rounded-card border border-line p-24">
          <Label>App title · display slot · used once</Label>
          <AppTitle size="lg" />
        </div>
        <dl className="flex flex-col">
          {TYPE_ROLES.map(([token, role, spec, sample, cls]) => (
            <div
              key={token}
              className="grid gap-8 border-b border-line py-16 tablet:grid-cols-4 tablet:items-baseline tablet:gap-16"
            >
              <dt className="flex flex-col gap-4">
                <Label>{role}</Label>
                <Meta>{token}</Meta>
              </dt>
              <dd className={`tablet:col-span-2 ${cls}`}>{sample}</dd>
              <dd className="font-mono text-meta text-ink-meta tablet:text-right">{spec}</dd>
            </div>
          ))}
        </dl>
      </SystemSection>

      <SystemSection
        id="space"
        number="03"
        title="Space & shape"
        intro="Utilities are named by pixel value: p-16 is 16px. The brand scale is 8 · 16 · 24 · 40 · 64 · 96; 4, 12 and 32 are half-steps for the inside of controls and dense rows only. Radius: 4px for controls, 10px for cards. No pills, shadows or glows."
      >
        <ul className="flex flex-col gap-8">
          {SPACE.map(([px, cls, note]) => (
            <li key={px} className="flex items-center gap-16">
              <span className="w-40 font-mono text-meta text-ink-body">{px}</span>
              <span className={`h-16 bg-ink-meta ${cls}`} />
              {note && <Meta>{note}</Meta>}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-16">
          <div className="flex h-64 w-96 items-center justify-center rounded-control border border-line-control">
            <Meta>4 · control</Meta>
          </div>
          <Card className="flex h-64 w-96 items-center justify-center">
            <Meta>10 · card</Meta>
          </Card>
        </div>
      </SystemSection>

      <SystemSection
        id="controls"
        number="04"
        title="Controls"
        intro="White primary for the everyday action. Magenta accent is reserved for review decisions. Tab through this section to see focus: white rings on buttons and links, magenta rings on inputs."
      >
        <Specimen name="Variants">
          <Button variant="primary">Generate concepts</Button>
          <Button variant="secondary">Marinate</Button>
          <Button variant="accent">Review 4 concepts</Button>
          <Button variant="ghost" arrow>
            All ideas
          </Button>
        </Specimen>
        <Specimen name="Compact · 32px">
          <Button variant="primary" size="compact">
            Shortlist
          </Button>
          <Button size="compact">Marinate</Button>
          <Button size="compact" variant="ghost">
            Reject
          </Button>
        </Specimen>
        <Specimen name="States">
          <LoadingButtonDemo />
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button disabled>Disabled</Button>
          <a href="#controls" className={buttonStyles({ variant: "secondary" })}>
            Link styled as button
          </a>
        </Specimen>
        <Specimen name="Keyboard hints">
          <span className="flex items-center gap-8 text-body">
            <Kbd>S</Kbd> shortlist
          </span>
          <span className="flex items-center gap-8 text-body">
            <Kbd>M</Kbd> marinate
          </span>
          <span className="flex items-center gap-8 text-body">
            <Kbd>X</Kbd> reject
          </span>
          <span className="flex items-center gap-8 text-body">
            <Kbd>⌘</Kbd>
            <Kbd>↵</Kbd> save
          </span>
        </Specimen>
      </SystemSection>

      <SystemSection
        id="fields"
        number="05"
        title="Fields"
        intro="Ground fill, a control edge you can actually see, magenta when focused or wrong."
      >
        <div className="grid gap-24 tablet:grid-cols-2">
          <TextAreaField
            label="What happened"
            placeholder="Half-formed is fine."
            hint="⌘↵ to save. Tags and a link are optional."
          />
          <div className="flex flex-col gap-24">
            <TextField label="Link" type="url" optional placeholder="https://" />
            <TextField
              label="Link"
              type="url"
              defaultValue="somuchstudios"
              error="That isn't a full web address. Include https://."
            />
            <TextField label="Provider" defaultValue="Mock" disabled />
          </div>
        </div>
      </SystemSection>

      <SystemSection
        id="state"
        number="06"
        title="Status & tags"
        intro="Colour is never the only signal: every status has a word and a glyph."
      >
        <Specimen name="Status · boxed">
          <Status tone="live">Generating</Status>
          <Status tone="attention">Awaiting decision</Status>
          <Status tone="neutral">Shortlisted</Status>
          <Status tone="neutral">Mock</Status>
        </Specimen>
        <Specimen name="Status · inline, for dense lists">
          <Status tone="live" variant="inline">
            Running · 12s
          </Status>
          <Status tone="attention" variant="inline">
            Failed · retry
          </Status>
          <Status tone="neutral" variant="inline">
            Marinating · 9 days
          </Status>
        </Specimen>
        <Specimen name="Tags">
          <Tag>touring</Tag>
          <Tag>advance</Tag>
          <Tag>Case study</Tag>
          <RemovableTagDemo />
        </Specimen>
        <Specimen name="Metrics · specimen values; the app shows recorded numbers only">
          <div className="flex flex-wrap gap-40">
            <Metric value="4" caption="Awaiting decision" emphasis />
            <Metric value="12" caption="In the Advance" />
            <Metric value="3" caption="Marinating" />
          </div>
        </Specimen>
      </SystemSection>

      <SystemSection
        id="feedback"
        number="07"
        title="Feedback"
        intro="Plain language. What happened, what was kept, what to do next."
      >
        <div className="flex flex-col gap-24">
          <Notice
            tone="attention"
            title="Generation timed out"
            actions={
              <>
                <Button size="compact" variant="primary">
                  Try again
                </Button>
                <Button size="compact" variant="ghost">
                  View run
                </Button>
              </>
            }
          >
            The provider didn&apos;t answer within 60 seconds. Nothing was saved and your idea is untouched.
          </Notice>
          <Notice tone="live" title="Generating 4 concepts">
            Reading 9 Rider entries and 1 idea. This usually takes under a minute.
          </Notice>
          <Notice tone="neutral" title="Mock generation">
            Concepts are fixtures, not model output. Set AI_PROVIDER=openai to use the real thing.
          </Notice>
        </div>
        <div className="grid gap-16 tablet:grid-cols-2">
          <div className="flex flex-col gap-12 rounded-card border border-line p-24" aria-label="Loading example">
            <Skeleton className="h-16 w-40" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-64" />
          </div>
          <DialogDemo />
        </div>
        <EmptyState
          label="The Back Burner"
          title="Nothing marinating"
          action={
            <Button variant="ghost" arrow>
              Go to the Whiteboard
            </Button>
          }
        >
          Ideas and concepts you set aside land here, with how long they&apos;ve been sitting. Marinate something from
          the Whiteboard or the Advance.
        </EmptyState>
      </SystemSection>

      <SystemSection
        id="composition"
        number="08"
        title="Composition"
        intro="The work is the loud part. Hand-written specimen content for layout review, built from your two test inputs. Not generated, and not a quality bar."
      >
        <div className="grid gap-24 desktop:grid-cols-2">
          {SPECIMEN_CONCEPTS.map((concept) => (
            <ConceptCard
              key={concept.title}
              concept={concept}
              decisionBar={
                concept.state === "proposed" ? (
                  <div className="flex flex-wrap items-center gap-12">
                    <Button size="compact" variant="primary">
                      Shortlist <Kbd variant="inline">S</Kbd>
                    </Button>
                    <Button size="compact">
                      Marinate <Kbd variant="inline">M</Kbd>
                    </Button>
                    <Button size="compact" variant="ghost" title="Absolutely Fucking Not">
                      Reject <Kbd variant="inline">X</Kbd>
                    </Button>
                  </div>
                ) : (
                  <Meta>Shortlisted 08 dec · “keep the spec-sheet label”</Meta>
                )
              }
            />
          ))}
        </div>
      </SystemSection>
    </div>
  );
}
