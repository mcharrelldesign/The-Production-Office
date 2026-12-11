"use client";

import { useState } from "react";
import { Button, Dialog, TextAreaField } from "@/components/ui";
import { conceptMoves } from "@/lib/domain/concepts";
import type { ConceptState } from "@/lib/domain/vocabulary";
import { decideConcept } from "./actions";

const LABEL: Record<Exclude<ConceptState, "proposed">, string> = {
  shortlisted: "Shortlist",
  marinating: "Marinate",
  rejected: "Reject",
};

/** Decide on a concept. Rejecting asks why (optional): rejection is feedback, not deletion. */
export function DecisionBar({ id, state, title }: { id: string; state: ConceptState; title: string }) {
  const [rejecting, setRejecting] = useState(false);
  const moves = conceptMoves(state).filter((m): m is Exclude<ConceptState, "proposed"> => m !== "proposed");
  return (
    <div className="flex flex-wrap items-center gap-8">
      {moves.map((to) =>
        to === "rejected" ? (
          <Button
            key={to}
            variant="ghost"
            size="compact"
            aria-label={`Reject “${title}”`}
            onClick={() => setRejecting(true)}
          >
            Reject
          </Button>
        ) : (
          <form key={to} action={decideConcept}>
            <input type="hidden" name="conceptId" value={id} />
            <input type="hidden" name="from" value={state} />
            <input type="hidden" name="to" value={to} />
            <Button
              type="submit"
              variant={to === "shortlisted" ? "secondary" : "ghost"}
              size="compact"
              aria-label={`${state === "rejected" && to === "shortlisted" ? "Reconsider" : LABEL[to]} “${title}”`}
            >
              {state === "rejected" && to === "shortlisted" ? "Reconsider" : LABEL[to]}
            </Button>
          </form>
        ),
      )}
      <Dialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        title="Reject this concept?"
        description="It moves to Rejected, where you can reconsider it. A reason helps the next batch."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejecting(false)}>
              Keep it
            </Button>
            <Button type="submit" form={`reject-${id}`} variant="primary">
              Reject
            </Button>
          </>
        }
      >
        {rejecting && (
          <form
            id={`reject-${id}`}
            action={decideConcept}
            onSubmit={() => setRejecting(false)}
            className="flex flex-col gap-16"
          >
            <input type="hidden" name="conceptId" value={id} />
            <input type="hidden" name="from" value={state} />
            <input type="hidden" name="to" value="rejected" />
            <TextAreaField
              label="Why not?"
              name="note"
              rows={3}
              optional
              maxLength={2000}
              hint="E.g. “too LinkedIn”, “done before”."
            />
          </form>
        )}
      </Dialog>
    </div>
  );
}
